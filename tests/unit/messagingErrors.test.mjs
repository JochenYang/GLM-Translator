/**
 * Unit tests for MV3 messaging error classification.
 * Run: node --test tests/unit/messagingErrors.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import {
  classifyMessagingError,
  MESSAGING_ERROR_KIND,
} from "../../src/utils/messagingErrors.js";
import { __translations } from "../../src/utils/i18n.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "../..");

describe("classifyMessagingError (shipped)", () => {
  it("marks an invalidated extension context as unrecoverable", () => {
    assert.equal(
      classifyMessagingError(new Error("Extension context invalidated.")),
      MESSAGING_ERROR_KIND.CONTEXT_INVALIDATED
    );
  });

  it("marks a service worker script load failure as unrecoverable", () => {
    assert.equal(
      classifyMessagingError(
        new Error("Failed to load the script unexpectedly")
      ),
      MESSAGING_ERROR_KIND.SCRIPT_LOAD_FAILED
    );
  });

  it("treats a missing background listener as unrecoverable, not a race", () => {
    // Measured in Chrome: a message sent while the worker boots is queued and
    // delivered (6s busy-wait at module scope still succeeded). So "no receiving
    // end" means the worker never registered its listener and retrying cannot help.
    // Both wordings Chrome uses for "nobody is listening" must land here.
    for (const message of [
      "Could not establish connection. Receiving end does not exist.",
      "Could not establish connection",
      "Receiving end does not exist.",
    ]) {
      assert.equal(
        classifyMessagingError(new Error(message)),
        MESSAGING_ERROR_KIND.WORKER_UNAVAILABLE,
        `"${message}" must not be retried`
      );
    }
  });

  it("retries a worker recycled mid-request", () => {
    assert.equal(
      classifyMessagingError(
        new Error(
          "A listener indicated an asynchronous response by returning true, " +
            "but the message channel closed before a response was received"
        )
      ),
      MESSAGING_ERROR_KIND.RETRYABLE
    );
  });

  it("retries the port-closed wording Chrome actually emits", () => {
    // Chrome 的真实文案用 "message port closed"，旧代码只匹配 "message channel
    // closed"，导致可恢复的回收被当成其他错误直接上抛
    assert.equal(
      classifyMessagingError(
        new Error("The message port closed before a response was received.")
      ),
      MESSAGING_ERROR_KIND.RETRYABLE
    );
  });

  it("leaves provider and unrelated errors alone", () => {
    assert.equal(
      classifyMessagingError(new Error("微软翻译请求失败（HTTP 429）")),
      MESSAGING_ERROR_KIND.OTHER
    );
    assert.equal(classifyMessagingError(undefined), MESSAGING_ERROR_KIND.OTHER);
    assert.equal(classifyMessagingError(""), MESSAGING_ERROR_KIND.OTHER);
  });

  it("accepts a raw message string", () => {
    assert.equal(
      classifyMessagingError("Failed to load the script"),
      MESSAGING_ERROR_KIND.SCRIPT_LOAD_FAILED
    );
  });
});

describe("popup/content retry wrapper wiring", () => {
  it("stops retrying unrecoverable connection errors and keeps the raw error", () => {
    for (const file of ["src/popup/Popup.vue", "src/content/content.js"]) {
      const src = readFileSync(join(root, file), "utf8");
      assert.match(src, /classifyMessagingError/, `${file} must classify errors`);
      assert.match(
        src,
        /MESSAGING_ERROR_KIND\.CONTEXT_INVALIDATED/,
        `${file} must special-case an invalidated context`
      );
      assert.match(
        src,
        /MESSAGING_ERROR_KIND\.SCRIPT_LOAD_FAILED/,
        `${file} must special-case a failed service worker script load`
      );
      assert.match(
        src,
        /MESSAGING_ERROR_KIND\.WORKER_UNAVAILABLE/,
        `${file} must special-case a worker that never started`
      );
      // 恢复步骤可以直接写在源码里，也可以走 i18n；走 i18n 时两种语言的文案都要写明。
      const usesI18nKeys = /t\("error\.worker(Unavailable|LoadFailed)"\)/.test(src);
      if (usesI18nKeys) {
        for (const lang of ["zh", "en"]) {
          for (const key of ["error.workerLoadFailed", "error.workerUnavailable"]) {
            assert.match(
              __translations[lang][key] || "",
              /chrome:\/\/extensions/,
              `${key} (${lang}) must state the recovery step`
            );
          }
        }
      } else {
        assert.match(src, /chrome:\/\/extensions/, `${file} must state the recovery step`);
      }
      assert.match(src, /lastError\?\.message/, `${file} must keep the raw error`);
    }
  });
});
