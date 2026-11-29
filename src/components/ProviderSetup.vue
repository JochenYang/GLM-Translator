<template>
  <div class="provider-layout">
    <!-- 左列：已保存配置 + 按是否需要 Key 分组的引擎列表；listbox 用 roving tabindex -->
    <div
      ref="plist"
      class="plist"
      role="listbox"
      :aria-label="t('translate.selectProvider')"
      @keydown="onListKeydown"
    >
      <template v-if="localizedSavedApis.length > 0">
        <div class="plist-group" role="presentation">
          <span>{{ t("provider.savedConfigs") }}</span>
          <span>{{ localizedSavedApis.length }}</span>
        </div>
        <div v-for="api in localizedSavedApis" :key="api.id" role="presentation">
          <button
            type="button"
            role="option"
            class="prow"
            :aria-selected="isFormTarget(api) ? 'true' : 'false'"
            :tabindex="rowTabindex(`saved:${api.id}`, isFormTarget(api))"
            @click="onSavedRowClick(api)"
          >
            <img
              v-if="getProviderLogo(api.provider)"
              :src="getProviderLogo(api.provider)"
              alt=""
              aria-hidden="true"
            />
            <!-- 没有 logo 时的占位块：显示厂商名首字母 -->
            <span
              v-else
              aria-hidden="true"
              class="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-gt-chip text-xs font-medium text-gt-text-3"
            >{{ api.displayName.charAt(0) }}</span>
            <span class="prow-main">
              <span class="prow-name">{{ api.displayName }}</span>
              <span v-if="api.localizedModelName" class="prow-sub">{{ api.localizedModelName }}</span>
            </span>
            <!-- 「使用中」在左列用实心圆点表示，文字只保留在右侧详情卡的徽章里 -->
            <span
              v-if="isApiInUse(api)"
              class="dot"
              role="img"
              :title="t('provider.inUse')"
              :aria-label="t('provider.inUse')"
            ></span>
            <span v-else class="prow-state">{{ t("provider.savedBadge") }}</span>
            <svg
              v-if="isFormTarget(api)"
              class="menu-check"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </button>
        </div>
      </template>

      <div class="plist-group" role="presentation">
        <span>{{ t("menu.add") }} · <em>{{ t("menu.free") }}</em></span>
      </div>
      <div v-for="provider in freeProviders" :key="provider.id" role="presentation">
        <button
          type="button"
          role="option"
          class="prow"
          :aria-selected="isEngineSelected(provider.id) ? 'true' : 'false'"
          :tabindex="rowTabindex(`engine:${provider.id}`, isEngineSelected(provider.id))"
          @click="onEngineRowClick(provider.id)"
        >
          <img
            v-if="getProviderLogo(provider.id)"
            :src="getProviderLogo(provider.id)"
            alt=""
            aria-hidden="true"
          />
          <span
            v-else
            aria-hidden="true"
            class="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-gt-chip text-xs font-medium text-gt-text-3"
          >{{ provider.name.charAt(0) }}</span>
          <span class="prow-main">
            <span class="prow-name">{{ provider.name }}</span>
          </span>
          <!-- 没有独立配置行（单模型免 Key 引擎）时，「使用中」只能标在引擎行上 -->
          <span
            v-if="showEngineDot(provider.id)"
            class="dot"
            role="img"
            :title="t('provider.inUse')"
            :aria-label="t('provider.inUse')"
          ></span>
          <svg
            v-if="isEngineSelected(provider.id)"
            class="menu-check"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </button>
      </div>

      <div class="plist-group" role="presentation">
        <span>{{ t("menu.key") }}</span>
      </div>
      <div v-for="provider in keyProviders" :key="provider.id" role="presentation">
        <button
          type="button"
          role="option"
          class="prow"
          :aria-selected="isEngineSelected(provider.id) ? 'true' : 'false'"
          :tabindex="rowTabindex(`engine:${provider.id}`, isEngineSelected(provider.id))"
          @click="onEngineRowClick(provider.id)"
        >
          <img
            v-if="getProviderLogo(provider.id)"
            :src="getProviderLogo(provider.id)"
            alt=""
            aria-hidden="true"
          />
          <span
            v-else
            aria-hidden="true"
            class="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-gt-chip text-xs font-medium text-gt-text-3"
          >{{ provider.name.charAt(0) }}</span>
          <span class="prow-main">
            <span class="prow-name">{{ provider.name }}</span>
          </span>
          <span
            v-if="showEngineDot(provider.id)"
            class="dot"
            role="img"
            :title="t('provider.inUse')"
            :aria-label="t('provider.inUse')"
          ></span>
          <span class="prow-state">{{ provider.pricing }}</span>
          <svg
            v-if="isEngineSelected(provider.id)"
            class="menu-check"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </button>
      </div>
    </div>

    <!-- 右列：详情卡。切换引擎时以 key 重建内容，重播进场动效；表单内的状态变化不重播 -->
    <section ref="detailEl" class="pdetail scroll-mt-20">
      <div v-if="currentProviderConfig" :key="selectedProvider" class="anim-in">
        <div class="pdetail-head">
          <img
            v-if="getProviderLogo(selectedProvider)"
            :src="getProviderLogo(selectedProvider)"
            alt=""
            aria-hidden="true"
            class="pdetail-logo"
          />
          <span
            v-else
            aria-hidden="true"
            class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gt-chip text-base font-medium text-gt-text-3"
          >{{ providerDisplayName(selectedProvider).charAt(0) }}</span>
          <div class="min-w-0 flex-1">
            <h2 class="pdetail-title">{{ providerDisplayName(selectedProvider) }}</h2>
            <p class="pdetail-desc">{{ t(currentProviderConfig.description) }}</p>
          </div>
          <div class="pdetail-badges">
            <span
              v-if="selectedSavedApi"
              class="badge"
              :class="isProviderInUse(selectedProvider) ? 'badge-primary' : 'badge-muted'"
            >
              {{ isProviderInUse(selectedProvider) ? t("provider.inUse") : t("provider.savedBadge") }}
            </span>
            <span v-else-if="!currentProviderConfig.noApiKeyRequired" class="badge">
              {{ t("provider.notConfigured") }}
            </span>
          </div>
        </div>

        <!-- 免 Key 引擎 -->
        <div v-if="currentProviderConfig.noApiKeyRequired" class="mt-6 grid gap-5">
          <div class="alert alert-info" role="note">
            <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
            <div class="min-w-0 flex-1">
              <strong class="font-medium text-gt-text">{{ t("provider.freeEngine") }}</strong>
              — {{ t("provider.freeEngineDesc") }}
              <span class="block">{{ t("provider.unofficial") }}</span>
            </div>
          </div>

          <!-- 多模型引擎（哔哩哔哩）可选模型；单模型引擎不需要 -->
          <div v-if="(currentProviderConfig.models || []).length > 1" class="grid gap-1.5">
            <div id="free-model-label" class="field-label">{{ t("translate.modelSelection") }}</div>
            <SelectMenu
              v-model="selectedModel"
              :options="modelOptions"
              :label="t('translate.modelSelection')"
              class="w-full max-w-[320px]"
            />
          </div>

          <details v-if="guideSteps.length > 0" class="guide">
            <summary>
              {{ t("translate.setupGuide") }}
              <svg class="chevron" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <ol>
              <li v-for="(step, index) in guideSteps" :key="index">{{ step }}</li>
            </ol>
          </details>
        </div>

        <!-- 需要 Key 的引擎：连接信息（接口地址、密钥）在前，模型在后，各占整行 -->
        <div v-else class="mt-6 grid gap-5">
          <!-- 自定义 API 的接口地址：和密钥同属连接信息，放在密钥上方；失焦或提交后才显示校验提示，避免逐字输入时反复播报 -->
          <div v-if="currentProviderConfig.isCustom" class="grid gap-1.5">
            <label class="field-label" for="custom-api-url">
              {{ t("translate.apiUrl") }}
              <span class="text-xs font-normal text-gt-text-3">{{ t("translate.apiKeyRequired") }}</span>
            </label>
            <input
              id="custom-api-url"
              v-model="customUrl"
              type="url"
              class="input font-mono"
              spellcheck="false"
              :placeholder="t('provider.apiUrlDesc')"
              :aria-invalid="urlInvalid ? 'true' : 'false'"
              :aria-describedby="urlInvalid ? 'custom-url-error' : undefined"
              @change="customUrlTouched = true"
              @blur="customUrlTouched = true"
            />
            <p v-if="urlInvalid" id="custom-url-error" class="field-error">
              <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
              {{ t("provider.urlInvalid") }}
            </p>
          </div>

          <div class="grid gap-1.5">
            <div class="field-label">
              <label for="api-key-input">{{ t("translate.apiKey") }}</label>
              <span class="text-xs font-normal text-gt-text-3">{{ t("translate.apiKeyRequired") }}</span>
              <span v-if="hasSavedKey" class="badge badge-muted">{{ t("translate.apiKeySet") }}</span>
              <a
                v-if="currentProviderConfig.apiKeyUrl"
                :href="currentProviderConfig.apiKeyUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="field-link"
              >
                {{ t("translate.apiKeyHelp") }}
                <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 3h6v6" />
                  <path d="M10 14 21 3" />
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                </svg>
              </a>
            </div>
            <!-- 已保存的密钥不回显：输入框留空，由上方「已设置」徽章表示本机存有密钥 -->
            <div class="relative">
              <input
                id="api-key-input"
                v-model="apiKey"
                :type="showApiKey ? 'text' : 'password'"
                class="input pl-11 pr-11 font-mono"
                :placeholder="t('provider.apiKeyPlaceholder')"
                :autocomplete="showApiKey ? 'off' : 'new-password'"
                spellcheck="false"
                aria-required="true"
              />
              <svg class="input-icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4" />
                <path d="m21 2-9.6 9.6" />
                <circle cx="7.5" cy="15.5" r="5.5" />
              </svg>
              <button
                type="button"
                class="btn-icon btn-icon-sm absolute right-1 top-1/2 -translate-y-1/2"
                :aria-label="showApiKey ? t('common.hide') : t('common.show')"
                @click="showApiKey = !showApiKey"
              >
                <svg v-if="showApiKey" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-1.444 2.49" />
                  <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                  <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                  <path d="m2 2 20 20" />
                </svg>
                <svg v-else fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
            <p class="field-hint">{{ t("provider.keyStorageHint") }}</p>
          </div>

          <div v-if="currentProviderConfig.isCustom" class="grid gap-1.5">
            <label class="field-label" for="custom-model-input">
              {{ t("translate.modelSelection") }}
              <span class="text-xs font-normal text-gt-text-3">{{ t("translate.apiKeyRequired") }}</span>
            </label>
            <input
              id="custom-model-input"
              v-model="customModel"
              type="text"
              class="input font-mono"
              :placeholder="t('provider.modelPlaceholder')"
              aria-describedby="custom-model-hint"
            />
            <p id="custom-model-hint" class="field-hint">{{ t("provider.modelIdHint") }}</p>
          </div>
          <div v-else class="grid gap-1.5">
            <div id="model-label" class="field-label">{{ t("translate.modelSelection") }}</div>
                <SelectMenu
                  v-model="selectedModel"
                  :options="modelOptions"
                  :label="t('translate.modelSelection')"
                  class="w-full max-w-[320px]"
                />
                <div v-if="selectedModel === 'custom'" class="grid gap-1.5">
                  <label class="sr-only" for="custom-model-name">{{ t("provider.customModelNamePlaceholder") }}</label>
                  <input
                    id="custom-model-name"
                    v-model="customModelName"
                    type="text"
                    class="input font-mono"
                    :placeholder="t('provider.customModelNamePlaceholder')"
                    aria-describedby="custom-model-hint"
                  />
                  <p v-if="getModelExample()" id="custom-model-hint" class="field-hint">
                    {{ t("provider.exampleModel", { examples: getModelExample() }) }}
                  </p>
                  <p v-else id="custom-model-hint" class="field-hint">{{ t("provider.modelIdHint") }}</p>
                </div>
          </div>

          <div v-if="urlInsecure" class="alert alert-warning" role="alert">
            <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
            <div class="min-w-0 flex-1">{{ t("provider.urlInsecure") }}</div>
          </div>

          <details v-if="guideSteps.length > 0" class="guide">
            <summary>
              {{ t("translate.setupGuide") }}
              <svg class="chevron" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <ol>
              <li v-for="(step, index) in guideSteps" :key="index">{{ step }}</li>
            </ol>
          </details>
        </div>

        <div v-if="hasActions" class="form-actions">
          <!-- 删除入口放在详情卡：列表行是单个按钮，不能再嵌套交互元素 -->
          <button
            v-if="selectedSavedApi"
            type="button"
            class="btn btn-sm btn-danger-outline"
            @click="deleteApiConfig(selectedSavedApi)"
          >
            <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
            {{ t("common.delete") }}
          </button>

          <!-- 结果区常驻，role="status" 自带 polite 播报：测试结果出现时会被读出 -->
          <div
            class="form-status"
            :class="statusClass"
            role="status"
          >
            <template v-if="testing">
              <span class="spinner" aria-hidden="true"></span>
              {{ t("translate.testing") }}
            </template>
            <template v-else-if="statusMessage">
              <svg
                v-if="statusMessage.success"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <svg
                v-else
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="m15 9-6 6" />
                <path d="m9 9 6 6" />
              </svg>
              <span class="min-w-0 break-words">{{ statusMessage.message }}</span>
            </template>
          </div>

          <div class="actions-end">
            <button
              v-if="showUseNow"
              type="button"
              class="btn btn-primary"
              :disabled="saving"
              :aria-busy="saving ? 'true' : 'false'"
              @click="onUseNow"
            >
              <span v-if="saving" class="btn-spinner" aria-hidden="true"></span>
              {{ useNowLabel }}
            </button>
            <template v-if="!currentProviderConfig.noApiKeyRequired">
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="!canTest || testing"
                :aria-busy="testing ? 'true' : 'false'"
                @click="testConnection"
              >
                <span v-if="testing" class="btn-spinner" aria-hidden="true"></span>
                {{ testing ? t("translate.testing") : t("translate.testConnection") }}
              </button>
              <button
                type="button"
                class="btn btn-primary"
                :disabled="!canSave || saving"
                :aria-busy="saving ? 'true' : 'false'"
                @click="saveConfig"
              >
                {{ t("translate.saveConfig") }}
              </button>
            </template>
          </div>
        </div>
      </div>
    </section>

    <!-- 成功提示：顶部居中，文案由触发它的操作决定 -->
    <div class="toast-region">
      <transition leave-active-class="toast-closing">
        <div v-if="showSuccess" class="toast" role="status">
          <span class="toast-icon">
            <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <div class="min-w-0 flex-1">
            <div class="toast-title">{{ successMessage }}</div>
          </div>
          <button
            type="button"
            class="btn-icon btn-icon-sm"
            :aria-label="t('common.close')"
            @click="dismissSuccess"
          >
            <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      </transition>
    </div>
  </div>
