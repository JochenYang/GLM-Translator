/**
 * Content script — selection icon + translation result window.
 * Untrusted translation/error text is applied via textContent only (no XSS).
 */
import { escapeHtml } from "../utils/escapeHtml.js";
import { resolveSourceLanguage } from "../utils/detectLanguage.js";
import { isDomainBlacklisted } from "../utils/domainBlacklist.js";
import { normalizeGeneralSettings } from "../utils/generalSettings.js";
import { allLanguages } from "../common/languages.js";
import { t, getLanguageDisplayName, initLanguage } from "../utils/i18n.js";
import {
  classifyMessagingError,
  MESSAGING_ERROR_KIND,
} from "../utils/messagingErrors.js";
let translationIcon = null;
let lastSelectedText = "";
let currentSourceLang = "auto";
let currentTargetLang = "zh";
let currentOriginalText = "";
let activeTranslateToken = 0;
let popupCleanupFns = [];
// 弹窗内语言只在首次打开时读设置默认值，之后跟随用户的弹窗选择
let langPrefsLoaded = false;
// 当前弹窗是否存在还没结束的翻译请求（决定关闭时是否需要发取消）
let hasPendingTranslation = false;
// 最近一次检测到的源语言，供 auto 源语言下的交换按钮使用
let lastDetectedLang = null;

async function sendMessageWithRetry(message, maxRetries = 3) {
  let lastError;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await chrome.runtime.sendMessage(message);
    } catch (error) {
      lastError = error;
      const kind = classifyMessagingError(error);
      // 上下文失效、后台脚本加载失败：重试永远不会成功，直接给恢复动作
      if (kind === MESSAGING_ERROR_KIND.CONTEXT_INVALIDATED) {
        throw new Error(t("error.contextInvalidated"));
      }
      if (kind === MESSAGING_ERROR_KIND.SCRIPT_LOAD_FAILED) {
        throw new Error(t("error.workerLoadFailed"));
      }
      if (kind === MESSAGING_ERROR_KIND.WORKER_UNAVAILABLE) {
        throw new Error(t("error.workerUnavailable"));
      }
      if (kind !== MESSAGING_ERROR_KIND.RETRYABLE) throw error;
      if (attempt < maxRetries - 1) {
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
        continue;
      }
    }
  }
  // 重试耗尽时保留原始错误，否则只剩一句看不出原因的笼统文案
  throw new Error(
    t("error.serviceNotReady", {
      message: lastError?.message || t("error.unknown"),
    })
  );
}

async function loadGeneral() {
  try {
    if (!chrome?.storage?.sync) return normalizeGeneralSettings();
    const result = await chrome.storage.sync.get("general");
    return normalizeGeneralSettings(result.general || {});
  } catch {
    return normalizeGeneralSettings();
  }
}

/**
 * 密码、支付凭据、验证码类输入：选中内容不能被翻译，否则会发往翻译服务商。
 * 密码框的选中值本身不可见，用户很容易在不知情的情况下把它发出去。
 */
function isSensitiveInput(el) {
  const type = String(el.type || "").toLowerCase();
  if (type === "password") return true;
  const autocomplete = String(el.autocomplete || "").toLowerCase();
  return /password|cc-|otp|one-time-code|webauthn/.test(autocomplete);
}

/**
 * 读取 input / textarea 内的选区（window.getSelection 读不到这类选区）。
 * @returns {{text: string, rect: DOMRect}|null}
 */
function readInputSelection() {
  const el = document.activeElement;
  if (!el) return null;
  const tag = el.tagName;
  if (tag !== "INPUT" && tag !== "TEXTAREA") return null;
  if (isSensitiveInput(el)) return null;
  const start = el.selectionStart;
  const end = el.selectionEnd;
  // 非文本类型 input 的 selectionStart 为 null
  if (typeof start !== "number" || typeof end !== "number" || end <= start) {
    return null;
  }
  const text = String(el.value || "").slice(start, end).trim();
  if (!text) return null;
  return { text, rect: el.getBoundingClientRect() };
}

/**
 * 优先 DOM 选区，其次输入框选区。
 * @returns {{text: string, rect: DOMRect|null}|null}
 */
