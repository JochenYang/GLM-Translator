/**
 * Unit tests for shipped pure helpers.
 * Run: node --test tests/unit/helpers.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { escapeHtml, setTextContentSafe } from "../../src/utils/escapeHtml.js";
import {
  detectLanguage,
  resolveSourceLanguage,
  toSpeechLang,
} from "../../src/utils/detectLanguage.js";
import {
  isDomainBlacklisted,
  parseBlacklistInput,
  normalizeHost,
} from "../../src/utils/domainBlacklist.js";
import {
  splitApiSecrets,
  mergeApiSecrets,
  planSecretsMigration,
} from "../../src/utils/secureStorage.js";
import {
  containsRejectionPattern,
  pickDetectedLanguage,
  cleanOutput,
} from "../../src/services/translator.js";
import { normalizeGeneralSettings } from "../../src/utils/generalSettings.js";
import { __test__ as ydTest } from "../../src/services/youdaoTranslate.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "../..");

describe("escapeHtml (shipped)", () => {
  it("escapes script tags so they are not markup", () => {
    const evil = `<script>alert("xss")</script>`;
    const out = escapeHtml(evil);
    assert.equal(out.includes("<script>"), false);
    assert.equal(out.includes("&lt;script&gt;"), true);
    assert.match(out, /&lt;script&gt;alert\(&quot;xss&quot;\)&lt;\/script&gt;/);
  });

  it("escapes ampersand and quotes", () => {
    assert.equal(escapeHtml(`a&b<"'>`), "a&amp;b&lt;&quot;&#39;&gt;");
  });

  it("setTextContentSafe never assigns HTML", () => {
    // minimal element mock
    const el = { textContent: "" };
    setTextContentSafe(el, `<img onerror=alert(1) src=x>`);
    assert.equal(el.textContent, `<img onerror=alert(1) src=x>`);
  });
});

describe("detectLanguage (shipped)", () => {
  it("detects simplified Chinese", () => {
    const r = detectLanguage("这是一段中文测试内容，用于语言检测。");
    assert.equal(r.code, "zh");
    assert.ok(r.confidence > 0.4);
  });

  it("detects Japanese via kana (not Han alone)", () => {
    const r = detectLanguage("こんにちは、世界。これは日本語のテストです。");
    assert.equal(r.code, "ja");
  });

  it("detects Korean hangul", () => {
    const r = detectLanguage("안녕하세요 이것은 한국어 테스트입니다");
    assert.equal(r.code, "ko");
  });

  it("detects English", () => {
    const r = detectLanguage(
      "This is a short English paragraph for language detection tests."
    );
    assert.equal(r.code, "en");
  });

  it("resolveSourceLanguage respects fixed source", () => {
    const r = resolveSourceLanguage("Hello world", "fr");
    assert.equal(r.sourceLang, "fr");
    assert.equal(r.detected, null);
  });

  it("resolveSourceLanguage auto detects", () => {
    const r = resolveSourceLanguage("你好世界", "auto");
    assert.equal(r.sourceLang, "zh");
    assert.equal(r.detected, "zh");
  });

  it("toSpeechLang maps zh to zh-CN", () => {
    assert.equal(toSpeechLang("zh"), "zh-CN");
    assert.equal(toSpeechLang("en"), "en-US");
    assert.equal(toSpeechLang("ja"), "ja-JP");
  });
});

describe("domainBlacklist (shipped)", () => {
  it("matches exact and subdomain", () => {
    assert.equal(isDomainBlacklisted("github.com", ["github.com"]), true);
    assert.equal(isDomainBlacklisted("www.github.com", ["github.com"]), true);
    assert.equal(isDomainBlacklisted("gitlab.com", ["github.com"]), false);
  });

  it("matches leading-dot entries", () => {
    assert.equal(
      isDomainBlacklisted("docs.google.com", [".google.com"]),
      true
    );
  });

  it("parseBlacklistInput dedupes", () => {
    const list = parseBlacklistInput("a.com\na.com, b.com");
    assert.deepEqual(list, ["a.com", "b.com"]);
  });

  it("normalizeHost lowercases", () => {
    assert.equal(normalizeHost("Example.COM."), "example.com");
  });

  it("strips protocol, path and port from user entries", () => {
    assert.equal(normalizeHost("https://github.com/"), "github.com");
    assert.equal(normalizeHost("http://Example.com:8080/path?q=1"), "example.com");
    assert.equal(normalizeHost("localhost:3000"), "localhost");
    assert.equal(normalizeHost("//cdn.example.com/assets/app.js"), "cdn.example.com");
  });

  it("matches entries pasted as URLs or with ports", () => {
    assert.equal(isDomainBlacklisted("github.com", ["https://github.com/"]), true);
    assert.equal(
      isDomainBlacklisted("docs.github.com", ["https://github.com/docs"]),
      true
    );
    assert.equal(isDomainBlacklisted("localhost", ["localhost:3000"]), true);
    assert.equal(isDomainBlacklisted("example.org", ["https://github.com/"]), false);
  });

  it("keeps leading-dot subdomain matching after URL cleanup", () => {
    const list = parseBlacklistInput("https://docs.google.com/, .example.com");
    assert.deepEqual(list, ["docs.google.com", ".example.com"]);
    assert.equal(isDomainBlacklisted("sub.example.com", list), true);
  });
});

describe("secureStorage split (shipped pure)", () => {
  it("strips apiKey from meta", () => {
    const { meta, secret } = splitApiSecrets({
      id: "x",
      provider: "glm",
      apiKey: "sk-secret",
      model: "m",
    });
    assert.equal(meta.apiKey, undefined);
    assert.equal(meta.hasApiKey, true);
    assert.equal(secret.apiKey, "sk-secret");
    const merged = mergeApiSecrets(meta, secret);
    assert.equal(merged.apiKey, "sk-secret");
  });
});

describe("planSecretsMigration (shipped pure)", () => {
  it("moves savedApis apiKey into secrets map and strips from meta", () => {
    const plan = planSecretsMigration({
      savedApis: [
        { id: "glm_1", provider: "glm", apiKey: "sk-live", model: "m" },
      ],
      existingSecrets: {},
    });
    assert.equal(plan.savedApis[0].apiKey, undefined);
    assert.equal(plan.secrets.glm_1.apiKey, "sk-live");
    assert.equal(plan.didMigrateSecrets, true);
  });

  it("assigns id when missing so secret is not dropped", () => {
    const plan = planSecretsMigration({
      savedApis: [{ provider: "custom", apiKey: "sk-no-id", url: "https://x.test/v1" }],
      existingSecrets: {},
    });
    assert.equal(plan.savedApis.length, 1);
    assert.ok(plan.savedApis[0].id, "must assign stable id");
    assert.equal(plan.savedApis[0].apiKey, undefined);
    const id = plan.savedApis[0].id;
    assert.equal(plan.secrets[id].apiKey, "sk-no-id");
  });

  it("migrates legacy glmConfig/customConfig keys out of sync shape", () => {
    const plan = planSecretsMigration({
      savedApis: [],
      legacyConfigs: {
        glmConfig: { apiKey: "sk-glm", model: "glm-4" },
        customConfig: { apiKey: "sk-custom", url: "https://api.example.com/v1" },
        volcengineConfig: { apiKey: "sk-volc", model: "doubao" },
      },
      existingSecrets: {},
    });
    assert.equal(plan.legacyConfigs.glmConfig.apiKey, undefined);
    assert.equal(plan.legacyConfigs.customConfig.apiKey, undefined);
    assert.equal(plan.legacyConfigs.volcengineConfig.apiKey, undefined);
    assert.equal(plan.secrets.legacy_glm.apiKey, "sk-glm");
    assert.equal(plan.secrets.legacy_custom.apiKey, "sk-custom");
    assert.equal(plan.secrets.legacy_volcengine.apiKey, "sk-volc");
    // Promoted into savedApis without raw keys
    for (const api of plan.savedApis) {
      assert.equal(api.apiKey, undefined);
    }
    assert.ok(plan.savedApis.length >= 3);
  });
});

describe("pickDetectedLanguage (shipped)", () => {
  it("prefers Microsoft/provider detectedLanguage over local", () => {
    const r = pickDetectedLanguage({
      sourceLang: "auto",
      localDetected: "zh",
      localConfidence: 0.9,
      providerDetected: "en",
    });
    assert.equal(r.detectedLanguage, "en");
    assert.equal(r.detectionSource, "provider");
  });

  it("falls back to local when provider silent and source auto", () => {
    const r = pickDetectedLanguage({
      sourceLang: "auto",
      localDetected: "ja",
      localConfidence: 0.8,
      providerDetected: null,
    });
    assert.equal(r.detectedLanguage, "ja");
    assert.equal(r.detectionSource, "local");
  });
});

describe("containsRejectionPattern (shipped)", () => {
  it("does not false-positive on benign words like weapon/sorry alone", () => {
    assert.equal(containsRejectionPattern("The weapon was found."), false);
    assert.equal(containsRejectionPattern("I am sorry for the delay."), false);
    assert.equal(containsRejectionPattern("Access blocked by firewall."), false);
  });

  it("flags explicit refusal phrases", () => {
    assert.equal(
      containsRejectionPattern("抱歉，我无法翻译该内容"),
      true
    );
    assert.equal(
      containsRejectionPattern("I cannot translate this material"),
      true
    );
  });
});

describe("normalizeGeneralSettings", () => {
  it("applies defaults and clamps", () => {
    const g = normalizeGeneralSettings({ minSelectionLength: 9999 });
    assert.equal(g.minSelectionLength, 500);
    assert.equal(g.enableSelection, true);
    assert.equal(g.selectionTrigger, "icon");
  });

  it("keeps instant trigger and a disabled selection switch", () => {
    const g = normalizeGeneralSettings({
      selectionTrigger: "instant",
      enableSelection: false,
    });
    assert.equal(g.selectionTrigger, "instant");
    assert.equal(g.enableSelection, false);
  });

  it("defaults to faithful style and keeps history on", () => {
    const g = normalizeGeneralSettings({});
    assert.equal(g.translationStyle, "faithful");
    assert.equal(g.enableHistory, true);
    assert.equal(g.lastSourceLang, "auto");
    assert.equal(g.lastTargetLang, "zh");
  });

  it("falls back to faithful for an unknown style but keeps colloquial", () => {
    assert.equal(
      normalizeGeneralSettings({ translationStyle: "casual" }).translationStyle,
      "faithful"
    );
    assert.equal(
      normalizeGeneralSettings({ translationStyle: "colloquial" })
        .translationStyle,
      "colloquial"
    );
  });

  it("turns history off only for an explicit false", () => {
    assert.equal(
      normalizeGeneralSettings({ enableHistory: false }).enableHistory,
      false
    );
    assert.equal(
      normalizeGeneralSettings({ enableHistory: "false" }).enableHistory,
      true,
      "只认布尔 false，避免字符串误关"
    );
  });

  it("normalizes source === target by moving the target away", () => {
    assert.equal(
      normalizeGeneralSettings({ sourceLang: "en", targetLang: "en" })
        .targetLang,
      "zh"
    );
    assert.equal(
      normalizeGeneralSettings({ sourceLang: "zh", targetLang: "zh" })
        .targetLang,
      "en"
    );
    // auto 源语言允许与目标相同
    assert.equal(
      normalizeGeneralSettings({ sourceLang: "auto", targetLang: "zh" })
        .targetLang,
      "zh"
    );
  });

  it("keeps last-used languages separate from defaults and drops voiceMode", () => {
    const g = normalizeGeneralSettings({
      sourceLang: "en",
      targetLang: "ja",
      lastSourceLang: "ja",
      lastTargetLang: "en",
      voiceMode: "local",
    });
    assert.equal(g.sourceLang, "en");
    assert.equal(g.targetLang, "ja");
    assert.equal(g.lastSourceLang, "ja");
    assert.equal(g.lastTargetLang, "en");
    assert.equal("voiceMode" in g, false);
  });
});

describe("selection content path XSS static contract", () => {
  it("content.js applies result via textContent not unescaped innerHTML templates", () => {
    const src = readFileSync(join(root, "src/content/content.js"), "utf8");
    // Must use textContent for result
    assert.match(src, /resultEl\.textContent\s*=\s*response\.translatedText/);
    assert.match(src, /resultEl\.textContent\s*=\s*response\.error/);
    // Must not embed translatedText into innerHTML template strings
    assert.equal(
      /innerHTML\s*=\s*[`'"][\s\S]*\$\{[^}]*translatedText/.test(src),
      false
    );
    assert.equal(
      /innerHTML\s*=\s*[`'"][\s\S]*\$\{[^}]*response\.error/.test(src),
      false
    );
  });
});

describe("manifest least-privilege host_permissions", () => {
  it("does not grant blanket http://*/ and https://*/ as host_permissions", () => {
    const manifest = JSON.parse(
      readFileSync(join(root, "manifest.json"), "utf8")
    );
    const hosts = manifest.host_permissions || [];
    assert.equal(hosts.includes("http://*/"), false);
    assert.equal(hosts.includes("https://*/"), false);
    assert.ok(
      (manifest.optional_host_permissions || []).some(
        (p) => p.includes("https://") || p.includes("http://")
      ),
      "custom endpoints should use optional_host_permissions"
    );
    assert.ok(hosts.some((h) => h.includes("open.bigmodel.cn")));
  });

  it("keeps the store description within 132 characters", () => {
    const manifest = JSON.parse(
      readFileSync(join(root, "manifest.json"), "utf8")
    );
    assert.ok(
      manifest.description.length <= 132,
      `description is ${manifest.description.length} chars`
    );
  });

  it("drops the unreferenced www.bing.com host and covers all frames", () => {
    const manifest = JSON.parse(
      readFileSync(join(root, "manifest.json"), "utf8")
    );
    assert.equal(
      (manifest.host_permissions || []).includes("https://www.bing.com/*"),
      false
    );
    const script = (manifest.content_scripts || []).find((entry) =>
      (entry.js || []).includes("src/content/content.js")
    );
    assert.ok(script, "content script entry must exist");
    assert.equal(script.all_frames, true);
  });
});

