/**
 * Unit tests for Tencent Hunyuan keyless translation:
 * anonymous login shape, translate request shape, SSE parsing, re-login on 401/403,
 * error frames, language normalization, caching and login reuse.
 * Run: node --test tests/unit/hunyuanTranslate.test.mjs
 */
import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

const {
  translate,
  __test__,
  toHunyuanLang,
  fromHunyuanLang,
  buildRequestBody,
  takeSseFrames,
} = await import("../../src/services/hunyuanTranslate.js");

// 模块级缓存（匿名凭据 + 译文 LRU）跨用例共享，每条用例从干净状态开始
beforeEach(() => __test__.reset());

const { ENDPOINT, LOGIN_PATH, TRANSLATE_PATH, X_SOURCE } = __test__;

function sseResponse(frames, { status = 200 } = {}) {
  // { raw: "..." } 原样作为 data 内容，用来构造非 JSON 的错误帧
  const text = frames
    .map((f) => `data: ${typeof f === "object" && f && "raw" in f ? f.raw : JSON.stringify(f)}\n\n`)
    .join("");
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "text/event-stream" },
    body: {
      getReader() {
        return {
          async read() {
            if (offset >= bytes.length) return { done: true, value: undefined };
            const value = bytes.slice(offset, offset + 7);
            offset += 7;
            return { done: false, value };
          },
          async cancel() {},
          releaseLock() {},
        };
      },
    },
    async json() {
      throw new Error("not json");
    },
  };
}

/** 用真实 ReadableStream 做 body，让引擎里的 reader 路径（限长读取、取消）走真实实现。 */
function streamOf(text) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

function jsonResponse(status, body) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "application/json" },
    body: streamOf(text),
    async text() {
      return text;
    },
    async json() {
      return JSON.parse(text);
    },
  };
}

const emptyResponse = { ...jsonResponse(401, {}), ok: false };

function loginOk() {
  return jsonResponse(200, { userId: "u-1", token: "t-1", maxAge: 0 });
}

/**
 * 记录每次 fetch 的 mock。遵守 init.signal：调用方 abort 时以 AbortError 拒绝，
 * 和真实 fetch 一致——否则「取消不影响共享登录」这类耦合缺陷在测试里暴露不出来。
 */
function recordedFetch(handler) {
  const calls = [];
  const fetchImpl = (url, init) => {
    calls.push({ url, init });
    const signal = init?.signal;
    const aborted = new Promise((_, reject) => {
      if (!signal) return;
      if (signal.aborted) {
        const e = new Error("aborted");
        e.name = "AbortError";
        reject(e);
      } else {
        signal.addEventListener(
          "abort",
          () => {
            const e = new Error("aborted");
            e.name = "AbortError";
            reject(e);
          },
          { once: true }
        );
      }
    });
    return Promise.race([Promise.resolve().then(() => handler(url, init, calls.length)), aborted]);
  };
  return { calls, fetchImpl };
}

const OK_FRAMES = [
  // 首帧与真实上游一致：choices 为空，detected_language 是 {code, label, prob}
  { choices: [], detected_language: { code: "en", label: "英语", prob: 0.98 } },
  { choices: [{ index: 0, delta: {}, finish_reason: null }] },
  { choices: [{ index: 0, delta: { content: "你好" }, finish_reason: null }] },
  { choices: [{ index: 0, delta: { content: "，世界" }, finish_reason: null }] },
  { choices: [{ index: 0, delta: {}, finish_reason: "stop" }] },
];

describe("hunyuanTranslate language codes", () => {
  it("passes auto through and maps traditional Chinese variants to zh-TW", () => {
    assert.equal(toHunyuanLang("auto"), "auto");
    assert.equal(toHunyuanLang(""), "auto");
    assert.equal(toHunyuanLang("zh"), "zh");
    assert.equal(toHunyuanLang("zh-CN"), "zh");
    assert.equal(toHunyuanLang("zh-TW"), "zh-TW");
    assert.equal(toHunyuanLang("zh-HK"), "zh-TW");
    assert.equal(toHunyuanLang("zh-Hant"), "zh-TW");
    assert.equal(toHunyuanLang("zh-Hans-HK"), "zh");
    assert.equal(toHunyuanLang("en-US"), "en");
    assert.equal(toHunyuanLang("pt-BR"), "pt");
    assert.equal(toHunyuanLang("tl"), "fil");
    // 挪威语不在上游清单里，也不做 no→nl 别名
    assert.throws(() => toHunyuanLang("no"), /不支持/);
  });

  it("rejects unsupported languages", () => {
    assert.throws(() => toHunyuanLang("xx"), /不支持/);
    assert.throws(() => buildRequestBody("hi", "en", "xx"), /不支持/);
  });

  it("maps detected codes back to plugin codes", () => {
    assert.equal(fromHunyuanLang("en"), "en");
    assert.equal(fromHunyuanLang("zh-TW"), "zh-TW");
    assert.equal(fromHunyuanLang("fil"), "tl");
    assert.equal(fromHunyuanLang(""), null);
  });
});

