# WF-20261203-R7 · Web Flow 双入口设计候选

按 UTF-8 全文取 SHA-256。适用于 OpenDesk Browser 持续开发阶段的「我的」和固定 Web Flow V2，修订 [R4 对应决策](../docs/product-contract.zh-CN.md#决策与取舍)。复用原 Authority、Controller、RunHost、Trigger Ledger 与 Durable Result。正式发布、旧回填复验、全矩阵和运行表现评分延期。独立设计分与实施凭证分开，四位各至少 95 且所有实施阻塞有同候选实证后才冻结。

## 用户操作

1. **「我的」拟稿。** 用户用 Chrome 原生入口开一个普通独立调试窗，在该窗非 ChatGPT 启动页打开「我的 → 已安装任务 → ChatGPT 新对话 → 参数与运行」。核对 0.2.3 及「将新建独立网页」，只运行一次 `send:false`。按原运行引用读回同一个 Run 和 Result，证明 B 草稿逐字一致、零发送，B 交还后仍可复查。
2. **Web Flow。** 用户在官网 A 提交一次明确获准的新需求，固定 Content 见证当前轮，只收同轮唯一完整 V2 围栏。Worker 复核来源、解析并唯一匹配，再持久化待审 Request。原侧栏「运行与授权 → 当前任务」显示本次拟稿审阅及同卡的发送、回填和期限。使用说明、空态及批准卡对齐这一入口。可复用的持续授权有独立的范围设置和操作。
3. **查回。** 「当前任务」在原 Request 持久化且当前来源可读时显示可直接复制的稳定「请求引用」，旁边可进入「查询原请求」。收据无需记录聊天内容。侧栏重开后在可信历史按该引用选中同源多条中的原项，再点「查看完整结果」。手动从「我的」原运行结果入口查原 Run。用原 deadlineAt 判定运行中，至原截止加 30 秒仍无证据就标未观测；有已派发未知效果时显示 UNKNOWN，只查原项。

首轮审批卡显示「仅本次拟稿」「B 只拟稿，不发送」「A 不回填」及可读正文截止，旁边有「拒绝本次」。回执保留原引用：「已拒绝 · 未运行」「批准已失效 · 未派发」须有原账本确证，提供查看原因；重复显示「本次已处理」，指回原项；已有派发但效果未知显示「动作可能已经发生 · 查原请求」，只留查询或原停止。截止加 30 秒后「查询原请求」按原证据显示「截止后未取得回执」及最后已证阶段，或「已派发，结果未知」及已证的动作类型，均只读。

Web Flow「当前任务」收到原 `completed + draft-prepared/readbackConfirmed + not-required + released` 时，显示「B 草稿已准备 · 未发送 · A 未回填」，保留「查询原请求」。若同一 Result 已持久化但 Worker 退役未证，则显示「结果已保存 · 等待退役确认」，只在同一 Result 已证拟稿时加「B 草稿已准备 · 未发送」；交还与槽释放保持待确认。若已证明 handoff 发出且 Authority 账本证明未接纳（例如许可在交接后撤回），显示「已通知原页面 · 未启动运行」，附受限原因与原引用，归类为确定未运行。每条验收将实际点击（拒绝、重复、一次批准及失效）、当前任务的可见回执、相同请求引用、原账本与增量（许可、交接、Run）放进同一张收据。待审停止与 UNKNOWN 不合并。

「我的」原结果显示「草稿已准备」和「查看本次草稿」。只在原 Run 已交还且 Chrome 复核 retainedTarget 的原 window/tab/document 时启用。该可信动作仅选择原普通标签，变窗、导航或关闭显示「原草稿标签不可验证」，继续显示原结果。E01 对照同窗多个标签，点击只选原 B，零新标签及 Run。

接纳尚未观测时，先用原批准记录的 approvalExpiresAt 加 30 秒作为仅有许可／交接的观察上限；若原持久 dispatcher 凭证已有精确原 start.deadlineAt，改用该截止加 30 秒，有 Run 后以其原 deadlineAt 为准。上限只结束观察，状态为「截止后未取得准入回执」，有未知派发时另标未知；迟到的原 Run 可被同引用只读查出，不能自动新开。手动起始读回使用同次原开始记录的 deadlineAt，丢 ACK 同理。

实际输入见[双入口复跑手册](execution-chain-reproduction-20261203.zh-CN.md)。事件首轮用新 candidateId、`send:false` 和 `returnMode:none`。B 拟稿，A 除获准的起始提交外零程序写入和回传。官网 B 的 `send:true` 使用另一新候选并另获该次明确授权。夹具已证单次提交和完整回答。Developer 模拟复用可信解析和匹配，只出安全投影，零业务写入、Run、B 和发送。

## D-02 · 可信窗口及 B 绑定

| 入口 | 创建和归属 | 继续凭证与失败停止点 |
|---|---|---|
| M1「我的」 | 用户创建调试窗。原可信 Side Panel 在真实上下文调用 windows.getCurrent()，Worker 用真实 SIDE_PANEL document、当前注册及 Chrome 确认的普通窗口与选中起始页建可信绑定。原 Authority 依该绑定停放 B。 | 原创建意图、Chrome 创建回执与 B 首次顶层绑定均证明同一 windowId。A 留原窗，启动页不借用。窗、标签、文档不符或证据不明时停在创建前或已派发只读对账，零后续写入。B 交还后用户可手动选择。 |
| M3 Web Flow | Browser Worker 从原 Content sender 与 Chrome 当前顶层 A 导出窗口，并在同一 Request 持久绑定。仍由原 Offscreen 托管。Authority 在 A 窗建 owned 后台 B，默认 A 保持选中及原系统前台。 | 同 R/Host/slot/B 的实际原窗凭证。A 经证明已启动后关闭，仅在 B 原身份及权限仍有效时可继续。关窗导致 B 失联按原动作对账，零补建。 |

用原 owned 入口，强制放置身份从可信 Host/A 导出并随原 Run 与 creation journal 保存，网页参数、调用方自报 windowId、最近活动窗均不参与取值。保留既有 borrowed Current Page 的 active 谓词。新 owned 分支调用 `tabs.create({windowId, active:false})`，查 Chrome 回执、bootstrap 和 B 顶层文档的原 tab.windowId。占槽先于创建，原 B 首次绑定先于脚本命令。核对 windowId/tabId/frameId:0/documentId/targetSessionId/targetVersion/origin/browserSessionIncarnation；捕获 detach/replace/remove、关窗和导航。错窗、移窗或首写前身份不符即停。原 Run 管理中的 B 不移窗。Authority/Controller owner 持有目标合同，②连固定事件入口，①保有脚本，④取原生证据。现有 owned 只传 active:false，且现有 expectedWindowId 会要求该标签 active。[已有可核侧栏](../../../src/ui/current-page-target.js#L200) · [创建](../../../src/platform/host/controller-methods.js#L367) · [目标检查](../../../src/platform/target/index.js#L39)

Worker 按原 port 的 documentId/URL 求唯一 SIDE_PANEL，核对当前注册、hostInstance 及浏览器 session。原 context.windowId、固定侧栏 windows.getCurrent()、该窗选中启动页/tab/top document 一致才建可信绑定。Chrome 全局面板和 windowId=-1 需通过已有面板上下文能力预检，无法确认原面板文档与窗口唯一对应时停于预检。原生开调试窗之前订阅 windows.onCreated，关联其原回执与原绑定。另做两扇普通窗的焦点切换对照，从原可信窗口作出的点击后焦点切换不应改变 B 的放置，另一面板文档却不得提交原绑定。M1 正常主验收要求真实点击至首写期间启动页保持选中，OS 前台仍为调试窗。焦点变化对照仅验窗口绑定，不计入主验收。[已有侧栏原生窗校验](../../../src/marketplace/intent.js#L268)

查本次草稿时，可信面板用原 Authority 已释放且交还的原 retainedTarget 取目标，从打开验证到 Chrome tabs.update({active:true}) 订阅原 tab 移窗、导航、关闭信号。末次原生验证后，在实际激活调用前同步核对失效代次；此刻已知变更零激活。调用已跨 Chrome 且读回未知时只查原标签，禁止改目标或重复发出。E01 在最终验证后分别注入移窗、导航、关闭，检查原可信回执和零错误激活。

预检窗口归属不唯一时，「我的」原参数区显示「无法确认当前侧栏所属窗口」，禁用运行。用户关闭该侧栏，在自己新建的普通调试窗的非 ChatGPT 启动页从 Chrome 原入口重新打开侧栏，再点现有的「重新检查」。刷新只重查绑定；失败继续禁用且零 B/Run/写入。用两窗和全局面板报告 -1 的样本验证。

owned B 的独立原窗谓词用在每次有副作用的命令的实际 native 派发、导航换代和交还；借用 Current Page 继续用 active 校验。attach/detach/replace/remove 同步改变 placement epoch，移出再移回同样失效。导航仍按原受控顶层文档交接，但须保持原窗口和 placement epoch。失配零下一副作用、不执行错误交还，身份不明走原保留/隔离。验绑定后首次写入前移窗、拟稿后 Send 前移窗、移出又移回、导航换代及交还前移窗。已派发仅凭原效果对账。

**移窗的裁决边界。** 浏览器没有把 tab.windowId 与 Locator 写入合成原子操作。最后一次真实 tab/document/placement 读回通过，在原 Chrome/native API 调用的同步交接前最后校验本 Worker 同一 placement epoch；已收到 detach/attach/replace 的同步失效则在日记记 not-dispatched，零 API 调用。实际调用后才观测到移窗，或调用前后无法确定顺序，按原 operationId、Chrome 回执和效果查证，不能把动作标零；必要时保留 effect_unknown。已知移出又移回也拒绝下一条命令。隔离复查最后读回之前、读回后到 API 调用之前、实际调用后收到事件三个时点，同时查 Fill/Send 计数及原 B。

## E01W/E03/E11 · ④ 的被动复跑

按同一观察约定做有界 E03 回环、无暂停回环拟稿、官网。E03 用专属原生测试 Profile 与原回环工具，记录网络策略及至少两个外部对照，证明非回环出站受阻。单次 response hold 最长 15 秒且早于原 deadline。原持槽且 B 在 A 窗时点一次「查看执行页面」，应只让同窗 B 变活动标签，OS 前台进程和窗口保持原值；退休后原入口不可用。E01W/E11 正常流程不使用 hold，E11 不手动切换或点「查看执行页面」。Ego 先执行 `ego-browser skill`，仅④操作共享 Ego；既有原生隔离专项保留其配置。以下是取证约定，合流的只读观察器与 AX 能力仍需④同原 owner 落地预检。

| 步骤 | 采集与判据 |
|---|---|
| 1. 确认候选与就绪 | 记录观察器源 SHA-256、候选文档 SHA-256、实际开发 revision/扩展 ID、Chrome/Ego 版本、Profile/TaskSpace 与安装六元组。开窗前可信 Chrome 侧先订阅 windows.onCreated、tabs.onCreated/onActivated/onUpdated/onAttached/onDetached/onReplaced/onRemoved、windows.onFocusChanged/onRemoved、webNavigation.onCommitted，基线采唯一 SIDE_PANEL context、A/启动页及各窗 selected tab。Mac 侧读 NSWorkspace.frontmostApplication，订阅应用激活与原浏览器 PID 的 AXFocusedWindowChanged。以同 PID 的 AX 窗口几何、候选窗口数量及 Chrome 窗口坐标唯一映射；有歧义停于预检。每流输出 ready、序号、单调时钟校准区间、断线标记。 |
| 2. 首次绑定 | 从原 Authority 只读投影取 creationId、原 slot、首次 target commit；Chrome onCreated 与原 bootstrap token、tabs.get 和 webNavigation.getAllFrames 证明原 tab/window/top document。E03 隔离回环若复用旧 harness 只复用其只读目标映射和账本查询，禁启旧 headless/暂停配置。Chrome documentId 由 Chrome 原 API 提供。输出 authority-bound 与 native-top-document，关联同一 Run。 |
| 3. 首次写入 | 从现有受控 driver 与原命令边界观察同一个 B 的空 composer 读回、首个 Locator 写入派发与回执，记录原 operationId、目标代次、document、空值及期望向量逐字相等布尔量。原源序列证持槽绑定、空 composer 早于首写，读回证实际写入；两端完整事件流覆盖该区间。E11 原 A 选中且原 OS 窗口前台。CDP 的页面焦点只作辅助。无采集能力、错过首写、时间区间有空窗、活动窗映射不唯一或碰到身份变更则未观测或失败。 |
| 4. 结账 | 查同一原 Run、Result、释放和 B 交还；保存 A 与启动页前后、B/Run/写/Send/A 回传差量。去敏后停观测，按手册仅清理自有已交还资源。回环与官网证据分别存，官网复用已过无暂停回环预检的观察器哈希。 |

只读观察不暂停 Worker、不打开 DevTools 面板、不激活 B、不写页面。正文和凭证不进日志。现有 harness 可以复用，缺少同候选观察收据时保持开放。[已有回环入口](../../../artifacts/webflow-r11-dev-01a230a9/native-dev-paragraph.mjs) · [原生验证工具](../../../tests/framework/k5-controller-product-native.mjs) · [运行中激活](../../../src/native-agent/webflow-execution-view.js#L13)

**原生回环启动约定。** ④ 仅为既有 Side Panel/AX 原生专项复用历史脚本的 CFT 固定版本、受审快照加载及临时独享 user-data-dir，以本机有窗进程启动，保留其 PID/Profile/扩展 ID/构建哈希；移除旧 headless 参数，将 CDP 自动附着设为 waitForDebuggerOnStart:false（官网不用 CDP）。用已审核的隔离网络入口把该 Profile 的浏览器出站限制为回环，保留策略关联的 PID/Profile、实际 Chromium net-log 或受控代理的拒绝计数。可使用本轮专有的回环拒绝代理配合浏览器禁用非代理 UDP/QUIC，并用原环境出站防护验证全非回环；仅有 resolver 规则或只有 HTTP 代理不足以宣称全网络隔离。回环服务端正常、授权的外部测试域名、非本地直接地址各一次，逐项核对在该 PID/策略下：回环成功、其他两项目的拒绝。实际能力不成立则止于原生预检。手动及官网主路径继续用④持有的现有浏览器和连续开发环境。[旧专项启动配置，仅作来源](../../../artifacts/webflow-r11-dev-01a230a9/native-dev-paragraph.mjs#L244)

**观察器允许的动作。** ④ 在专用任务窗口固定实际 revision、浏览器 PID、侧栏、回环 Profile 或官网 TaskSpace。Chrome 侧只开可信事件和只读 get/getContexts/getAllFrames、原 Authority 投影，绑定后只看 A/启动页及原 B，不启用通用 CDP Runtime.evaluate、Debugger 或跨目标 DOM 读取。AX 只读本浏览器 PID 焦点窗及其通知，无输入或切换。回环对照记录生效网络规则、同 Profile 回环成功、外部 DNS 域名及外部直接地址均在连接阶段拒绝；外部对照不发业务内容。以同观察器哈希过范围拒绝、无暂停回环与官网预检。

**取证的精确顺序。** 先做一次预检可控焦点切换，确认 Chrome active/window 和 AX 两流能捕获预期转移并回到基线。开窗前两个观察源均 ready 并订阅 windows.onCreated。原 Task 的最后一次写前 editor.inputValue 预期为空，记录它的原 operationId。紧接着把该原 operationId、首个 fill 操作 ID、后续 inputValue 的原 ID 加入同一 B 目标代次和首写关联键。记录三个由 driver 发出的边界：空值的已读回、实际 native fill 派发、同 B 写后读回。权威源用单调序号证三者顺序，写后读回跟首写 ID 关联；不靠最终草稿猜时点。跨流用往返同步产生的时间区间：仅当两区间严格分离才称某事件先于另一事件；焦点/激活变动的区间碰到原点击至首写观测窗的任一边界，或事件序列/心跳有缺口，一律未观测。只有从点击前到写后完整覆盖、两头快照一致且无可能落入边界的活动/焦点变动，才可断言 E01W 的启动页或 E11 的 A 保持前台。报告不记录正文或凭据。[Task 真实前后读回](../../../task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js#L21)

**观察窗与结账。** M1 起于固定可信侧栏在「运行任务」同步手势中记录的原 manual requestId；面板在该手势内分配原 ID 后带入原 RunHost，不额外分配第二请求。E11 起于固定侧栏「仅本次拟稿」的可信同步手势，日志关联原 R 和当前审阅 revision；A 的起始提交另有候选引用，不用作 E11 的该区间起点。原侧栏观测器以单调钟记录两类点击收据并与 Chrome/AX 时钟校准，缺原点击收据即未观测。窗口止于同 B 写后原 inputValue 读回，再取两端最终快照与流结束水位。每个事件源须证其队列已被消费到写后采样水位并覆盖完整区间；普通连接在线、静默或接收端连续序号不足以证明完整。隔离预检在区间内执行切走再切回，至少一端延迟交付越过写后，以可信源事件时间将转移纳入窗口。无法证源时间或排空有界时，最迟原截止加 30 秒归未观测，不能从首尾一致宣称连续前台。

首写日志的逐字比较仅在可信观察端内存进行，持久化只存空值已证、精确相等布尔量、原 ID、目标代次和序号。生产/官网观察导出不含任何可反推草稿的长度、稳定 hash/HMAC、原文、候选输入或响应正文；测试固定向量在其用例文件单独可见。

## D-03/E15 · 一次审批、拒绝与撤权

从原可信 CurrentTask → controlBridge → Worker Gate 执行。复验真实审阅点击、原 R、原 A/候选、安装六元组及冻结 scope（协议、任务、入口 origin/URL、规范化 args、returnMode）。原 Gate 串行事务比较当前政策/撤权和原待审行，只在该 Request 写 `v2Authorization`、原 policy epoch、许可 ID、期限及 approved 状态。settings/enabled/grants/epoch 的原值、其持久化写计数均保持原样。一次许可不可借给第二请求；既有明确持续批准单独处理。`checkAuto` 中已有单次读取逻辑，可信写、下游校验及失效仍要验证。[现行持续写入](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L520) · [可信控制](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L761)

Worker 无法从普通 Chrome 消息证明 DOM isTrusted。可信来源沿固定编译 Side Panel。Worker 为原卡发短时挑战，绑定同真实 port、registration/host document、当前卡片 revision、原 Request/pin/scope/action。原静态按钮在同步的 isTrusted 且 navigator.userActivation.isActive 时使用仅内部可达的发送器立即提交当前挑战，不对普通 RPC、扩展脚本桥、网页和沙箱开放。Worker 用原 Ledger 串行写边界核验挑战绑定和当前卡，再消费一次并落许可；端口销毁及卡片变化使挑战作废。nonce 只代替可重放请求，不冒充浏览器手势认证。验真实点击/键盘、合成事件、普通侧栏 RPC、另一张卡、旧挑战和重复。单次记录写原 Request 的 V2 标识，以及原授权分流所需的同请求 permit ID/epoch，零持续 grant 或 policy 写入。

原持久许可成功读回后，负责撤权和定向发送的同一可信 Worker 在实际派发前同步复验原 document/许可/政策与安装 fence。失效信号同步拒绝旧 fence，最后检查与调用定向发送之间无业务 await。定向原 documentId 的 handoff 只能一次。A 的 background-ready 仍须该 document 和同一许可，再 arm/ensureRunner。只观察到许可写入或 handoff ACK 丢失时只读查原手势、许可、原交接和 arm。②与原授权/UI owner 实施，③核对状态，④取实载收据。

原 Gate 的 handoff 和 arm 是原 R 各一次的推进。交接前占用序号并读回，再由实际发送方在同一任务最后同步校验原 document/permit/安装 fence。读取失败、写后至派发前撤权零 handoff 且不释放序号重发。原 background-ready 进入同一串行 Ledger 的 arm 写路径，原行复验 permit/期限/pin/document/同步撤权代次后才占用一次 webReady。最后检查与发出写入之间无 await；写已经发出后失效时不启动 runner，追记失效并按原栅栏拒绝 claim，分别保留物理 armed 位和有效 arm。屏障在最后复验前后测撤权、到期和换代，要求失效先行时零有效 arm、ensureRunner、claim、Run、B。

原 handoff 在原 R 序号下附一次 CSPRNG 回执凭证，明文只随定向发送给原 A 的固定 Content。Ledger 只存该凭证摘要、原 document/permit/序号/session 和期限，不经任何日志或查询投影。A 的 background-ready 必须回送同一凭证；真实 Chrome sender 和原原子 arm 边界同时复核并一次核销。只有原消息已到 A 才可能提供凭证，发送意图或仅确认许可不能 arm。原 handoff ACK 丢失但原回执确证送达可正常接续；回执丢失/写入未知时按原 R 查并保留 UNKNOWN，重启只读原消费状态，零补 handoff，旧凭证不能用于新请求或新文档。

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
| Authority 先提交 | 原 Request/registration/host document/安装一致，同原 start journal、唯一 Run/resultId 和原 slot。只有 none 且原 Worker 启动证据已登记时可继续原 B。接纳后但未签发一次 Worker 启动许可时关闭，则拒绝签发。B 尚未派发则停止建 B，已经派发则只对账和退休原 B；启动许可已发但物理创建未证的分支见下。覆盖已接纳未建 B、首次绑定后 ACK 丢失、已起 Worker 三种证据。 |

S4 接纳后，以同一原 Authority 的一次 Worker 启动和原 Worker 确认为另两个边界。仅原 Offscreen 已收到 start ACK 后以原 Run/Host/ownerEpoch/R 请求启动许可，该许可由原 Run 串行写边界持久消费并受来源关闭/撤回守卫。原 Offscreen 仅构造 sandbox 一次，返回可信 bound/worker-created 证据。Authority 只在有该原凭证、原启动证明已经登记且早于观察到 A 关闭时，允许 none 继续原 B；在该证明之前保持原业务命令关闭。关闭先于发证时零新 Worker；许可已经发出而物理创建/ACK 未知时只对账本次启动和退休，零业务命令，不把物理创建数写成零。加测 ACK 已到未取许可、许可已发而启动证明未到两序。原存储层提供只供该接纳事务使用的受限 abort 及 committed/aborted 回执。

接纳之后将 B 的创建和首次导航作为两个独立 Chrome 派发。A 关闭在创建前被观测，记 create not-dispatched，B 为零；原 tabs.create 已发、A 关闭先于 tabs.update，保留原 create 结果，记 navigation not-dispatched，退休原可确认 bootstrap；首次导航已发再观察到 A 关闭，仅读原 create/navigation journal 与实际 B/顶层文档回执并退休。三组都须证明零业务命令。未知哪个浏览器边界先发生时按原副作用停留 UNKNOWN。E13 用原 creationId 分别取 create、navigation 的双计数。

②与原 Authority owner 在真实 Broker 路由取两序原账本、Run、slot、B/create、Worker 和命令计数，③投影，④只读核对实际候选。

## S4/S6 · 原 start fence 与 Worker 退役

RunHost 仅在自己确实已发原 start、具 `reconcileAdmission` 且回复 UNKNOWN 时发原 fence 请求。真实 Broker 完成 Host 和原 R/pin/scope 验证后交给原 Authority dispatcher。仅接收方确认收到并验证该实际 start 后，在原 commandJournal 写 dispatcher-received，绑定原 registrationId/host instance/document/browser session、requestId 和规范化 start 摘要。Broker 仅写意图后未交付或接手证据不明，只读 UNKNOWN。接手记录早于实际接纳事务；后者核对同一接手记录，以同一 admission key 与 fence 串行裁决。确定拒绝写原 rejected，禁止把已知拒绝转换为未知恢复。收到 fence 时重新核对原派发键、原 Host 与原 R、无确定拒绝。Authority 在原 admission key 的原子事务返回已提交的原 Run 或证明 not-admitted 并封迟到接纳。换 Host、仅领取、最终拒绝、仅自报 UNKNOWN 均不能写 fence；无可信派发键保持只读。接纳但 start ACK 丢失时只对账/退休原项，零新 Worker 和补 start。E09 注入实际 Broker 的仅领取、复验拒绝、派发意图已存但 dispatcher 未收、dispatcher 收到尚未接纳、接纳后丢 ACK、换 Host、重复 fence；比较 journal/slot 和副作用计数。现有入口夹具在 start 之前也能通过核验，仍需收紧。[原 RunHost](../../../src/run-host.js#L84) · [原 Broker](../../../src/platform/host/broker.js#L237) · [现有夹具](../tests/chatgpt-background-ingress.test.mjs#L218)

真实 Broker 的原 dispatcher 记录绑定两个入口。Web Flow 多验原 Offscreen R、permit、scope 和安装 pin；「我的」按原可信侧栏 registration/document/session、可信手势的原手动 requestId、同一 dispatch key 和原安装 pin。原手动入口已有 RunHost 对账方法，两条各丢一次 start ACK 并交叉 Host 各拒一次。只有原 Authority 账本和原 slot 能证未接纳才写 rejected；原接纳事务已提交时，如果建 B/首导航或绑定明确失败，返回「已接纳，初始化失败」及同一安全 R/U/S 和真实退休证据，若错误通道裁剪身份，从原已认证对账读取。E09 分别复查接纳前明确拒绝、接纳后明确初始化失败、接纳后 ACK 丢失，三组都零补 start/Worker。

| 退休观察 | 同一原 Run 的处理 |
|---|---|
| 退休 ACK / 正向未创建凭证 | 原 ACK 或原未创建证据绑定 runId/owner epoch。原 finish 持久化同一 Result，原 retire 验证同一 B、一次释放与交还。没有看到 Worker 事件不能断言从未创建。 |
| 退休 ACK 超时或未知 | iframe 清理不足以证明 Worker 已退休。原 finish 以 `workerRetired:false` 封命令并可存原 Result；原 slot fenced，`pending / releaseCount:0`。UI 分开显示执行/持久结果和待退役。零重发、零新 Run，未证前不交还。 |
| finish/retire ACK 丢失、超时后原 Host 消失 | 先按原 snapshot/journal 查同一 Result、retirementId、slot 与已派发效果。超时清理已关闭 port，随后不等该通道迟到 ACK，也不重发不同参数的同一次 finish。复用原 recoverControllers/loseControllerHost，在 Chrome 成功返回的完整上下文清单确证原注册所持精确 hostDocumentId 已消失后，Authority 按原事务结算同 Run，释放至多一次。原 Host 仍在或 inventory 不可读均保留 pending/0；跨会话 B 无法证其身份时用原 quarantine 路径，不能关闭猜测标签。UNKNOWN 效果保留。 |

原 RunHost/Sandbox/Authority owner 验正常 ACK、确认未创建、超时有/无后续证据。候选测试跨实际 RunHost/Broker/Authority；当前直连只证明原 Run 可以保有 Result 与 pending 槽及后来一次释放。[原清理](../../../src/scripting/sandbox/controller.js#L85) · [原门禁](../../../src/platform/host/controller-methods.js#L2134) · [现有直连测试](../../../tests/framework/k3-controller-authority.test.mjs#L1100)

退休超时后的再次查证只由原 Broker/Authority 在原 Host port 断开或原 Worker 启动／恢复时触发现有 Chrome 上下文查询。用户查询原请求只读同一现态，可显示「仍待退役，原宿主未确认退出」。原 slot 阻止自动关闭仍活跃的 Offscreen；Host 仍在或清单不可读继续 pending/0。验首次清单仍有原文档、后一次由原触发确认消失、两次均读同一 Result 且最终仅一次释放。

**只用于隔离夹具的故障屏障。** 每条 E09/E13 用独立新 R/Host，原步骤先发 barrier-ready，记录候选 revision/原 R、阶段（写事务是否仍活跃或接手是否提交）和计数基线。夹具控制器凭一张 release token 只注入一次关闭/丢 ACK，再只释放一次。超时取原 deadline 与就绪后 15 秒较早者，超时即解除本例 hold 并结束测试，不继续注入或新建 R；未命中指定边界/序列丢失记 UNKNOWN。清理仅本例已证拥有的资源，原 Run/Result 和账本保留。

E13「已写待提交」在原 IndexedDB 事务回调返回前、同一事务仍实际保活时记录 barrier-ready（事务/原 R／已写字段、尚无提交）。隔离控制器关闭原 A 一次，等待同一 Worker 的 native onRemoved 收据并尝试 abort，确认同一事务 onabort 后解除本例 hold，最后读原三个对象的零提交。释放 timeout 不再注入；事务已 oncomplete、Worker 未见事件、没有原 onabort 或不能关联原事务，均不能计作该分支通过，保留原状态。

## T5 · 历史 scope 与原 Run 对账

原可信 Host 在服务端基于真实当前来源和读权限得出查询 scope，先筛允许范围再读 Run。省略 source 不扩大到所有账本。网页同 URL 新 document 不获得旧原文档权限；可信历史仅在独立核实原来源或合法 close-only、原 Host、原安装、现站点权限及原审批后允许展开。关闭 A 的例外限原已启且独立结算 none。旧无 Host 行不得按时间或 Request ID 推断原 Run。

**close-only 的读取者。** 审批卡明确允许本次已启动的 none 在关闭 A 标签后，从原 A 窗内可信历史查原项。服务端按原 R 持久的窗口与 session/placement 证明、原冻结 scope 和原已启动/close-only 证据，认证当前读取者是同扩展有效注册、同浏览器会话且 Chrome 独立确认仍属于原普通窗口的真实 Side Panel。正常关闭再重开该窗侧栏可以用新 Host 读原行，原执行 Host 仍绑定原 Run。原窗已关、incarnation 改变、窗口连续性未知或无法取得唯一 context 的，拒绝该例外；新同 URL 文档 Content、另一窗的真实侧栏与仅持引用者均不能从该例外获权。列表、直接引用与展开共用此准入；换窗或精确 scope 失效均按失权。

| 响应 | 服务端字段和 UI 行为 |
|---|---|
| 默认列表/诊断 | 可访问引用、时间、taskId/version、已核执行/持久/交付/释放、已证 Run/Result ID、安全原因码。来源仅受权别名。Content 只取原同文档同 R 的状态。 |
| 获准单项展开 | 可信 UI 按原引用选单行；服务端复验原范围、当前期限、原 Host 和安装，按原 Run/Result 定位 Durable Result，只构造受权结果及必要受权会话引用。候选/参数只在单独的原待审入口披露。 |
| 部分或整体失权 | 每行在批次最后复验，依据当前权限整行重构，至多保留仍可访问引用、受限态和通用原因；无来源权限整行去掉。不得保留 scope/candidate、正文、参数、原始错误、URL 查询、凭证或 B 草稿审阅材料。 |

UI 绑定 `{requestId, source/document, scopeRevision, policyRevision, expiresAt, readGeneration}`。失权通知、范围切换、安装变化、到期、读回核验失败或连接失去时，立即作废相应 generation 并收回正文、展开状态和缓存；到期按本地已知期限收回，不等轮询。恢复前台/连接时先收回，重验后可再展开，拦截旧代次迟到响应。焦点回原引用或历史标题。历史正文期限与一次启动许可分开，单次审批的正文展期至多到原 Request expiresAt；永久/持续权限沿原期限、epoch 与精确 scope。原 Result 保存沿 Authority，手动及旧数据沿其原合同。E12/E16 取多条同源、同 URL 新 doc、旧无 Host、到期/撤权/scope 变、批末失权与迟到响应的原 JSON 和 UI。②持有历史服务，③与原可信 UI owner 持有通知、投影和焦点，④取实载。[现有服务](../../../src/page-events/web-task-ingress.js#L502) · [现有 UI](../trusted/CurrentTask.tsx)

**服务端响应与撤权顺序。** 正文响应和失效通知使用原可信 Host 同一有序 port。服务端最后一次同步核验与发送共用授权读取边界，按同一连接单调 readSequence 排序，携带该行权威 policy/scope 代次。UI 接收时在同一同步 reducer 核对本地读取代次及期限，只接受当前连续序号；渲染提交再次核验待呈现状态，不能让异步详情回调复活先前已作废代次。若先收到失效，旧响应不入 DOM；若获准响应先按合法顺序提交，允许在新失效尚未送达前显示，收到该事件立即收回 DOM/缓存/展开及焦点。已知本地切换和到期优先，不等 port。批末复验前、复验后但渲染前、已展开后三时点都验；连接断开、乱序、丢序号、重连先收回再重新授权。不得把信号仍在途推断为屏幕已清空。

正文显示还受原可信服务签发的 5 秒可见租期约束（取剩余原期限更短值），只在同一连接、实际可见同一 scope 时原 Host 复验并在到期前更新租期。租期续签只更新元数据，续签缺失时同步清空当前正文、缓存与展开，不能走旧消息补发正文。失效投递失败立即关原 port；缺最后通知且连接静默时，依据单调时钟最迟于上一已收租期结束本地收回，后台标签恢复前仍需重新核验。E16 丢最后失效帧并停止续签，测在上界内清空。

**用户可见期限与回看。** 一次许可正文的硬截止用原 Request.expiresAt，即候选持久准入后最多 10 分钟；若该原行期限更早使用更早值。批准前卡片显示真实截止及剩余时长。撤销/范围改变可提前终止。期限内完成且仍受权可展开；若完成晚于期限，原引用仍按安全白名单显示执行状态与可见的原 Run/Result 关联，正文显示「本次查看期限已过」，原 Durable Result 按原策略保留。不得自动延长。E12 从批准前复制引用开始，完成后重开可信侧栏，在同源两条以上记录用该引用命中原项并展开同一 Result，全程零新 Run；另测临近到期批准、期内完成、超期完成。

稳定引用有效期沿原 Trigger Ledger 的固定候选行保留方式：只要原事件候选账本仍保留、当前来源仍允许读安全状态，就能查同一引用。固定 V2 候选行同时承担原防重墓碑，不按七天淘汰普通行的规则删除，正文的 10 分钟上限不变。若原记录已按原官方数据清理策略消失，或该引用/来源不获准，统一显示「此请求已不可查询」，无身份/正文泄露，无还原或重跑；若用户对仍可访问的记录仅失去正文权限，保留安全状态及真实原因。管理员或旧数据的保留行为与本次稳定引用无关。

### 两条入口的凭证关联

保留 `requestId/runId/resultId`、原认证 Host 和安装 `{taskId,version,manifestHash,sourceHash,installationId,generation}`。源码哈希从已装 manifest/program 与 Authority saved revision/contentHash 交叉验证。按原 Run 的 pin/安装授权和原 Result 主键关联；禁止以 taskId/version、时间或 URL 代替。可见诊断遵守前述白名单，完整六元组从原可信安装与运行证据核对。

「我的」读可信运行点击分配的原 Request、精确安装、start 和 `snapshotControllerRun({runId})`，以 Run.resultId 与 Result.runId 连接。验 `draft-prepared/readbackConfirmed`、B 逐字、零 Send 和释放。Web Flow 按候选安全引用找原 Request，经其原 Offscreen Host、pin 和同一 Run 定位原 Durable Result，查 `completed / not-required / released`。12 月 1 日旧链 `9631f561-bb94-43a6-bdfe-b2e090fa61b4 → 8a1ed67c-7d35-4fe6-9be6-e86e944a056e → 1d84c472-44f4-4530-b199-a5b9e414e6ac` 只证明一次 B、一次 fill 派发 `No tab with id`、零 Send 和原槽释放。原 fill 实效及 B 失联原因未知。禁止重放。

两入口各加同版本、同源哈希重新安装但 installationId 或 generation 不同的对照，原旧执行许可/旧 pin 不可借给新安装，旧结果的读取按原权限及本次历史白名单决策。

## 独立评审

回报全文 SHA-256、逐维度分数、逐项扣分及严重度、复核路径和仍开放的实施阻塞。设计分评估合同是否具体、可实现、可判定；实施证据单列。同一轮不读取其他评审分数。

| 角色 | 固定维度 |
|---|---|
| 产品 | 操作与用户意图 30；范围、优先级和决策 25；异常与恢复 20；可验收性与证据 25 |
| Browser/Controller 架构 | 真实链与 owner 30；身份及安装绑定 25；执行/回执/失败生命周期 30；复用与证据边界 15 |
| 信任与授权 | 来源/身份 25；审批、撤权与冻结范围 30；未知、重放、结果权限 30；诊断与夹具隔离 15 |
| Ego UI 验收 | 前置/操作/可见与证据 30；身份及成功/失败覆盖 30；环境区分与可复现 25；停损及并行保护 15 |