</template>

<script>
import {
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
import SelectMenu from "./SelectMenu.vue";

// 首次安装时显式写入的默认引擎，与 secureStorage.getSelectedApiConfig 的回退一致
const DEFAULT_PROVIDER_ID = "microsoft";

// 取地址的 origin（scheme + 主机 + 端口）；非法地址返回空串
const urlOrigin = (value) => {
  try {
    return new URL(String(value || "").trim()).origin;
  } catch (error) {
    return "";
  }
};

export default {
  name: "ProviderSetup",
  components: {
    SelectMenu,
  },
  props: {
    // 界面语言，由设置页传入。文案由 t() 按模块内的语言取，这里只用来在切换语言时让本地化数据重新计算
    language: {
      type: String,
      default: "zh",
    },
  },
  data() {
    return {
      allProviders: getAllProviders(),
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
    // 免 Key 引擎与需要 Key 的引擎各成一组，顺序沿用 providers.js 的声明顺序
    freeProviders() {
      void this.language;
      return this.allProviders
        .filter((provider) => provider.noApiKeyRequired)
        .map((provider) => this.getLocalizedProvider(provider));
    },
    keyProviders() {
      void this.language;
      return this.allProviders
        .filter((provider) => !provider.noApiKeyRequired)
        .map((provider) => this.getLocalizedProvider(provider));
    },
    // 已保存过配置的引擎集合：这些引擎的「使用中」标在配置行上，引擎行不再重复标
    savedProviderIds() {
      return new Set((this.savedApis || []).map((api) => api.provider));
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
      return this.selectedSavedApi?.id || null;
    },
    selectedSavedApi() {
      return (
        (this.savedApis || []).find(
          (api) => api.provider === this.selectedProvider
        ) || null
      );
    },
    // 本机已存的密钥能否沿用到当前表单：自定义接口改了地址（origin 变了）就不沿用，
    // 否则旧密钥会被静默发往新地址；用户需要为新地址重新输入
    storedKeyApplies() {
      const saved = this.selectedSavedApi;
      if (!saved?.apiKey) return false;
      if (!this.currentProviderConfig?.isCustom) return true;
      const current = urlOrigin(this.customUrlValue);
      return Boolean(current) && current === urlOrigin(saved.url);
    },
    // 本机是否存有可用于当前表单的密钥。只返回布尔值，密钥本身不进模板
    hasSavedKey() {
      return this.storedKeyApplies;
    },
    // 去掉首尾空白后的表单值：使用与保存一律以它们为准。
    // 密钥不回显到输入框，所以输入为空时沿用本机已存的那条，测试连接与保存才对已保存的引擎可用；
    // 这个值只在方法里取用，不进模板。
    apiKeyValue() {
      return (
        String(this.apiKey || "").trim() ||
        (this.storedKeyApplies
          ? String(this.selectedSavedApi.apiKey || "").trim()
          : "")
      );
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
    urlInvalid() {
      return Boolean(
        this.customUrlTouched && this.customUrlCheck && !this.customUrlCheck.ok
      );
    },
    urlInsecure() {
      return Boolean(this.customUrlTouched && this.customUrlCheck?.insecure);
    },
    // 模型下拉：预设清单 + 「使用自定义模型」（免 Key 引擎不给自定义项）
    modelOptions() {
      void this.language;
      const cfg = this.currentProviderConfig;
      if (!cfg || cfg.isCustom) return [];
      const options = (cfg.models || []).map((model) => ({
        value: model.id,
        label: this.modelLabel(model),
      }));
      if (!cfg.noApiKeyRequired) {
        options.push({ value: "custom", label: this.t("translate.customModel") });
      }
      return options;
    },
    guideSteps() {
      if (!this.selectedProvider) return [];
      return this.getSetupGuideSteps(this.selectedProvider);
    },
    // 列表里第一个可聚焦的行：没有选中项时由它承担 Tab 入口
    firstRowKey() {
      if (this.localizedSavedApis.length > 0) {
        return `saved:${this.localizedSavedApis[0].id}`;
      }
      const first = this.freeProviders[0] || this.keyProviders[0];
      return first ? `engine:${first.id}` : "";
    },
    // 只有免 Key 引擎需要「设为使用中」：需要 Key 的引擎保存配置即可切换，密钥为空时会沿用本机已存的那条
    showUseNow() {
      const cfg = this.currentProviderConfig;
      if (!cfg?.noApiKeyRequired) return false;
      const inUse = this.isProviderInUse(this.selectedProvider);
      // 使用中的多模型引擎仍需要一个保存入口，否则模型切换无法落库
      return !inUse || (cfg.models || []).length > 1;
    },
    useNowLabel() {
      void this.language;
      if (
        this.currentProviderConfig?.noApiKeyRequired &&
        this.isProviderInUse(this.selectedProvider)
      ) {
        return this.t("translate.saveConfig");
      }
      return this.t("provider.useNow");
    },
    statusClass() {
      if (!this.statusMessage) return "";
      return this.statusMessage.success ? "is-success" : "is-danger";
    },
    canTest() {
      return !!this.currentProviderConfig?.noApiKeyRequired || !!this.apiKeyValue;
    },
    canSave() {
      if (!this.selectedProvider) return false;
      if (this.currentProviderConfig?.noApiKeyRequired) return true;
      return !!this.apiKeyValue;
    },
    // 免 Key 且正在使用、又没有状态可报的引擎，操作行里什么都没有，不渲染以免只剩一条横线
    hasActions() {
      return (
        Boolean(this.selectedSavedApi) ||
        Boolean(this.statusMessage) ||
        this.showUseNow ||
        !this.currentProviderConfig?.noApiKeyRequired
      );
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

    dismissSuccess() {
      if (this.successTimer) clearTimeout(this.successTimer);
      this.showSuccess = false;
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
        "hunyuan-free": chrome.runtime.getURL("icons/tengxunhunyuan.png"),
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

    // 同一引擎只高亮一行：有已保存配置时选中配置行，否则选中引擎行
    isEngineSelected(providerId) {
      return this.selectedProvider === providerId && !this.selectedApiId;
    },

    showEngineDot(providerId) {
      return (
        this.isProviderInUse(providerId) && !this.savedProviderIds.has(providerId)
      );
    },

    // listbox 的 roving tabindex：选中项可 Tab 进入；没有选中项时由首行承担
    rowTabindex(rowKey, selected) {
      return selected || (!this.selectedProvider && rowKey === this.firstRowKey)
        ? 0
        : -1;
    },

    onListKeydown(event) {
      const rows = Array.from(this.$refs.plist?.querySelectorAll(".prow") || []);
      if (rows.length === 0) return;
      const current = Math.max(0, rows.indexOf(document.activeElement));
      let next = -1;
      switch (event.key) {
        case "ArrowDown":
          next = (current + 1) % rows.length;
          break;
        case "ArrowUp":
          next = (current - 1 + rows.length) % rows.length;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = rows.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      rows[next]?.focus();
    },

    onSavedRowClick(api) {
      this.revealDetail();
      this.selectSavedApi(api);
    },

    onEngineRowClick(providerId) {
      this.selectProvider(providerId);
      this.revealDetail();
    },

    // 窄屏（≤860px）下详情卡在列表下方：点选后滚到详情卡，尊重「减少动效」
    revealDetail() {
      if (typeof window === "undefined" || window.innerWidth > 860) return;
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      this.$nextTick(() => {
        this.$refs.detailEl?.scrollIntoView({
          behavior: reduce ? "auto" : "smooth",
          block: "start",
        });
      });
    },

    // 「设为使用中」：免 Key 引擎走保存（多模型引擎顺带落库模型），已保存的 Key 引擎直接切换
    onUseNow() {
      return this.saveConfig();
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
      // 密钥不回显：已保存的 Key 不填进输入框，只由「已设置」徽章表示本机存有密钥
      this.apiKey = "";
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
      // 首屏与点列表行两条路径都经过这里，提示才不会漏掉首屏。
      if (api && !api.apiKey && !providerConfig?.noApiKeyRequired) {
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

    // 点选引擎行后，从存储回填该引擎已保存的配置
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
