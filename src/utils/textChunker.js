/**
 * 文本分块工具
 * 目标：把任意长度文本拆分为不超过 maxChunkSize 字符的块，
 *       尽量保留段落/句子语义边界，且不破坏原文内容。
 *
 * 两个 API：
 *   - chunkTextWithSeparators(text, max) -> [{ text, sep }]
 *     text 为块内容；sep 为「该块之后、下一块之前」的原始分隔符。
 *     parts.map(p => p.text + p.sep).join('') 可无损还原原文。
 *   - chunkText(text, max) -> string[]
 *     兼容旧签名：每块都附带自己的 sep，parts.join('') 即原文。
 *
 * 切点优先级（与旧实现一致）：段落空行 > 句末标点 > 单换行 > 空格 > 硬切。
 * 句末标点会排除缩写、小数、域名/文件名内部的点；代码围栏（``` / ~~~）
 * 内部不切，只有围栏本身超长时才退回硬切。
 */

const DEFAULT_MAX_CHUNK_SIZE = 2000;

// 常见缩写（不含末尾的点）。单个字母（人名首字母、e.g. / i.e. 的尾巴）另行判断。
const ABBREVIATIONS = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
  "sr",
  "jr",
  "st",
  "vs",
  "etc",
  "eg",
  "ie",
  "fig",
  "figs",
  "no",
  "vol",
  "ch",
  "al",
  "inc",
  "ltd",
  "co",
  "corp",
  "dept",
  "est",
  "approx",
  "min",
  "max",
  "sec",
  "hr",
  "hrs",
  "bros",
  "mt",
  "gov",
  "sgt",
  "capt",
  "gen",
  "col",
  "lt",
  "cmdr",
  "rev",
  "hon",
  "dist",
  "ave",
  "blvd",
  "rd",
  "appt",
  "apt",
]);

function isBlank(str) {
  return !str || !str.trim();
}

function hardSplitPoint(text, size) {
  // 避免把代理对（emoji 等）从中间切开。
  if (size > 1) {
    const code = text.charCodeAt(size - 1);
    if (code >= 0xd800 && code <= 0xdbff) return size - 1;
  }
  return size;
}

/**
 * 标记代码围栏区间 [start, end)：覆盖围栏行本身到闭合行行尾。
 * 只有围栏内部（start, end）不切，围栏边界本身可以切。
 * 未闭合的围栏视为延伸到文本结尾。
 */
