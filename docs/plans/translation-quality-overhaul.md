# 翻译准确度与流程缺陷修复（translation-quality-overhaul）

- Status: active
- Plan date: 2026-11-26
- Risk: high

> 状态列是唯一进度源：Gate 通过前必须逐行更新该阶段条目；禁止用「本轮完成度」之类的汇总段代替状态列。

## Goal / Why

让译文可信、让用户知道自己在用哪个引擎和模型，并消除会把译文替换成「已取消/失败/过期内容」的流程缺陷。动机：用户反馈「翻译有些许不准确」，审查确认是提示词、预处理、分块、引擎默认值、状态竞态五层叠加（审查证据见 `.devflow/translation-quality-overhaul/`）。成功标准：Test plan 全部 PASS 且独立审查无阻塞项。

## Scope

- Must-have: 译文的忠实性（提示词、预处理、后处理、分块）；引擎与模型可见及默认值；按发起方隔离的取消；popup 状态机；密钥串台与 sync 残留；i18n 硬编码与语言名；朗读下线；模型 ID 与接口核实；死代码与文档。
- Out of scope: 暗色模式、划词弹窗迁 Shadow DOM 并重做、引擎译文对比、连接测试展示译文、历史增强与草稿持久化、长文本增量渲染、整页翻译与视频字幕（另见 `.devflow/page-video-translate.md`）。

## Ruled out

| 方案 | 为什么排除 |
|---|---|
| 保留口语化为默认风格 | 用户已决定：忠实优先，口语化作为可选开关（默认关） |
| 恢复朗读入口 | 用户已确认朗读下线：删除残留并更新文档 |
| 给全局取消单例加锁 | 单例语义本身错误，改为由调用方的 AbortSignal 控制 |
| 完全移除译文预处理 | 文本开头的伪造系统标签仍需剥离以防注入；只去掉正文删除与空白压缩 |
| 重写本地语言检测算法 | 已切断它对 AI 提示词的影响；剩余误判只影响界面标签 |
| 手写 25 种语言名对照表 | `Intl.DisplayNames` 即可得到随界面语言变化的译名 |
| 一轮做完所有增强与 UI 改造 | 用户已选「缺陷修复 + 低成本清理」；大改造拆开降低合并风险 |

## Ownership & contracts

并行任务按文件隔离，任何文件只有一个 owner。越界修改会让并行写入互相覆盖。

| 任务 | 可修改文件 |
|---|---|
| T1 翻译核心 | `src/services/translator.js`、`src/utils/textChunker.js`、新建 `tests/unit/translator.test.mjs`、新建 `tests/unit/textChunker.test.mjs` |
| T2 引擎与存储 | `src/utils/secureStorage.js`、`src/utils/providerOrigins.js`、`src/services/{youdao,microsoft,bilibili}Translate.js`、对应三个引擎测试文件、新建 `tests/unit/secureStorage.test.mjs` |
| T3 后台与划词 | `src/background/index.js`、`src/content/content.js`、`src/content/styles.css`、`src/utils/{generalSettings,messagingErrors,domainBlacklist}.js`、`manifest.json`、`tests/unit/helpers.test.mjs`、`tests/unit/messagingErrors.test.mjs`；删除 `src/utils/speak.js`、`src/content/selection.js`、`src/background/background.js` |
| T4 i18n | `src/utils/i18n.js`（仅非 provider 段）、`src/common/languages.js`、新建 `tests/unit/i18n.test.mjs`、新建 `tests/unit/i18nHardcoded.test.mjs` |
| T5 Popup | `src/popup/Popup.vue`、`src/popup/index.html`；另可改 `src/background/index.js` 中图片分块消息回传 `requestId` 的部分（T3 已结束）；可在 `tests/unit/background.test.mjs` 追加用例 |
| T6 设置页 | `src/options/Options.vue`、`src/options/index.html`、`src/components/ProviderSetup.vue` |
| T7 文档与依赖 | `README.md`、`CHANGELOG.md`、`package.json`、`vite.config.js`、`src/utils/storage.js`；删除 `src/common/translate.js`、`src/docs/` |
| T8 模型更新（主 agent） | `src/config/providers.js`、`src/utils/i18n.js` 的 `provider.*` 段（T4 完成后）、`tests/unit/providerModels.test.mjs`、`translator.js` 的专用模型提示词分支（T1 完成后） |

接口契约（各任务按此实现与调用，不改签名）：

