/**
 * 设计层的配置守卫：这两处写错时构建照常通过，只有看渲染或翻产物才能发现。
 * Run: node --test tests/unit/uiDesignTokens.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(import.meta.url);
const tailwind = require(join(root, "tailwind.config.cjs"));

describe("tailwind design configuration", () => {
  it("maps the ease-out / ease-in-out utilities to the design curves", () => {
    const timing = tailwind.theme.extend.transitionTimingFunction;
    // 键名必须是 Tailwind 的主题键 out / in-out；写成 "ease-out" 会另生成一个没人用的类，
    // 真正的 ease-out 仍是 Tailwind 默认曲线
    assert.equal(timing.out, "cubic-bezier(0.16, 1, 0.3, 1)");
    assert.equal(timing["in-out"], "cubic-bezier(0.77, 0, 0.175, 1)");
    assert.equal(Object.hasOwn(timing, "ease-out"), false);
    assert.equal(Object.hasOwn(timing, "ease-in-out"), false);
  });

  it("scans the stylesheet itself so component classes survive tree-shaking", () => {
    // @layer components 里的类会被按「是否被引用」裁剪；模板还没写到的新类会静默丢失
    assert.ok(tailwind.content.includes("./src/assets/tailwind.css"));
  });

  it("drives dark mode from the data-theme attribute", () => {
    assert.deepEqual(tailwind.darkMode, ["selector", '[data-theme="dark"]']);
  });

  it("points the semantic colors at theme variables instead of a palette", () => {
    const colors = tailwind.theme.extend.colors;
    assert.equal(colors.primary.DEFAULT, "var(--gt-primary)");
    assert.equal(colors.gt.text["2"], "var(--gt-text-2)");
    assert.equal(colors.gt.surface["2"], "var(--gt-surface-2)");
    assert.equal(colors.accent.DEFAULT, "var(--gt-accent)");
  });
});
