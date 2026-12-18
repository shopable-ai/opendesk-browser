# OpenDesk Browser 框架全景

OpenDesk Browser（GrayDove）把三类项目放在同一个 Chrome 扩展里运行。**Controller 从页面外操作浏览器，Page 脚本在网页内改动内容，Sidebar Tool 在侧栏提供应用界面。** 已有网站还可以通过扩展约定的入口发起操作。

[网页发起 Cookie JSON 导入](web-to-extension.zh-CN.md) · [全部流程图](diagrams/README.zh-CN.md) · [开发 API](../../api/README.md) · [历史示例与设计依据](framework-reference.zh-CN.md)

![从左向右看三类项目和网站接入的运行位置与操作路径。可信侧栏承接交互，后台处理事件，本机连接按需启用。](diagrams/browser-overview.svg)

[放大框架图](diagrams/browser-overview.svg) · 图中每一行都可以单独读。最下方列出共用服务，具体请求只经过需要的部分。

## 先选入口

| 要做的事 | 选什么 | 代码在哪里运行，结果去哪里 |
| --- | --- | --- |
| 打开网页，填表，等结果，再读下一页 | [Controller 任务](../../api/controller.zh-CN.md) | 任务在独立 Worker 运行，通过 `page` 和 Locator 定位目标。任务宿主 RunHost 管理运行、停止与结果。 |
| 进入订单页就显示一个统计按钮 | [Page 用户脚本](../../api/page-userscript.zh-CN.md) | 脚本在获准文档的 `USER_SCRIPT` 环境中使用 `document`。按钮和监听器可在入口函数结束后继续工作。 |
| 在侧栏做一个能保存设置的工具 | [Sidebar Tool](../../api/sidebar-tools.zh-CN.md) | 工具界面在独立沙箱 iframe 运行，向可信侧栏发出请求，处理返回的数据或错误。 |
| 在自己的网站上放一个「导入本页 Cookie」按钮 | [网页接入](web-to-extension.zh-CN.md) | 网站提供按钮和数据。扩展的隔离脚本接收真实点击，可信侧栏让用户审阅并确认。写入结果在侧栏显示。 |

多文件 Controller 和 Page 项目使用 [Program 项目配置](program-project-authoring-r1.zh-CN.md)。侧栏工具使用独立的 [工具配置与安装包](../../api/sidebar-tool-development.zh-CN.md)。网页接入要按具体功能选择协议。

## 扩展内部怎样协作

**网页一侧**　网站脚本运行在 `MAIN`。扩展的内容脚本运行在 `ISOLATED`。两者看得到同一份页面 DOM，但各自拥有独立的 JavaScript 全局对象。用户安装的 Page 脚本还有自己的执行环境。因此，网页能看见扩展发布的标记，却不能仅凭标记调用浏览器特权。

**侧栏一侧**　可信侧栏是扩展自己加载的界面，负责运行任务、装载工具、展示权限和确认请求。安装的工具只能通过受限接口申请操作。以 Cookie Editor 为例，工具界面负责管理 Cookie，网页导入的确认由可信侧栏掌握。

**后台与平台**　后台 Service Worker 接收事件、核验消息来源、协调服务。涉及浏览器能力时，宿主按调用者、授权范围和目标检查请求，平台适配器再调用 Chrome。需要本机目录等功能时，扩展还可通过 Native Messaging 连接已配对的本机程序。网页导入 Cookie 在浏览器内完成。

### 三条常见调用路径