- 设置字段 `general`（T3 定义，T5/T6/T8 读写）：`sourceLang`、`targetLang` 为「默认语言」；新增 `lastSourceLang`、`lastTargetLang` 为「最近使用」；新增 `translationStyle: "faithful" | "colloquial"`（默认 `faithful`）；新增 `enableHistory: boolean`（默认 `true`）；删除 `voiceMode`。`normalizeGeneralSettings` 对源 = 目标（非 auto）做归一化。
- `translateText(text, from, to, { signal, style })`、`translateTextChunked(text, from, to, onProgress, { signal, style })`（T1 实现）：取消只由 `signal` 控制；`cancelActiveTranslation` 与模块级单例移除；返回形状不变 `{ originalText, translatedText, from, to, detectedLanguage? }`；`style` 缺省为 `faithful`。
- 后台消息（T3 实现，T5/T3 调用）：`translate` 不变；`cancelTranslate` 只取消 `sender` 自己发起的请求；`ownerKey = sender.tab?.id != null ? "tab:" + sender.tab.id : "popup"`；后台翻译前读 `general.translationStyle` 与 `general.enableHistory`。
- 右键消息 `contextMenuTranslate`（T3）：background 把 `info.selectionText` 与 `info.frameId` 放入消息并定向发送；content 优先使用消息里的文本。
- `getLanguageDisplayName(code)`（T4 原地升级）：覆盖全部语言码，随界面语言返回译名，缺失时回退 code。T5/T6/T3 直接调用，不改 import。
- i18n 新增键（T4 添加，其余任务按名引用）：

| 键 | zh | en |
|---|---|---|
| `popup.status.translatingChunks` | 正在翻译 {current}/{total} 段… | Translating {current}/{total}… |
| `popup.status.cancelled` | 翻译已取消 | Translation cancelled |
| `popup.status.detected` | 检测：{lang} | Detected: {lang} |
| `popup.cancel` | 取消 | Cancel |
| `popup.retry` | 重试 | Retry |
| `popup.copySource` | 复制原文 | Copy source |
| `popup.goToSettings` | 去设置 | Open Settings |
| `popup.imageEngineFixed` | 图片翻译固定由哔哩哔哩翻译提供，不受上方引擎影响 | Image translation is always provided by Bilibili Translate and ignores the engine selector. |
| `selection.original` | 原文 | Source |
| `selection.translation` | 译文 | Translation |
| `selection.copy` | 复制 | Copy |
| `selection.swap` | 交换语言 | Swap languages |
| `selection.close` | 关闭 | Close |
| `selection.noSelection` | 没有选中文本 | No text selected |
| `selection.blacklisted` | 当前站点已在划词黑名单中 | This site is in the selection blacklist |
| `settings.style.title` | 翻译风格 | Translation style |
| `settings.style.faithful` | 忠实（按原文语气） | Faithful (match the source tone) |
| `settings.style.colloquial` | 口语化（日常聊天） | Conversational (casual chat) |
| `settings.style.desc` | 仅影响 AI 引擎；忠实模式不会添加原文没有的语气 | Applies to AI engines only. Faithful mode never adds tone that isn't in the source. |
| `settings.history.enable` | 保存翻译历史 | Keep translation history |
| `settings.history.desc` | 历史只保存在本机；关闭后不再记录新内容，已有记录可在下方清空 | History stays on this device. Turning this off stops new entries; existing ones can be cleared below. |
| `settings.history.clearFailed` | 清空历史失败 | Failed to clear history |
| `provider.unsavedHint` | 已选中，保存配置后生效 | Selected — save to apply |
| `provider.needsKeyAgain` | 此引擎的密钥只保存在原设备，请重新输入 | The key for this engine is only stored on its original device. Please enter it again. |
| `provider.urlInsecure` | 非 https 地址会明文传输 API Key，仅建议用于本机开发 | Non-HTTPS URLs send your API key in plain text. Only recommended for local development. |
| `provider.urlInvalid` | API 地址格式不正确 | Invalid API URL |
| `provider.deleted` | 配置已删除 | Configuration deleted |
| `provider.unofficial` | 非官方接口，可能随时失效 | Unofficial endpoint; may stop working at any time |

## Work items

