<template>
  <div
    class="shell"
    @paste="onPaste"
    @dragover.prevent="dragOver = true"
    @dragleave.prevent="dragOver = false"
    @drop.prevent="onDrop"
  >
    <header class="topbar">
      <div class="brand">
        <img class="brand-logo" :src="logoUrl" alt="GLM Translator" />
        <span class="brand-name">GLM</span>
      </div>
      <label class="sr-only" for="engine-select">{{ translate("popup.engineLabel") }}</label>
      <img
        v-if="currentProvider === 'bilibili'"
        class="engine-logo"
        :src="bilibiliLogo"
        alt=""
      />
      <select
        id="engine-select"
        v-model="currentProvider"
        class="engine-select"
        :disabled="!!pastedImage"
        @change="onEngineChange"
      >
        <option v-if="unconfiguredProvider" :value="unconfiguredProvider" disabled>
          {{ engineDisplayName(unconfiguredProvider) }} — {{ translate("popup.engineNeedsConfig") }}
        </option>
        <option v-for="engine in engineOptions" :key="engine.id" :value="engine.id">
          {{ engine.name }}
        </option>
      </select>
      <button
        type="button"
        class="icon-btn"
        @click="openSettings"
        :title="translate('popup.settings')"
        :aria-label="translate('popup.settings')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      </button>
    </header>

    <div class="engine-line">
      <span class="hint">{{ translate("popup.engineLabel") }}: {{ activeEngineLabel }}</span>
    </div>
    <p v-if="pastedImage" class="hint warn engine-note">{{ translate("popup.imageEngineFixed") }}</p>
    <p v-else-if="engineHint" class="hint warn engine-note">
      {{ engineHint }}
      <button
        v-if="engineHintKey === 'popup.engineNeedsConfig'"
        type="button"
        class="text-btn"
        @click="openSettings"
      >
        {{ translate("popup.goToSettings") }}
      </button>
    </p>

    <div class="langbar">
      <select
        v-model="sourceLang"
        class="lang"
        :aria-label="translate('popup.sourceLanguage')"
        @change="onSourceLangChange"
      >
        <option value="auto">{{ translate("lang.auto") }}</option>
        <optgroup :label="translate('lang.common')">
          <option v-for="code in commonLanguages" :key="'s'+code" :value="code">{{ getLanguageDisplayName(code) }}</option>
        </optgroup>
        <optgroup :label="translate('lang.all')">
          <option v-for="code in otherLanguages" :key="'sa'+code" :value="code">{{ getLanguageDisplayName(code) }}</option>
        </optgroup>
      </select>
      <button
        type="button"
        class="swap"
        @click="switchLanguages"
        :title="translate('popup.switchLanguages')"
        :aria-label="translate('popup.switchLanguages')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M8 3L4 7L8 11"></path>
          <path d="M4 7H20"></path>
          <path d="M16 21L20 17L16 13"></path>
          <path d="M20 17H4"></path>
        </svg>
      </button>
      <select
        v-model="targetLang"
        class="lang"
        :aria-label="translate('popup.targetLanguage')"
        @change="onTargetLangChange"
      >
        <optgroup :label="translate('lang.common')">
          <option v-for="code in commonLanguages" :key="'t'+code" :value="code">{{ getLanguageDisplayName(code) }}</option>
        </optgroup>
        <optgroup :label="translate('lang.all')">
          <option v-for="code in otherLanguages" :key="'ta'+code" :value="code">{{ getLanguageDisplayName(code) }}</option>
        </optgroup>
      </select>
      <span v-if="detectedLabel" class="detected">{{ detectedLabel }}</span>
    </div>

    <section class="panel" :class="{ over: dragOver }">
      <div class="panel-label">
        <span>{{ translate("popup.sourceLabel") }}</span>
        <button type="button" class="text-btn" @click="fileInput?.click()">{{ translate("popup.pickImage") }}</button>
        <input ref="fileInput" class="file" type="file" accept="image/*" @change="onFile" />
      </div>
      <div v-if="pastedImage" class="shot">
        <img :src="pastedImage" alt="" />
        <button type="button" class="text-btn" @click="clearImage">{{ translate("popup.clearImage") }}</button>
      </div>
      <textarea
        v-else
        v-model="inputText"
        class="source"
        :placeholder="translate('popup.inputPlaceholder')"
        @input="handleInput"
        ref="inputTextarea"
      ></textarea>
      <div class="panel-foot">
        <span>{{ pastedImage ? translate("popup.imageNote") : translate("popup.pasteHint") }}</span>
        <span v-if="!pastedImage">{{ inputText.length }}</span>
      </div>
    </section>

    <section class="panel result">
      <div class="panel-label">
        <span>{{ translate("popup.resultLabel") }}</span>
        <span v-if="status === 'loading'" class="hint">{{ progressText }}</span>
      </div>
      <div class="result-body" ref="resultArea" aria-live="polite">
        <div v-if="status === 'loading' && !translatedText" class="loading-state">
          <div class="loading-spinner" aria-hidden="true"></div>
          <span>{{ progressText }}</span>
        </div>
        <div v-else-if="status === 'error'" class="notice notice-danger result-error" role="alert">
          {{ errorMessage }}
        </div>
        <div v-else-if="translatedText" class="result-text">{{ translatedText }}</div>
        <div v-else class="empty-result">
          {{ translate(cancelled ? "popup.status.cancelled" : "popup.emptyResult") }}
        </div>
      </div>
      <div v-if="status === 'loading'" class="panel-foot">
        <span></span>
        <button type="button" class="text-btn" @click="cancelTranslation">{{ translate("popup.cancel") }}</button>
      </div>
      <div v-else-if="status === 'error' && retryAvailable()" class="panel-foot">
        <span></span>
        <button type="button" class="text-btn" @click="retryTranslation">{{ translate("popup.retry") }}</button>
      </div>
      <div v-else-if="translatedText" class="panel-foot">
        <span></span>
        <button
          type="button"
          class="icon-btn"
          @click="copyTranslation"
          :title="translate('popup.copyTranslation')"
          :aria-label="translate('popup.copyTranslation')"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
        </button>
      </div>
    </section>

    <div
      v-if="toast"
      class="fixed left-1/2 top-4 -translate-x-1/2 px-3 py-1.5 shadow-sm"
      :class="toast.kind === 'success' ? 'notice-success' : 'notice-danger'"
      role="status"
    >
      {{ toast.message }}
    </div>
  </div>