function readCurrentSelection() {
  // 焦点在密码等敏感输入上时整体不采信：浏览器会把输入框内的选区以掩码圆点的形式
  // 暴露在 window.getSelection() 里，只在 readInputSelection 里拦截挡不住这条路。
  const active = document.activeElement;
  if (active && isSensitiveInput(active)) return null;
  const selection = window.getSelection();
  if (selection) {
    const text = selection.toString().trim();
    if (text) {
      const range =
        selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
      return { text, rect: range ? range.getBoundingClientRect() : null };
    }
  }
  return readInputSelection();
}

async function init() {
  try {
    // 划词弹窗文案走 i18n，先确定界面语言
    await initLanguage();
    addStyles();
    document.querySelector(".glm-translator-icon")?.remove();
    document.querySelector("#glm-translator-container")?.remove();

    createTranslationIcon();
    document.addEventListener("mouseup", handleSelection);
    document.addEventListener("mousedown", (event) => {
      if (translationIcon && !translationIcon.contains(event.target)) {
        hideIcon();
      }
    });

    chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
      if (request.action === "contextMenuTranslate") {
        handleContextMenuTranslate(request)
          .then((result) => sendResponse(result))
          .catch((error) =>
            sendResponse({ success: false, error: error.message })
          );
        return true;
      }
      if (request.action === "translateProgress") {
        // popup 的进度带 requestId（由它自己过滤）；划词弹窗只收自己发起的、不带 id 的进度
        if (request.requestId != null) return;
        updateProgress(request.current, request.total);
      }
    });
  } catch (error) {
    console.error("初始化划词翻译失败:", error);
  }
}

/**
 * 右键菜单 / 快捷键入口：优先用后台带来的 info.selectionText
 * （输入框、textarea 与 iframe 内的选区都能拿到），没有时回退读页面选区。
 * @param {{text?: string}} request
 */
async function handleContextMenuTranslate(request) {
  const local = readCurrentSelection();
  // 右键菜单的选中文本由浏览器给出，可能带出密码框等敏感输入里的内容：
  // 焦点在敏感输入上时不采信它（readCurrentSelection 已经跳过这类输入）。
  const active = document.activeElement;
  const fromMenu =
    active && isSensitiveInput(active) ? "" : (request?.text || "").trim();
  const text = fromMenu || local?.text || "";
  if (!text) {
    return { success: false, error: t("selection.noSelection") };
  }

  const rect = local?.rect;
  const anchorX =
    rect && rect.width ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const anchorY =
    rect && rect.height ? rect.bottom + 8 : window.innerHeight / 2;
  const popupX = Math.max(20, Math.min(anchorX, window.innerWidth - 300));
  const popupY = Math.max(20, Math.min(anchorY, window.innerHeight - 150));

  const settings = await loadGeneral();
  if (isDomainBlacklisted(location.hostname, settings.domainBlacklist)) {
    showNotice(popupX, popupY, t("selection.blacklisted"));
    return { success: true, blacklisted: true };
  }

  showPopup(popupX, popupY, text);
  setTimeout(() => translateText(text), 50);
  return { success: true };
}

function isExtensionContextValid() {
  try {
    return !!(typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id);
  } catch (_) {
    return false;
  }
}

async function handleSelection(event) {
  if (!isExtensionContextValid()) return;

  if (event?.target) {
    const container = document.querySelector("#glm-translator-container");
    if (container && container.contains(event.target)) return;
  }

  const picked = readCurrentSelection();
  const text = picked?.text || "";

  if (!text) {
    hideIcon();
    return;
  }

  lastSelectedText = text;

  try {
    const settings = await loadGeneral();
    if (settings.enableSelection === false) return;

    if (isDomainBlacklisted(location.hostname, settings.domainBlacklist)) {
      return;
    }

    if (text.length < (settings.minSelectionLength || 1)) {
      return;
    }

    let iconX, iconY;
    if (event && event.clientX && event.clientY) {
      iconX = event.clientX;
      iconY = event.clientY;
    } else {
      const rect = picked?.rect;
      if (!rect) return;
      iconX = rect.left + rect.width / 2;
      iconY = rect.top + rect.height / 2;
    }

    const iconSize = 32;
    const margin = 10;
    const offset = 15;
    iconX = iconX + offset;
    if (iconX + iconSize > window.innerWidth - margin) {
      iconX = iconX - offset - iconSize - offset;
    }
    iconY = Math.max(
      margin,
      Math.min(iconY - iconSize / 2, window.innerHeight - iconSize - margin)
    );

    if (settings.selectionTrigger === "instant") {
      showPopup(iconX, iconY, text);
      translateText(text);
    } else {
      if (!translationIcon || !document.body.contains(translationIcon)) {
        createTranslationIcon();
      }
      showIcon(iconX, iconY);
    }
  } catch (error) {
    if (String(error?.message || "").includes("Extension context invalidated")) {
      return;
    }
    console.error("处理选中文本错误:", error);
  }
}