| # | 类目 | 内容 | 状态 |
|---|------|------|------|
| W1 | P0 | 提示词改为忠实优先、语域随原文；新增口语化风格（设置开关，默认关）；温度降到 0.1；检查 `finish_reason`；按原文书写系统与目标语言估算 `max_tokens` | [x] |
| W2 | P0 | 预处理只剥离文本开头的伪造系统标签，不再删除正文、不再压缩空白；`cleanOutput` 在原文自带首尾引号时保留引号；拒绝检测改为整句匹配，且原文本身不是拒绝语才触发 | [x] |
| W3 | P0 | 选「自动」时不再把本地检测结果作为源语言传给模型；本地检测只用于界面标签 | [x] |
| W4 | P0 | 分块避开缩写、小数、URL 中的句点，不在代码围栏内切，中日韩句末标点后无空白也可切；合并时还原原分隔符；有道也走分块且超限报错不截断；微软 429 重试耗尽后允许走备用通道；预置厂商一律使用预设端点 | [x] |
| W5 | P0 | 按官方文档核实并更新各提供商的模型 ID 与接口；专用翻译模型使用其官方请求格式；思考参数按模型分流；调查记录归档 | [x] |
| W6 | P0 | 默认模型与「推荐」一致：B 站默认 9B、DeepSeek 默认 flash、各厂商默认翻译专用模型；每个引擎只保留一个推荐标记 | [x] |
| W7 | P0 | popup 引擎下拉显示「厂商 · 模型」与生效模型（每个厂商保存一条配置，这是产品既有的数据模型；历史遗留的同厂商多条配置仍分别可选）；图片模式下引擎选择器禁用并标注固定通道 | [x] |
| W8 | P1 | 切换引擎、加载配置、连接测试在 `await` 后校验当前选中项，杜绝 Key 串台；Key/地址/模型名去首尾空白 | [x] |
| W9 | P1 | `hasSecretFields` 识别 `appSecret`/`secret`；自定义地址非 https（本机除外）给出警告，解析失败给出明确错误 | [x] |
| W10 | P1 | 取消按发起方隔离：移除全局单例，后台按 `ownerKey`（标签页加 frame）持有控制器，`cancelTranslate` 只取消自己的 | [x] |
| W11 | P1 | popup 状态机与请求序号；加载、错误、取消分开展示；失败保留原始错误并提供重试；翻译中可取消；复制反馈改顶部 toast；交换语言只发一次请求；截图分块校验归属 | [x] |
| W12 | P1 | 划词弹窗：`await` 后校验 token；关闭弹窗不再无条件取消；源语言为自动时交换按钮可用；新选区保留弹窗内已选语言；译文节点去掉通用 `.result` 类名 | [x] |
| W13 | P1 | 删除 Alt+G 本地监听只保留快捷键命令；右键监听注册幂等；消息重试补上 Chrome 真实文案 `message port closed` | [x] |
| W14 | P1 | 输入框与 textarea 内选区可翻译（密码等敏感输入除外）；manifest 开启 `all_frames`，右键按 `frameId` 定向发送 | [x] |
| W15a | P1 | 配置读取失败不再静默换引擎；选中的引擎无配置时明确报错 | [x] |
| W15b | P1 | 首次安装显式写入默认引擎并在设置页标出 | [x] |
| W16 | P1 | 设置页卡片「使用中」读持久化状态，表单选中显示「保存后生效」；删除配置后的提示与操作一致 | [x] |
| W17a | P1 | 语言记忆拆成「默认」与「最近使用」两个设置字段；源 = 目标统一归一化 | [x] |
| W17b | P1 | popup 读写「最近使用」而不覆盖默认语言；设置页切换界面语言后导航与标签即时刷新 | [x] |
| W18a | P1 | 后台按开关写历史；历史去重键加入目标语言，图片记录不再互相覆盖 | [x] |
| W18b | P1 | 设置页新增「保存翻译历史」开关 | [x] |
| W19 | P1 | 黑名单条目剥离协议、路径、端口；右键与快捷键路径同样受黑名单限制 | [x] |
| W20a | P1 | i18n 补齐新增键；划词弹窗文案全部改走键 | [x] |
| W20b | P1 | popup 与设置页的硬编码中文清零；状态判断改用状态字段而非字符串 | [x] |
| W21 | P1 | 语言名随界面语言本地化，设置页不再出现裸语言代码 | [x] |
| W22 | P1 | 朗读下线：删除 `speak.js`、后台音频代理、`voiceMode`、朗读文案与测试 | [x] |
| W23 | P2 | 截图压缩上限提到 2560px；粘贴图片不再清空已输入文字 | [x] |
| W24 | P2 | 删除死代码、死样式、未用依赖与死文件；`fs-extra` 换 `node:fs`；构建产物与基线一致 | [x] |
| W25 | P2 | 可访问性：语言下拉标签、键盘焦点样式、结果区 `aria-live`、测试结果播报 | [x] |
| W26 | P2 | 语义色改用 `success/danger` 别名；去掉 emoji 图标回退；清理重复的语言监听器 | [x] |
| W27 | P2 | manifest 描述压到 132 字符内；删除无引用的 `https://www.bing.com/*` | [x] |
| W28 | P2 | README 与 CHANGELOG 与当前功能一致 | [x] |
| W29 | P2 | `t()` 参数替换改函数形式；新增 zh/en 键集合对齐守卫与硬编码中文守卫 | [x] |
| W30 | P2 | provider 文案与 `providers.js` 对齐，去掉「永久免费」「约 0.2 秒」「最新旗舰」等无法担保的措辞 | [x] |
| W31 | OPT | 暗色模式、划词弹窗迁 Shadow DOM、引擎对比等增强 | [–] 见 Deferred |
| W32 | OPT | 重写本地语言检测算法 | [–] 已切断对译文的影响，见 Deferred |