describe("youdao DNR origin-strip wiring", () => {
  it("manifest declares declarativeNetRequest + resolvable rules file", () => {
    const manifest = JSON.parse(
      readFileSync(join(root, "manifest.json"), "utf8")
    );
    assert.ok(
      (manifest.permissions || []).includes("declarativeNetRequest"),
      "needs declarativeNetRequest permission"
    );
    const resources =
      manifest.declarative_net_request?.rule_resources || [];
    assert.ok(resources.length > 0, "needs rule_resources");
    for (const r of resources) {
      assert.equal(r.enabled, true);
      // manifest 路径是构建产物相对路径；源码中位于 public/ 下
      const candidates = [join(root, r.path), join(root, "public", r.path)];
      assert.ok(
        candidates.some((p) => {
          try {
            readFileSync(p, "utf8");
            return true;
          } catch {
            return false;
          }
        }),
        `rules file must exist: ${r.path}`
      );
    }
  });

  it("rules strip origin for both youdao translate hosts", () => {
    const rules = JSON.parse(
      readFileSync(join(root, "public/rules/youdao_headers.json"), "utf8")
    );
    assert.ok(Array.isArray(rules) && rules.length >= 2);
    const ids = new Set();
    let dictCovered = false;
    let openapiCovered = false;
    for (const rule of rules) {
      assert.ok(!ids.has(rule.id), `duplicate rule id ${rule.id}`);
      ids.add(rule.id);
      assert.equal(rule.action?.type, "modifyHeaders");
      const ops = rule.action?.requestHeaders || [];
      assert.ok(
        ops.some(
          (h) =>
            String(h.header).toLowerCase() === "origin" &&
            h.operation === "remove"
        ),
        `rule ${rule.id} must remove origin`
      );
      assert.ok(
        (rule.condition?.resourceTypes || []).includes("xmlhttprequest"),
        `rule ${rule.id} must cover fetch/XHR`
      );
      const f = rule.condition?.urlFilter || "";
      if (f.includes("dict.youdao.com")) dictCovered = true;
      if (f.includes("openapi.youdao.com")) openapiCovered = true;
    }
    assert.ok(dictCovered, "jsonapi host must be covered");
    assert.ok(openapiCovered, "openapi host must be covered");
  });
});

