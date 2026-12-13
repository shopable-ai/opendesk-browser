# 扩展中心「应用」（Sidebar Tool）：统一开发规范与交付流程

> 面向「扩展」中的**应用**（底层 `opendesk.sidebar-tool.v1/v2`）开发者和 AI/Codex；当前产品入口见 [R4 产品规格](../product/sidebar-ui-spec.zh-CN.md)。本文是共用的**开发方法**，不是阅读目录、网页笔记或知识收件箱的产品说明。
>
> 接口查询：[Side Panel 工具 API](sidebar-tools.zh-CN.md)；示例导航：[工具项目索引](../../examples/sidebar-tools/README.zh-CN.md)；AI 规则：[opendesk-sidebar-tool-dev Skill](../../.agents/skills/opendesk-sidebar-tool-dev/SKILL.md)；仓库安全规则：[AGENTS.md](../../AGENTS.md)。
>
> **零技术用户的上游入口**：新建工具且需求尚未明确时，按[自然语言扩展开发工作流：需求推理与功能树先行](../../.agents/workflows/extension-creation.md)恢复/明确场景、功能树与需求关卡；已有工具的明确修复沿用已批准决定，不重走全部设计与验收。只进入当前任务需要的阶段，不新增另一套运行时或并列规范。
>
> **公开 SDK 优先**：第三方开发只需本开发规范、公开 API、配置示例与工具自身项目，不需要读取宿主 `src/`。平台维护者才按可复现缺口核对内部 Host/打包实现；文档列出的能力不等于已经获得用户安装/网站授权。

## 产品设计与对话预览关卡（新建/显著改造 UI 时适用）