function createTranslationIcon() {
  if (translationIcon) translationIcon.remove();

  translationIcon = document.createElement("div");
  translationIcon.className = "glm-translator-icon";
  const img = document.createElement("img");
  img.src = chrome.runtime.getURL("icons/icon48.png");
  img.alt = t("selection.translation");
  translationIcon.appendChild(img);

  Object.assign(translationIcon.style, {
    position: "fixed",
    zIndex: "2147483646",
    width: "32px",
    height: "32px",
    backgroundColor: "white",
    borderRadius: "50%",
    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
    cursor: "pointer",
    display: "none",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s ease-out",
  });

  translationIcon.addEventListener("mousedown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    handleIconClick();
  });

  document.body.appendChild(translationIcon);
  return translationIcon;
}

function showIcon(x, y) {
  if (!translationIcon || !document.body.contains(translationIcon)) {
    createTranslationIcon();
  }
  translationIcon.style.position = "fixed";
  translationIcon.style.left = `${x}px`;
  translationIcon.style.top = `${y}px`;
  translationIcon.style.display = "flex";
  translationIcon.style.opacity = "0";
  translationIcon.style.transform = "scale(0.8)";
  requestAnimationFrame(() => {
    translationIcon.style.transition = "all 0.2s ease-out";
    translationIcon.style.opacity = "1";
    translationIcon.style.transform = "scale(1)";
  });
}

function hideIcon() {
  if (translationIcon) {
    translationIcon.style.display = "none";
    translationIcon.parentNode?.removeChild(translationIcon);
    translationIcon = null;
  }
}

function handleIconClick() {
  const currentText = lastSelectedText;
  if (!translationIcon) return;
  const iconRect = translationIcon.getBoundingClientRect();
  const iconX = iconRect.left;
  const iconY = iconRect.top;
  hideIcon();
  requestAnimationFrame(() => {
    showPopup(iconX, iconY, currentText);
    translateText(currentText);
  });
}

function languageLabel(code) {
  return getLanguageDisplayName(code || "auto");
}

function buildLangSelect(value, includeAuto) {
  const select = document.createElement("select");
  select.className = "glm-lang-select";
  Object.assign(select.style, {
    fontSize: "12px",
    border: "1px solid #e2e8f0",
    borderRadius: "4px",
    padding: "2px 6px",
    background: "#fff",
    color: "#1e293b",
    maxWidth: "120px",
  });
  if (includeAuto) {
    const opt = document.createElement("option");
    opt.value = "auto";
    opt.textContent = languageLabel("auto");
    select.appendChild(opt);
  }
  for (const code of Object.keys(allLanguages)) {
    if (code === "detect" || code === "auto") continue;
    const opt = document.createElement("option");
    opt.value = code;
    opt.textContent = languageLabel(code);
    select.appendChild(opt);
  }
  select.value = value;
  return select;
}

function runPopupCleanup() {
  while (popupCleanupFns.length) {
    try {
      popupCleanupFns.pop()();
    } catch (_) {
      /* ignore */
    }
  }
}