说明：W15、W17、W18、W20 既有服务层部分也有界面部分，按可独立验收的单元拆成 a、b 两项；a 已在阶段 1 完成，b 随阶段 2 的界面任务完成。

## Phases

| 阶段 | 包含条目 | Gate |
|------|----------|------|
| 1 | W1–W6、W9、W10、W12–W14、W15a、W17a、W18a、W19、W20a、W21、W22、W24、W27、W29、W30 | 条目全 `[x]`，自动化用例全 PASS，两轮独立审查无阻塞；浏览器手工用例归阶段 3 |
| 2 | W7、W8、W11、W15b、W16、W17b、W18b、W20b、W23、W25、W26、W28（T5/T6 并行） | 条目全 `[x]`，`npm test` 与 `npm run build` 通过，独立审查无阻塞 |
| 3 | 浏览器冒烟（`browser-smoke`、`browser-smoke-2`，归档在 `.devflow/translation-quality-overhaul/`）与剩余手工用例（Test plan #22b、#23、#24、#32） | 自动化冒烟全部通过；手工用例全部有结论 |

## Affected behaviors

| 行为 | 类型 | 位置 |
|---|---|---|
| AI 提示词默认风格 | modified | `src/services/translator.js:85-130` |
| 口语化风格开关 | added | `translator.js`、`generalSettings.js`、`Options.vue` |
| 预处理删除正文、压缩空白 | removed | `translator.js:155-186` |
| 输出剥引号 | modified | `translator.js:133-153` |
| 拒绝检测 | modified | `translator.js:21-46, 328-338` |
| 自动检测语言传给模型 | modified | `translator.js:445-449` |
| 请求参数与截断检测 | modified | `translator.js:283-288, 320` |
| 分块切点与合并 | modified | `textChunker.js:26-88`、`translator.js:568-612` |
| 有道超长截断 | modified | `youdaoTranslate.js:280-285` |
| 微软 429 降级 | modified | `microsoftTranslate.js:391-396` |
| 全局取消单例 | removed | `translator.js:211-227, 550-553` |
| 配置读取失败降级 | removed | `translator.js:536-541`、`secureStorage.js:348-358` |
| 密钥字段识别 | modified | `secureStorage.js:63-70` |
| 自定义地址协议校验 | modified | `providerOrigins.js:31`、`ProviderSetup.vue:712-726` |
| 右键监听注册 | modified | `background/index.js:19-55, 280-283` |
| Alt+G 本地监听 | removed | `content.js:764-790` |
| 选区读取与 iframe | modified | `content.js:84-86, 134-135`、`manifest.json:46-52` |
| 关闭弹窗取消翻译 | modified | `content.js:314-322` |
| 弹窗内语言重置 | modified | `content.js:669-674` |
| 语言记忆 | modified | `generalSettings.js`、`Popup.vue:365-379` |
| 历史记录与去重 | modified | `translator.js:622-638`、`background/index.js:261-271` |
| 黑名单解析 | modified | `domainBlacklist.js:10-13, 61-68` |
| popup 翻译状态 | modified | `Popup.vue:451-483, 575-696, 799-801` |
| popup 引擎下拉 | modified | `Popup.vue:169-241` |
| 截图压缩与输入保留 | modified | `Popup.vue:493, 504-513` |
| 设置页引擎卡片状态 | modified | `ProviderSetup.vue:78-98, 633-652` |
| 朗读 | removed | `speak.js`、`background/index.js:92-147`、`i18n.js` 朗读键 |
| 语言名显示 | modified | `i18n.js:847-863`、`Options.vue:97, 116` |
| 模型清单与默认值 | modified | `providers.js`、`i18n.js` provider 段 |
| 依赖与死文件 | removed | `package.json`、`src/docs/`、`src/common/translate.js`、`selection.js`、`background.js` |
| manifest 描述与权限 | modified | `manifest.json:5, 20, 46-52` |

