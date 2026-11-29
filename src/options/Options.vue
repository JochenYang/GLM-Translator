<template>
  <div>
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand">
          <img :src="logoUrl" alt="" aria-hidden="true" />
          <span class="brand-name">GLM <span>Translator</span></span>
        </div>

        <span
          class="badge ml-auto"
          :title="`${t('settings.version')} ${version}`"
        >v{{ version }}</span>

        <!-- 界面语言：radiogroup 用 roving tabindex，方向键切换 -->
        <div
          ref="uiLang"
          class="seg seg-sm"
          role="radiogroup"
          :aria-label="t('settings.interfaceLanguage')"
          @keydown="onUiLangKeydown"
        >
          <button
            v-for="lang in uiLanguages"
            :key="lang.id"
            type="button"
            role="radio"
            class="seg-opt"
            :aria-checked="currentLanguage === lang.id ? 'true' : 'false'"
            :tabindex="currentLanguage === lang.id ? 0 : -1"
            @click="switchLanguage(lang.id)"
          >
            {{ lang.label }}
          </button>
        </div>

        <button
          type="button"
          class="btn btn-icon"
          :aria-label="themeLabel"
          :title="themeLabel"
          @click="onToggleTheme"
        >
          <!-- 按当前主题显示「将要切到」的那个图标 -->
          <svg
            v-if="isDark"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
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
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        </button>
      </div>
    </header>

    <main class="page-main">
      <div class="page-head">
        <h1 class="page-title">{{ pageTitle }}</h1>
        <p class="page-desc">{{ pageDesc }}</p>
      </div>

      <!-- 页签：roving tabindex，左右方向键 / Home / End 切换 -->
      <div
        ref="tablist"
        class="tabs"
        role="tablist"
        :aria-label="t('settings.tabsLabel')"
        @keydown="onTablistKeydown"
      >
        <button
          v-for="tab in tabs"
          :id="`tab-${tab.id}`"
          :key="tab.id"
          type="button"
          role="tab"
          class="tab"
          :aria-selected="activeTab === tab.id ? 'true' : 'false'"
          :aria-controls="activeTab === tab.id ? `panel-${tab.id}` : undefined"
          :tabindex="activeTab === tab.id ? 0 : -1"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- 翻译服务：布局由 ProviderSetup 负责 -->
      <section
        v-if="activeTab === 'provider'"
        id="panel-provider"
        role="tabpanel"
        aria-labelledby="tab-provider"
        class="anim-in"
      >
        <ProviderSetup :language="currentLanguage" />
      </section>

      <!-- 通用设置：改动即保存 -->
      <section
        v-else-if="activeTab === 'general'"
        id="panel-general"
        role="tabpanel"
        aria-labelledby="tab-general"
        class="anim-in"
      >
        <div class="sgroup">
          <div class="sgroup-head">
            <h2 class="panel-title">{{ t("settings.language.title") }}</h2>
          </div>
          <div class="srow">
            <div id="lbl-default-source" class="srow-label">
              {{ t("settings.language.defaultSource") }}
            </div>
            <div class="srow-control">
              <SelectMenu
                v-model="settings.sourceLang"
                :options="sourceLanguageOptions"
                :label="t('settings.language.defaultSource')"
                size="sm"
                class="w-[200px]"
                @change="saveSettings"
              />
            </div>
          </div>
          <div class="srow">
            <div id="lbl-default-target" class="srow-label">
              {{ t("settings.language.defaultTarget") }}
            </div>
            <div class="srow-control">
              <SelectMenu
                v-model="settings.targetLang"
                :options="targetLanguageOptions"
                :label="t('settings.language.defaultTarget')"
                size="sm"
                class="w-[200px]"
                @change="saveSettings"
              />
            </div>
          </div>
        </div>

        <div class="sgroup">
          <div class="sgroup-head">
            <h2 class="panel-title">{{ t("settings.selection.title") }}</h2>
          </div>
          <div class="srow">
            <div id="lbl-selection-enable" class="srow-label">
              {{ t("settings.selection.enable") }}
            </div>
            <div class="srow-control">
              <button
                type="button"
                role="switch"
                class="switch"
                :aria-checked="settings.enableSelection ? 'true' : 'false'"
                aria-labelledby="lbl-selection-enable"
                @click="toggleSetting('enableSelection')"
              ></button>
            </div>
          </div>
          <div class="srow">
            <div id="lbl-trigger" class="srow-label">
              {{ t("settings.selection.triggerMethod") }}
            </div>
            <div class="srow-control">
              <div
                ref="triggerSeg"
                class="seg"
                role="radiogroup"
                aria-labelledby="lbl-trigger"
                @keydown="onTriggerKeydown"
              >
                <button
                  v-for="option in triggerOptions"
                  :key="option.value"
                  type="button"
                  role="radio"
                  class="seg-opt"
                  :aria-checked="settings.selectionTrigger === option.value ? 'true' : 'false'"
                  :tabindex="settings.selectionTrigger === option.value ? 0 : -1"
                  @click="selectTrigger(option.value)"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>
          </div>
          <div class="srow">
            <div>
              <label class="srow-label" for="min-selection-length">
                {{ t("settings.selection.minChars") }}
              </label>
              <div class="srow-desc">{{ t("settings.selection.minCharsHint") }}</div>
            </div>
            <div class="srow-control">
              <div class="relative">
                <input
                  id="min-selection-length"
                  v-model.number="settings.minSelectionLength"
                  type="number"
                  min="1"
                  max="500"
                  step="1"
                  class="input w-[96px] pr-11 text-right tabular-nums"
                  @change="saveSettings"
                />
                <span class="input-suffix">{{ t("settings.selection.charsUnit") }}</span>
              </div>
            </div>
          </div>
          <div class="srow srow-stack">
            <div>
              <label class="srow-label" for="domain-blacklist">
                {{ t("settings.selection.blacklist") }}
              </label>
              <div class="srow-desc">{{ t("settings.selection.blacklistHint") }}</div>
            </div>
            <div class="srow-control">
              <textarea
                id="domain-blacklist"
                v-model="blacklistText"
                class="textarea"
                spellcheck="false"
                :placeholder="t('settings.selection.blacklistPlaceholder')"
                @change="saveBlacklist"
              ></textarea>
            </div>
          </div>
        </div>

        <div class="sgroup">
          <div class="sgroup-head">
            <h2 id="translation-style-title" class="panel-title">{{ t("settings.style.title") }}</h2>
            <p class="panel-desc">{{ t("settings.style.desc") }}</p>
          </div>
          <div class="srow srow-stack">
            <div
              class="rcards"
              role="radiogroup"
              aria-labelledby="translation-style-title"
            >
              <label v-for="option in styleOptions" :key="option.value" class="rcard">
                <input
                  v-model="settings.translationStyle"
                  type="radio"
                  name="translationStyle"
                  :value="option.value"
                  @change="saveSettings"
                />
                <span class="radio-dot" aria-hidden="true"></span>
                <span class="rcard-body">
                  <span class="rcard-title">{{ option.title }}</span>
                  <span class="rcard-desc">{{ option.desc }}</span>
                </span>
              </label>
            </div>
          </div>
        </div>

        <div class="sgroup">
          <div class="srow">
            <div>
              <div id="lbl-history-enable" class="srow-label">
                {{ t("settings.history.enable") }}
              </div>
              <div class="srow-desc">{{ t("settings.history.desc") }}</div>
            </div>
            <div class="srow-control">
              <button
                type="button"
                role="switch"
                class="switch"
                :aria-checked="settings.enableHistory ? 'true' : 'false'"
                aria-labelledby="lbl-history-enable"
                @click="toggleSetting('enableHistory')"
              ></button>
            </div>
          </div>
        </div>
      </section>

      <!-- 翻译历史 -->
      <section
        v-else-if="activeTab === 'history'"
        id="panel-history"
        role="tabpanel"
        aria-labelledby="tab-history"
        class="anim-in"
      >
        <div class="history">
          <div class="history-bar">
            <span v-if="historyLoaded && history.length > 0" class="history-count">
              {{ t("settings.history.count", { n: history.length }) }}
            </span>
            <button
              v-if="historyLoaded && history.length > 0"
              type="button"
              class="btn btn-sm btn-danger-outline ml-auto"
              @click="openClearDialog"
            >
              <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
              {{ t("settings.history.clear") }}
            </button>
          </div>
          <!-- 读取完成前不显示空态，避免先闪一下「暂无翻译历史」 -->
          <div v-if="historyLoaded && history.length === 0" class="empty">
            <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l4 2" />
            </svg>
            <p>{{ t("settings.history.empty") }}</p>
          </div>
          <ul v-else-if="history.length > 0" role="list">
            <li
              v-for="(item, idx) in history"
              :key="idx"
              class="hitem"
              :class="{ 'hitem-expanded': expandedHistoryIndex === idx }"
              role="listitem"
            >
              <div class="hitem-meta">
                <span>{{ formatTime(item.timestamp) }}</span>
                <span v-if="item.from || item.detectedLanguage" class="inline-flex items-center gap-1">
                  <span>{{ historyLangLabel(item.detectedLanguage || item.from) }}</span>
                  <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                  <span>{{ historyLangLabel(item.to) }}</span>
                </span>
                <button
                  type="button"
                  class="btn-icon btn-icon-sm ml-auto hitem-copy"
                  :class="expandedHistoryIndex === idx ? 'opacity-100' : ''"
                  :aria-label="expandedHistoryIndex === idx ? t('settings.history.collapse') : t('settings.history.expand')"
                  :aria-expanded="expandedHistoryIndex === idx ? 'true' : 'false'"
                  @click="expandedHistoryIndex = expandedHistoryIndex === idx ? null : idx"
                >
                  <svg class="chevron" :class="expandedHistoryIndex === idx ? 'rotate-180' : ''" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </div>
              <div class="hitem-src">{{ item.originalText }}</div>
              <div class="hitem-dst">{{ item.translatedText }}</div>
              <button
                type="button"
                class="btn-icon btn-icon-sm hitem-copy"
                :title="t('selection.copy')"
                :aria-label="t('selection.copy')"
                @click="copyHistoryItem(item)"
              >
                <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
              </button>
            </li>
          </ul>
        </div>

        <!-- 清空前确认：原生 confirm 改为页内对话框 -->
        <dialog
          ref="clearDialog"
          class="dialog"
          aria-labelledby="clear-history-title"
          aria-describedby="clear-history-text"
          @click="onClearDialogClick"
        >
          <h2 id="clear-history-title" class="dialog-title">
            {{ t("settings.history.clearConfirm") }}
          </h2>
          <p id="clear-history-text" class="dialog-text">
            {{ t("settings.history.confirmText") }}
          </p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-secondary" @click="closeClearDialog">
              {{ t("common.cancel") }}
            </button>
            <button type="button" class="btn btn-danger" @click="confirmClearHistory">
              {{ t("settings.history.clear") }}
            </button>
          </div>
        </dialog>
      </section>

      <!-- 关于 -->
      <section
        v-else-if="activeTab === 'about'"
        id="panel-about"
        role="tabpanel"
        aria-labelledby="tab-about"
        class="anim-in"
      >
        <div class="about-hero">
          <img :src="logoLargeUrl" alt="" aria-hidden="true" />
          <div class="min-w-0">
            <h2 class="about-hero-title">{{ t("about.title") }}</h2>
            <p class="about-hero-sub">{{ t("about.subtitle") }}</p>
            <div class="mt-2.5 flex flex-wrap gap-1.5">
              <span class="badge">v{{ version }}</span>
              <span class="badge badge-muted">{{ t("about.platform") }}</span>
            </div>
          </div>
        </div>

        <div class="cards-grid">
          <section class="card p-6">
            <h3 class="m-0 flex items-center gap-2 text-sm font-medium">
              <svg class="h-4 w-4 text-gt-text-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              {{ t("about.privacy.title") }}
            </h3>
            <ul class="feature-list">
              <li v-for="key in privacyItems" :key="key">
                <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                </svg>
                <span>{{ t(`about.privacy.${key}`) }}</span>
              </li>
            </ul>
          </section>

          <section class="card p-6">
            <h3 class="m-0 flex items-center gap-2 text-sm font-medium">
              <svg class="h-4 w-4 text-gt-text-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
              </svg>
              {{ t("about.features.title") }}
            </h3>
            <ul class="feature-list">
              <li v-for="item in featureItems" :key="item.key">
                <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <template v-if="item.key === 'aiServices'">
                    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                  </template>
                  <template v-else-if="item.key === 'sensitiveHandling'">
                    <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
                    <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
                    <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4" />
                  </template>
                  <template v-else-if="item.key === 'shortcuts'">
                    <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
                    <path d="m21.854 2.147-10.94 10.939" />
                  </template>
                  <template v-else>
                    <rect width="18" height="18" x="3" y="3" rx="2" />
                    <path d="M3 9h18" />
                    <path d="M9 21V9" />
                  </template>
                </svg>
                <span>{{ t(`about.${item.key}`) }}</span>
              </li>
            </ul>
            <h3 class="m-0 mt-[22px] flex items-center gap-2 text-sm font-medium">
              <svg class="h-4 w-4 text-gt-text-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M10 8h.01" />
                <path d="M12 12h.01" />
                <path d="M14 8h.01" />
                <path d="M16 12h.01" />
                <path d="M18 8h.01" />
                <path d="M6 8h.01" />
                <path d="M7 16h10" />
                <path d="M8 12h.01" />
                <rect width="20" height="16" x="2" y="4" rx="2" />
              </svg>
              {{ t("about.shortcutsTitle") }}
            </h3>
            <ul class="feature-list">
              <li class="shortcut-row">
                <span>{{ t("about.shortcut.open") }}</span>
                <span class="flex items-center gap-1">
                  <kbd class="kbd">Alt</kbd>
                  <span class="text-gt-text-3" aria-hidden="true">+</span>
                  <kbd class="kbd">T</kbd>
                </span>
              </li>
              <li class="shortcut-row">
                <span>{{ t("about.shortcut.translate") }}</span>
                <span class="flex items-center gap-1">
                  <kbd class="kbd">Alt</kbd>
                  <span class="text-gt-text-3" aria-hidden="true">+</span>
                  <kbd class="kbd">G</kbd>
                </span>
              </li>
            </ul>
          </section>
        </div>

        <p class="copyright">{{ t("about.copyright", { year: currentYear }) }}</p>
      </section>
    </main>

    <!-- 保存提示：顶部居中卡片，约 2 秒后消失，可手动关闭 -->
    <div class="toast-region">
      <transition leave-active-class="toast-closing">
        <div v-if="saveToast" class="toast" role="status">
          <span class="toast-icon">
            <svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <div class="min-w-0 flex-1">
            <div class="toast-title">{{ saveToast }}</div>
          </div>
          <button
            type="button"
            class="btn-icon btn-icon-sm"
            :aria-label="t('common.close')"
            @click="dismissSaveToast"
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
import ProviderSetup from "../components/ProviderSetup.vue";
import SelectMenu from "../components/SelectMenu.vue";
import { allLanguages } from "../common/languages.js";
import {
  initLanguage,
  getCurrentLanguage,
  setLanguage,
  t,
  getLanguageDisplayName,
  setupLanguageListener,
} from "../utils/i18n.js";
import { toggleTheme } from "../utils/theme.js";
import { normalizeGeneralSettings } from "../utils/generalSettings.js";
import { parseBlacklistInput } from "../utils/domainBlacklist.js";
import {
  getTranslationHistory,
  clearTranslationHistory,
} from "../utils/storage.js";

