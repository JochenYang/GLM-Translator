/**
 * 挑选厂商生效配置的守卫：全量列表里必须先按厂商收窄。
 * 背景：弹窗里为「不是当前正在用」的引擎选模型时，曾把模型写到当前引擎的配置上。
 * Run: node --test tests/unit/providerConfigs.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { pickActiveConfigId } from "../../src/utils/providerConfigs.js";

const ALL = [
  { id: "deepseek_1", provider: "deepseek", model: "deepseek-flash" },
  { id: "glm_1", provider: "glm", model: "glm-4.7-flash" },
  { id: "glm_2", provider: "glm", model: "glm-5.3" },
  { id: "bilibili_1", provider: "bilibili", model: "Index-Translate-9B" },
];

describe("pickActiveConfigId", () => {
  it("never returns a config that belongs to another provider", () => {
    // 当前正在用的是 deepseek，却要为 glm 挑配置：不能命中 deepseek_1
    const picked = pickActiveConfigId(ALL, "glm", ["deepseek_1", "deepseek_1"]);
    assert.equal(picked, "glm_1");
    assert.notEqual(picked, "deepseek_1");
  });

  it("prefers the id that is actually in use when it belongs to the target provider", () => {
    assert.equal(pickActiveConfigId(ALL, "glm", ["glm_2", "glm_1"]), "glm_2");
    assert.equal(pickActiveConfigId(ALL, "glm", ["", "glm_2"]), "glm_2");
  });

  it("falls back to the first config of the target provider", () => {
    assert.equal(pickActiveConfigId(ALL, "glm", ["deepseek_1"]), "glm_1");
    assert.equal(pickActiveConfigId(ALL, "glm", []), "glm_1");
  });

  it("returns an empty string when the provider has no config", () => {
    assert.equal(pickActiveConfigId(ALL, "hunyuan", ["deepseek_1"]), "");
    assert.equal(pickActiveConfigId([], "glm"), "");
    assert.equal(pickActiveConfigId(undefined, "glm"), "");
  });
});