## Test plan

| # | 用例 | 输入/操作 | 预期 | 验证方式 | 结果 |
|---|------|-----------|------|----------|------|
| 1 (W2) | 预处理保留正文 | 含 `### System:` 章节与 `[SYSTEM]…[/SYSTEM]` 的 Markdown | 章节正文与缩进原样进入请求 | `node --test tests/unit/translator.test.mjs` | PASS (translator.test.mjs, 2026-11-26) |
| 2 (W2) | 拒绝检测 | 以拒绝语开头的正文；原文不是拒绝语而译文整句是拒绝语；原文就是拒绝语字面句 | 正文与字面句照常显示；整句拒绝返回兜底提示 | `node --test tests/unit/translator.test.mjs` | PASS (translator.test.mjs, 2026-11-26) |
| 3 (W2) | 引号保留 | 原文与译文首尾同为引号 | 引号保留；原文无引号而译文被包裹时剥除 | `node --test tests/unit/translator.test.mjs` | PASS (translator.test.mjs, 2026-11-26) |
| 4 (W1) | 截断可察觉 | mock 返回 `finish_reason: "length"` | 抛出「译文超出单次长度上限，已截断」 | `node --test tests/unit/translator.test.mjs` | PASS (translator.test.mjs, 2026-11-26) |
| 5 (W1,W3) | 提示词与风格 | 分别以 faithful / colloquial 构造请求 | faithful 不含语气词指令；auto 时写 auto-detected 而非本地检测码 | `node --test tests/unit/translator.test.mjs` | PASS (translator.test.mjs, 2026-11-26) |
| 6 (W4) | 分块切点 | 2000 字符内含 `Dr.`、`3.14`、`example.com`、代码围栏；无空格的中文长段 | 不在这些位置切断；中文在句末标点后切；合并后与原文一致 | `node --test tests/unit/textChunker.test.mjs` | PASS (textChunker.test.mjs, 2026-11-26) |
| 7 (W4) | 有道不丢内容 | 6000 字符走分块 | 每段 ≤ 5000，各段合计等于原文 | `node --test tests/unit/youdaoTranslate.test.mjs tests/unit/translator.test.mjs` | PASS (youdaoTranslate.test.mjs、translator.test.mjs, 2026-11-26) |
| 8 (W10) | 取消互不影响 | 两个独立 signal，abort 其一；后台同标签页不同 frame、不同标签页 | 另一个正常完成；互不取消；同 frame 新请求取代旧请求 | `node --test tests/unit/translator.test.mjs tests/unit/background.test.mjs` | PASS (translator.test.mjs、background.test.mjs, 2026-11-26) |
| 9 (W9) | 密钥字段识别 | 仅含 `appSecret` 的旧配置 | 判定含密钥并迁入 secrets | `node --test tests/unit/secureStorage.test.mjs` | PASS (secureStorage.test.mjs, 2026-11-26) |
| 10 (W9) | 不安全地址 | `http://example.com/v1`、`http://localhost:1234/v1`；设置页接线 | 前者标记不安全，后者放行；非法地址被拒绝并提示 | `node --test tests/unit/secureStorage.test.mjs tests/unit/helpers.test.mjs` | PASS (secureStorage.test.mjs、helpers.test.mjs, 2026-11-26) |
| 11 (W13) | 消息错误分类 | `The message port closed before a response was received.` | 归为可重试 | `node --test tests/unit/messagingErrors.test.mjs` | PASS (messagingErrors.test.mjs, 2026-11-26) |
| 12 (W19) | 黑名单解析 | `https://github.com/`、`localhost:3000`、`.example.com` | 规范化后能匹配对应主机 | `node --test tests/unit/helpers.test.mjs` | PASS (helpers.test.mjs, 2026-11-26) |
| 13 (W17a) | 设置归一化 | 源 = 目标；缺省；非法风格 | 目标被改开；默认 faithful；非法值回退 | `node --test tests/unit/helpers.test.mjs` | PASS (helpers.test.mjs, 2026-11-26) |
| 14 (W21) | 语言名 | 全部语言码在 zh/en 下取显示名 | 均非裸代码 | `node --test tests/unit/i18n.test.mjs` | PASS (i18n.test.mjs, 2026-11-26) |
| 15 (W29) | 键集合对齐 | zh 与 en 全量键 | 两段键集合相同 | `node --test tests/unit/i18n.test.mjs` | PASS (i18n.test.mjs, 2026-11-26) |
| 16 (W20b) | 硬编码中文守卫 | 四个界面文件的字符串字面量 | 命中列表为空（允许列表只剩带 `console.error(` 前缀的开发日志） | `node --test tests/unit/i18nHardcoded.test.mjs` | PASS (i18nHardcoded.test.mjs, 2026-11-26) |
| 17 (W22) | 朗读残留 | 设置归一化与源码静态契约 | 生产代码不再有朗读接线，旧设置里的朗读字段被丢弃 | `node --test tests/unit/helpers.test.mjs` | PASS (helpers.test.mjs, 2026-11-26) |
| 18 (W27) | manifest | 描述长度与权限列表 | 描述 ≤ 132 字符；无 `www.bing.com` | `node -e` 读 manifest 断言 | PASS (manifest 五项断言、helpers.test.mjs, 2026-11-26) |
| 19 (W5,W6) | 模型清单 | `providers.js` 与调查记录逐项比对 | ID 与官方文档一致；默认项即推荐项 | `node --test tests/unit/providerModels.test.mjs` + 人工比对 | PASS (providerModels.test.mjs、translator.test.mjs；与 model-research.md 比对, 2026-11-26) |
| 20 (W8) | Key 不串台 | 设置页有配置的 A → 立即点无配置的 B；点 A 的已保存行 → 立即点 B 卡片 | B 的表单是 B 自己的配置，Key 与选中的引擎一致 | 浏览器冒烟 `browser-smoke-2` | PASS (browser-smoke-2, 2026-11-26) |
| 21 (W11) | 切换语言不残留 | popup 输入文本后切换目标语言；逻辑冒烟里让被取代的请求迟到返回 | 只显示最后一次的译文，被取代的请求不写入任何内容 | 浏览器冒烟 `browser-smoke`；逻辑冒烟 `popup-logic-smoke` | PASS (browser-smoke、popup-logic-smoke, 2026-11-26) |
| 22a (W14) | 输入框内选区 | 在 textarea 选中文字后划词；在密码框选中后划词 | textarea 弹出译文；密码框不出现翻译图标 | 浏览器冒烟 `browser-smoke` | PASS (browser-smoke, 2026-11-26) |
| 22b (W14) | iframe 与右键菜单 | 在 iframe 内选中后右键翻译；在 textarea 内右键翻译；在验证码类输入框（`autocomplete="one-time-code"`）内右键翻译 | 前两者弹出译文；验证码框提示「没有选中文本」；原生右键菜单无法自动化 | 手工 | pending |
| 23 (W12) | 弹窗交换与关闭 | 源语言为自动时点交换；翻译中关闭弹窗 | 交换有反应；关闭后不再有新的请求 | 手工 | pending |
| 24 (W13) | 快捷键与右键去重 | 按 Alt+G；更新扩展后首次右键 | 只弹一次、只发一次请求；原生菜单与扩展命令无法自动化 | 手工 | pending |
| 25 (W16) | 使用中状态 | 点卡片不保存；保存后；切到别的引擎不保存 | 显示「保存后生效」；保存后显示「使用中」；「使用中」始终落在已保存的配置上 | 浏览器冒烟 `browser-smoke-2` | PASS (browser-smoke-2, 2026-11-26) |
| 26 (W7) | 引擎与模型可见 | 保存智谱与 DeepSeek 配置后查看下拉；用构造的同厂商两条数据验证展开 | 需要 Key 的引擎显示「厂商 · 模型」；历史遗留的同厂商多条配置分别可选 | 浏览器冒烟 `browser-smoke-2`；逻辑冒烟 `popup-logic-smoke` | PASS (browser-smoke-2、popup-logic-smoke, 2026-11-26) |
| 27 (W23) | 图片不清空输入 | 输入文字后选择图片，等结果出来，再清除图片 | 图片模式下输入框隐藏；清除后原文保留 | 浏览器冒烟 `browser-smoke-2` | PASS (browser-smoke-2, 2026-11-26) |
| 28 (W18b) | 历史开关 | 开启时翻译一次；关闭后再翻译一次 | 前者写入历史，后者不写 | 浏览器冒烟 `browser-smoke-2` | PASS (browser-smoke-2, 2026-11-26) |
| 29 (W17b) | 默认语言不被覆盖 | popup 改语言后读存储 | 只写「最近使用」，默认语言不变 | 浏览器冒烟 `browser-smoke` | PASS (browser-smoke, 2026-11-26) |
| 30 (W24,W28) | 构建与文档 | `npm run build`；对比产物清单；逐条核对 README/CHANGELOG | 通过；产物清单与基线一致（分块随引用关系变化）；文档与实现一致 | `npm run build` + `diff` + 人工核对 | PASS (npm run build、diff、两轮审查逐条核对, 2026-11-26) |
| 31 (W10) | 跨页面不互相取消 | 后台行为测试：同标签页不同 frame、不同标签页、popup 与内容脚本 | 互不取消；同 frame 新请求取代旧请求；popup 不受内容脚本取消影响 | `node --test tests/unit/background.test.mjs` | PASS (background.test.mjs, 2026-11-26) |
| 32 (W1) | 真实引擎对照 | 用 AI 引擎翻译正式文本样本，对比改动前后 | 正式文本不再出现多余语气词与口语化改写 | 手工（需用户提供 Key） | pending |

