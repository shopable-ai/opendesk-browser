# 四层能力矩阵

> 任务 OD-APP-OPPORTUNITY-FACTORY-R1 · 2026-11-29 · 架构基线 0a4f2c998f7a96a32c2188566fded8f029896f63；并行市场/Web Flow增量 261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd。静态审计和历史证据，未新运行浏览器、构建或发布。

L1原生API≠授权，L2 SDK/Host，L3 Page/Controller，L4外部服务。分组非逐method，实际操作以[src/framework/sdk/browser-contract.js](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/src/framework/sdk/browser-contract.js)与[docs/api/sidebar-tools.zh-CN.md](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/docs/api/sidebar-tools.zh-CN.md)为准。Host-only不得当普通SDK。

| ID/领域 | 证据路径 | 现状 | 复用/难度 | 权限边界 | 解锁类别 |
|---|---|---|---|---|---|
|C01 工具UI/双端|src/sidebar-tools/bridge.js; src/ui/react/tabs/tool-host.tsx; docs/api/sidebar-tools.zh-CN.md:7–31|源码接线；PC逐应用验收待核|高/低|安装身份、surface仅展示、独立草稿|Side Panel、PC、表单|
|C02 存储/导出|docs/api/sidebar-tools.zh-CN.md:450–468,565–600; src/framework/sdk/storage.js; src/ui/sidebar-tools/installation.js|合同/源码；普通32KiB/32键|高/低|storage.local、CAS、导出手势、未知读回|清单、笔记、CSV|
|C03 标签窗口|src/platform/chrome/browser-tabs.js; src/framework/sdk/browser-contract.js|Host源码；多选/分组公开方法待核|高/中|tabs、保存读回后关闭、目标身份|TabShelf、会话|
|C04 书签历史|src/platform/chrome/bookmarks-full.js; src/platform/chrome/history.js|源码；Full独立授权|高/中|bookmarks/history optional、禁止静默全量采集|书签、历史|
|C05 DOM/网页模块|docs/api/sidebar-tool-page-module.zh-CN.md; projects/reading-toc; projects/page-modifier/TEST-ACCEPTANCE.zh-CN.md|源码+局部原生，按站撤权缺口|高/中高|userScripts、站点/文档/安装代际、停止清理|阅读、修改、提取|
|C06 截图/媒体/导出|src/platform/chrome/browser-screenshot.js; src/platform/chrome/browser-downloads.js|Host源码；格式/原生待核|高/中|用户手势、明确URL、owned下载、非任意文件写入|截图、媒体|
|C07 播放控制|projects/video-speed-controller/README.zh-CN.md; projects/video-auto-skip|固定可信Host+历史原生，非通用SDK|高/中高|HTML5、目标视频独立读回、内容授权|倍速、连播|
|C08 Controller/工作流|src/platform/host/controller-methods.js; src/platform/host/authority.js; projects/webflow|执行源码；新R12仅显式none回填模式|极高/中高|任务pin、目标身份、确认/停止/unknown|受控自动化|
|C09 调度通知|docs/api/scheduled-tasks.zh-CN.md; src/platform/chrome/notifications.js|合同/源码，具体任务原生待核|高/中|alarms、MV3休眠、未知不重试|监控、提醒|
|C10 AI共享Chat|docs/api/sidebar-tools-ai.zh-CN.md:69–89; src/ui/react/components/conversation.tsx; src/ui/ai/provider-runtime.js|可信及沙箱消费者接线；真实推理待核|极高/中|ai.generate、凭据留Host、确认取消|AI知识、提示词|
|C11 市场安装更新|official-tools/catalog.json; src/sidebar-tools/official-catalog.js; src/marketplace/update-client.js|19官方条目；更新实现；非商店/支付PASS|极高/高|审阅、版本、摘要、撤权、远程逻辑|内部发行|
|C12 网络/开发者|src/platform/chrome/browser-network-observe.js; src/platform/host/sdk-methods.js|网络观察；非任意拦截|高/高|webRequest optional、debugger/DNR裁剪、脱敏|QA、网络诊断|
|C13 账号云服务|src/sidebar-tools/recovery/account.js; src/cloud-control|current返回null；通用同步未证明|高/高|服务端认证、租户隔离、字段同意、退出撤下|团队、同步|
|C14 UI/预览构建语言|scripts/build-sidebar-tool.mjs; scripts/sidebar-preview-kit.mjs; docs/api/sidebar-tool-localization.zh-CN.md; .agents/workflows/extension-creation.md|原打包和规范；独立构建未证|极高/低|候选SHA、同源、可信与沙箱隔离|全部|
|C15 运营反馈|src/analytics/collector.js; src/analytics/contract.js|默认consent:false；真实漏斗未验证|高/中|同意撤回、最少字段、无正文凭据|增长实验|
|C16 本地文件/Markdown|manifest.json; src/entrypoints/markdown-viewer.js; projects/markdown-viewer/ACCEPTANCE-R1.1.zh-CN.md|临时文件双浏览器各T01–23；原件未测|高/中|file URL独立许可、本地默认|文档阅读|

优先：C05按站撤权，Page Modifier与第二真实消费者证明共性再修Authority；C02 TabShelf/知识库测32KiB实际不足再评估既有App Service或专用存储、CAS/迁移；C03原生多选/分组核方法，存储读回后关闭；C13查真实账号、两账号同名、同意字段、退出撤下、离线；C11/C14仅两个真实独立用途成立再裁剪构建；C15验证同意撤回、无正文凭据。公共UI/AI/存储/DOM/工作流复用优先。不造万能API，外部服务需独立授权和成本。
