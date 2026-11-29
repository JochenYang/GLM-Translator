<template>
  <main
    ref="popupRootEl"
    class="popup-root"
    aria-label="GLM Translator"
    @paste="onPaste"
    @dragover.prevent
    @drop.prevent="onDrop"
  >
    <div class="toast-region toast-region--bottom" role="status">
      <div v-if="toast" class="toast" :class="{ 'toast-danger': toast.kind === 'danger' }">
        <span class="toast-icon">
          <svg v-if="toast.kind === 'danger'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="m15 9-6 6"></path>
            <path d="m9 9 6 6"></path>
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="m9 12 2 2 4-4"></path>
          </svg>
        </span>
        <span class="toast-title">{{ toast.message }}</span>
      </div>
    </div>

    <header class="flex h-8 items-center gap-1.5">
      <div class="flex shrink-0 items-center gap-2 text-gt-text">
        <img class="h-5 w-5 rounded-[5px]" :src="logoUrl" alt="" />
        <span class="whitespace-nowrap text-sm font-medium">GLM <span class="font-normal text-gt-text-3">Translator</span></span>
      </div>
      <span class="min-w-0 flex-1"></span>
      <div ref="engineWrap" class="relative min-w-0">
        <button
          ref="engineTrigger"
          type="button"
          class="engine-trigger"
          :disabled="!!pastedImage"
          :title="engineTitle"
          aria-haspopup="listbox"
          :aria-expanded="engineMenuOpen && !engineMenuClosing ? 'true' : 'false'"
          :aria-controls="engineMenuOpen ? 'engine-menu' : undefined"
          @click="engineMenuOpen ? closeEngineMenu() : openEngineMenu()"
          @keydown="onEngineTriggerKeydown"
        >
          <img v-if="engineLogo" :src="engineLogo" alt="" />
          <span class="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
            <span class="trigger-name">{{ engineName }}</span>
            <span v-if="engineModelText" class="trigger-model" :class="{ 'is-state': !engineConfigured }">{{ engineModelText }}</span>
          </span>
          <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6"></path>
          </svg>
        </button>

        <ul
          v-if="engineMenuOpen"
          id="engine-menu"
          ref="engineMenuEl"
          class="menu right-0 top-full mt-2 min-w-[248px] max-h-[304px]"
          :class="{ 'menu-closing': engineMenuClosing }"
          role="listbox"
          :aria-label="translate('popup.engineLabel')"
          @animationend="finishEngineMenuClose"
          @keydown="onEngineMenuKeydown"
        >
          <template v-for="entry in engineMenuEntries" :key="entry.key">
            <li v-if="entry.group" class="menu-group" role="presentation">{{ entry.group }}</li>
            <li v-else role="presentation">
              <button
                type="button"
                role="option"
                class="menu-item"
                :aria-selected="entry.row.selected ? 'true' : 'false'"
                :tabindex="entry.row.id === engineActiveId ? 0 : -1"
                :data-engine="entry.row.id"
                @click="chooseEngineRow(entry.row)"
              >
                <img v-if="entry.row.logo" class="h-[18px] w-[18px] shrink-0 rounded" :src="entry.row.logo" alt="" />
                <span class="flex min-w-0 flex-1 items-baseline gap-1.5 overflow-hidden whitespace-nowrap">
                  <span class="min-w-0 truncate font-medium">{{ entry.row.name }}</span>
                  <span v-if="entry.row.meta" class="min-w-0 truncate text-xs font-normal text-gt-text-3">{{ entry.row.meta }}</span>
                </span>
                <span v-if="entry.row.badge" class="badge">{{ entry.row.badge }}</span>
                <span
                  v-if="entry.row.hasModels"
                  class="-ml-1 -mr-2 inline-grid w-7 self-stretch place-items-center rounded-md text-gt-text-3 transition-colors duration-100 hover:bg-gt-chip"
                  :title="translate('menu.models')"
                  :data-more="entry.row.id"
                  @click.stop="openModelMenu(entry.row.id)"
                >
                  <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m9 18 6-6-6-6"></path>
                  </svg>
                </span>
                <svg v-if="entry.row.selected" class="menu-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5"></path>
                </svg>
              </button>
            </li>
          </template>
        </ul>

        <ul
          v-if="modelMenuOpen"
          id="model-menu"
          ref="modelMenuEl"
          class="menu z-50 max-h-[304px]"
          :class="{ 'menu-closing': modelMenuClosing }"
          :style="modelMenuStyle"
          role="listbox"
          :aria-label="translate('menu.models')"
          @animationend="finishModelMenuClose"
          @keydown="onModelMenuKeydown"
        >
          <li role="presentation">
            <button type="button" class="menu-item text-gt-text-2" tabindex="-1" @click="closeModelMenu()">
              <svg class="-ml-1 h-4 w-4 rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6"></path>
              </svg>
              <span class="truncate font-medium">{{ modelMenuTitle }}</span>
            </button>
          </li>
          <li class="menu-group" role="presentation">{{ translate("menu.models") }}</li>
          <li v-for="item in modelMenuItems" :key="item.key" role="presentation">
            <button
              type="button"
              role="option"
              class="menu-item"
              :aria-selected="item.selected ? 'true' : 'false'"
              :tabindex="item.key === modelActiveKey ? 0 : -1"
              :data-model="item.key"
              @click="chooseModel(item)"
            >
              <span class="min-w-0 flex-1 truncate font-medium">{{ item.label }}</span>
              <svg v-if="item.selected" class="menu-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5"></path>
              </svg>
            </button>
          </li>
        </ul>
      </div>

      <button
        type="button"
        class="btn-icon"
        @click="openSettings"
        :title="translate('popup.settings')"
        :aria-label="translate('popup.settings')"
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
      </button>
    </header>

    <div v-if="pastedImage" class="alert alert-info mt-2 items-center" role="status">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10"></circle>
        <path d="M12 16v-4"></path>
        <path d="M12 8h.01"></path>
      </svg>
      <span class="min-w-0 flex-1">{{ translate("popup.imageEngineFixed") }}</span>
    </div>
    <div v-else-if="engineHint" class="alert alert-warning mt-2 items-center" role="alert">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path>
        <path d="M12 9v4"></path>
        <path d="M12 17h.01"></path>
      </svg>
      <span class="min-w-0 flex-1">{{ engineHint }}</span>
      <button
        v-if="engineHintKey === 'popup.engineNeedsConfig'"
        type="button"
        class="btn btn-secondary btn-xs shrink-0"
        @click="openSettings"
      >
        {{ translate("popup.goToSettings") }}
      </button>
    </div>

    <div class="direction">
      <div class="min-w-0">
        <SelectMenu
          v-model="sourceLang"
          :options="sourceLangOptions"
          :label="translate('popup.sourceLanguage')"
          size="sm"
          trigger-class="lang-trigger"
          hide-chevron
          @change="onSourceLangChange"
        >
          <template #value>
            <span
              class="lang-inline"
              :title="detectedLabel && !pastedImage ? detectedLabel : undefined"
            >
              <span class="lang-role">{{ translate("popup.sourceLanguageInline") }}</span>
              <span class="lang-value">
                <span class="min-w-0 truncate">
                  {{ sourceLangName }}<span v-if="detectedLangName && !pastedImage" class="font-normal text-gt-text-2"> · {{ detectedLangName }}</span>
                </span>
                <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6"></path>
                </svg>
              </span>
            </span>
          </template>
        </SelectMenu>
      </div>
      <button
        type="button"
        class="swap-btn"
        @click="onSwapClick"
        :title="translate('popup.switchLanguages')"
        :aria-label="translate('popup.switchLanguages')"
      >
        <svg :class="{ flipped: swapFlipped }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m16 3 4 4-4 4"></path>
          <path d="M20 7H4"></path>
          <path d="m8 21-4-4 4-4"></path>
          <path d="M4 17h16"></path>
        </svg>
      </button>
      <div class="lang-target min-w-0">
        <SelectMenu
          v-model="targetLang"
          :options="targetLangOptions"
          :label="translate('popup.targetLanguage')"
          size="sm"
          trigger-class="lang-trigger"
          hide-chevron
          @change="onTargetLangChange"
        >
          <template #value>
            <span class="lang-inline">
              <span class="lang-role">{{ translate("popup.targetLanguageInline") }}</span>
              <span class="lang-value">
                <span class="min-w-0 truncate">{{ targetLangName }}</span>
                <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6"></path>
                </svg>
              </span>
            </span>
          </template>
        </SelectMenu>
      </div>
    </div>

    <section
      class="panel panel-input"
      :class="{ 'is-dragover': dragOver }"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
    >
      <header class="panel-head">
        <span class="eyebrow">{{ translate("popup.sourceLabel") }}</span>
        <div class="panel-head-actions">
          <button
            v-if="!pastedImage && inputText.trim()"
            type="button"
            class="btn-icon btn-icon-sm"
            @click="copySource"
            :title="translate('popup.copySource')"
            :aria-label="translate('popup.copySource')"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
            </svg>
          </button>
          <button type="button" class="btn btn-ghost btn-xs" @click="fileInput?.click()">
            <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2"></rect>
              <circle cx="9" cy="9" r="2"></circle>
              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>
            </svg>
            <span>{{ translate("popup.pickImage") }}</span>
          </button>
          <input ref="fileInput" class="hidden" type="file" accept="image/*" tabindex="-1" aria-hidden="true" @change="onFile" />
        </div>
      </header>
      <div v-if="pastedImage" class="shot">
        <img :src="pastedImage" alt="" />
        <button type="button" class="shot-clear" @click="clearImage">
          <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 6 6 18"></path>
            <path d="m6 6 12 12"></path>
          </svg>
          <span>{{ translate("popup.clearImage") }}</span>
        </button>
      </div>
      <textarea
        v-else
        ref="inputTextarea"
        v-model="inputText"
        class="source"
        rows="2"
        spellcheck="false"
        :placeholder="translate('popup.inputPlaceholder')"
        @input="handleInput"
        @keydown.enter.exact.prevent="onEnterKey"
      ></textarea>
      <!-- 文本模式下页脚叠在输入框底部的留白上：拖拽把手落在面板最角落，字数与提示同行、在把手上方 -->
      <footer class="panel-foot" :class="{ 'panel-foot--float': !pastedImage }">
        <span>{{ pastedImage ? translate("popup.imageNote") : translate("popup.pasteHint") }}</span>
        <span v-if="!pastedImage" class="tabular-nums" :aria-label="translate('popup.charCount')">{{ inputText.length }}</span>
      </footer>
    </section>

    <section class="panel">
      <header class="panel-head">
        <span class="eyebrow">
          <span>{{ translate("popup.resultFor") }}</span>
          <b class="text-sm font-medium text-gt-text">{{ targetLangName }}</b>
        </span>
        <div class="panel-head-actions">
          <button
            v-if="translatedText"
            type="button"
            class="btn-icon btn-icon-sm"
            @click="copyTranslation"
            :title="translate('popup.copyTranslation')"
            :aria-label="translate('popup.copyTranslation')"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
            </svg>
          </button>
        </div>
      </header>

      <template v-if="status === 'loading'">
        <div class="progress">
          <span class="spinner" aria-hidden="true"></span>
          <span>{{ progressText }}</span>
        </div>
        <div
          v-if="progressTotal > 1"
          class="progress-bar"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="progressPercent"
          :aria-label="translate('popup.translating')"
        >
          <i :style="{ width: `${progressPercent}%` }"></i>
        </div>
      </template>

      <!-- 两块面板高度各自独立；内容超出弹窗上限时由根容器整体滚动（见 .popup-root） -->
      <div class="result" aria-live="polite">
        <div
          v-if="status === 'loading' && !translatedText && progressTotal > 1"
          class="skeleton"
          aria-hidden="true"
        >
          <span></span>
          <span></span>
          <span></span>
        </div>
        <template v-else-if="status === 'loading'">
          <span>{{ translatedText }}</span>
          <span class="caret" aria-hidden="true"></span>
        </template>
        <div v-else-if="status === 'error'" class="alert alert-danger" role="alert">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="m15 9-6 6"></path>
            <path d="m9 9 6 6"></path>
          </svg>
          <span class="min-w-0 flex-1">
            <span class="block font-medium">{{ translate("popup.translationFailed") }}</span>
            <span v-if="errorDetail" class="mt-0.5 block text-gt-text-2 [overflow-wrap:anywhere]">{{ errorDetail }}</span>
          </span>
          <button
            v-if="reloadExtensionAvailable"
            type="button"
            class="btn btn-secondary btn-xs shrink-0"
            @click="reloadExtension"
          >
            {{ translate("popup.reloadExtension") }}
          </button>
          <button
            v-else-if="retryAvailable()"
            type="button"
            class="btn btn-secondary btn-xs shrink-0"
            @click="retryTranslation"
          >
            {{ translate("popup.retry") }}
          </button>
        </div>
        <template v-else-if="translatedText">{{ translatedText }}</template>
        <div v-else class="result-empty">
          <svg v-if="cancelled" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 16v-4"></path>
            <path d="M12 8h.01"></path>
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m5 8 6 6"></path>
            <path d="m4 14 6-6 2-3"></path>
            <path d="M2 5h12"></path>
            <path d="M7 2h1"></path>
            <path d="m22 22-5-10-5 10"></path>
            <path d="M14 18h6"></path>
          </svg>
          <span>{{ translate(cancelled ? "popup.status.cancelled" : "popup.emptyResult") }}</span>
        </div>
      </div>

      <footer v-if="status === 'loading'" class="panel-foot">
        <span></span>
        <button type="button" class="btn btn-ghost btn-xs" @click="cancelTranslation">{{ translate("popup.cancel") }}</button>
      </footer>
    </section>
  </main>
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
import { getAllProviders, getProviderConfig, getRecommendedProviders } from "../config/providers.js";
import SelectMenu from "../components/SelectMenu.vue";
import {
  classifyMessagingError,
  MESSAGING_ERROR_KIND,
} from "../utils/messagingErrors.js";
import { pickActiveConfigId } from "../utils/providerConfigs.js";

