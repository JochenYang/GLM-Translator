/**
 * 腾讯混元翻译（免 Key）。
 *
 * 调用腾讯 Chrome 扩展「Hy 翻译」背后的 https://translate.hunyuan.tencent.com：
 *   1. POST /api/login/anon   {deviceId}      → {userId, token, maxAge: 0}
 *   2. POST /api/v1/translate {source_text, source_language, target_language, scene}
 * 两步都带 x-source: pc_plugin（服务端只认这个值，缺失 400、自定义 500）。
 * 翻译响应是 SSE：首帧只有 detected_language，随后 choices[0].delta.content，
 * 以 finish_reason: stop 或 [DONE] 结束。
 * scene 固定 web_selection（划词）：web_auto 是整页场景，译文带 <x0> 占位标签且繁体不译。
 *
 * 无需账号与 API Key，用匿名设备标识登录；token 不过期，仅在 401/403 时重登一次。
 * 非官方接口，没有 SLA，可能失效。
 */

const ENDPOINT = "https://translate.hunyuan.tencent.com";
const LOGIN_PATH = "/api/login/anon";
const TRANSLATE_PATH = "/api/v1/translate";
const X_SOURCE = "pc_plugin";
// 不伪装 Chrome UA：真实 UA 实测登录与翻译均可用
const USER_AGENT = "GLM-Translator";
// 上游单请求上限实测约 5000 字符（超出返回 400 "source_text 超过长度限制"）；
// 分块器按分隔符切、块尾可能带分隔符，这里留出余量
const MAX_TEXT_LEN = 4800;
// 上游逐 token 流式吐译文、长文慢（实测 en→zh 4600 字符约 28 s）。总预算按原文长度
// 线性放大，作为上限即可；真正卡死的流由下面的空闲看门狗抓，不靠这个常量标定
const BASE_TIMEOUT_MS = 30000;
const TIMEOUT_PER_CHAR_MS = 50;
// 流打开后连续这么久没有新字节就视为卡死；正常流式响应远快于此
const IDLE_TIMEOUT_MS = 20000;
// 测试可缩短空闲超时；生产恒为 IDLE_TIMEOUT_MS
let idleTimeoutMs = IDLE_TIMEOUT_MS;
// onChunk 回调节流：按 token 回调会有几十次/秒，界面按这个间隔拿到累计文本即可
const CHUNK_EMIT_INTERVAL_MS = 50;
// 登录只是一个小 JSON 请求，单独限时；不等调用方的整条翻译超时
const LOGIN_TIMEOUT_MS = 10000;
// 测试可缩短登录超时；生产恒为 LOGIN_TIMEOUT_MS
let loginTimeoutMs = LOGIN_TIMEOUT_MS;
// 最近一次 translate 实际使用的超时，仅供测试核对接线
let lastTimeoutMs = null;
// 一条 SSE 流的字节上限：正常译文远小于此，只防失控响应
const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
// 登录响应的正常体积是几十字节；超限说明拿到的不是登录接口
const MAX_LOGIN_RESPONSE_CHARS = 64 * 1024;
// token 寿命有上限时提前这么多刷新；短寿命 token 按半衰期刷新
const TOKEN_REFRESH_LEAD_MS = 60000;

/** 服务端接受的语言码；zh-TW 是繁体，zh-CN 会被拒绝。 */
const SUPPORTED = new Set([
  "zh",
  "zh-TW",
  "yue",
  "en",
  "ja",
  "ko",
  "fr",
  "de",
  "es",
  "pt",
  "ru",
  "ar",
  "it",
  "th",
  "tr",
  "vi",
  "ms",
  "id",
  "fil",
  "hi",
  "pl",
  "cs",
  "nl",
  "km",
  "my",
  "fa",
  "gu",
  "ur",
  "te",
  "mr",
  "he",
  "bn",
  "ta",
  "uk",
  "bo",
  "kk",
  "mn",
  "ug",
]);

/** 上游码与本插件语言码不同的别名。 */
const ALIASES = new Map([
  ["zh-tr", "zh-TW"],
  ["tl", "fil"],
]);