## Verification commands

- `npm test`
- `npm run build`
- `node --test tests/unit/<file>`（分任务只跑自己的测试文件；`npm run build` 不要并行跑，阶段末统一构建）

## Deferred

| 项 | 为什么本轮不做 | 何时该回来 |
|---|---|---|
| 暗色模式 | 需要为 `--gt-*` 补一套深色变量并改设置页全部配色 | 下一批 UI 改造 |
| 划词弹窗迁 Shadow DOM 并重做 | 改变弹窗整体结构，与缺陷修复分开更安全 | 下一批 UI 改造 |
| 引擎译文对比、连接测试展示译文与耗时、历史增强、草稿持久化、长文本增量渲染 | 增强功能，不是缺陷 | 下一批功能迭代 |
| 重写本地语言检测 | 已切断对译文的影响；全汉字日文等误判需要词典级方案 | 用户反馈界面标签误判时 |
| manifest `_locales` 双语与快捷键说明本地化 | 上架前才需要 | 准备提交商店时 |
| 构建产物图标双份（`icons/` 与 `public/icons/`） | 两份都在被引用，合并需验证 crxjs 行为 | 下次调整构建配置时 |
| `sendMessageWithRetry` 在 popup 与 content 重复 | 维护性问题，无行为影响 | 下次重构消息层时 |
| 用项目内对话框替换 `confirm`/`alert` | 视觉一致性，无行为影响 | 下一批 UI 改造 |
| `.devflow/page-video-translate.md` 指向的计划文件缺失 | 属于另一活动任务 | 启动该任务时 |
| 服务层与后台的错误文案仍是硬编码中文 | 请求层的错误信息需要单独一轮 i18n 化，且应定义错误码而非匹配字符串 | 下一批功能迭代 |
| `saveApiConfigs` 整体替换密钥表，popup 与设置页并发保存可能丢 Key | 既有行为，改动涉及存储写入语义 | 下次调整存储层时 |
| `hasSecretFields` 不识别 `appKey`、嵌套 `apiKey`、字符串型 `headers` | `appKey` 是有道标识符而非密钥；另两种数据形状在 git 历史里找不到写入方 | 发现真实数据形状时 |
| 自定义地址主机带 `*` 会申请通配域名权限 | 用户自填的范围与其意图一致 | 收紧自定义地址校验时 |
| 分块器对超长文本的 `slice` 为 O(n²)、请求文本无长度上限、历史保存完整原文 | 既有行为，需要单独设计上限与提示 | 用户反馈超长选区卡顿时 |
| 敏感输入跳过只有静态契约测试 | `content.js` 依赖浏览器 DOM，无法在 Node 里直接导入；行为已由真实浏览器冒烟验证（密码框场景） | content script 的纯函数抽到 `utils/` 时 |
| AI 请求未设置 `redirect: "error"`（跨源重定向可能带出 `Authorization`） | 设为 error 会让依赖跳转的自定义地址直接失败，需要先确认这类配置是否存在 | 下一轮收紧网络层时 |
| 自定义地址整串进入 sync 并明文显示 | 用户若把凭据写进 userinfo 或查询参数会随账号同步；保存前应检测并提示 | 下一轮收紧自定义地址校验时 |
| 设置页不监听存储变化 | popup 切换引擎后，已打开的设置页里「使用中」不会刷新 | 下一批 UI 改造 |
| popup 读取引擎失败时下拉停在默认值；连续切换引擎时并发写入可能短暂错位 | 只影响显示，下次切换或重开自愈，无密钥风险 | 用户反馈显示不一致时 |
| popup 的进度与分块消息不校验发送方 | 仅扩展内可达，网页无法伪造 | 收紧消息层时 |
| `loadProviderConfig` 只比对引擎不比对表单版本 | 同一引擎内手输的 Key 可能被迟到的回填覆盖为已存 Key | 用户反馈输入被覆盖时 |
| 图片流式分块逐块触发 `aria-live` 播报 | 读屏用户会听到重复；需要节流或在结束时播报一次 | 下一批无障碍改造 |

