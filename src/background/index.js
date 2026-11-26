/**
 * 后台 Service Worker：统一处理翻译请求（按发起方隔离取消）与右键菜单。
 */
import {
  translateTextChunked,
  translateImage,
  addTranslationHistory,
} from "../services/translator.js";
import { migrateSecretsFromSync } from "../utils/secureStorage.js";
import { normalizeGeneralSettings } from "../utils/generalSettings.js";

// 按发起方隔离取消：同一 owner 的新请求会中止它自己的上一个请求，
// 不同标签页 / popup 之间互不影响。
const translationControllers = new Map();

// 右键菜单的 onClicked 监听器只能注册一次，否则每进 onInstalled 都会叠加
let contextMenuListenerRegistered = false;

function ownerKeyFor(sender) {
  if (sender?.tab?.id == null) return "popup";
  // 开启 all_frames 后，同一标签页的每个 frame 都有自己的划词弹窗，
  // 取消也要按 frame 隔离，否则 B frame 发起翻译会打断 A frame 进行中的请求。
  return typeof sender.frameId === "number"
    ? `tab:${sender.tab.id}:${sender.frameId}`
    : `tab:${sender.tab.id}`;
}

async function loadGeneralSettings() {
  try {
    const result = await chrome.storage.sync.get("general");
    return normalizeGeneralSettings(result?.general || {});
  } catch {
    return normalizeGeneralSettings();
  }
}

// Initialize
function init() {
  setupContextMenu();
  setupMessageListeners();
  setupCommandListeners();
  // Migrate secrets off sync on install/startup
  migrateSecretsFromSync().catch((e) =>
    console.warn("secrets migration:", e)
  );
}

function setupContextMenu() {
  try {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: "translate-selection",
        title: "翻译选中的文本",
        contexts: ["selection"],
      });
    });

    if (contextMenuListenerRegistered) return;
    contextMenuListenerRegistered = true;

    chrome.contextMenus.onClicked.addListener((info, tab) => {
      if (info.menuItemId !== "translate-selection" || !tab?.id) return;
      // info.selectionText 能覆盖输入框/textarea 里的选区；frameId 用来定向到
      // 发起选区的那个 iframe（content script 已开启 all_frames）
      const message = {
        action: "contextMenuTranslate",
        text: info.selectionText || "",
        frameId: info.frameId,
      };
      const options =
        typeof info.frameId === "number" ? { frameId: info.frameId } : {};
      chrome.tabs.sendMessage(tab.id, message, options, () => {
        if (chrome.runtime.lastError) {
          console.error("发送消息失败:", chrome.runtime.lastError);
        }
      });
    });
  } catch (error) {
    console.error("创建右键菜单出错:", error);
  }
}

function setupCommandListeners() {
  chrome.commands.onCommand.addListener((command, tab) => {
    if (!tab?.id) return;
    if (command !== "translate-selection") return;
    const action = "contextMenuTranslate";
    chrome.tabs.sendMessage(tab.id, { action }, () => {
      if (chrome.runtime.lastError) {
        console.error("发送命令消息失败:", chrome.runtime.lastError);
      }
    });
  });
}

function setupMessageListeners() {
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "translate") {
      handleTranslateRequest(request, sender, sendResponse);
      return true;
    }
    if (request.action === "translateImage") {
      handleTranslateImageRequest(request, sender, sendResponse);
      return true;
    }
    if (request.action === "cancelTranslate") {
      // 只取消发起方自己的请求，避免一个标签页关闭弹窗把别的页面翻译打断
      const ownerKey = ownerKeyFor(sender);
      const controller = translationControllers.get(ownerKey);
      if (controller) {
        controller.abort();
        translationControllers.delete(ownerKey);
      }
      sendResponse({ ok: true });
      return false;
    }
    // 可选域名权限只在设置页保存时申请：申请权限需要用户手势，
    // Service Worker 里没有手势，在这里申请只会失败。
    return false;
  });
}

/** 为发起方登记新的控制器：同一发起方的新请求取代旧请求，不同发起方互不相干。 */
function registerController(ownerKey) {
  const controller = new AbortController();
  const previous = translationControllers.get(ownerKey);
  if (previous) previous.abort();
  translationControllers.set(ownerKey, controller);
  return controller;
}