/**
 * BCP 47 标签 → 上游语言码。auto 透传用于检测。
 * @param {string} code
 * @returns {string}
 */
export function toHunyuanLang(code) {
  const raw = String(code || "").trim();
  const lower = raw.toLowerCase();
  if (lower === "" || lower === "auto") return "auto";
  if (ALIASES.has(lower)) return ALIASES.get(lower);
  if (SUPPORTED.has(raw)) return raw;
  if (SUPPORTED.has(lower)) return lower;
  const base = lower.split("-")[0];
  // 显式 Hans 脚本优先于繁体地区；其余繁体标记归 zh-TW
  if (base === "zh") {
    if (lower.includes("hans")) return "zh";
    if (/hant|tw|hk|mo/.test(lower)) return "zh-TW";
    return "zh";
  }
  if (SUPPORTED.has(base)) return base;
  if (ALIASES.has(base)) return ALIASES.get(base);
  throw new Error(`混元翻译不支持该语言：${raw}`);
}

/** 上游 detected_language → 本插件语言码（供界面标签使用）。 */
export function fromHunyuanLang(code) {
  const raw = String(code || "");
  if (!raw) return null;
  if (raw === "fil") return "tl";
  return raw;
}

function randomDeviceId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // 兜底仅给没有 randomUUID 的测试环境
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, () => {
    const r = (Math.random() * 16) | 0;
    return ((r & 0x8) | (r >> 1)).toString(16);
  });
}

function makeAbortError() {
  if (typeof DOMException === "function") {
    return new DOMException("翻译已取消", "AbortError");
  }
  const err = new Error("翻译已取消");
  err.name = "AbortError";
  return err;
}

function throwIfAborted(signal) {
  if (signal?.aborted) throw makeAbortError();
}

function withTimeout(signal, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new Error(`请求超时（${timeoutMs}ms）`)),
    timeoutMs
  );
  const onOuterAbort = () => controller.abort(signal.reason);
  if (signal) {
    if (signal.aborted) onOuterAbort();
    else signal.addEventListener("abort", onOuterAbort, { once: true });
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      signal?.removeEventListener?.("abort", onOuterAbort);
    },
  };
}

// ─── 匿名登录 ───────────────────────────────────────────────

/**
 * 模块级登录状态：并发调用共用同一次登录，token 留给后续请求复用。
 * 登录跑在自己的 AbortController 上，只受 LOGIN_TIMEOUT_MS 约束：
 * 调用方取消只停止自己的等待，不会中止其他并发调用方正在等的登录。
 */
const auth = {
  deviceId: randomDeviceId(),
  current: null,
  inflight: null,
  refreshAt: 0,
};

