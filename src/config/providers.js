/**
 * 预设翻译服务商配置
 * 引擎与模型清单的唯一事实来源；用户可见文案在 i18n.js，这里只放键名。
 *
 * 模型字段（可选）：
 * - thinking：思考参数的构造方式，各厂商写法不同，传错会被接口拒绝。
 *     'disable'         thinking: { type: 'disabled' }（智谱可关模型、DeepSeek）
 *     'force-low'       thinking: { type: 'enabled' } + reasoning_effort: 'low'（强制思考的模型）
 *     'unsupported'     不带思考参数（接口不支持该参数）
 *     'qwen-disable'    enable_thinking: false（硅基流动上的 Qwen3）
 *     缺省              不带思考参数
 * - mt：true 表示翻译专用模型，按厂商官方格式调用，不套通用提示词。
 *
 * 模型 ID 与端点于 2026-11-26 按各厂商官方文档核实。
 */

export const PROVIDER_PRESETS = {
  glm: {
    id: 'glm',
    name: '智谱 GLM',
    description: 'provider.desc.glm',
    url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    models: [
      { id: 'glm-4.7-flash', name: 'GLM-4.7-Flash', thinking: 'disable' },
      { id: 'glm-4-flash-250414', name: 'GLM-4-Flash-250414', thinking: 'unsupported' },
      { id: 'glm-5.3', name: 'GLM-5.3', thinking: 'force-low' },
      { id: 'glm-4.7', name: 'GLM-4.7', thinking: 'disable' }
    ],
    defaultModel: 'glm-4.7-flash',
    apiKeyUrl: 'https://open.bigmodel.cn/',
    apiKeyHelp: 'provider.apiKeyHelp.glm',
    pricing: 'provider.pricing.glm',
    features: ['provider.feature.hasFree', 'provider.feature.multiLang'],
  },

  volcengine: {
    id: 'volcengine',
    name: '火山引擎',
    description: 'provider.desc.volcengine',
    url: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
    models: [
      { id: 'doubao-seed-2-1-lite-260915', name: '豆包 Seed 2.1 Lite' },
      { id: 'doubao-seed-2-1-pro-260915', name: '豆包 Seed 2.1 Pro' },
      { id: 'doubao-seed-2-0-mini-260428', name: '豆包 Seed 2.0 Mini' },
      { id: 'doubao-seed-2-0-lite-260428', name: '豆包 Seed 2.0 Lite' }
    ],
    defaultModel: 'doubao-seed-2-1-lite-260915',
    apiKeyUrl: 'https://console.volcengine.com/ark',
    apiKeyHelp: 'provider.apiKeyHelp.volcengine',
    pricing: 'provider.pricing.volume',
    features: ['provider.feature.doubao', 'provider.feature.longText'],
  },

  siliconflow: {
    id: 'siliconflow',
    name: '硅基流动',
    description: 'provider.desc.siliconflow',
    url: 'https://api.siliconflow.cn/v1/chat/completions',
    models: [
      { id: 'tencent/Hunyuan-MT-7B', name: 'Hunyuan-MT-7B', mt: true },
      { id: 'Qwen/Qwen3-8B', name: 'Qwen3-8B', thinking: 'qwen-disable' },
      { id: 'Qwen/Qwen3-32B', name: 'Qwen3-32B', thinking: 'qwen-disable' },
      { id: 'deepseek-ai/DeepSeek-V3', name: 'DeepSeek-V3' }
    ],
    defaultModel: 'tencent/Hunyuan-MT-7B',
    apiKeyUrl: 'https://siliconflow.cn/',
    apiKeyHelp: 'provider.apiKeyHelp.siliconflow',
    pricing: 'provider.pricing.siliconflow',
    features: ['provider.feature.mtModel', 'provider.feature.openSource'],
  },

  hunyuan: {
    id: 'hunyuan',
    name: '腾讯混元',
    description: 'provider.desc.hunyuan',
    // TokenHub 的 OpenAI 兼容端点；原 hunyuan.tencentcloudapi.com 是签名网关，不接受该路径
    url: 'https://tokenhub.tencentmaas.com/v1/chat/completions',
    models: [
      { id: 'hy-mt3-pro', name: 'Hy-MT3-Pro', mt: true },
      { id: 'hy-mt3-plus', name: 'Hy-MT3-Plus', mt: true },
      { id: 'hy-mt3-lite', name: 'Hy-MT3-Lite', mt: true },
      { id: 'hy4', name: 'Hunyuan 4' }
    ],
    defaultModel: 'hy-mt3-pro',
    apiKeyUrl: 'https://cloud.tencent.com/document/product/1823/132252',
    apiKeyHelp: 'provider.apiKeyHelp.hunyuan',
    pricing: 'provider.pricing.volume',
    features: ['provider.feature.mtModel', 'provider.feature.tencentCloud'],
  },

  tongyi: {
    id: 'tongyi',
    name: '阿里通义',
    description: 'provider.desc.tongyi',
    url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    models: [
      { id: 'qwen-mt-flash', name: 'Qwen-MT-Flash', mt: true },
      { id: 'qwen-mt-plus', name: 'Qwen-MT-Plus', mt: true },
      { id: 'qwen-mt-lite', name: 'Qwen-MT-Lite', mt: true },
      { id: 'qwen4-max', name: 'Qwen4-Max' },
      { id: 'qwen-plus-latest', name: 'Qwen-Plus' },
      { id: 'qwen-flash', name: 'Qwen-Flash' }
    ],
    defaultModel: 'qwen-mt-flash',
    apiKeyUrl: 'https://bailian.console.aliyun.com/',
    apiKeyHelp: 'provider.apiKeyHelp.tongyi',
    pricing: 'provider.pricing.volume',
    features: ['provider.feature.mtModel', 'provider.feature.multiLang'],
  },

  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    description: 'provider.desc.deepseek',
    // 官方写法不带 /v1
    url: 'https://api.deepseek.com/chat/completions',
    models: [
      { id: 'deepseek-flash', name: 'DeepSeek Flash', thinking: 'disable' },
      { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro', thinking: 'disable' }
    ],
    defaultModel: 'deepseek-flash',
    apiKeyUrl: 'https://platform.deepseek.com/',
    apiKeyHelp: 'provider.apiKeyHelp.deepseek',
    pricing: 'provider.pricing.volume',
    features: ['provider.feature.costEffective'],
  },

  google: {
    id: 'google',
    name: '谷歌免费翻译',
    description: 'provider.desc.google',
    url: '',
    models: [
      { id: 'google-free', name: '谷歌免费翻译' }
    ],
    defaultModel: 'google-free',
    apiKeyUrl: '',
    apiKeyHelp: 'provider.apiKeyHelp.google',
    pricing: 'provider.pricing.google',
    features: ['provider.feature.noApiKey'],
    noApiKeyRequired: true,
  },

  transmart: {
    id: 'transmart',
    name: '腾讯交互翻译',
    description: 'provider.desc.transmart',
    url: '',
    models: [
      { id: 'transmart-free', name: '腾讯交互翻译' }
    ],
    defaultModel: 'transmart-free',
    apiKeyUrl: '',
    apiKeyHelp: 'provider.apiKeyHelp.transmart',
    pricing: 'provider.pricing.transmart',
    features: ['provider.feature.noApiKey'],
    noApiKeyRequired: true,
  },

  youdao: {
    id: 'youdao',
    name: '有道免费翻译',
    description: 'provider.desc.youdao',
    url: '',
    models: [
      { id: 'youdao-free', name: '有道免费翻译' }
    ],
    defaultModel: 'youdao-free',
    apiKeyUrl: '',
    apiKeyHelp: 'provider.apiKeyHelp.youdao',
    pricing: 'provider.pricing.youdao',
    features: ['provider.feature.noApiKey'],
    noApiKeyRequired: true,
  },

  bilibili: {
    id: 'bilibili',
    name: '哔哩哔哩翻译',
    description: 'provider.desc.bilibili',
    url: 'https://index-translate.bilibili.com/v1/chat/completions',
    models: [
      { id: 'Index-Translate-9B', name: 'Index-Translate-9B', mt: true },
      { id: 'Index-Translate-2B', name: 'Index-Translate-2B', mt: true },
      { id: 'Index-Translate-35B-A3B', name: 'Index-Translate-35B-A3B', mt: true }
    ],
    defaultModel: 'Index-Translate-9B',
    apiKeyUrl: '',
    apiKeyHelp: 'provider.apiKeyHelp.bilibili',
    pricing: 'provider.pricing.bilibili',
    features: ['provider.feature.noApiKey', 'provider.feature.modelChoice'],
    noApiKeyRequired: true,
  },

  'hunyuan-free': {
    id: 'hunyuan-free',
    name: '腾讯混元翻译',
    description: 'provider.desc.hunyuan-free',
    // 「腾讯混元」是 TokenHub 付费 Key 通道，协议不同，这里是独立的免 Key 引擎
    url: 'https://translate.hunyuan.tencent.com/api/v1/translate',
    models: [
      { id: 'hunyuan-free', name: '腾讯混元翻译', mt: true }
    ],
    defaultModel: 'hunyuan-free',
    apiKeyUrl: '',
    apiKeyHelp: 'provider.apiKeyHelp.hunyuan-free',
    pricing: 'provider.pricing.hunyuan-free',
    features: [
      'provider.feature.noApiKey',
      'provider.feature.mtModel',
      'provider.feature.multiLang'
    ],
    noApiKeyRequired: true,
  },

  microsoft: {
    id: 'microsoft',
    name: '微软免费翻译',
    description: 'provider.desc.microsoft',
    url: '',
    models: [
      { id: 'microsoft-free', name: '微软免费翻译' }
    ],
    defaultModel: 'microsoft-free',
    apiKeyUrl: '',
    apiKeyHelp: 'provider.apiKeyHelp.microsoft',
    pricing: 'provider.pricing.microsoft',
    features: ['provider.feature.noApiKey', 'provider.feature.multiLang'],
    noApiKeyRequired: true,
  },

  custom: {
    id: 'custom',
    name: '自定义API',
    description: 'provider.desc.custom',
    url: '',
    models: [
      { id: 'custom-model', name: '自定义模型' }
    ],
    defaultModel: 'custom-model',
    apiKeyUrl: '',
    apiKeyHelp: 'provider.apiKeyHelp.custom',
    pricing: 'provider.pricing.custom',
    features: ['provider.feature.customConfig', 'provider.feature.openaiCompatible'],
    isCustom: true
  }
};

