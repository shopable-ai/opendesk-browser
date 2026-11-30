# GrayDove / Web Flow 核心运行体系 R1 · 源码审计
任务：OD-WEBFLOW-CORE-RUNTIME-R1。日期：2026-11-30。状态：设计候选，NOT_ACCEPTED。
审计源基线：[6852cc5cc123ff400bf07d5674c193f225ded19f](https://github.com/shopable-ai/opendesk-browser/commit/6852cc5cc123ff400bf07d5674c193f225ded19f)。文档写入前 main 为 f42aa4516ea95dcb27dc6979785651679982948e，比较结果显示其后的变更在 web-markdown-clipper，不覆盖其成果。以下是该基线的源码阅读，不是重新构建、Node 或真实 Chrome 验收。
原始目标：GrayDove 安装后 Web Flow 默认随包提供、默认启用、无需额外安装应用；核心监听、接入和调度尽早就绪、可观测、可恢复、可独立验收；真实性能前后对比，证据支持综合评分≥95。用户本轮称 GreyDove/Workflow，实际 Manifest 名为 GrayDove；本专题指 projects/webflow 的网页响应触发业务，不等于宿主 Workflows Tab，不改品牌，不新建产品。遵循原 [产品合同](../product-contract.zh-CN.md)、[执行计划](../execution-plan.zh-CN.md)、项目 AGENTS、根 AGENTS；R12.1 业务契约及并行验收保持不变。
## 一、逐层事实
| 层 | 真实位置（行号基于审计提交） | 已证实 / 未证实 |
|---|---|---|
| 宿主 | manifest.json:1-41,108-176; package.json; wxt.config.mjs:33-48,61-101 | MV3、Chrome≥138、WXT 0.21.4、sidepanel.html、sw.js、现有广泛站点权限、nativeMessaging 为 optional；实际安装与当前权限未测 |
| 交付 | official-tools/catalog.json:88-93; scripts/build.mjs; scripts/prepare-public.mjs:115-116; scripts/build-official-tools.mjs; scripts/verify-package.mjs:735-744 | webflow 声明 preinstalled，使用正式 webflow.opendesk-tool.json；构建生成资源且校验与可信源一致；本轮无当前产物字节及 Chrome 安装证据 |
| 注册 | src/sidebar-tools/preinstall-intent.js:20-48; src/entrypoints/preinstall-intent.js:1-24; src/sidebar-tools/default-preinstall.js:38-137; src/ui/sidebar-tools/installation.js:84-181 | 首次安装意图、锁、读回、恢复；worker 同样尝试 resume；现有注册表、撤权 epoch、cleanup、journal 保留。旧 profile skipped-existing、非 install 不创建意图、版本变化返回 version-changed；不保证核心升级恢复 |
| 依赖 | src/sidebar-tools/official-catalog.js:108-145,213-269 | 本地 chrome-extension URL 读取；通用 loadOfficialCatalog 还请求 Stay Focus 远程描述，部分错误回退本地、其他错误抛出。其等待和串行预装可能影响 Web Flow，未测时长 |
| 任务 | src/platform/tasks/builtin-releases.js:1-76; src/platform/tasks/service.js:180-240,315-337,483-489 | 默认搜索任务百度1.1.6、Google1.0.7；ChatGPT create 0.2.2 为 packaged catalog-only、显式安装；既有任务版本、用户停用与 tombstone 受保护；Task namespace 初始化不等于应用预装 |
| 版本 | projects/webflow/tool.config.json; projects/webflow/webflow.opendesk-tool.json | 1.0.1 包/配置绑定 Baidu1.1.5 / Google1.0.7；README 与原执行卡的旧1.0.0说明不是当前安装证据。默认百度1.1.6 vs 委托1.1.5 是需验证的真实兼容差异，不等于已证实缺陷；历史版本仍保留。不能强制已合法审阅的旧/本地包匹配当前发行目录 |
| SW | src/entrypoints/background.js; src/sw.js:34-100,185-240,285-356 | initServiceWorker；唯一 Foundation、trigger gate、webTaskIngress、恢复与权限事件；importScripts 失败部分仅 console.warn。核心 listener/host 就绪须独立验证 |
| 页面 | manifest.json:114-176; src/entrypoints/chatgpt-fixed-bridge.js; src/page-events/chatgpt-runtime.js; src/page-events/content-runtime.js; src/page-events/content-script-registration.js:31-64 | 静态 ChatGPT top-frame ISOLATED document_idle；通用其他站点动态注册持久化、权限核对；ChatGPT profile 中列 V1 协议而桥接已有 V2 parser，需确认 profile 语义是否仅路由元数据，不能直接判 V2 不支持 |
| 监听 | projects/webflow/trusted/chatgpt-bridge-page.js:206-247,820-865,955,1285-1335; src/native-agent/chatgpt-task-discovery.js:1-150 | MutationObserver、轮询、native submit witness、route、BFCache dispose/rebind；有限 deny-only DOM diagnostic；无完整持久诊断证据。固定入口先 initFixedSendQueue，再启动 Web Flow；旧面板构建及依赖异常隔离须实测 |
| 格式 | projects/webflow/src/task-intent-contract.js; src/native-agent/chatgpt-task-request.js; src/native-agent/webflow-v2-entry.js | 严格 V1/V2、重复字段防护、returnMode 显式兼容与固定任务范围；解析不授权 |
| 准入 | src/page-events/web-task-ingress.js:35-160; src/native-agent/chatgpt-bridge-trigger-gate.js:77-80,149-193; src/native-agent/chatgpt-background-adapter.js:32-148; projects/webflow/src/auto-grants.js:48 | 持久 ledger before ACK，原候选、来源及授权核对，自动授权开关默认 false；不把运行默认启用等同自动执行 |
| 权威 | src/platform/host/authority.js:269,298-302; projects/webflow/trusted/task-run-recovery.js | 原 Authority/Controller/RunHost/持久结果及 UNKNOWN 恢复；不建第二执行器 |
| UI | projects/webflow/src/ui/main.js:761-790,1060-1110; projects/webflow/trusted/RuntimePanel.tsx; AutoSettings.tsx; src/ui/react/app-shell.tsx; src/ui/react/tabs/navigation.tsx | Web Flow 三页概览/脚本/记录；可信运行与授权面板；宿主另有 Workflows Tab。现概览主要脚本/历史，不等于实时运行健康。320/380 目标未重新验收 |
| 健康 | src/agents/health.js; src/entrypoints/health-host.js | 既有基础环境探测；非完整 Web Flow 就绪证明 |
| Editions | scripts/browser-editions-r245.mjs; scripts/verify-package.mjs | Standard/Developer 构建有编译资源差异；核心诊断差异尚为设计 |
## 二、P0/P1 根因假设与证据要求
P0-1：核心应用预装≠核心任务安装；0.2.2 optional 为代码证实。要使首次业务无需另找任务，应审阅默认供应策略；无权批准的情况下仅展示待安装/授权，不能扩权。
P0-2：通用目录远程依赖与非核心预装可阻塞核心就绪（存在调用路径，实际故障和耗时待测）。先隔离本地路径，复用原注册事务。
P0-3：安装意图只在新装创建、版本变化/旧用户路径不能证明核心迁移。需对 never-provisioned、异常缺失、用户卸载/停用、历史 identity 分开对待。
P1-1：document_idle 可能错过早期 witness；先复现/测量，不能靠回扫旧消息推定用户发送；不直接把重桥移到 document_start。
P1-2：局部日志无法证明后台接收、持久 ACK、调度、真实结果完整关联。需要在原权威记录，不另建业务账本。
P1-3：任务 pin 差异及多个版本并存；验证原固定依赖及用户合法旧版本，不能修改历史摘要或强制对齐市场发行。
## 三、可复用测试与证据边界
已核实测试定义：tests/environment/sidebar-default-preinstall-r48.test.mjs（首次安装、并发、旧状态、撤权、UNKNOWN）；task-builtin-initialization.test.mjs（原 Task 事务、无 UI direct resolve、保留旧安装）；projects/webflow/tests/task-intent-v2.test.mjs、r12-explicit-return-policy.test.mjs（V1/V2、明确 none/draft/send，非法组合拒绝）。
已确认存在但需按当前目标读断言：tests/environment/{chatgpt-task-discovery-p0,chatgpt-background-ledger,chatgpt-site-runtime,site-content-registration}.test.mjs；projects/webflow/tests/{listener-events,queue-recovery,task-v2-live-ledger}.test.mjs、webflow-compact-browser.mjs；scripts/evaluate-page-startup.mjs、scripts/audit-fixed-entries.mjs。
原执行计划记载 R12.1 历史 CI、Node、源码 Chromium 证据；不复制为本轮 PASS，也不重跑无关旧业务。当前源码审计完成主要链；实际构建、Chrome、性能均 NOT_TESTED；未召集独立专家。下一阶段对受影响公共边界和版本做差量审计。


## 四、R1.1 差量复核：真实触发链与可观测性缺口（2026-11-30）

### 4.1 审计基线续核

- 本次最新核对 HEAD：4d4e3eba57bbde5cb3e1715980b14779ff18fb5a。
- 对比源码审计基线 6852cc5cc123ff400bf07d5674c193f225ded19f，main 前进 7 个提交；差异涉及本专题文档及其他项目，没有修改本审计所列 Web Flow 生产源码。因此原源码路径审计仍可作为当前代码基线，但下一轮实施前仍须重新读取最新 main。
- 本节是代码路径核对，不是浏览器运行证据。事件链上的“代码调用存在”不能写成“真实 Chrome 已触发”。

### 4.2 ChatGPT → Web Flow → 原执行权威的真实链路

| 顺序 | 当前源码位置 / 入口 | 已确认的职责 | 可观测性缺口 |
|---|---|---|---|
| 1. 扩展与页面入口 | manifest.json；src/entrypoints/chatgpt-fixed-bridge.js | 固定 ChatGPT Content Script 入口；当前配置为目标站点顶层页面 | 没有统一的包身份、注入结果与目标 document 健康投影 |
| 2. Bridge 初始化 | projects/webflow/trusted/chatgpt-bridge-page.js：initChatGPTFixedBridgePage | 限定顶层窗口和 chatgpt.com；同 document 去重；组合页面适配器 | 初始化成功主要是局部代码状态，未进入可查询的持久诊断时间线 |
| 3. DOM 观察 | 同文件：discoveryObserver、scheduleCheck、checkPage、dispose | MutationObserver 观察目标 DOM 变化；微任务合并检查；路由变化、pagehide、BFCache 恢复时释放/重建 | 未提供可跨 Worker/侧栏恢复的 Observer 生命周期事件；不能仅凭 MutationObserver 已创建推断观察目标正确 |
| 4. 原生提交见证 | 同文件：onComposerSubmission；src/native-agent/chatgpt-task-discovery.js：witnessSubmission | 只有可信用户点击/Enter 等原生提交见证才开始本轮发现；Stop 可撤销见证 | 当前诊断仅局部呈现，缺少与后台 request 的稳定关联 |
| 5. 回复发现 | src/native-agent/chatgpt-task-discovery.js：observe、report、status | 绑定原用户消息、路由和唯一新助手回复；等待回复完整；历史消息、普通 DOM 变化不能单独授权 | report 的历史最多保留 8 条内存状态；不是完整事件账本 |
| 6. 协议解析与候选形成 | projects/webflow/trusted/chatgpt-bridge-page.js；src/native-agent/chatgpt-task-request.js；projects/webflow/src/task-intent-contract.js | 完整候选进入严格 V1/V2 协议校验；解析与授权分离 | 尚无统一记录区分“发现回复、格式不匹配、格式匹配、候选拒绝” |
| 7. 页面到扩展消息 | projects/webflow/trusted/chatgpt-bridge-page.js：send / onMessage | 页面适配器经 Extension Runtime Messaging 与可信后台通信 | 发送、接收、超时、回执缺失没有统一关联时间线 |
| 8. Service Worker 接收 | src/sw.js：initServiceWorker、chrome.runtime.onMessage | 固定 ChatGPT Bridge 协议被识别后转入 webTaskIngress.handleChatGPT；Foundation 是唯一原执行权威 | 当前入口缺少 Web Flow 全链事件收集器；Worker 唤醒与业务消息接收没有统一诊断关联 |
| 9. 来源与目标核验 | src/page-events/web-task-ingress.js：captureSource、assertSource；src/native-agent/chatgpt-background-adapter.js：sourceFor、verify | 校验扩展 sender、顶层 frame、documentId、活动 document、URL、权限、原用户消息及任务安装身份 | 错误码存在但未统一映射到可读的阶段、原因和下一步 |
| 10. 持久准入 | src/native-agent/chatgpt-background-adapter.js：handle；src/native-agent/chatgpt-bridge-trigger-gate.js：createChatGPTBridgeTriggerLedger | 原 Ledger 串行处理；先持久化原请求与防重状态，再确认 ACK；同身份重试不应形成第二次准入 | 需要同时看到“收到、核验、持久化、ACK”四个不同事实，不能把 sendMessage 成功当作持久 ACK |
| 11. 原 Runner / Authority | src/page-events/web-task-ingress.js：claim、observation、settle；src/sw.js 的 Foundation / CloudRunner 组合 | 复用原 Foundation、Controller、RunHost、持久 Run/Result；不应创建第二 Runner 或第二 Authority | 需要将原 runId、resultId 作为权威身份绑定到 trace，不能由诊断层自行生成 |
| 12. 结果与交付 | src/page-events/web-task-ingress.js：settle、recoverDelivery；原 ChatGPT 交付适配器 | 读取原 Durable Result，校验原文档及授权，再按原合同处理 none/draft/send；未知结果保持 UNKNOWN | 缺少结果持久化、独立读回、回填/发送确认的分层事件与统一诊断展示 |

### 4.3 现有局部诊断与正式诊断之间的差距

1. chatgpt-bridge-page.js 将 discovery 状态写入注入根节点的 data-webflow-discovery 属性；这是页面内局部状态，不是后台可查询的持久事件。
2. chatgpt-task-discovery.js 的 report/history 是有界内存状态，主要说明发现器当前阶段；不能证明 Service Worker 收到消息、Ledger 持久化、任务获批、Run 启动或 Result 已保存。
3. src/sw.js 存在“telemetry sidecar”注释，但注释本身不是已安装的事件采集器。当前入口中的 installAnalyticsHost / readAnalyticsAuthorityProjection 是既有业务分析与 Authority 投影，不应误认为 Web Flow 运行诊断。
4. projects/webflow/src/ui/main.js 的主导航实际为概览、脚本、记录三页；帮助和设置是辅助路由。帮助文案提及“查看诊断”不代表已存在完整诊断页。
5. projects/webflow/tool.config.json 当前没有诊断读取 capability 或公开 SDK 入口。沙箱 UI 不能直接访问 chrome.runtime、Service Worker、Foundation 私有对象或内部数据库。
6. src/ui/react/tabs/navigation.tsx 的 debug / app-debug 属于 Browser 宿主级导航，与 Web Flow 工具内部诊断页不是同一个入口。
7. scripts/browser-editions-r245.mjs 当前 Developer 与 Standard 的可见差异主要是 PAGE_BROWSER_PRIVATE_FILES 编译资源；尚未证明存在 Web Flow 诊断页面的受信 edition gate。

### 4.4 需要在下一轮关闭的架构缺口

| ID | 优先级 | 缺口 | 关闭条件 |
|---|---|---|---|
| OBS-G01 | P0 | Content/Observer 到后台没有统一 trace 关联 | 原生提交见证开始一个 trace；后台核验来源后绑定原 requestId |
| OBS-G02 | P0 | 页面事件、后台事件、原 Ledger/Run/Result 缺少统一因果时间线 | 事件能按 traceId 展开，并引用原权威 requestId/runId/resultId |
| OBS-G03 | P0 | 没有证据区分消息已发送、后台已收到、Ledger 已持久化、ACK 已返回 | 每个边界分别记录并可测试丢 ACK、Worker 重启 |
| OBS-G04 | P0 | 沙箱 UI 没有可信只读诊断数据接口 | 证明公开 SDK 缺口后，提供受信、只读、Web Flow 限域投影 |
| OBS-G05 | P0 | 诊断 UI 与标准版/开发版能力边界未落实 | Developer 第四页、Standard 简化健康状态，且由宿主可信 edition 信息控制 |
| OBS-G06 | P1 | 当前页、document、route、Observer 实例状态无法持久追踪 | 多 Tab、刷新、SPA、BFCache 和权限变化可定位 |
| OBS-G07 | P1 | 诊断存储容量、丢失、隐私与业务账本隔离未实现 | 有界保留、丢弃计数、脱敏、诊断故障不阻断业务 |
| OBS-G08 | P1 | UI 事件时间线与关键 UI 测试不足 | 空态、异常态、筛选、导出、清理、窄宽度、键盘均有证据 |

当前没有生产代码改动；以上缺口是设计与代码审计结果，不代表已经实施或通过测试。