按 [AGENTS.md 的开发阶段规则](../../AGENTS.md#开发阶段先完成核心需求与最小验证用户于2026-10-17明确)先完成当前核心功能。以下为现有各阶段的适用说明，不是每次依次完成的八步清单：用户要求设计预览或交互尚需明确时才做原型；完整矩阵、正式验收和独立评分仅由当前明确要求或适用正式交付合同触发。用户调整阶段后，不以旧 GOAL、计划或历史清单延续原完成条件。

**统一 HTML 起点**：对话原型优先使用 [离线预览套件](sidebar-preview-kit.zh-CN.md)，从当前 canonical token/组件生成 HTML、网页提示词和源 SHA；将真实附件内容交给网页模型，再检查返回文件。只说“遵守仓库 skill”不能替代上下文传递。模板属于独立设计文档，不把宿主 CSS 注入运行时工具 iframe。

此关卡与下文的 **stage / STAGED_NOT_INSTALLED 只读运行预览**是两件事：前者用无权限模拟数据评审信息架构，后者检查真实可安装包能否在隔离文档中只读运行。不能用任一个替代另一个；纯错误修复可依据影响范围省略重画原型，但不能省略相关回归。

1. **需求与分类**：明确用户实际操作场景、P0/P1、动态沙箱还是经审计的第一方可信功能；需要全量 Chrome 私人数据的需求不得直接给任意动态工具赋权。
2. **独立项目事实核对**：优先读取 AGENTS、对应 Skill、公开 SDK 与当前工具源码；只有已证实的通用平台缺口才由平台维护者检查 Host。界面规范可查 [R27](../architecture/ui-layout-conventions-r27.zh-CN.md) 和 [R28](../architecture/sidebar-multi-section-tab-contract-r28.zh-CN.md)，列出可复用能力、缺口及写入文件所有权。
3. **信息架构与用户旅程**：先确定 Index → Detail / Form / Management / Confirm 的视图和空态、失败态、撤权态、返回路径；先核对宿主已有返回、标题与主操作，按[唯一导航合同](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md#开发与预览的接入及验证顺序)发现公开导航能力、真实消费者及真实安装状态；新生成扩展优先复用原导航。同一宿主页头显示工具/子页路径，成功接入后内容不重复标题、用途说明、返回或同一主操作；未接入或旧 Bridge 必须保留核心业务入口。集合“＋ 新建”贴近集合标题。
4. **需要交互原型时**：创建独立、可打开、无网络/无真实权限副作用的 HTML + 模拟数据；在客户端支持时直接呈现可交互预览，同时提供完整 HTML 文件。不支持嵌入时说明限制，不谎称已经显示；已有明确需求的修复不以重画原型为前置条件。
5. **要求独立设计评分时**：按当前要求/正式合同选择功能、可发现性、层级、可访问性、安全/隔离、解耦与验证等维度；适用 ≥95/100 目标时仍逐项达标，未达标修订。宽度/缩放专项须用户针对当前任务明确要求；原型评分不得冒充原生 Chrome 产品通过。普通开发不启动评分。
6. **源码实施**：交互要求明确后以既有 Host/权限/注册与生命周期最小增量实现；沿用已批准设计，不额外要求重复确认，不另建通用安装器或 Browser SDK。
7. **开发验证与按需预览**：修复核心操作后，选择能证明本次改动的定向检查和必要正常流程；安全相关改动保留受影响的权限/CSP/来源/身份/撤权/未知副作用及跨工具负例。需要编译、包或预览证据时才做对应产物检查/stage，不将 Node、构建、包和浏览器串成固定链。
8. **进入正式 Chrome 验收时**：按当前明确要求/适用合同固定候选身份，验证真实 UI、权限、数据/生命周期、安装/更新与边界。开发中确需浏览器证明的核心操作只做相关场景，不扩大成完整验收；按 PASS/FAIL/BLOCKED/NOT_TESTED 单独报告，无同候选证据不计入 95+ 结论。

普通工具和第一方可信工具需要设计评审时，复用上述适用步骤；最终运行世界、安全准入与打包方式仍按各自 Skill 区分，不因此统一成一种不安全的动态 UI，也不要求既有明确缺陷重走设计。

## 1. 先分清项目类型和开发路线

**还没确定要做 Side Panel 应用、网页增强、自动化还是混合功能？** 先看 [普通开发者的四类需求选择与多 JS 分工](extension-development-selection.zh-CN.md)。本规范只负责明确选择 Sidebar Tool 后的具体实现与打包；组合式扩展需要按实际运行位置拆分职责，不能由一个 JSON 自动取得任意后台权限。

| 目标 | 推荐开发路线 | 打包和运行 | 特别限制 |
| --- | --- | --- | --- |
| 常规笔记、格式转换、Markdown、个人信息面板 | **轻量工具**：HTML + CSS + 经典 JS | `tool.config.json` → `build-sidebar-tool.mjs` → 由用户导入并打开 | 不需要每个工具再建 Chrome 扩展或后台运行器 |
| 有组件/复杂 UI 的工具 | **预编译工具**：React/Vue/可选 Tailwind | 先用项目构建产出 IIFE JS + 静态 CSS，再走相同工具打包器；可显式选择已支持的 Shared UI | 自带依赖计入包预算；选择固定 `uiRuntime` 时按其外部依赖合同构建，不能在 sandbox 直接运行 JSX/TSX/.vue/ESM |
| 在网页插入按钮、访问 DOM、添加 React/Vue UI | **Page USER_SCRIPT / Page Program**，见 [公开规范](page-userscript.zh-CN.md) | `examples/programs/<id>/`；独立 Page 安装/权限合同 | 不把网页增强误当 Sidebar Tool，不默认修改 Host |
| 已确认为第一方可信特权功能 | **可信扩展增强**：经审查的固定 Content/后台或 Side Panel 功能 | 专属业务优先归已有项目 `trusted/`，或保留有必要职责的 `src/<feature>/`；固定入口审计、定向测试并重建整个扩展 | 普通第三方不能靠 JSON 声明获得任意 Chrome/Native 权限 |
| 运行网页 USER_SCRIPT 或 Controller 自动化 | **不是这种工具包** | 阅读 [Page USER_SCRIPT](page-userscript.zh-CN.md) 或 [Controller](controller.zh-CN.md) | 不把 `.opendesk-task.json`、`package.json.opendesk` 与 `.opendesk-tool.json` 混用 |

**默认从轻量工具开始**；出现确切组件复用需要时再选 React/Vue。既有 Side Panel 的工具宿主、RunHost、权限、Native 通道与 Design System 不重新搭建第二套。

**当前目录决定（2026-10-30）**：新正式 Sidebar 产品默认 `projects/<id>/`，教学示例放 `examples/sidebar-tools/<id>/`；已有产品沿核实后的唯一 owner，不为改名复制或批量迁移。完整目录与测试规则见[扩展项目目录合同](../architecture/extension-project-layout.zh-CN.md)。继续同仓库维护，不新建 `opendesk-tools` 仓库；经审计的第一方特权业务可在原项目 `trusted/`，由已有静态入口编译接入，尚未提取的必要 `src/<feature>/` 保留，通用 Host 不承接产品策略。

**已有正式工具身份优先**：Prompt Shortcuts 已是 `projects/prompt-shortcuts/` 中的 `opendesk.sidebar-tool.v2`，同时复用现有 `trusted/page.js`、公开 [Browser SDK v2](browser-sdk.zh-CN.md) 和安装许可。为该工具增加其他网站双选择器应优先修改原业务目录与受审现有适配器，**不能仅因网页上显示按钮便自动迁移为 Page Program**；全新网页增强仍应优先判断 Page USER_SCRIPT。Cookie Editor/Bookmark Manager 也使用已审阅的 v2 工具与各自受控能力，不应因为要 React 重排就修改通用 Host/安装器。

**普通第三方最短流程（不读取内部 `src/`）**：确认真正需要的是 Sidebar Tool 而非 Page USER_SCRIPT → 在实际项目创建 `tool.config.json` 和自己的 `src/`（新正式产品默认 `projects/<id>/`）→ 按 [公开 API](sidebar-tools.zh-CN.md) 选择实际支持的 `OpenDeskTool.request` → 使用下文唯一打包器生成忽略目录临时候选 → 定向验证 → 显式晋升同源正式 JSON → 用户审阅安装/更新。Schema 中存在名称不等于通用权限；没有公开能力时保留复现，记 `SDK_GAP_NOT_PROVEN` 或对无法安全授权的操作记 `BLOCKED`，不能增加私有 Host API。

## 2. 共用目录与源码组织

目录与测试的唯一细则见[扩展项目目录与测试归属合同](../architecture/extension-project-layout.zh-CN.md)；下列是摘要，不要求创建全部可选目录。已有项目位置由真实 owner 决定，Page/Controller 不套 Sidebar 配置。

```text
<owner>/README.md 或 README.zh-CN.md   # 当前操作/开发/验证/交付入口
<owner>/tool.config.json             # Sidebar 的输入清单
<owner>/<配置所选源码或编译入口>       # 经典源码，或已有 React/Vue/其他结构
<owner>/<id>.opendesk-tool.json       # 仅交付时经门禁晋升的唯一正式包
```

必需/条件必需/可选、生成物/历史资料的消费者、提交与清理证据只在[目录合同第 2 节](../architecture/extension-project-layout.zh-CN.md#21-目录选择与存在条件)维护；此摘要不要求新建或删除目录。复用 [最小 HTML 示例](../../examples/sidebar-tools/minimal-html-starter/README.md)或已有 React/Vue Starter；`scripts/templates` 是预览壳，不是源码脚手架。不强制项目级 AGENTS，也不复制根规则；特殊边界才就近补充，命令仍以 README 为准。

教学示例位于 `examples/sidebar-tools/<id>/`，采用相同配置；简单工具不强制新增 package.json、测试层次或构建依赖。业务测试优先归 `<owner>/tests/`，混合业务/宿主测试按职责拆分，原生驱动先保留 `tests/framework/` 的现行路径。开发只选相关验证；新增测试须指出实际行为/安全覆盖缺口，不按版本复制测试，不为可逆文案/样式添加机械源码断言。`app:update` 已按配置 `id` 唯一发现 `projects/` 与 `examples/sidebar-tools/`，拒绝重复 owner/ID 和符号链接（主代理 2026-11-08 回报：相关 7 项测试通过）；仍不自动发现全部业务 tests，项目业务测试须显式核对并执行，具体见目录合同第 6 节。

### 一个项目，多种执行环境（不是多个插件）

`<owner>/` 是已核实的项目归属，**不代表所有代码在同一 JS World 中执行**。普通工具只需要可安装的沙箱 UI；Stay Focus 这类工具还需要浏览器预编译能力：

| 环境 | 对应职责 | 边界 |
| --- | --- | --- |
| 工具 Sandbox UI | `<owner>/src/` 或原配置源码生成的安装包 UI | `OpenDeskTool.root/request`；opaque origin；不能直接用 `chrome.*` |
| 扩展 MV3 Background | 独立项目 `trusted/service.js` 或 `src/<feature>/service.js`，经既有 SW 固定引用 | Alarm/DNR/存储由可信代码执行；SW 非常驻，恢复必须读取持久状态 |
| ISOLATED Content Script | 独立项目 `trusted/page*.js` 或 `src/<feature>/page*.js`，经原 `page-relay` 审核接入 | 只在获准站点/文档运行；不把消息当作授权 |
| MAIN 网页世界 | 默认无需创建 | 若确需网站原生 JS，复用现有 Page/SDK 世界合同；不能沿用后台/宿主全局对象 |
| 可信 Side Panel | 独立项目 `trusted/tool-host.js` / `host-controls.js` 或 `src/<feature>/` 静态模块 | 真实点击、权限申请、当前包 hash/epoch/真实 document 二次复核 |
| 扩展阻止页 | 固定 HTML/CSS/JS 资源 | 由 manifest/WAR 和正式打包器限定；不得插入动态工具 JS |

具体例子：Stay Focus 已完成 R2 受信业务提取，当前唯一源码位于 `projects/stay-focus/trusted/`，可安装沙箱 UI 位于同项目 `src/`；旧 `src/stay-focus/` 转发层已删除，不重建。AdBlock 已在自身项目 `trusted/` 维护可信后台；Time Review 的业务/可信 UI 也已位于 `projects/time-review/{src,trusted}/`，固定 `src/entrypoints/time-review-host.js` 接入服务。参阅 [Stay Focus R2 提取记录](../framework/workstreams/stay-focus-extraction-r2-20261018.md)，历史记录保留当时 examples 路径；对尚未提取的工具应按消费者逐项判断，**不借“独立”直接把 JSON 包脚本提升为 Background 或 Content Script**。

**复用模块不共享权限或内存。** `files` 明确选择包字节；当前 v2 支持最多 8 个有序且不重复的 Classic `files.dependencies`，构建时保留为包内固定 scripts，运行时按声明顺序在主 JS 前加载，不是扫描目录或任意 import loader。[Prompt Shortcuts](../../projects/prompt-shortcuts/tool.config.json) 实际选择 `trusted/model.js` 进入沙箱，其固定网页入口也导入该模型。目录名不产生特权，两个环境是独立实例；只升级 JSON 不更新已编译的网页副本，需保持数据合同兼容。

**打开、关闭、停用与卸载要分开设计。** 打开工具创建 UI 实例；文档卸载清理自己的 Root/监听/定时器；重开从获准存储恢复。关闭 UI 不会回滚已提交的 Cookie 操作或后台规则。可信后台通过 Chrome 事件和持久状态继续工作，停用/卸载按产品自身生命周期撤销规则并分别决定保留/删除数据；不能要求 iframe 常驻。Stay Focus 的实际五种停止操作及 JSON/固定后台升级边界见 [选型指南](extension-development-selection.zh-CN.md)，不在本规范复制产品细则。

**复杂 UI 仍归工具自己的文档。** 当前 AdBlock 已使用 `uiRuntime: "opendesk.react-ui.v1"`、独立 `src/App.jsx` 和固定 Shared UI，在沙箱中创建自己的 React Root；这不违背主工作台文档的单 Root 约束。工具组件、业务模型不能为了共享 React 就导入主工作台。是否使用固定 runtime 必须看具体配置，不能把任意宿主库当成默认全局。

**复用 Chat 展示**：同一 opt-in `OpenDeskSidebarUI` 还公开 `SharedConversationFrame` 与 `createConversationSession`，可在工具自身 Root 内复用既有 Chat 气泡、输入与停止按钮及内存展示状态；签名与生命周期见 [AI bridge 的 Chat 展示合同](sidebar-tools-ai.zh-CN.md#沙箱复用-chat-展示)。Frame 共用固定 `conversation-frame.css`，不带可信 Dock/设置 CSS。session 的 identity 是展示标识，不授予权限；不会导出可信 Workspace、Provider、业务 consumer、Authority 或私有配置。推理仍经 `OpenDeskTool.request('ai.info'/'ai.generate'/'ai.cancel', payload)`；local debug 只能展示，真实 AI 仍拒绝。

平台依赖只能向通用能力流动：`工具 UI → 既有沙箱消息桥 → 可信宿主/授权 → 静态产品服务 → Chrome`。平台可在明示的编译期接入点引用特定产品，但通用安装器、UI Host、Bridge 不应内嵌某个产品的业务算法、策略文案、私有状态/规则清理。特权源码即使被移到 `examples/` 也**不能动态从可安装包提升权限**；必须先进入受审计的固定扩展构建闭包。

什么时候才考虑独立仓库？当工具确实需要独立版本发布、被其他产品消费、或多团队长期维护，且已证明跨仓库构建输入、版本锁、回滚、CI、真实 Chrome 验收与本地开发体验不降低时再决定。仅为目录整齐而立即搬走会牵动当前 Catalog 的 `project` 路径、`build-official-tools.mjs` 的安全 realpath 检查、`build-contract.mjs` 固定入口和 Verify 闭包，属于不必要的迁移风险。

- `src/index.html` 是**HTML 片段**，不要写 `script`、`style`、`iframe`、`link`、内联 `on*=` 或自带另一个文档外壳；`src/style.css` 仅影响隔离工具界面，不向宿主注入 CSS。
- `src/main.js` 中通过 `globalThis.OpenDeskTool` 获取 `root`、`request`。事件只绑定到自己的 `root`，使用 `textContent` 渲染未经信任的用户内容；不要假定能访问浏览器扩展全局 `chrome`。
- 共用的 `docs/api/` 不放某一个工具的业务指南；示例实现留在它自己的项目目录。工具包 JSON 是**构建结果**，不应成为手工维护的巨型源码文件。
- 官方候选在 `official-tools/catalog.json` 登记可信项目，由唯一打包器生成发行清单、包大小和 SHA-256；**需要安装验收或交付的项目**在测试通过后可且应保留工具根唯一 `<id>.opendesk-tool.json`，它是可再现构建产物而非第二份源码。官方浏览器的内置发行仍由 Catalog 从可信源码生成，不读取用户自编的未审阅包；不涉及本轮的历史示例无需批量创建 JSON。见 [官方 Catalog](official-tools-catalog.zh-CN.md)。
- 已有 React/Vue 项目示例见 [react-starter](../../examples/sidebar-tools/react-starter/README.md)、[vue-starter](../../examples/sidebar-tools/vue-starter/README.md)，它们的 `tool.config.json.files` 指向本地编译完成的 `dist/tool.js` 与 `dist/tool.css`。

## 3. 标准配置、版本和静态资源

最小 `tool.config.json`：

```json
{
  "id": "sample-notes",
  "version": "1.0.0",
  "title": "示例笔记",
  "description": "按用户操作保存个人笔记。",
  "capabilities": ["storage.local"],
  "files": {
    "html": "src/index.html",
    "css": "src/style.css",
    "js": "src/main.js"
  },
  "assets": []
}
```

- `id` 必须匹配源码中的 `^[a-z][a-z0-9-]{1,39}$`，发布后保持稳定；更改 ID 会形成另一个工具及数据命名空间。
- `version` 使用非负整数的 `major.minor.patch`（例如 `1.0.1`，不能带 `v`、预发布标签）；更新用户可见功能/权限/数据结构时明确升级版本、审查兼容性。版本号与代码哈希是不同维度。
- v1/v2 的 `tool.config.json` 顶层均可选填 `author`、`homepage`、`supportUrl`。它们是自报展示资料，分别接受最多 160、2048、2048 个 UTF-16 代码单元的字符串。打包和安装原样保留已提供的值，计入包摘要；空白及不合格的链接只在展示时隐藏，不产生权限或发布者认证。省略字段时，旧包的规范字节与摘要不变。
- 兼容性：含这些字段的包最低要求支持新版「关于此扩展」包校验的 OpenDesk Browser 构建（尚未分配独立发行版本号）；旧版严格校验器会拒绝含新字段的包。面向旧版分发时省略这些字段。
- `title/description/capabilities/files/assets` 属于 **tool.config.json 源清单**；最终包的基础字段为 `format/id/version/title/description/capabilities/html/css/js`；v2 的 `requires/contributes/scripts`、显式 `uiRuntime` 等受限字段按 [公开工具 API](sidebar-tools.zh-CN.md) 及当前 Schema 校验，不能将这份基础列表当作全部版本的字段全集。不要给严格 JSON 加 `permissions`、`native`、`packageUrl`、`marketId` 等未实现的字段。
- `files` 的 html/css/js 三个源路径均为项目根下的相对路径；v2 可选 dependencies 按上文受限顺序构建，v1 不接受该字段。打包器会检查路径穿越和软链接越界；`assets` 最多 16 个，允许 PNG/JPEG/WebP，不设单张大小上限。通过 `{{asset:assets/icon.png}}` 引用，打包器嵌为 `data:` URL；不是 HTTP/CDN 资源。
- 当前合同：最终包、HTML/CSS/JS、固定依赖及后台源码不设固定大小上限；编译回执最多 96 个 source 并逐项验证 SHA/字节。框架无安装数量硬限制；依据见 [容量政策](../architecture/browser-ui-r23.zh-CN.md#2026-11-01取消安装包与源码大小上限)及[来源回执项数](../architecture/browser-ui-r23.zh-CN.md#2026-11-14编译来源回执项数)。官方与市场下载仍必须匹配固定发行声明的实际字节和 SHA，Native 单次读取仍受原传输合同约束；来源、权限、沙箱检查与工具运行数据配额继续生效。
- 改代码但不改变版本时可以生成不同的**开发快照**；正式包内容变化时，晋升要求版本高于已有正式包，同版本不同字节与降级都会拒绝。正式安装/更新仍审查新包字节、所申请能力和升级策略，不把“相同版本”当“已审批”。

### 市场快速设置

v1/v2 Sidebar Tool 均可在 `tool.config.json` 顶层声明 `quickSettings`，沿用已有的 `storage.local` 或 v2 `browser.storage` 能力。把下面字段加到示例笔记的清单，就能让用户从详情页设置主题。

```json
"quickSettings": [
  {
    "id": "theme",
    "label": "主题",
    "storageKey": "theme",
    "options": [
      { "id": "light", "label": "浅色", "value": "light" },
      { "id": "dark", "label": "深色", "value": "dark" }
    ]
  }
]
```

分享固定发行地址 `/apps/opendesk/sample-notes/versions/1.0.0/#configure=theme:dark`。用户打开链接后点击「将主题设为深色」，宿主在该工具私有存储中保存 `theme`。工具使用现有存储接口读取此字段。用户需先安装并启用同一发行。已打开的工具可在重新打开时读取，或通过其已有的设置刷新机制读取。

每个版本可声明最多 8 项设置，每项最多 8 个选项。设置和选项使用小写字母开头的稳定 ID，最多 40 字符，允许数字和连字符。各设置使用不同的顶层私有存储键。选项值为预定义字符串、布尔值或有限数字，每条链接保存一个选项。适合公开分享的偏好可在这里声明，账号凭据仍通过原应用的配置入口管理。

声明计入发行 SHA-256。给已发布应用增加或变更声明时发布新版本，并使用相应的固定版本链接。声明需要支持快速设置的 OpenDesk Browser 构建，旧应用包可直接省略。

## 4. 唯一编程入口与能力规则

```javascript
(() => {
  'use strict';
  const {root,request} = globalThis.OpenDeskTool;
  const input = root.querySelector('#my-note');
  const save = root.querySelector('#my-save');
  const status = root.querySelector('#my-status');
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const old = await request('storage.get', {key:'note',withEtag:true});
      await request('storage.set', {
        key:'note', value:input.value, ifMatch:old.etag
      });
      status.textContent = '已保存';
    } catch (error) {
      status.textContent = '保存失败：' + String(error.message || error);
    } finally {
      save.disabled = false;
    }
  });
})();
```

配套 HTML 片段需包含 `#my-note`、`#my-save`、`#my-status`，并有 `label` 和 `role="status"`/`aria-live`。此示例只申请 `storage.local`；乐观并发 `ifMatch` 可以防止旧窗口覆写更新后的值。操作返回 Promise，必须处理拒绝、关闭或会话过期，不假定请求一定成功。

**普通工具可按实际需求申请的基础能力**：

| 工具声明 capability | 对应 request 操作 | 精确边界 |
| --- | --- | --- |
| `storage.local` | `storage.get`、`storage.set` | 工具 ID 专属存储，单项 JSON ≤8,192 bytes、最多 32 键、总 JSON ≤32,768 bytes；支持条件写入 `withEtag/ifMatch` |
| `currentPage.read` | `currentPage.info` | 当前可信目标的普通网页标题与 URL；不返回 DOM、Cookie、完整正文 |
| `tasks.open` | `tasks.open` | 打开已安装任务管理或未安装候选的审阅；不启动任务 |
| `tasks.open`（还须随 v2 审阅固定 `delegatedTasks`） | `tasks.configure`：`{taskId}` | 仅原始用户点击发起，可信 Host 校验固定 Task 安装版本、工具/Task 授权和来源，直接在同一 React Root 打开共享参数抽屉。只是 UI 操作；不允许沙箱注入组件、脚本、任意网页目标或自动发起 Run。 |
| `user.export` | `clipboard.writeText`、`file.download` | 用户操作后复制或下载纯文本；上限 150 KB，文件名仅允许安全的 `.md` / `.txt` / `.json`；浏览器可能拒绝剪贴板 |

**仅在已有官方可信服务存在、并取得额外授权时才可用的专项能力**：`page.toc`（目录服务）、`page.clip`（文章/选区剪藏）、`page.capture` 与 `knowledge.store`（知识收件箱官方专用）。这些名字即使在 schema 允许列表中，也**不代表第三方小工具可获得任意网页访问、后台调用、任意 Native 文件写入或通用数据采集**。扩展新 capability 需要先实现受信宿主、精确消息合同、用户批准、撤权和负向测试，不靠文档或 JSON 声明虚构运行能力。

所有工具都不能直接调用 `chrome.tabs`、`chrome.storage`、任意 Native Host、跨站 HTTP 代理或在网页中注入远端 JS。运行环境是 opaque-origin 沙箱，消息由可信宿主复核当前 iframe、session、工具包和权限。**安装 ≠ 打开 ≠ 当前网站已授权 ≠ 在后台持续运行**。

**Skill 路由（实施分工）**：独立工具的 UI/业务源码、交互设计与只读预览归 `.agents/skills/opendesk-sidebar-tool-dev/SKILL.md`；可导入 JSON、随目录构建副本、正式离线资源、版本/摘要及本地安装更新验收归 `.agents/skills/opendesk-sidebar-tool-package/SKILL.md`。两者共用下面的既有打包器和权限/安装服务，**不是两套构建实现**。线上第三方作者上传/审核/上架尚未实现，仅保留 `.agents/skills/opendesk-marketplace-publish/RESERVED.md`，不视为已经有市场发布 API。

## 5. 三种开发循环，避免每次都重编整个扩展

布局先复用[公共高度与滚动合同](sidebar-tools.zh-CN.md#高度与滚动归属)：宿主提供满高沙箱画布，旧工具保留自然内容流；固定头部/正文/底部的工作区可用 `opendesk-tool-workspace` / `opendesk-tool-scroll`，无需复制宿主高度计算。HTML/Vue/React 共用该展示约定，业务与沙箱权限边界不变。

### A. 简单 HTML/CSS/JS 工具：最快的默认路线

在仓库根目录操作，先核对 `git status --short --branch` 和现有 watcher/Chrome；**默认构建只写忽略目录，不再自动刷新工具根的正式包**。

```sh
# ① 临时候选：每次覆盖同一稳定路径，不累积无意义的多个版本。
node scripts/build-sidebar-tool.mjs examples/sidebar-tools/<tool-id> \
  --out artifacts/sidebar-tools/<tool-id>/candidate.opendesk-tool.json

# ② 先执行受影响的真实代码、Node/包/权限测试。
node --test tests/environment/sidebar-tools.test.mjs
# 再执行该工具对应的专项测试；任何失败都保留原有正式 JSON。

# ③ 在上述门禁通过后，显式将已验证的候选原子更新到项目根目录。
node scripts/build-sidebar-tool.mjs examples/sidebar-tools/<tool-id> \
  --promote-from artifacts/sidebar-tools/<tool-id>/candidate.opendesk-tool.json

# ④ 校验项目根唯一正式 JSON 与当前源码规范打包结果逐字节相同。
node scripts/build-sidebar-tool.mjs examples/sidebar-tools/<tool-id> --check-project
git diff -- examples/sidebar-tools/<tool-id>/
```

**交付时的正式文件**是 `examples/sidebar-tools/<id>/<id>.opendesk-tool.json`，其文件名稳定、每工具只有一个；不存在自动生成 `r1.2`、`v1.3`、`final-2` 的同用途包。完整版本和变更记录保留在 JSON 的 `version` 和 Git 历史中。**只有需要用户安装、手工调试或正式交付的工具必须在测试门禁后把包和源码一起提交**；不触及的全仓旧示例无需集中补包。

普通 `npm run build:sidebar-tool -- examples/sidebar-tools/<id>` 仍能生成 `artifacts/sidebar-tools/<id>/<version>/` 下的临时可导入文件，但不会自动写入正式目录。`--out` 只能指定临时路径，**直接指定工具根 `<id>.opendesk-tool.json` 会被拒绝**，以免覆盖当前最后一个可用包。`--promote-from` 会拒绝缺失、损坏、陈旧/与当前源码不同的候选、符号链接目标及工具根多份正式包；失败不修改旧文件。`--check-project` 会校验一致性，但无论构建还是提交**都不代表已安装或真实 Chrome 测试通过**。在 OpenDesk Side Panel「扩展 → 更多操作 → 导入本地工具包」选择这个正式 JSON → 审阅权限/版本 → **用户确认安装/更新** → 主动打开。所有真实权限和旧数据都由原安装链处理。

### B. 本地只读预览：改得勤但暂不安装

```sh
node scripts/stage-sidebar-tool.mjs examples/sidebar-tools/<tool-id>
# 报告 status: STAGED_NOT_INSTALLED
# 生成 .opendesk-preview/<id>/<sha256>.opendesk-tool.json
# 也生成受信 Native 读取用的分块快照 / latest.json
```

已连接相应本地 Workspace/Native 的情况下，用户须明确点击 Workspace 的「只读预览工具」，或在现有「开发」Tab 选择本地项目后点击「实时开发预览 ↗」，才能在受控 iframe 中预览。后者通过短时、一次性的来源绑定意图交给原 Workspace，仍重新核对 Native 租约、目录配置与所选工具 ID。只读预览使用模拟读取，不允许真实存储写入、打开任务或控制网页，且**即使 ID 与已安装工具相同也不继承权限**。`STAGED_NOT_INSTALLED` 不代表“已经安装”或“已在页面自动运行”。

```sh
# 前台监听有变化的、已完成的源码快照；不会自行执行 npm 或安装工具
node scripts/watch-sidebar-tool.mjs examples/sidebar-tools/<tool-id>
```

监听启动后，在已授权来源的 Native Workspace 中明确点击「只读预览工具 ↗」一次。后续保存真实源码，原 watcher 完成校验并发布不可变快照；Workspace 复核同一来源与租约，再向同一个预览会话发布新快照，原沙箱 iframe 安全重新挂载。无需重复导入 JSON、安装或升级。预览页显示成功摘要、编译失败、旧快照及连接中断；失败保留上次成功画面，有未保存编辑时推迟替换。停止 watcher、关闭 Workspace 或来源撤销后不再接收更新。

AI 验证应直接修改当前业务项目：先保存一处真实 CSS 并观察同一预览，再保存 UI/JS 并观察第二次变化；故意制造一次可恢复的编译错误，核对旧画面与错误状态，随后恢复源码。必须记录实际预览身份及快照 SHA，不能用 stdout、Node PASS 或状态栏的新 SHA 代替真实画面。临时标记不晋升正式包。预览只执行受限 UI；保存源码不会重放网站、任务或正式存储操作。真实 SDK 业务调试需要单独的开发准入，不能关闭只读标志或继承同 ID 安装授权。

2026-10-25 的 Prompt Shortcuts 已在日常 Chrome 的 `dist/development` 持续开发环境完成上述两次更新和坏构建保留验证；正式包 SHA 与安装版原有 5 条列表未改变。这只证明该 HTML/CSS/JS 案例，React/Vue、业务保存和 production 验收不得据此写成 Chrome PASS。`opendesk-tool-preview/` 与 `.opendesk-preview/` 都是本机临时产物。

「开发」Tab 的本地项目入口也已在同一 Chrome 实测：恢复 Prompt Shortcuts 原目录，选择已安装工具，保存源码关联，再点击实时预览，原 Workspace 自动打开正确工具的只读预览。关联只记住所选目录和安装包摘要，不能证明该目录就是正式包的原始来源；包变化须再次确认，离线时不按名称替换目录。每次点击可以新开 Workspace；后续源码更新复用该 Workspace 拥有的同一预览。关闭 owner 后须重新明确打开。首次 React 项目继续使用下节的既有 starter；尚未增加浏览器内创建目录或自动执行 npm 的能力。

#### 直接调试与开发数据隔离（2026-10-29）

在已连接的本地项目点击「在侧栏调试」，即可进入界面并使用声明范围内的 `storage.get/set`；不增加“批准隔离存储调试”、单独停止存储或常驻“已批准”状态。退出统一使用原有「停止调试」。

预览画布只展示应用标题和应用自身界面。实时预览状态、快照 SHA、未安装状态及数据隔离说明统一放在画布外的「OpenDesk 开发信息」中，默认折叠；「停止调试」保留在同一宿主工具栏。编译失败、连接中断、未保存编辑和准入失效等异常在画布外直接显示，不因折叠而隐藏。展开信息或更新状态不得重建应用 iframe 或清除草稿；应用标题的只读上下文仍保留在辅助说明中。

实现沿用 **原 sandbox → 原预览 Host → 精确绑定的 Workspace owner → 原 Native authority 逐请求核验 → 隔离 session 存储**。每个 iframe 执行前仍核对真实文档、窗口、source/tool、SHA、实例和 Native 会话/租约；数据不借用同 ID 安装权限，不读写正式 local 数据，也不开放 `files.*`。Side Panel 声明 `currentPage.read` 时，`currentPage.info` 复用原目标捕获和导航复查。

- 开发数据仅保留本次浏览器 session，使用既有 JSON/CAS/ETag、数据上限与写后读回；不导入正式数据，不记录正式工具分析事件。
- 同一来源、工具和能力范围内，成功源码更新重新核验新实例，无需重复人工批准；编译失败保留上次成功界面，未保存编辑继续阻止替换。
- Stop、关闭、来源/能力变化、Native 失效、到期或未知写入结果停止当前会话；未知写入不自动重试，重新打开后先只读核对。内部准入仍有原五分钟有效期，到期可从原入口重开。
- owner 在发布 Side Panel 快照前准备对应身份，实际准入仍须核对已提交 pointer、当前 Native authority 与源码，避免首次进入或更新时界面先连接而 owner 尚未就绪。

2026-10-25 的单独批准流程及其 `NOT_TESTED` 记录保留在 Git 历史；上述流程取代它。2026-10-29 真实日常 Chrome 已证明 Quick Notes React 的基本存储、网页信息、JSX 更新/恢复与共享 CardContent 更新/恢复。更完整的 SDK、正式安装及 production 验收仍延期。

### C. React / Vue / Tailwind：先编译，后共用打包器

依赖准备按 [react-starter](../../examples/sidebar-tools/react-starter/README.md) / [vue-starter](../../examples/sidebar-tools/vue-starter/README.md) 的当前 README 执行；已有有效锁默认使用 `npm ci`，实际依赖变化才更新并审阅锁文件。需要新产物时，在项目目录执行 `npm run build` 生成完整的本地 IIFE/CSS；需要只读快照时再执行 `node ../../../scripts/stage-sidebar-tool.mjs "$PWD"`。正式交付由共用 `build-sidebar-tool.mjs` 按原门禁打包/晋升；**它不负责 JSX/TSX/.vue 编译**。

频繁迭代可分别启动两个显式终端：

```sh
# 模板项目目录，终端一：Vite 编译
npm run build:watch

# 模板项目目录，终端二：仅检查已经发布的 build-ready.json + 源码指纹
node ../../../scripts/watch-sidebar-tool.mjs "$PWD"
```

`dist/build-ready.json` 的 `buildId`、JS/CSS SHA 和字节数与上次成功构建相符后，stage 才接受编译结果。watcher 不触发 npm、不会自动装到 Chrome、不会给网页增权；编译失败保留上一份快照。不要写一个不停重跑 `vite build --watch && pack` 或自动安装的“热更新”脚本。

#### 手动改文字，观察真实侧栏（Quick Notes React）

这一轮先体验「编辑文件 → 保存 → 看到变化」，不用安装候选或执行整套测试。当前仓库示例为 `projects/quick-notes-react/`，关键文件如下：

| 文件 | 用途 | 建议先改什么 |
| --- | --- | --- |
| [src/App.jsx](../../projects/quick-notes-react/src/App.jsx) | 应用界面、事件及 SDK 调用 | 搜索 `我的笔记`，改成 `我的笔记 · 手动修改` |
| [src/style.css](../../projects/quick-notes-react/src/style.css) | 这个应用自己的布局 | 熟悉文字更新后再调本应用间距 |
| [src/main.jsx](../../projects/quick-notes-react/src/main.jsx) | 挂载 React 根、连接公开 SDK、退出清理 | 先阅读，无需为改文字修改 |
| [tool.config.json](../../projects/quick-notes-react/tool.config.json) | 应用 ID、能力与产物入口 | 文字测试不改 ID、能力或版本 |
| [vite.config.mjs](../../projects/quick-notes-react/vite.config.mjs) | JSX/CSS 编译及完成回执 | 只需了解它负责应用编译 |

1. 由 AI/维护者检查并保留两个应用监听：本项目 `npm run watch`（本示例的命令名）和仓库根 `node scripts/watch-sidebar-tool.mjs projects/quick-notes-react`。缺哪个才启动哪个，不重复运行。浏览器维护者自己的 `npm run dev` 是另一条链，普通应用作者不应被要求启动它。
2. Chrome 打开「开发 → 本地项目 → quick-notes-react → 在侧栏调试」。首次来源目录连接仍走原 Native 授权；已经连接的项目直接打开，不另加存储批准。
3. 在 VS Code 编辑 `src/App.jsx` 中标签文字 `我的笔记`，按 Cmd+S。不要在笔记输入框留未保存草稿；若已有草稿，先保存或按应用原操作结束编辑，随后新界面自动替换。
4. 等本项目编译和快照发布完成，真实侧栏标签应变成 `我的笔记 · 手动修改`。这一步无需刷新 Chrome、重复导入 JSON 或升级应用。看不到变化时先看是否有编译错误/未保存草稿，再检查两个原监听，不先重建 Browser。
5. 将文字改回 `我的笔记` 并保存，看到原标签恢复。应用数据仍与正式安装版分开；退出用「停止调试」。

维护者可用以下命令打开应用目录、样式和关键 JSX 行；行号只是定位辅助，以搜索文字为准：

```sh
code --new-window projects/quick-notes-react \
  --goto projects/quick-notes-react/src/App.jsx:261
```

#### 保存以后为什么会更新

```text
App.jsx / style.css
  → 应用 Vite watch 编译 JSX/CSS，写 dist 与 build-ready.json
  → stage watcher 检查完整产物/源码，发布本地不可变预览快照
  → 原 Native Workspace 按已授权目录读取并通知同一预览会话
  → 原 ToolHost 核验身份与范围，重新挂载应用 sandbox iframe
  → 新界面通过 OpenDeskTool.request 调用受支持的 SDK
```

两个应用监听各做一件事：Vite 编译，stage watcher 发布；后者不帮你运行 npm，也不安装应用。React 和 `@opendesk/ui` 的运行时由已安装的 OpenDesk 提供，应用 JSX 是自己的源码。当前机制是新快照替换应用 iframe，**不是 Vite HTTP 开发页或 React Fast Refresh**；不能承诺保留 React 内存状态。应用主动保存的开发数据来自隔离 session，正式安装数据不参与这条链。

修改 [共享 Card 组件](../../src/ui/react/components/ui/card.tsx) 则属于 Browser 维护工作：它由固定 `sidebar-shared-ui` 入口编译，可能安全重载整个扩展，重载后从原入口重开应用。只改自己的 UI 文案/布局时，在自己的项目里改即可。共享组件源码不是普通应用作者的日常编辑入口，多人共用浏览器时不要混在本次手动文字测试中修改。

#### 没有 Browser 源码，普通用户能否这样开发

**运行自己的应用和调用公开 SDK 不要求持有 Browser 源码；当前仓库示例的开发工具链尚未完整独立发行。** 两件事应区分：

| 事情 | 当前条件 |
| --- | --- |
| 安装、打开已生成的应用包 | 安装支持该运行时的 OpenDesk，经原安装审阅即可；不需要 Browser 源码 |
| 编辑自己应用的 HTML/CSS/JS 或 React/Vue | 业务源码归自己的目录；React/Vue 要有自身编译工具，SDK 由宿主提供 |
| 只拿到 Quick Notes React 应用目录，编译自己的 JSX/CSS | 已可使用应用自己的固定 Vite 和锁文件，执行 `npm ci --ignore-scripts --no-audit --no-fund`、`npm run build` 或 `npm run watch`；不依赖 Browser 的 node_modules |
| 像本示例一样连续保存并在真实侧栏更新 | 还需要 Native 目录连接及可用的 stage/watch/打包工具；当前这些脚本位于仓库中，不能声称只装扩展便已具备完整体验 |
| 修改共享组件、宿主或新增原生特权 | 由 Browser 维护者修改并更新扩展，普通作者不需要也不应为自己的 UI 修改宿主 |

Quick Notes React 已消除编译命令中的 `../../../node_modules/vite` 路径依赖，具体命令见[应用 README](../../projects/quick-notes-react/README.md#只有应用源码时哪些步骤能独立使用)。这只解决应用编译；`react`、`react/jsx-runtime` 和 `@opendesk/ui` 仍按已有配置外置，由支持该运行时的 OpenDesk 提供。

剩余依赖是具体的：`watch-sidebar-tool.mjs` 导入 stager，stager 调用原 `build-sidebar-tool.mjs`；打包器静态导入包校验器、Catalog、本地化和安装版本比较模块，规范样式编译还读取 `src/ui/design-tokens.css` 与 `design-system.css`。应用自己的 `stage:preview` / `compare` 也仍是仓库内对照预览。因此只复制应用目录，即使 Vite 已编译成功，也还不能自行生成 Native 预览快照或正式安装包。

当前由维护者协助时，应用可留在仓库外：维护者运行 `node /实际路径/opendesk-browser/scripts/watch-sidebar-tool.mjs /实际路径/你的应用`；用户在原 Native Workspace 连接该应用目录后，点击「在侧栏调试」。这仍依赖维护者持有工具链，不能当作普通用户已获得独立开发工具的证明，也不会额外要求存储批准。

最小下一步是将**原有** stage/watch/打包入口与必要校验、Catalog 和固定公共样式资源一起打成可分发开发工具，验证其在没有 Browser 仓库的目录中能从完成回执发布同一 Native 快照，再确定下载与版本配套方式。保留现有包格式、来源校验、Native 目录授权及 Host/Authority；不复制第二套运行或安装机制。目前这项独立分发尚未交付，也没有已发布的 npm CLI。本节区分已能独立编译的步骤与尚未独立交付的工具，不要求普通用户下载 Browser 业务源码。

### D. 官方可选工具 / 可信宿主修改：完整扩展链路

维护 `examples/sidebar-tools/<id>/` 中的配置、源码和声明图片；新官方候选在根目录 Catalog 登记，已有工具内容更新不必修改 UI 或资源路径映射。

```sh
# 可选：单独检查官方生成结果，不安装
node scripts/build-official-tools.mjs --out artifacts/official-tools-release
npm run check
npm run build
npm run build:dev
npm run verify
```

`prepare-public.mjs` 自动生成 `.wxt/public/official-tools/...`；最终包位于 `dist/production/official-tools/...` 或 `dist/development/official-tools/...`，目录、源码、大小和摘要必须一致。Chrome 加载整个 `dist/production/`；工具列表的官方入口按需读取 JSON，再经用户审核确认安装/更新。

持续开发复用 [扩展增量开发指南](../framework/extension-development-r131.zh-CN.md) 的 `npm run dev`，保存声明源码可重新生成资源；完整 Catalog 结构变化会刷新 WXT 资源清单。新资源不会自动替换用户安装的旧包、启动脚本或增加网站许可。不允许两个 Agent 抢占同一份 dist、Chrome Profile 或构建进程。

## 6. 统一 UI/UX 与代码质量规范

### 确认、反馈与 Promise/then（2026-11-09）

统一按[确认、反馈与异步调用合同](../architecture/browser-framework/confirmation-and-feedback.zh-CN.md)选交互与划分 owner：普通消息非阻断，字段/unknown 就近持久，丢弃/删除/覆盖用统一简短浮层，复杂表单保留业务界面。浮层不向正文插入 sticky 确认区；默认保留/取消、焦点循环与恢复、IME/Escape、单待决 owner 和编辑器让出/恢复模态共同验证。

业务决定必要性、目标/后果、dirty/revision、原服务条件写与真实回执；框架负责展示与生命周期。工具内部路由由业务 guard、跨工具离开由框架 guard 发起，同一意图一次确认；Web Flow 等消费者不因框架离开保护再复制弹窗。普通确认不替代权限审阅。

公开能力及签名只在[原 API](sidebar-tools.zh-CN.md#异步确认opendesktooluiconfirm拟议尚未实现)维护：`ui.notify` 已有最小源码，`ui.confirm` 已有 Bridge/Host/可信 adapter 源码实现及定向 Node 证据，安装与运行另验。不能假定所有候选已有导出；明确不支持且无待决 UI 才回退原安全本地确认，busy/取消/超时/撤权不另弹第二框。HTML/Vue 不强制迁移 React。

异步迁移须检查：不能将 Promise 或 cancel 对象当 boolean；同步 guard 全部调用点一致；then 返回/等待后续写入；void 任务有最终拒绝处理；并发/卸载/abort/超时全部结算；finally 只清本请求；确认后复核原对象/版本，回执后才清 dirty。正确 then 与 async/await 均可，不做全仓替换。完整行为条件由同一合同及其测试规格维护，不写每轮源码字符串断言。

### 获批官方风格试点（2026-11-01）

本轮按 [DESIGN 的当前试点](../../DESIGN.md#当前获批官方风格试点2026-11-01)与[唯一官方风格合同](sidebar-preview-kit.zh-CN.md#官方风格试点合同2026-11-01)执行。官方 [create?base=aria&preset=b0](https://ui.shadcn.com/create?base=aria&preset=b0) 默认为 Nova + Neutral + Inter + Lucide，base 显式选 aria，生成配置 style 为 `aria-nova`；命名 preset `Nova (Aria)` 使用 Geist，不与 URL 默认混称。出处、六类组件 registry 与最小 normal/hover/focus/disabled/invalid/loading、标签/帮助/错误状态在上述合同集中维护。

- 可执行值唯一来源是 `src/ui/design-tokens.css` 的显式 `.od-theme-shadcn` Neutral 变量/`od-*` 映射，以及 `src/ui/design-system.css` 的组件规范；不创建 Markdown 数值真相、主题引擎或工具私有公共样式副本。系统字体替代远程 Inter；字段统一14px属于侧栏密度偏离，不能冒称官方 md 前16px的原样输出。
- Button 显式 `base='aria'` 才用 RAC，默认 native 路径不变；Input/Textarea 新增 RAC，Switch 为真实 RAC。原生 select、保留原生键盘语义的按钮式 Tabs、inline confirmation 仅适配官方外观，不称 RAC Select/Tabs/Dialog，不假定存在对应 Shared UI 导出。语义、键盘、焦点、草稿与未知写入保护继续保留。
- 公开导入使用 `@opendesk/ui` 的 `Button/Input/Textarea`。Aria Button 动作优先 `onPress`，本地包装接受 `disabled/isDisabled`；Input/Textarea 使用 `disabled/readOnly` 和事件式 `onChange(event)`，以 `event.target.value` 取值，标签/帮助/错误由调用方关联。不要套用 TextField 的值式回调或 `isDisabled`，也不要把原生 IconButton、Card、Chat 展示组件称为 RAC。
- 本轮 public runtime only 路径已补齐显式主题内 Input/Textarea 完整字段外观；不要求作者为此另抄字段 CSS。标签/帮助/错误关联及工具布局仍由调用方持有。指南示例和 Skill 段已由原 owner 更新，本节只同步合同，不替代新候选验收。
- 作用域显式接入；公共组件参考浅/深、工具内容浅色，可信宿主/辅助区浅色。Portal 留在同一 ownerDocument 的主题容器；沙箱/ShadowRoot 在自身样式边界接入，不跨文档提升到 Host，不导入整套宿主 CSS/特权代码。
- 复用既有生成器完整五件套，不手修生成 HTML。ScrapyJS 保持原 owner、业务与权限；样式试点不触发其迁移，也不批量升级已安装 HTML/Vue/React 工具。
- `official-neutral-20261101-v1` 与 v3 保留历史身份。v3 独立评审未放行；最新 v7 的离线评审/交付结果见[当前证据索引](../../artifacts/sidebar-preview-kit/official-neutral-20261101-v7-evidence/README.md)，不由历史分数覆盖，也不外推为用户视觉终验。
- 当前候选为 `artifacts/sidebar-preview-kit/official-neutral-20261101-reviewed-v5/` 与 `artifacts/sidebar-preview-kit/official-scrapyjs-20261101-reviewed-v7/`。工具复用原 Button/IconButton，使用浅灰主要操作和白底选中按钮式 Tabs；配置标题视觉隐藏但保留区域名称，新建/保存图标保留 ID、title、禁用与反馈；明确的配置库入口打开保存配置列表与当前配置操作，命名/删除/草稿确认与焦点沿用原状态。公共按钮真实尺寸、系统深色下显式浅色语义色、导航当前态和JSON等宽已定向验证。

**推荐标准，不表示现有框架替你自动实现**：

- **直接复用入口**：[组件与组合用法](sidebar-preview-kit.zh-CN.md#组件与组合的直接入口2026-10-30)随原预览套件生成可操作 `components.html` 和 HTML/JSX 片段。React 复用实际 `@opendesk/ui`；HTML 的原共享样式构建器输出同源 Card 子集。控件按上方试点区分 RAC 与原生适配，不假定存在 Field/Select/Dialog 导出。
- **先选页面组合**：按[风格来源与页面组合](sidebar-preview-kit.zh-CN.md#风格来源与页面组合2026-11-01)选择列表/表单/详情/设置；Shared UI 不自动决定业务布局。紧凑列表不逐条套 Card，不复制 Cookie/书签的局部主题和业务 CSS。模板变化选来源保护与受影响离线交互，纯文档变化只检查内容/链接；具体通过条件在同节维护。
- **信息架构**：单一主操作，必要的次级操作；标题/表单/反馈/内容分区明确；避免重复标题、重复状态文本和密集按钮。宿主已有返回/工具标题时，按[导航合同](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md#同一宿主页头的可见路径与唯一返回现行)接入同一页头，不复制导航。scrapyjs 根页标题“scrapyjs 采集”，配置库标题“scrapyjs 采集/配置库”；唯一返回按配置库→采集根页→扩展列表，内容只保留业务。先区分工具/预览未接入与真实平台缺陷；按 2026-11-04 决定，所有已审阅安装工具可显示导航，取消当前官方 Catalog 版本、包 SHA、发行来源匹配门槛，真实安装身份、能力、epoch 与撤权保护不变。历史实际安装接入仍为 `NOT_TESTED`，不由文档修订变为通过。验证使用同候选完整宿主视图，覆盖唯一返回、层级与草稿/忙态及未知保护；评分适用时明确扣重复导航与冗余，不以同源 PASS 抵消。
- **内容区与状态行**：当主体已明确操作对象且没有可切换目标时，不额外常驻「当前网页／对象类型／已检测」说明行。刷新等区域动作放在所属内容区标题右上角，保留可访问名称、焦点与忙碌禁用，不为按钮保留一整行。删除说明行时同步移除对应 DOM 查询与渲染分支，加载、空态、权限和失败仍由实际状态区告知。状态文案自然换行，不用固定高度、`min-height` 或纵向均分制造底部留白；默认复用 8px 分隔间距、12px 卡片内边距，并同步交互 HTML 的位置与状态排版。
- **可信工具栏操作归属（R1.9.5）**：正式 Side Panel 工具详情应保持「返回图标 — 工具标题 — 设置图标 — 卸载图标」的同一水平行。返回到标题建议使用共享 8px 间距，标题不额外缩进；工具专属设置优先复用既有 `#sidebar-tool-settings-open`，由可信宿主调用工具已有设置视图，不在内容区增建一行浮动齿轮或 Logo 标题。正常窗口验证受影响的同排、点击和焦点返回，不能用绝对定位覆盖；历史 320/360/400/480px 专项仅在当前任务明确要求时执行。自定义 HTML/Vue/React 沙箱工具不因此取得 Host DOM 或新的权限。
- **R14 可选 Header 动作**：框架拥有 Header，应用拥有业务。沿现有 `setNavigation` 的可选 `headerActions` 提交至多 6 个动作的完整快照，切页/状态替换不合并旧动作；字段、未知字段/重复 ID 拒绝规则见[唯一导航合同 R14](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md#r14--可选-header-动作完整快照)。仅 `OpenDeskTool.navigationFeatures?.headerActions === true` 表示 SDK/Host 两端支持；增强调用返回 `false` 立即重提不含该字段的旧 base，非空动作与 `secondary:'more'` 冲突，`secondary:'transfer'` 可共存。旧 normalize 输出不变；Host `headerActionsEnabled:false` 可关闭新投影，原导航和内容业务入口继续可用；v1/v2 包不改 schema、不做持久化迁移或强制重包。完整示例含 feature fallback 和事件解绑见[公开 API](sidebar-tools.zh-CN.md#r14-headeractions-可选接入示例)。
- **Header 状态与安全**：原 `navigation-action`/`opendesk-tool-navigation` 仅新增 `{action:'header',actionId,page}`，旧 `back/primary/secondary` detail 保持 `{action}`。Host 绑定真实实例、页面和快照 revision，`busy/dirty/actionReview` 时新动作不可执行；应用同步真实页面及 `setState({dirty,busy})` 并复核动作，切页、撤权和卸载清理投影/监听，未知效果不重放。动作不传 `permission/js/url/html/callback`，CustomEvent 不当作 `isTrusted`；危险授权、代理应用配置、Cookie、采集不允许无确认快捷执行，仍经原安装/Authority 与可信审阅。源码与定向 Node 证据见[导航合同状态](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md)；AI Proxy / ScrapyJS 已接入并完成定向 Node 与浏览器源码夹具验证；构建、安装与 Native 分层记录，夹具不证明实际安装，不据此编造正式分数。
- **紧凑一致**：优先复用项目现有语义、圆角、间距、字体等级与浅色/深色方案；但沙箱 CSS 不自动继承宿主样式，需在工具自己的 CSS 显式定义统一 token 或使用本地构建出的静态样式。不新建第三套共享设计系统。
- **尺寸**：正常窗口默认缩放，验证当前受影响的自然换行、内容滚动和可见操作；不可依赖固定宽度。历史 360/400/600 CSS px、200% 缩放及物理宽度专项仅在当前任务明确要求时执行。Chrome 的实际最小侧栏宽度以实测为准，不能声称所有设备能达到 320px。
- **无障碍**：表单 `label`，图标按钮 `aria-label`，键盘焦点/Enter/Escape，动态状态 `role=status`，足够对比度，不仅凭颜色表示状态；加载中、错误、无数据、权限不足、只读预览、保存成功都需明确反馈。
- **数据与性能**：不反复对整页做昂贵扫描，不在主工具 iframe 里执行持续后台任务；页面监听、定时器、Observer 应有销毁策略。处理长文本、超额/并发冲突时给错误和恢复路径，不静默截断或覆盖。
- **安全**：页面内容通过 `textContent` 或明确净化的数据模型展示；不要把不可信 HTML 直接插入。不能借助 DOM 字符串过滤代替真实 CSP、授权与消息校验。
- **依赖**：普通工具优先零运行时依赖。React/Vue/第三方库必须锁定版本、本地编译、遵守许可证与包预算；只在明确声明且宿主支持 `uiRuntime` 时使用对应固定 Shared UI，不假定其他宿主库、Tailwind 或 CDN 自动可用。

## 6A. 可安装工具的信息架构与交互基线（知识收件箱 R24 验证经验）

适用于 quick-notes、reading-toc、web-markdown-clipper、markdown-workbench 及 React/Vue 预编译工具的相关交互；这是共用设计规则，不是每次开发的验收清单，也不会使普通工具获得宿主权限。只验证本次受影响的交互与保护，正式证据按当前适用合同处理。

- **先内容后操作**：列表优先标题、摘要、状态与更新时间，搜索和常用筛选位于同一清晰区域；备份、删除等低频/危险动作使用次级入口。工具 iframe 不重复宿主已有的页级导航和标识。
- **阅读与编辑分离**：默认阅读内容；点击编辑才显示表单。保存按钮由与已提交值比较的 dirty 状态控制，不能仅因进入编辑模式而标记已修改。保留取消与修订冲突反馈。
- **安全内容展示**：用户 Markdown/网页正文为不可信文本。使用文本节点构建标题、列表、代码、引用等；不能将未经信任的文本赋给 innerHTML，不得自动执行 Markdown 内 HTML、远程脚本或加载远程图片。超长文档可以完整显示为纯文本回退，不得静默截断。
- **状态不占屏**：加载、空收件箱、搜索无结果、保存中/失败/成功、删除确认分别建模；成功反馈短暂出现，失败反馈保留；不要用常驻信息条代替主内容。
- **窄屏与宽布局共用语义**：保留按钮换行、筛选和代码块的局部滚动及正文可读性，不用外层整体横向滚动隐藏问题。开发只修复当前入口实际受阻的布局；历史 360/400/600px 与独立标签页专项仅在本轮明确要求时执行。
- **隔离样式映射**：在工具 CSS 内映射与宿主 R20/R21 相同的间距、圆角、焦点、字体与明暗语义；sandbox iframe 不会自动继承宿主 CSS 变量。不引入大体积 UI 依赖来解决少量局部控件。
- **焦点与数据安全**：列表打开详情、编辑切换、确认框关闭后，应合理恢复焦点；支持 Escape 与 Ctrl/Cmd+S，宿主 dirty 状态通知必须避免响应乱序。删除和覆盖仍通过已有权限/修订合同验证，不能用 UI 判断代替受信任服务校验。
- **原生键盘浏览**：记录列表用真正的 button/link 表达操作，保留 Tab 顺序与 Enter 激活；只有焦点处于列表项时才截获 ↑/↓、Home/End，不能抢占输入框、下拉选项或页面级快捷键。打开详情后焦点移至内容标题，返回列表后恢复原记录焦点；使用可被读屏读取、视觉上不占空间的快捷键说明。
- **逐层退出与聚焦可见**：Esc 优先关闭当前菜单、结构大纲或对话框；退出未保存编辑须走同一丢弃确认，普通阅读态才返回列表。不以无条件 :focus{outline:none} 覆盖 :focus-visible；焦点行为改变时在正常使用条件下验证，360px 与缩放专项须本轮明确要求。
- **交互证据**：列表键盘、焦点或编辑退出受影响时，只验证相关按键、焦点恢复和拒绝丢弃编辑；撤权涉及数据保留时验证已保存记录仍在。进入适用正式验收时，沿用至少两条真实保存记录与 ↑/↓/Home/End/Enter/Esc 的既有门槛。Headless 预览、受控扩展和用户真实站点证据分级；历史 200% 缩放证据保留，不自动要求本轮重测。
- **真实验收分级**：当前任务进入正式安装验收时，按适用合同检查源码/生成包一致、安全负例、真实 Chrome 安装与 sandbox 交互；开发阶段仅选择能证明当前操作的场景。历史 360/400/600px 明暗截图矩阵仅在本轮明确要求时执行；实际在线 ChatGPT、macOS Native 落盘与系统剪贴板按当前任务所需分别取证，不因 CFT 受控页面 PASS 冒充正式通过，相关未测项标 `NOT_TESTED`。

具体参考 projects/knowledge-inbox/src/ 与 tests/framework/knowledge-inbox-native-r1.test.mjs；其他工具只有在出现相同缺口时才按需迁移，不批量重写。

## 7. 按改动选择验证；正式验收沿用适用合同

以下是验证入口，不是每次开发的最低全量矩阵。完整矩阵/正式包验收仅由用户当前明确要求或适用正式交付合同触发；保留现有标准与历史证据，未执行不标 PASS。

| 层级 | 可选场景 | 何时做 |
| --- | --- | --- |
| 合同与打包 | 有效/无效 config、未知 capability、恶意 HTML/CSS、路径逃逸、体积边界、无远端执行 | 改动对应配置/资产/依赖保护时选相关项；交付安装包时按原打包合同 |
| UI 与状态 | 首次打开、空态/加载/报错、保存回读、切换/重开、键盘、暗色 | 只检查本次改变的状态和操作；宽度/缩放专项须当前明确要求 |
| 权限与生命周期 | 导入不执行、确认安装不自动打开、预览不写入、撤权/更新/卸载、旧会话拒绝 | 对应能力、来源/身份、会话或数据保护受影响时选必要正负例；正式阶段按合同补全 |
| 受控 Chrome | 安装真实 JSON、交互事件、独立标签页差异、刷新/站点切换、权限拒绝、重复打开 | 当前行为必须由浏览器证明时选相关场景；完整安装验收由当前任务/正式合同触发 |
| 真人网站和 Native | 真实目标站点、用户 Mac/系统权限、下载落盘、Native 文件创建及读回 | 当前核心操作或正式合同需要该证据且环境/授权具备时执行；环境可用本身不触发验收 |

命令入口按需取用，不顺次执行；构建失败先定位相关入口、日志和现有定向检查，相关输入和诊断依据均未变化时不重复全量构建。日常源码迭代复用已有 watcher；纯文档/Skill 修改不运行以下产品命令。

```sh
# 选择本次受影响的检查/测试文件，公共合同与 Host 并非每次都改动：
npm run check
node --test tests/environment/sidebar-tools.test.mjs
node --test tests/environment/sidebar-tools-host.test.mjs
# 当前明确要求/适用正式合同需要全量源码回归时：
npm test
# 确需 production 产物证据时：
npm run build
node scripts/verify-package.mjs dist/production
# 当前交付合同需要双环境验证时：
npm run build:dev
npm run verify
# 当前任务需要交付完整扩展 ZIP 时：
npm run pack
```

明确区分 `PASS / FAIL / BLOCKED / NOT_TESTED`；记录候选 commit、包 SHA-256、Chrome/OS、实际安装路径、权限和截图/日志。`STAGED_NOT_INSTALLED`、Node 单测成功、CI 受控 DOM 浏览器通过、生产打包成功，均**不能**自动升级成真实网站、Native 文件写盘或完整产品 F3/ZIP 验收。

## 8. 文档分层与交付清单（人看 / AI 看）

| 文档职责 | 规范位置 | 内容 |
| --- | --- | --- |
| **统一开发方法（人）** | `docs/api/sidebar-tool-development.zh-CN.md`（本文件） | 所有同类工具的开发循环、项目结构和验收 |
| **统一接口参考（人/AI）** | `docs/api/sidebar-tools.zh-CN.md` | schema、操作名、权限、边界；按源码维护 |
| **具体工具的用户手册（人）** | `examples/sidebar-tools/<id>/README[.zh-CN].md` | 安装、用法、支持/不支持 |
| **特殊工具补充说明（人）** | `examples/sidebar-tools/<id>/DEVELOPMENT.zh-CN.md`（按需） | 仅写与统一规范不同的可信逻辑/迁移/测试 |
| **仓库/工具 AI 限制（AI）** | 根 `AGENTS.md`、可选工具目录 `AGENTS.md` | Agent 只读/可写职责和禁止事项 |
| **复用执行流程（AI）** | `.agents/skills/opendesk-sidebar-tool-dev/SKILL.md` | 按任务类型选择修改、打包、测试、报告 |
| **需求与业务路线（人）** | 单工具自己的 `REQUIREMENTS/ROADMAP`；跨工具路线才归 `docs/product/` | 用户故事、产品优先级、未实施需求，避免在通用文档复制私有产品规格 |
| **工程验收与原始证据** | `docs/framework/workstreams/`、`evidence/` | 候选 SHA、包身份、原始日志和限制 |

**交付必须自检**：源码能单独维护；所生成 JSON 与授权声明一致；默认预览不执行写入；手动导入能审查并确认；官方发行由 Catalog 从可信源码生成并验证；UI 可访问/可用；权限/撤权/数据保留符合设计；测试结果及未测边界有证据；不修改无关工具或重建工具框架。

本规范不定义未来应用市场的远程安装协议，也不宣称公网安装交接、个人内容迁移、远端组件热更新、通用 Native 文件 API 已实现。这些独立于现有 `opendesk.sidebar-tool.v1` 的本地开发与导入闭环。

## R25.1：与本地开发选项卡的交付关系

Side Panel 工具继续以 `opendesk.sidebar-tool.v1` 包交付，使用现有打包校验、共享安装器和工具数据空间。**不要把运行成功的 Page USER_SCRIPT 或 Controller 代码直接包装成 Side Panel 工具 JSON**；它们已有独立冻结/授权/安装合同。开发选项卡「本地项目」的保存按钮仅对支持的 `page-userscript`、`controller` 项目开放，在按各自 Authority 完成正式安装后，分别于「扩展」统一列表中以「网页增强」标签管理，以及在「我的 → 已安装任务」管理；仅保存源码不等于安装完成。独立的 Side Panel 本地包应按照本文项目构建、审阅并安装，不存在自动转换器。在线市场上传、作者身份、草稿和版本托管接口尚未交付，不要在 UI 或文档宣称发布成功。

## 工具多语言：默认单语言，按需增量

应用 UI 本地化按唯一正式合同 [Sidebar Tool 本地化](sidebar-tool-localization.zh-CN.md) 实施。**默认只写源语言**，不需要自动翻译、`chrome.i18n` 或新的 Browser SDK 接口。用户提出增加语言时，在原项目增加受校验的 `locales.json` 和构建期 `tool.config.json.locales`，使用同一 `html/css/js` 受限工具包、相同工具 ID 升级，不改变能力与业务数据。Side Panel 沙箱仅通过 `OpenDeskTool.locale` / `OpenDeskTool.onLocaleChange` 获取展示语言；缺词条回退原文。对网页悬浮等可信 UI，复用受控资源但仍必须留在宿主可信代码内。具体原文指纹、占位符、离线、安全及证据等级见正式合同。