/** 最多读 maxChars 个字符的响应体；超限直接抛错，不把整段缓冲进内存。 */
async function readBoundedText(response, maxChars, signal) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  // 和 signal 竞速：真实 reader 会在 abort 时拒绝，这里保证任何实现下都能被收回
  const aborted = abortedPromise(signal);
  let out = "";
  try {
    while (out.length <= maxChars) {
      const { done, value } = await Promise.race([reader.read(), aborted]);
      if (done) break;
      out += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (out.length > maxChars) throw new Error("response too large");
  return out;
}

/**
 * 一次匿名登录。计时器覆盖到响应体读完为止：
 * 若只覆盖到响应头，响应体一旦停滞，共享的 inflight 会永远挂起，
 * 这个上下文里的混元引擎会整体失效直到 Service Worker 重启。
 */
async function login(fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new Error(`请求超时（${loginTimeoutMs}ms）`)),
    loginTimeoutMs
  );
  try {
    const response = await fetchImpl(ENDPOINT + LOGIN_PATH, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Source": X_SOURCE,
        "User-Agent": USER_AGENT,
      },
      body: JSON.stringify({ deviceId: auth.deviceId }),
      credentials: "omit",
      cache: "no-store",
      // 登录不该被重定向：307/308 会把匿名 token 与设备 ID 原样带到别的域
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(
        await httpErrorMessage(
          response,
          "混元匿名登录失败",
          MAX_LOGIN_RESPONSE_CHARS,
          controller.signal
        )
      );
    }
    // 登录响应只是几十字节的 JSON；超限说明拿到的不是登录接口
    let payload;
    try {
      payload = JSON.parse(
        await readBoundedText(response, MAX_LOGIN_RESPONSE_CHARS, controller.signal)
      );
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      throw new Error("混元匿名登录响应解析失败");
    }
    const userId = payload?.userId ?? payload?.user_id;
    const token = payload?.token;
    if (
      typeof userId !== "string" ||
      !userId ||
      typeof token !== "string" ||
      !token
    ) {
      throw new Error("混元匿名登录返回格式异常");
    }
    // maxAge 为 0 或缺省表示不过期，不设刷新时间
    const maxAge = Number(payload?.maxAge ?? payload?.max_age ?? 0);
    const lifetime = Number.isFinite(maxAge) && maxAge > 0 ? maxAge * 1000 : 0;
    auth.current = { userId, token };
    auth.refreshAt = lifetime
      ? Date.now() + lifetime - Math.min(TOKEN_REFRESH_LEAD_MS, lifetime / 2)
      : 0;
    return auth.current;
  } catch (err) {
    if (err?.name === "AbortError") throw new Error("混元匿名登录请求超时");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function startLogin(fetchImpl) {
  // 登录失败的 inflight 不缓存：下一个调用方重新发起
  auth.inflight = login(fetchImpl).finally(() => {
    auth.inflight = null;
  });
  return auth.inflight;
}

async function authorize(fetchImpl, signal) {
  throwIfAborted(signal);
  const valid =
    auth.current && (auth.refreshAt === 0 || Date.now() < auth.refreshAt);
  if (valid) return auth.current;
  const inflight = auth.inflight || startLogin(fetchImpl);
  return Promise.race([
    inflight,
    new Promise((_, reject) => {
      if (signal?.aborted) reject(makeAbortError());
      else {
        signal?.addEventListener(
          "abort",
          () => reject(makeAbortError()),
          { once: true }
        );
      }
    }),
  ]);
}

/** 只在 rejected 仍是当前凭据时清掉，迟到的 401 不能丢掉更新的 token。 */
function invalidate(rejected) {
  if (auth.current === rejected) auth.current = null;
}

/**
 * 非 2xx 响应的错误文案：带上状态码；若响应是 `{code, message}` 形式的 JSON，
 * 附上 message（如 "source_text 超过长度限制"），限长并去掉控制字符，不回显其他字段。
 * 响应体最多读 maxChars，超限或读不出都只报状态码。
 * @param {Response} response
 * @param {string} prefix
 * @param {number} [maxChars]
 * @param {AbortSignal} [signal]
 */
async function httpErrorMessage(response, prefix, maxChars = 4 * 1024, signal) {
  const status = `HTTP ${response.status}`;
  try {
    const message = JSON.parse(await readBoundedText(response, maxChars, signal))?.message;
    if (typeof message === "string" && message.trim()) {
      const clean = message.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 120);
      if (clean) return `${prefix}（${status}：${clean}）`;
    }
  } catch (err) {
    // 读体被取消时要让超时/取消语义传出去，不能被改写成「状态码」文案
    if (err?.name === "AbortError") throw err;
    /* 非 JSON、超限或读不出：只报状态码 */
  }
  return `${prefix}（${status}）`;
}

// ─── SSE 解析 ───────────────────────────────────────────────

/** 一帧里的 data 行合并后解析；无 data 行、[DONE]、JSON 分别返回 null / {done} / 对象。 */
function parseSseFrame(frame) {
  const dataLines = [];
  for (const line of frame.split(/\r?\n/)) {
    if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).replace(/^ /, ""));
    }
  }
  if (dataLines.length === 0) return null;
  const data = dataLines.join("\n").trim();
  if (data === "[DONE]") return { done: true };
  // 只有注释行或空 data 的帧直接跳过
  if (data === "") return null;
  try {
    return JSON.parse(data);
  } catch {
    // 非空却不是 JSON：上游多半在用纯文本报错（如 rate limited），不能静默吞掉
    return { invalid: true };
  }
}