function hidePopup() {
  // 让所有在途结果失效，避免关闭后把旧译文写回新弹窗
  activeTranslateToken++;

  const container = document.querySelector("#glm-translator-container");
  const hadPending = hasPendingTranslation;
  hasPendingTranslation = false;

  runPopupCleanup();
  container?.remove();

  // 只有确实存在进行中的翻译才通知后台取消；关闭空弹窗不再发请求
  if (hadPending) {
    try {
      chrome.runtime.sendMessage({ action: "cancelTranslate" }).catch(() => {});
    } catch (_) {
      /* ignore */
    }
  }
}

/**
 * @param {number} x
 * @param {number} y
 * @param {string} [originalHint]
 */
function showPopup(x, y, originalHint = "") {
  hidePopup();
  // 新弹窗的检测结果未知，交换按钮先禁用，翻译完再放开
  lastDetectedLang = null;

  const container = document.createElement("div");
  container.id = "glm-translator-container";
  Object.assign(container.style, {
    position: "fixed",
    visibility: "hidden",
    left: "0",
    top: "0",
    zIndex: "2147483647",
    backgroundColor: "#ffffff",
    borderRadius: "8px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.15), 0 2px 8px rgba(0,0,0,0.1)",
    minWidth: "360px",
    maxWidth: "640px",
    width: "fit-content",
    border: "1px solid #e5e7eb",
    overflow: "hidden",
    transform: "scale(0.95)",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  });
  document.body.appendChild(container);

  // Toolbar
  const toolbar = document.createElement("div");
  toolbar.setAttribute("data-component", "toolbar");
  toolbar.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#f8fafc;border-bottom:1px solid #e2e8f0;gap:8px;cursor:move;user-select:none;";

  const left = document.createElement("div");
  left.style.cssText = "display:flex;align-items:center;gap:6px;flex:1;flex-wrap:wrap;";

  const logo = document.createElement("div");
  logo.style.cssText =
    "width:22px;height:22px;background:#3b82f6;border-radius:4px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;flex-shrink:0;";
  logo.textContent = "T";

  const sourceSelect = buildLangSelect(currentSourceLang, true);
  sourceSelect.dataset.role = "source-lang";
  const swapBtn = document.createElement("button");
  swapBtn.type = "button";
  swapBtn.dataset.role = "swap";
  swapBtn.textContent = "⇄";
  swapBtn.title = t("selection.swap");
  swapBtn.setAttribute("aria-label", t("selection.swap"));
  Object.assign(swapBtn.style, {
    border: "none",
    background: "#e2e8f0",
    borderRadius: "4px",
    cursor: "pointer",
    padding: "2px 6px",
    fontSize: "12px",
  });
  const targetSelect = buildLangSelect(currentTargetLang, false);
  targetSelect.dataset.role = "target-lang";

  const detectedBadge = document.createElement("span");
  detectedBadge.dataset.role = "detected";
  detectedBadge.style.cssText =
    "font-size:11px;color:#64748b;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";

  left.appendChild(logo);
  left.appendChild(sourceSelect);
  left.appendChild(swapBtn);
  left.appendChild(targetSelect);
  left.appendChild(detectedBadge);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", t("selection.close"));
  closeBtn.textContent = "×";
  Object.assign(closeBtn.style, {
    width: "28px",
    height: "28px",
    border: "none",
    borderRadius: "6px",
    background: "rgba(59,130,246,0.08)",
    cursor: "pointer",
    fontSize: "18px",
    lineHeight: "1",
    color: "#6b7280",
  });

  toolbar.appendChild(left);
  toolbar.appendChild(closeBtn);
  container.appendChild(toolbar);

  // Body sections
  const body = document.createElement("div");
  body.dataset.role = "body";
  body.style.cssText = "padding:0;max-height:420px;overflow:auto;";

  const progressEl = document.createElement("div");
  progressEl.dataset.role = "progress";
  progressEl.style.cssText =
    "display:none;padding:8px 14px;font-size:12px;color:#64748b;background:#f1f5f9;";

  const originalSection = document.createElement("div");
  originalSection.style.cssText = "padding:10px 14px;border-bottom:1px solid #f1f5f9;";
  const originalLabel = document.createElement("div");
  originalLabel.style.cssText =
    "font-size:11px;color:#94a3b8;margin-bottom:4px;font-weight:600;";
  originalLabel.textContent = t("selection.original");
  const originalTextEl = document.createElement("div");
  originalTextEl.dataset.role = "original";
  originalTextEl.style.cssText =
    "font-size:13px;color:#64748b;white-space:pre-wrap;word-break:break-word;max-height:100px;overflow:auto;";
  originalTextEl.textContent = originalHint || "";
  originalSection.appendChild(originalLabel);
  originalSection.appendChild(originalTextEl);

  const resultSection = document.createElement("div");
  resultSection.style.cssText = "padding:12px 14px;min-height:64px;";
  const resultLabel = document.createElement("div");
  resultLabel.style.cssText =
    "font-size:11px;color:#94a3b8;margin-bottom:4px;font-weight:600;";
  resultLabel.textContent = t("selection.translation");
  const resultEl = document.createElement("div");
  resultEl.dataset.role = "result";
  resultEl.className = "glm-result";
  resultEl.style.cssText =
    "font-size:14px;color:#1e293b;white-space:pre-wrap;word-break:break-word;line-height:1.6;";
  resultEl.textContent = "";
  const loadingEl = document.createElement("div");
  loadingEl.dataset.role = "loading";
  loadingEl.style.cssText =
    "display:flex;align-items:center;justify-content:center;gap:6px;padding:24px;color:#64748b;font-size:13px;";
  loadingEl.textContent = t("popup.translating");
  resultSection.appendChild(resultLabel);
  resultSection.appendChild(loadingEl);
  resultSection.appendChild(resultEl);

  body.appendChild(progressEl);
  body.appendChild(originalSection);
  body.appendChild(resultSection);
  container.appendChild(body);

  // Action bar
  const actionBar = document.createElement("div");
  actionBar.setAttribute("data-component", "actionbar");
  actionBar.style.cssText =
    "display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:8px 12px;background:#f8fafc;border-top:1px solid #e2e8f0;";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.title = t("popup.copyTranslation");
  copyBtn.textContent = t("selection.copy");
  styleActionBtn(copyBtn);

  actionBar.appendChild(copyBtn);
  container.appendChild(actionBar);

  // Events
  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    hidePopup();
  });

  copyBtn.addEventListener("click", async () => {
    const text = resultEl.textContent || "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = t("popup.copySuccess");
      setTimeout(() => {
        copyBtn.textContent = t("selection.copy");
      }, 800);
    } catch (err) {
      console.error("复制失败:", err);
    }
  });

  const retranslate = () => {
    const text = currentOriginalText || originalTextEl.textContent;
    if (text) translateText(text);
  };

  sourceSelect.addEventListener("change", () => {
    currentSourceLang = sourceSelect.value;
    // 手动改了源语言就不再依赖旧的检测结果
    if (currentSourceLang !== "auto") lastDetectedLang = null;
    refreshSwapState(container);
    retranslate();
  });
  targetSelect.addEventListener("change", () => {
    currentTargetLang = targetSelect.value;
    refreshSwapState(container);
    retranslate();
  });
  swapBtn.addEventListener("click", () => {
    if (currentSourceLang === "auto") {
      // auto 时用检测结果当新的源语言；和目标语言撞车就按中英推断
      if (!lastDetectedLang) return;
      const nextSource = lastDetectedLang;
      let nextTarget = currentTargetLang;
      if (nextTarget === nextSource) {
        nextTarget = nextTarget === "zh" ? "en" : "zh";
      }
      currentSourceLang = nextSource;
      currentTargetLang = nextTarget;
    } else {
      const previousSource = currentSourceLang;
      currentSourceLang = currentTargetLang;
      currentTargetLang = previousSource;
    }
    sourceSelect.value = currentSourceLang;
    targetSelect.value = currentTargetLang;
    refreshSwapState(container);
    retranslate();
  });

  // Drag (toolbar only) — cleaned up on close
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let startLeft = 0;
  let startTop = 0;

  const onPointerDown = (e) => {
    if (!e.target.closest('[data-component="toolbar"]')) return;
    if (e.target.closest("select,button")) return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startLeft = parseInt(container.style.left, 10) || container.offsetLeft;
    startTop = parseInt(container.style.top, 10) || container.offsetTop;
    container.style.transition = "none";
    e.preventDefault();
  };
  const onPointerMove = (e) => {
    if (!isDragging) return;
    const maxX = window.innerWidth - container.offsetWidth - 10;
    const maxY = window.innerHeight - container.offsetHeight - 10;
    const nx = Math.max(10, Math.min(startLeft + e.clientX - startX, maxX));
    const ny = Math.max(10, Math.min(startTop + e.clientY - startY, maxY));
    container.style.left = nx + "px";
    container.style.top = ny + "px";
  };
  const onPointerUp = () => {
    isDragging = false;
  };

  container.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("pointermove", onPointerMove);
  document.addEventListener("pointerup", onPointerUp);
  popupCleanupFns.push(() => {
    container.removeEventListener("pointerdown", onPointerDown);
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
  });

  // Esc + outside click
  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      hidePopup();
    }
  };
  const onDocMouseDown = (e) => {
    if (!container.contains(e.target)) {
      hidePopup();
    }
  };
  // Delay outside-click so the opening click doesn't immediately close
  const outsideTimer = setTimeout(() => {
    document.addEventListener("mousedown", onDocMouseDown, true);
  }, 200);
  document.addEventListener("keydown", onKeyDown, true);
  popupCleanupFns.push(() => {
    clearTimeout(outsideTimer);
    document.removeEventListener("mousedown", onDocMouseDown, true);
    document.removeEventListener("keydown", onKeyDown, true);
  });

  // Position
  container.style.visibility = "visible";
  const rect = container.getBoundingClientRect();
  let finalX = x + 40;
  let finalY = y;
  if (finalX + rect.width > window.innerWidth - 20) {
    finalX = Math.max(20, x - rect.width - 20);
  }
  if (finalY + rect.height > window.innerHeight - 20) {
    finalY = Math.max(20, window.innerHeight - rect.height - 20);
  }
  if (finalY < 20) finalY = 20;
  container.style.left = `${finalX}px`;
  container.style.top = `${finalY}px`;
  requestAnimationFrame(() => {
    container.style.transition = "transform 0.2s ease, opacity 0.2s ease";
    container.style.transform = "scale(1)";
    container.style.opacity = "1";
  });

  refreshSwapState(container);

  return container;
}

