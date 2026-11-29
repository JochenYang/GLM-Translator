// 国际化支持 - 完整的多语言系统
// 支持中英文切换，包含115个翻译键

import { allLanguages } from '../common/languages.js';

// 翻译资源
const translations = {
  zh: {
    // 通用翻译
    'common.ok': '确定',
    'common.cancel': '取消',
    'common.save': '保存',
    'common.close': '关闭',
    'common.loading': '加载中...',
    'common.error': '错误',
    'common.success': '成功',
    'common.warning': '警告',
    'common.confirm': '确认',
    'common.delete': '删除',
    'common.edit': '编辑',
    'common.reset': '重置',
    'common.test': '测试',
    'common.select': '选择',
    'common.show': '显示',
    'common.hide': '隐藏',
    'common.name': '名称',
    'common.description': '描述',

    // 设置页面
    'settings.title': 'GLM Translator 设置',
    'settings.version': '版本',
    'settings.providerConfig': '翻译服务配置',
    'settings.generalSettings': '通用设置',
    'settings.about': '关于',

    // 语言设置
    'settings.language.title': '语言设置',
    'settings.language.defaultSource': '默认源语言',
    'settings.language.defaultTarget': '默认目标语言',
    'settings.language.autoDetection': '智能语言检测',
    'settings.language.confidenceThreshold': '置信度阈值',
    'settings.language.languagePairMapping': '语言对映射',
    'settings.language.smartTargetSelection': '智能目标语言选择',
    'settings.language.languageCode': '语言代码',
    'settings.language.targetLanguage': '目标语言',
    'settings.language.addMapping': '添加映射',
    'settings.language.removeMapping': '删除映射',

    // 划词翻译设置
    'settings.selection.title': '划词翻译设置',
    'settings.selection.enable': '启用划词翻译',
    'settings.selection.triggerMethod': '触发方式',
    'settings.selection.showIcon': '显示翻译图标',
    'settings.selection.instantTranslate': '立即翻译',
    'settings.selection.minChars': '最短选中字符数',
    'settings.selection.minCharsHint': '短于该长度的选中不会触发划词翻译',
    'settings.selection.charsUnit': '字符',
    'settings.generalDesc': '语言、划词翻译、翻译风格与历史',
    'settings.selection.blacklist': '划词黑名单域名',
    'settings.selection.blacklistHint': '匹配该域名及其子域名时禁用划词翻译',
    'settings.selection.blacklistPlaceholder': '每行一个域名，例如：\ngithub.com\ndocs.google.com',
    'settings.tab.history': '翻译历史',
    'settings.history.clear': '清空历史',
    'settings.history.empty': '暂无翻译历史',
    'settings.history.clearConfirm': '确定清空全部翻译历史？',
    'settings.history.cleared': '历史已清空',
    'settings.history.enable': '保存翻译历史',
    'settings.history.desc': '历史只保存在本机；关闭后不再记录新内容，已有记录可在「翻译历史」页清空',
    'settings.history.clearFailed': '清空历史失败',
    'settings.history.pageDesc': '只保存在本机，可随时清空',
    'settings.history.confirmText': '清空后无法恢复。',
    'settings.history.count': '{n} 条记录',
    'settings.history.expand': '展开',
    'settings.history.collapse': '收起',
    'settings.interfaceLanguage': '界面语言',
    'settings.tabsLabel': '设置分区',

    // 翻译风格（仅影响 AI 引擎的提示词）
    'settings.style.title': '翻译风格',
    'settings.style.faithful': '忠实（按原文语气）',
    'settings.style.colloquial': '口语化（日常聊天）',
    'settings.style.desc': '仅影响 AI 引擎；忠实模式不会添加原文没有的语气',
    'settings.style.faithfulTitle': '忠实',
    'settings.style.faithfulDesc': '按原文语气',
    'settings.style.colloquialTitle': '口语化',
    'settings.style.colloquialDesc': '日常聊天',

    // 主题按钮：说明点击后会切到哪个主题
    'settings.theme.toDark': '切换到暗色主题',
    'settings.theme.toLight': '切换到亮色主题',

    'settings.saved': '设置已保存',
    'settings.saveFailed': '保存失败',

    // 翻译相关
    'translate.selectProvider': '选择翻译服务商',
    'translate.selectProviderDesc': '选择您要使用的AI翻译服务提供商',
    'translate.apiConfig': 'API配置',
    'translate.apiConfigDesc': '配置所选服务商的API密钥和模型',
    'translate.apiKey': 'API Key',
    'translate.apiKeyRequired': '必填',
    'translate.apiKeyHelp': '获取API Key',
    'translate.apiUrl': '接口地址（Base URL）',
    'translate.modelSelection': '模型选择',
    'translate.availableModels': '可用模型',
    'translate.customModel': '使用自定义模型...',
    'translate.testing': '测试中...',
    'translate.testConnection': '测试连接',
    'translate.saveConfig': '保存配置',
    'translate.configStatus': '当前配置状态',
    'translate.provider': '服务商',
    'translate.url': 'API地址',
    'translate.model': '模型',
    'translate.apiKeySet': '已设置',
    'translate.notSet': '未设置',
    'translate.setupGuide': '设置指南',
    'translate.saveSuccess': '配置保存成功！',
    'translate.connectionSuccess': '连接成功！翻译测试通过',
    'translate.connectionFailed': '连接失败',
    'translate.exampleModel': '例如',

    // 语言选项
    'lang.auto': '自动检测',
    'lang.common': '常用语言',
    'lang.all': '所有语言',
    'lang.chinese': '中文',
    'lang.english': 'English',

    // 弹窗里的下拉分组标题
    'menu.free': '免配置',
    'menu.key': '需要 API Key',
    'menu.models': '选择模型',
    'menu.add': '添加服务商',

    // 扩展信息
    'about.title': 'GLM Translator',
    'about.subtitle': '简洁高效的AI翻译扩展',
    'about.aiServices': '多种AI翻译服务支持',
    'about.sensitiveHandling': '智能敏感内容处理',
    'about.shortcuts': '快捷键和划词翻译',
    'about.interface': '简洁现代的界面设计',
    'about.features.title': '功能特性',
    'about.shortcutsTitle': '快捷键',
    'about.shortcut.open': '打开翻译工具',
    'about.shortcut.translate': '翻译选中文本',
    'about.platform': 'Chrome · Manifest V3',
    'about.copyright': '© {year} GLM Translator. 让翻译更简单，让阅读无国界。',
    'about.privacy.title': '隐私与数据',
    'about.privacy.keys': 'API 密钥仅保存在本机扩展本地存储，不会写入浏览器同步存储。',
    'about.privacy.requests': '翻译请求仅发送至您选择的服务商域名（或自定义 API 地址）。',
    'about.privacy.history': '翻译历史保存在本机，可随时清空。',
    'about.privacy.microsoft': '微软免费翻译基于公开 Edge 翻译接口，非官方订阅，可能随时失效。',
    'about.privacy.bilibili': '哔哩哔哩翻译使用 Index-Translate 公开接口，非官方订阅，可能随时失效。',
    'about.privacy.hunyuan-free': '腾讯混元翻译使用腾讯「Hy 翻译」扩展的公开网页接口，以匿名设备标识登录（每次会话随机生成、不落盘），非官方接口，可能随时失效。',

    // 提供商相关
    'provider.showAll': '显示所有服务商',
    'provider.showRecommended': '显示推荐服务商',
    'provider.customApi': '自定义API',
    'provider.customApiDesc': '配置兼容OpenAI格式的自定义翻译API',
    'provider.config': '配置',
    'provider.selected': '已选择',
    'provider.inUse': '使用中',
    'provider.notConfigured': '未配置',
    'provider.configured': '已配置',
    'provider.apiUrlDesc': '例如 https://api.example.com/v1（兼容 OpenAI 格式）',
    'provider.modelPlaceholder': '按接口文档填写模型 ID',
    'provider.modelDesc': '请输入您要使用的模型名称',
    'provider.customModelNamePlaceholder': '按服务商文档填写模型 ID',
    'provider.modelIdHint': '模型 ID 区分大小写，以服务商文档或控制台的模型列表为准；填错会返回「模型不存在」',
    'popup.charCount': '字数',
    'provider.currentModel': '当前模型：{model}',
    'provider.testing': '测试中...',
    'provider.testBtn': '测试连接',
    'provider.saveConfig': '保存配置',
    'provider.configStatus': '当前配置状态',
    'provider.savedConfigs': '已保存的配置',
    'provider.noSavedConfigs': '暂无已保存的配置',
    'provider.savedBadge': '已保存',
    'provider.useNow': '设为使用中',
    'provider.keyStorageHint': '密钥只保存在本机，不会同步到其他设备',
    'provider.provider': '服务商',
    'provider.url': '接口地址',
    'provider.model': '模型',
    'provider.apiKey': 'API Key',
    'provider.apiKeySet': '已设置',
    'provider.notSet': '未设置',
    'provider.setupGuide': '设置指南',
    'provider.setupGuide.glm.step1': '访问 https://open.bigmodel.cn/',
    'provider.setupGuide.glm.step2': '注册并登录账号',
    'provider.setupGuide.glm.step3': '在控制台创建API Key',
    'provider.setupGuide.glm.step4': '复制API Key到配置中',
    'provider.setupGuide.volcengine.step1': '访问 https://console.volcengine.com/ark 并开通火山方舟',
    'provider.setupGuide.volcengine.step2': '在 API Key 管理中创建 API Key',
    'provider.setupGuide.volcengine.step3': '模型名称直接填模型 ID，无需创建推理接入点',
    'provider.setupGuide.volcengine.step4': '把 API Key 填到本扩展的配置中',
    'provider.setupGuide.siliconflow.step1': '访问 https://siliconflow.cn/',
    'provider.setupGuide.siliconflow.step2': '注册并登录账号',
    'provider.setupGuide.siliconflow.step3': '在API管理中创建密钥',
    'provider.setupGuide.siliconflow.step4': '复制API Key到配置中',
    'provider.setupGuide.hunyuan.step1': '开通腾讯云 TokenHub 服务（原混元平台已停止新购）',
    'provider.setupGuide.hunyuan.step2': '在 TokenHub 控制台启用模型并创建 API Key',
    'provider.setupGuide.hunyuan.step3': '把 API Key 填到本扩展的配置中',
    'provider.setupGuide.hunyuan.step4': '默认模型为翻译专用的 Hy-MT3-Pro',
    'provider.setupGuide.tongyi.step1': '访问 https://bailian.console.aliyun.com/',
    'provider.setupGuide.tongyi.step2': '开通通义千问服务',
    'provider.setupGuide.tongyi.step3': '创建API Key',
    'provider.setupGuide.tongyi.step4': '配置到插件中',
    'provider.setupGuide.deepseek.step1': '访问 https://platform.deepseek.com/',
    'provider.setupGuide.deepseek.step2': '注册并登录账号',
    'provider.setupGuide.deepseek.step3': '在API Keys中创建密钥',
    'provider.setupGuide.deepseek.step4': '复制API Key到配置中',
    'provider.setupGuide.custom.step1': '准备兼容OpenAI格式的API服务',
    'provider.setupGuide.custom.step2': '获取API地址和密钥',
    'provider.setupGuide.custom.step3': '在下方配置API URL和模型名称',
    'provider.setupGuide.custom.step4': '测试连接确保配置正确',
    'provider.saveSuccess': '配置保存成功！',
    'provider.enterApiKey': '请填写完整的API Key',
    'provider.enterCustomConfig': '请填写完整的自定义API配置',
    'provider.enterCustomModel': '请输入自定义模型名称',
    'provider.connectionSuccess': '连接成功！翻译测试通过',
    'provider.connectionFailed': '连接失败: {error}',
    'provider.exampleModel': '例如：{examples}',
    'provider.modelExample': '请输入完整的模型名称',
    'provider.youdaoFree': '有道免费翻译（无需 API Key）',
    'provider.youdaoFreeDesc': '基于有道词典引擎，开箱即用，自动识别语言',
    'provider.freeEngine': '免费翻译引擎（无需 API Key）',
    'provider.freeEngineDesc': '开箱即用，自动识别语言',
    'provider.todayUsed': '今日已用',
    // 配置状态与地址校验提示（不影响 provider.name/model/desc 等模型段）
    'provider.unsavedHint': '已选中，保存配置后生效',
    'provider.needsKeyAgain': '此引擎的密钥只保存在原设备，请重新输入',
    'provider.urlInsecure': '非 https 地址会明文传输 API Key，仅建议用于本机开发',
    'provider.urlInvalid': 'API 地址格式不正确',
    'provider.deleted': '配置已删除',
    'provider.unofficial': '非官方接口，可能随时失效',
    'provider.deleteConfirm': '确定删除这个配置吗？',
    'provider.deleteFailed': '删除配置失败',
    'provider.deletedSwitched': '配置已删除，已切换到 {name}',
    'provider.permissionDenied': '未授予该 API 域名的访问权限，请求没有发出',
    'provider.apiKeyPlaceholder': '请输入 API Key',
    // 后台消息链路的恢复提示（popup 与划词弹窗共用）
    'error.contextInvalidated': '扩展上下文已失效，请刷新页面后重试',
    'error.workerLoadFailed': '扩展后台脚本加载失败，请在 chrome://extensions 重新加载扩展后重试',
    'error.workerUnavailable': '扩展后台服务未启动，请在 chrome://extensions 重新加载扩展后重试',
    'error.serviceNotReady': '翻译服务暂未就绪（{message}），请稍后重试或刷新页面',
    'error.unknown': '未知错误',
    'provider.name.glm': '智谱 GLM',
    'provider.name.google': '谷歌免费翻译',
    'provider.name.transmart': '腾讯交互翻译',
    'provider.name.hunyuan-free': '腾讯混元翻译',
    'provider.name.youdao': '有道免费翻译',
    'provider.name.bilibili': '哔哩哔哩翻译',
    'provider.name.microsoft': '微软免费翻译',
    'provider.name.volcengine': '火山引擎',
    'provider.name.siliconflow': '硅基流动',
    'provider.name.hunyuan': '腾讯混元',
    'provider.name.tongyi': '阿里通义',
    'provider.name.deepseek': 'DeepSeek',
    'provider.name.custom': '自定义API',
    'provider.desc.google': '基于谷歌翻译网页接口，无需配置',
    'provider.pricing.google': '无需付费',
    'provider.apiKeyHelp.google': '无需 API Key，选择即可使用',
    'provider.setupGuide.google.step1': '选择"谷歌免费翻译"即可使用',
    'provider.setupGuide.google.step2': '无需任何 API Key 或配置',
    'provider.setupGuide.google.step3': '基于谷歌翻译网页接口，自动识别语言',
    'provider.setupGuide.google.step4': '非官方接口，可能随时失效',
    'provider.desc.transmart': '基于腾讯 TranSmart 网页接口，无需配置',
    'provider.pricing.transmart': '无需付费',
    'provider.apiKeyHelp.transmart': '无需 API Key，选择即可使用',
    'provider.setupGuide.transmart.step1': '选择"腾讯交互翻译"即可使用',
    'provider.setupGuide.transmart.step2': '无需任何 API Key 或配置',
    'provider.setupGuide.transmart.step3': '基于腾讯 TranSmart 网页接口，自动识别语言',
    'provider.setupGuide.transmart.step4': '非官方接口，可能随时失效',
    'provider.desc.youdao': '基于有道词典网页接口，适合中英短语，长句与日文质量有限',
    'provider.pricing.youdao': '无需付费',
    'provider.apiKeyHelp.youdao': '无需 API Key，选择即可使用',
    'provider.desc.microsoft': '基于微软 Edge 翻译接口，无需配置',
    'provider.pricing.microsoft': '无需付费',
    'provider.apiKeyHelp.microsoft': '无需 API Key，选择即可使用',
    'provider.setupGuide.microsoft.step1': '选择"微软免费翻译"即可使用',
    'provider.setupGuide.microsoft.step2': '无需任何 API Key 或配置',
    'provider.setupGuide.microsoft.step3': '基于微软 Edge 翻译接口，自动识别语言',
    'provider.setupGuide.microsoft.step4': '非官方接口，可能随时失效',
    'provider.setupGuide.youdao.step1': '选择"有道免费翻译"即可使用',
    'provider.setupGuide.youdao.step2': '无需任何 API Key 或配置',
    'provider.setupGuide.youdao.step3': '基于有道词典网页接口，自动识别语言',
    'provider.setupGuide.youdao.step4': '长句或日文建议改用微软、哔哩哔哩等引擎',
    'provider.desc.bilibili': '哔哩哔哩开源翻译模型 Index-Translate，无需 Key，可选 9B / 2B / 35B',
    'provider.pricing.bilibili': '无需付费',
    'provider.apiKeyHelp.bilibili': '无需 API Key，选择即可使用',
    'provider.setupGuide.bilibili.step1': '选择"哔哩哔哩翻译"即可使用',
    'provider.setupGuide.bilibili.step2': '无需任何 API Key 或配置',
    'provider.setupGuide.bilibili.step3': '可选 9B、2B、35B-A3B 三种模型',
    'provider.setupGuide.bilibili.step4': '非官方接口，没有稳定性保证，可能失效',
    'provider.desc.hunyuan-free': '腾讯混元翻译网页接口，无需 Key，流式返回，支持繁体中文',
    'provider.pricing.hunyuan-free': '无需付费',
    'provider.apiKeyHelp.hunyuan-free': '无需 API Key，选择即可使用',
    'provider.setupGuide.hunyuan-free.step1': '选择"腾讯混元翻译"即可使用',
    'provider.setupGuide.hunyuan-free.step2': '无需任何 API Key 或配置，使用匿名设备标识登录（每次会话随机生成、不落盘）',
    'provider.setupGuide.hunyuan-free.step3': '基于腾讯混元翻译网页接口，自动识别语言',
    'provider.setupGuide.hunyuan-free.step4': '非官方接口，未经腾讯授权，可能变更或限流',
    'provider.model.hunyuan-free': '腾讯混元翻译',
    'provider.model.hunyuan-free.desc': '腾讯混元翻译专用模型，通过网页接口免 Key 调用',

    'provider.desc.glm': '智谱 GLM 系列模型，含免费模型',
    'provider.desc.volcengine': '字节跳动豆包系列模型',
    'provider.desc.siliconflow': '托管多家开源模型，含翻译专用模型',
    'provider.desc.hunyuan': '腾讯混元翻译专用模型与通用模型（TokenHub）',
    'provider.desc.tongyi': '阿里云通义千问翻译与通用模型',
    'provider.desc.deepseek': 'DeepSeek 对话模型',
    'provider.desc.custom': '配置兼容OpenAI格式的自定义翻译API',
    'provider.pricing.glm': '含免费模型',
    'provider.pricing.siliconflow': '部分模型免费',
    'provider.pricing.volume': '按量计费',
    'provider.pricing.custom': '根据服务商而定',
    'provider.feature.noApiKey': '无需 API Key',
    'provider.feature.mtModel': '翻译专用模型',
    'provider.feature.hasFree': '有免费模型',
    'provider.feature.multiLang': '多语言支持',
    'provider.feature.doubao': '豆包模型',
    'provider.feature.longText': '长文本支持',
    'provider.feature.openSource': '开源模型',
    'provider.feature.modelChoice': '多模型选择',
    'provider.feature.tencentCloud': '腾讯云服务',
    'provider.feature.costEffective': '价格较低',
    'provider.feature.customConfig': '自定义配置',
    'provider.feature.openaiCompatible': '兼容OpenAI格式',

    // 模型名称和描述
    'provider.model.glm-4.7-flash': 'GLM-4.7-Flash (推荐)',
    'provider.model.glm-4.7-flash.desc': '官方免费模型，适合翻译，可关闭思考',
    'provider.model.glm-4-flash-250414': 'GLM-4-Flash-250414',
    'provider.model.glm-4-flash-250414.desc': '官方免费快照版，响应快，不支持思考参数',
    'provider.model.glm-5.3': 'GLM-5.3',
    'provider.model.glm-5.3.desc': '旗舰模型，强制开启思考，速度较慢',
    'provider.model.glm-4.7': 'GLM-4.7',
    'provider.model.glm-4.7.desc': '上一代标准版，可关闭思考',
    'provider.model.glm-4.5-flash': 'GLM-4.5-Flash',
    'provider.model.glm-4.5-flash.desc': '已下线的旧免费模型',

    'provider.model.doubao-seed-2-1-lite-260915': '豆包 Seed 2.1 Lite (推荐)',
    'provider.model.doubao-seed-2-1-lite-260915.desc': '当前一代轻量模型，速度快、价格低',
    'provider.model.doubao-seed-2-1-pro-260915': '豆包 Seed 2.1 Pro',
    'provider.model.doubao-seed-2-1-pro-260915.desc': '当前一代旗舰，质量更高',
    'provider.model.doubao-seed-2-0-mini-260428': '豆包 Seed 2.0 Mini',
    'provider.model.doubao-seed-2-0-mini-260428.desc': '长期支持版，价格最低',
    'provider.model.doubao-seed-2-0-lite-260428': '豆包 Seed 2.0 Lite',
    'provider.model.doubao-seed-2-0-lite-260428.desc': '长期支持版',

    'provider.model.tencent/Hunyuan-MT-7B': 'Hunyuan-MT-7B (推荐)',
    'provider.model.tencent/Hunyuan-MT-7B.desc': '腾讯混元翻译专用模型，平台标注免费',
    'provider.model.Qwen/Qwen3-8B': 'Qwen3-8B',
    'provider.model.Qwen/Qwen3-8B.desc': '通义千问通用模型',
    'provider.model.Qwen/Qwen3-32B': 'Qwen3-32B',
    'provider.model.Qwen/Qwen3-32B.desc': '通义千问通用模型，尺寸更大',
    'provider.model.deepseek-ai/DeepSeek-V3': 'DeepSeek-V3',
    'provider.model.deepseek-ai/DeepSeek-V3.desc': 'DeepSeek 上一代通用模型',

    'provider.model.hy-mt3-pro': 'Hy-MT3-Pro (推荐)',
    'provider.model.hy-mt3-pro.desc': '混元翻译专用模型，30B-A3B',
    'provider.model.hy-mt3-plus': 'Hy-MT3-Plus',
    'provider.model.hy-mt3-plus.desc': '混元翻译专用模型，7B',
    'provider.model.hy-mt3-lite': 'Hy-MT3-Lite',
    'provider.model.hy-mt3-lite.desc': '混元翻译专用模型，1.8B，价格最低',
    'provider.model.hy4': 'Hunyuan 4',
    'provider.model.hy4.desc': '混元通用旗舰模型，默认开启思考',

    'provider.model.qwen-mt-flash': 'Qwen-MT-Flash (推荐)',
    'provider.model.qwen-mt-flash.desc': '官方定位通用首选的翻译模型，支持 92 种语言',
    'provider.model.qwen-mt-plus': 'Qwen-MT-Plus',
    'provider.model.qwen-mt-plus.desc': '翻译质量更高，适合专业文献',
    'provider.model.qwen-mt-lite': 'Qwen-MT-Lite',
    'provider.model.qwen-mt-lite.desc': '低延迟翻译模型，支持 31 种语言',
    'provider.model.qwen4-max': 'Qwen4-Max',
    'provider.model.qwen4-max.desc': '通义千问旗舰通用模型',
    'provider.model.qwen-plus-latest': 'Qwen-Plus',
    'provider.model.qwen-plus-latest.desc': '通义千问通用模型',
    'provider.model.qwen-flash': 'Qwen-Flash',
    'provider.model.qwen-flash.desc': '通义千问通用模型，速度快',

    'provider.model.deepseek-flash': 'DeepSeek Flash (推荐)',
    'provider.model.deepseek-flash.desc': '当前一代模型，请求时已关闭思考',
    'provider.model.deepseek-v4-pro': 'DeepSeek V4 Pro',
    'provider.model.deepseek-v4-pro.desc': '定价更高的一档',

    'provider.model.google-free': '谷歌免费翻译',
    'provider.model.google-free.desc': '基于谷歌翻译网页接口，开箱即用',
    'provider.model.transmart-free': '腾讯交互翻译',
    'provider.model.transmart-free.desc': '基于腾讯 TranSmart 网页接口',
    'provider.model.microsoft-free': '微软免费翻译',
    'provider.model.microsoft-free.desc': '无需配置，开箱即用',
    'provider.model.youdao-free': '有道免费翻译',
    'provider.model.youdao-free.desc': '无需配置，开箱即用',
    'provider.model.Index-Translate-9B': 'Index-Translate-9B (推荐)',
    'provider.model.Index-Translate-9B.desc': '速度与质量均衡',
    'provider.model.Index-Translate-2B': 'Index-Translate-2B',
    'provider.model.Index-Translate-2B.desc': '速度最快，质量较低',
    'provider.model.Index-Translate-35B-A3B': 'Index-Translate-35B-A3B（预览）',
    'provider.model.Index-Translate-35B-A3B.desc': '官方标注为预览版，速度较慢',
    'provider.model.custom-model': '自定义模型...',
    'provider.model.custom-model.desc': '请在下方输入模型名称',
    'provider.apiKeyHelp.glm': '访问智谱AI开放平台创建 API Key',
    'provider.apiKeyHelp.volcengine': '访问火山方舟控制台创建 API Key',
    'provider.apiKeyHelp.siliconflow': '访问硅基流动平台创建 API Key',
    'provider.apiKeyHelp.hunyuan': '开通腾讯云 TokenHub 服务并创建 API Key',
    'provider.apiKeyHelp.tongyi': '访问阿里云百炼平台创建 API Key',
    'provider.apiKeyHelp.deepseek': '访问 DeepSeek 平台创建 API Key',
    'provider.apiKeyHelp.custom': '请输入您的自定义API地址和密钥',

    // 划词弹窗
    'selection.original': '原文',
    'selection.translation': '译文',
    'selection.copy': '复制',
    'selection.swap': '交换语言',
    'selection.close': '关闭',
    'selection.noSelection': '没有选中文本',
    'selection.blacklisted': '当前站点已在划词黑名单中',

    // Popup相关
    'popup.switchLanguages': '切换语言',
    'popup.settings': '设置',
    'popup.inputPlaceholder': '输入后按 Enter 翻译，或直接粘贴截图',
    'popup.emptyResult': '译文会显示在这里',
    'popup.sourceLabel': '原文',
    'popup.resultLabel': '译文',
    'popup.resultFor': '译为',
    'popup.pasteHint': 'Ctrl+V 粘贴截图，或把图片拖到这里',
    'popup.pickImage': '选择图片',
    'popup.clearImage': '清除',
    'popup.imageNote': '图片文字由哔哩哔哩 Index-Translate 翻译',
    'popup.copyTranslation': '复制译文',
    'popup.translating': '翻译中...',
    'popup.engineLabel': '引擎',
    'popup.engineNeedsConfig': '该引擎需要先在设置中配置',
    'popup.engineSwitchFailed': '引擎切换失败',
    'popup.copySuccess': '复制成功！',
    // 状态与操作文案：状态判断用状态字段，不比较这些字符串
    'popup.status.translatingChunks': '正在翻译 {current}/{total} 段…',
    'popup.status.cancelled': '翻译已取消',
    'popup.status.detected': '检测：{lang}',
    'popup.sourceLanguage': '源语言',
    'popup.targetLanguage': '目标语言',
    'popup.sourceLanguageInline': '源语言：',
    'popup.targetLanguageInline': '目标语言：',
    'popup.copyFailed': '复制失败',
    'popup.imageReadFailed': '图片读取失败',
    'popup.imageTooLarge': '图片太大，压缩后仍超出上限，请截取更小的区域',
    'popup.cancel': '取消',
    'popup.retry': '重试',
    'popup.reloadExtension': '重新加载扩展',
    'popup.copySource': '复制原文',
    'popup.goToSettings': '去设置',
    'popup.imageEngineFixed': '图片翻译固定由哔哩哔哩翻译提供，不受上方引擎影响',
    'popup.translationFailed': '翻译失败',
    'popup.translationFailedUnknown': '翻译失败：未知错误',
    'popup.contentError': '翻译服务遇到了问题，请尝试修改文本内容后重新翻译。',
    'popup.unknownError': '未知错误',
  },

  en: {
    // Common translations
    'common.ok': 'OK',
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.close': 'Close',
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.warning': 'Warning',
    'common.confirm': 'Confirm',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.reset': 'Reset',
    'common.test': 'Test',
    'common.select': 'Select',
    'common.show': 'Show',
    'common.hide': 'Hide',
    'common.name': 'Name',
    'common.description': 'Description',

    // Settings page
    'settings.title': 'GLM Translator Settings',
    'settings.version': 'Version',
    'settings.providerConfig': 'Translation Service Configuration',
    'settings.generalSettings': 'General Settings',
    'settings.about': 'About',

    // Language settings
    'settings.language.title': 'Language Settings',
    'settings.language.defaultSource': 'Default Source Language',
    'settings.language.defaultTarget': 'Default Target Language',
    'settings.language.autoDetection': 'Smart Language Detection',
    'settings.language.confidenceThreshold': 'Confidence Threshold',
    'settings.language.languagePairMapping': 'Language Pair Mapping',
    'settings.language.smartTargetSelection': 'Smart Target Language Selection',
    'settings.language.languageCode': 'Language Code',
    'settings.language.targetLanguage': 'Target Language',
    'settings.language.addMapping': 'Add Mapping',
    'settings.language.removeMapping': 'Remove Mapping',

    // Selection translation settings
    'settings.selection.title': 'Selection Translation Settings',
    'settings.selection.enable': 'Enable Selection Translation',
    'settings.selection.triggerMethod': 'Trigger Method',
    'settings.selection.showIcon': 'Show Translation Icon',
    'settings.selection.instantTranslate': 'Instant Translate',
    'settings.selection.minChars': 'Minimum selection length',
    'settings.selection.minCharsHint': 'Selections shorter than this will not trigger translation',
    'settings.selection.charsUnit': 'chars',
    'settings.generalDesc': 'Language, selection translation, translation style and history',
    'settings.selection.blacklist': 'Selection blacklist domains',
    'settings.selection.blacklistHint': 'Translation on matching domains (and subdomains) is disabled',
    'settings.selection.blacklistPlaceholder': 'One domain per line, e.g.:\ngithub.com\ndocs.google.com',
    'settings.tab.history': 'Translation History',
    'settings.history.clear': 'Clear history',
    'settings.history.empty': 'No translation history yet',
    'settings.history.clearConfirm': 'Clear all translation history?',
    'settings.history.cleared': 'History cleared',
    'settings.history.enable': 'Keep translation history',
    'settings.history.desc': 'History stays on this device. Turning this off stops new entries; existing ones can be cleared from the Translation History tab.',
    'settings.history.clearFailed': 'Failed to clear history',
    'settings.history.pageDesc': 'Stored on this device only. Clear it anytime.',
    'settings.history.confirmText': 'This cannot be undone.',
    'settings.history.count': '{n} entries',
    'settings.history.expand': 'Expand',
    'settings.history.collapse': 'Collapse',
    'settings.interfaceLanguage': 'Interface language',
    'settings.tabsLabel': 'Settings sections',

    // Translation style (affects AI prompts only)
    'settings.style.title': 'Translation style',
    'settings.style.faithful': 'Faithful (match the source tone)',
    'settings.style.colloquial': 'Conversational (casual chat)',
    'settings.style.desc': 'Applies to AI engines only. Faithful mode never adds tone that isn\'t in the source.',
    'settings.style.faithfulTitle': 'Faithful',
    'settings.style.faithfulDesc': 'Match the source tone',
    'settings.style.colloquialTitle': 'Conversational',
    'settings.style.colloquialDesc': 'Casual chat',

    // Theme button: names the theme a click switches to
    'settings.theme.toDark': 'Switch to dark theme',
    'settings.theme.toLight': 'Switch to light theme',

    'settings.saved': 'Settings saved',
    'settings.saveFailed': 'Save failed',

    // Translation related
    'translate.selectProvider': 'Select Translation Service Provider',
    'translate.selectProviderDesc': 'Select the AI translation service provider you want to use',
    'translate.apiConfig': 'API Configuration',
    'translate.apiConfigDesc': 'Configure API key and model for the selected provider',
    'translate.apiKey': 'API Key',
    'translate.apiKeyRequired': 'Required',
    'translate.apiKeyHelp': 'Get API Key',
    'translate.apiUrl': 'Base URL',
    'translate.modelSelection': 'Model Selection',
    'translate.availableModels': 'Available Models',
    'translate.customModel': 'Use Custom Model...',
    'translate.testing': 'Testing...',
    'translate.testConnection': 'Test Connection',
    'translate.saveConfig': 'Save Configuration',
    'translate.configStatus': 'Current Configuration',
    'translate.provider': 'Provider',
    'translate.url': 'API URL',
    'translate.model': 'Model',
    'translate.apiKeySet': 'Set',
    'translate.notSet': 'Not Set',
    'translate.setupGuide': 'Setup Guide',
    'translate.saveSuccess': 'Configuration saved successfully!',
    'translate.connectionSuccess': 'Connection successful! Translation test passed',
    'translate.connectionFailed': 'Connection failed',
    'translate.exampleModel': 'For example',

    // Language options
    'lang.auto': 'Auto Detect',
    'lang.common': 'Common Languages',
    'lang.all': 'All Languages',
    'lang.chinese': '中文',
    'lang.english': 'English',

    // Dropdown group titles in the popup
    'menu.free': 'Free · no API key',
    'menu.key': 'Requires API Key',
    'menu.models': 'Choose a model',
    'menu.add': 'Add a provider',

    // Extension info
    'about.title': 'GLM Translator',
    'about.subtitle': 'Simple and Efficient AI Translation Extension',
    'about.aiServices': 'Multiple AI Translation Services',
    'about.sensitiveHandling': 'Smart Sensitive Content Handling',
    'about.shortcuts': 'Hotkeys and Selection Translation',
    'about.interface': 'Simple and Modern Interface Design',
    'about.features.title': 'Features',
    'about.shortcutsTitle': 'Keyboard shortcuts',
    'about.shortcut.open': 'Open the translation tool',
    'about.shortcut.translate': 'Translate the selected text',
    'about.platform': 'Chrome · Manifest V3',
    'about.copyright': '© {year} GLM Translator. Making translation simpler, making reading borderless.',
    'about.privacy.title': 'Privacy & Data',
    'about.privacy.keys': 'API keys are stored only in the extension local storage on this device, never in browser sync storage.',
    'about.privacy.requests': 'Translation requests are sent only to the provider domain (or custom API URL) you choose.',
    'about.privacy.history': 'Translation history is stored locally and can be cleared anytime.',
    'about.privacy.microsoft': 'Microsoft free translation is based on the public Edge translation API, not an official subscription, and may stop working anytime.',
    'about.privacy.bilibili': 'Bilibili translation uses the public Index-Translate API. It is not an official subscription and may stop working anytime.',
    'about.privacy.hunyuan-free': 'Tencent Hunyuan translation uses the public web API behind Tencent\'s "Hy Translate" extension with an anonymous device ID (random per session, never stored). It is an unofficial API and may stop working anytime.',

    // Provider related
    'provider.showAll': 'Show All Providers',
    'provider.showRecommended': 'Show Recommended Providers',
    'provider.customApi': 'Custom API',
    'provider.customApiDesc': 'Configure custom translation API compatible with OpenAI format',
    'provider.config': 'Config',
    'provider.selected': 'Selected',
    'provider.inUse': 'In Use',
    'provider.notConfigured': 'Not Configured',
    'provider.configured': 'Configured',
    'provider.apiUrlDesc': 'e.g. https://api.example.com/v1 (OpenAI-compatible)',
    'provider.modelPlaceholder': 'Model ID as listed in the endpoint docs',
    'provider.modelDesc': 'Enter the model name you want to use',
    'provider.customModelNamePlaceholder': 'Model ID as listed by the provider',
    'provider.modelIdHint': "Model IDs are case-sensitive — copy them from the provider's docs or model list; a wrong ID returns a “model not found” error.",
    'popup.charCount': 'Characters',
    'provider.currentModel': 'Current model: {model}',
    'provider.testing': 'Testing...',
    'provider.testBtn': 'Test Connection',
    'provider.saveConfig': 'Save Configuration',
    'provider.configStatus': 'Current Configuration',
    'provider.savedConfigs': 'Saved Configurations',
    'provider.noSavedConfigs': 'No saved configurations',
    'provider.savedBadge': 'Saved',
    'provider.useNow': 'Use this engine',
    'provider.keyStorageHint': 'The key stays on this device and is never synced.',
    'provider.provider': 'Provider:',
    'provider.url': 'Base URL:',
    'provider.model': 'Model:',
    'provider.apiKey': 'API Key:',
    'provider.apiKeySet': 'Set',
    'provider.notSet': 'Not Set',
    'provider.setupGuide': 'Setup Guide',
    'provider.setupGuide.glm.step1': 'Visit https://open.bigmodel.cn/',
    'provider.setupGuide.glm.step2': 'Register and login to your account',
    'provider.setupGuide.glm.step3': 'Create an API Key in the console',
    'provider.setupGuide.glm.step4': 'Copy API Key to configuration',
    'provider.setupGuide.volcengine.step1': 'Visit https://console.volcengine.com/ark and enable Volcano Ark',
    'provider.setupGuide.volcengine.step2': 'Create an API Key under API Key management',
    'provider.setupGuide.volcengine.step3': 'Enter the model ID directly as the model name; no inference endpoint needed',
    'provider.setupGuide.volcengine.step4': 'Paste the API Key into this extension',
    'provider.setupGuide.siliconflow.step1': 'Visit https://siliconflow.cn/',
    'provider.setupGuide.siliconflow.step2': 'Register and login to your account',
    'provider.setupGuide.siliconflow.step3': 'Create a key in API management',
    'provider.setupGuide.siliconflow.step4': 'Copy API Key to configuration',
    'provider.setupGuide.hunyuan.step1': 'Enable Tencent Cloud TokenHub (the original Hunyuan platform no longer accepts new purchases)',
    'provider.setupGuide.hunyuan.step2': 'Enable models in the TokenHub console and create an API Key',
    'provider.setupGuide.hunyuan.step3': 'Paste the API Key into this extension',
    'provider.setupGuide.hunyuan.step4': 'The default model is Hy-MT3-Pro, dedicated to translation',
    'provider.setupGuide.tongyi.step1': 'Visit https://bailian.console.aliyun.com/',
    'provider.setupGuide.tongyi.step2': 'Enable Qwen service',
    'provider.setupGuide.tongyi.step3': 'Create an API Key',
    'provider.setupGuide.tongyi.step4': 'Configure in the extension',
    'provider.setupGuide.deepseek.step1': 'Visit https://platform.deepseek.com/',
    'provider.setupGuide.deepseek.step2': 'Register and login to your account',
    'provider.setupGuide.deepseek.step3': 'Create a key in API Keys',
    'provider.setupGuide.deepseek.step4': 'Copy API Key to configuration',
    'provider.setupGuide.custom.step1': 'Prepare OpenAI-compatible API service',
    'provider.setupGuide.custom.step2': 'Get API URL and credentials',
    'provider.setupGuide.custom.step3': 'Configure API URL and model name below',
    'provider.setupGuide.custom.step4': 'Test connection to ensure correct configuration',
    'provider.saveSuccess': 'Configuration saved successfully!',
    'provider.enterApiKey': 'Please enter complete API Key',
    'provider.enterCustomConfig': 'Please complete custom API configuration',
    'provider.enterCustomModel': 'Please enter custom model name',
    'provider.connectionSuccess': 'Connection successful! Translation test passed',
    'provider.connectionFailed': 'Connection failed: {error}',
    'provider.exampleModel': 'Example: {examples}',
    'provider.modelExample': 'Please enter complete model name',
    'provider.youdaoFree': 'Youdao Free Translation (No API Key)',
    'provider.youdaoFreeDesc': 'Powered by Youdao Dict engine. Ready to use with auto language detection.',
    'provider.freeEngine': 'Free translation engine (No API Key)',
    'provider.freeEngineDesc': 'Ready to use with auto language detection',
    'provider.todayUsed': 'Used today',
    // Configuration status / URL validation hints (model sections are owned elsewhere)
    'provider.unsavedHint': 'Selected — save to apply',
    'provider.needsKeyAgain': 'The key for this engine is only stored on its original device. Please enter it again.',
    'provider.urlInsecure': 'Non-HTTPS URLs send your API key in plain text. Only recommended for local development.',
    'provider.urlInvalid': 'Invalid API URL',
    'provider.deleted': 'Configuration deleted',
    'provider.unofficial': 'Unofficial endpoint; may stop working at any time',
    'provider.deleteConfirm': 'Delete this configuration?',
    'provider.deleteFailed': 'Failed to delete the configuration',
    'provider.deletedSwitched': 'Configuration deleted. Switched to {name}.',
    'provider.permissionDenied': 'Access to the API domain was not granted, so nothing was sent',
    'provider.apiKeyPlaceholder': 'Enter your API key',
    // Background messaging recovery hints (shared by popup and selection popup)
    'error.contextInvalidated': 'Extension context invalidated. Refresh the page and try again.',
    'error.workerLoadFailed': 'Extension background script failed to load. Reload the extension at chrome://extensions and try again.',
    'error.workerUnavailable': 'Extension background service is not running. Reload the extension at chrome://extensions and try again.',
    'error.serviceNotReady': 'Translation service is not ready ({message}). Try again later or refresh the page.',
    'error.unknown': 'Unknown error',
    'provider.name.glm': 'Zhipu GLM',
    'provider.name.google': 'Google Free Translation',
    'provider.name.transmart': 'Tencent TranSmart',
    'provider.name.hunyuan-free': 'Tencent Hunyuan Translation',
    'provider.name.youdao': 'Youdao Free Translation',
    'provider.name.bilibili': 'Bilibili Translation',
    'provider.name.microsoft': 'Microsoft Free Translation',
    'provider.name.volcengine': 'Volcengine',
    'provider.name.siliconflow': 'SiliconFlow',
    'provider.name.hunyuan': 'Tencent Hunyuan',
    'provider.name.tongyi': 'Alibaba Tongyi',
    'provider.name.deepseek': 'DeepSeek',
    'provider.name.custom': 'Custom API',
    'provider.desc.google': 'Based on the Google Translate web endpoint, no setup needed',
    'provider.pricing.google': 'Free to use',
    'provider.apiKeyHelp.google': 'No API Key needed, ready to use',
    'provider.setupGuide.google.step1': 'Select "Google Free Translation" to use',
    'provider.setupGuide.google.step2': 'No API Key or configuration needed',
    'provider.setupGuide.google.step3': 'Based on the Google Translate web endpoint, auto language detection',
    'provider.setupGuide.google.step4': 'Unofficial endpoint; it may stop working at any time',
    'provider.desc.transmart': 'Based on the Tencent TranSmart web endpoint, no setup needed',
    'provider.pricing.transmart': 'Free to use',
    'provider.apiKeyHelp.transmart': 'No API Key needed, ready to use',
    'provider.setupGuide.transmart.step1': 'Select "Tencent TranSmart" to use',
    'provider.setupGuide.transmart.step2': 'No API Key or configuration needed',
    'provider.setupGuide.transmart.step3': 'Based on the Tencent TranSmart web endpoint, auto language detection',
    'provider.setupGuide.transmart.step4': 'Unofficial endpoint; it may stop working at any time',
    'provider.desc.youdao': 'Based on the Youdao dictionary web endpoint; best for short Chinese-English phrases, weaker on long sentences and Japanese',
    'provider.pricing.youdao': 'Free to use',
    'provider.apiKeyHelp.youdao': 'No API Key needed, ready to use',
    'provider.desc.microsoft': 'Based on the Microsoft Edge translation endpoint, no setup needed',
    'provider.pricing.microsoft': 'Free to use',
    'provider.apiKeyHelp.microsoft': 'No API Key needed, ready to use',
    'provider.setupGuide.microsoft.step1': 'Select "Microsoft Free Translation" to use',
    'provider.setupGuide.microsoft.step2': 'No API Key or configuration needed',
    'provider.setupGuide.microsoft.step3': 'Based on the Microsoft Edge translation endpoint, auto language detection',
    'provider.setupGuide.microsoft.step4': 'Unofficial endpoint; it may stop working at any time',
    'provider.setupGuide.youdao.step1': 'Select "Youdao Free Translation" to use',
    'provider.setupGuide.youdao.step2': 'No API Key or configuration needed',
    'provider.setupGuide.youdao.step3': 'Based on the Youdao dictionary web endpoint, auto language detection',
    'provider.setupGuide.youdao.step4': 'For long sentences or Japanese, switch to Microsoft, Bilibili, or another engine',
    'provider.desc.bilibili': 'Bilibili open-source Index-Translate models, no key needed, 9B / 2B / 35B available',
    'provider.pricing.bilibili': 'Free to use',
    'provider.apiKeyHelp.bilibili': 'No API Key needed, just select to use',
    'provider.setupGuide.bilibili.step1': 'Select "Bilibili Translation" to use',
    'provider.setupGuide.bilibili.step2': 'No API Key or configuration needed',
    'provider.setupGuide.bilibili.step3': 'Choose 9B, 2B, or 35B-A3B',
    'provider.setupGuide.bilibili.step4': 'Unofficial API with no uptime guarantee; it may stop working',
    'provider.desc.hunyuan-free': 'Tencent Hunyuan web translation API, no key needed, streaming, supports Traditional Chinese',
    'provider.pricing.hunyuan-free': 'Free to use',
    'provider.apiKeyHelp.hunyuan-free': 'No API Key needed, just select it',
    'provider.setupGuide.hunyuan-free.step1': 'Select "Tencent Hunyuan Translation" to use it',
    'provider.setupGuide.hunyuan-free.step2': 'No API Key or configuration needed; signs in with an anonymous device ID (random per session, never stored)',
    'provider.setupGuide.hunyuan-free.step3': 'Based on the Tencent Hunyuan web translation API, detects language automatically',
    'provider.setupGuide.hunyuan-free.step4': 'Unofficial API, not authorized by Tencent; it may change or rate-limit anytime',
    'provider.model.hunyuan-free': 'Tencent Hunyuan Translation',
    'provider.model.hunyuan-free.desc': 'Tencent Hunyuan dedicated translation model via the keyless web API',

    'provider.desc.glm': 'Zhipu GLM models, including free ones',
    'provider.desc.volcengine': 'ByteDance Doubao models',
    'provider.desc.siliconflow': 'Hosted open-source models, including a dedicated translation model',
    'provider.desc.hunyuan': 'Tencent Hunyuan translation and general models (TokenHub)',
    'provider.desc.tongyi': 'Alibaba Cloud Tongyi Qwen translation and general models',
    'provider.desc.deepseek': 'DeepSeek chat models',
    'provider.desc.custom': 'Configure custom translation API compatible with OpenAI format',
    'provider.pricing.glm': 'Includes free models',
    'provider.pricing.siliconflow': 'Some models free',
    'provider.pricing.volume': 'Pay-per-use',
    'provider.pricing.custom': 'Varies by provider',
    'provider.feature.noApiKey': 'No API Key needed',
    'provider.feature.mtModel': 'Dedicated translation model',
    'provider.feature.hasFree': 'Free models available',
    'provider.feature.multiLang': 'Multi-language support',
    'provider.feature.doubao': 'Doubao models',
    'provider.feature.longText': 'Long text support',
    'provider.feature.openSource': 'Open source models',
    'provider.feature.modelChoice': 'Multiple model choices',
    'provider.feature.tencentCloud': 'Tencent Cloud service',
    'provider.feature.costEffective': 'Lower cost',
    'provider.feature.customConfig': 'Custom configuration',
    'provider.feature.openaiCompatible': 'OpenAI-compatible format',

    // Model names and descriptions
    'provider.model.glm-4.7-flash': 'GLM-4.7-Flash (Recommended)',
    'provider.model.glm-4.7-flash.desc': 'Official free model, good for translation, thinking can be disabled',
    'provider.model.glm-4-flash-250414': 'GLM-4-Flash-250414',
    'provider.model.glm-4-flash-250414.desc': 'Official free snapshot, fast, no thinking parameter',
    'provider.model.glm-5.3': 'GLM-5.3',
    'provider.model.glm-5.3.desc': 'Flagship model, thinking always on, slower',
    'provider.model.glm-4.7': 'GLM-4.7',
    'provider.model.glm-4.7.desc': 'Previous-generation standard model, thinking can be disabled',
    'provider.model.glm-4.5-flash': 'GLM-4.5-Flash',
    'provider.model.glm-4.5-flash.desc': 'Retired legacy free model',

    'provider.model.doubao-seed-2-1-lite-260915': 'Doubao Seed 2.1 Lite (Recommended)',
    'provider.model.doubao-seed-2-1-lite-260915.desc': 'Current-generation light model, fast and low cost',
    'provider.model.doubao-seed-2-1-pro-260915': 'Doubao Seed 2.1 Pro',
    'provider.model.doubao-seed-2-1-pro-260915.desc': 'Current-generation flagship, higher quality',
    'provider.model.doubao-seed-2-0-mini-260428': 'Doubao Seed 2.0 Mini',
    'provider.model.doubao-seed-2-0-mini-260428.desc': 'Long-term support release, lowest cost',
    'provider.model.doubao-seed-2-0-lite-260428': 'Doubao Seed 2.0 Lite',
    'provider.model.doubao-seed-2-0-lite-260428.desc': 'Long-term support release',

    'provider.model.tencent/Hunyuan-MT-7B': 'Hunyuan-MT-7B (Recommended)',
    'provider.model.tencent/Hunyuan-MT-7B.desc': 'Tencent Hunyuan dedicated translation model, listed as free',
    'provider.model.Qwen/Qwen3-8B': 'Qwen3-8B',
    'provider.model.Qwen/Qwen3-8B.desc': 'Tongyi Qwen general model',
    'provider.model.Qwen/Qwen3-32B': 'Qwen3-32B',
    'provider.model.Qwen/Qwen3-32B.desc': 'Larger Tongyi Qwen general model',
    'provider.model.deepseek-ai/DeepSeek-V3': 'DeepSeek-V3',
    'provider.model.deepseek-ai/DeepSeek-V3.desc': 'Previous-generation DeepSeek general model',

    'provider.model.hy-mt3-pro': 'Hy-MT3-Pro (Recommended)',
    'provider.model.hy-mt3-pro.desc': 'Hunyuan dedicated translation model, 30B-A3B',
    'provider.model.hy-mt3-plus': 'Hy-MT3-Plus',
    'provider.model.hy-mt3-plus.desc': 'Hunyuan dedicated translation model, 7B',
    'provider.model.hy-mt3-lite': 'Hy-MT3-Lite',
    'provider.model.hy-mt3-lite.desc': 'Hunyuan dedicated translation model, 1.8B, lowest cost',
    'provider.model.hy4': 'Hunyuan 4',
    'provider.model.hy4.desc': 'Hunyuan general flagship model, thinking on by default',

    'provider.model.qwen-mt-flash': 'Qwen-MT-Flash (Recommended)',
    'provider.model.qwen-mt-flash.desc': 'Officially recommended general-purpose translation model, 92 languages',
    'provider.model.qwen-mt-plus': 'Qwen-MT-Plus',
    'provider.model.qwen-mt-plus.desc': 'Higher-quality translation for professional documents',
    'provider.model.qwen-mt-lite': 'Qwen-MT-Lite',
    'provider.model.qwen-mt-lite.desc': 'Low-latency translation model, 31 languages',
    'provider.model.qwen4-max': 'Qwen4-Max',
    'provider.model.qwen4-max.desc': 'Tongyi Qwen flagship general model',
    'provider.model.qwen-plus-latest': 'Qwen-Plus',
    'provider.model.qwen-plus-latest.desc': 'Tongyi Qwen general model',
    'provider.model.qwen-flash': 'Qwen-Flash',
    'provider.model.qwen-flash.desc': 'Fast Tongyi Qwen general model',

    'provider.model.deepseek-flash': 'DeepSeek Flash (Recommended)',
    'provider.model.deepseek-flash.desc': 'Current-generation model, thinking disabled in requests',
    'provider.model.deepseek-v4-pro': 'DeepSeek V4 Pro',
    'provider.model.deepseek-v4-pro.desc': 'Higher-priced tier',

    'provider.model.google-free': 'Google Free Translation',
    'provider.model.google-free.desc': 'Based on the Google Translate web endpoint, ready to use',
    'provider.model.transmart-free': 'Tencent TranSmart',
    'provider.model.transmart-free.desc': 'Based on the Tencent TranSmart web endpoint',
    'provider.model.microsoft-free': 'Microsoft Free Translation',
    'provider.model.microsoft-free.desc': 'No configuration needed, ready to use',
    'provider.model.youdao-free': 'Youdao Free Translation',
    'provider.model.youdao-free.desc': 'No configuration needed, ready to use',
    'provider.model.Index-Translate-9B': 'Index-Translate-9B (Recommended)',
    'provider.model.Index-Translate-9B.desc': 'Balanced speed and quality',
    'provider.model.Index-Translate-2B': 'Index-Translate-2B',
    'provider.model.Index-Translate-2B.desc': 'Fastest, lower quality',
    'provider.model.Index-Translate-35B-A3B': 'Index-Translate-35B-A3B (preview)',
    'provider.model.Index-Translate-35B-A3B.desc': 'Marked preview by the vendor, slower',
    'provider.model.custom-model': 'Custom model...',
    'provider.model.custom-model.desc': 'Please enter model name below',
    'provider.apiKeyHelp.glm': 'Visit the Zhipu AI Open Platform to create an API Key',
    'provider.apiKeyHelp.volcengine': 'Visit the Volcano Ark console to create an API Key',
    'provider.apiKeyHelp.siliconflow': 'Visit the SiliconFlow platform to create an API Key',
    'provider.apiKeyHelp.hunyuan': 'Enable Tencent Cloud TokenHub and create an API Key',
    'provider.apiKeyHelp.tongyi': 'Visit the Alibaba Cloud Bailian platform to create an API Key',
    'provider.apiKeyHelp.deepseek': 'Visit the DeepSeek platform to create an API Key',
    'provider.apiKeyHelp.custom': 'Please enter your custom API URL and credentials',

    // Selection popup
    'selection.original': 'Source',
    'selection.translation': 'Translation',
    'selection.copy': 'Copy',
    'selection.swap': 'Swap languages',
    'selection.close': 'Close',
    'selection.noSelection': 'No text selected',
    'selection.blacklisted': 'This site is in the selection blacklist',

    // Popup related
    'popup.switchLanguages': 'Switch Languages',
    'popup.settings': 'Settings',
    'popup.inputPlaceholder': 'Type and press Enter to translate, or paste a screenshot',
    'popup.emptyResult': 'Translation shows up here',
    'popup.sourceLabel': 'Source',
    'popup.resultLabel': 'Translation',
    'popup.resultFor': 'In',
    'popup.pasteHint': 'Ctrl+V to paste a screenshot, or drop an image',
    'popup.pickImage': 'Choose image',
    'popup.clearImage': 'Clear',
    'popup.imageNote': 'Image text is translated by Bilibili Index-Translate',
    'popup.copyTranslation': 'Copy Translation',
    'popup.translating': 'Translating...',
    'popup.engineLabel': 'Engine',
    'popup.engineNeedsConfig': 'Configure this engine in Settings first',
    'popup.engineSwitchFailed': 'Failed to switch engine',
    'popup.copySuccess': 'Copied!',
    // Status/action strings: state checks must use state fields, never these strings
    'popup.status.translatingChunks': 'Translating {current}/{total}…',
    'popup.status.cancelled': 'Translation cancelled',
    'popup.status.detected': 'Detected: {lang}',
    'popup.sourceLanguage': 'Source language',
    'popup.targetLanguage': 'Target language',
    'popup.sourceLanguageInline': 'Source: ',
    'popup.targetLanguageInline': 'Target: ',
    'popup.copyFailed': 'Copy failed',
    'popup.imageReadFailed': 'Failed to read the image',
    'popup.imageTooLarge': 'The image is too large even after compression. Please capture a smaller region.',
    'popup.cancel': 'Cancel',
    'popup.retry': 'Retry',
    'popup.reloadExtension': 'Reload extension',
    'popup.copySource': 'Copy source',
    'popup.goToSettings': 'Open Settings',
    'popup.imageEngineFixed': 'Image translation is always provided by Bilibili Translate and ignores the engine selector.',
    'popup.translationFailed': 'Translation Failed',
    'popup.translationFailedUnknown': 'Translation failed: Unknown error',
    'popup.contentError': 'Translation service encountered an issue. Please try modifying the text content and translate again.',
    'popup.unknownError': 'Unknown error',
  }
};