/**
 * 从一段 SSE 缓冲里取出已完整的帧，返回剩余半帧与每帧的解析结果。
 * 每个结果：delta 拼好的增量文本；done 表示 finish_reason: stop 或 [DONE]；
 * detected / confidence 是上游首帧识别的源语言与置信度；error 为 'upstream' | 'finish-error' | 'content-filter'。
 * @param {string} buffer
 * @returns {{ rest: string, frames: Array<{ delta: string, done: boolean, detected: string|null, confidence: number|null, error: string|null }> }}
 */
export function takeSseFrames(buffer) {
  const frames = [];
  const boundary = /\r?\n\r?\n/;
  let rest = String(buffer);
  let match = boundary.exec(rest);
  while (match !== null) {
    const raw = rest.slice(0, match.index);
    rest = rest.slice(match.index + match[0].length);
    const data = parseSseFrame(raw);
    if (data !== null) frames.push(data);
    match = boundary.exec(rest);
  }
  return { rest, frames: frames.map(frameOf) };
}

/** 一帧 → 文本增量 / 结束标记 / 失败。 */
function frameOf(data) {
  const empty = { delta: "", done: false, detected: null, confidence: null, error: null };
  if (data?.done) return { ...empty, done: true };
  // 非空却解析不出 JSON 的帧：按上游错误处理，不回显正文
  if (data?.invalid) return { ...empty, error: "upstream" };
  if (typeof data !== "object" || data === null) return empty;
  if ("error" in data && data.error != null) {
    return { ...empty, error: "upstream" };
  }
  // 首帧的 detected_language 是 {code, label, prob}
  const detectedRaw = data.detected_language;
  const detected =
    typeof detectedRaw === "string"
      ? detectedRaw
      : typeof detectedRaw?.code === "string"
        ? detectedRaw.code
        : null;
  const confidence =
    typeof detectedRaw?.prob === "number" ? detectedRaw.prob : null;
  const first = Array.isArray(data.choices) ? data.choices[0] : undefined;
  const finish = first?.finish_reason;
  if (finish === "error") {
    return { ...empty, detected, confidence, error: "finish-error" };
  }
  if (finish === "content_filter") {
    return { ...empty, detected, confidence, error: "content-filter" };
  }
  const delta = first?.delta?.content;
  return {
    delta: typeof delta === "string" ? delta : "",
    done: finish === "stop",
    detected,
    confidence,
    error: null,
  };
}

// ─── 缓存（LRU，与 bilibili 一致）────────────────────────────

const CACHE_MAX = 60;
const cache = new Map();

function cacheKey(text, from, to) {
  return `${from || "auto"}→${to || "zh"}|${text}`;
}

function cacheGet(key) {
  if (!cache.has(key)) return null;
  const val = cache.get(key);
  cache.delete(key);
  cache.set(key, val);
  return val;
}

function cacheSet(key, val) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, val);
  if (cache.size > CACHE_MAX) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
}

// ─── 主流程 ─────────────────────────────────────────────────

function normalizeQuery(text) {
  const q = text == null ? "" : String(text);
  if (q.length > MAX_TEXT_LEN) {
    throw new Error(
      `文本超出混元翻译长度上限（${MAX_TEXT_LEN} 字符），请分段翻译`
    );
  }
  if (!q.trim()) throw new Error("翻译文本不能为空");
  return q;
}

/**
 * 请求体五字段；语言码在登录前就校验，不支持的语言不会外发。
 * scene 用 web_selection（划词）：上游的 web_auto 面向整页翻译，会吐 <x0> 分段占位标签，
 * 且目标为繁体时原样返回不译；web_selection 在各方向上都输出干净译文。
 */
export function buildRequestBody(text, from, to) {
  return {
    source_text: String(text).trim(),
    source_language: toHunyuanLang(from),
    target_language: toHunyuanLang(to),
    scene: "web_selection",
  };
}

