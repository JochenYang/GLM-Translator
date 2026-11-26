<template>
  <div class="space-y-5">
    <!-- 已保存配置 -->
    <section v-if="localizedSavedApis.length > 0" class="card-section">
      <h2 class="section-title">{{ t("provider.savedConfigs") }}</h2>
      <ul class="mt-4 space-y-2">
        <li
          v-for="api in localizedSavedApis"
          :key="api.id"
          class="flex items-center gap-2"
        >
          <!-- 选择与删除是两个并列的按钮，不在按钮里再嵌一个交互元素 -->
          <button
            type="button"
            @click="selectSavedApi(api)"
            :class="[
              'flex min-w-0 flex-1 items-center gap-3 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
              isFormTarget(api)
                ? 'border-primary-500 bg-primary-50/60'
                : 'border-slate-200 hover:border-primary-300 hover:bg-slate-50',
            ]"
            :aria-pressed="isFormTarget(api)"
          >
            <img
              v-if="getProviderLogo(api.provider)"
              :src="getProviderLogo(api.provider)"
              alt=""
              aria-hidden="true"
              class="h-6 w-6 shrink-0 object-contain"
            />
            <span
              v-else
              aria-hidden="true"
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-semibold text-slate-500"
            >{{ api.displayName.charAt(0) }}</span>
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium text-slate-800">{{ api.displayName }}</span>
              <span class="block truncate text-sm text-slate-500">{{ api.localizedModelName }}</span>
            </span>
            <span
              v-if="isApiInUse(api)"
              class="badge-primary shrink-0"
            >{{ t("provider.inUse") }}</span>
            <span
              v-else-if="isFormTarget(api)"
              class="badge-neutral shrink-0"
            >{{ t("provider.unsavedHint") }}</span>
          </button>
          <button
            type="button"
            @click="deleteApiConfig(api)"
            :aria-label="t('common.delete')"
            class="shrink-0 rounded p-1.5 text-slate-400 transition-colors hover:bg-danger-50 hover:text-danger-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-400"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </li>
      </ul>
    </section>

    <!-- 引擎选择 -->
    <section class="card-section">
      <div class="flex items-center justify-between gap-3">
        <h2 class="section-title">{{ t("translate.selectProvider") }}</h2>
        <button
          type="button"
          @click="showAllProviders = !showAllProviders"
          :aria-expanded="showAllProviders"
          class="btn-ghost px-2 py-1 text-sm"
        >
          {{ showAllProviders ? t("provider.showRecommended") : t("provider.showAll") }}
          <svg
            :class="['h-4 w-4 transition-transform', showAllProviders ? 'rotate-180' : '']"
            fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <!-- 高亮边框表示表单选中；「使用中」只认已保存的持久化状态 -->
        <button
          v-for="provider in localizedProviders"
          :key="provider.id"
          type="button"
          @click="selectProvider(provider.id)"
          :class="[
            'flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
            selectedProvider === provider.id
              ? 'border-primary-500 bg-primary-50/60 shadow-md'
              : 'border-slate-200 bg-white hover:border-primary-300 hover:shadow-sm',
          ]"
          :aria-pressed="selectedProvider === provider.id"
        >
          <img
            v-if="getProviderLogo(provider.id)"
            :src="getProviderLogo(provider.id)"
            alt=""
            aria-hidden="true"
            class="h-8 w-8 shrink-0 object-contain"
          />
          <!-- 没有 logo 时的占位块：显示厂商名首字母，不用 emoji -->
          <span
            v-else
            aria-hidden="true"
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-500"
          >{{ provider.name.charAt(0) }}</span>
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span class="font-semibold text-slate-800">{{ provider.name }}</span>
              <span v-if="isProviderInUse(provider.id)" class="badge-primary">
                {{ t("provider.inUse") }}
              </span>
              <span
                v-else-if="selectedProvider === provider.id"
                class="badge-neutral"
              >{{ t("provider.unsavedHint") }}</span>
              <span
                v-else-if="configuredProviderIds.has(provider.id)"
                class="badge-neutral"
              >{{ t("provider.configured") }}</span>
            </span>
            <span class="mt-1 block text-sm text-slate-500">{{ provider.description }}</span>
            <span class="mt-2 flex flex-wrap gap-1.5">
              <span class="badge-success">{{ provider.pricing }}</span>
              <span
                v-for="feature in provider.features.slice(0, 2)"
                :key="feature"
                class="badge-primary"
              >{{ feature }}</span>
            </span>
          </span>
        </button>
      </div>

      <!-- 自定义 API 快捷入口 -->
      <div
        v-if="!showAllProviders && !localizedProviders.some((p) => p.id === 'custom')"
        class="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4"
      >
        <div>
          <p class="font-medium text-slate-800">
            {{ t("provider.customApi") }}
            <span v-if="isProviderInUse('custom')" class="badge-primary">
              {{ t("provider.inUse") }}
            </span>
            <span v-else-if="selectedProvider === 'custom'" class="badge-neutral">
              {{ t("provider.unsavedHint") }}
            </span>
          </p>
          <p class="text-sm text-slate-500">{{ t("provider.customApiDesc") }}</p>
        </div>
        <button
          type="button"
          @click="selectProvider('custom')"
          :class="selectedProvider === 'custom' ? 'btn-primary' : 'btn-secondary'"
          class="px-4 py-2"
        >
          {{ selectedProvider === "custom" ? t("provider.selected") : t("provider.config") }}
        </button>
      </div>
    </section>

    <!-- API 配置 -->
    <section v-if="selectedProvider" class="card-section">
      <h2 class="section-title">{{ t("translate.apiConfig") }}</h2>

      <div class="mt-4 space-y-4">
        <!-- 免 Key 引擎提示 -->
        <div v-if="currentProviderConfig?.noApiKeyRequired" class="notice-success flex items-start gap-3">
          <svg class="mt-0.5 h-5 w-5 shrink-0 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p class="font-medium">{{ t("provider.freeEngine") }}</p>
            <p class="mt-1">{{ t("provider.freeEngineDesc") }}</p>
          </div>
        </div>

        <!-- API Key -->
        <div v-if="!currentProviderConfig?.noApiKeyRequired">
          <label class="field-label" for="api-key-input">
            {{ t("translate.apiKey") }} <span class="text-danger-500" aria-hidden="true">*</span>
          </label>
          <div class="relative">
            <input
              id="api-key-input"
              v-model="apiKey"
              :type="showApiKey ? 'text' : 'password'"
              class="input pr-10"
              :placeholder="t('provider.apiKeyPlaceholder')"
              :autocomplete="showApiKey ? 'off' : 'new-password'"
              aria-required="true"
            />
            <button
              type="button"
              @click="showApiKey = !showApiKey"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              :aria-label="showApiKey ? t('common.hide') : t('common.show')"
            >
              <svg v-if="showApiKey" class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <svg v-else class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
              </svg>
            </button>
          </div>
          <p v-if="currentProviderConfig?.apiKeyUrl" class="field-hint">
            <a
              :href="currentProviderConfig?.apiKeyUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-primary-600 hover:underline"
            >{{ t(currentProviderConfig?.apiKeyHelp) }}</a>
          </p>
        </div>

        <!-- 自定义 API 地址 -->
        <div v-if="currentProviderConfig?.isCustom">
          <label class="field-label" for="custom-api-url">
            {{ t("translate.apiUrl") }} <span class="text-danger-500" aria-hidden="true">*</span>
          </label>
          <input
            id="custom-api-url"
            v-model="customUrl"
            type="url"
            class="input"
            placeholder="https://api.example.com/v1/chat/completions"
            @blur="customUrlTouched = true"
          />
          <p class="field-hint">{{ t("provider.apiUrlDesc") }}</p>
          <!-- 常驻的 polite 区域：提示在失焦后才出现，避免逐字输入时反复播报 -->
          <div aria-live="polite">
            <p
              v-if="customUrlTouched && customUrlCheck && !customUrlCheck.ok"
              class="notice-danger mt-2"
            >
              {{ t("provider.urlInvalid") }}
            </p>
            <p
              v-else-if="customUrlTouched && customUrlCheck?.insecure"
              class="notice-danger mt-2"
            >
              {{ t("provider.urlInsecure") }}
            </p>
          </div>
        </div>

        <!-- 模型选择。免 Key 引擎默认隐藏；哔哩哔哩有多个模型，仍要可选。 -->
        <div v-if="showModelField">
          <template v-if="currentProviderConfig?.isCustom">
            <label class="field-label" for="custom-model-input">
              {{ t("translate.modelSelection") }} <span class="text-danger-500" aria-hidden="true">*</span>
            </label>
            <input
              id="custom-model-input"
              v-model="customModel"
              type="text"
              class="input"
              :placeholder="t('provider.modelPlaceholder')"
            />
          </template>
          <template v-else>
            <label class="field-label" for="model-select">
              {{ t("translate.modelSelection") }}
            </label>

            <select id="model-select" v-model="selectedModel" class="select">
              <option
                v-for="model in currentProviderConfig?.models"
                :key="model.id"
                :value="model.id"
              >
                {{ modelLabel(model) }}
              </option>
              <option v-if="!currentProviderConfig?.noApiKeyRequired" value="custom">{{ t("provider.model.custom-model") }}</option>
            </select>

            <div v-if="selectedModel === 'custom'" class="mt-2">
              <label class="sr-only" for="custom-model-name">
                {{ t("provider.customModelNamePlaceholder") }}
              </label>
              <input
                id="custom-model-name"
                v-model="customModelName"
                type="text"
                class="input"
                :placeholder="t('provider.customModelNamePlaceholder')"
                aria-describedby="custom-model-hint"
              />
              <p
                v-if="getModelExample()"
                id="custom-model-hint"
                class="field-hint"
              >{{ t("provider.exampleModel", { examples: getModelExample() }) }}</p>
            </div>
          </template>
        </div>

        <!-- 操作区 -->
        <div class="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            @click="testConnection"
            :disabled="!canTest || testing"
            class="btn-secondary px-4 py-2"
          >
            <svg v-if="testing" class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            {{ testing ? t("provider.testing") : t("provider.testBtn") }}
          </button>

          <button
            type="button"
            @click="saveConfig"
            :disabled="!canSave || saving"
            class="btn-primary px-4 py-2"
          >
            {{ t("provider.saveConfig") }}
          </button>

          <!-- 结果区常驻并 aria-live="polite"：测试结果出现时会被播报 -->
          <div
            class="min-w-0 flex-1 basis-full sm:basis-auto"
            aria-live="polite"
          >
            <p
              v-if="statusMessage"
              :class="statusMessage.success ? 'text-sm text-success-700' : 'text-sm text-danger-600'"
            >
              <span class="inline-flex items-center gap-1">
                <svg v-if="statusMessage.success" class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                <svg v-else class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span class="min-w-0 break-words">{{ statusMessage.message }}</span>
              </span>
            </p>
          </div>
        </div>

        <!-- 当前配置摘要：不展示 Key 的任何片段，只说明是否已设置 -->
        <dl
          v-if="apiKeyValue || customUrlValue"
          class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg bg-slate-50 p-4 text-sm"
        >
          <dt class="text-slate-500">{{ t("provider.provider") }}</dt>
          <dd class="font-medium text-slate-800">{{ currentProviderConfig ? providerDisplayName(currentProviderConfig.id) : "" }}</dd>
          <template v-if="currentProviderConfig?.isCustom">
            <dt class="text-slate-500">{{ t("provider.url") }}</dt>
            <dd class="break-all font-medium text-slate-800">{{ customUrlValue || t("provider.notSet") }}</dd>
          </template>
          <dt class="text-slate-500">{{ t("provider.model") }}</dt>
          <dd class="font-medium text-slate-800">{{ getFinalModelName() || t("provider.notSet") }}</dd>
          <dt class="text-slate-500">{{ t("provider.apiKey") }}</dt>
          <dd class="font-medium text-slate-800">
            {{ apiKeyValue ? t("provider.apiKeySet") : t("provider.notSet") }}
          </dd>
        </dl>
      </div>
    </section>

    <!-- 设置指南 -->
    <section
      v-if="selectedProvider && currentProviderConfig"
      class="rounded-xl border border-primary-100 bg-primary-50/50 p-5"
    >
      <h2 class="section-title text-primary-900">{{ t("provider.setupGuide") }}</h2>
      <ol class="mt-3 list-inside list-decimal space-y-1.5 text-sm text-primary-800">
        <li v-for="(step, index) in getSetupGuideSteps(selectedProvider)" :key="index">
          {{ step }}
        </li>
      </ol>
    </section>

    <!-- 成功提示：顶部居中，文案由触发它的操作决定 -->
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="showSuccess"
        class="fixed left-1/2 top-4 z-50 flex -translate-x-1/2 items-center rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-800 shadow-lg"
        role="status"
      >
        <svg class="mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
        {{ successMessage }}
      </div>
    </transition>
  </div>