// 当前语言
let currentLanguage = 'zh';

// 供测试与工具读取原始翻译表（勿在运行时逻辑中直接使用）
export const __translations = translations;

// 初始化语言设置
export const initLanguage = async () => {
  try {
    const result = await chrome.storage.sync.get(['interfaceLanguage']);
    if (result.interfaceLanguage) {
      currentLanguage = result.interfaceLanguage;
    } else {
      // 默认使用中文
      currentLanguage = 'zh';
      await chrome.storage.sync.set({ interfaceLanguage: 'zh' });
    }
  } catch (error) {
    console.error('Failed to initialize language:', error);
    currentLanguage = 'zh';
  }
};

// 获取当前语言
export const getCurrentLanguage = async () => {
  try {
    const result = await chrome.storage.sync.get(['interfaceLanguage']);
    return result.interfaceLanguage || 'zh';
  } catch (error) {
    console.error('Failed to get current language:', error);
    return 'zh';
  }
};

// 设置语言
export const setLanguage = async (lang) => {
  try {
    currentLanguage = lang;
    await chrome.storage.sync.set({ interfaceLanguage: lang });
    console.log('Language set to:', lang);
  } catch (error) {
    console.error('Failed to set language:', error);
  }
};

// 翻译函数
export const t = (key, params = {}) => {
  const lang = currentLanguage;
  const translation = translations[lang] || translations.zh;
  let text = translation[key] || translations.zh[key] || key;

  // 参数替换：用函数形式，避免参数值里的 $& / $1 / $$ 被当作替换模式
  for (const [param, value] of Object.entries(params)) {
    text = text.replace(new RegExp(`{${param}}`, 'g'), () => String(value));
  }

  return text;
};