describe("hunyuanTranslate request shape", () => {
  it("logs in with a uuid device id and x-source pc_plugin, no credentials", async () => {
    const { calls, fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : sseResponse(OK_FRAMES)
    );
    await translate("login shape", "en", "zh", { fetchImpl, timeoutMs: 5000 });
    const login = calls.find((c) => c.url === ENDPOINT + LOGIN_PATH);
    assert.ok(login, "login request sent");
    assert.equal(login.init.method, "POST");
    assert.equal(login.init.headers["X-Source"], X_SOURCE);
    assert.equal(login.init.headers["Content-Type"], "application/json");
    assert.equal(login.init.credentials, "omit");
    assert.equal(login.init.headers.Authorization, undefined);
    const body = JSON.parse(login.init.body);
    assert.match(body.deviceId, /^[0-9a-f-]{36}$/i);
    assert.deepEqual(Object.keys(body), ["deviceId"]);
  });

  it("sends the five-field translate body with x-id / x-token headers", async () => {
    const { calls, fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : sseResponse(OK_FRAMES)
    );
    const result = await translate("  Hello  ", "en", "zh-TW", { fetchImpl, timeoutMs: 5000 });
    assert.equal(result.translatedText, "你好，世界");
    assert.equal(result.via, "tencent-hunyuan-free");
    const req = calls.find((c) => c.url === ENDPOINT + TRANSLATE_PATH);
    assert.ok(req);
    assert.equal(req.init.method, "POST");
    assert.equal(req.init.headers["X-Source"], X_SOURCE);
    assert.equal(req.init.headers["X-Id"], "u-1");
    assert.equal(req.init.headers["X-Token"], "t-1");
    assert.equal(req.init.headers.Accept, "text/event-stream");
    assert.equal(req.init.headers.Authorization, undefined);
    assert.equal(req.init.credentials, "omit");
    assert.deepEqual(JSON.parse(req.init.body), {
      source_text: "Hello",
      source_language: "en",
      target_language: "zh-TW",
      // web_auto 是整页场景：译文带 <x0> 占位标签，且 zh-TW 目标原样返回不译
      scene: "web_selection",
    });
  });

  it("keeps literal <xN> text in a translation untouched", async () => {
    // 当前 scene 不会吐占位标签，译文里字面的 <x1> 是用户内容，不能被当成标签剥掉
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH)
        ? loginOk()
        : sseResponse([
            { choices: [{ delta: { content: "Use <x1> tags" }, finish_reason: null }] },
            { choices: [{ delta: {}, finish_reason: "stop" }] },
          ])
    );
    const result = await translate("literal tags", "en", "zh", { fetchImpl, timeoutMs: 5000 });
    assert.equal(result.translatedText, "Use <x1> tags");
  });

  it("rejects a stream whose only content is whitespace", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH)
        ? loginOk()
        : sseResponse([
            { choices: [{ delta: { content: "   " }, finish_reason: null }] },
            { choices: [{ delta: {}, finish_reason: "stop" }] },
          ])
    );
    await assert.rejects(translate("whitespace only", "en", "zh", { fetchImpl, timeoutMs: 5000 }), /结果为空/);
  });

  it("treats a non-JSON data frame as an upstream error instead of dropping it", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH)
        ? loginOk()
        : sseResponse([{ raw: "rate limited" }])
    );
    await assert.rejects(translate("plain text error", "en", "zh", { fetchImpl, timeoutMs: 5000 }), /返回错误/);
  });

  it("does not send anything for an unsupported target language", async () => {
    const { calls, fetchImpl } = recordedFetch(() => loginOk());
    await assert.rejects(translate("hi", "en", "xx", { fetchImpl }), /不支持/);
    assert.equal(calls.length, 0);
  });
});