</template>
<script>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from "vue";
import { allLanguages, COMMON_LANGUAGE_CODES } from "../common/languages";
import {
  initLanguage,
  getCurrentLanguage,
  t,
  getLanguageDisplayName,
  setupLanguageListener,
} from "../utils/i18n.js";
import { resolveSourceLanguage } from "../utils/detectLanguage.js";
import {
  getSelectedApiConfig,
  loadApiConfigs,
  saveApiConfigs,
} from "../utils/secureStorage.js";
import { getProviderConfig, getRecommendedProviders } from "../config/providers.js";
import {
  classifyMessagingError,
  MESSAGING_ERROR_KIND,
} from "../utils/messagingErrors.js";

// 翻译状态机：加载、成功、错误分开展示，不再往译文里写占位文案或靠字符串前缀判断
const STATUS = { IDLE: "idle", LOADING: "loading", SUCCESS: "success", ERROR: "error" };
// 免 Key 引擎固定出现在下拉里：与设置页的推荐列表同源，顺序一致；
// 新增免 Key 引擎只需在 providers.js 登记，不必在这里再补一份
const KEYLESS_PROVIDER_IDS = getRecommendedProviders()
  .filter((provider) => provider.noApiKeyRequired)
  .map((provider) => provider.id);
// B 站图片接口对 data URL 的长度上限
const MAX_IMAGE_URL_LEN = 8_000_000;
// 压缩时先逐级降质量，再逐级缩边长，直到 data URL 落在上限内
const IMAGE_QUALITY_STEPS = [0.9, 0.8, 0.7, 0.6];
const IMAGE_MIN_EDGE = 512;
const TOAST_DURATION_MS = 1500;

// 请求序号：每次发起翻译自增；await 之后先比对序号，被取代的请求不写入任何内容（包括错误）
let requestSeq = 0;
// 图片翻译的归属 id：translateImage 请求带上，分块消息原样回传，只接受当前 id 的分块
let imageRequestSeq = 0;
let activeImageRequestId = null;
// 当前文本翻译的请求 id：进度是 runtime 广播，按它过滤掉其他页面发来的进度
let activeTextRequestId = null;
// 选图序号：读图与压缩是异步的，连贴两张图时只接受最后一次
let imagePickSeq = 0;