/**
 * 交换按钮可用性：auto 源语言下需要已知的检测结果才能交换。
 * @param {ParentNode|null} container
 */
function refreshSwapState(container) {
  const btn = container?.querySelector('[data-role="swap"]');
  if (!btn) return;
  const disabled = currentSourceLang === "auto" && !lastDetectedLang;
  btn.disabled = disabled;
  btn.setAttribute("aria-disabled", disabled ? "true" : "false");
  btn.style.opacity = disabled ? "0.45" : "1";
  btn.style.cursor = disabled ? "not-allowed" : "pointer";
}

/**
 * 只显示一条提示（例如命中黑名单），不发起翻译。
 * @param {number} x
 * @param {number} y
 * @param {string} message
 */
function showNotice(x, y, message) {
  const container = showPopup(x, y, "");
  const loadingEl = container.querySelector('[data-role="loading"]');
  if (loadingEl) loadingEl.style.display = "none";
  const resultEl = container.querySelector('[data-role="result"]');
  if (resultEl) {
    resultEl.textContent = message;
    resultEl.style.color = "#dc2626";
  }
  updateProgress(0, 0);
}

function styleActionBtn(btn) {
  Object.assign(btn.style, {
    background: "transparent",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    cursor: "pointer",
    color: "#475569",
    fontSize: "12px",
    padding: "4px 10px",
  });
}

