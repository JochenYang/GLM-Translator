# AGENTS.md

GLM Translator 的项目规范。更具体的优先级：用户直接指示 > 本文 > 用户全局 `~/.zcode/AGENTS.md`。

## 项目概览

Chrome MV3 翻译扩展。技术栈：Vue 3（Options API）+ Tailwind CSS 3 + Vite（@crxjs/vite-plugin）。UI 文案中英双语（自研 i18n）。包管理用 npm（`npm test` / `npm run build` / `npm run dev`）。

## 目录结构

- `src/services/translator.js` — 翻译统一入口：provider 分发、分块、取消、历史、连接测试
- `src/services/*Translate.js` — 各引擎实现（youdao / microsoft；AI 厂商走统一 chat-completions）
- `src/config/providers.js` — **引擎与模型清单的唯一事实来源**（名称、图标、模型列表、默认模型）
- `src/utils/secureStorage.js` — 密钥只存 `chrome.storage.local`（`apiSecrets`），sync 只存元数据
- `src/utils/i18n.js` — 全部 UI 文案（zh/en 两段，键名式扁平结构）
- `src/popup/`、`src/options/` — 弹窗与设置页；`src/components/` — `ProviderSetup.vue`、`SelectMenu.vue`（通用选择器）；`src/background/` — Service Worker
- `src/utils/theme.js` — 亮暗主题：缺省跟随系统，设置页按钮切换后存 `chrome.storage.sync.theme`
- `public/rules/` — declarativeNetRequest 规则；`public/icons/` — 引擎图标

## 新增 / 修改翻译引擎的检查单

1. 引擎实现放 `src/services/`，导出 `translate(text, from, to, options)`，返回 `{ translatedText, from, to, via, detectedLanguage? }`，支持 `options.signal`（AbortSignal）
2. 免 Key 引擎：在 `providers.js` 标 `noApiKeyRequired: true`，并加入 `secureStorage.js` 的免 Key 分支与 `providerOrigins.js` 域名列表
3. 域名进 `manifest.json` 的 `host_permissions`
4. `providers.js` 加 preset 与模型列表；`i18n.js` 补齐中英键
5. `ProviderSetup.vue` 的 `getProviderLogo` 映射图标（`public/icons/*.png`）
6. 新增模型必须同步 i18n 键——`tests/unit/providerModels.test.mjs` 会拦截漂移
7. 引擎逻辑配单测（参考 `microsoftTranslate.test.mjs` 的 mock fetch 模式）

## i18n 规则

- 所有用户可见文案走 `t(key)`，zh/en 两段都要补；硬编码中文进模板视为缺陷
- `t()` 缺键时返回键名本身；做兜底必须先比较 `translated !== key`
- 模型名称显示用 `ProviderSetup.modelLabel()`，不要在模板里手拼 `provider.model.` 键

## 设计系统

样式层取自 beUI 的设计语言（近黑主色、药丸控件、16px 面板、发丝边、唯一浮层阴影）。设计稿只保留在本地、不随仓库提交；改界面以本节的规则、现有组件类和 `docs/plans/ui-redesign.md` 的记录为准。

- 颜色只用语义层，模板里禁止出现 Tailwind 调色板（`slate-*`、`white`、`blue-*`、`primary-600` 等），否则暗色下不变：
  - 成型的控件用 `src/assets/tailwind.css` 里的组件类：`.btn*`、`.input`、`.textarea`、`.badge-*`、`.alert-*`、`.card`、`.sgroup` / `.srow`、`.switch`、`.seg*`、`.tabs` / `.tab`、`.menu*`、`.plist*` / `.prow*` / `.pdetail*`
  - 零散样式用指向 `--gt-*` 变量的工具类：`text-gt-text-2`、`bg-gt-surface`、`border-gt-line`、`text-gt-danger-text` 等
  - `primary` 是主操作色（亮色近黑、暗色近白）；`accent` 是品牌蓝，只用于下拉选中勾与焦点环
  - 这些颜色不能加透明度修饰符（`/50`），需要浅色底用对应的 `-bg` 变量