async function sendTranslate(fetchImpl, body, credential, signal) {
  return fetchImpl(ENDPOINT + TRANSLATE_PATH, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      "Cache-Control": "no-cache",
      "User-Agent": USER_AGENT,
      "X-Source": X_SOURCE,
      "X-Id": credential.userId,
      "X-Token": credential.token,
    },
    body: JSON.stringify(body),
    credentials: "omit",
    cache: "no-store",
    // 不跟重定向：307/308 会把 x-token 与原文带到别的域
    redirect: "error",
    signal,
  });
}

const FRAME_ERROR_MESSAGE = {
  upstream: "混元翻译服务返回错误",
  "finish-error": "混元翻译未正常结束",
  "content-filter": "混元翻译拒绝了该内容",
};

/** 真实 fetch 的 reader 会在 abort 时拒绝；这里再和 signal 竞速一次，保证任何实现下都能被取消收回。 */
function abortedPromise(signal) {
  if (!signal) return new Promise(() => {});
  return new Promise((_, reject) => {
    if (signal.aborted) reject(makeAbortError());
    else signal.addEventListener("abort", () => reject(makeAbortError()), { once: true });
  });
}

/**
 * 读取并解析整条 SSE 流，返回完整译文与上游识别的源语言。
 * 传入 onChunk 时，流式收到的新文本会按累计值回调（节流 CHUNK_EMIT_INTERVAL_MS），结束时再回调一次。
 * @param {Response} response
 * @param {AbortSignal} signal
 * @param {(partialText: string) => void} [onChunk]
 */
async function readStream(response, signal, onChunk) {
  if (!response.body) throw new Error("混元翻译响应为空");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  // 整条流只挂一个 abort 监听，每次 read 都和它竞速
  const aborted = abortedPromise(signal);
  let pending = "";
  let full = "";
  let detected = null;
  let confidence = null;
  let bytes = 0;
  let finished = false;
  let lastEmit = 0;
  // 消费方抛错不能打断翻译；force 用于结束时把最终累计值补发出去
  const emit = (force = false) => {
    if (!onChunk) return;
    const now = Date.now();
    if (!force && now - lastEmit < CHUNK_EMIT_INTERVAL_MS) return;
    lastEmit = now;
    try {
      onChunk(full);
    } catch {
      /* ignore consumer errors */
    }
  };
  const absorb = (frames) => {
    let grew = false;
    for (const frame of frames) {
      if (frame.error) throw new Error(FRAME_ERROR_MESSAGE[frame.error]);
      if (frame.detected) {
        detected = frame.detected;
        confidence = frame.confidence;
      }
      if (frame.delta) {
        full += frame.delta;
        grew = true;
      }
      if (frame.done) finished = true;
    }
    if (grew) emit();
  };
  // 空闲看门狗：流打开后连续 IDLE_TIMEOUT_MS 没有新字节就视为卡死。
  // 它和按长度放大的总预算并存——总预算容许「慢而在动」，看门狗只抓「一字节不吐」。
  const idle = new AbortController();
  let idleTimer = null;
  const kickIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(
      () => idle.abort(new Error("混元翻译流空闲超时")),
      idleTimeoutMs
    );
  };
  const stalled = abortedPromise(idle.signal);
  kickIdle();
  try {
    while (!finished) {
      const { done, value } = await Promise.race([reader.read(), aborted, stalled]);
      if (done) break;
      kickIdle();
      bytes += value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) {
        throw new Error("混元翻译响应过大");
      }
      pending += decoder.decode(value, { stream: true });
      const taken = takeSseFrames(pending);
      pending = taken.rest;
      absorb(taken.frames);
    }
    // 流在帧边界处断掉：把剩余半帧也解析一遍
    if (!finished && pending.trim() !== "") {
      pending += decoder.decode();
      absorb(takeSseFrames(pending + "\n\n").frames);
    }
  } catch (err) {
    if (idle.signal.aborted) throw new Error("混元翻译流空闲超时");
    throw err;
  } finally {
    clearTimeout(idleTimer);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (!finished) throw new Error("混元翻译流未正常结束");
  if (!full.trim()) throw new Error("混元翻译结果为空");
  // 结束时把最终累计值补发给消费方（节流可能压掉了最后几帧）
  emit(true);
  return { text: full.trim(), detected, confidence };
}

