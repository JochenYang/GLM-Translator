/**
 * 后台取消隔离与进度上报的行为测试。
 * 用 chrome 桩直接加载 background/index.js，让翻译请求挂在未决的 fetch 上，
 * 再观察哪个请求的 signal 被 abort。
 * Run: node --test tests/unit/background.test.mjs
 */
import { describe, it, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";

const runtimeMessages = [];
const messageListeners = [];
const inflight = [];

function storageArea() {
  const data = new Map();
  return {
    async get(keys) {
      if (keys == null) return Object.fromEntries(data);
      if (typeof keys === "string") {
        return data.has(keys) ? { [keys]: data.get(keys) } : {};
      }
      if (Array.isArray(keys)) {
        return Object.fromEntries(
          keys.filter((k) => data.has(k)).map((k) => [k, data.get(k)])
        );
      }
      return { ...keys, ...Object.fromEntries(data) };
    },
    async set(items) {
      for (const [key, value] of Object.entries(items)) data.set(key, value);
    },
    async remove(keys) {
      for (const key of [].concat(keys)) data.delete(key);
    },
  };
}

const originalFetch = globalThis.fetch;

before(async () => {
  globalThis.chrome = {
    storage: { sync: storageArea(), local: storageArea() },
    runtime: {
      id: "test-extension",
      lastError: undefined,
      onMessage: { addListener(fn) { messageListeners.push(fn); } },
      onInstalled: { addListener() {} },
      sendMessage(message) {
        runtimeMessages.push(message);
        return Promise.resolve();
      },
    },
    contextMenus: {
      removeAll(callback) { callback?.(); },
      create() {},
      onClicked: { addListener() {} },
    },
    commands: { onCommand: { addListener() {} } },
    tabs: { sendMessage() { return Promise.resolve(); } },
  };
  globalThis.fetch = (url, init = {}) =>
    new Promise((resolve, reject) => {
      const entry = { url: String(url), signal: init.signal, aborted: false };
      inflight.push(entry);
      init.signal?.addEventListener(
        "abort",
        () => {
          entry.aborted = true;
          const error = new Error("aborted");
          error.name = "AbortError";
          reject(error);
        },
        { once: true }
      );
    });
  await import("../../src/background/index.js");
});

beforeEach(() => {
  inflight.length = 0;
  runtimeMessages.length = 0;
});

after(() => {
  globalThis.fetch = originalFetch;
  delete globalThis.chrome;
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 25));

function translateMessage(text) {
  return { action: "translate", text, sourceLang: "en", targetLang: "zh" };
}

/** 发一条需要后台异步回复的消息，返回它的最终响应。 */
function dispatch(request, sender) {
  return new Promise((resolve, reject) => {
    for (const listener of messageListeners) {
      const keepOpen = listener(request, sender, resolve);
      if (keepOpen) return;
    }
    reject(new Error(`no listener handled ${request.action}`));
  });
}

function cancel(sender) {
  return new Promise((resolve, reject) => {
    for (const listener of messageListeners) {
      const keepOpen = listener({ action: "cancelTranslate" }, sender, resolve);
      if (!keepOpen) {
        // cancelTranslate 同步回复
        return;
      }
    }
    reject(new Error("no listener handled cancelTranslate"));
  });
}

describe("后台按发起方隔离取消", () => {
  it("同一标签页的不同 frame 互不取消", async () => {
    const frameA = dispatch(translateMessage("hello from frame a"), {
      tab: { id: 101 },
      frameId: 0,
    });
    const frameB = dispatch(translateMessage("hello from frame b"), {
      tab: { id: 101 },
      frameId: 2,
    });
    await tick();
    assert.equal(inflight.length, 2);

    await cancel({ tab: { id: 101 }, frameId: 0 });
    await tick();

    assert.equal(inflight[0].aborted, true, "frame A 的请求被取消");
    assert.equal(inflight[1].aborted, false, "frame B 的请求不受影响");
    assert.deepEqual(await frameA, { error: "翻译已取消" });
  });

  it("不同标签页互不取消", async () => {
    const first = dispatch(translateMessage("hello from tab one"), {
      tab: { id: 111 },
      frameId: 0,
    });
    const second = dispatch(translateMessage("hello from tab two"), {
      tab: { id: 112 },
      frameId: 0,
    });
    await tick();

    await cancel({ tab: { id: 111 }, frameId: 0 });
    await tick();

    assert.equal(inflight[0].aborted, true);
    assert.equal(inflight[1].aborted, false);
    await first;
  });

  it("同一 frame 的新请求会取代旧请求", async () => {
    const old = dispatch(translateMessage("the older request"), {
      tab: { id: 121 },
      frameId: 0,
    });
    await tick();
    const fresh = dispatch(translateMessage("the newer request"), {
      tab: { id: 121 },
      frameId: 0,
    });
    await tick();

    assert.equal(inflight[0].aborted, true, "旧请求被新请求中止");
    assert.equal(inflight[1].aborted, false, "新请求继续进行");
    assert.deepEqual(await old, { error: "翻译已取消" });
  });

  it("popup 的翻译不受标签页取消影响，并通过广播收到分段进度", async () => {
    // 微软通道按 10000 字符分块，10500 字符会分成两段
    const longText = "word ".repeat(2100);
    dispatch({ ...translateMessage(longText), requestId: "req-progress" }, {});
    await tick();

    await cancel({ tab: { id: 131 }, frameId: 0 });
    await tick();

    assert.equal(inflight[0].aborted, false, "popup 的请求不被内容脚本取消");
    assert.ok(
      runtimeMessages.some(
        (message) =>
          message.action === "translateProgress" &&
          message.current === 1 &&
          message.total === 2 &&
          message.requestId === "req-progress"
      ),
      "popup 通过 runtime 广播收到带请求 id 的分段进度"
    );
  });
});

describe("图片翻译分块回传归属", () => {
  it("translateImage 请求带的 requestId 会出现在 translateImageChunk 消息里", async () => {
    // JSON 分支会在 sendResponse 之前先推一次完整译文作为分块
    const pendingFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
      ok: true,
      body: null,
      headers: { get: () => "application/json" },
      json: async () => ({ choices: [{ message: { content: "译文" } }] }),
    });
    try {
      const response = await dispatch(
        {
          action: "translateImage",
          image: "data:image/png;base64,AAAA",
          sourceLang: "auto",
          targetLang: "zh",
          requestId: 7,
        },
        {}
      );
      assert.equal(response.translatedText, "译文");
      const chunk = runtimeMessages.find(
        (message) => message.action === "translateImageChunk"
      );
      assert.ok(chunk, "应发出 translateImageChunk 消息");
      assert.equal(chunk.text, "译文");
      assert.equal(chunk.requestId, 7, "分块消息原样回传请求 id");
    } finally {
      globalThis.fetch = pendingFetch;
    }
  });

  it("cancelTranslate 会真正中止 popup 发起的图片翻译请求", async () => {
    const imageRequests = [];
    const savedFetch = globalThis.fetch;
    globalThis.fetch = (url, init = {}) =>
      new Promise((resolve, reject) => {
        const entry = { url: String(url), aborted: false };
        imageRequests.push(entry);
        init.signal?.addEventListener(
          "abort",
          () => {
            entry.aborted = true;
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          },
          { once: true }
        );
      });
    try {
      const request = dispatch(
        {
          action: "translateImage",
          image: "data:image/png;base64,AAAA",
          sourceLang: "auto",
          targetLang: "zh",
          requestId: 8,
        },
        {}
      );
      await tick();
      assert.equal(imageRequests.length, 1);

      await cancel({});
      await tick();

      assert.equal(imageRequests[0].aborted, true, "图片请求被取消");
      assert.deepEqual(await request, { error: "翻译已取消" });
    } finally {
      globalThis.fetch = savedFetch;
    }
  });

  it("同一 popup 的文本请求会被随后的图片请求取代", async () => {
    const textRequest = dispatch(
      { ...translateMessage("superseded by the image request"), requestId: "r1" },
      {}
    );
    await tick();

    const imageRequests = [];
    const savedFetch = globalThis.fetch;
    globalThis.fetch = (url, init = {}) =>
      new Promise((resolve, reject) => {
        const entry = { url: String(url), aborted: false };
        imageRequests.push(entry);
        init.signal?.addEventListener(
          "abort",
          () => {
            entry.aborted = true;
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          },
          { once: true }
        );
      });
    try {
      dispatch(
        {
          action: "translateImage",
          image: "data:image/png;base64,AAAA",
          sourceLang: "auto",
          targetLang: "zh",
          requestId: 2,
        },
        {}
      );
      await tick();
      assert.equal(inflight[0].aborted, true, "旧的文本请求被图片请求取代");
      assert.equal(imageRequests[0].aborted, false, "图片请求继续进行");
      assert.deepEqual(await textRequest, { error: "翻译已取消" });
    } finally {
      globalThis.fetch = savedFetch;
    }
  });
});