describe("hunyuanTranslate SSE parsing", () => {
  it("splits frames on blank lines and keeps the trailing partial frame", () => {
    const chunk =
      'data: {"choices":[{"delta":{"content":"a"}}]}\n\n' +
      'data: {"choices":[{"delta":{"content":"b"}}]}\n\n' +
      'data: {"choices":[{"delta":{"con';
    const { rest, frames } = takeSseFrames(chunk);
    assert.equal(frames.length, 2);
    assert.deepEqual(frames.map((f) => f.delta), ["a", "b"]);
    assert.ok(rest.startsWith('data: {"choices"'));
  });

  it("handles CRLF, multi-line data, [DONE] and finish stop", () => {
    const chunk =
      'data: {"choices":[{"delta":{"content":"x"}}],\r\ndata: "detected_language":"en"}\r\n\r\n' +
      "data: [DONE]\r\n\r\n";
    const { frames } = takeSseFrames(chunk);
    assert.equal(frames[0].delta, "x");
    assert.equal(frames[0].detected, "en");
    assert.equal(frames[1].done, true);
  });

  it("flags upstream errors, finish error and content filter", () => {
    const { frames } = takeSseFrames(
      'data: {"error":{"message":"boom"}}\n\n' +
        'data: {"choices":[{"finish_reason":"error"}]}\n\n' +
        'data: {"choices":[{"finish_reason":"content_filter"}]}\n\n' +
        'data: {"error":null,"choices":[{"delta":{"content":"ok"}}]}\n\n'
    );
    assert.equal(frames[0].error, "upstream");
    assert.equal(frames[1].error, "finish-error");
    assert.equal(frames[2].error, "content-filter");
    assert.equal(frames[3].error, null);
    assert.equal(frames[3].delta, "ok");
  });
});

describe("hunyuanTranslate streaming", () => {
  it("reports accumulated text through onChunk and ends with the full translation", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : sseResponse(OK_FRAMES)
    );
    const partials = [];
    const result = await translate("stream me", "en", "zh", {
      fetchImpl,
      timeoutMs: 5000,
      onChunk: (text) => partials.push(text),
    });
    assert.equal(result.translatedText, "你好，世界");
    assert.ok(partials.length >= 1, "onChunk called at least once");
    // 结束时补发最终累计值；中间每次都是上一次的前缀
    assert.equal(partials[partials.length - 1], "你好，世界");
    for (let i = 1; i < partials.length; i++) {
      assert.ok(partials[i].startsWith(partials[i - 1]), `${partials[i - 1]} → ${partials[i]}`);
    }
  });

  it("keeps translating when the onChunk consumer throws", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : sseResponse(OK_FRAMES)
    );
    const result = await translate("throwing consumer", "en", "zh", {
      fetchImpl,
      timeoutMs: 5000,
      onChunk: () => {
        throw new Error("render failed");
      },
    });
    assert.equal(result.translatedText, "你好，世界");
  });
});

