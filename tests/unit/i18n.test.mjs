/**
 * i18n 守卫：zh/en 键集合与占位符对齐、语言名本地化、t() 参数替换安全、朗读键已清理。
 * Run: node --test tests/unit/i18n.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";

const { __translations, t, getLanguageDisplayName, getLanguageDisplayNameIn } =
  await import("../../src/utils/i18n.js");
const { allLanguages } = await import("../../src/common/languages.js");

// 当前翻译表是扁平键；保留递归以兼容将来可能出现的嵌套写法
function flatten(table, prefix = "", out = {}) {
  for (const [key, value] of Object.entries(table)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object") flatten(value, path, out);
    else out[path] = value;
  }
  return out;
}

const PLACEHOLDER = /{([a-zA-Z0-9_]+)}/g;

function placeholders(text) {
  const found = new Set();
  for (const match of String(text).matchAll(PLACEHOLDER)) found.add(match[1]);
  return [...found].sort();
}

const zh = flatten(__translations.zh);
const en = flatten(__translations.en);

describe("zh / en 文案表对齐", () => {
  it("两段扁平化后的键集合完全一致", () => {
    assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort());
  });

  it("没有空字符串文案", () => {
    for (const [lang, table] of [["zh", zh], ["en", en]]) {
      for (const [key, value] of Object.entries(table)) {
        assert.ok(
          String(value).trim().length > 0,
          `${lang} 的 ${key} 是空文案`,
        );
      }
    }
  });

  it("同名键在两段里的占位符集合一致", () => {
    for (const key of Object.keys(zh)) {
      assert.deepEqual(
        placeholders(zh[key]),
        placeholders(en[key]),
        `${key} 的占位符在 zh / en 不一致`,
      );
    }
  });
});

describe("语言显示名称", () => {
  it("覆盖 allLanguages 的全部语言码与 auto，不返回裸代码", () => {
    const codes = [...Object.keys(allLanguages), "auto"];
    for (const lang of ["zh", "en"]) {
      for (const code of codes) {
        const name = getLanguageDisplayNameIn(code, lang);
        assert.ok(name && name.length > 0, `${lang} 下 ${code} 没有显示名`);
        assert.notEqual(name, code, `${lang} 下 ${code} 未本地化`);
      }
    }
  });

  it("随界面语言返回对应译名", () => {
    assert.equal(getLanguageDisplayNameIn("zh-TW", "zh"), "繁体中文");
    assert.equal(getLanguageDisplayNameIn("zh-TW", "en"), "Traditional Chinese");
    assert.equal(getLanguageDisplayNameIn("ja", "zh"), "日语");
    assert.equal(getLanguageDisplayNameIn("ja", "en"), "Japanese");
    assert.equal(getLanguageDisplayNameIn("auto", "zh"), "自动检测");
    assert.equal(getLanguageDisplayNameIn("auto", "en"), "Auto Detect");
  });

  it("getLanguageDisplayName 按当前界面语言（默认 zh）取值", () => {
    assert.equal(getLanguageDisplayName("en"), getLanguageDisplayNameIn("en", "zh"));
    assert.notEqual(getLanguageDisplayName("en"), "en");
  });
});

describe("t() 参数替换", () => {
  it("参数值里的 $& / $1 / $` 原样输出，不被当作替换模式", () => {
    assert.equal(t("popup.status.detected", { lang: "A$&B" }), "检测：A$&B");
    assert.equal(t("popup.status.detected", { lang: "$1 $$ $`" }), "检测：$1 $$ $`");
  });

  it("多个占位符与同名占位符都完整替换", () => {
    assert.equal(
      t("popup.status.translatingChunks", { current: 1, total: 3 }),
      "正在翻译 1/3 段…",
    );
  });

  it("缺键时返回键名本身（调用方兜底需比较返回值）", () => {
    assert.equal(t("no.such.key"), "no.such.key");
  });
});

describe("朗读下线后的文案键清理", () => {
  it("朗读与语音设置键已删除", () => {
    const removed = [
      "popup.speakInput",
      "popup.speakResult",
      "popup.stopSpeech",
    ];
    for (const key of removed) {
      assert.equal(key in zh, false, `zh 仍残留 ${key}`);
      assert.equal(key in en, false, `en 仍残留 ${key}`);
    }
    const voiceKeys = Object.keys(zh).filter((key) => key.startsWith("settings.voice."));
    assert.deepEqual(voiceKeys, [], `仍残留语音设置键：${voiceKeys.join(", ")}`);
  });
});