export default {
  name: "Options",
  components: {
    ProviderSetup,
    SelectMenu,
  },
  data() {
    return {
      activeTab: "provider",
      version: chrome.runtime.getManifest().version,
      logoUrl: chrome.runtime.getURL("icons/icon48.png"),
      logoLargeUrl: chrome.runtime.getURL("icons/icon128.png"),
      languages: allLanguages,
      currentLanguage: "zh",
      // 与 <html data-theme> 同步，只用于主题按钮的图标与无障碍名称
      isDark: document.documentElement.dataset?.theme === "dark",
      themeObserver: null,
      // setupLanguageListener 返回的解除函数，卸载时调用
      languageListenerRemover: null,
      t,
      getLanguageDisplayName,
      settings: normalizeGeneralSettings(),
      blacklistText: "",
      history: [],
      // 历史读取完成前不显示空态
      historyLoaded: false,
      // 当前展开全文的那条记录；列表默认只显示三行，点展开按钮看全文
      expandedHistoryIndex: null,
      saveToast: "",
      saveToastTimer: null,
    };
  },
  computed: {
    // 版权年份跟随当前系统时间，不必每年手动改文案
    currentYear() {
      return new Date().getFullYear();
    },
    tabs() {
      // 读取 currentLanguage 建立依赖：切换界面语言后导航标签即时刷新
      void this.currentLanguage;
      return [
        { id: "provider", label: this.t("settings.providerConfig") },
        { id: "general", label: this.t("settings.generalSettings") },
        { id: "history", label: this.t("settings.tab.history") },
        { id: "about", label: this.t("settings.about") },
      ];
    },
    pageTitle() {
      return this.tabs.find((tab) => tab.id === this.activeTab)?.label || "";
    },
    pageDesc() {
      void this.currentLanguage;
      switch (this.activeTab) {
        case "provider":
          return this.t("translate.selectProviderDesc");
        case "general":
          return this.t("settings.generalDesc");
        case "history":
          return this.t("settings.history.pageDesc");
        default:
          return this.t("about.subtitle");
      }
    },
    uiLanguages() {
      void this.currentLanguage;
      return [
        { id: "zh", label: this.t("lang.chinese") },
        { id: "en", label: this.t("lang.english") },
      ];
    },
    themeLabel() {
      void this.currentLanguage;
      return this.isDark
        ? this.t("settings.theme.toLight")
        : this.t("settings.theme.toDark");
    },
    triggerOptions() {
      // 同上：随界面语言刷新
      void this.currentLanguage;
      return [
        { value: "icon", label: this.t("settings.selection.showIcon") },
        { value: "instant", label: this.t("settings.selection.instantTranslate") },
      ];
    },
    styleOptions() {
      void this.currentLanguage;
      return [
        {
          value: "faithful",
          title: this.t("settings.style.faithfulTitle"),
          desc: this.t("settings.style.faithfulDesc"),
        },
        {
          value: "colloquial",
          title: this.t("settings.style.colloquialTitle"),
          desc: this.t("settings.style.colloquialDesc"),
        },
      ];
    },
    languageOptions() {
      const out = {};
      for (const [code, name] of Object.entries(this.languages || {})) {
        if (code === "detect" || code === "auto") continue;
        out[code] = name;
      }
      return out;
    },
    sourceLanguageOptions() {
      void this.currentLanguage;
      return [
        { value: "auto", label: this.t("lang.auto") },
        ...Object.keys(this.languageOptions).map((code) => ({
          value: code,
          label: getLanguageDisplayName(code),
        })),
      ];
    },
    targetLanguageOptions() {
      void this.currentLanguage;
      return Object.keys(this.languageOptions).map((code) => ({
        value: code,
        label: getLanguageDisplayName(code),
      }));
    },
    privacyItems() {
      return ["keys", "requests", "history", "microsoft", "bilibili", "hunyuan-free"];
    },
    featureItems() {
      void this.currentLanguage;
      return [
        { key: "aiServices" },
        { key: "sensitiveHandling" },
        { key: "shortcuts" },
        { key: "interface" },
      ];
    },
  },
  watch: {
    activeTab(val) {
      if (val === "history") this.loadHistory();
    },
    // <html lang> 与 <title> 跟随界面语言；index.html 里的只是挂载前的占位
    currentLanguage: {
      immediate: true,
      handler() {
        this.applyDocumentLocale();
      },
    },
  },
  async mounted() {
    this.observeTheme();
    await this.initI18nLanguage();
    await this.loadSettings();
  },
  beforeUnmount() {
    if (this.saveToastTimer) clearTimeout(this.saveToastTimer);
    if (this.languageListenerRemover) this.languageListenerRemover();
    this.themeObserver?.disconnect();
  },
  methods: {
    showSaveToast(msg) {
      this.saveToast = msg || this.t("settings.saved");
      if (this.saveToastTimer) clearTimeout(this.saveToastTimer);
      this.saveToastTimer = setTimeout(() => {
        this.saveToast = "";
      }, 2000);
    },

    dismissSaveToast() {
      if (this.saveToastTimer) clearTimeout(this.saveToastTimer);
      this.saveToast = "";
    },

    // 主题由 theme.js 写在 <html data-theme> 上；这里只跟随，避免系统偏好或其他界面切换后图标过期
    observeTheme() {
      this.syncThemeState();
      if (typeof MutationObserver === "undefined") return;
      this.themeObserver = new MutationObserver(() => this.syncThemeState());
      this.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    },

    syncThemeState() {
      this.isDark = document.documentElement.dataset?.theme === "dark";
    },

    async onToggleTheme() {
      const next = await toggleTheme();
      this.isDark = next === "dark";
    },

    // radiogroup / tablist 共用的 roving tabindex 计算：返回目标下标，不处理的按键返回 -1
    radioKeyIndex(event, count, currentIndex) {
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
          return (currentIndex + 1) % count;
        case "ArrowLeft":
        case "ArrowUp":
          return (currentIndex - 1 + count) % count;
        case "Home":
          return 0;
        case "End":
          return count - 1;
        default:
          return -1;
      }
    },

    focusGroupItem(refName, role, index) {
      this.$nextTick(() => {
        this.$refs[refName]
          ?.querySelectorAll(`[role="${role}"]`)
          [index]?.focus();
      });
    },

    onUiLangKeydown(event) {
      const current = Math.max(
        0,
        this.uiLanguages.findIndex((lang) => lang.id === this.currentLanguage)
      );
      const next = this.radioKeyIndex(event, this.uiLanguages.length, current);
      if (next < 0) return;
      event.preventDefault();
      const target = this.uiLanguages[next];
      this.switchLanguage(target.id).then(() =>
        this.focusGroupItem("uiLang", "radio", next)
      );
    },

    onTablistKeydown(event) {
      const current = Math.max(
        0,
        this.tabs.findIndex((tab) => tab.id === this.activeTab)
      );
      const next = this.radioKeyIndex(event, this.tabs.length, current);
      if (next < 0) return;
      event.preventDefault();
      this.activeTab = this.tabs[next].id;
      this.focusGroupItem("tablist", "tab", next);
    },

    onTriggerKeydown(event) {
      const current = Math.max(
        0,
        this.triggerOptions.findIndex(
          (option) => option.value === this.settings.selectionTrigger
        )
      );
      const next = this.radioKeyIndex(event, this.triggerOptions.length, current);
      if (next < 0) return;
      event.preventDefault();
      this.selectTrigger(this.triggerOptions[next].value);
      this.focusGroupItem("triggerSeg", "radio", next);
    },

    applyDocumentLocale() {
      document.documentElement.lang = this.currentLanguage === "en" ? "en" : "zh-CN";
      document.title = this.t("settings.title");
    },

    async initI18nLanguage() {
      try {
        await initLanguage();
        this.currentLanguage = await getCurrentLanguage();
        this.setupLanguageListener();
      } catch (error) {
        console.error("Failed to initialize language:", error);
      }
    },

    setupLanguageListener() {
      // setupLanguageListener 返回解除函数，卸载时移除，避免重复注册
      this.languageListenerRemover = setupLanguageListener((newLanguage) => {
        this.currentLanguage = newLanguage || "zh";
      });
    },

    async switchLanguage(newLang) {
      if (this.currentLanguage === newLang) return;
      try {
        await setLanguage(newLang);
        this.currentLanguage = newLang;
      } catch (error) {
        console.error("Failed to switch language:", error);
      }
    },

    toggleSetting(key) {
      this.settings[key] = !this.settings[key];
      this.saveSettings();
    },

    selectTrigger(value) {
      if (this.settings.selectionTrigger === value) return;
      this.settings.selectionTrigger = value;
      this.saveSettings();
    },

    async loadSettings() {
      try {
        const result = await chrome.storage.sync.get(["general"]);
        this.settings = normalizeGeneralSettings(result.general || {});
        this.blacklistText = (this.settings.domainBlacklist || []).join("\n");
      } catch (error) {
        console.error("加载设置失败:", error);
      }
    },

    async saveSettings() {
      try {
        // 「最近使用」由弹窗与划词弹窗写入：回写前读一次最新值，不用页面加载时的旧值覆盖它
        const stored = await chrome.storage.sync.get(["general"]);
        const latest = normalizeGeneralSettings(stored.general || {});
        const next = normalizeGeneralSettings({
          ...this.settings,
          lastSourceLang: latest.lastSourceLang,
          lastTargetLang: latest.lastTargetLang,
          domainBlacklist: parseBlacklistInput(this.blacklistText),
        });
        await chrome.storage.sync.set({ general: next });
        this.settings = next;
        this.showSaveToast();
      } catch (error) {
        console.error("保存设置失败:", error);
        this.showSaveToast(this.t("settings.saveFailed"));
      }
    },

    async saveBlacklist() {
      this.settings.domainBlacklist = parseBlacklistInput(this.blacklistText);
      await this.saveSettings();
    },

    async loadHistory() {
      try {
        this.history = await getTranslationHistory(100);
      } catch (e) {
        console.error(e);
        this.history = [];
      } finally {
        this.historyLoaded = true;
      }
    },

    async copyHistoryItem(item) {
      try {
        await navigator.clipboard.writeText(item.translatedText || "");
        this.showSaveToast(this.t("popup.copySuccess"));
      } catch (error) {
        console.error("copy history failed:", error);
        this.showSaveToast(this.t("popup.copyFailed"));
      }
    },

    openClearDialog() {
      this.$refs.clearDialog?.showModal();
    },

    closeClearDialog() {
      if (this.$refs.clearDialog?.open) this.$refs.clearDialog.close();
    },

    // 点到对话框自身的空白（backdrop）时关闭；点在内容上时 target 是子元素
    onClearDialogClick(event) {
      if (event.target === this.$refs.clearDialog) this.closeClearDialog();
    },

    async confirmClearHistory() {
      this.closeClearDialog();
      await this.clearHistory();
    },

    async clearHistory() {
      try {
        await clearTranslationHistory();
        this.history = [];
        this.showSaveToast(this.t("settings.history.cleared"));
      } catch (error) {
        console.error("clearHistory failed:", error);
        this.showSaveToast(this.t("settings.history.clearFailed"));
      }
    },

    // 时间按界面语言格式化
    formatTime(ts) {
      if (!ts) return "";
      try {
        const locale = this.currentLanguage === "en" ? "en-US" : "zh-CN";
        return new Date(ts).toLocaleString(locale);
      } catch {
        return "";
      }
    },

    // 历史记录里的语言显示本地化名称，不露出语言代码
    historyLangLabel(code) {
      return code ? getLanguageDisplayName(code) : "?";
    },
  },
};
</script>
