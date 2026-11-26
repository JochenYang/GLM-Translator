/**
 * General / selection preferences helpers (pure where possible).
 */

export const DEFAULT_GENERAL = {
  sourceLang: "auto",
  targetLang: "zh",
  // 默认语言（sourceLang/targetLang）与最近使用分开存，弹窗改语言不再覆盖设置页默认值
  lastSourceLang: "auto",
  lastTargetLang: "zh",
  translationStyle: "faithful",
  enableHistory: true,
  enableSelection: true,
  selectionTrigger: "icon",
  minSelectionLength: 1,
  domainBlacklist: [],
};

/**
 * Merge stored general settings with defaults.
 * @param {object} stored
 */
export function normalizeGeneralSettings(stored = {}) {
  const domainBlacklist = Array.isArray(stored.domainBlacklist)
    ? stored.domainBlacklist
    : typeof stored.domainBlacklist === "string"
      ? stored.domainBlacklist
          .split(/[\n,]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  let minSelectionLength = Number(stored.minSelectionLength);
  if (!Number.isFinite(minSelectionLength) || minSelectionLength < 1) {
    minSelectionLength = 1;
  }
  if (minSelectionLength > 500) minSelectionLength = 500;

  const sourceLang = stored.sourceLang || DEFAULT_GENERAL.sourceLang;
  let targetLang = stored.targetLang || DEFAULT_GENERAL.targetLang;
  // 源 = 目标会让引擎把原文照抄回来；非 auto 时把目标改开（zh↔en）
  if (sourceLang !== "auto" && sourceLang === targetLang) {
    targetLang = targetLang === "zh" ? "en" : "zh";
  }

  const normalized = {
    ...DEFAULT_GENERAL,
    ...stored,
    domainBlacklist,
    minSelectionLength,
    enableSelection: stored.enableSelection !== false,
    selectionTrigger:
      stored.selectionTrigger === "instant" ? "instant" : "icon",
    sourceLang,
    targetLang,
    // 「最近使用」缺失时跟随默认语言，避免弹窗/设置页出现空值
    lastSourceLang: stored.lastSourceLang || sourceLang,
    lastTargetLang: stored.lastTargetLang || targetLang,
    // 非法风格回退忠实模式；只有显式 false 才关闭历史
    translationStyle:
      stored.translationStyle === "colloquial" ? "colloquial" : "faithful",
    enableHistory: stored.enableHistory !== false,
  };

  // 朗读功能已下线：旧数据里的 voiceMode 不再透传给上层
  delete normalized.voiceMode;

  return normalized;
}