// 语言码 → Intl 语言标签的别名。
// 「zh-TW」在 Intl 里被译成「中文（台湾）」或「Chinese (Taiwan)」，按地区命名；
// 语言选择器关心的是文种，改用 zh-Hant 得到「繁体中文 / Traditional Chinese」。
const INTL_TAG_ALIASES = { 'zh-TW': 'zh-Hant' };

// Intl.DisplayNames 实例按界面语言缓存：语言下拉会逐项调用，避免反复构造
const displayNamesCache = new Map();

const getDisplayNames = (lang) => {
  if (!displayNamesCache.has(lang)) {
    displayNamesCache.set(lang, new Intl.DisplayNames([lang], { type: 'language' }));
  }
  return displayNamesCache.get(lang);
};

/**
 * 取语言代码在指定界面语言下的名称（纯函数，供 getLanguageDisplayName 与测试复用）
 * @param {string} code 语言代码，可为 auto / detect 哨兵值
 * @param {string} lang 界面语言；仅 en 走英文，其余按 zh 处理
 * @returns {string} 本地化名称；Intl 与静态表都缺失时回退为 code 本身
 */
export const getLanguageDisplayNameIn = (code, lang) => {
  if (!code) return code;
  const uiLang = lang === 'en' ? 'en' : 'zh';

  // auto/detect 不是真实语言（Intl 对 auto 会抛 RangeError），直接取文案键
  if (code === 'auto' || code === 'detect') {
    return translations[uiLang]['lang.auto'] || translations.zh['lang.auto'];
  }

  const tag = INTL_TAG_ALIASES[code] || code;
  try {
    const name = getDisplayNames(uiLang).of(tag);
    // of() 对未收录的语言标签会直接回显入参，视为失败，继续走静态表
    if (name && name !== tag && name !== code) return name;
  } catch (error) {
    // 非法语言标签，或运行环境缺少 Intl.DisplayNames：落到静态表
  }

  // 静态表兜底：先精确匹配，再退到主语言子标签（如 xx-YY → xx）
  return allLanguages[code] || allLanguages[code.split('-')[0]] || code;
};

// 按当前界面语言取语言显示名称
export const getLanguageDisplayName = (code) =>
  getLanguageDisplayNameIn(code, currentLanguage);

// 监听语言变化
/**
 * 监听界面语言变化。返回解除函数，调用方在卸载时移除监听。
 * @param {(newLanguage: string) => void} [callback]
 * @returns {() => void}
 */
export const setupLanguageListener = (callback) => {
  if (!chrome.storage || !chrome.storage.onChanged) {
    return () => {};
  }
  const listener = (changes, namespace) => {
    if (namespace === 'sync' && changes.interfaceLanguage) {
      const newLang = changes.interfaceLanguage.newValue;
      currentLanguage = newLang;
      if (callback && typeof callback === 'function') {
        callback(newLang);
      }
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
};

// 默认导出所有函数
export default {
  initLanguage,
  getCurrentLanguage,
  setLanguage,
  t,
  getLanguageDisplayName,
  getLanguageDisplayNameIn,
  setupLanguageListener,
  translations,
};
