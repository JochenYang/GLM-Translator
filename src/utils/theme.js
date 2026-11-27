/**
 * 界面主题：默认跟随系统；用户在设置页点主题按钮后记住显式选择。
 *
 * - 真值存在 chrome.storage.sync 的 `theme` 键（'light' | 'dark'），弹窗与设置页通过 onChanged 同步。
 * - 显式选择同时镜像到 localStorage：入口脚本同步读取它决定首帧主题，避免暗色用户打开时闪一下白底
 *   （扩展页面受 CSP 限制不能放内联脚本，所以只能这样抢在挂载前上色）。
 * - 未设置或存储值非法 = 跟随系统，此时不写镜像，系统偏好变化即时生效。
 */

export const THEME_STORAGE_KEY = "theme";
export const THEME_MIRROR_KEY = "gt-theme";
export const VALID_THEMES = ["light", "dark"];

/**
 * 根据存储值与系统偏好得出应生效的主题（纯函数）。
 * @param {unknown} stored 存储里的原始值
 * @param {boolean} systemPrefersDark
 * @returns {'light'|'dark'}
 */
export function resolveTheme(stored, systemPrefersDark) {
  if (VALID_THEMES.includes(stored)) return stored;
  return systemPrefersDark ? "dark" : "light";
}

/** 点击主题按钮后的下一个主题（纯函数） */
export function nextTheme(current) {
  return current === "dark" ? "light" : "dark";
}

function systemPrefersDark() {
  try {
    return Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  } catch (error) {
    return false;
  }
}

function paint(theme) {
  document.documentElement.dataset.theme = theme;
}

function syncMirror(stored) {
  try {
    if (VALID_THEMES.includes(stored)) localStorage.setItem(THEME_MIRROR_KEY, stored);
    else localStorage.removeItem(THEME_MIRROR_KEY);
  } catch (error) {
    // 隐私模式等场景下 localStorage 不可用：只影响首帧，挂载后仍以 storage 为准
  }
}

function readMirror() {
  try {
    return localStorage.getItem(THEME_MIRROR_KEY);
  } catch (error) {
    return null;
  }
}

async function readStoredTheme() {
  try {
    const result = await chrome.storage.sync.get([THEME_STORAGE_KEY]);
    return result?.[THEME_STORAGE_KEY] ?? null;
  } catch (error) {
    return null;
  }
}

/**
 * 入口脚本最前面同步调用：用镜像或系统偏好先上色，不等 storage。
 */
export function applyThemeEarly() {
  paint(resolveTheme(readMirror(), systemPrefersDark()));
}

/**
 * 读取真值并上色，之后保持同步：
 * - 跟随系统的用户：系统偏好变化即时生效
 * - 任何界面切换主题（见 toggleTheme）：其他已打开的界面同步
 * @returns {Promise<() => void>} 清理函数，移除监听
 */
export async function initTheme() {
  let stored = await readStoredTheme();

  const repaint = () => {
    paint(resolveTheme(stored, systemPrefersDark()));
    syncMirror(stored);
  };
  repaint();

  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    if (!VALID_THEMES.includes(stored)) paint(resolveTheme(null, systemPrefersDark()));
  };
  media?.addEventListener?.("change", onSystemChange);

  const onStorageChange = (changes, area) => {
    if (area !== "sync" || !changes?.[THEME_STORAGE_KEY]) return;
    stored = changes[THEME_STORAGE_KEY].newValue ?? null;
    repaint();
  };
  chrome.storage.onChanged?.addListener(onStorageChange);

  return () => {
    media?.removeEventListener?.("change", onSystemChange);
    chrome.storage.onChanged?.removeListener(onStorageChange);
  };
}

/**
 * 主题按钮：在亮 / 暗之间切换，并记住这次选择。
 * @returns {Promise<'light'|'dark'>} 切换后的主题
 */
export async function toggleTheme() {
  const next = nextTheme(document.documentElement.dataset.theme);
  try {
    await chrome.storage.sync.set({ [THEME_STORAGE_KEY]: next });
  } catch (error) {
    // 写入失败（配额等）时本次界面仍然切换，只是下次打开不记得
  }
  paint(next);
  syncMirror(next);
  return next;
}