export default {
  name: "Popup",
  setup() {
    const sourceLang = ref("auto");
    const targetLang = ref("zh");
    const inputText = ref("");
    const translatedText = ref("");
    const status = ref(STATUS.IDLE);
    const errorMessage = ref("");
    const cancelled = ref(false);
    const progressCurrent = ref(0);
    const progressTotal = ref(0);
    const inputTextarea = ref(null);
    const resultArea = ref(null);
    const fileInput = ref(null);
    const pastedImage = ref("");
    const dragOver = ref(false);
    const currentLanguage = ref("zh");
    const forceUpdateKey = ref(0); // 语言变化时自增，让依赖 t() 的计算属性重新求值
    const detectedCode = ref(null);
    const currentProvider = ref("microsoft");
    const savedApisForEngines = ref([]);
    const selectedApiId = ref(null);
    const engineHintKey = ref("");
    const toast = ref(null);
    let previousSelection = "microsoft"; // 切换失败时回退到的下拉值
    let resizeObserverRef = null; // ResizeObserver 引用，用于 onUnmounted 断开
    let mountTimer = null;
    let toastTimer = null;
    let debounceResize = null;
    let langWatchArmed = false; // 首次从存储恢复语言时不触发写回与重译
    let disposed = false;
    let lastFailureKind = ""; // "text" | "image"：重试时知道该重跑哪条链路

    const logoUrl = chrome.runtime.getURL("icons/icon48.png");
    const bilibiliLogo = chrome.runtime.getURL("icons/bilibili.svg");

    // 响应式的 t()：读取 forceUpdateKey 建立依赖，语言变化后模板与计算属性随之更新
    const translate = (key, params = {}) => {
      forceUpdateKey.value;
      return t(key, params);
    };

    // ─── 语言列表 ────────────────────────────────────────────
    // 常用语言列表（置顶）
    const commonLanguages = computed(() => {
      forceUpdateKey.value;
      return COMMON_LANGUAGE_CODES.filter((code) => allLanguages[code]);
    });

    // 其余所有语言列表（按界面语言下的显示名排序）
    const otherLanguages = computed(() => {
      forceUpdateKey.value;
      currentLanguage.value;
      const commonSet = new Set(COMMON_LANGUAGE_CODES);
      return Object.keys(allLanguages)
        .filter(
          (code) =>
            code !== "detect" && code !== "auto" && !commonSet.has(code)
        )
        .sort((a, b) =>
          getLanguageDisplayName(a).localeCompare(
            getLanguageDisplayName(b),
            currentLanguage.value === "en" ? "en" : "zh-CN"
          )
        );
    });

    const detectedLabel = computed(() => {
      forceUpdateKey.value;
      if (!detectedCode.value) return "";
      return translate("popup.status.detected", {
        lang: getLanguageDisplayName(detectedCode.value),
      });
    });

    const progressText = computed(() => {
      forceUpdateKey.value;
      if (progressTotal.value > 1) {
        return translate("popup.status.translatingChunks", {
          current: progressCurrent.value,
          total: progressTotal.value,
        });
      }
      return translate("popup.translating");
    });

    // ─── 引擎与模型 ──────────────────────────────────────────
    function engineDisplayName(providerId) {
      const key = `provider.name.${providerId}`;
      const localized = t(key);
      if (localized && localized !== key) return localized;
      return getProviderConfig(providerId)?.name || providerId;
    }

    // 模型显示名：优先 i18n 键；缺键时 t() 返回键名本身，比较后回退到预设名与模型 ID
    function modelDisplayName(providerId, modelId) {
      if (!modelId) return "";
      const key = `provider.model.${modelId}`;
      const localized = t(key);
      if (localized && localized !== key) return localized;
      const presetModel = getProviderConfig(providerId)?.models?.find(
        (m) => m.id === modelId
      );
      return presetModel?.name || modelId;
    }

    // 「厂商 · 模型」；免 Key 引擎的占位模型名与厂商名相同时不重复显示
    function engineOptionName(providerId, modelId) {
      const providerName = engineDisplayName(providerId);
      const modelName = modelDisplayName(providerId, modelId);
      return modelName && modelName !== providerName
        ? `${providerName} · ${modelName}`
        : providerName;
    }

    // 免 Key 引擎的模型：取其已保存配置（优先当前选中的那条）的 model，否则取预设默认模型
    function keylessModel(providerId) {
      const list = savedApisForEngines.value.filter(
        (api) => api.provider === providerId
      );
      const saved =
        list.find((api) => api.id === selectedApiId.value) || list[0];
      return saved?.model || getProviderConfig(providerId)?.defaultModel || "";
    }

    // 免 Key 引擎各一项（value 为厂商 id）；需要 Key 的引擎按已保存配置逐条展开（value 为配置 id）
    const engineOptions = computed(() => {
      forceUpdateKey.value;
      const options = KEYLESS_PROVIDER_IDS.map((id) => ({
        id,
        name: engineOptionName(id, keylessModel(id)),
      }));
      for (const api of savedApisForEngines.value) {
        if (getProviderConfig(api.provider)?.noApiKeyRequired) continue;
        options.push({
          id: api.id,
          name: engineOptionName(api.provider, api.model),
        });
      }
      return options;
    });

    // 当前生效的「厂商 · 模型」；下拉里没有对应项（引擎需要 Key 但未配置）时只显示厂商名
    const activeEngineLabel = computed(() => {
      forceUpdateKey.value;
      const option = engineOptions.value.find(
        (e) => e.id === currentProvider.value
      );
      return option ? option.name : engineDisplayName(currentProvider.value);
    });

    // 选中的引擎需要 Key 但没有已存配置：用一条禁用项占位，避免下拉显示成另一个引擎
    const unconfiguredProvider = computed(() => {
      forceUpdateKey.value;
      const id = currentProvider.value;
      if (engineOptions.value.some((e) => e.id === id)) return "";
      return getProviderConfig(id) ? id : "";
    });

    const engineHint = computed(() =>
      engineHintKey.value ? translate(engineHintKey.value) : ""
    );

    async function loadCurrentEngine() {
      try {
        const { savedApis, selectedApiId: storedApiId } =
          await loadApiConfigs();
        savedApisForEngines.value = savedApis || [];
        selectedApiId.value = storedApiId || null;
        // 以 translator 实际会用的配置为准，下拉显示的必须与真正发请求的一致
        const { provider, config } = await getSelectedApiConfig();
        if (getProviderConfig(provider)?.noApiKeyRequired) {
          currentProvider.value = provider;
        } else if (config?.id) {
          currentProvider.value = config.id;
        } else if (provider) {
          currentProvider.value = provider;
          engineHintKey.value = "popup.engineNeedsConfig";
        }
        previousSelection = currentProvider.value;
      } catch (error) {
        console.error("加载翻译引擎失败:", error);
      }
    }

    async function onEngineChange() {
      const target = currentProvider.value;
      const prev = engineOptions.value.some((e) => e.id === previousSelection)
        ? previousSelection
        : "microsoft";
      try {
        const { savedApis } = await loadApiConfigs();
        savedApisForEngines.value = savedApis || [];
        const preset = getProviderConfig(target);
        let selection;
        if (preset?.noApiKeyRequired) {
          selection = { selectedProvider: target, selectedApiId: null };
        } else {
          const api = (savedApis || []).find((a) => a.id === target);
          if (!api) {
            engineHintKey.value = "popup.engineNeedsConfig";
            currentProvider.value = prev;
            return;
          }
          selection = {
            selectedProvider: api.provider,
            selectedApiId: api.id,
          };
        }
        await saveApiConfigs(savedApis || [], selection);
        selectedApiId.value = selection.selectedApiId;
        previousSelection = target;
        engineHintKey.value = "";
        // 图片翻译固定走 B 站，切换引擎不重跑
        if (pastedImage.value) return;
        if (inputText.value.trim()) {
          await handleTranslate();
        }
      } catch (error) {
        console.error("切换翻译引擎失败:", error);
        engineHintKey.value = "popup.engineSwitchFailed";
        currentProvider.value = prev;
      }
    }

    // ─── 语言切换 ────────────────────────────────────────────
    // 交换语言：只改两个 ref，重译统一由 watch 触发一次。
    // 有成功译文时把译文放进输入框做反向翻译，所以 auto 源语言下新目标是检测到的语言。
    function switchLanguages() {
      const oldSource = sourceLang.value;
      const oldTarget = targetLang.value;
      let newSource = oldTarget;
      let newTarget = oldSource;

      if (oldSource === "auto") {
        newTarget =
          detectedCode.value && detectedCode.value !== oldTarget
            ? detectedCode.value
            : oldTarget === "zh"
              ? "en"
              : "zh";
      }

      // 如果互换后源与目标相同，智能调整目标语言
      if (newSource === newTarget) {
        newTarget = newSource === "zh" ? "en" : "zh";
      }

      if (!pastedImage.value && status.value === STATUS.SUCCESS) {
        inputText.value = translatedText.value;
      }
      translatedText.value = "";
      errorMessage.value = "";
      detectedCode.value = null;
      status.value = STATUS.IDLE;
      cancelled.value = false;

      sourceLang.value = newSource;
      targetLang.value = newTarget;
    }

    // 语言冲突防呆：防止源与目标选成同一种语言
    const onSourceLangChange = () => {
      if (
        sourceLang.value !== "auto" &&
        sourceLang.value === targetLang.value
      ) {
        targetLang.value = sourceLang.value === "zh" ? "en" : "zh";
      }
    };

    const onTargetLangChange = () => {
      if (
        sourceLang.value !== "auto" &&
        sourceLang.value === targetLang.value
      ) {
        sourceLang.value = targetLang.value === "zh" ? "en" : "zh";
      }
    };

    // 语言变化：只写回「最近使用」，设置页的默认语言不被覆盖；随后重译一次
    watch([sourceLang, targetLang], async ([newSourceLang, newTargetLang]) => {
      if (!langWatchArmed) return;
      try {
        const settings = await chrome.storage.sync.get("general");
        await chrome.storage.sync.set({
          general: {
            ...(settings.general || {}), // 保留其他设置
            lastSourceLang: newSourceLang,
            lastTargetLang: newTargetLang,
          },
        });
      } catch (error) {
        console.error("保存语言设置失败:", error);
      }

      if (pastedImage.value) {
        await handleImageTranslate();
      } else if (inputText.value.trim()) {
        await handleTranslate();
      }
    });

    // 监听输入文本变化，自动调整高度
    watch(inputText, () => {
      // 使用nextTick确保DOM已更新后再调整高度
      nextTick(() => {
        // 使用防抖处理以降低频繁调整的性能消耗
        if (!debounceResize) {
          debounceResize = createDebounce(autoResize, 50);
        }
        debounceResize();
      });
    });

    // 监听翻译结果与状态变化，自动调整结果区域高度
    watch([translatedText, status], () => {
      nextTick(() => {
        adjustResultHeight();
      });
    });

    // 带自动重试的消息发送 - 应对 MV3 Service Worker 休眠唤醒竞态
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

    // ─── 状态机 ──────────────────────────────────────────────
    function resetProgress() {
      progressCurrent.value = 0;
      progressTotal.value = 0;
    }

    function beginLoading() {
      status.value = STATUS.LOADING;
      errorMessage.value = "";
      translatedText.value = "";
      cancelled.value = false;
      activeImageRequestId = null;
      activeTextRequestId = null;
      resetProgress();
    }

    // 失败时保留原始错误，前面加「翻译失败」便于与译文区分；没有错误信息时明确提示未知错误
    function describeTranslationError(raw) {
      const message = typeof raw === "string" ? raw : raw?.message;
      return message
        ? `${translate("popup.translationFailed")}: ${message}`
        : translate("popup.translationFailedUnknown");
    }

    function failCurrent(raw) {
      status.value = STATUS.ERROR;
      errorMessage.value = describeTranslationError(raw);
      resetProgress();
    }

    // 让所有在途结果失效：序号自增、图片归属 id 作废；有进行中的文本请求时通知后台取消
    function invalidatePending() {
      requestSeq++;
      activeImageRequestId = null;
      activeTextRequestId = null;
      if (status.value === STATUS.LOADING) {
        try {
          chrome.runtime
            .sendMessage({ action: "cancelTranslate" })
            .catch(() => {});
        } catch (_) {
          /* 后台不可用时忽略：结果已在本地失效 */
        }
      }
    }

    // 文本翻译：每次发起自增请求序号，await 之后只有序号仍匹配才写入
    async function handleTranslate() {
      const text = inputText.value;
      const seq = ++requestSeq;
      const requestId = `text-${seq}`;
      beginLoading();
      // beginLoading 会清掉上一次的请求 id，这次的要放在它之后登记
      activeTextRequestId = requestId;
      // 本地检测结果只用于界面标签
      const resolved = resolveSourceLanguage(text, sourceLang.value);
      detectedCode.value =
        sourceLang.value === "auto" && resolved.detected ? resolved.detected : null;

      try {
        const response = await sendMessageWithRetry({
          action: "translate",
          text,
          sourceLang: sourceLang.value,
          targetLang: targetLang.value,
          requestId,
        });
        if (seq !== requestSeq) return;
        if (response?.translatedText) {
          translatedText.value = response.translatedText;
          if (response.detectedLanguage) {
            detectedCode.value = response.detectedLanguage;
          }
          status.value = STATUS.SUCCESS;
          lastFailureKind = "";
        } else {
          failCurrent(response?.error);
          lastFailureKind = "text";
        }
      } catch (err) {
        if (seq !== requestSeq) return;
        console.error("翻译错误:", err);
        failCurrent(err);
        lastFailureKind = "text";
      } finally {
        if (seq === requestSeq) resetProgress();
      }
    }

    // 图片翻译：始终由 B 站提供，与上方引擎无关；分块按 requestId 校验归属
    async function handleImageTranslate() {
      const image = pastedImage.value;
      if (!image) return;
      const seq = ++requestSeq;
      const requestId = ++imageRequestSeq;
      beginLoading();
      activeImageRequestId = requestId;

      try {
        const response = await sendMessageWithRetry({
          action: "translateImage",
          image,
          sourceLang: sourceLang.value,
          targetLang: targetLang.value,
          requestId,
        });
        if (seq !== requestSeq) return;
        if (response?.translatedText) {
          translatedText.value = response.translatedText;
          status.value = STATUS.SUCCESS;
          lastFailureKind = "";
        } else {
          failCurrent(response?.error);
          lastFailureKind = "image";
        }
      } catch (err) {
        if (seq !== requestSeq) return;
        console.error("图片翻译错误:", err);
        failCurrent(err);
        lastFailureKind = "image";
      } finally {
        if (seq === requestSeq) {
          activeImageRequestId = null;
          resetProgress();
        }
      }
    }

    function cancelTranslation() {
      if (status.value !== STATUS.LOADING) return;
      invalidatePending();
      status.value = STATUS.IDLE;
      translatedText.value = "";
      errorMessage.value = "";
      cancelled.value = true;
      resetProgress();
    }

    // 重试：重跑上次失败的那条链路（文本用当前输入框内容，图片用当前图片）
    // 只有存在可重跑的内容时才显示重试：读图或压缩失败且没有文字时无事可做
    function retryAvailable() {
      if (lastFailureKind === "image") return Boolean(pastedImage.value);
      return Boolean(inputText.value.trim());
    }

    function retryTranslation() {
      if (status.value !== STATUS.ERROR) return;
      if (lastFailureKind === "image") {
        if (pastedImage.value) handleImageTranslate();
        return;
      }
      if (inputText.value.trim()) handleTranslate();
    }

    // ─── 图片输入 ────────────────────────────────────────────
    function readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => {
          const error = new Error(translate("popup.imageReadFailed"));
          error.cause = reader.error;
          reject(error);
        };
        reader.readAsDataURL(file);
      });
    }

    function loadImage(dataUrl) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () =>
          reject(new Error(translate("popup.imageReadFailed")));
        img.src = dataUrl;
      });
    }

    // 压缩到最长边 maxEdge 以内；data URL 超过接口上限时先逐级降质量，再逐级缩边长
    async function downscaleImage(dataUrl, maxEdge = 2560) {
      const img = await loadImage(dataUrl);
      const longSide = Math.max(img.width, img.height, 1);
      let edge = maxEdge;
      for (let attempt = 0; edge >= IMAGE_MIN_EDGE; attempt++) {
        const scale = Math.min(1, edge / longSide);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas
          .getContext("2d")
          .drawImage(img, 0, 0, canvas.width, canvas.height);
        const quality =
          IMAGE_QUALITY_STEPS[Math.min(attempt, IMAGE_QUALITY_STEPS.length - 1)];
        const url = canvas.toDataURL("image/jpeg", quality);
        if (url.length <= MAX_IMAGE_URL_LEN) return url;
        if (attempt >= IMAGE_QUALITY_STEPS.length - 1) {
          edge = Math.round(edge * 0.8);
        }
      }
      throw new Error(translate("popup.imageTooLarge"));
    }

    // 读取并压缩图片后发起图片翻译；已输入的原文保留，只是图片模式下不显示
    async function readImageFile(file) {
      if (!file || !file.type.startsWith("image/")) return;
      const pick = ++imagePickSeq;
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const compressed = await downscaleImage(dataUrl);
        if (pick !== imagePickSeq) return;
        pastedImage.value = compressed;
        dragOver.value = false;
        await handleImageTranslate();
      } catch (err) {
        if (pick !== imagePickSeq) return;
        console.error("图片翻译错误:", err);
        failCurrent(err);
        // 记为图片失败：没有图片可重跑时，「重试」不该退回去跑文本翻译
        lastFailureKind = "image";
      }
    }

    function onPaste(event) {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith("image/")) {
          event.preventDefault();
          readImageFile(item.getAsFile());
          return;
        }
      }
    }

    function onDrop(event) {
      dragOver.value = false;
      const file = event.dataTransfer?.files?.[0];
      if (file) readImageFile(file);
    }

    function onFile(event) {
      const file = event.target.files?.[0];
      if (file) readImageFile(file);
      event.target.value = "";
    }

    function clearImage() {
      // 进行中的读图、图片翻译与其分块一并作废；原文重新显示
      imagePickSeq++;
      invalidatePending();
      pastedImage.value = "";
      translatedText.value = "";
      errorMessage.value = "";
      status.value = STATUS.IDLE;
      cancelled.value = false;
    }

    // 自定义防抖函数 (替代 lodash/debounce)
    function createDebounce(func, wait) {
      let timeout;
      return function (...args) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), wait);
      };
    }

    // 自动调整输入框高度
    const autoResize = () => {
      if (!inputTextarea.value) return;

      // 使用requestAnimationFrame确保视觉更新流畅
      requestAnimationFrame(() => {
        // 重置高度以便正确计算
        inputTextarea.value.style.height = "auto";

        // 获取内容高度
        const scrollHeight = inputTextarea.value.scrollHeight;

        // 根据内容设置高度，确保不超过最大高度
        const newHeight = Math.min(scrollHeight + 5, 500);
        inputTextarea.value.style.height = `${newHeight}px`;

        // 如果输入区域调整了高度，同时更新结果区域高度
        if (resultArea.value && newHeight >= 120) {
          resultArea.value.style.minHeight = `${newHeight}px`;
        }
      });
    };

    // 自动调整结果区域高度
    const adjustResultHeight = () => {
      if (!resultArea.value) return;

      // 使用requestAnimationFrame确保视觉更新流畅
      requestAnimationFrame(() => {
        // 重置可能的内联高度样式
        resultArea.value.style.height = "";

        // 获取实际内容高度
        const contentHeight = resultArea.value.scrollHeight;

        // 如果内容高度大于最小高度，设置实际高度
        if (contentHeight > 120) {
          // 设置动画目标高度（最大不超过max-height）
          const targetHeight = Math.min(contentHeight, 500);
          resultArea.value.style.height = `${targetHeight}px`;
        }
      });
    };

    // 输入防抖后翻译；清空输入时让在途请求失效并清掉结果
    const handleInput = createDebounce(async () => {
      if (disposed) return;
      // 确保输入区域高度自适应
      if (debounceResize) {
        debounceResize();
      } else {
        autoResize();
      }

      if (!inputText.value.trim()) {
        invalidatePending();
        translatedText.value = "";
        errorMessage.value = "";
        detectedCode.value = null;
        status.value = STATUS.IDLE;
        cancelled.value = false;
        return;
      }

      await handleTranslate();
    }, 500);

    // 复制译文：成功与否都用顶部 toast 反馈，不再改写结果区
    async function copyTranslation() {
      if (!translatedText.value) return;
      try {
        await navigator.clipboard.writeText(translatedText.value);
        showToast("success", translate("popup.copySuccess"));
      } catch (err) {
        console.error("复制失败:", err);
        showToast("danger", err?.message || translate("popup.copyFailed"));
      }
    }

    function showToast(kind, message) {
      if (toastTimer) clearTimeout(toastTimer);
      toast.value = { kind, message };
      toastTimer = setTimeout(() => {
        toast.value = null;
        toastTimer = null;
      }, TOAST_DURATION_MS);
    }

    // 打开设置页面
    const openSettings = () => {
      chrome.runtime.openOptionsPage();
    };

    // 初始化语言设置
    const initI18nLanguage = async () => {
      try {
        await initLanguage();
        currentLanguage.value = await getCurrentLanguage();
        // 文档语言跟随界面语言；标题是品牌名，不翻译
        document.documentElement.lang = currentLanguage.value === "en" ? "en" : "zh-CN";
        document.title = "GLM Translator";
        // 使用 nextTick 确保在 DOM 更新后触发
        await nextTick();
        forceUpdateKey.value++; // 初始化后触发一次更新，确保使用正确的语言
      } catch (error) {
        console.error("Failed to initialize language:", error);
      }
    };

    // 设置语言监听器；保存解除函数，卸载时移除
    let languageListenerRemover = null;
    const setupI18nLanguageListener = () => {
      languageListenerRemover = setupLanguageListener((newLanguage) => {
        currentLanguage.value = newLanguage;
        document.documentElement.lang = newLanguage === "en" ? "en" : "zh-CN";
        forceUpdateKey.value++; // 增加键值，触发所有使用 translate 的地方重新计算
      });
    };

    // 监听 background 推送的翻译进度与图片分块
    const onProgressMessage = (request) => {
      if (request?.action === "translateProgress") {
        // 进度是 runtime 广播，带上请求 id 过滤：其他页面的翻译不会串进来
        if (status.value !== STATUS.LOADING) return;
        if (
          activeTextRequestId == null ||
          request.requestId !== activeTextRequestId
        ) {
          return;
        }
        progressCurrent.value = Number(request.current) || 0;
        progressTotal.value = Number(request.total) || 0;
        return;
      }
      if (request?.action === "translateImageChunk") {
        // 只接受当前这次图片翻译的分块；被取代或取消后的流式内容全部丢弃
        if (activeImageRequestId == null || request.requestId !== activeImageRequestId) {
          return;
        }
        if (request.text) translatedText.value = request.text;
      }
    };
    const progressListener = onProgressMessage;
    chrome.runtime.onMessage.addListener(progressListener);

    // 组件挂载时加载设置
    onMounted(async () => {
      try {
        // 初始化语言与通用配置
        await initI18nLanguage();
        setupI18nLanguageListener();

        const settings = await chrome.storage.sync.get(["general"]);
        const general = settings.general || {};

        // 优先恢复「最近使用」的语言，没有再回退到默认语言；两者都不改写
        let restoredSource = general.lastSourceLang || general.sourceLang || "auto";
        let restoredTarget = general.lastTargetLang || general.targetLang || "zh";
        if (restoredSource !== "auto" && restoredSource === restoredTarget) {
          restoredTarget = restoredSource === "zh" ? "en" : "zh";
        }
        sourceLang.value = restoredSource;
        targetLang.value = restoredTarget;
        // 让首次赋值触发的 watch 在启用前跑完，避免无谓的写回
        await nextTick();
        langWatchArmed = true;

        // 加载当前翻译引擎
        await loadCurrentEngine();

        // 确保输入框和结果区域高度自适应初始内容
        nextTick(() => {
          // 延迟一点点时间确保DOM完全就绪
          mountTimer = setTimeout(() => {
            mountTimer = null;
            if (inputText.value) {
              autoResize();
            }
            if (translatedText.value) {
              adjustResultHeight();
            }

            // 给输入框添加事件监听，优化交互体验
            if (inputTextarea.value) {
              // 监听resize事件，确保拖动调整大小时实时响应
              resizeObserverRef = new ResizeObserver(() => {
                // 这里不使用防抖，确保实时响应
                if (resultArea.value && inputTextarea.value) {
                  // 保持结果区域与输入区域高度一致
                  const height = inputTextarea.value.offsetHeight;
                  if (height >= 120 && height <= 500) {
                    resultArea.value.style.minHeight = `${height}px`;
                  }
                }
              });

              resizeObserverRef.observe(inputTextarea.value);

              // 其他事件
              inputTextarea.value.addEventListener("focus", autoResize);
              inputTextarea.value.addEventListener("blur", autoResize);
            }
          }, 50);
        });
      } catch (error) {
        console.error("加载设置失败:", error);
      }
    });

    // 组件卸载时清理 ResizeObserver、定时器与消息监听
    onUnmounted(() => {
      disposed = true;
      if (resizeObserverRef) {
        resizeObserverRef.disconnect();
        resizeObserverRef = null;
      }
      if (mountTimer) {
        clearTimeout(mountTimer);
        mountTimer = null;
      }
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      if (progressListener) {
        chrome.runtime.onMessage.removeListener(progressListener);
      }
      if (languageListenerRemover) {
        languageListenerRemover();
        languageListenerRemover = null;
      }
    });

    return {
      sourceLang,
      targetLang,
      inputText,
      translatedText,
      status,
      errorMessage,
      cancelled,
      progressText,
      detectedLabel,
      commonLanguages,
      otherLanguages,
      onSourceLangChange,
      onTargetLangChange,
      switchLanguages,
      handleInput,
      copyTranslation,
      cancelTranslation,
      retryTranslation,
      retryAvailable,
      openSettings,
      inputTextarea,
      resultArea,
      fileInput,
      pastedImage,
      dragOver,
      onPaste,
      onDrop,
      onFile,
      clearImage,
      translate,
      getLanguageDisplayName,
      currentProvider,
      engineOptions,
      engineDisplayName,
      engineHint,
      engineHintKey,
      unconfiguredProvider,
      activeEngineLabel,
      onEngineChange,
      logoUrl,
      bilibiliLogo,
      toast,
    };
  },
};
</script>