- 类名不要动态拼接（`badge-${type}`、`'srow-' + v`）：Tailwind 按字面扫描，拼出来的类不会进产物且构建不报错；按状态切换时写成两边都是完整类名的分支
- 亮暗两套 token 由 `<html data-theme="dark">` 切换；新增组件类时颜色必须走变量，两套都要能看到
- 圆角：控件 `rounded-full`、面板 `rounded-2xl`、菜单项 `rounded-lg`；阴影只用 `shadow-float`
- 动效：进场 150–200ms、退场 120ms，`ease-out` 已配置为设计曲线；hover 只变色，按下才缩放；`prefers-reduced-motion` 的降级统一写在样式层
- 下拉用 `SelectMenu.vue`（原生 `<select>` 的选项面板做不出暗色）
- 可输入的区域用 `.panel-input`（与输入框同样的灰色实线描边，聚焦与拖入时变品牌蓝），只读的结果面板用发丝边 `.panel`，让用户一眼分清哪里能打字
- 输入控件（`.input`、`.textarea`、选择器触发器）的边框用 `--gt-border-input`（中灰实线），不要退回发丝边——用户反馈过淡边框等于没有边框
- 弹窗根容器 `.popup-root`：宽 480px，高度在 420–600px 之间随内容自适应，超出整体滚动；不要在译文面板里套内层滚动条
- 弹窗原文框 `.source` 随内容增高并保留右下角的原生拖拽把手；用户拖出来的高度记为下限，自动增高不能把它缩回去。文本模式下页脚用 `.panel-foot--float` 叠在输入框底部的留白上：把手落在面板最角落，字数与「Ctrl+V」提示同行、在把手上方
- 占位与示例文案不要写死会被淘汰的具体型号（如 `gpt-3.5-turbo`），示例取各厂商当前的默认模型或写通用格式
- 表单里同属一组的字段上下相邻排列（自定义接口：接口地址 → API Key → 模型），不要把连接信息和模型并排
- 不在文案里写死年份：版权行用 `t("about.copyright", { year })` 传当前年份
- toast 居中弹出：设置页用顶部居中 `.toast-region > .toast`；弹窗用底部居中 `.toast-region.toast-region--bottom > .toast`（避免挡住顶栏引擎选择器和品牌名）；不可逆操作先用原生 `<dialog class="dialog">` 确认
- 图标风格统一 stroke（`fill="none" stroke="currentColor" stroke-width="2"`）。内联 SVG 不带宽高属性，尺寸由所在组件类给（`.btn svg` 16px、`.field-link svg` 12px、`.field-error svg` 14px、`.alert svg` 16px）；新加带图标的容器时先补它的 `svg` 规则，否则会撑到 24px 以上或塌成 0×0
- 弹窗语言方向条：标签与值同一行（「源语言：自动检测」），用 `.lang-inline`，不要拆成上下两行
- 窄屏（≤600px）下操作行 `.form-actions` 换行：按钮一行，状态消息 `.form-status` 独占下一行；不要让按钮 `nowrap` 硬挤
- 改动界面后在浏览器里对照设计稿看一遍亮暗两套，不能只看构建通过

## 安全底线

- API Key / appSecret 只进 `chrome.storage.local`，永不写入 sync、日志或返回值
- 翻译请求只发往对应引擎的 preset 域名或用户自定义 URL；自定义域名走 optional host permission
- 免费逆向接口（微软 Edge 通道等）无官方 SLA，UI 文案需保留"可能失效"的说明

## 测试与发布

- `npm test` — node:test 单测（引擎签名/解析/重试、清单同步守卫）；改引擎必跑
- `npm run build` — 产物输出 `dist/`（已 gitignore）；发布/加载扩展前必须重新构建。实际是 `scripts/build.mjs`：先构建到 `dist-next/`，成功后用两次目录重命名原子换入 `dist/`，上一版留在 `dist-old/`。原因：Chrome 通常直接从 `dist/` 加载扩展，Vite 默认清空输出目录会让 SW 在窗口期启动失败并卡在坏状态；**不要绕过脚本直接跑 `vite build`，也别在 Chrome 正用着 `dist/` 时清空它**
- `npm run dev`（`vite build --watch`）仍直接写 `dist/`，只在本机开发、Chrome 没有同时从 `dist/` 加载扩展时用
- 版本号四处同步：`manifest.json`、`package.json`、`CHANGELOG.md`（新增版本条目置顶）、`README.md` 的版本徽章——`tests/unit/version.test.mjs` 会拦不一致

## Git 约定

- 提交格式 `<type>(<scope>): <subject>`，body 用 `-` 分点，末尾独立一行 `Verified: <验证结论>`
- 涉及密钥存储、权限边界的改动，提交前过一遍安全自查（输入校验、错误信息不泄露细节）
