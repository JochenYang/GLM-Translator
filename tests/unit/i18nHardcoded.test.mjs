/**
 * 硬编码中文守卫：界面文件里的字符串字面量、模板字符串与 Vue 模板文本不应直接写中文，
 * 用户可见文案必须走 t(key)。
 *
 * 判定方式：去掉注释后按行扫描 \u4e00-\u9fff；命中必须在 ALLOWLIST 里登记。
 * 允许列表按「文件 + 片段 + 理由」登记，一个片段可覆盖多行；不再命中的条目不报错
 * （其他任务修完后由维护者清理过期条目，用于逐步清零）。
 *
 * 失败输出形如 `文件:行号: 片段`，便于逐条清零。
 * Run: node --test tests/unit/i18nHardcoded.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const FILES = [
  "src/popup/Popup.vue",
  "src/options/Options.vue",
  "src/components/ProviderSetup.vue",
  "src/content/content.js",
];

const CHINESE = /[\u4e00-\u9fff]/;

// 理由常量：同一类命中共用一个理由，避免逐条重复措辞
const DEV_LOG = "仅控制台调试日志，非用户可见文案（长期允许）";

const entry = (file, contains, reason) => ({ file, contains, reason });

/**
 * 允许列表。每项：
 * - file：相对仓库根的文件路径
 * - contains：命中行里必须包含的原文片段（覆盖该文件当前所有已登记命中）
 * - reason：为什么暂时允许
 */
const ALLOWLIST = [
  // 每条的片段都带 console. 前缀：只放行调试日志本身。
  // 同样的文字若出现在 alert、模板或普通字符串里，仍会被拦下。
  // ---- src/popup/Popup.vue ----
  entry("src/popup/Popup.vue", 'console.error("加载翻译引擎失败', DEV_LOG),
  entry("src/popup/Popup.vue", 'console.error("切换翻译引擎失败', DEV_LOG),
  entry("src/popup/Popup.vue", 'console.error("保存语言设置失败', DEV_LOG),
  entry("src/popup/Popup.vue", 'console.error("图片翻译错误', DEV_LOG),
  entry("src/popup/Popup.vue", 'console.error("翻译错误', DEV_LOG),
  entry("src/popup/Popup.vue", 'console.error("复制失败', DEV_LOG),
  entry("src/popup/Popup.vue", 'console.error("加载设置失败', DEV_LOG),

  // ---- src/options/Options.vue ----
  entry("src/options/Options.vue", 'console.error("加载设置失败', DEV_LOG),
  entry("src/options/Options.vue", 'console.error("保存设置失败', DEV_LOG),

  // ---- src/components/ProviderSetup.vue ----
  entry("src/components/ProviderSetup.vue", 'console.error("删除配置失败', DEV_LOG),
  entry("src/components/ProviderSetup.vue", 'console.error("加载配置失败', DEV_LOG),
  entry("src/components/ProviderSetup.vue", 'console.error("保存配置失败', DEV_LOG),
  entry("src/components/ProviderSetup.vue", 'console.error("加载提供商配置失败', DEV_LOG),

  // ---- src/content/content.js ----
  entry("src/content/content.js", 'console.error("初始化划词翻译失败', DEV_LOG),
  entry("src/content/content.js", 'console.error("处理选中文本错误', DEV_LOG),
  entry("src/content/content.js", 'console.error("复制失败', DEV_LOG),
];

/**
 * 去掉注释但保留字符串与模板内容：
 * - `//` 行注释、`/* *\/` 块注释、`<!-- -->` HTML 注释
 * - 引号内的 `//`（如 https://）不算注释
 * 已知限制：不识别正则字面量；四个目标文件内没有带引号的非平凡正则。
 */
function stripComments(source) {
  let out = "";
  let state = "code";
  let i = 0;
  const n = source.length;
  while (i < n) {
    const c = source[i];
    const next = source[i + 1];
    if (state === "code") {
      if (c === "/" && next === "/") {
        state = "line";
        out += "  ";
        i += 2;
        continue;
      }
      if (c === "/" && next === "*") {
        state = "block";
        out += "  ";
        i += 2;
        continue;
      }
      if (c === "<" && source.startsWith("<!--", i)) {
        state = "html";
        out += "    ";
        i += 4;
        continue;
      }
      if (c === "'" || c === '"' || c === "`") {
        state = c === "'" ? "sq" : c === '"' ? "dq" : "bt";
        out += c;
        i++;
        continue;
      }
      out += c;
      i++;
      continue;
    }
    if (state === "line") {
      if (c === "\n") {
        state = "code";
        out += c;
      } else {
        out += " ";
      }
      i++;
      continue;
    }
    if (state === "block") {
      if (c === "*" && next === "/") {
        state = "code";
        out += "  ";
        i += 2;
      } else {
        out += c === "\n" ? "\n" : " ";
        i++;
      }
      continue;
    }
    if (state === "html") {
      if (source.startsWith("-->", i)) {
        state = "code";
        out += "   ";
        i += 3;
      } else {
        out += c === "\n" ? "\n" : " ";
        i++;
      }
      continue;
    }
    // 字符串内部：保留内容，只处理转义与结束引号
    if (c === "\\") {
      out += c + (next ?? "");
      i += 2;
      continue;
    }
    const quote = state === "sq" ? "'" : state === "dq" ? '"' : "`";
    if (c === quote) {
      state = "code";
      out += c;
      i++;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

/** 收集某个文件里去注释后仍含中文的行 */
function collectHits(file) {
  const raw = readFileSync(join(ROOT, file), "utf8");
  const hits = [];
  stripComments(raw)
    .split("\n")
    .forEach((line, index) => {
      if (CHINESE.test(line)) {
        hits.push({ file, line: index + 1, text: line.trim() });
      }
    });
  return hits;
}

describe("界面文件不含未登记的中文文案", () => {
  it("允许列表的每一项目标文件都存在", () => {
    for (const item of ALLOWLIST) {
      assert.ok(FILES.includes(item.file), `允许列表里的文件不在扫描范围：${item.file}`);
    }
  });

  it("所有中文命中都已登记允许列表", () => {
    const unexpected = [];
    for (const file of FILES) {
      const entries = ALLOWLIST.filter((item) => item.file === file);
      for (const hit of collectHits(file)) {
        // 登记为调试日志的条目，还要求整行就是一个 console 调用：
        // 同一行里的第二个中文字符串不能借日志过关。
        const allowed = entries.some(
          (item) =>
            hit.text.includes(item.contains) &&
            (!item.contains.startsWith("console.") ||
              /^\s*console\.\w+\(/.test(hit.text))
        );
        if (!allowed) unexpected.push(`${hit.file}:${hit.line}: ${hit.text}`);
      }
    }
    assert.deepEqual(
      unexpected,
      [],
      `以下中文文案未登记允许列表，请改用 t(key)，或登记理由：\n${unexpected.join("\n")}`,
    );
  });
});
