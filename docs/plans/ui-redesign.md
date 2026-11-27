# 界面重设计落地（ui-redesign）

- Status: done
- Plan date: 2026-11-27
- Release: 1.9.0（`CHANGELOG.md` 已置顶条目；提交前 `tests/unit/version.test.mjs` 守卫四处同步）
- Risk: medium

> 状态列是唯一进度源：Gate 通过前必须逐行更新该阶段条目；禁止用「本轮完成度」之类的汇总段代替状态列。

## Goal / Why

把已确认的 beUI 风格设计稿（`原型/GLM-Translator-弹窗.html`、`原型/GLM-Translator-设置页.html`，设计稿只保留在本地、不随仓库提交）落地为 Vue 3 + Tailwind 3 实现：弹窗、设置页、暗色模式与设置页顶栏的主题切换按钮。动机：用户确认「整体没问题，除了主题模式切换可以做成按钮，其他就可以落地了」。成功标准：Test plan 全部 PASS 且独立审查无阻塞项；翻译、存储、密钥处理逻辑不变。

## Scope

- Must-have: 设计 token 与组件类（亮/暗）；主题工具与设置页主题按钮；新增 i18n 键（中英）；通用选择器组件；`Popup.vue`、`Options.vue`、`ProviderSetup.vue` 模板重写；`AGENTS.md` 设计系统一节同步。
- Out of scope: 翻译/分块/取消/存储逻辑；划词结果窗（content script）；历史记录数据结构（不补引擎名）；玻璃拟态；触屏手势；新的运行时依赖。

## Ruled out

| 方案 | 为什么排除 |
|---|---|
| 直接安装 beUI 组件 | beUI 是 React 库，无法用于 Vue 3；只借设计语言 |
| 只跟随系统、不做切换按钮 | 用户决定做成按钮 |
| 亮/暗/跟随系统三态开关 | 用户只要求按钮；二态切换足够，首次默认跟随系统 |
| 设置页保留卡片网格、只换皮 | 设计稿的主从布局已获用户确认 |
| 用原生 `<select>` 加样式 | 原生下拉的选项面板无法随主题着色，做不出暗色 |
| 模型二级菜单只列「已保存的配置」 | 每个厂商只有一条配置，免 Key 引擎在二级菜单里永远只有一个选项，用户切不了模型；改为直接列预设模型，选中后用现有保存函数更新该引擎配置的 `model` |
| 文本框 Enter 立即翻译 | 现有逻辑是输入防抖自动翻译，加 Enter 需要改防抖（取消待触发请求），属于翻译流程改动，不在本轮范围 |
| 为「需要密钥但尚未配置」的引擎在模型二级菜单里新建一条无密钥配置 | 选了模型也用不了，只会把用户带进「触发器显示可用、翻译却失败」的状态；函数层面改为给出「先去配置」提示 |
| 原文面板用虚线描边区分输入区 | 用户看过落地效果后要求实线；改为比译文面板更明显的灰色实线描边 |
| 文案里写死版权年份 | 每年都要手改；改为 `t("about.copyright", { year })` 传当前系统年份 |

对设计稿的有意偏离：
- 需要 API Key 且尚未配置的引擎，行尾不显示箭头、不提供模型二级菜单。
- 用户看过落地效果后调整：弹窗宽度 420px → 480px；原文面板用比译文面板更明显的灰色实线描边（`.panel-input`）；所有输入控件的边框由发丝边改为中灰实线；自定义接口的地址字段标明「接口地址（Base URL）」并排在 API Key 上方、模型之下；版权年份跟随系统；弹窗高度在 420–600px 之间自适应、超出整体滚动（不再在译文面板里套内层滚动条）；原文框保留右下角拖拽把手、不再限 180px；文本模式下页脚叠在输入框底部留白上，把手落在面板最角落，字数与提示同行。设计稿已同步（仅本地保留）。

## Ownership & contracts