describe("bilibili DNR origin rewrite", () => {
  it("rewrites chrome-extension Origin on the Index-Translate endpoint", () => {
    const rules = JSON.parse(
      readFileSync(join(root, "public/rules/provider_headers.json"), "utf8")
    );
    const rule = rules.find((item) =>
      String(item.condition?.urlFilter || "").includes(
        "index-translate.bilibili.com"
      )
    );
    assert.ok(rule, "missing Index-Translate header rule");
    const ops = rule.action?.requestHeaders || [];
    assert.ok(
      ops.some(
        (h) =>
          String(h.header).toLowerCase() === "origin" &&
          h.operation === "set" &&
          h.value === "https://index-translate.bilibili.com"
      )
    );
    assert.ok(
      (rule.condition?.resourceTypes || []).includes("xmlhttprequest")
    );
  });
});

describe("background host permission handling", () => {
  it("never requests optional host permissions from the service worker", () => {
    // chrome.permissions.request 需要用户手势，Service Worker 里必然失败；
    // 自定义域名的权限只能在设置页保存时申请。
    const src = readFileSync(join(root, "src/background/index.js"), "utf8");
    assert.doesNotMatch(src, /chrome\.permissions\.request/);
    assert.doesNotMatch(src, /ensureHostPermission/);
  });
});

