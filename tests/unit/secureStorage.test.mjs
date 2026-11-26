/**
 * secureStorage / providerOrigins 纯函数与选择逻辑：
 * 密钥字段识别（appSecret / secret）、迁移结果、自定义地址分类、选中引擎无配置时的行为。
 * Run: node --test tests/unit/secureStorage.test.mjs
 */
import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";

const {
  hasSecretFields,
  planSecretsMigration,
  getSelectedApiConfig,
} = await import("../../src/utils/secureStorage.js");
const { classifyCustomUrl, originPatternFromUrl } = await import(
  "../../src/utils/providerOrigins.js"
);

describe("hasSecretFields", () => {
  it("recognises appSecret and legacy secret fields", () => {
    assert.equal(hasSecretFields({ appSecret: "x" }), true);
    assert.equal(hasSecretFields({ secret: "x" }), true);
    assert.equal(hasSecretFields({ apiKey: "x" }), true);
    assert.equal(hasSecretFields({ key: "x" }), true);
    assert.equal(
      hasSecretFields({ headers: { Authorization: "Bearer fake" } }),
      true
    );
  });

  it("ignores empty or secret-free objects", () => {
    assert.equal(hasSecretFields({ appSecret: "" }), false);
    assert.equal(hasSecretFields({ headers: {} }), false);
    assert.equal(hasSecretFields({ provider: "glm", model: "m" }), false);
    assert.equal(hasSecretFields(null), false);
  });
});

describe("planSecretsMigration with appSecret-only configs", () => {
  it("moves appSecret from savedApis into secrets and strips it from meta", () => {
    const plan = planSecretsMigration({
      savedApis: [
        {
          id: "youdao_1",
          provider: "youdao",
          appKey: "fake-app-key",
          appSecret: "fake-app-secret",
          model: "m",
        },
      ],
      existingSecrets: {},
    });

    assert.equal(plan.didMigrateSecrets, true);
    assert.equal(plan.secrets.youdao_1.appSecret, "fake-app-secret");
    assert.equal(plan.secrets.youdao_1.apiKey, undefined);
    // sync 侧 meta 不得残留 appSecret
    assert.equal(plan.savedApis[0].appSecret, undefined);
    assert.equal(plan.savedApis[0].id, "youdao_1");
    assert.equal(plan.savedApis[0].provider, "youdao");
  });

  it("maps the legacy secret field to appSecret in secrets", () => {
    const plan = planSecretsMigration({
      savedApis: [
        { id: "custom_1", provider: "custom", secret: "fake-legacy-secret" },
      ],
      existingSecrets: {},
    });

    assert.equal(plan.didMigrateSecrets, true);
    assert.equal(plan.secrets.custom_1.appSecret, "fake-legacy-secret");
    assert.equal(plan.savedApis[0].secret, undefined);
    assert.equal(plan.savedApis[0].appSecret, undefined);
  });

  it("migrates appSecret out of legacy sync configs", () => {
    const plan = planSecretsMigration({
      savedApis: [],
      legacyConfigs: {
        glmConfig: { appSecret: "fake-legacy-glm-secret", model: "glm-4" },
      },
      existingSecrets: {},
    });

    assert.equal(plan.didMigrateSecrets, true);
    assert.equal(plan.secrets.legacy_glm.appSecret, "fake-legacy-glm-secret");
    assert.equal(plan.legacyConfigs.glmConfig.appSecret, undefined);
    assert.deepEqual(plan.legacyKeysToRemove, ["glmConfig"]);
  });

  it("leaves secret-free configs untouched", () => {
    const api = { id: "glm_meta", provider: "glm", model: "glm-4" };
    const plan = planSecretsMigration({ savedApis: [api], existingSecrets: {} });

    assert.equal(plan.didMigrateSecrets, false);
    assert.equal(plan.secrets.glm_meta, undefined);
    assert.equal(plan.savedApis[0].apiKey, undefined);
    assert.equal(plan.savedApis[0].model, "glm-4");
  });
});