/**
 * 按文本长度算超时：短句用封底值，长文按每字符加成。调用方显式传 timeoutMs 时以它为准。
 * @param {string} text
 * @param {number|undefined} explicit
 */
export function timeoutFor(text, explicit) {
  if (explicit != null) return explicit;
  return BASE_TIMEOUT_MS + String(text).length * TIMEOUT_PER_CHAR_MS;
}

/**
 * @param {string} text
 * @param {string} [from="auto"]
 * @param {string} [to="zh"]
 * @param {{ signal?: AbortSignal, fetchImpl?: Function, timeoutMs?: number, onChunk?: (partialText: string) => void }} [options]
 * @returns {Promise<{ translatedText: string, from: string, to: string, detectedLanguage?: string, via: string }>}
 */
export async function translate(text, from = "auto", to = "zh", options = {}) {
  const {
    signal,
    fetchImpl = globalThis.fetch,
    timeoutMs,
    onChunk,
  } = options;
  throwIfAborted(signal);
  if (!fetchImpl) throw new Error("当前环境不支持网络请求");

  const q = normalizeQuery(text);
  // 语言码先于登录校验：不支持的语言不会外发
  const body = buildRequestBody(q, from, to);
  const key = cacheKey(q, from, to);
  const cached = cacheGet(key);
  if (cached) return cached;

  const effectiveTimeoutMs = timeoutFor(q, timeoutMs);
  lastTimeoutMs = effectiveTimeoutMs;
  const { signal: reqSignal, cleanup } = withTimeout(signal, effectiveTimeoutMs);
  try {
    let credential = await authorize(fetchImpl, reqSignal);
    let response = await sendTranslate(fetchImpl, body, credential, reqSignal);
    // token 被拒时在同一设备身份下重登一次
    if (response.status === 401 || response.status === 403) {
      await response.body?.cancel?.().catch(() => {});
      invalidate(credential);
      credential = await authorize(fetchImpl, reqSignal);
      response = await sendTranslate(fetchImpl, body, credential, reqSignal);
      // 连续两次被拒的凭据不能留给下一次请求
      if (response.status === 401 || response.status === 403) invalidate(credential);
    }
    if (!response.ok) {
      throw new Error(
        await httpErrorMessage(response, "混元翻译请求失败", 4 * 1024, reqSignal)
      );
    }
    const { text: translatedText, detected, confidence } = await readStream(
      response,
      reqSignal,
      onChunk
    );
    cleanup();

    const result = {
      translatedText: translatedText.trim(),
      from,
      to,
      via: "tencent-hunyuan-free",
    };
    if (detected && from === "auto") {
      result.detectedLanguage = fromHunyuanLang(detected);
      if (confidence != null) result.detectionConfidence = confidence;
    }
    cacheSet(key, result);
    return result;
  } catch (err) {
    cleanup();
    if (err?.name === "AbortError") {
      if (!signal?.aborted) throw new Error("混元翻译请求超时");
      throw makeAbortError();
    }
    throw err;
  }
}

export const __test__ = {
  ENDPOINT,
  LOGIN_PATH,
  TRANSLATE_PATH,
  X_SOURCE,
  MAX_TEXT_LEN,
  buildRequestBody,
  takeSseFrames,
  toHunyuanLang,
  fromHunyuanLang,
  timeoutFor,
  /** 清掉缓存的匿名凭据与译文，让下一条用例从登录开始。 */
  reset() {
    auth.current = null;
    auth.inflight = null;
    auth.refreshAt = 0;
    loginTimeoutMs = LOGIN_TIMEOUT_MS;
    idleTimeoutMs = IDLE_TIMEOUT_MS;
    lastTimeoutMs = null;
    cache.clear();
  },
  /** 仅供测试缩短登录超时。 */
  setLoginTimeout(ms) {
    loginTimeoutMs = ms;
  },
  /** 仅供测试缩短流空闲超时。 */
  setIdleTimeout(ms) {
    idleTimeoutMs = ms;
  },
  /** 最近一次 translate 实际使用的超时，仅供测试核对接线。 */
  get lastTimeoutMs() {
    return lastTimeoutMs;
  },
};