<style scoped>
.engine-select {
  /* 尺寸与配色由下面的 .shell .engine-select 决定，这里只留它没覆盖的部分 */
  @apply block shadow-sm;
}

.engine-select:focus-visible {
  outline: 2px solid var(--gt-primary);
  outline-offset: 1px;
}

.loading-state {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--gt-text-muted);
  justify-content: center;
  padding: 20px 0;
}

.loading-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--gt-border);
  border-top: 2px solid var(--gt-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

:global(html),
:global(body) {
  margin: 0;
  background: var(--gt-surface-muted);
}

.shell {
  width: 400px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: var(--gt-text);
}

.topbar,
.langbar,
.panel-label,
.panel-foot {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-right: auto;
}

.brand-logo,
.engine-logo {
  width: 22px;
  height: 22px;
  object-fit: contain;
}

.engine-logo {
  width: 16px;
  height: 16px;
}

.brand-name {
  font-size: 13px;
  font-weight: 650;
  letter-spacing: 0.04em;
}

.shell .engine-select,
.lang {
  height: 30px;
  border: 1px solid var(--gt-border);
  border-radius: var(--gt-radius-sm);
  background: var(--gt-surface);
  color: var(--gt-text);
  font-size: 12px;
  padding: 0 8px;
}

.shell .engine-select {
  width: 148px;
  margin: 0;
}

.shell .engine-select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.lang { flex: 1; min-width: 0; }

.icon-btn,
.swap {
  width: 30px;
  height: 30px;
  border: 1px solid var(--gt-border);
  border-radius: var(--gt-radius-sm);
  background: var(--gt-surface);
  color: var(--gt-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.icon-btn svg,
.swap svg { width: 16px; height: 16px; }

.icon-btn:hover,
.swap:hover { color: var(--gt-text); background: var(--gt-surface-muted); }

.detected,
.hint {
  font-size: 11px;
  color: var(--gt-text-secondary);
  white-space: nowrap;
}

.hint.warn { color: var(--gt-warning); margin: 0; }

/* 引擎行与提示行允许换行：模型名与图片通道说明可能较长 */
.engine-line { margin: -6px 0 -4px; }

.engine-line .hint,
.engine-note { white-space: normal; line-height: 1.4; }

.engine-note .text-btn { margin-left: 6px; }

.panel {
  border: 1px solid var(--gt-border);
  border-radius: var(--gt-radius);
  background: var(--gt-surface);
  padding: 8px 10px 6px;
}

.panel.over { border-color: var(--gt-primary); }

.panel-label,
.panel-foot {
  justify-content: space-between;
  font-size: 11px;
  color: var(--gt-text-muted);
}

.text-btn {
  border: 0;
  background: transparent;
  color: var(--gt-primary);
  font-size: 12px;
  padding: 0;
  cursor: pointer;
}

.file { display: none; }

.source {
  width: 100%;
  min-height: 96px;
  max-height: 180px;
  border: 0;
  resize: none;
  background: transparent;
  color: var(--gt-text);
  font-size: 14px;
  line-height: 1.5;
  padding: 4px 0;
}

/* 键盘聚焦时给出可见焦点环；鼠标点击不显示 */
.source:focus-visible {
  outline: 2px solid var(--gt-primary);
  outline-offset: 2px;
  border-radius: var(--gt-radius-sm);
}

.shot img {
  display: block;
  width: 100%;
  max-height: 160px;
  object-fit: contain;
  border-radius: var(--gt-radius-sm);
  background: var(--gt-surface-muted);
}

.result-body {
  min-height: 88px;
  max-height: 200px;
  overflow: auto;
}

.shell .result-text {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 14px;
  line-height: 1.55;
  color: var(--gt-text);
}

.empty-result {
  color: var(--gt-text-secondary);
  font-style: italic;
  text-align: center;
}

.shell .empty-result {
  color: var(--gt-text-muted);
  font-size: 13px;
  padding: 18px 0;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}
</style>