function findFenceRanges(text) {
  const ranges = [];
  const lines = text.split("\n");
  let offset = 0;
  let fence = null;
  for (const line of lines) {
    const m = /^[ \t]*(`{3,}|~{3,})/.exec(line);
    if (m) {
      const marker = m[1][0];
      if (!fence) {
        fence = { start: offset, end: offset + line.length, marker };
      } else if (marker === fence.marker) {
        fence.end = offset + line.length;
        ranges.push(fence);
        fence = null;
      }
    }
    offset += line.length + 1;
  }
  if (fence) {
    fence.end = text.length;
    ranges.push(fence);
  }
  return ranges;
}

function isInsideFence(at, ranges) {
  return ranges.some((r) => at > r.start && at < r.end);
}

/** dotIndex 处的「.」是否属于缩写（Dr. / e.g. / U.S. / J. 等） */
function isAbbreviationDot(text, dotIndex) {
  if (text[dotIndex] !== ".") return false;
  const before = text.slice(Math.max(0, dotIndex - 40), dotIndex);
  const m = /([A-Za-z][A-Za-z.]*)$/.exec(before);
  if (!m) return false;
  const token = m[1];
  if (token.length === 1) return true;
  if (token.includes(".")) {
    const segments = token.split(".").filter(Boolean);
    if (segments.length > 1 && segments.every((s) => s.length <= 1)) return true;
  }
  const bare = token.replace(/\.+$/, "").toLowerCase();
  return ABBREVIATIONS.has(bare);
}

/** 位置 at（空格/换行起点）是否紧跟在一个缩写点之后 */
function isAfterAbbreviation(text, at) {
  return at > 0 && text[at - 1] === "." && isAbbreviationDot(text, at - 1);
}

function collectParagraphCandidates(text) {
  const out = [];
  for (const m of text.matchAll(/\n[ \t]*\n[ \t]*/g)) {
    out.push({ at: m.index, sep: m[0] });
  }
  return out;
}

function collectSentenceCandidates(text) {
  const out = [];
  // 句末标点 + 可选右引号/右括号 + 跟随的空白（空格或单个换行加缩进）
  const re = /([.!?。！？…]+)([”’"'」』）)\]]*)([ \t]*(?:\r?\n[ \t]*)?)/g;
  for (const m of text.matchAll(re)) {
    const punct = m[1];
    const at = m.index + punct.length + m[2].length;
    const sep = m[3];
    // 西文标点后必须跟空白或文本结束，否则是域名、小数等内部点；
    // 中日韩的句末标点后面通常直接接下一句、没有空格，照样可以切。
    const isCjkPunct = /^[。！？…]/.test(punct);
    if (!sep && at < text.length && !isCjkPunct) continue;
    if (punct === "." && isAbbreviationDot(text, at - 1)) continue;
    out.push({ at, sep });
  }
  return out;
}

function collectNewlineCandidates(text) {
  const out = [];
  for (const m of text.matchAll(/\n/g)) {
    const at = m.index;
    if (isAfterAbbreviation(text, at)) continue;
    out.push({ at, sep: "\n" });
  }
  return out;
}

function collectSpaceCandidates(text) {
  const out = [];
  for (const m of text.matchAll(/[ \t]+/g)) {
    const at = m.index;
    if (isAfterAbbreviation(text, at)) continue;
    out.push({ at, sep: m[0] });
  }
  return out;
}

/** 同类候选中取「最靠后且整块（含分隔符）不超过上限、且不在代码围栏内」的一个。 */
function pickCandidate(list, maxSize, fences) {
  let best = null;
  for (const c of list) {
    if (c.at <= 0) continue;
    if (c.at > maxSize) break;
    if (c.at + c.sep.length > maxSize) continue;
    if (isInsideFence(c.at, fences)) continue;
    best = c;
  }
  return best;
}

function findCutPoint(text, maxSize) {
  if (text.length <= maxSize) return { at: text.length, sep: "" };

  const fences = findFenceRanges(text);
  const groups = [
    collectParagraphCandidates(text),
    collectSentenceCandidates(text),
    collectNewlineCandidates(text),
    collectSpaceCandidates(text),
  ];
  for (const group of groups) {
    const found = pickCandidate(group, maxSize, fences);
    if (found) return found;
  }

  // 兜底硬切：围栏本身超长时也只能切在围栏内部。
  return { at: hardSplitPoint(text, maxSize), sep: "" };
}

/**
 * 分块并保留每块之后的分隔符，用于无损还原原文。
 * @param {string} text
 * @param {number} [maxChunkSize]
 * @returns {{ text: string, sep: string }[]}
 */
export function chunkTextWithSeparators(
  text,
  maxChunkSize = DEFAULT_MAX_CHUNK_SIZE
) {
  if (text == null) return [];
  const src = String(text);
  if (isBlank(src)) return [];
  if (src.length <= maxChunkSize) return [{ text: src, sep: "" }];

  const parts = [];
  let cursor = 0;
  while (cursor < src.length) {
    const remaining = src.slice(cursor);
    if (remaining.length <= maxChunkSize) {
      parts.push({ text: remaining, sep: "" });
      break;
    }
    const { at, sep } = findCutPoint(remaining, maxChunkSize);
    const piece = remaining.slice(0, at);
    if (!piece) break;
    parts.push({ text: piece, sep });
    cursor += at + sep.length;
  }

  if (!parts.length) return [{ text: src, sep: "" }];

  // 若最后一次切点把分隔符吞在末尾，内容要回填到上一块，保证无损。
  const last = parts[parts.length - 1];
  if (last.sep) {
    last.text += last.sep;
    last.sep = "";
  }
  return parts;
}

export function chunkText(text, maxChunkSize = DEFAULT_MAX_CHUNK_SIZE) {
  return chunkTextWithSeparators(text, maxChunkSize).map((p) => p.text + p.sep);
}

export function estimateChunkCount(text, maxChunkSize = DEFAULT_MAX_CHUNK_SIZE) {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / maxChunkSize));
}

export const CHUNKER_DEFAULTS = {
  maxChunkSize: DEFAULT_MAX_CHUNK_SIZE,
};