- 基础层（同一 owner，串行）：`src/assets/tailwind.css`、`tailwind.config.cjs`、`src/utils/theme.js`、`src/components/SelectMenu.vue`、`src/utils/i18n.js`、`src/popup/index.js`、`src/options/index.js`、`src/options/index.html`。
- 界面层（两个 owner 并行，按文件所有权）：A 只改 `src/popup/Popup.vue`；B 只改 `src/options/Options.vue`、`src/components/ProviderSetup.vue`。
- 契约：界面层只消费基础层提供的 `--gt-*` 变量、组件类、`SelectMenu` 的 props/emits、`theme.js` 的导出与 i18n 键；界面层不得改翻译、存储、`secureStorage` 调用与 `classifyMessagingError` 相关逻辑（`tests/unit/messagingErrors.test.mjs`、`tests/unit/helpers.test.mjs` 对源码有断言）。

## Work items

| # | 类目 | 内容 | 状态 |
|---|------|------|------|
| W1 | P0 | `tailwind.css`：`--gt-*` 亮/暗 token、`[data-theme="dark"]` 覆盖、组件类按设计稿重写；`tailwind.config.cjs` 的 `darkMode` 与圆角、字体 | [x] |
| W2 | P0 | `src/utils/theme.js`：读取/应用/切换主题，存 `chrome.storage.sync.theme`，缺省跟随系统；入口挂载前应用，监听 `storage.onChanged` 与 `matchMedia` | [x] |
| W3 | P0 | `i18n.js` 补设计稿新增键（zh/en 同步） | [x] |
| W4 | P0 | `src/components/SelectMenu.vue`：药丸触发器 + 浮层，支持分组与键盘（方向键、Home/End、Esc、Enter），点击外部关闭，退场 120ms | [x] |
| W5 | P0 | `Popup.vue` 模板重写：方向条、引擎触发器与分组下拉、模型二级菜单、原文/译文面板、各状态、提示条、toast | [x] |
| W6 | P0 | `Options.vue` 模板重写：顶栏（主题按钮、语言切换、版本）、胶丸页签、通用设置行、历史与确认框、关于 | [x] |
| W7 | P0 | `ProviderSetup.vue` 模板重写：主从布局、配置卡、表单校验态、密钥只显示掩码 | [x] |
| W8 | P2 | `AGENTS.md` 设计系统一节按新 token 与组件类更新（含类名不要动态拼接、输入区虚线描边） | [x] |
| W9 | P1 | 单测：主题纯函数（缺省、非法值、切换）；设计配置守卫（缓动键名、content 扫描、暗色选择器）；`pickActiveConfigId` 不跨厂商 | [x] |
| W10 | P1 | 用户反馈：弹窗宽度 480px；原文面板用比译文面板更明显的灰色实线描边（`.panel-input`），聚焦范围只认文本框；设计稿同步 | [x] |
| W11 | P0 | 审查修复：为「非当前引擎」选模型时不再写错配置（`pickActiveConfigId` 纯函数 + 守卫单测）；两个手写菜单的单停靠点与 Tab 焦点；点击当前引擎不再重译；`aria-expanded` 在退场开始即变假；页签 `aria-controls` 只指向存在的面板；密钥不回显时测试与保存沿用本机密钥 | [x] |
| W12 | P1 | 用户反馈：版权年份跟随系统（`about.copyright` 改为 `{year}` 占位）；自定义接口地址字段标明「接口地址（Base URL）」，占位文案给出示例地址 | [x] |
| W13 | P1 | 用户反馈：自定义接口表单改为接口地址 → API Key → 模型，各占整行；所有输入控件边框改为中灰实线（`--gt-border-input`）；弹窗高度在 420–600px 间自适应、超出整体滚动（`.popup-root`），去掉译文区内层滚动，译文增长时自动滚到最新行 | [x] |
| W14 | P2 | 用户反馈：过时的占位文案（`gpt-3.5-turbo`）改为当前示例；弹窗原文框保留右下角的原生拖拽把手，去掉 180px 内部滚动上限，用户拖出来的高度作为自动增高的下限 | [x] |
| W15 | P1 | 用户反馈：版本号升到 1.9.0（`manifest.json` / `package.json` / `CHANGELOG.md` / README 徽章）并加版本同步守卫单测；模型框的占位不再点名任何型号，改为「按接口文档填写模型 ID」并在下方说明怎么填（区分大小写、以服务商模型列表为准） | [x] |
| W16 | P1 | 安全审查：自定义接口改了地址（origin 变化）后不再沿用已存密钥，「已设置」徽章同步消失，测试与保存按钮禁用，需为新地址重新输入（`storedKeyApplies`）；设计稿目录不随仓库提交 | [x] |
| W17 | P1 | 用户反馈：字数与拖拽把手的布局。前两轮理解有偏差（先把字数挪到标题行，再放进输入框内角标），最终按用户说明：文本模式下页脚叠在输入框底部的留白上（`.panel-foot--float`），把手落在面板最角落，字数与「Ctrl+V」提示同行、在把手上方 | [x] |
| W18 | P1 | 用户反馈：弹窗语言方向条改为同行并列（「源语言：自动检测」/「目标语言：中文」），新增 `popup.sourceLanguageInline` / `popup.targetLanguageInline` 文案键，检测到的语种作为值的弱化后缀 | [x] |
| W19 | P1 | 全站样式审查后修复的缺陷：错误提示图标无尺寸撑到 465px；「获取 API Key」链接图标 34px、文字折成三行；「清空历史」「删除」按钮里的图标 0×0 不可见；黑名单文本域只有两行高、三行占位被裁；窄屏下带状态消息的操作行横向溢出、状态被挤成 9 行 | [x] |
| W20 | P2 | 用户确认采纳的四项设计微调：弹窗 toast 改底部居中（`.toast-region--bottom`）避免挡住顶栏；等宽输入框/文本域占位文字改用正文字体；通用设置最短选中字符数输入框缩窄为 `96px`、数字右对齐、隐藏原生上下箭头；触屏设备（`@media (hover: none)`）常显翻译历史复制按钮 | [x] |