describe("classifyCustomUrl", () => {
  it("marks plain http on a remote host as insecure", () => {
    const r = classifyCustomUrl("http://example.com/v1");
    assert.equal(r.ok, true, "地址仍可用于申请权限");
    assert.equal(r.insecure, true);
    assert.equal(r.local, false);
    assert.equal(r.reason, "insecure-http");
  });

  it("allows local development hosts over any protocol", () => {
    for (const url of [
      "http://localhost:1234/v1",
      "http://127.0.0.1:5173/v1",
      "http://[::1]:8080/v1",
      "https://localhost:8443/v1",
    ]) {
      const r = classifyCustomUrl(url);
      assert.equal(r.ok, true, url);
      assert.equal(r.insecure, false, url);
      assert.equal(r.local, true, url);
    }
  });

  it("treats https as secure", () => {
    const r = classifyCustomUrl("https://api.example.com/v1");
    assert.equal(r.ok, true);
    assert.equal(r.insecure, false);
    assert.equal(r.local, false);
    assert.equal(r.reason, "https");
  });

  it("rejects unparsable or non-http(s) values", () => {
    for (const value of ["", "not a url", "api.example.com/v1", "ftp://example.com/v1"]) {
      const r = classifyCustomUrl(value);
      assert.equal(r.ok, false, value);
      assert.equal(r.reason, "invalid", value);
    }
  });

  it("still derives a permission pattern for insecure urls", () => {
    assert.equal(originPatternFromUrl("http://example.com/v1"), "http://example.com/*");
    assert.equal(originPatternFromUrl("not a url"), null);
  });
});

// ── getSelectedApiConfig：用内存版 chrome.storage 模拟 ──────────────
function installChromeStub({ sync = {}, local = {} } = {}) {
  const store = { sync: { ...sync }, local: { ...local } };
  const pick = (source, keys) => {
    if (keys == null) return { ...source };
    const out = {};
    for (const k of keys) if (k in source) out[k] = source[k];
    return out;
  };
  globalThis.chrome = {
    storage: {
      sync: {
        async get(keys) {
          return pick(store.sync, keys);
        },
        async set(obj) {
          Object.assign(store.sync, obj);
        },
        async remove(...keys) {
          for (const k of keys.flat()) delete store.sync[k];
        },
      },
      local: {
        async get(keys) {
          return pick(store.local, keys);
        },
        async set(obj) {
          Object.assign(store.local, obj);
        },
        async remove(...keys) {
          for (const k of keys.flat()) delete store.local[k];
        },
      },
    },
  };
  return store;
}

describe("getSelectedApiConfig", () => {
  const originalChrome = globalThis.chrome;

  afterEach(() => {
    if (originalChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = originalChrome;
  });

  it("returns config: null when the selected keyed engine has no saved config", async () => {
    installChromeStub({
      sync: {
        selectedProvider: "glm",
        savedApis: [{ id: "deepseek_1", provider: "deepseek", model: "deepseek-chat" }],
      },
    });

    const selected = await getSelectedApiConfig();
    assert.equal(selected.provider, "glm");
    assert.equal(selected.config, null, "不得静默改用 savedApis[0] 的另一个引擎");
  });

  it("returns config: null for the selected keyed engine when nothing is saved", async () => {
    installChromeStub({ sync: { selectedProvider: "volcengine" } });

    const selected = await getSelectedApiConfig();
    assert.equal(selected.provider, "volcengine");
    assert.equal(selected.config, null);
  });

  it("keeps the microsoft default on a fresh install", async () => {
    installChromeStub({});

    const selected = await getSelectedApiConfig();
    assert.equal(selected.provider, "microsoft");
    assert.equal(selected.config, null);
  });

  it("still resolves a keyless provider without stored config", async () => {
    installChromeStub({ sync: { selectedProvider: "microsoft" } });

    const selected = await getSelectedApiConfig();
    assert.equal(selected.provider, "microsoft");
    assert.deepEqual(selected.config, { provider: "microsoft", model: undefined });
  });
});
