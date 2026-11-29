# GLM Translator 划词翻译扩展

<div align="center">

![GLM Translator Logo](public/icons/icon128.png)

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.10.0-brightgreen.svg)]()
[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue.svg?logo=google-chrome)]()
[![AI Powered](https://img.shields.io/badge/AI-Powered-orange.svg)]()
[![Vue.js](https://img.shields.io/badge/Vue.js-3.x-4FC08D.svg?logo=vue.js)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF.svg?logo=vite)](https://vitejs.dev/)

</div>

## 📝 项目介绍

GLM Translator 是一款浏览器划词翻译扩展，支持多种语言互译。内置 6 个免 Key 翻译引擎（微软、谷歌、腾讯交互翻译、腾讯混元翻译、有道、哔哩哔哩），并集成 6 家 AI 翻译服务（智谱 GLM、火山引擎、硅基流动、腾讯混元、阿里通义、DeepSeek）与自定义 OpenAI 兼容接口，可在弹窗中随时切换引擎和模型。

## ✨ 功能特点

### 免 Key 翻译引擎

- **微软免费翻译** - 基于微软 Edge 翻译接口，无需 API Key
- **谷歌免费翻译** - 基于 Google 翻译接口，无需 API Key
- **腾讯交互翻译** - 腾讯 TranSmart 引擎，国内服务器直连
- **腾讯混元翻译** - 腾讯「Hy 翻译」扩展背后的混元翻译网页接口，匿名登录、流式返回，支持繁体中文
- **有道免费翻译** - 基于有道词典网页接口，适合中英短语；长句与日文质量有限
- **哔哩哔哩翻译** - Index-Translate 系列模型，同时负责图片翻译

> 免 Key 引擎使用公开接口，没有官方可用性承诺，可能限流或随时失效。

### AI 翻译服务

- **智谱 GLM**、**火山引擎**（豆包）、**硅基流动**、**腾讯混元**、**阿里通义**（Qwen-MT 等）、**DeepSeek**
- **自定义 API** - 支持任意兼容 OpenAI Chat Completions 格式的服务
- 各厂商可用模型以设置页的模型下拉为准，默认已选中推荐模型

### 核心功能

- **划词翻译** - 支持选中文本后立即翻译或显示图标；结果窗支持原文/译文对照、语言切换、进度与 Esc 关闭
- **右键菜单** - 右键快捷翻译选中文本
- **快捷键** - `<kbd>Alt+T</kbd>` 打开翻译工具，`<kbd>Alt+G</kbd>` 翻译选中文本
- **图片翻译** - 在弹窗中选择、粘贴或拖入图片，识别文字后翻译，译文流式返回；该通道固定由哔哩哔哩翻译提供，不受引擎选择影响
- **弹窗引擎切换** - 在翻译弹窗直接切换引擎与模型，无需进入设置页
- **智能语言检测** - 源语言为「自动」时本地检测语种并显示
- **多语言支持** - 支持 20+ 种语言互译
- **多配置管理** - 多套服务商配置切换；API Key 仅存本机 local，不写入 sync
- **翻译历史** - 仅保存在本机，可在设置中查看与清空
- **划词黑名单** - 可按域名禁用划词翻译
- **连接测试** - 保存前验证服务商地址与密钥

## 🔧 安装方法

### 从源码构建

1. 克隆仓库

```bash
git clone https://github.com/JochenYang/GLM-Translator.git
cd GLM-Translator
```

2. 安装依赖

```bash
npm install
# 或使用 pnpm
pnpm install
```

3. 构建扩展

```bash
npm run build
```

4. 在浏览器中加载扩展
   - 打开浏览器的扩展管理页面
   - 启用开发者模式
   - 点击"加载已解压的扩展程序"
   - 选择项目的 `dist` 目录

### 从商店安装

- Chrome Web Store：即将上线，敬请期待...
- Edge Add-ons：即将上线，敬请期待...

## 🚀 使用说明

### 基本使用

1. **划词翻译**：选中网页上的文本，根据设置会自动翻译或显示翻译图标
2. **右键菜单**：选中文本后，右键点击并选择"翻译选中的文本"
3. **弹出窗口**：点击浏览器工具栏中的扩展图标，打开翻译弹窗；可在弹窗内切换引擎与模型
4. **图片翻译**：在弹窗中点击「选择图片」、粘贴或拖入图片，识别文字后翻译（固定使用哔哩哔哩翻译，译文流式显示）
5. **快捷键使用**：
   - **Alt+T** - 打开翻译工具
   - **Alt+G** - 翻译选中的文本

### 设置选项

1. 点击扩展弹窗右上角的设置图标或右键点击扩展图标选择"选项"
2. 在设置页面中可以配置：
   - 翻译服务提供商（5 个免 Key 引擎 / 6 家 AI 服务商 / 自定义 OpenAI 兼容接口）
   - API 密钥、模型与自定义地址（Key 仅保存在本机）
   - 默认源语言和目标语言
   - 翻译风格（忠实 / 口语化，仅影响 AI 引擎，默认忠实）
   - 是否保存翻译历史（历史只保存在本机）
   - 划词触发方式、最短选中长度、域名黑名单
   - 翻译历史查看与清空
3. 快捷键可在浏览器的扩展管理页面（`chrome://extensions/shortcuts` 或 Edge 对应页面）中查看或修改

### 翻译服务配置

各 AI 服务商都只需填写 API Key，模型在设置页的下拉中选择，默认已选中推荐模型。

#### 智谱 GLM
- 访问 [智谱AI开放平台](https://open.bigmodel.cn/) 获取 API Key

#### 火山引擎
- 访问 [火山方舟控制台](https://console.volcengine.com/ark) 创建 API Key
- 在本扩展的模型下拉里直接选模型即可，无需创建推理接入点

#### 硅基流动
- 访问 [硅基流动平台](https://siliconflow.cn/) 获取 API Key

#### 腾讯混元
- 开通腾讯云 [TokenHub](https://cloud.tencent.com/document/product/1823/132252) 并创建 API Key（原混元平台已停止新购）
- 不想申请 Key 可直接在「免配置」分组选用「腾讯混元翻译」：走混元翻译网页接口，匿名登录即可使用，非官方接口、可能限流

#### 阿里通义
- 访问 [阿里云百炼平台](https://bailian.console.aliyun.com/) 获取 API Key

#### DeepSeek
- 访问 [DeepSeek 平台](https://platform.deepseek.com/) 获取 API Key

#### 自定义 API
- 填写兼容 OpenAI Chat Completions 的接口地址、API Key 与模型名称；非本机的普通 HTTP 地址会明文传输密钥，建议使用 HTTPS

## 🔨 技术架构

- **前端框架**：Vue.js 3.x
- **构建工具**：Vite 6.x
- **UI 框架**：Tailwind CSS 3.x
- **浏览器扩展**：Chrome Extension Manifest V3
- **打包插件**：@crxjs/vite-plugin
- **测试**：Node.js 内置 test runner（`npm test`）

## 👥 贡献指南

欢迎贡献代码、报告问题或提出新功能建议！

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 打开一个 Pull Request

## 📋 更新日志

完整版本历史请查看 [CHANGELOG.md](CHANGELOG.md)。

## 🗓️ 未来计划
- [x] 翻译历史记录
- [x] 图片翻译
- [ ] 优化翻译结果展示动画
- [ ] 添加翻译质量评估
- [ ] 支持批量文本翻译
- [ ] 添加用户偏好学习

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 👨‍💻 作者

- JochenYang - [GitHub](https://github.com/JochenYang)

## 🙏 致谢

感谢以下服务提供商：
- 智谱AI、字节跳动（火山引擎/豆包）、硅基流动、腾讯（混元/交互翻译）、阿里云（通义千问）、DeepSeek
- 哔哩哔哩（Index-Translate）、谷歌翻译、微软翻译、有道翻译

---

<div align="center">

**GLM Translator** - 让翻译更简单，让阅读无国界

</div>