## Phases

| 阶段 | 包含条目 | Gate |
|------|----------|------|
| 1 基础层 | W1, W2, W3, W4, W9 | 条目全 [x]，T1、T2、T3 的单测部分 PASS |
| 2 界面层 | W5, W6, W7 | 条目全 [x]，T4–T9、T12 PASS，reviewer 无阻塞发现 |
| 3 收尾 | W8 | T10、T11 PASS |

## Affected behaviors

| 行为 | 类型 | 位置 |
|---|---|---|
| 弹窗外观与引擎/模型选择方式 | modified | `src/popup/Popup.vue` |
| 设置页导航、翻译服务页布局、通用设置控件形态 | modified | `src/options/Options.vue`、`src/components/ProviderSetup.vue` |
| 暗色模式与主题切换按钮 | added | `src/utils/theme.js`、`src/options/Options.vue` |
| 历史清空前的确认框 | added | `src/options/Options.vue` |
| 设计 token 与组件类 | modified | `src/assets/tailwind.css` |

## Test plan

| # | 用例 | 输入/操作 | 预期 | 验证方式 | 结果 |
|---|------|-----------|------|----------|------|
| 1 | 全量单测 | `npm test` | 全部通过（含 i18nHardcoded、providerModels、对 Popup/ProviderSetup 源码的断言） | `npm test` | PASS (npm test, 2026-11-27) |
| 2 | 构建 | `npm run build` | exit 0 | `npm run build` | PASS (npm run build, 2026-11-27) |
| 3 (W2, W9) | 主题 | 无存储 + 系统暗色；点按钮；非法存储值 | 跟随系统；切换后写入 `theme` 并重开保持；非法值回落系统 | `node --test tests/unit/theme.test.mjs` + 冒烟脚本 | PASS (node --test tests/unit/theme.test.mjs + 冒烟脚本, 2026-11-27) |
| 4 (W5) | 弹窗引擎下拉 | 480 宽打开下拉 | 12 个引擎按「免配置 / 需要 API Key」分组；未配置项带徽章；选中未配置引擎出现提示条与「去设置」；多模型引擎二级菜单选模型后触发器更新 | 冒烟脚本 + 截图 | PASS (冒烟脚本 + 截图, 2026-11-27) |
| 5 (W5) | 弹窗其余交互 | 交换语言、复制、选择图片 | 源/目标互换；复制出现 toast；图片模式出现固定引擎提示条且引擎触发器禁用 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 6 (W6, W7) | 设置页翻译服务 | 选中已保存配置/未配置引擎/自定义 API | 详情卡随之切换；密钥输入框不出现明文；自定义 API 显示地址字段与校验提示；测试连接与保存流程可用 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 7 (W6) | 通用设置 | 切换开关、分段、风格卡、字符数 | 状态写入存储并出现「设置已保存」 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 8 (W6) | 历史清空 | 点清空 → 取消；再点 → 确认 | 取消不删除；确认后显示空态 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 9 (W3) | 中英切换 | 切到 English 后看三个界面 | 无中文残留；新增键两种语言都有文案 | `npm test`（i18n 一致性）+ 截图 | PASS (npm test（i18n 一致性）+ 截图, 2026-11-27) |
| 10 | 窄屏 | 设置页 390 宽 | 单栏、无横向溢出 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 11 | 减少动效 | `prefers-reduced-motion: reduce` | 过渡与动画被关闭 | 冒烟脚本 emulate + 计算样式 | PASS (冒烟脚本 emulate + 计算样式, 2026-11-27) |
| 12 (W4) | 键盘 | Tab 到选择器，方向键、Enter、Esc | 可展开、可选择、Esc 关闭；焦点环可见 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 13 (W10) | 弹窗宽度与输入区 | 打开弹窗读计算样式并截图 | 根容器 480px；原文面板为实线且边框色明显深于译文面板（50% 灰 vs 6%）；亮暗两套截图可辨 | 冒烟脚本 + 截图 | PASS (冒烟脚本 + 截图, 2026-11-27) |
| 14 (W11) | 为非当前引擎选模型 | 当前用 deepseek，在 glm 的二级菜单里选模型（审查方探针） | deepseek 的配置与选中状态完全不变；glm 无配置时给出「先去配置」提示而不是静默返回 | `node --test tests/unit/providerConfigs.test.mjs` + `.tmp/review2/choose-model-probe.mjs` | PASS (node --test tests/unit/providerConfigs.test.mjs + .tmp/review2/choose-model-probe.mjs, 2026-11-27) |
| 15 (W7, W11) | 已存密钥的引擎 | 造一条带占位密钥的配置，拦截网络后点测试连接与保存 | 输入框为空且显示「已设置」；请求头带上密钥并显示失败结果；保存成功且原密钥保留 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 16 (W6) | 四个页签的面板 | 逐个点页签读面板高度与文本 | 每个面板高度大于 150px 且有内容（关于页曾因后台标签页动画冻结被截成空白，属截图伪影） | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 17 (W6) | 历史记录展开 | 长译文默认三行，点展开 | `line-clamp` 从 3 变为 none，`aria-expanded` 翻转 | 冒烟脚本 + `.tmp/review2/browser-probe3.mjs` | PASS (冒烟脚本 + .tmp/review2/browser-probe3.mjs, 2026-11-27) |
| 18 (W12) | 版权年份 | 打开关于页读版权行 | 包含当前系统年份，且不含写死的旧年份 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 19 (W12) | 自定义接口地址字段 | 选中「自定义API」读地址字段的标签 | 标签含「Base URL」 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 20 (W13) | 自定义接口字段顺序 | 选中「自定义API」读三个输入框的纵坐标 | 接口地址在最上，API Key 其下，模型最后 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 21 (W13) | 输入框边框 | 读 API Key 输入框与卡片容器的边框色 | 输入框边框色明显深于卡片的发丝边 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 22 (W13) | 弹窗高度策略 | 读根容器的计算样式与实际高度 | 宽 480；`min-height` 420、`max-height` 600、`overflow-y` auto；短内容时停在下限，长内容整体滚动（图片模式截图显示滚到了最新译文） | 冒烟脚本 + 截图 | PASS (冒烟脚本 + 截图, 2026-11-27) |
| 23 (W14) | 原文框拖拽把手 | 读计算样式；填 14 行长文；用鼠标把右下角把手往下拖 60px；再改成短内容 | `resize: vertical`；长文后高度 330px（超过旧的 180 上限）；拖后 390px；再输入仍为 390px | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 24 (W14) | 占位文案 | 读自定义接口模型框的占位文本 | 不再出现 `gpt-3.5-turbo` | 冒烟脚本（`npm test` 的 i18n 一致性）+ 截图 | PASS (npm test, 2026-11-27) |
| 25 (W15) | 版本号同步 | `node --test tests/unit/version.test.mjs`；打开关于页读版本徽章 | 清单、包信息、更新日志最新条目、README 徽章同为 1.9.0；关于页显示 v1.9.0 | `node --test tests/unit/version.test.mjs` + 冒烟脚本 | PASS (node --test tests/unit/version.test.mjs + 冒烟脚本, 2026-11-27) |
| 26 (W15, W17) | 字数与把手的布局 | 读原文面板里提示、字数、输入框与面板的位置关系 | 字数与「Ctrl+V」提示同一行（垂直中心差小于 4px）；字数在输入框底边之上至少 14px（把手上方）；字数靠右（距面板右边不超过 28px）；输入框底边贴着面板底边（把手在最角落） | 冒烟脚本 + 截图 | PASS (冒烟脚本 + 截图, 2026-11-27) |
| 27 (W15) | 模型框的填写说明 | 读自定义接口模型框的占位与下方提示 | 占位不含任何具体型号；提示说明区分大小写、以服务商模型列表为准 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 28 (W16) | 自定义接口改地址 | 已保存自定义配置（带占位密钥）→ 改地址 origin → 改回 | 同地址：「已设置」徽章显示、测试与保存可用；改后：徽章消失、两者禁用；改回：恢复 | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 29 (W18) | 弹窗语言方向条 | 读两个语言触发器里标签与值的位置关系和容器高度 | 标签与值垂直中心差 ≤ 6px（同一行）；方向条高度 ≤ 52px；两个触发器都不裁剪 | 冒烟脚本 + 截图 | PASS (冒烟脚本 + 截图, 2026-11-27) |
| 30 (W19) | 内联 SVG 尺寸 | 量「获取 API Key」链接图标、错误提示图标、清空历史与删除按钮图标 | 链接图标 12px 且链接单行（≤32px）；错误图标 14px；清空与删除图标 ≥12px | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 31 (W19) | 黑名单文本域 | 读 `scrollHeight` 与 `clientHeight` | 占位三行完整显示（scrollHeight ≤ clientHeight） | 冒烟脚本 | PASS (冒烟脚本, 2026-11-27) |
| 32 (W19) | 窄屏操作行 | 390px 宽 + 已保存配置 + 拦截网络返回长错误后点测试连接 | 操作行不横向溢出，整页无横向滚动，状态区高度 ≤ 60px | 冒烟脚本 + 截图 | PASS (冒烟脚本 + 截图, 2026-11-27) |
| 33 (W20) | 四项设计微调 | 弹窗复制触发 toast；通用设置读数字框与后缀位置；自定义API读模型框 `::placeholder` 字体 | 弹窗 toast 在底部不遮顶栏；数字框宽 ≤ 100 且右对齐、不遮后缀；等宽输入框占位用正文字体 | 冒烟脚本 + 截图 | PASS (冒烟脚本 + 截图, 2026-11-27) |

