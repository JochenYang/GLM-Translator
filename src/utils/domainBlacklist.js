/**
 * Domain blacklist matching for selection translate (pure).
 */

/**
 * Strip an optional trailing :port, keeping bracketed IPv6 literals intact.
 * @param {string} value
 * @returns {string}
 */
function stripPort(value) {
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    return end === -1 ? value : value.slice(0, end + 1);
  }
  return value.replace(/:\d+$/, "");
}

/**
 * Normalize a host or user-entered blacklist entry (strip protocol, path, port,
 * trailing dots, lower-case). Accepts full URLs ("https://github.com/x"),
 * host:port ("localhost:3000") and protocol-relative ("//example.com/x").
 * @param {string} host
 * @returns {string}
 */
export function normalizeHost(host) {
  if (!host) return "";
  let value = String(host).trim().toLowerCase();
  if (!value) return "";

  // 完整 URL 先交给 URL 解析，避免手写规则漏掉端口/凭据/查询串
  if (/^[a-z][a-z0-9+.-]*:\/\//.test(value)) {
    try {
      return stripPort(new URL(value).hostname).replace(/\.+$/, "");
    } catch {
      /* 非法 URL 回退到下面的字符串处理 */
    }
  }

  // 协议相对地址与路径/查询/片段
  value = value.replace(/^\/\//, "");
  value = value.split(/[/?#]/)[0];
  value = stripPort(value);
  return value.replace(/\.+$/, "");
}

/**
 * Check whether hostname matches a blacklist entry.
 * Entry may be exact host or leading-dot / bare domain for subdomain match.
 * Examples: "github.com", ".github.com", "www.github.com"
 *
 * @param {string} hostname - e.g. location.hostname
 * @param {string[]|string} blacklist
 * @returns {boolean}
 */
export function isDomainBlacklisted(hostname, blacklist) {
  const host = normalizeHost(hostname);
  if (!host) return false;

  let list = blacklist;
  if (typeof list === "string") {
    list = list
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (!Array.isArray(list) || list.length === 0) return false;

  for (const raw of list) {
    const entry = normalizeHost(raw);
    if (!entry) continue;

    // Leading dot: match domain and all subdomains
    if (entry.startsWith(".")) {
      const base = entry.slice(1);
      if (host === base || host.endsWith("." + base)) return true;
      continue;
    }

    if (host === entry) return true;
    // bare domain also matches subdomains (github.com → www.github.com)
    if (host.endsWith("." + entry)) return true;
  }

  return false;
}

/**
 * Parse user textarea input into a clean blacklist array.
 * @param {string} text
 * @returns {string[]}
 */
export function parseBlacklistInput(text) {
  if (!text) return [];
  return String(text)
    .split(/[\n,]/)
    .map((s) => normalizeHost(s))
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i);
}