// 翻译状态机：加载、成功、错误分开展示，不再往译文里写占位文案或靠字符串前缀判断
const STATUS = { IDLE: "idle", LOADING: "loading", SUCCESS: "success", ERROR: "error" };
// 免 Key 引擎固定出现在下拉里：与设置页的推荐列表同源，顺序一致；
// 新增免 Key 引擎只需在 providers.js 登记，不必在这里再补一份
const KEYLESS_PROVIDER_IDS = getRecommendedProviders()
  .filter((provider) => provider.noApiKeyRequired)
  .map((provider) => provider.id);
// 需要 Key 的引擎也全部出现在下拉里（按 providers.js 的登记顺序）：未配置的带徽章，
// 点了只进入「需要先配置」提示，不切换
const KEYED_PROVIDER_IDS = getAllProviders()
  .filter((provider) => !provider.noApiKeyRequired)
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
  // 普通 <script> 的 setup() 返回值不会被当作组件解析，SelectMenu 必须在这里注册
  components: { SelectMenu },
  setup() {
    const sourceLang = ref("auto");
    const targetLang = ref("zh");
    const inputText = ref("");
    const translatedText = ref("");
    const status = ref(STATUS.IDLE);
    const errorMessage = ref("");
    // 消息通道失败的类别（MESSAGING_ERROR_KIND）：后台没起来时给出「重新加载扩展」而不是重试
    const errorKind = ref(null);
    const cancelled = ref(false);
    const progressCurrent = ref(0);
    const progressTotal = ref(0);
    const inputTextarea = ref(null);
    const resultArea = ref(null);
    // 弹窗整体是滚动容器：译文增长时滚到最新一行，用户已经上滚查看时不抢
    const popupRootEl = ref(null);
    watch(translatedText, async () => {
      const el = popupRootEl.value;
      const nearBottom = el
        ? el.scrollHeight - el.scrollTop - el.clientHeight < 80
        : true;
      await nextTick();
      if (el && nearBottom && el.scrollHeight > el.clientHeight) {
        el.scrollTop = el.scrollHeight;
      }
    });
    const fileInput = ref(null);
    const pastedImage = ref("");
    const dragOver = ref(false);
    // 菜单里的单停靠点：只有活动项 tabindex=0、其余 -1，Tab 才能直接离开菜单
    const engineActiveId = ref("");
    const modelActiveKey = ref("");
    const currentLanguage = ref("zh");
    const forceUpdateKey = ref(0); // 语言变化时自增，让依赖 t() 的计算属性重新求值
    const detectedCode = ref(null);
    const currentProvider = ref("microsoft");
    const savedApisForEngines = ref([]);
    const selectedApiId = ref(null);
    const engineHintKey = ref("");
    const toast = ref(null);
    // 引擎下拉与模型二级菜单的纯界面状态；选中引擎仍只走 currentProvider + onEngineChange
    const engineMenuOpen = ref(false);
    const engineMenuClosing = ref(false);
    const modelMenuOpen = ref(false);
    const modelMenuClosing = ref(false);
    const modelMenuProvider = ref("");
    const modelMenuStyle = ref({});
    const engineWrap = ref(null);
    const engineTrigger = ref(null);
    const engineMenuEl = ref(null);
    const modelMenuEl = ref(null);
    const swapFlipped = ref(false);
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
    // 引擎图标：与设置页 ProviderSetup.getProviderLogo 的映射保持一致
    const PROVIDER_LOGOS = {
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
      bilibili: bilibiliLogo,
      custom: chrome.runtime.getURL("icons/custom.png"),
    };
    const providerLogo = (providerId) => PROVIDER_LOGOS[providerId] || "";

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

    const detectedLangName = computed(() => {
      forceUpdateKey.value;
      return detectedCode.value ? getLanguageDisplayName(detectedCode.value) : "";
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

    // ─── 仅用于展示的计算属性 ─────────────────────────────────
    // 分段进度：后台在第 n/total 段开始前广播 n，进度条按 n/total 显示（与设计稿一致）
    const progressPercent = computed(() => {
      if (progressTotal.value <= 0) return 0;
      return Math.min(100, Math.round((progressCurrent.value / progressTotal.value) * 100));
    });

    // errorMessage 自带「翻译失败:」前缀（见 describeTranslationError）；拆出原始信息放到错误标题下方
    const errorDetail = computed(() => {
      forceUpdateKey.value;
      const message = errorMessage.value;
      const prefix = `${translate("popup.translationFailed")}:`;
      if (message.startsWith(prefix)) return message.slice(prefix.length).trim();
      if (message === translate("popup.translationFailedUnknown")) {
        return translate("error.unknown");
      }
      return message;
    });

    const languageOption = (code, groupLabel = "") => ({
      value: code,
      label: getLanguageDisplayName(code),
      groupLabel,
    });
    // 源语言：首项自动检测，其后「常用语言」「所有语言」两组，分组标题只标在每组第一项
    const sourceLangOptions = computed(() => {
      forceUpdateKey.value;
      return [
        languageOption("auto"),
        ...commonLanguages.value.map((code, index) =>
          languageOption(code, index === 0 ? translate("lang.common") : "")
        ),
        ...otherLanguages.value.map((code, index) =>
          languageOption(code, index === 0 ? translate("lang.all") : "")
        ),
      ];
    });
    // 目标语言不含自动检测
    const targetLangOptions = computed(() => {
      forceUpdateKey.value;
      return [
        ...commonLanguages.value.map((code, index) =>
          languageOption(code, index === 0 ? translate("lang.common") : "")
        ),
        ...otherLanguages.value.map((code, index) =>
          languageOption(code, index === 0 ? translate("lang.all") : "")
        ),
      ];
    });
    const sourceLangName = computed(() => {
      forceUpdateKey.value;
      return getLanguageDisplayName(sourceLang.value);
    });
    const targetLangName = computed(() => {
      forceUpdateKey.value;
      return getLanguageDisplayName(targetLang.value);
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

    // ─── 引擎触发器与下拉的展示数据 ────────────────────────────
    // 当前选项对应的厂商 id：免 Key 引擎的选项 id 就是厂商 id，需要 Key 的引擎选项 id 是已保存配置的 id
    const currentProviderId = computed(() => {
      const id = currentProvider.value;
      if (getProviderConfig(id)) return id;
      return savedApisForEngines.value.find((api) => api.id === id)?.provider || id;
    });

    const providerConfigs = (providerId) =>
      savedApisForEngines.value.filter((api) => api.provider === providerId);

    // 某个厂商当前生效的配置：先找正在使用的选项，再找存储里选中的，最后取第一条。
    // list 默认取界面里的配置；写入存储前要传刚读出的最新列表，避免用过期界面状态下手。
    // 纯函数内部会先收窄到该厂商——全量列表里直接找会命中另一个正在使用的引擎
    const activeConfigId = (providerId, list = providerConfigs(providerId)) =>
      pickActiveConfigId(list, providerId, [
        currentProvider.value,
        selectedApiId.value,
      ]);

    // 该厂商当前生效的模型：免 Key 引擎取 keylessModel，需要 Key 的引擎取生效配置的 model
    const currentModelId = (providerId) => {
      if (getProviderConfig(providerId)?.noApiKeyRequired) {
        return keylessModel(providerId);
      }
      const active = providerConfigs(providerId).find(
        (api) => api.id === activeConfigId(providerId)
      );
      return active?.model || "";
    };

    const engineLogo = computed(() => providerLogo(currentProviderId.value));

    const engineName = computed(() => {
      forceUpdateKey.value;
      return engineDisplayName(currentProviderId.value);
    });

    // unconfiguredProvider 非空 = 当前引擎需要 Key 但没有已保存配置
    const engineConfigured = computed(() => !unconfiguredProvider.value);

    // 触发器副文字：已配置显示模型名（与引擎名相同时不显示），未配置显示状态文案
    const engineModelText = computed(() => {
      forceUpdateKey.value;
      if (!engineConfigured.value) return translate("provider.notConfigured");
      const label = modelDisplayName(currentProviderId.value, currentModelId(currentProviderId.value));
      return label && label !== engineName.value ? label : "";
    });

    const engineTitle = computed(() =>
      [engineName.value, engineModelText.value].filter(Boolean).join(" · ")
    );

    // 下拉里的一行：免 Key 显示「无需 API Key」，已配置显示模型，未配置显示计费说明并带「未配置」徽章
    const engineRow = (providerId) => {
      forceUpdateKey.value;
      const preset = getProviderConfig(providerId);
      const keyless = Boolean(preset?.noApiKeyRequired);
      const configured = keyless || providerConfigs(providerId).length > 0;
      let meta;
      let badge = "";
      if (keyless) {
        meta = translate("provider.feature.noApiKey");
      } else if (configured) {
        meta = modelDisplayName(providerId, currentModelId(providerId));
      } else {
        meta = preset?.pricing ? translate(preset.pricing) : "";
        badge = translate("provider.notConfigured");
      }
      return {
        id: providerId,
        name: engineDisplayName(providerId),
        logo: providerLogo(providerId),
        meta,
        badge,
        selected: currentProviderId.value === providerId,
        // 行尾箭头只给已配置且预设里不止一个模型的引擎；未配置的选了模型也用不了
        hasModels: configured && (preset?.models?.length || 0) > 1,
        configured,
      };
    };

    const freeEngineRows = computed(() => {
      forceUpdateKey.value;
      return KEYLESS_PROVIDER_IDS.map(engineRow);
    });

    const keyEngineRows = computed(() => {
      forceUpdateKey.value;
      return KEYED_PROVIDER_IDS.map(engineRow);
    });

    // 菜单条目：分组标题与行交错，模板按顺序渲染
    const engineMenuEntries = computed(() => [
      { key: "group:free", group: translate("menu.free") },
      ...freeEngineRows.value.map((row) => ({ key: `free:${row.id}`, row })),
      { key: "group:key", group: translate("menu.key") },
      ...keyEngineRows.value.map((row) => ({ key: `key:${row.id}`, row })),
    ]);

    // 模型二级菜单：数据源是 providers.js 里该引擎的预设模型，当前生效的模型打勾
    const modelMenuTitle = computed(() => {
      forceUpdateKey.value;
      return engineDisplayName(modelMenuProvider.value);
    });

    const modelMenuItems = computed(() => {
      forceUpdateKey.value;
      const providerId = modelMenuProvider.value;
      const current = currentModelId(providerId);
      return (getProviderConfig(providerId)?.models || []).map((model) => ({
        key: model.id,
        id: model.id,
        label: modelDisplayName(providerId, model.id),
        selected: model.id === current,
      }));
    });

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

    // ─── 引擎下拉 / 模型二级菜单（纯界面交互） ────────────────
    function addMenuListeners() {
      document.addEventListener("mousedown", onDocumentMousedown);
      document.addEventListener("keydown", onDocumentKeydown);
    }

    function removeMenuListeners() {
      document.removeEventListener("mousedown", onDocumentMousedown);
      document.removeEventListener("keydown", onDocumentKeydown);
    }

    function onDocumentMousedown(event) {
      if (engineWrap.value?.contains(event.target)) return;
      closeEngineMenu({ restoreFocus: false });
    }

    function onDocumentKeydown(event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closeEngineMenu();
    }

    function onEngineTriggerKeydown(event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        openEngineMenu();
      }
    }

    function openEngineMenu() {
      if (pastedImage.value) return;
      const reopening = engineMenuOpen.value;
      engineMenuClosing.value = false;
      engineMenuOpen.value = true;
      addMenuListeners();
      if (reopening) return;
      const rows = engineMenuEntries.value.filter((entry) => entry.row);
      engineActiveId.value =
        (rows.find((entry) => entry.row.selected) || rows[0])?.row.id || "";
      nextTick(focusEngineSelection);
    }

    function focusEngineSelection() {
      const menu = engineMenuEl.value;
      if (!menu) return;
      const options = menu.querySelectorAll('[role="option"]');
      const target =
        menu.querySelector(`[data-engine="${engineActiveId.value}"]`) || options[0];
      target?.focus();
    }

    function closeEngineMenu({ restoreFocus = true } = {}) {
      if (!engineMenuOpen.value) return;
      closeModelMenu({ restoreFocus: false });
      removeMenuListeners();
      engineMenuClosing.value = true;
      if (restoreFocus) engineTrigger.value?.focus();
    }

    // 进场动画结束也会走到这里：只在退场中才移除；退场期间被重新打开则保持打开
    function finishEngineMenuClose() {
      if (!engineMenuClosing.value) return;
      engineMenuClosing.value = false;
      engineMenuOpen.value = false;
    }

    function openModelMenu(providerId) {
      if (!engineMenuOpen.value) return;
      modelMenuProvider.value = providerId;
      modelMenuClosing.value = false;
      modelMenuOpen.value = true;
      modelActiveKey.value =
        (modelMenuItems.value.find((item) => item.selected) ||
          modelMenuItems.value[0])?.key || "";
      nextTick(() => {
        placeModelMenu();
        const menu = modelMenuEl.value;
        const target =
          menu?.querySelector(`[data-model="${modelActiveKey.value}"]`) ||
          menu?.querySelector('[role="option"]');
        target?.focus();
      });
    }

    // 二级菜单原地覆盖引擎菜单：同高同宽，向右错开 12px 露出底层边缘表示进入下一级
    function placeModelMenu() {
      const host = engineMenuEl.value;
      if (!host) return;
      modelMenuStyle.value = {
        top: `${host.offsetTop}px`,
        right: "-12px",
        minWidth: `${host.offsetWidth}px`,
      };
    }

    function closeModelMenu({ restoreFocus = true } = {}) {
      if (!modelMenuOpen.value) return;
      modelMenuClosing.value = true;
      if (restoreFocus) {
        engineMenuEl.value
          ?.querySelector(`[data-engine="${modelMenuProvider.value}"]`)
          ?.focus();
      }
    }

    function finishModelMenuClose() {
      if (!modelMenuClosing.value) return;
      modelMenuClosing.value = false;
      modelMenuOpen.value = false;
    }

    // 方向键 / Home / End 在选项间移动焦点；Esc 关闭并回到触发器；Tab 关闭但不抢焦点
    function moveMenuFocus(event, menu, onMove) {
      const items = Array.from(menu.querySelectorAll('[role="option"]'));
      if (!items.length) return false;
      const index = items.indexOf(document.activeElement);
      let target = null;
      if (event.key === "ArrowDown") target = items[(index + 1) % items.length];
      else if (event.key === "ArrowUp") target = items[(index - 1 + items.length) % items.length];
      else if (event.key === "Home") target = items[0];
      else if (event.key === "End") target = items[items.length - 1];
      else return false;
      event.preventDefault();
      target.focus();
      onMove?.(target);
      return true;
    }

    const rememberEngineActive = (target) => {
      engineActiveId.value = target.dataset.engine || engineActiveId.value;
    };

    const rememberModelActive = (target) => {
      modelActiveKey.value = target.dataset.model || modelActiveKey.value;
    };

    function onEngineMenuKeydown(event) {
      if (moveMenuFocus(event, event.currentTarget, rememberEngineActive)) return;
      if (event.key === "ArrowRight") {
        const more = document.activeElement?.querySelector("[data-more]");
        if (more) {
          event.preventDefault();
          openModelMenu(more.dataset.more);
        }
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeEngineMenu();
      } else if (event.key === "Tab") {
        closeEngineMenu({ restoreFocus: false });
      }
    }

    function onModelMenuKeydown(event) {
      if (moveMenuFocus(event, event.currentTarget, rememberModelActive)) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        closeModelMenu();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeEngineMenu();
      } else if (event.key === "Tab") {
        closeEngineMenu({ restoreFocus: false });
      }
    }

    // 选中引擎走原有的 onEngineChange：未配置的引擎由它给出提示并回退
    function selectEngineOption(optionId, providerId) {
      closeEngineMenu();
      if (!optionId) return;
      // 已经是当前引擎就不再切换：免 Key 引擎的 currentProvider 存的是厂商 id，
      // 而这里传进来的是配置 id，直接比较会误判成「换了引擎」而重译一次
      const unchanged = providerId
        ? providerId === currentProviderId.value
        : optionId === currentProvider.value;
      if (unchanged) return;
      currentProvider.value = optionId;
      onEngineChange();
    }

    function chooseEngineRow(row) {
      selectEngineOption(
        row.configured ? activeConfigId(row.id) || row.id : row.id,
        row.id
      );
    }

    // 二级菜单里选模型：改该引擎生效配置的 model；免 Key 引擎没有配置时按设置页的形状建一条。
    // 保存走设置页同一个 saveApiConfigs，成功后用 loadCurrentEngine 刷新触发器并按需重译；
    // 失败沿用「引擎切换失败」提示，不静默
    async function chooseModel(item) {
      const providerId = modelMenuProvider.value;
      const preset = getProviderConfig(providerId);
      closeEngineMenu();
      if (!preset || !item?.id) return;
      if (item.id === currentModelId(providerId) && currentProviderId.value === providerId) {
        return;
      }
      let config;
      try {
        const { savedApis } = await loadApiConfigs();
        const list = [...(savedApis || [])];
        if (preset.noApiKeyRequired) {
          // 与设置页一致：免 Key 引擎只保留一条配置，换模型就是改这条
          const index = list.findIndex((api) => api.provider === providerId);
          const prev = index !== -1 ? list[index] : null;
          config = {
            id: prev?.id || `${providerId}_${Date.now()}`,
            name: "",
            provider: providerId,
            url: preset.url || "",
            model: item.id,
            headers: {},
            createdAt: prev?.createdAt || Date.now(),
            lastUsed: null,
          };
          if (index !== -1) list[index] = config;
          else list.push(config);
        } else {
          const index = list.findIndex(
            (api) => api.id === activeConfigId(providerId, list)
          );
          // 需要密钥却没有配置的引擎：不替用户新建一条没有密钥、选了也用不了的配置，提示先去配置
          if (index === -1) {
            engineHintKey.value = "popup.engineNeedsConfig";
            return;
          }
          config = { ...list[index], model: item.id };
          list[index] = config;
        }
        await saveApiConfigs(list, {
          selectedProvider: providerId,
          selectedApiId: config.id,
        });
      } catch (error) {
        console.error("switchModel failed:", error);
        engineHintKey.value = "popup.engineSwitchFailed";
        return;
      }
      // 成功后清掉上一次留下的提示（切换失败、未配置），否则会与当前状态矛盾
      engineHintKey.value = "";
      await loadCurrentEngine();
      if (!pastedImage.value && inputText.value.trim()) {
        await handleTranslate();
      }
    }

    // 交换按钮：图标翻转只是界面反馈，语言切换仍由 switchLanguages 完成
    function onSwapClick() {
      swapFlipped.value = !swapFlipped.value;
      switchLanguages();
    }

    // 复制原文：与复制译文一样只用顶部 toast 反馈
    async function copySource() {
      if (!inputText.value) return;
      try {
        await navigator.clipboard.writeText(inputText.value);
        showToast("success", translate("popup.copySuccess"));
      } catch (err) {
        console.error("copySource failed:", err);
        showToast("danger", err?.message || translate("popup.copyFailed"));
      }
    }

    // 进入图片模式后引擎固定为 B 站，收起可能还开着的引擎菜单
    watch(pastedImage, (image) => {
      if (image) closeEngineMenu({ restoreFocus: false });
    });

    onUnmounted(removeMenuListeners);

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
            throw Object.assign(new Error(t("error.workerLoadFailed")), { kind });
          }
          if (kind === MESSAGING_ERROR_KIND.WORKER_UNAVAILABLE) {
            throw Object.assign(new Error(t("error.workerUnavailable")), { kind });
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
      errorKind.value = raw?.kind || null;
      // 流式收到的半截译文不能留着，错误框下面不该挂着一段没译完的文字
      translatedText.value = "";
      resetProgress();
    }

    // 离开错误状态就忘掉失败类别，避免下一次普通失败还显示「重新加载扩展」
    watch(status, (value) => {
      if (value !== STATUS.ERROR) errorKind.value = null;
    });

    // 后台 Service Worker 没注册上监听器（没起来，或重载后被孤立——crbug 1316588）时，
    // 重试永远不会成功，唯一的恢复手段是重新加载扩展。弹窗是扩展页面，有权限调用
    // chrome.runtime.reload()；调用后本弹窗会被关闭，重新打开即可。
    const reloadExtensionAvailable = computed(
      () =>
        errorKind.value === MESSAGING_ERROR_KIND.WORKER_UNAVAILABLE ||
        errorKind.value === MESSAGING_ERROR_KIND.SCRIPT_LOAD_FAILED
    );

    function reloadExtension() {
      try {
        chrome.runtime.reload();
      } catch (error) {
        errorMessage.value = describeTranslationError(error);
      }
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
      // 文本粘贴是一次性动作：不等防抖。paste 事件先于 input 事件，v-model 还没更新，
      // 推到下一轮事件循环再翻译，那时输入框已是粘贴后的内容；防抖计时器会被 cancel 掉
      if (event.target === inputTextarea.value) {
        setTimeout(translateNow, 0);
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

    // 自定义防抖函数 (替代 lodash/debounce)；cancel 供「立即翻译」打断等待中的防抖
    function createDebounce(func, wait) {
      let timeout;
      const debounced = function (...args) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), wait);
      };
      debounced.cancel = () => clearTimeout(timeout);
      return debounced;
    }

    // 用户拖过右下角把手后记住那个高度：之后自动增高只增不减，不会把拖开的框又缩回去
    const sourceMinHeight = ref(0);

    // 自动调整输入框高度
    const autoResize = () => {
      if (!inputTextarea.value) return;

      // 使用requestAnimationFrame确保视觉更新流畅
      requestAnimationFrame(() => {
        // 重置高度以便正确计算
        inputTextarea.value.style.height = "auto";

        // 获取内容高度
        const scrollHeight = inputTextarea.value.scrollHeight;

        // 根据内容设置高度，确保不超过最大高度；用户拖出来的高度作为下限
        const newHeight = Math.max(
          Math.min(scrollHeight + 5, 500),
          sourceMinHeight.value
        );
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

    // 输入后的翻译动作：非空就翻，清空输入则让在途请求失效并清掉结果
    const runInputTranslate = async () => {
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
    };

    // 打字时防抖 300 ms（每个字母都发请求没有意义）；回车与粘贴是一次性动作，走 translateNow 立即触发
    const handleInput = createDebounce(runInputTranslate, 300);

    function translateNow() {
      handleInput.cancel();
      runInputTranslate();
    }

    function onEnterKey(event) {
      // 输入法组字时的回车是确认候选词，不是提交
      if (event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      translateNow();
    }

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
      if (request?.action === "translatePartial") {
        // 流式引擎的半截译文：只接受当前这次文本翻译的，加载态下边收边显示
        if (status.value !== STATUS.LOADING) return;
        if (activeTextRequestId == null || request.requestId !== activeTextRequestId) {
          return;
        }
        if (typeof request.text === "string" && request.text) translatedText.value = request.text;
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
              // 右下角把手：按下时记下，松开时把拖出来的高度作为之后自动增高的下限
              inputTextarea.value.addEventListener("mousedown", (event) => {
                const rect = inputTextarea.value.getBoundingClientRect();
                const onHandle =
                  event.clientX >= rect.right - 20 &&
                  event.clientY >= rect.bottom - 20;
                if (!onHandle) return;
                document.addEventListener(
                  "mouseup",
                  () => {
                    const el = inputTextarea.value;
                    if (el) sourceMinHeight.value = el.getBoundingClientRect().height;
                  },
                  { once: true }
                );
              });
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
      detectedLangName,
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
      reloadExtension,
      reloadExtensionAvailable,
      onEnterKey,
      openSettings,
      inputTextarea,
      resultArea,
      popupRootEl,
      fileInput,
      pastedImage,
      dragOver,
      engineActiveId,
      modelActiveKey,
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
      sourceLangOptions,
      targetLangOptions,
      sourceLangName,
      targetLangName,
      swapFlipped,
      onSwapClick,
      copySource,
      progressTotal,
      progressPercent,
      errorDetail,
      engineLogo,
      engineName,
      engineModelText,
      engineConfigured,
      engineTitle,
      engineMenuEntries,
      engineMenuOpen,
      engineMenuClosing,
      engineMenuEl,
      engineWrap,
      engineTrigger,
      openEngineMenu,
      closeEngineMenu,
      finishEngineMenuClose,
      onEngineMenuKeydown,
      onEngineTriggerKeydown,
      chooseEngineRow,
      modelMenuOpen,
      modelMenuClosing,
      modelMenuEl,
      modelMenuStyle,
      modelMenuTitle,
      modelMenuItems,
      openModelMenu,
      closeModelMenu,
      finishModelMenuClose,
      onModelMenuKeydown,
      chooseModel,
    };
  },
};
</script>