</template>

<script>
import {
  getRecommendedProviders,
  getAllProviders,
  getProviderConfig,
  createApiConfig,
} from "../config/providers.js";
import { testProviderConnection } from "../services/translator.js";
import {
  loadApiConfigs,
  saveApiConfigs,
  migrateSecretsFromSync,
} from "../utils/secureStorage.js";
import {
  originPatternFromUrl,
  isKnownProviderUrl,
  classifyCustomUrl,
} from "../utils/providerOrigins.js";
import { t } from "../utils/i18n.js";

// 首次安装时显式写入的默认引擎，与 secureStorage.getSelectedApiConfig 的回退一致
const DEFAULT_PROVIDER_ID = "microsoft";

export default {
  name: "ProviderSetup",
  props: {
    // 界面语言，由设置页传入。文案由 t() 按模块内的语言取，这里只用来在切换语言时让本地化数据重新计算
    language: {
      type: String,
      default: "zh",
    },
  },
  data() {
    return {
      recommendedProviders: getRecommendedProviders(),
      allProviders: getAllProviders(),
      showAllProviders: false,
      // 表单当前选中的引擎，只是未保存的选择；「使用中」以 persistedProvider / persistedApiId 为准
      selectedProvider: null,
      t,
      apiKey: "",
      selectedModel: "",
      customUrl: "",
      customModel: "",
      customModelName: "",
      // 自定义地址的提示在第一次失焦后才显示，避免逐字输入时反复播报
      customUrlTouched: false,
      showApiKey: false,
      testing: false,
      saving: false,
      // 测试连接的结果行：{ success, message }
      statusMessage: null,
      showSuccess: false,
      successMessage: "",
      successTimer: null,
      // 持久化状态（来自 chrome.storage）
      savedApis: [],
      persistedProvider: null,
      persistedApiId: null,
      // 表单版本号：切换引擎时递增，让进行中的回填与连接测试结果作废
      formVersion: 0,
    };
  },
  computed: {
    currentProviderConfig() {
      return this.selectedProvider
        ? getProviderConfig(this.selectedProvider)
        : null;
    },
    showModelField() {
      const cfg = this.currentProviderConfig;
      if (!cfg) return false;
      if (cfg.isCustom) return true;
      if (!cfg.noApiKeyRequired) return true;
      return (cfg.models || []).length > 1;
    },
    displayProviders() {
      return this.showAllProviders
        ? this.allProviders
        : this.recommendedProviders;
    },
    localizedProviders() {
      // 读取 language 建立依赖：界面语言切换后重新取文案
      void this.language;
      return this.displayProviders.map((provider) =>
        this.getLocalizedProvider(provider)
      );
    },
    // 已保存过配置的提供商集合（用于卡片"已配置"标记）。
    // 需要 Key 的引擎只有本机确实存有 Key 才算已配置：账号同步只带来配置元数据。
    configuredProviderIds() {
      return new Set(
        (this.savedApis || [])
          .filter(
            (api) =>
              getProviderConfig(api.provider)?.noApiKeyRequired ||
              Boolean(api.apiKey)
          )
          .map((api) => api.provider)
      );
    },
    localizedSavedApis() {
      // 读取 language 建立依赖：界面语言切换后重新取名称。
      // 只投影渲染需要的字段，不把 Key 带进这个计算属性。
      void this.language;
      return this.savedApis.map((api) => ({
        id: api.id,
        provider: api.provider,
        displayName: this.providerDisplayName(api.provider),
        localizedModelName: this.getLocalizedModelName(api.model),
      }));
    },
    // 当前生效的已保存配置：查找顺序与 secureStorage.getSelectedApiConfig 一致，
    // 先按 selectedApiId 找，找不到再按 selectedProvider 找
    inUseApi() {
      const apis = this.savedApis || [];
      return (
        apis.find((api) => api.id === this.persistedApiId) ||
        apis.find((api) => api.provider === this.persistedProvider) ||
        null
      );
    },
    inUseProviderId() {
      return this.inUseApi?.provider || this.persistedProvider;
    },
    // 表单正在编辑的那条已保存配置（同一引擎最多保存一条）
    selectedApiId() {
      return (
        (this.savedApis || []).find(
          (api) => api.provider === this.selectedProvider
        )?.id || null
      );
    },
    // 去掉首尾空白后的表单值：使用与保存一律以它们为准
    apiKeyValue() {
      return String(this.apiKey || "").trim();
    },
    customUrlValue() {
      return String(this.customUrl || "").trim();
    },
    customModelValue() {
      return String(this.customModel || "").trim();
    },
    customModelNameValue() {
      return String(this.customModelName || "").trim();
    },
    // 自定义地址的安全性分类：非法地址要拦下，非 https 的非本机地址要提示明文传输
    customUrlCheck() {
      if (!this.currentProviderConfig?.isCustom) return null;
      if (!this.customUrlValue) return null;
      return classifyCustomUrl(this.customUrlValue);
    },
    canTest() {
      return !!this.currentProviderConfig?.noApiKeyRequired || !!this.apiKeyValue;
    },
    canSave() {
      if (!this.selectedProvider) return false;
      if (this.currentProviderConfig?.noApiKeyRequired) return true;
      return !!this.apiKeyValue;
    },
  },
  watch: {
    // 用户开始输入 Key 后，「密钥只在原设备」的提示就不再成立
    apiKey() {
      if (this.statusMessage?.kind === "needs-key") this.statusMessage = null;
    },
  },
  async mounted() {
    await this.loadCurrentConfig();
  },
  beforeUnmount() {
    if (this.successTimer) clearTimeout(this.successTimer);
  },
  methods: {
    // 选择已保存的配置：立即把它设为使用中的引擎，并把表单切到该配置
    async selectSavedApi(apiConfig) {
      const formProviderAtStart = this.selectedProvider;
      try {
        const { savedApis } = await loadApiConfigs();
        await saveApiConfigs(savedApis, {
          selectedApiId: apiConfig.id,
          selectedProvider: apiConfig.provider,
        });
      } catch (error) {
        console.error("保存配置失败:", error);
        this.statusMessage = {
          success: false,
          message: this.t("settings.saveFailed"),
        };
        return;
      }
      // await 期间用户已点选别的引擎：不把表单拉回来，只刷新「使用中」
      if (this.selectedProvider === formProviderAtStart) {
        this.selectProvider(apiConfig.provider);
      }
      await this.refreshPersistedState();
    },

    // 删除已保存的配置
    async deleteApiConfig(api) {
      if (!confirm(this.t("provider.deleteConfirm"))) return;

      // 删除使用中的配置后会切到别的引擎，记下来以便明说
      let switchedTo = null;
      try {
        const { savedApis, selectedProvider, selectedApiId } =
          await loadApiConfigs();
        const filteredApis = (savedApis || []).filter(
          (item) => item.id !== api.id
        );

        let selection;
        // 以本次读到的选择为准：设置页打开期间 popup 可能已经切过引擎
        const wasInUse =
          api.id === selectedApiId ||
          (!selectedApiId && api.provider === selectedProvider);
        if (!wasInUse) {
          selection = { selectedApiId };
        } else if (getProviderConfig(api.provider)?.noApiKeyRequired) {
          // 免 Key 引擎删掉配置后仍然可用：保持选中它，不要换到别的引擎
          selection = { selectedApiId: null, selectedProvider: api.provider };
        } else {
          // 删掉的是使用中的配置：改用列表里剩下的第一条，没有则回到默认引擎
          const next = filteredApis[0] || null;
          switchedTo = next;
          selection = {
            selectedApiId: next?.id ?? null,
            selectedProvider: next?.provider ?? DEFAULT_PROVIDER_ID,
          };
        }
        await saveApiConfigs(filteredApis, selection);
      } catch (error) {
        console.error("删除配置失败:", error);
        alert(this.t("provider.deleteFailed"));
        return;
      }

      // 切到了别的引擎时要明说，用户才知道接下来在用哪一个
      if (switchedTo) {
        this.showSuccessMessage(
          this.t("provider.deletedSwitched", {
            name: this.providerDisplayName(switchedTo.provider),
          })
        );
      } else {
        this.showSuccessMessage(this.t("provider.deleted"));
      }
      await this.refreshPersistedState();
      // 表单还停在被删配置的引擎上：清空回填，不留已删除的 Key
      if (this.selectedProvider === api.provider) {
        this.fillFormFromSaved(api.provider, undefined);
      }
    },

    // 顶部居中的成功提示，文案由调用方传入（保存与删除各用各的）
    showSuccessMessage(message) {
      this.successMessage = message;
      this.showSuccess = true;
      if (this.successTimer) clearTimeout(this.successTimer);
      this.successTimer = setTimeout(() => {
        this.showSuccess = false;
      }, 2000);
    },

    // 获取本地化的服务商信息。description / pricing / features 在 providers.js 里都是 i18n 键名
    getLocalizedProvider(provider) {
      return {
        ...provider,
        name: this.providerDisplayName(provider.id),
        description: this.t(provider.description),
        pricing: this.t(provider.pricing),
        features: provider.features.map((feature) => this.t(feature)),
      };
    },

    // 厂商显示名按当前界面语言取；t() 缺键时返回键名本身，此时回退预设里的名称
    providerDisplayName(providerId) {
      const key = `provider.name.${providerId}`;
      const name = this.t(key);
      return name !== key ? name : getProviderConfig(providerId)?.name || providerId;
    },

    // 获取提供商logo
    getProviderLogo(providerId) {
      const logoMap = {
        glm: chrome.runtime.getURL("icons/zhipuAI.png"),
        volcengine: chrome.runtime.getURL("icons/huoshanyinqin.png"),
        siliconflow: chrome.runtime.getURL("icons/siliconflow.png"),
        hunyuan: chrome.runtime.getURL("icons/tengxunhunyuan.png"),
        tongyi: chrome.runtime.getURL("icons/tongyiqianwen.png"),
        deepseek: chrome.runtime.getURL("icons/deepseek.png"),
        youdao: chrome.runtime.getURL("icons/youdao.png"),
        microsoft: chrome.runtime.getURL("icons/microsoft.png"),
        google: chrome.runtime.getURL("icons/google.png"),
        transmart: chrome.runtime.getURL("icons/transmart.png"),
        bilibili: chrome.runtime.getURL("icons/bilibili.svg"),
        custom: chrome.runtime.getURL("icons/custom.png"),
      };
      return logoMap[providerId] || null;
    },

    // 获取设置指南步骤的翻译
    getSetupGuideSteps(providerId) {
      const steps = [];
      for (let i = 1; i <= 4; i++) {
        const stepKey = `provider.setupGuide.${providerId}.step${i}`;
        const stepText = this.t(stepKey);
        if (stepText && stepText !== stepKey) {
          steps.push(stepText);
        }
      }
      return steps;
    },

    isApiInUse(api) {
      return api.id === this.inUseApi?.id;
    },

    isProviderInUse(providerId) {
      return providerId === this.inUseProviderId;
    },

    isFormTarget(api) {
      return api.id === this.selectedApiId;
    },

    // 读取持久化状态：已保存的配置与「使用中」的引擎。只更新与表单无关的状态。
    async refreshPersistedState() {
      try {
        await migrateSecretsFromSync();
        const { savedApis, selectedApiId, selectedProvider } =
          await loadApiConfigs();
        this.savedApis = savedApis || [];
        this.persistedApiId = selectedApiId || null;
        this.persistedProvider = selectedProvider || null;

        if (!this.persistedProvider && !this.inUseApi) {
          // 首次安装或旧数据没有选中任何引擎：显式写入默认引擎，界面标出的「使用中」
          // 才与实际使用的一致。回退顺序沿用 getSelectedApiConfig：已保存的第一条，其次微软。
          const fallback = this.savedApis[0] || null;
          await saveApiConfigs(this.savedApis, {
            selectedApiId: fallback?.id ?? null,
            selectedProvider: fallback?.provider ?? DEFAULT_PROVIDER_ID,
          });
          this.persistedApiId = fallback?.id ?? null;
          this.persistedProvider = fallback?.provider ?? DEFAULT_PROVIDER_ID;
        }
      } catch (error) {
        console.error("加载配置失败:", error);
      }
    },

    // 打开设置页时读取持久化状态，并让表单跟随当前生效的引擎。
    // await 期间用户若已点选别的引擎，只更新「使用中」状态，不覆盖表单。
    async loadCurrentConfig() {
      const formProviderAtStart = this.selectedProvider;
      await this.refreshPersistedState();
      if (this.selectedProvider !== formProviderAtStart) return;
      if (!this.selectedProvider) {
        this.selectedProvider = this.inUseProviderId;
      }
      this.fillFormFromSaved(this.selectedProvider, this.inUseApi);
    },

    // 用一条已保存配置（可为空）回填表单。调用方需保证表单仍选中该引擎。
    fillFormFromSaved(providerId, api) {
      const providerConfig = getProviderConfig(providerId);
      this.apiKey = String(api?.apiKey || "").trim();
      this.customUrl = "";
      this.customModel = "";
      this.customModelName = "";
      this.customUrlTouched = false;

      if (providerId === "custom") {
        this.customUrl = api?.url || "";
        this.customModel = api?.model || "";
        // 已保存的地址直接显示它的安全性提示，不必等用户再点输入框
        this.customUrlTouched = Boolean(this.customUrl);
      } else if (
        api?.model &&
        providerConfig?.models.some((model) => model.id === api.model)
      ) {
        this.selectedModel = api.model;
      } else if (api?.model) {
        // 已保存的模型不在预设清单里（如已下线的旧模型）：按自定义模型名显示
        this.selectedModel = "custom";
        this.customModelName = api.model;
      } else {
        this.selectedModel = providerConfig?.defaultModel || "";
      }
      // 配置元数据随账号同步过来了，但密钥只存在原来的设备上。
      // 首屏与点卡片两条路径都经过这里，提示才不会漏掉首屏。
      if (api && !this.apiKeyValue && !providerConfig?.noApiKeyRequired) {
        this.statusMessage = {
          success: false,
          kind: "needs-key",
          message: this.t("provider.needsKeyAgain"),
        };
      }
    },

    selectProvider(providerId) {
      // 只有在真正切换提供商时才清空表单
      if (this.selectedProvider === providerId) return;
      // 切换引擎：让进行中的回填与连接测试结果作废，并隐藏上一家的 Key
      this.formVersion += 1;
      this.selectedProvider = providerId;
      this.apiKey = "";
      this.customUrl = "";
      this.customUrlTouched = false;
      this.customModel = "";
      this.customModelName = "";
      this.showApiKey = false;
      this.testing = false;
      this.statusMessage = null;
      this.selectedModel = getProviderConfig(providerId)?.defaultModel || "";

      // 回填该引擎已保存的配置（会覆盖默认模型）
      this.loadProviderConfig(providerId);
    },

    // 点选引擎卡片后，从存储回填该引擎已保存的配置
    async loadProviderConfig(providerId) {
      try {
        const { savedApis } = await loadApiConfigs();
        // await 期间用户又切了引擎：丢弃结果，避免把上一家的 Key 填进当前表单
        if (this.selectedProvider !== providerId) return;
        const saved = (savedApis || []).find((api) => api.provider === providerId);
        this.fillFormFromSaved(providerId, saved);
      } catch (error) {
        console.error("加载提供商配置失败:", error);
      }
    },

    /** Request optional host permission for custom API URLs (options page). */
    async ensureCustomHostPermission(url) {
      if (!url || isKnownProviderUrl(url)) return true;
      const pattern = originPatternFromUrl(url);
      // 解析不出地址说明 URL 非法，不能放行，否则会带着 API Key 请求一个坏地址
      if (!pattern) return false;
      // 申请权限的接口不可用时不能放行：没有权限，带着 Key 的请求一定失败
      if (!chrome.permissions?.request) return false;
      try {
        const already = await chrome.permissions.contains({
          origins: [pattern],
        });
        if (already) return true;
        return await chrome.permissions.request({ origins: [pattern] });
      } catch (e) {
        console.warn("permission request failed:", e);
        return false;
      }
    },

    async testConnection() {
      const providerId = this.selectedProvider;
      if (!providerId || this.testing) return;

      // 记录发起时的引擎、模型与 Key：await 期间任何一项变了，结果都不再属于当前表单
      const version = this.formVersion;
      const model = this.getFinalModelName();
      const apiKey = this.apiKeyValue;
      const isCurrent = () =>
        this.formVersion === version &&
        this.selectedProvider === providerId &&
        this.getFinalModelName() === model &&
        this.apiKeyValue === apiKey;
      const report = (result) => {
        if (isCurrent()) this.statusMessage = result;
      };

      this.testing = true;
      this.statusMessage = null;

      try {
        // Memory-only test — never overwrites savedApis
        if (this.currentProviderConfig?.noApiKeyRequired) {
          report(
            await testProviderConnection({
              provider: providerId,
              model,
            })
          );
          return;
        }

        if (!apiKey) {
          report({ success: false, message: this.t("provider.enterApiKey") });
          return;
        }

        let url;
        let finalModel = model;

        if (this.currentProviderConfig?.isCustom) {
          const customUrl = this.customUrlValue;
          if (!customUrl || !finalModel) {
            report({
              success: false,
              message: this.t("provider.enterCustomConfig"),
            });
            return;
          }
          const urlCheck = classifyCustomUrl(customUrl);
          // 非法地址不能带着 API Key 发出去
          if (!urlCheck.ok) {
            report({ success: false, message: this.t("provider.urlInvalid") });
            return;
          }
          const granted = await this.ensureCustomHostPermission(customUrl);
          if (!granted) {
            report({
              success: false,
              message: this.t("provider.permissionDenied"),
            });
            return;
          }
          if (!isCurrent()) return;
          url = customUrl;
        } else {
          if (this.selectedModel === "custom" && !finalModel) {
            report({
              success: false,
              message: this.t("provider.enterCustomModel"),
            });
            return;
          }
          url = this.currentProviderConfig?.url;
        }

        report(
          await testProviderConnection({
            provider: providerId,
            apiKey,
            model: finalModel,
            url,
          })
        );
      } catch (error) {
        report({
          success: false,
          message: this.t("provider.connectionFailed", {
            error: error.message,
          }),
        });
      } finally {
        // 表单已被切换时不动 testing：它现在属于新引擎自己的那次测试
        if (this.formVersion === version) this.testing = false;
      }
    },

    async saveConfig() {
      const providerId = this.selectedProvider;
      if (!providerId || this.saving) return;
      // 与连接测试一致：开始新的保存前清掉上一轮的结果提示
      this.statusMessage = null;
      const providerConfig = this.currentProviderConfig;
      // 发起保存时先取快照：await（权限申请、读写存储）之后表单可能已被切换或修改
      const apiKey = this.apiKeyValue;
      const customUrl = this.customUrlValue;
      const model = this.getFinalModelName();
      const useCustomModel = this.selectedModel === "custom";

      if (providerConfig?.noApiKeyRequired) {
        // 与需要 Key 的分支一样加保存锁，避免连点重复写入
        this.saving = true;
        try {
          const { savedApis } = await loadApiConfigs();
          const list = [...(savedApis || [])];
          let selectedApiId = null;
          const models = providerConfig.models || [];
          if (models.length > 1) {
            const existingIndex = list.findIndex(
              (api) => api.provider === providerId
            );
            const prev = existingIndex !== -1 ? list[existingIndex] : null;
            const config = {
              id: prev?.id || `${providerId}_${Date.now()}`,
              name: "",
              provider: providerId,
              url: providerConfig.url || "",
              model,
              headers: {},
              createdAt: prev?.createdAt || Date.now(),
              lastUsed: null,
            };
            if (existingIndex !== -1) list[existingIndex] = config;
            else list.push(config);
            selectedApiId = config.id;
          }
          await saveApiConfigs(list, {
            selectedProvider: providerId,
            selectedApiId,
          });
        } catch (error) {
          console.error("保存配置失败:", error);
          alert(this.t("settings.saveFailed"));
          return;
        } finally {
          this.saving = false;
        }
        await this.afterSave(providerId);
        this.showSuccessMessage(this.t("provider.saveSuccess"));
        return;
      }

      if (!apiKey) return;

      if (providerConfig?.isCustom) {
        if (!customUrl || !model) {
          alert(this.t("provider.enterCustomConfig"));
          return;
        }
        const urlCheck = classifyCustomUrl(customUrl);
        // 非法地址不能带着 API Key 发出去
        if (!urlCheck.ok) {
          alert(this.t("provider.urlInvalid"));
          return;
        }
      } else if (useCustomModel && !model) {
        alert(this.t("provider.enterCustomModel"));
        return;
      }

      this.saving = true;
      try {
        let config;
        if (providerConfig?.isCustom) {
          const granted = await this.ensureCustomHostPermission(customUrl);
          if (!granted) {
            alert(this.t("provider.permissionDenied"));
            return;
          }
          config = {
            id: `custom_${Date.now()}`,
            name: "",
            provider: "custom",
            url: customUrl,
            apiKey,
            model,
            headers: {},
            createdAt: Date.now(),
            lastUsed: null,
          };
        } else {
          config = createApiConfig(providerId, apiKey, model);
        }

        const { savedApis } = await loadApiConfigs();
        const list = savedApis || [];
        const existingIndex = list.findIndex(
          (api) => api.provider === providerId
        );
        if (existingIndex !== -1) {
          // preserve id so secrets key stays stable when possible
          config.id = list[existingIndex].id || config.id;
          list[existingIndex] = config;
        } else {
          list.push(config);
        }

        await saveApiConfigs(list, {
          selectedProvider: providerId,
          selectedApiId: config.id,
        });
      } catch (error) {
        console.error("保存配置失败:", error);
        alert(this.t("settings.saveFailed"));
        return;
      } finally {
        this.saving = false;
      }

      await this.afterSave(providerId);
      this.showSuccessMessage(this.t("provider.saveSuccess"));
    },

    // 保存完成后刷新「使用中」；表单仍停在该引擎时用落库后的值回填
    async afterSave(providerId) {
      await this.refreshPersistedState();
      if (this.selectedProvider !== providerId) return;
      this.fillFormFromSaved(
        providerId,
        this.inUseApi?.provider === providerId ? this.inUseApi : undefined
      );
    },

    getModelExample() {
      // 各厂商当前的预设默认模型就是唯一推荐，直接作为自定义模型名的示例
      return this.currentProviderConfig?.defaultModel || "";
    },

    getFinalModelName() {
      if (this.currentProviderConfig?.isCustom) {
        return this.customModelValue;
      } else if (this.selectedModel === "custom") {
        return this.customModelNameValue;
      } else {
        return this.selectedModel || this.currentProviderConfig?.defaultModel || "";
      }
    },

    // 模型选项只显示名称。t() 缺键时返回键名本身，比较后才回退 providers.js 的名称
    modelLabel(model) {
      const nameKey = `provider.model.${model.id}`;
      const name = this.t(nameKey);
      return name !== nameKey ? name : model.name;
    },

    // 获取本地化的模型名称
    getLocalizedModelName(modelId) {
      if (!modelId) return "";
      const modelKey = `provider.model.${modelId}`;
      const translated = this.t(modelKey);
      return translated === modelKey ? modelId : translated;
    },
  },
};
</script>