## Verification commands

- `npm test`
- `npm run build`
- `node .tmp/ui-landing-smoke.mjs`
- `node --test tests/unit/version.test.mjs`

## Deferred

| 项 | 为什么本轮不做 | 何时该回来 |
|---|---|---|
| 历史记录显示引擎名 | 需要改历史数据结构，旧记录无此字段 | 用户提出时 |
| 列表框的输入定位（type-ahead） | 设计稿未包含，工作量与收益不匹配 | 做无障碍专项时 |
| 划词结果窗的视觉统一 | 在 content script 内，范围已排除 | 单独立项 |
| 弹窗引擎切换与模型保存的读-改-写互斥 | 两次存储读写之间的毫秒级窗口，人类操作几乎不可达；审查方读代码提出、未能复现 | 出现丢改动报告时 |
| 弹窗 `resultArea` 相关的三段旧高度逻辑 | 面板已独立、`ref` 未绑定，函数空跑但无行为影响 | 下次动弹窗脚本时清理 |
| 模型二级菜单行尾箭头的无障碍语义 | 它是选项按钮内的 `span`，键盘有方向键等价操作；改成按钮会嵌套交互元素 | 做无障碍专项时 |
| 删除配置与保存失败仍用原生 `confirm` / `alert` | 既有行为，不是本次引入；与历史清空的页内对话框风格不一致 | 统一对话框时 |
| 弹窗 toast 退场动画、流式结果区的播报频率 | 需要改 toast 与流式渲染逻辑 | 做动效或无障碍专项时 |
| 设置页两个 toast 容器可能重叠 | 分属不同页签，触发场景不同 | 收到反馈时 |