1. **自动化**　侧栏中的 RunHost 申请运行许可、建立[运行上下文](../../../src/framework/context.js)并启动沙箱。Worker 通过 `page` 代理请求操作，[宿主授权模块](../../../src/platform/host/controller-methods.js)核对任务归属和权限，[浏览器驱动](../../../src/framework/control/native-driver.js)检查标签页、框架、文档与来源，再执行并返回结果。页面导航后要重新确认目标。
2. **网页增强**　安装并启用 → 网址与注入时机匹配 → Page 脚本在目标文档运行 → 直接读写 DOM。停用会影响后续运行，已发生的页面改动未必能撤销。
3. **工具调用**　沙箱工具发出 `OpenDeskTool.request` → 可信侧栏核对安装身份和能力 → 对应服务执行 → 结果返回工具。涉及用户确认的操作还要经过可信界面。网页发起导入有单独的[领取与确认流程](web-to-extension.zh-CN.md#本页-cookie-json-怎样进入侧栏)。

## 源码从哪里读

| 想查的问题 | 先读入口 | 再看处理逻辑 |
| --- | --- | --- |
| Chrome 会加载什么 | [Manifest](../../../manifest.json) · [构建配置](../../../wxt.config.mjs) | [后台入口](../../../src/entrypoints/background.js) → [Service Worker](../../../src/sw.js) |
| 为什么同一张网页有几个执行环境 | [网页 SDK 入口](../../../src/entrypoints/sdk-main.js) · [隔离脚本入口](../../../src/entrypoints/page-relay.js) | [SDK 通信](../../../src/framework/sdk/transport.js) · [网页请求转发](../../../src/agents/page-relay.js) · [已安装 Page 脚本](../../../src/scripting/user-scripts/installed-programs.js) |
| 谁管理任务和网页操作 | [可信侧栏](../../../src/ui/tool-shell.js) → [RunHost](../../../src/run-host.js) | [Worker](../../../src/scripting/sandbox/worker-runtime.js) · [ChromePage](../../../src/framework/ChromePage.js) · [Locator](../../../src/framework/locator.js) |
| 谁能用浏览器权限 | [工具通信桥](../../../src/sidebar-tools/bridge.js) → [侧栏宿主](../../../src/ui/sidebar-tools.js) | [浏览器操作定义](../../../src/framework/sdk/browser-contract.js) · [Chrome 权限检查](../../../src/platform/chrome/permission-gate.js) |
| 什么时候需要本机程序 | [本机开发流程](../../framework/local-development-r22.zh-CN.md) | [配对](../../../src/native-agent/pairing.js) · [本机连接](../../../src/native-agent/service-worker.js) |

## 按主题深入

| 主题 | 阅读入口 |
| --- | --- |
| 开发和调试 | [单文件与多文件上手](../../product/program-development-dual-format-and-sidebar.zh-CN.md) · [现代 Page API](../../framework/modern-page-api.zh-CN.md) · [ChromePage 示例与兼容差异](framework-reference.zh-CN.md#chromepage-与-locator) |
| 安装、授权与更新 | [安装与发布职责](extension-installation-and-publishing-ownership.zh-CN.md) · [站点访问权限](site-permission-onboarding.zh-CN.md) · [工具与宿主的分工](sidebar-tool-host-decoupling.zh-CN.md) · [更新审计](sidebar-tool-auto-update-r0-source-audit.zh-CN.md) · [更新设计](sidebar-tool-auto-update-and-runtime-security-r1.zh-CN.md) |
| 共享 AI 和工作流 | [共享会话](shared-ai-conversation-r2.zh-CN.md) 管理工具间的对话与线程隔离。[Workflow Provider](workflow-ai-provider-routing-r2.zh-CN.md) 负责工作流的推理传输与执行。 |
| 云控与本机服务 | [浏览器云控](cloud-control-r5.2-complete-function-tree.zh-CN.md) · [Go 原生程序接入](native-host-go-provider-r1.zh-CN.md) |
| 旧版迁移与证据 | [功能领域](capability-domains.zh-CN.md) · [旧版实现](legacy-src-bex-framework.md) · [新旧责任对照](legacy-to-target-map.md) · [早期实现与设计](current-and-target-framework.md) · [测试指南](../../framework/testing-guide.md) |

本页按 2026-12-16 的工作区源码说明调用关系。核对某一安装版本的行为时，请查对应构建和浏览器的实测记录。