// 获取提供商配置
export function getProviderConfig(providerId) {
  return PROVIDER_PRESETS[providerId] || null;
}

// 获取所有提供商列表
export function getAllProviders() {
  return Object.values(PROVIDER_PRESETS);
}

// 获取推荐提供商（免费高速排前列，中国大陆用户友好）
export function getRecommendedProviders() {
  return [
    PROVIDER_PRESETS.bilibili,
    PROVIDER_PRESETS.microsoft,
    PROVIDER_PRESETS.google,
    PROVIDER_PRESETS.transmart,
    PROVIDER_PRESETS["hunyuan-free"],
    PROVIDER_PRESETS.youdao,
    PROVIDER_PRESETS.glm,
    PROVIDER_PRESETS.volcengine,
    PROVIDER_PRESETS.siliconflow,
    PROVIDER_PRESETS.hunyuan,
    PROVIDER_PRESETS.tongyi,
    PROVIDER_PRESETS.deepseek
  ];
}

/**
 * 取某个模型在预设里的声明（思考参数、是否翻译专用）。
 * 自定义服务商填了预置厂商的地址时，按地址归到对应厂商，沿用其模型的声明。
 * @param {string} providerId
 * @param {string} modelId
 * @param {string} [url]
 */
export function getModelSpec(providerId, modelId, url = "") {
  const candidates = [providerId];
  const lowered = String(url || "").toLowerCase();
  if (lowered.includes("open.bigmodel.cn")) candidates.push("glm");
  if (lowered.includes("api.deepseek.com")) candidates.push("deepseek");
  if (lowered.includes("api.siliconflow.cn")) candidates.push("siliconflow");
  for (const id of candidates) {
    const model = PROVIDER_PRESETS[id]?.models?.find((m) => m.id === modelId);
    if (model) return model;
  }
  return null;
}

// 创建API配置模板。名称不落库：界面显示时按当前语言取 provider.name.*，避免把中文写进配置。
export function createApiConfig(providerId, apiKey, model = null) {
  const provider = getProviderConfig(providerId);
  if (!provider) {
    throw new Error(`未知的提供商: ${providerId}`);
  }

  return {
    id: `${providerId}_${Date.now()}`,
    name: "",
    provider: providerId,
    url: provider.url,
    apiKey: apiKey,
    model: model || provider.defaultModel,
    headers: {},
    createdAt: Date.now(),
    lastUsed: null
  };
}
