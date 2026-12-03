# WF-20261203-R5 · Web Flow 双入口设计候选

按 UTF-8 全文取 SHA-256。适用于 OpenDesk Browser 持续开发阶段的「我的」和固定 Web Flow V2，修订 [R4 对应决策](../docs/product-contract.zh-CN.md#决策与取舍)。复用原 Authority、Controller、RunHost、Trigger Ledger 与 Durable Result。正式发布、旧回填复验、全矩阵和运行表现评分延期。独立设计分与实施凭证分开，四位各至少 95 且所有实施阻塞有同候选实证后才冻结。

## 用户操作

1. **「我的」拟稿。** 用户用 Chrome 原生入口开一个普通独立调试窗，在该窗非 ChatGPT 启动页打开「我的 → 已安装任务 → ChatGPT 新对话 → 参数与运行」。核对 0.2.3 及「将新建独立网页」，只运行一次 `send:false`。按原运行引用读回同一个 Run 和 Result，证明 B 草稿逐字一致、零发送，B 交还后仍可复查。
2. **Web Flow。** 用户在官网 A 提交一次明确获准的新需求，固定 Content 见证当前轮，只收同轮唯一完整 V2 围栏。Worker 复核来源、解析并唯一匹配，再持久化待审 Request。原侧栏「运行与授权 → 当前任务」显示「仅批准本次 B 执行 · A 不回填」。使用说明、空态及批准卡对齐这一入口。可复用的持续授权有独立的范围设置和操作。
3. **查回。** 「当前任务」在原 Request 持久化且当前来源可读时显示可直接复制的稳定「请求引用」，旁边可进入「查询原请求」。收据无需记录聊天内容。侧栏重开后在可信历史按该引用选中同源多条中的原项，再点「查看完整结果」。手动从「我的」原运行结果入口查原 Run。用原 deadlineAt 判定运行中，至原截止加 30 秒仍无证据就标未观测；有已派发未知效果时显示 UNKNOWN，只查原项。

实际输入见[双入口复跑手册](execution-chain-reproduction-20261203.zh-CN.md)。事件首轮用新 candidateId、`send:false` 和 `returnMode:none`。B 拟稿，A 除获准的起始提交外零程序写入和回传。官网 B 的 `send:true` 使用另一新候选并另获该次明确授权。夹具已证单次提交和完整回答。Developer 模拟复用可信解析和匹配，只出安全投影，零业务写入、Run、B 和发送。

## D-02 · 可信窗口及 B 绑定

| 入口 | 创建和归属 | 继续凭证与失败停止点 |
|---|---|---|
| M1「我的」 | 用户创建调试窗。原可信 Side Panel 在真实上下文调用 windows.getCurrent()，Worker 用真实 SIDE_PANEL document、当前注册及 Chrome 确认的普通窗口与选中起始页建可信绑定。原 Authority 依该绑定停放 B。 | 原创建意图、Chrome 创建回执与 B 首次顶层绑定均证明同一 windowId。A 留原窗，启动页不借用。窗、标签、文档不符或证据不明时停在创建前或已派发只读对账，零后续写入。B 交还后用户可手动选择。 |
| M3 Web Flow | Browser Worker 从原 Content sender 与 Chrome 当前顶层 A 导出窗口，并在同一 Request 持久绑定。仍由原 Offscreen 托管。Authority 在 A 窗建 owned 后台 B，默认 A 保持选中及原系统前台。 | 同 R/Host/slot/B 的实际原窗凭证。A 经证明已启动后关闭，仅在 B 原身份及权限仍有效时可继续。关窗导致 B 失联按原动作对账，零补建。 |

用原 owned 入口，强制放置身份从可信 Host/A 导出并随原 Run 与 creation journal 保存，网页参数、调用方自报 windowId、最近活动窗均不参与取值。保留既有 borrowed Current Page 的 active 谓词。新 owned 分支调用 `tabs.create({windowId, active:false})`，查 Chrome 回执、bootstrap 和 B 顶层文档的原 tab.windowId。占槽先于创建，原 B 首次绑定先于脚本命令。核对 windowId/tabId/frameId:0/documentId/targetSessionId/targetVersion/origin/browserSessionIncarnation；捕获 detach/replace/remove、关窗和导航。错窗、移窗或首写前身份不符即停。原 Run 管理中的 B 不移窗。Authority/Controller owner 持有目标合同，②连固定事件入口，①保有脚本，④取原生证据。现有 owned 只传 active:false，且现有 expectedWindowId 会要求该标签 active。[已有可核侧栏](../../../src/ui/current-page-target.js#L200) · [创建](../../../src/platform/host/controller-methods.js#L367) · [目标检查](../../../src/platform/target/index.js#L39)

## E01W/E03/E11 · ④ 的被动复跑

按同一观察约定做有界 E03 回环、无暂停回环拟稿、官网。E03 用专属原生测试 Profile 与原回环工具，记录网络策略及至少两个外部对照，证明非回环出站受阻。单次 response hold 最长 15 秒且早于原 deadline。原持槽且 B 在 A 窗时点一次「查看执行页面」，应只让同窗 B 变活动标签，OS 前台进程和窗口保持原值；退休后原入口不可用。E01W/E11 正常流程不使用 hold，E11 不手动切换或点「查看执行页面」。Ego 先执行 `ego-browser skill`，仅④操作共享 Ego；既有原生隔离专项保留其配置。以下是取证约定，合流的只读观察器与 AX 能力仍需④同原 owner 落地预检。

| 步骤 | 采集与判据 |
|---|---|
| 1. 确认候选与就绪 | 记录观察器源 SHA-256、候选文档 SHA-256、实际开发 revision/扩展 ID、Chrome/Ego 版本、Profile/TaskSpace 与安装六元组。可信 Chrome 侧先订阅 tabs.onCreated/onActivated/onUpdated/onAttached/onDetached/onReplaced/onRemoved、windows.onFocusChanged/onRemoved、webNavigation.onCommitted，基线采唯一 SIDE_PANEL context、A/启动页及各窗 selected tab。Mac 侧读 NSWorkspace.frontmostApplication，订阅应用激活与原浏览器 PID 的 AXFocusedWindowChanged。以同 PID 的 AX 窗口几何、候选窗口数量及 Chrome 窗口坐标唯一映射；有歧义停于预检。每流输出 ready、序号、单调时钟校准区间、断线标记。 |
| 2. 首次绑定 | 从原 Authority 只读投影取 creationId、原 slot、首次 target commit；Chrome onCreated 与原 bootstrap token、tabs.get 和 webNavigation.getAllFrames 证明原 tab/window/top document。若用原 harness 取 DOM，以 Chrome tab 与 CDP target 的真实一一对应关系核证，Chrome documentId 仍由 Chrome 原 API 提供。输出 authority-bound 与 native-top-document，关联同一 Run。 |
| 3. 首次写入 | 从现有受控 driver 与原命令边界观察同一个 B 的空 composer 读回、首个 Locator 写入派发与回执，记录原 operationId、目标代次、document、空值布尔量及 UTF-8 长度/摘要。原源序列证持槽绑定、空 composer 早于首写，读回证实际写入；两端完整事件流覆盖该区间。E11 原 A 选中且原 OS 窗口前台。CDP 的页面焦点只作辅助。无采集能力、错过首写、时间区间有空窗、活动窗映射不唯一或碰到身份变更则未观测或失败。 |
| 4. 结账 | 查同一原 Run、Result、释放和 B 交还；保存 A 与启动页前后、B/Run/写/Send/A 回传差量。去敏后停观测，按手册仅清理自有已交还资源。回环与官网证据分别存，官网复用已过无暂停回环预检的观察器哈希。 |

只读观察不暂停 Worker、不打开 DevTools 面板、不激活 B、不写页面。正文和凭证不进日志。现有 harness 可以复用，缺少同候选观察收据时保持开放。[已有回环入口](../../../artifacts/webflow-r11-dev-01a230a9/native-dev-paragraph.mjs) · [原生验证工具](../../../tests/framework/k5-controller-product-native.mjs) · [运行中激活](../../../src/native-agent/webflow-execution-view.js#L13)

## D-03/E15 · 一次审批、拒绝与撤权

从原可信 CurrentTask → controlBridge → Worker Gate 执行。复验真实审阅点击、原 R、原 A/候选、安装六元组及冻结 scope（协议、任务、入口 origin/URL、规范化 args、returnMode）。原 Gate 串行事务比较当前政策/撤权和原待审行，只在该 Request 写 `v2Authorization`、原 policy epoch、许可 ID、期限及 approved 状态。settings/enabled/grants/epoch 的原值、其持久化写计数均保持原样。一次许可不可借给第二请求；既有明确持续批准单独处理。`checkAuto` 中已有单次读取逻辑，可信写、下游校验及失效仍要验证。[现行持续写入](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L520) · [可信控制](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L761)

原持久许可成功读回后，负责撤权和定向发送的同一可信 Worker 在实际派发前同步复验原 document/许可/政策与安装 fence。失效信号同步拒绝旧 fence，最后检查与调用定向发送之间无业务 await。定向原 documentId 的 handoff 只能一次。A 的 background-ready 仍须该 document 和同一许可，再 arm/ensureRunner。只观察到许可写入或 handoff ACK 丢失时只读查原手势、许可、原交接和 arm。②与原授权/UI owner 实施，③核对状态，④取实载收据。

| 动作 | 真凭证及停点 |
|---|---|
| 一次批准 | 原 R 的许可 ID、期限、原 epoch、pin 和 scope；批准前零 Run/B/Send，后恰一 handoff，读原账本和重启后的 settings/grants/epoch 全值。相同 scope 的新候选在无适用持续授权时仍待审。 |
| 重复、错身份、显式拒绝 | 重复返回原安全终态或稳定重复原因，零新许可/交接/Run。错 request/pin/scope 拒绝且原行不变。显式拒绝持久绑定原 R，零许可/交接/Run/B/Send。 |
| 撤权、换代、到期、写入或读回未知 | 写前失败零许可；写后到实际 handoff 前失效零 handoff/Run/B。已跨派发边界读原账本和计数，拒绝下一受保护动作。重启不复活旧许可。 |

E13 的全局暂停用现有持续批准（匹配且已启用）基线。取消本次、精确撤权、换代、关闭双序与 ACK 丢失用隔离的一次许可，初始无适用持续 grant；另设旧持续批准对照。每例独立 R/Host，保存原设置、许可和动作差量。

## T3 · A 关闭与原 Authority 接纳

以 Browser Worker 观察到原 Chrome 关闭事件与原 Authority 接纳提交的顺序裁决。来源由原 Ledger/Chrome 提供，接入既有来源 fence 和 Authority 接纳事务：关闭事件在事务前同步使 guard 失效；在原 Run/slot/start journal 写事务活跃时直接尝试 abort，成功回滚三项；若事务已提交且不可撤销，读原 journal 确定 Authority 先接纳。事务结束回调排队时点、物理关闭但 Worker 未收到事件的时点，以及 controllerSubmitted 都不能代替提交结果。Worker 重建或回执不明时先查原记录。保留导航与显式撤权的独立否决语义。[原接纳写入](../../../src/platform/host/controller-methods.js#L1560) · [前置 Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L449)

| E13 顺序 | 继续或停止时的回执 |
|---|---|
| 关闭先被 Worker 看到 | 分别在事务前和事务已写待提交设屏障。记录原 R 的拒绝、事务回滚或权威零接纳、slot 无该 Run、Run/B/Worker/脚本命令/Send 零差量。证据中断标 UNKNOWN。 |
| Authority 先提交 | 原 Request/registration/host document/安装一致，同原 start journal、唯一 Run/resultId 和原 slot。只有 none 且 start ACK 及原 Worker 已启动均有证时继续原 B。接纳后、ACK 或 Worker 创建前关闭时，不启动 Worker；B 尚未派发则停止建 B，已经派发则只对账和退休原 B。覆盖已接纳未建 B、首次绑定后 ACK 丢失、已起 Worker 三种证据。 |

②与原 Authority owner 在真实 Broker 路由取两序原账本、Run、slot、B/create、Worker 和命令计数，③投影，④只读核对实际候选。

## S4/S6 · 原 start fence 与 Worker 退役

RunHost 仅在自己确实已发原 start、具 `reconcileAdmission` 且回复 UNKNOWN 时发原 fence 请求。真实 Broker 完成 Host 和原 R/pin/scope 认证与最终否决检查后，在将原 start 交给 Authority admission dispatcher 的原边界记录可信派发键。该键存在原 commandJournal，绑定 registrationId、host instance/document、浏览器 session、requestId 和规范化 start 摘要。它先于独立的实际接纳事务，后于仅 claim 或仅标 controllerSubmitted。收到 fence 时重新核对原派发键、原 Host 与原 R、无确定拒绝。Authority 在原 admission key 的原子事务返回已提交的原 Run 或证明 not-admitted 并封迟到接纳。换 Host、仅领取、最终拒绝、仅自报 UNKNOWN 均不能写 fence；无可信派发键保持只读。接纳但 start ACK 丢失时只对账/退休原项，零新 Worker 和补 start。E09 注入实际 Broker 的仅领取、复验拒绝、真实派发后未接纳、接纳后丢 ACK、换 Host、重复 fence；比较 journal/slot 和副作用计数。现有入口夹具在 start 之前也能通过核验，仍需收紧。[原 RunHost](../../../src/run-host.js#L84) · [原 Broker](../../../src/platform/host/broker.js#L237) · [现有夹具](../tests/chatgpt-background-ingress.test.mjs#L218)

| 退休观察 | 同一原 Run 的处理 |
|---|---|
| 退休 ACK / 正向未创建凭证 | 原 ACK 或原未创建证据绑定 runId/owner epoch。原 finish 持久化同一 Result，原 retire 验证同一 B、一次释放与交还。没有看到 Worker 事件不能断言从未创建。 |
| 退休 ACK 超时或未知 | iframe 清理不足以证明 Worker 已退休。原 finish 以 `workerRetired:false` 封命令并可存原 Result；原 slot fenced，`pending / releaseCount:0`。UI 分开显示执行/持久结果和待退役。零重发、零新 Run，未证前不交还。 |
| finish/retire ACK 丢失或后来出现权威退休凭证 | 先按原 snapshot/journal 查同一 Result、retirementId、slot 与已派发效果。若同原实例 ACK 或既有 Authority 合法退役证明充足，沿原同 Run 结算，释放至多一次。无证或失联保留 pending，UNKNOWN 效果只读，不重新派发。 |

原 RunHost/Sandbox/Authority owner 验正常 ACK、确认未创建、超时有/无后续证据。候选测试跨实际 RunHost/Broker/Authority；当前直连只证明原 Run 可以保有 Result 与 pending 槽及后来一次释放。[原清理](../../../src/scripting/sandbox/controller.js#L85) · [原门禁](../../../src/platform/host/controller-methods.js#L2134) · [现有直连测试](../../../tests/framework/k3-controller-authority.test.mjs#L1100)

## T5 · 历史 scope 与原 Run 对账

原可信 Host 在服务端基于真实当前来源和读权限得出查询 scope，先筛允许范围再读 Run。省略 source 不扩大到所有账本。网页同 URL 新 document 不获得旧原文档权限；可信历史仅在独立核实原来源或合法 close-only、原 Host、原安装、现站点权限及原审批后允许展开。关闭 A 的例外限原已启且独立结算 none。旧无 Host 行不得按时间或 Request ID 推断原 Run。

| 响应 | 服务端字段和 UI 行为 |
|---|---|
| 默认列表/诊断 | 可访问引用、时间、taskId/version、已核执行/持久/交付/释放、已证 Run/Result ID、安全原因码。来源仅受权别名。Content 只取原同文档同 R 的状态。 |
| 获准单项展开 | 可信 UI 按原引用选单行；服务端复验原范围、当前期限、原 Host 和安装，按原 Run/Result 定位 Durable Result，只构造受权结果及必要受权会话引用。候选/参数只在单独的原待审入口披露。 |
| 部分或整体失权 | 每行在批次最后复验，依据当前权限整行重构，至多保留仍可访问引用、受限态和通用原因；无来源权限整行去掉。不得保留 scope/candidate、正文、参数、原始错误、URL 查询、凭证或 B 草稿审阅材料。 |

UI 绑定 `{requestId, source/document, scopeRevision, policyRevision, expiresAt, readGeneration}`。失权通知、范围切换、安装变化、到期、读回核验失败或连接失去时，立即作废相应 generation 并收回正文、展开状态和缓存；到期按本地已知期限收回，不等轮询。恢复前台/连接时先收回，重验后可再展开，拦截旧代次迟到响应。焦点回原引用或历史标题。历史正文期限与一次启动许可分开，单次审批的正文展期至多到原 Request expiresAt；永久/持续权限沿原期限、epoch 与精确 scope。原 Result 保存沿 Authority，手动及旧数据沿其原合同。E12/E16 取多条同源、同 URL 新 doc、旧无 Host、到期/撤权/scope 变、批末失权与迟到响应的原 JSON 和 UI。②持有历史服务，③与原可信 UI owner 持有通知、投影和焦点，④取实载。[现有服务](../../../src/page-events/web-task-ingress.js#L502) · [现有 UI](../trusted/CurrentTask.tsx)

### 两条入口的凭证关联

保留 `requestId/runId/resultId`、原认证 Host 和安装 `{taskId,version,manifestHash,sourceHash,installationId,generation}`。源码哈希从已装 manifest/program 与 Authority saved revision/contentHash 交叉验证。按原 Run 的 pin/安装授权和原 Result 主键关联；禁止以 taskId/version、时间或 URL 代替。可见诊断遵守前述白名单，完整六元组从原可信安装与运行证据核对。

「我的」读可信运行点击分配的原 Request、精确安装、start 和 `snapshotControllerRun({runId})`，以 Run.resultId 与 Result.runId 连接。验 `draft-prepared/readbackConfirmed`、B 逐字、零 Send 和释放。Web Flow 按候选安全引用找原 Request，经其原 Offscreen Host、pin 和同一 Run 定位原 Durable Result，查 `completed / not-required / released`。12 月 1 日旧链 `9631f561-bb94-43a6-bdfe-b2e090fa61b4 → 8a1ed67c-7d35-4fe6-9be6-e86e944a056e → 1d84c472-44f4-4530-b199-a5b9e414e6ac` 只证明一次 B、一次 fill 派发 `No tab with id`、零 Send 和原槽释放。原 fill 实效及 B 失联原因未知。禁止重放。

## 独立评审

回报全文 SHA-256、逐维度分数、逐项扣分及严重度、复核路径和仍开放的实施阻塞。设计分评估合同是否具体、可实现、可判定；实施证据单列。同一轮不读取其他评审分数。

| 角色 | 固定维度 |
|---|---|
| 产品 | 操作与用户意图 30；范围、优先级和决策 25；异常与恢复 20；可验收性与证据 25 |
| Browser/Controller 架构 | 真实链与 owner 30；身份及安装绑定 25；执行/回执/失败生命周期 30；复用与证据边界 15 |
| 信任与授权 | 来源/身份 25；审批、撤权与冻结范围 30；未知、重放、结果权限 30；诊断与夹具隔离 15 |
| Ego UI 验收 | 前置/操作/可见与证据 30；身份及成功/失败覆盖 30；环境区分与可复现 25；停损及并行保护 15 |
