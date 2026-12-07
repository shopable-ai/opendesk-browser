---
name: opendesk-extension-runtime
description: Engineer Chrome MV3/WXT Background/Content/MAIN, SDK/Host/Authority installation, revocation and lifecycle across Controller/Page/Side Panel/Native. Own shared Page Program Authority implementation; not first-party feature logic, unified-list UI, sandbox app packaging or user program publishing.
---

# OpenDesk Browser · 扩展管理员多运行环境与 Chrome API 工程

## 仅 Browser 开发者/管理员：插件本体构建与更新

此 Skill 属于**OpenDesk Browser Chrome 插件自身**的工程维护，和普通用户在「扩展」中创建/更新应用是**两个不同的操作主体**。管理员编辑 WXT/MV3/Host/SDK/固定 Content/Background 时复用现有开发流程 [Browser 持续开发与安全刷新](../../../docs/framework/extension-development-r131.zh-CN.md)：

- 本地 `main`、`npm run dev`、稳定 `dist/development` 负责持续编译与安全刷新；已有 watcher 时复用，不重启第二个写入者。
- Sidebar Tool 源码热开发沿用原 watch/stage、Native 来源校验与 sandbox 预览会话；平台只补已证实的发布/订阅/生命周期缺口，业务仍留工具目录。官方包 JSON/Catalog 数据变化不执行安装，也不应退役 Native 预览连接；可信 SW/SDK/Manifest 变化仍按现有安全栅栏刷新。真实 CSS+UI/JS 两次可见、坏构建保留与安装数据隔离须分别验证，不能把包 SHA 变化当画面 PASS。操作见[唯一工具开发文档](../../../docs/api/sidebar-tool-development.zh-CN.md#b-本地只读预览改得勤但暂不安装)。
- 确需发布插件本体才独立执行 `npm run build`、包校验及隔离 Chrome 验收；不能把每次普通应用改动都升级为整包重建。
- 发布 Standard 前按 [GrayDove 发布检查清单](../../../docs/release/greydove/RELEASE-CHECKLIST.zh-CN.md#0-standard-商店包预检) 检查内置工具。用 `node scripts/build-official-tools.mjs --check` 对照源码版本、实际选用的正式包和 SHA-256，确保预期升级已合入发行提交。现有构建自动生成 `official-tools/` 并校验字节，CWS 预检从最终 ZIP 对照上一份送审包的工具版本。
- Chrome 的扩展 ID、Profile、Native `allowed_origins` 和用户授权由维护者核验；禁止以删除/重装日常 Chrome 扩展处理应用版本。
- 受审第一方 `trusted/` 若进入 Browser 固定入口，静态代码变更必须走本体开发部署；`opendesk-sidebar-tool-package` 生成的 JSON 不包含这些特权代码。

普通用户只看 [应用开发与更新](../../../docs/product/extension-app-user-workflow.zh-CN.md)，不需要这些编译指令，也不能为了安装应用取得 Chrome 原生特权。两类更新的完成证据分别记录：应用包 `PACKAGE_READY` / 安装 `INSTALLED_CHROME_NOT_TESTED` 与插件本体 `BUILD_PASS` / `CHROME_NATIVE_NOT_TESTED`，不能相互提升。

## 触发范围：维护扩展，不是给用户写脚本

当用户要求修改 OpenDesk Browser 自身 Chrome 插件的 `background / service worker`、Content Script、`page / Controller`、浏览器原生 API、权限、消息桥、扩展入口、WXT Manifest、Native 连接或跨运行环境行为时触发。解决常见混淆：**代码在哪里编译、在哪里实际执行、谁检查来源和授权、结果由谁接收**。

现行五 Tab「我的 / 扩展 / 工作流 / 开发 / 云控」见 [R4 产品规格](../../../docs/product/sidebar-ui-spec.zh-CN.md)。扩展中心是一处管理入口，不能因此让每个应用独立成为 Chrome Extension 或直接拥有 SW/Content 权限。纯 Side Panel/设置/Marketplace 排版用 [扩展 UI Skill](../opendesk-extension-ui/SKILL.md)；第一方 Stay Focus/Time Review 业务与可信 UI 准入用 [可信功能 Skill](../opendesk-trusted-sidebar-feature/SKILL.md)；用户在“开发”输入 JS/React/Vue 则用 [脚本 Skill](../opendesk-script-authoring/SKILL.md)；动态应用包归 `opendesk-sidebar-tool-dev`，Page Program 正式安装归 `opendesk-program-publish`。本 Skill 是既有工程体系的维护规范，不是新 SDK、Host、Runner 或权限注册表。

**可进入框架修改的判据**：明确要求修通用 Page Program 安装/撤权、Browser SDK、MV3/Host/Authority 的任务，本来就属于平台所有权，允许按职责修改 `src/`，不能被“凡 src 变更就拒绝”的 CI 误拦截。若从某独立扩展衍生，需先证明公开 SDK 的具体限制、可复现失败、为何业务目录无法解决、跨工具通用价值、最小公共接口/文件/测试及权限/兼容/生命周期影响，否则标 `SDK_GAP_NOT_PROVEN` 并保持平台只读。通用 Broker/Installer 禁止硬编码 ChatGPT、Mind Map、Cookie Editor 等单工具业务。

**可复用 Runtime 与专属业务解耦门禁**：对 AdBlock / Stay Focus 等工具要优先遵循[宿主解耦合同与 AdBlock / Stay Focus 最新源码审计](../../../docs/architecture/browser-framework/sidebar-tool-host-decoupling.zh-CN.md)。L1 业务目录归属、L2 通用宿主去业务硬编码、L3 受限策略包独立升级、L4 新特权算法升级分别审查。现有 `src/platform/chrome/browser-managed-site-policy.js` 属于公共原语而非已发布的全量第三方 Browser SDK；新受管能力要经过原 Registry/Schema → Dispatcher/Host/Authority → Chrome Driver 与安装/撤权/原生读回全链，不可在 `src/sw.js`、安装器或 UI 总控继续复制产品专属分派。不创建第二套运行时，也不通过动态 JSON 执行 Worker JS。

## 通用确认与异步生命周期（2026-11-09）

用户要求公共确认能力时按[唯一确认与反馈合同](../../../docs/architecture/browser-framework/confirmation-and-feedback.zh-CN.md)维护原 Bridge/Host、唯一可信 React 根和真实来源；公开签名/状态只在[原 API](../../../docs/api/sidebar-tools.zh-CN.md)维护，当前 `ui.confirm` 已有源码实现，须按目标 Host 初始化声明判断可用性。同时接通沙箱两端受控传输/合法键盘路径与可信 environment adapter；不新建 Authority 或把业务 DOM/执行回调穿过公开接口。

保留 `requestBrowserClick` 的原真实 click/run/settle 链；普通确认结果不授予激活。旧同步 guard 的全部调用点须核对，避免 Promise 真值提前导航或回调＋await 双执行。原 pending owner 不得被新请求覆盖；取消消息绑定原实例/requestId，abort/超时/撤权/销毁及迟到回包恰好一次结算，清理 Host UI 与 Bridge 等待项，finally 不覆盖结果。

只为当前展示等待安排预算，不整体放宽 RPC/可信授权期限；兼容、焦点、取消、busy、手势与未知不重放按受影响行为验证。工具 CRUD/草稿判断留原业务 owner，规范变化不算运行通过。

## 用户先选需求，再调查运行环境

先用 [五种使用场景与多 JS 分工指南](../../../docs/api/extension-development-selection.zh-CN.md) 解释：网页自动化用 Controller，网页增强用 Page USER_SCRIPT，界面用 Sidebar Tool，后台服务先核查固定可信能力，组合式应用跨现有职责协作。后台是独立产品场景，但不意味着普通作者可安装任意特权后台 JS；组合式应用不新增第五套 Runtime。触发源与 JS/React/Vue 技术分别选择。普通作者沿公开 API 与示例开发，不要求先读框架源码。

## 按当前任务取用权威事实

先检查真实 `main`、`AGENTS.md` 的当前阶段、用户最新优先级及目标文件 diff；需要测试/构建时才核对测试指南、对应流程与共享资源。以下只读相关章节和直接依赖，不预先做全框架研究：

- `docs/api/browser-sdk-prelaunch-contract-20261013.zh-CN.md`：预发布 API 统一、Chrome 官方语义优先、旧接口只迁消费者不保留重复兼容；
- `docs/api/runtime-globals-and-preinstalled-libraries.zh-CN.md`：Controller/USER_SCRIPT/宿主/SW/iframe 可用变量的不同世界；
- `docs/architecture/browser-framework/current-and-target-framework.md`、`docs/architecture/browser-framework/plugin-capability-architecture-r8-adr.zh-CN.md`；
- `docs/architecture/browser-framework/script-runtime-and-dependencies.md`、`docs/architecture/browser-framework/custom-tool-ui-and-local-development.zh-CN.md`；
- 真实源码 `wxt.config.mjs`、`manifest.json`、`src/sw.js`、`src/entrypoints/`、`src/framework/ChromePage.js`、`src/framework/sdk/`、`src/platform/host/`、`src/scripting/user-scripts/`、`src/ui/`、`native-agent/`；只调查本次有关的模块。

**旧 `src-bex` 只读**。新代码需要满足最新 Browser SDK 审定合约，不能盲目迁入旧 `chromePage` 接口或旧的 Source/Worker 全局。文档中的“目标”不等于源码已有、Node PASS 不等于实际 Chrome PASS。

## 先出“代码执行位置与调用电路”，再改跨世界源码

按用户需求为每段代码标注：`source owner` → `build entry` → `runtime world` → `RPC / sender` → `Authority` → `result/stop owner`，不要把 JS 都统称为“在浏览器后台运行”。

| 世界/位置 | 真实职责 | 不应拥有 |
| --- | --- | --- |
| MV3 Service Worker / Background | 受信扩展事件、平台消息路由、原生 Alarm/规则/后台业务；可能被 Chrome 挂起与恢复 | 可直接访问的网页 DOM、永久常驻内存、用户脚本任意源码的特权执行 |
| Content Script / ISOLATED 桥 | 已审核、具站点/文档身份的网页观察/受限桥；交付给正确的 Host | 任意宿主 API、跨站无授权操作、把 MAIN 等同于 ISOLATED |
| 网站 MAIN | 网站自身对象及经严格约束的固定桥能力 | 扩展 SW/Side Panel 权限、Controller `page`、自动注入的私有全局 |
| Page `USER_SCRIPT` | 用户已许可网站的 DOM / 受管 Page UI / 明确 Stop | Controller 的 `page/params/axiosx`、直接扩展 `chrome.*` 全局、Sidebar Tool `request` |
| Controller 独立受控 Worker | Playwright 风格 `page`/Locator/`params` 和受限运行结果 | 网站 `document/window`、特权 `chrome.*`、把 Controller 代码直接注入 MAIN |
| 可信 Side Panel / 扩展页面 | 静态编译的页面 UI、实际 Chrome 用户手势与受信 Host 连接 | 运行动态用户/市场工具包源码并允许直接访问 `chrome.*` |
| 「扩展」应用：动态 Sidebar Tool opaque-origin iframe | 已验证包自有 UI、`OpenDeskTool.root/request` 的被审桥能力 | 任意 Chrome/Native/网页 DOM 直接权限 |
| Native Go / 授权 Node Provider | 已授权本机来源/文件、Native 协议和有界开发服务 | 未授权磁盘访问、云聊天指令直接签发本地权限 |

选择环境必须基于**行为、生命周期和信任关系**，不能因为“Background 好实现”就塞入全部任务，也不能因关闭 Side Panel 需要持续运行就使用 UI 计时器模拟后台。Controller `page` 是 Worker 词法对象/受控消息路径，不是网站 `window.page`；不要误称一切都在 Content Script 直接运行。

### 同一扩展项目含多个 JS 文件：先找实际加载入口

文件名、目录、`import` 和 React/Vue/JS 语言本身都**不授予运行世界**。调查现有实现时按顺序给每个文件标出：**谁声明角色 → 谁编译/加载 → 运行在哪个 JS World → 谁校验权限 → 谁控制启动/停止**。同一执行图可复用模块实例；同一纯模块被不同世界的入口消费时，各自有独立实例，不能假定共享内存、全局或权限。Prompt Shortcuts 的 v2 `files.dependencies` 把 `trusted/model.js` 选进沙箱，固定网页入口也导入该模型：复用源码不提升沙箱权限，也不使网页副本随 JSON 自动升级。

| 用户或扩展源码 | 由谁决定执行位置 | 当前实际链路及边界 |
| --- | --- | --- |
| 单文件 Controller 草稿、已授权本地 Controller 项目 | “开发”的运行草稿入口 / 项目 `runtimeKind: controller` | `src/ui/script-editor.js` → `src/run-host.js` → `src/scripting/sandbox/worker-runtime.js`；Worker 有词法 `page`/Locator，无网页 `document` |
| 单文件 Page 试运行、本地 Page 项目 | “在当前网页试运行”入口 / `runtimeKind: page-userscript` | `src/ui/script-editor.js` → `previewPageScript` / 本地 `page.preview` → 受信 Broker → `chrome.userScripts.execute` 的 `USER_SCRIPT`；临时预览不是已安装自动运行 |
| 正式安装的 Page Program | 固定 Page Candidate/验证、批准的 `pageRules`、用户确认安装 | `src/scripting/user-scripts/installed-programs.js` 先 register 固定 bootstrap，命中后经安装/文档/代际核验再 execute 固定源码；当前正式自动入口为顶层文档、document_idle；`pageFrames` 是另一受管资源合同 |
| OpenDesk Background / 固定 Content | `wxt.config.mjs`、`manifest.json` 及 `src/entrypoints/` 静态构建入口 | `src/entrypoints/background.js` → `src/sw.js`；`page-relay.js` 对应 ISOLATED；独立的 MAIN SDK 由 Manifest 指定；同一个项目的多个文件由静态 `import` 链接 |
| Sidebar Tool | `tool.config.json` + 统一工具打包器 + 原安装器 | `tool.config.json.files` 选择 UI 及允许依赖进入 opaque iframe；目录名不授予权限，选入的纯模块仍在沙箱；固定可信后台不能由 JSON 替换 |
| 第一方多世界应用 | 各自唯一业务目录 + 经审查的固定扩展入口 | Stay Focus R2：`examples/sidebar-tools/stay-focus/trusted/` 是唯一可信业务源，旧 `src/stay-focus/` 包装文件已删除；AdBlock 的 `trusted/` 亦由固定入口接入；Time Review 仍由 `src/time-review/` 维护可信后台，UI 源在其安装式项目 |

诊断时必须**反向追踪 import/注册/事件监听**，并核对 Manifest 生成产物、工具配置所选文件、受信任入口的实际消费者。`src/` 不必然是平台业务，`examples/` 不必然是沙箱代码；最终权限取决于是否进入已审计的固定构建闭包及运行时 Authority。普通导入的 `.opendesk-tool.json` 不得附带任意可执行 Background/Content 模块；需要新跨环境能力时先找公开 SDK，证实缺口后才最小扩充平台。

**控制权与停止要追到实际 owner**：本地 `runtimeKind` 仅支持 `controller` / `page-userscript`，由 project.resolve 核验身份和准备代际，编辑器分发 run.start / page.preview。Controller 由真实可见扩展文档中的 RunHost 拥有，pagehide/dispose 终止其 Worker；切 Tab/隐藏 UI 不等于 owner 销毁，SW 恢复不得重放旧任务。Page 预览可在编辑器关闭后留在原网页；预览 Stop 只退役对应预览，安装版停用/卸载另撤销后续注册启动。受管 UI 清理仍可能返回 unknown；未知栅栏须按原协议结束原文档，不能盲目重试。未登记的 DOM/监听/计时器副作用可能需刷新，不能宣称 unregister 销毁整个 USER_SCRIPT 世界。

**升级与权限分层**：Stay Focus 已支持通过受审 focus.* 修改参数，但替换计时、DNR 或提醒实现仍需固定扩展升级；独立后台升级沿其既有 R4 REQUIREMENTS，不新建运行器。当前 Manifest 的 declarativeNetRequestWithHostAccess 是必需权限，idle 才是可选权限；工具许可、网站许可和真实手势仍分别检查。

推荐按一个真实用户流程走查：安装/打开 UI → 原生许可与工具身份 → SW/USER_SCRIPT/Controller 实际调用 → 网页或 DNR 效果 → 关闭侧边栏 → 站点切换、停用、撤权、更新、卸载的真实收尾。记录 SOURCE_CONFIRMED 与 NOT_TESTED，**不把编译成功等同于正在运行**。

需要解释旧/新实现时输出两张真实路径图，列出旧 `chromePage` 到现有 `page / RunHost` 的职责对应，并标记 `SOURCE_CONFIRMED`、`RUNTIME_TESTED`、`UNKNOWN`，不靠假定的原生调用图。

## Chrome 官方 API、来源与生命周期的硬门槛

1. **Chrome 官方命名/语义优先**，先读取现有 `SDK Registry/Contract`，避免同一能力二次封装/重复别名。涉及 API 清理时迁移所有真实消费者、示例、测试和当前文档；不创建第二 SDK/RunHost/Authority/Broker。
2. **每条消息**必须核对真实 extension/sender、tab/window/`documentId`、站点 `origin`、安装版本/代际、能力、当前有权目标和必要的真实用户手势。`id`、`capabilities`、市场“官方”、客户端声称的 Host 字段都不能替代服务端权威。
3. **授权撤销和生命周期**覆盖导航、SPA/BFCache、标签页关闭、SW 休眠/重启、Native 断连、取消/Stop 和迟到回包。`PENDING` 不是成功；未知副作用保守只读对账，不能盲目重发执行。
4. **CSP/MV3**：不能把任意远程 JavaScript 作为扩展特权入口执行；Chrome `userScripts` 的特殊用途与普通页面/宿主政策不同。只由已审核的固定 WXT entry 静态编译进入可信页面；第三方 JS/用户导入工具留在相应限制世界。
5. **构建目标**由 `WXT` 和既有静态输出合同管理：不私自增加 Manifest 权限、SW bundle、动态 loader、CDN 或第二 Node/Go Runtime。变化触及固定入口体积、资源哈希、独立 Standard/Developer 产物时分别审查，不只看 JS 文件编译成功。
6. **权限最小化**：区分 `permissions`、`optional_permissions`、`host_permissions`、用户网页脚本开关和各 Program/Tool 的独立许可，避免从扩展“拥有全站权限”推导所有工具可以全站读取。

固定网页入口和动态 Page 混用入口或安装管理时，按[网页功能的加载与授权](../../../docs/architecture/browser-framework/site-permission-onboarding.zh-CN.md#网页功能的加载与授权)追踪状态检查直到真实加载者。固定功能不将 `chrome.userScripts` 当作准入条件；涉及迁移时验证开关关闭下的挂载与核心操作、Chrome 限权和旧文档拒绝，以及动态 Page 仍受开关约束。

## 一次工程变更的最短闭环

工作流真实本机 Codex 的中文两轮复测，使用[唯一核心冒烟手册](../../../docs/framework/guides/workflow-core-smoke.zh-CN.md)。它包含真实 SIDE_PANEL、同一对话、独立 DOM、Run/Result/sourceHash、唯一填写及资源释放的判定；已有证据先按相关输入复用。只解释结果或整理经验时不启动模型／浏览器；该用例不自动触发正式验收，也不把历史 Profile、CLI 版本或 RunId 固化为默认配置。

按 [AGENTS.md 的开发阶段规则](../../../AGENTS.md#开发阶段先完成核心需求与最小验证用户于2026-10-17明确)先修当前核心操作；用户调整阶段后，旧 GOAL、计划与历史清单不继续充当完成条件。仅改文档/Skill 时只核对链接、事实、元数据及阶段逻辑，不运行产品测试、构建或浏览器。

- **当前缺口**：先在现有入口执行最短核心操作链，记录失败或未验证步骤；只核对相关源码/入口、执行世界、来源/目标身份、结果与 Stop 归属，不为普通修复制作完整研究表。
- **最小修改**：先修既有模块/消费者，保持一个真实入口和一条结果链，不建立重复 Registry、Host、Worker 或灰度兼容副本。
- **开发验证**：按当前缺陷、改动与受影响的保护，从 `tests/environment/browser-tabs-host.test.mjs`、`sidebar-run-host-build-boundary.test.mjs`、`native-page-program.test.mjs`、`runtime-globals-zero-arg.test.mjs` 及实际能力测试中选必要项。权限、CSP、来源锁定、身份、撤权及未知副作用受影响时保留对应负例；仅当当前行为必须由浏览器证明时，选择已有 Chrome 驱动的相关场景，不因触及 SDK/Controller 就启动整套原生验收。
- **按需产物检查**：日常迭代复用已有 dev watcher；确需编译、入口闭包或 Manifest/包证据时，选择对应检查或构建/`verify`。构建失败先查相关入口、错误日志和现有定向检查；相关输入和诊断依据均未变化时，不重复全量构建，不将失败扩大成构建研究。执行前核对实际 dist/Profile/端口占用。
- **正式验收**：完整测试矩阵、production 包/ZIP、Chrome 与用户 Mac 验收、CWS 审查及独立评分，仅由用户当前明确要求或当前适用的正式交付合同触发，核心可用后再按合同执行；资源充足不是触发条件。历史标准与原始证据保留，同输入证据才可复用。
- **证据分级**：按实际执行范围报告 SOURCE_WIRED、NODE_PASS、BUILD_PASS、CHROME_NATIVE_PASS、MAC_NATIVE_PASS、INSTALL/ZIP_PASS、CWS_COMPLIANCE_REVIEW；记录适用的候选身份、包摘要、运行 ID 与限制，一项不得替另一项。未执行的相关正式项标 `NOT_TESTED`，不为开发完成新建全量验收报告或账本。

## 验收评分

仅在用户当前明确要求评分或适用正式合同要求评分时，对架构唯一性、Chrome API 正确性、执行世界/权限边界、生命周期/Stop、可靠性、源码与包体积、原生证据等适用维度独立评分。适用 95+ 目标时，相关高风险维度仍须逐项 ≥95；未测试标 `NOT_TESTED`，不伪造通过。普通开发报告核心操作和定向验证；原生项未测只限制原生结论，若确实阻塞当前核心操作才作为当前 blocker。

## 有限公共 MV3 后台预算：R1.4 源码阶段

只使用已存在的 `src/sw.js` 与 `src/platform/chrome/browser-managed-site-budget.js`、原有 Browser SDK/Installer/Authority。普通应用的 `site-budget.v2` 是经过审核的数据合同，**不是动态 Worker JS**；`browser.siteBudget.getStatus/setPolicy` 通过可信 Host，写策略需 `expectedRev` 和用户明确批准。应用独立升级已支持额度/网站/时段数据，新的可信算法仍属于 Browser 版本升级。

管理员交付闭环：最新 main 定向执行 `node --test tests/environment/managed-site-budget-r14.test.mjs tests/environment/browser-managed-site-policy-r44.test.mjs tests/environment/extension-runtime-r14-lifecycle.test.mjs`；随后 `npm run check && npm run build && node scripts/verify-package.mjs dist/production`。必须从**真实构建产物**记录 `dist/production/sw.js` SHA-256、manifest/Browser 版本、源码 SHA 和 Chrome 实测 extension ID，四者一起冻结 B0；随后只更新独立应用包 1.0.0→1.0.1，原 Browser 构建指纹不得变化。没有真实浏览器证据不得写 `NODE_PASS/BUILD_PASS/CHROMIUM_NATIVE_PASS/MAC_NATIVE_PASS`。原有 Stay Focus/AdBlock 服务在公共应用原生验收以前不得卸载或抢占所有权。详情参见 `docs/architecture/browser-framework/sidebar-tool-host-decoupling.zh-CN.md`。

普通 Page 容量修改先核对 [Page 源码预算](../../../docs/api/page-userscript.zh-CN.md#普通-page-源码预算)及唯一 source-budgets 常量；编译、编辑器、准备与执行须一致，保留 UTF-8 临界与超限回归。