async function handleTranslateImageRequest(request, sender, sendResponse) {
  // 与文本翻译一样按发起方登记：popup 取消时能真正中止图片请求，
  // 而不是只在界面上丢弃结果。
  const ownerKey = ownerKeyFor(sender);
  const controller = registerController(ownerKey);

  try {
    const result = await translateImage(
      request.image,
      request.sourceLang || "auto",
      request.targetLang || "zh",
      {
        signal: controller.signal,
        onChunk: (text) => {
          try {
            chrome.runtime.sendMessage({
              action: "translateImageChunk",
              text,
              // 原样回传 popup 的请求 id：popup 只接受当前这次图片翻译的分块
              requestId: request.requestId,
            }).catch(() => {});
          } catch (_) {
            /* popup 已关闭 */
          }
        },
      }
    );
    try {
      const general = await loadGeneralSettings();
      if (general.enableHistory !== false) {
        await addTranslationHistory({
          originalText: "[image]",
          translatedText: result.translatedText,
          from: result.from || request.sourceLang,
          to: result.to || request.targetLang,
        });
      }
    } catch (e) {
      console.warn("保存历史记录失败:", e);
    }
    sendResponse(result);
  } catch (error) {
    console.error("图片翻译出错:", error);
    sendResponse({ error: error.message || "图片翻译失败" });
  } finally {
    if (translationControllers.get(ownerKey) === controller) {
      translationControllers.delete(ownerKey);
    }
  }
}

async function handleTranslateRequest(request, sender, sendResponse) {
  const tabId = sender?.tab?.id;
  const ownerKey = ownerKeyFor(sender);
  // 同一发起方的新请求取代旧请求；不同 owner 的控制器互不相干
  const controller = registerController(ownerKey);

  const onProgress = (current, total) => {
    if (tabId != null) {
      try {
        // 只把进度发回发起翻译的那一帧，避免 all_frames 下每个 iframe 都收到
        const frameOptions =
          typeof sender?.frameId === "number" ? { frameId: sender.frameId } : {};
        chrome.tabs
          .sendMessage(
            tabId,
            {
              action: "translateProgress",
              current,
              total,
              requestId: request.requestId,
            },
            frameOptions
          )
          .catch(() => {});
      } catch (_) {
        /* popup closed */
      }
    }
    // popup 没有标签页 id，靠这条广播拿分段进度；带上请求 id 供 popup 过滤
    try {
      chrome.runtime.sendMessage({
        action: "translateProgress",
        current,
        total,
        requestId: request.requestId,
      }).catch(() => {});
    } catch (_) {
      /* ignore */
    }
  };

  try {
    // 自定义域名的可选权限在设置页保存时申请；Service Worker 没有用户手势，
    // 在这里申请只会失败，所以不再处理。
    // 翻译风格与历史开关都来自 general 设置
    const general = await loadGeneralSettings();

    const result = await translateTextChunked(
      request.text,
      request.sourceLang || "auto",
      request.targetLang,
      onProgress,
      { signal: controller.signal, style: general.translationStyle }
    );

    const payload =
      typeof result === "string"
        ? { translatedText: result, originalText: request.text }
        : result;

    if (general.enableHistory !== false) {
      try {
        await addTranslationHistory({
          originalText: payload.originalText || request.text,
          translatedText: payload.translatedText,
          from: payload.from || request.sourceLang,
          to: payload.to || request.targetLang,
          detectedLanguage: payload.detectedLanguage,
        });
      } catch (e) {
        console.warn("保存历史记录失败:", e);
      }
    }

    sendResponse(payload);
  } catch (error) {
    console.error("翻译出错:", error);
    sendResponse({ error: error.message || "翻译请求失败" });
  } finally {
    // 只清理自己注册的控制器，避免把后来者的控制器删掉
    if (translationControllers.get(ownerKey) === controller) {
      translationControllers.delete(ownerKey);
    }
  }
}

chrome.runtime.onInstalled.addListener(() => {
  migrateSecretsFromSync().catch(() => {});
  setupContextMenu();
});

init();