function updateProgress(current, total) {
  const container = document.querySelector("#glm-translator-container");
  if (!container) return;
  const progressEl = container.querySelector('[data-role="progress"]');
  if (!progressEl) return;
  if (total > 1) {
    progressEl.style.display = "block";
    progressEl.textContent = t("popup.status.translatingChunks", {
      current,
      total,
    });
  } else {
    progressEl.style.display = "none";
  }
}

function setLoading(container, loading) {
  const loadingEl = container.querySelector('[data-role="loading"]');
  const resultEl = container.querySelector('[data-role="result"]');
  if (loadingEl) loadingEl.style.display = loading ? "flex" : "none";
  if (resultEl && loading) resultEl.textContent = "";
}

/**
 * Safe: only textContent for untrusted strings.
 * @param {string} text
 */
async function translateText(text) {
  if (!text || !text.trim()) return;

  currentOriginalText = text;

  // 先确保弹窗存在再取 token：showPopup 内部会 hidePopup（递增 token）
  let container = document.querySelector("#glm-translator-container");
  if (!container) {
    container = showPopup(
      window.innerWidth / 2 - 180,
      window.innerHeight / 2 - 100,
      text
    );
  }

  const token = ++activeTranslateToken;

  const originalEl = container.querySelector('[data-role="original"]');
  const resultEl = container.querySelector('[data-role="result"]');
  const detectedEl = container.querySelector('[data-role="detected"]');
  const sourceSelect = container.querySelector('[data-role="source-lang"]');
  const targetSelect = container.querySelector('[data-role="target-lang"]');

  if (originalEl) originalEl.textContent = text;

  if (!langPrefsLoaded) {
    // 只在首次翻译时读默认语言，之后沿用弹窗里用户选过的语言
    const settings = await loadGeneral();
    if (token !== activeTranslateToken) return;
    currentSourceLang = settings.sourceLang || "auto";
    currentTargetLang = settings.targetLang || "zh";
    langPrefsLoaded = true;
    if (sourceSelect) sourceSelect.value = currentSourceLang;
    if (targetSelect) targetSelect.value = currentTargetLang;
  } else {
    if (sourceSelect) currentSourceLang = sourceSelect.value;
    if (targetSelect) currentTargetLang = targetSelect.value;
  }

  // Local detection for UI
  const resolved = resolveSourceLanguage(text, currentSourceLang);
  if (detectedEl) {
    if (currentSourceLang === "auto" && resolved.detected) {
      lastDetectedLang = resolved.detected;
      detectedEl.textContent = t("popup.status.detected", {
        lang: languageLabel(resolved.detected),
      });
    } else {
      lastDetectedLang = null;
      detectedEl.textContent = "";
    }
  }
  refreshSwapState(container);

  setLoading(container, true);
  updateProgress(0, 0);
  hasPendingTranslation = true;

  try {
    const response = await sendMessageWithRetry({
      action: "translate",
      text,
      sourceLang: currentSourceLang,
      targetLang: currentTargetLang,
    });

    if (token !== activeTranslateToken) return;
    hasPendingTranslation = false;

    setLoading(container, false);
    const progressEl = container.querySelector('[data-role="progress"]');
    if (progressEl) progressEl.style.display = "none";

    if (response?.translatedText) {
      // CRITICAL: textContent only — never innerHTML with API text
      resultEl.textContent = response.translatedText;
      resultEl.style.color = "#1e293b";

      const detected =
        response.detectedLanguage ||
        (currentSourceLang === "auto" ? resolved.detected : null);
      if (currentSourceLang === "auto" && detected) {
        lastDetectedLang = detected;
        if (detectedEl) {
          detectedEl.textContent = t("popup.status.detected", {
            lang: languageLabel(detected),
          });
        }
        refreshSwapState(container);
      }
    } else if (response?.error) {
      resultEl.textContent = response.error;
      resultEl.style.color = "#dc2626";
    } else {
      resultEl.textContent = t("popup.translationFailedUnknown");
      resultEl.style.color = "#dc2626";
    }
  } catch (error) {
    if (token !== activeTranslateToken) return;
    hasPendingTranslation = false;
    setLoading(container, false);
    if (resultEl) {
      resultEl.textContent = error.message || t("popup.unknownError");
      resultEl.style.color = "#dc2626";
    }
  }
}

function addStyles() {
  const styleId = "glm-translator-styles";
  document.getElementById(styleId)?.remove();
  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    .glm-translator-icon {
      position: fixed;
      z-index: 2147483646;
      width: 32px;
      height: 32px;
      background: white;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .glm-translator-icon img {
      width: 20px;
      height: 20px;
    }
  `;
  document.head.appendChild(style);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

// Export for unit-test style static audit of escape usage
export { escapeHtml, translateText as contentTranslateText, hidePopup };
