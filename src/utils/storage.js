/**
 * Translation history helpers. History lives in local storage because it
 * may contain private text; secrets never go through this module.
 */

export async function getTranslationHistory(limit = 50) {
  const { translationHistory = [] } = await chrome.storage.local.get(
    "translationHistory"
  );
  return translationHistory.slice(0, limit);
}

export async function clearTranslationHistory() {
  await chrome.storage.local.set({ translationHistory: [] });
  return [];
}