describe("custom URL safety wiring (W9)", () => {
  it("ProviderSetup validates custom URLs and surfaces the insecure/invalid hints", () => {
    const src = readFileSync(
      join(root, "src/components/ProviderSetup.vue"),
      "utf8"
    );
    assert.match(src, /classifyCustomUrl/);
    assert.match(src, /t\("provider\.urlInsecure"\)/);
    assert.match(src, /t\("provider\.urlInvalid"\)/);
    // 解析不出地址的 URL 不能被放行
    assert.doesNotMatch(
      src,
      /!pattern\s*\|\|\s*!chrome\.permissions\?\.request\)\s*return true/
    );
  });
});

describe("background per-owner cancellation (W10)", () => {
  const src = readFileSync(join(root, "src/background/index.js"), "utf8");

  it("no longer uses the global cancel singleton", () => {
    assert.equal(/cancelActiveTranslation/.test(src), false);
  });

  it("keys controllers per sender and only cancels the sender's own one", () => {
    assert.match(src, /translationControllers\s*=\s*new Map\(\)/);
    assert.match(src, /sender\?\.tab\?\.id\s*[!=]=\s*null/);
    // ownerKey 带上 frameId：开启 all_frames 后同一标签页的每个 frame 各自隔离
    assert.match(
      src,
      /`tab:\$\{sender\.tab\.id\}(:\$\{sender\.frameId\})?`/
    );
    assert.match(src, /typeof sender\.frameId === "number"/);
    assert.match(src, /AbortController/);
    // cancelTranslate 分支按 ownerKey 取控制器，而不是全局 abort
    assert.match(
      src,
      /cancelTranslate[\s\S]{0,400}?ownerKeyFor\(sender\)[\s\S]{0,400}?controller\.abort\(\)/
    );
  });

  it("passes the controller signal and style into translateTextChunked", () => {
    assert.match(src, /translateTextChunked\(/);
    assert.match(src, /signal:\s*controller\.signal/);
    assert.match(src, /style:\s*general\.translationStyle/);
  });

  it("reads general settings and gates history on enableHistory", () => {
    assert.match(src, /normalizeGeneralSettings/);
    assert.match(src, /general\.enableHistory !== false/);
  });

  it("registers the context menu click listener only once and forwards selection", () => {
    assert.match(src, /contextMenuListenerRegistered/);
    assert.match(src, /info\.selectionText/);
    assert.match(src, /frameId/);
  });
});

describe("content selection flow contracts (W12/W13/W14)", () => {
  const src = readFileSync(join(root, "src/content/content.js"), "utf8");

  it("removes the local Alt+G shortcut listener", () => {
    assert.equal(/addKeyboardShortcutListener/.test(src), false);
  });

  it("invalidates in-flight results and cancels only when a request is pending", () => {
    assert.match(src, /function hidePopup\(\)\s*\{[\s\S]*?activeTranslateToken\+\+/);
    assert.match(src, /hasPendingTranslation/);
    assert.match(
      src,
      /if \(hadPending\)[\s\S]{0,200}?cancelTranslate/
    );
  });

  it("checks the token after the settings await", () => {
    assert.match(
      src,
      /const settings = await loadGeneral\(\);\s*if \(token !== activeTranslateToken\) return;/
    );
  });

  it("keeps chosen languages instead of resetting to defaults on each selection", () => {
    assert.match(src, /langPrefsLoaded/);
    assert.equal(
      /!keepLangs[\s\S]{0,120}?currentSourceLang = settings\.sourceLang/.test(src),
      false,
      "should not reset languages on every new selection"
    );
  });

  it("reads input/textarea selections as a fallback", () => {
    assert.match(src, /selectionStart/);
    assert.match(src, /selectionEnd/);
    assert.match(src, /request\?\.text/);
  });

  it("never reads selections from password or payment inputs", () => {
    // 密码框里选中的内容一旦发往翻译服务商，等于把密码发给了第三方
    assert.match(src, /function isSensitiveInput/);
    assert.match(src, /type === "password"/);
    assert.match(src, /if \(isSensitiveInput\(el\)\) return null;/);
    // 浏览器会把密码框内的选区以掩码圆点暴露在 window.getSelection() 里，
    // 读取选区的入口处要整体拦下，只守输入框分支会被绕过
    assert.match(
      src,
      /function readCurrentSelection\(\) \{[\s\S]{0,600}if \(active && isSensitiveInput\(active\)\) return null;/
    );
    // 右键路径优先用浏览器给的选中文本，焦点在敏感输入上时不能采信
    assert.match(src, /isSensitiveInput\(active\)/);
    assert.match(src, /const text = fromMenu \|\| local\?\.text \|\| "";/);
  });

  it("swaps from auto using the detected language and names the result node", () => {
    assert.match(src, /lastDetectedLang/);
    assert.match(src, /className = "glm-result"/);
    assert.equal(/className = "result"/.test(src), false);
  });
});

describe("youdaoTranslate helpers (shipped)", () => {
  it("maps short codes to youdao codes and keeps auto", () => {
    assert.equal(ydTest.toYoudaoLang("zh"), "zh-CHS");
    assert.equal(ydTest.toYoudaoLang("zh-TW"), "zh-CHT");
    assert.equal(ydTest.toYoudaoLang("en"), "en");
    assert.equal(ydTest.toYoudaoLang("auto"), "auto");
  });

  it("ships jsonapi signing + openapi params (no legacy webtranslate)", () => {
    const src = readFileSync(
      join(root, "src/services/youdaoTranslate.js"),
      "utf8"
    );
    assert.match(src, /jsonapi_s\?doctype=json/);
    assert.match(src, /openapi\.youdao\.com\/api/);
    assert.match(src, /t2he2k4m2g6QKRigK0KAmSpXKgAezywG/);
    assert.match(src, /function buildJsonApiParams\(/);
    assert.match(src, /function buildOpenApiParams\(/);
    assert.match(src, /截图通道|imgtranocr/);
    // 已降级的旧 webtranslate 通道不得作为请求目标（文档提及除外）
    assert.equal(/fanyideskweb/.test(src), false);
    assert.equal(/WEB_TRANSLATE_URL/.test(src), false);
  });
});

describe("cleanOutput (shipped)", () => {
  it("strips wrappers, prefixes and quotes", () => {
    assert.equal(cleanOutput("<text>\nHello world\n</text>"), "Hello world");
    assert.equal(cleanOutput("译文：今天天气很好"), "今天天气很好");
    assert.equal(cleanOutput("Translation: How are you?"), "How are you?");
    assert.equal(cleanOutput('"Nice to meet you"'), "Nice to meet you");
    assert.equal(cleanOutput("“很高兴认识你”"), "很高兴认识你");
    assert.equal(cleanOutput("「很高兴认识你」"), "很高兴认识你");
  });
});

describe("speech removal (W22/W24)", () => {
  it("deletes speak.js and the deprecated stubs", () => {
    for (const file of [
      "src/utils/speak.js",
      "src/content/selection.js",
      "src/background/background.js",
    ]) {
      assert.equal(
        existsSync(join(root, file)),
        false,
        `${file} should stay deleted`
      );
    }
  });

  it("keeps no speech wiring in content or background", () => {
    for (const file of ["src/content/content.js", "src/background/index.js"]) {
      const src = readFileSync(join(root, file), "utf8");
      assert.equal(/speakText|fetchTtsAudio|voiceMode/.test(src), false, file);
    }
  });

  it("normalizeGeneralSettings no longer returns voiceMode", () => {
    assert.equal("voiceMode" in normalizeGeneralSettings({}), false);
  });
});

