/**
 * Known provider origins for MV3 host_permissions (least privilege).
 */

export const KNOWN_PROVIDER_ORIGINS = [
  "https://open.bigmodel.cn/*",
  "https://ark.cn-beijing.volces.com/*",
  "https://api.siliconflow.cn/*",
  "https://tokenhub.tencentmaas.com/*",
  "https://dashscope.aliyuncs.com/*",
  "https://api.deepseek.com/*",
  "https://dict.youdao.com/*",
  "https://openapi.youdao.com/*",
  "https://edge.microsoft.com/*",
  "https://translate.google.com/*",
  "https://translate.googleapis.com/*",
  "https://cn.bing.com/*",
  "https://transmart.qq.com/*",
  "https://translate.hunyuan.tencent.com/*",
  "https://index-translate.bilibili.com/*",
];

// 本机开发地址：以任意协议（http/https）访问都不算明文传输风险。
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/**
 * 自定义 API 地址分类，供设置页决定是否提示「非 https 会明文传输 Key」。
 *
 * 返回值语义：
 * - ok: 地址格式与协议可用（普通 http 也算可用，风险由 insecure 标记，调用方
 *   仍可申请权限并给出警告）
 * - insecure: 会以明文传输 API Key（http 且非本机地址）
 * - local: 本机开发地址（localhost / 127.0.0.1 / ::1，任意协议）
 * - reason: "https" | "local" | "insecure-http" | "invalid"
 *
 * @param {string} url
 * @returns {{ ok: boolean, insecure: boolean, local: boolean, reason: string }}
 */
export function classifyCustomUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, insecure: false, local: false, reason: "invalid" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, insecure: false, local: false, reason: "invalid" };
  }
  const local = LOCAL_HOSTNAMES.has(parsed.hostname.toLowerCase());
  if (parsed.protocol === "https:") {
    return { ok: true, insecure: false, local, reason: "https" };
  }
  if (local) {
    return { ok: true, insecure: false, local: true, reason: "local" };
  }
  return { ok: true, insecure: true, local: false, reason: "insecure-http" };
}

/**
 * Extract origin pattern for chrome.permissions from a URL.
 * http 也允许解析：不安全地址由 classifyCustomUrl 标记，权限申请仍需要 pattern。
 * @param {string} url
 * @returns {string|null}
 */
export function originPatternFromUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return `${u.protocol}//${u.host}/*`;
  } catch {
    return null;
  }
}

/**
 * Whether URL is a known provider origin (no extra permission needed).
 * @param {string} url
 * @returns {boolean}
 */
export function isKnownProviderUrl(url) {
  const pattern = originPatternFromUrl(url);
  if (!pattern) return false;
  return KNOWN_PROVIDER_ORIGINS.some((p) => {
    // compare host part
    try {
      const known = new URL(p.replace("/*", "/"));
      const actual = new URL(url);
      return known.host === actual.host && known.protocol === actual.protocol;
    } catch {
      return false;
    }
  });
}
