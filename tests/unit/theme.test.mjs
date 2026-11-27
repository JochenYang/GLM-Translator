/**
 * 主题解析的纯函数：缺省跟随系统、非法值回落、显式选择优先、切换在亮暗之间翻转。
 * Run: node --test tests/unit/theme.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  THEME_STORAGE_KEY,
  VALID_THEMES,
  nextTheme,
  resolveTheme,
} from "../../src/utils/theme.js";

describe("theme resolution", () => {
  it("follows the system preference when nothing is stored", () => {
    assert.equal(resolveTheme(null, true), "dark");
    assert.equal(resolveTheme(null, false), "light");
    assert.equal(resolveTheme(undefined, true), "dark");
  });

  it("falls back to the system preference for values that are not a theme", () => {
    for (const invalid of ["", "blue", "DARK", 0, {}, true]) {
      assert.equal(resolveTheme(invalid, false), "light", String(invalid));
      assert.equal(resolveTheme(invalid, true), "dark", String(invalid));
    }
  });

  it("prefers an explicit choice over the system preference", () => {
    assert.equal(resolveTheme("dark", false), "dark");
    assert.equal(resolveTheme("light", true), "light");
  });

  it("toggles between light and dark", () => {
    assert.equal(nextTheme("dark"), "light");
    assert.equal(nextTheme("light"), "dark");
    // 属性缺失（挂载早期）时切到暗色，与"当前不是暗色"的语义一致
    assert.equal(nextTheme(undefined), "dark");
  });

  it("keeps the theme in its own sync key, apart from stored secrets", () => {
    assert.equal(THEME_STORAGE_KEY, "theme");
    assert.deepEqual(VALID_THEMES, ["light", "dark"]);
  });
});
