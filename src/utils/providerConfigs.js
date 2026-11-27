/**
 * 从配置列表里挑出某个厂商当前生效的那条：先找正在使用的，再找存储里选中的，最后取第一条。
 *
 * list 可以是刚从存储读出的全量列表：这里会先收窄到该厂商再找。
 * 不收窄的话会命中「当前正在用的另一个引擎」，把本该写给目标引擎的改动写到它身上。
 *
 * @param {object[]} list 配置列表，可含其他厂商
 * @param {string} providerId 厂商 id
 * @param {string[]} preferredIds 按优先级排列的候选配置 id
 * @returns {string} 配置 id；该厂商没有配置时返回空串
 */
export function pickActiveConfigId(list, providerId, preferredIds = []) {
  const candidates = (list || []).filter((api) => api.provider === providerId);
  if (!candidates.length) return "";
  for (const id of preferredIds) {
    const hit = candidates.find((api) => api.id === id);
    if (hit) return hit.id;
  }
  return candidates[0].id;
}