## Rollback

三个界面文件、样式层、`theme.js` 与 `src/utils/providerConfigs.js` 作为一次改动整体回退即可；`chrome.storage.sync.theme` 是新增键，残留无害。`manifest.json` 新增了 `minimum_chrome_version: "111"`（`oklch()` / `color-mix()` 的门槛），回退样式层时一并去掉。旧的 `.select` / `.notice-*` / `.nav-item` 组件类已随模板重写删除，回退模板时需一并恢复样式。

## Phase log

| 阶段 | 日期 | 证据 | 结论 |
|------|------|------|------|
| 1 基础层 | 2026-11-27 | `npm test` 223 pass（含 theme 5、uiDesignTokens 4）；`npm run build` exit 0；`.tmp/review-sm-probe.mjs` 25/26（1 条为保留的「点触发器即切换」语义）；`.tmp/sm-reopen-probe.mjs` 4/4；`.tmp/review-selector-diff.mjs` 组件类缺失 0。五问：主张复核—原为假的三条主张（焦点 3:1、beUI 曲线、退场中重开）修复后由命令证实；最小性—无新依赖，死变量已删；新风险—组件类裁剪、Chrome 版本门槛已修；反例—退场中重开、禁用项焦点两条负向用例 PASS；可检查性—check-level test（缓动键名、content 扫描、暗色选择器）。审查：`.devflow/ui-redesign/review-phase1.md` | Gate 通过，可进入阶段 2 |
| 2 界面层 | 2026-11-27 | `npm test` 223 pass；`npm run build` exit 0；`node .tmp/ui-landing-smoke.mjs` 49/49（exit 0）；审查方探针 `browser-a11y-probe.mjs` 26/27（1 条为 `aria-controls` 断言口径）、`browser-probe2.mjs` 14/14、`browser-probe3.mjs` 全部符合、`choose-model-probe*.mjs` 核心断言符合。五问：主张复核—P1（跨引擎写配置）修复后探针显示当前配置与选中状态不变；最小性—新增 `providerConfigs.js` 可指回 W11；新风险—密钥回退值只在内存，`outerHTML` 不含明文；反例—非当前引擎选模型、点当前引擎不重译、未配置引擎不新建配置三条负向用例 PASS；可检查性—check-level test（`pickActiveConfigId`）与 smoke（其余）。审查：`.devflow/ui-redesign/review-phase2.md` | Gate 通过，可进入阶段 3 |
| 3 收尾 | 2026-11-27 | `AGENTS.md` 设计系统已更新；窄屏、减少动效、版权年份、Base URL 标签与字段顺序、输入框边框、弹窗高度策略、原文框拖拽把手、字数位置、模型框填写说明、自定义接口改地址不沿用旧密钥、语言方向条同行、内联 SVG 尺寸、黑名单占位、窄屏操作行各条包含在冒烟 65/65 内（exit 0）；版本号四处同步由 `tests/unit/version.test.mjs` 守卫（`npm test` 227 pass）；用户反馈的各项经亮暗截图、计算样式与真实鼠标拖拽确认（原文面板与输入框边框 50% 灰、译文面板与卡片 6%；弹窗 480 宽、420–600 高、超出整体滚动；原文框长文 330px、拖后 390px、再输入不缩回；字数在把手上方、与提示同行）。全站样式审查用真实浏览器量出五处缺陷（465px 的错误图标、34px 的链接图标、0×0 的按钮图标、被裁的占位、窄屏溢出），修复后复测通过。五问：主张复核—截图、计算样式与真实鼠标拖拽；最小性—仅样式规则、文案与几行模板；新风险—弹窗整体滚动后下拉菜单在 420 下限内不会被裁剪（菜单底边约 364px）；自定义接口改地址沿用旧密钥的风险已由安全审查发现并修复；反例—减少动效下动画时长 0.001s；可检查性—check-level test（版本同步、`pickActiveConfigId`）、prose 与 smoke。审查：`.devflow/ui-redesign/review-phase2.md`、`.devflow/ui-redesign/review-guard.md` | Gate 通过 |