## Rollback

- 所有改动提交前可用 `git checkout -- <file>` 按文件回滚，文件所有权表即回滚边界。
- 设置字段：旧代码忽略未知字段；删除 `voiceMode` 后旧代码读不到即取默认，无数据影响。
- 密钥迁移：先写 local 再清 sync，回滚不会丢失已迁入 local 的密钥。
- 模型清单：`providers.js` 单文件回滚；已保存的自定义模型名不受预设变化影响。
- 已知坑：免 Key 接口在本机只有微软与 B 站可用（腾讯不可达、谷歌 429）；AI 引擎链路无 Key 无法实测；扩展重新加载后旧 content script 上下文失效，需刷新页面。

## Phase log

| 阶段 | 日期 | 证据 | 结论 |
|------|------|------|------|
| 1 | 2026-11-26 | `npm test` exit 0（204/204）；`npm run build` exit 0；14 个测试文件逐个 exit 0；manifest 五项断言 exit 0；产物清单与更新后的基线一致。审查记录 `.devflow/translation-quality-overhaul/review-phase1.md`：首轮（正确性无阻塞，5 条 P2；安全 1 条 P1、1 条 P2、3 条 P3）全部修复，第二轮复核无阻塞，4 条 P2 与 1 条 P3 全部修复。五问：主张复核——W1–W6、W9、W10、W12–W14、W15a、W17a、W18a、W19、W20a、W21、W22、W24、W27、W29、W30 各有命令输出对应；最小性——新增函数均能指回条目，依赖只删不增；新风险——已消除全局取消单例、静默截断、旧端点覆盖预设、明文 Key 无警告、后台无效的权限申请、密码框选区，未消除项见 Deferred；反例——截断、拒绝正反、超限、403 不降级、仅 appSecret 迁移、`config:null` 不换引擎、取消隔离行为测试、密码框均 PASS；可检查性——`check-level: test` | Gate 通过（自动化项）；浏览器手工用例归阶段 3 |
| 2 | 2026-11-26 | `npm test` exit 0（210/210，14 个测试文件逐个 exit 0）；`npm run build` exit 0；浏览器冒烟 `browser-smoke` 18/18、`browser-smoke-2` 14/14（Playwright 自带 Chromium 加载 dist 里的扩展，脚本与日志归档在 `.devflow/translation-quality-overhaul/`）；逻辑冒烟 `popup-logic-smoke`、渲染冒烟 `popup-ssr-smoke`、`t6-behavior` 11 个场景、`t6-ssr` 7 项、SFC 编译检查均 exit 0；产物清单 54 个文件（独立共享块由 providers.js 变为 secureStorage.js，基线已更新）。审查记录 `.devflow/translation-quality-overhaul/review-phase2.md`：首轮（正确性无阻塞，2 条 P2 与 8 条 P3；安全无 P0/P1）全部处理；修复后的复核两位均无阻塞，提出的 1 条 P2 与 3 条 P3 及若干 nit 全部处理；浏览器冒烟另发现并修复密码框选区掩码绕过（验证码类输入框经选区取到的是明文）。五问：主张复核——W7、W8、W11、W15b、W16、W17b、W18b、W20b、W23、W25、W26、W28 均有测试、探针或浏览器冒烟输出对应；最小性——无新依赖，新增函数均能指回条目；新风险——已消除 Key 串台、无本机 Key 时缺少提示、密码框与验证码框选区、图片接口接受外部链接、守卫同行绕过，未消除项见 Deferred；反例——乱序返回的 Key 回填、被取代请求的迟到结果、密码框与验证码框选区、无内容可重跑时的重试按钮、删除免 Key 引擎的配置均 PASS；可检查性——`check-level: test`（另含浏览器冒烟与守卫注入测试） | Gate 通过；剩余手工用例 #22b、#23、#24、#32 归阶段 3 |