describe("hunyuanTranslate auth and failures", () => {
  it("reuses one login across concurrent requests and caches results", async () => {
    let logins = 0;
    let translates = 0;
    const { fetchImpl } = recordedFetch((url) => {
      if (url.endsWith(LOGIN_PATH)) {
        logins += 1;
        return loginOk();
      }
      translates += 1;
      return sseResponse(OK_FRAMES);
    });
    const [a, b] = await Promise.all([
      translate("Hello", "en", "zh", { fetchImpl, timeoutMs: 5000 }),
      translate("World", "en", "zh", { fetchImpl, timeoutMs: 5000 }),
    ]);
    assert.equal(a.translatedText, "你好，世界");
    assert.equal(b.translatedText, "你好，世界");
    const before = translates;
    await translate("Hello", "en", "zh", { fetchImpl, timeoutMs: 5000 });
    assert.equal(translates, before, "cache hit sends no request");
    assert.equal(logins, 1);
  });

  it("re-logins once on 401 and succeeds", async () => {
    let logins = 0;
    let translates = 0;
    const { fetchImpl } = recordedFetch((url) => {
      if (url.endsWith(LOGIN_PATH)) {
        logins += 1;
        return loginOk();
      }
      translates += 1;
      // 第一次 translate 用旧 token 被拒，重登后第二次成功
      return translates === 1 ? emptyResponse : sseResponse(OK_FRAMES);
    });
    const result = await translate("Hello", "en", "zh", { fetchImpl, timeoutMs: 5000 });
    assert.equal(result.translatedText, "你好，世界");
    assert.equal(logins, 2);
    assert.equal(translates, 2);
  });

  it("fails when the token is rejected twice", async () => {
    let logins = 0;
    const { calls, fetchImpl } = recordedFetch((url) => {
      if (url.endsWith(LOGIN_PATH)) {
        logins += 1;
        return loginOk();
      }
      return emptyResponse;
    });
    await assert.rejects(translate("twice rejected", "en", "zh", { fetchImpl }), /HTTP 401/);
    assert.equal(logins, 2);
    assert.equal(calls.filter((c) => c.url.endsWith(TRANSLATE_PATH)).length, 2);
  });

  it("reports login failures without leaking the body", async () => {
    const { fetchImpl } = recordedFetch(() => jsonResponse(500, "secret internal"));
    await assert.rejects(translate("login down", "en", "zh", { fetchImpl }), (err) => {
      assert.match(err.message, /登录失败（HTTP 500）/);
      assert.doesNotMatch(err.message, /secret/);
      return true;
    });
  });

  it("surfaces the upstream message on a 400 and nothing else from the body", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH)
        ? loginOk()
        : jsonResponse(400, { code: 12000, message: "source_text 超过长度限制", debug: "internal" })
    );
    await assert.rejects(translate("too long", "en", "zh", { fetchImpl }), (err) => {
      assert.match(err.message, /HTTP 400：source_text 超过长度限制/);
      assert.doesNotMatch(err.message, /internal|12000/);
      return true;
    });
  });

  it("rejects malformed login payloads", async () => {
    const { fetchImpl } = recordedFetch(() => jsonResponse(200, { foo: 1 }));
    await assert.rejects(translate("bad login payload", "en", "zh", { fetchImpl }), /返回格式异常/);
  });

  it("rejects a stream that ends without a finish marker", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : sseResponse([OK_FRAMES[1]])
    );
    await assert.rejects(translate("no finish marker", "en", "zh", { fetchImpl }), /未正常结束/);
  });

  it("rejects a stream with no content", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH)
        ? loginOk()
        : sseResponse([{ choices: [{ delta: {}, finish_reason: "stop" }] }])
    );
    await assert.rejects(translate("empty stream", "en", "zh", { fetchImpl }), /结果为空/);
  });

  it("surfaces upstream error frames", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : sseResponse([{ error: { message: "x" } }])
    );
    await assert.rejects(translate("upstream error frame", "en", "zh", { fetchImpl }), /返回错误/);
  });

  it("reports content filter as a failure", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH)
        ? loginOk()
        : sseResponse([{ choices: [{ finish_reason: "content_filter" }] }])
    );
    await assert.rejects(translate("filtered content", "en", "zh", { fetchImpl }), /拒绝了该内容/);
  });

  it("reports upstream detected language with confidence only when source is auto", async () => {
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : sseResponse(OK_FRAMES)
    );
    const auto = await translate("detect me", "auto", "zh", { fetchImpl, timeoutMs: 5000 });
    assert.equal(auto.detectedLanguage, "en");
    assert.equal(auto.detectionConfidence, 0.98);
    const pinned = await translate("pinned source", "ja", "zh", { fetchImpl, timeoutMs: 5000 });
    assert.equal(pinned.detectedLanguage, undefined);
    assert.equal(pinned.detectionConfidence, undefined);
  });

  it("accepts a plain-string detected_language for robustness", () => {
    const { frames } = takeSseFrames('data: {"choices":[],"detected_language":"fr"}\n\n');
    assert.equal(frames[0].detected, "fr");
    assert.equal(frames[0].confidence, null);
  });

  it("rejects empty and oversized text before any request", async () => {
    const { calls, fetchImpl } = recordedFetch(() => loginOk());
    await assert.rejects(translate("   ", "en", "zh", { fetchImpl }), /不能为空/);
    await assert.rejects(
      translate("x".repeat(__test__.MAX_TEXT_LEN + 1), "en", "zh", { fetchImpl }),
      /长度上限/
    );
    assert.equal(calls.length, 0);
  });

  it("scales the timeout with text length and lets an explicit timeoutMs win", async () => {
    // 上游逐 token 吐译文、长文慢：4600 字符实测约 28 s，固定 30 s 会压线。
    // 不只测 helper：通过 translate 走一遍，核对实际传给请求的超时就是按长度算出来的那个
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : sseResponse(OK_FRAMES)
    );
    await translate("timeout wiring", "en", "zh", { fetchImpl });
    assert.equal(__test__.lastTimeoutMs, 30000 + "timeout wiring".length * 50);
    await translate("explicit timeout wins", "en", "zh", { fetchImpl, timeoutMs: 1234 });
    assert.equal(__test__.lastTimeoutMs, 1234);
    assert.equal(__test__.timeoutFor("x".repeat(2000), undefined), 30000 + 2000 * 50);
  });

  it("aborts a stream that goes silent via the idle watchdog", async () => {
    // 流打开后一直不吐数据：空闲看门狗先于总预算把它收回
    __test__.setIdleTimeout(30);
    const stalled = {
      ok: true,
      status: 200,
      headers: { get: () => "text/event-stream" },
      body: {
        getReader() {
          return {
            read: () => new Promise(() => {}),
            async cancel() {},
            releaseLock() {},
          };
        },
      },
    };
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : stalled
    );
    await assert.rejects(
      translate("idle stream", "en", "zh", { fetchImpl, timeoutMs: 60000 }),
      /空闲超时/
    );
  });

  it("still enforces the total budget even if data keeps trickling in", async () => {
    // 每 10ms 吐一字节、永不结束：看门狗不会触发，必须由总预算收回
    __test__.setIdleTimeout(200);
    const trickle = {
      ok: true,
      status: 200,
      headers: { get: () => "text/event-stream" },
      body: {
        getReader() {
          return {
            async read() {
              await new Promise((r) => setTimeout(r, 10));
              return { done: false, value: new TextEncoder().encode("data: {}\n\n") };
            },
            async cancel() {},
            releaseLock() {},
          };
        },
      },
    };
    const { fetchImpl } = recordedFetch((url) =>
      url.endsWith(LOGIN_PATH) ? loginOk() : trickle
    );
    await assert.rejects(
      translate("trickle stream", "en", "zh", { fetchImpl, timeoutMs: 80 }),
      /请求超时/
    );
  });

  it("honours cancellation before any request", async () => {
    const { calls, fetchImpl } = recordedFetch(() => loginOk());
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(translate("already cancelled", "en", "zh", { fetchImpl, signal: controller.signal }), (err) => {
      assert.equal(err.name, "AbortError");
      return true;
    });
    assert.equal(calls.length, 0);
  });

  it("does not let one caller's cancel abort the shared login other callers are waiting on", async () => {
    // 登录挂起时 A 取消：登录要继续完成，B 拿到译文，只有 A 收到 AbortError
    let releaseLogin;
    const loginGate = new Promise((resolve) => { releaseLogin = resolve; });
    let logins = 0;
    const { fetchImpl } = recordedFetch(async (url) => {
      if (url.endsWith(LOGIN_PATH)) {
        logins += 1;
        await loginGate;
        return loginOk();
      }
      return sseResponse(OK_FRAMES);
    });
    const a = new AbortController();
    const pA = translate("caller a", "en", "zh", { fetchImpl, signal: a.signal, timeoutMs: 5000 });
    const pB = translate("caller b", "en", "zh", { fetchImpl, timeoutMs: 5000 });
    await new Promise((r) => setTimeout(r, 10));
    a.abort();
    releaseLogin();
    await assert.rejects(pA, (err) => err.name === "AbortError");
    const b = await pB;
    assert.equal(b.translatedText, "你好，世界");
    assert.equal(logins, 1);
  });

  it("recovers when a login response body stalls: the login times out and the next call re-logins", async () => {
    // 响应头到了、响应体永不结束：登录超时必须覆盖到读完响应体，
    // 否则共享的 inflight 永远挂起，这个上下文里的混元引擎会整体失效
    __test__.setLoginTimeout(30);
    let logins = 0;
    const stalled = () => ({
      ok: true,
      status: 200,
      headers: { get: () => "application/json" },
      body: new ReadableStream({
        start() {
          /* 永不 enqueue、永不 close */
        },
      }),
    });
    const { fetchImpl } = recordedFetch((url) => {
      if (url.endsWith(LOGIN_PATH)) {
        logins += 1;
        return logins === 1 ? stalled() : loginOk();
      }
      return sseResponse(OK_FRAMES);
    });
    await assert.rejects(
      translate("stalled login body", "en", "zh", { fetchImpl, timeoutMs: 5000 }),
      /登录请求超时/
    );
    // 第二次必须重新登录并成功，而不是挂在第一次的 inflight 上
    const r = await translate("after stalled login", "en", "zh", { fetchImpl, timeoutMs: 5000 });
    assert.equal(r.translatedText, "你好，世界");
    assert.equal(logins, 2);
  });
});
