# WF-20261203-R13 · Web Flow 双入口设计候选

按 UTF-8 全文取 SHA-256。R13 为独立可读的完整候选，继承 89,868 字节的固定 R12（SHA-256 `7a0566466bcffe6e088f239180b1acd28f8f3e587d3895b650f30377579cfe69`）。适用于 OpenDesk Browser 持续开发阶段的「我的」和固定 Web Flow V2，修订 [R4 对应决策](../docs/product-contract.zh-CN.md#决策与取舍)。复用原 Authority、Controller、RunHost、Trigger Ledger 与 Durable Result。正式发布、旧回填复验、全矩阵和运行表现评分延期。独立设计分与实施凭证分别登记。四位对同一固定候选各至少 95、全部实施阻塞有同候选实证且两条新官网原 Request/Run/Result 与清理回执齐全后才冻结。R13 尚未复评、未冻结。

## 用户操作

「仅本次拟稿」的审阅卡显示两个有名称的截止。第一项「最晚可启动」在审阅前按原 Request 截止展示上界，明确点击后另受最多 120 秒接纳窗口限制。原批准读回后显示权威 approvalExpiresAt。第二项「正文最晚可回看」按原 Request 的正文硬截止，可能晚于可启动截止。权限撤回可提前结束回看。E15 用两个不同截止核对日期与剩余量，分别在启动截止后尝试接纳（零新 Run）和已成功完成后仍受权的正文窗口内查回原 Result。

原审批卡直接提供「查看本次拟稿」，展开同候选 revision 冻结的全文及空白、安装名称／taskId／版本、确定的 B 目标与本次站点范围，旁边保留效果、期限与原请求引用。只在原可信面板同一授权响应内渲染，保留首尾空格和空行，不记诊断日志。正文、身份或 revision 无法读回时说明原因、禁用批准，原轮改变使旧按钮和挑战同时失效。「仅本次拟稿」确认前可读到完整冻结参数，批准和实际 B Fill 使用同 revision 的原参数。E15 对读效果相同而正文及空白不同的两条审阅卡、各自实际写入与旧卡零许可/Run 的反例。 若原轮、安装和卡 revision 仍有效，只是正文租期到点或连接曾断，原卡显示「审阅内容已收回 · 重新查看本次拟稿」，保持批准禁用。用户点原卡重读后以新读代次取得同 revision 的完整预览和新挑战，才恢复批准。原审阅硬截止已到或原身份已失效时保留停点。E15 丢最后续签，验旧正文收回、旧点击零许可和零交接、同卡受权重读后恰一许可。 预览读代次与租期绑定原挑战。客户端和 Gate 分别按可信截止拒绝旧挑战，原卡失效后鼠标和键盘均不可批准。

1. **「我的」拟稿。** 用户用 Chrome 原生入口开一个普通独立调试窗，在该窗非 ChatGPT 启动页打开「我的 → 已安装任务 → ChatGPT 新对话 → 参数与运行」。核对 0.2.3 及「将新建独立网页」，只运行一次 `send:false`。按原运行引用读回同一个 Run 和 Result，证明 B 草稿逐字一致、零发送，B 交还后仍可复查。
2. **Web Flow。** 用户在官网 A 提交一次明确获准的新需求，固定 Content 见证当前轮，只收同轮唯一完整 V2 围栏。Worker 复核来源、解析并唯一匹配，再持久化待审 Request。原侧栏「运行与授权 → 当前任务」显示本次拟稿审阅及同卡的发送、回填和期限。使用说明、空态及批准卡对齐这一入口。可复用的持续授权有独立的范围设置和操作。  官网主样本提交前只读原设置并确认该输入无适用持续 grant；已匹配持续授权时不做待审主样本，沿既有独立对照验证自动分支，保留原设置。
3. **查回。** 「当前任务」在原 Request 持久化且当前来源可读时显示可直接复制的稳定「请求引用」，旁边可进入「查询原请求」。收据无需记录聊天内容。侧栏重开后在可信历史按该引用选中同源多条中的原项，再点「查看完整结果」。手动从「我的」原运行结果入口查原 Run。用原 deadlineAt 判定运行中，至原截止加 30 秒仍无证据就标未观测；有已派发未知效果时显示 UNKNOWN，只查原项。

「我的」即使尚无 Run，也须能从原点击显示或复制的请求引用重开查询。用同一原普通窗的新可信侧栏、当前窗口会话与放置证明、原点击/注册及安装权限，经原 Broker/Authority 只读对账。旧侧栏注册只参与查原凭证，无权再次接纳。返回「未启动」须有原可验证未发送凭证或权威封闭的未接纳回执；否则仅显示「启动待确认 · 查询原请求」和当时有权读取的原安全阶段。Run/Result 尚未关联时留空。有迟到原 Run 时联读原 Result。无权时统一显示「此请求已不可查询」。E09 覆盖已知未发送、已发未知、确证未接纳、迟到原 Run 和另一窗读引用；每次重开只读，零 start、零 B、零 Send。

首轮审批卡显示「仅本次拟稿」「B 只拟稿，不发送」「A 不回填」及可读正文截止，旁边有「拒绝本次」。回执保留原引用：「已拒绝 · 未运行」「批准已失效 · 未派发」须有原账本确证，提供查看原因；重复显示「本次已处理」，指回原项；已有派发但效果未知显示「动作可能已经发生 · 查原请求」，只留查询或原停止。截止加 30 秒后「查询原请求」按原证据显示「截止后未取得回执」及最后已证阶段，或「已派发，结果未知」及已证的动作类型，均只读。

Web Flow「当前任务」收到原 `completed + draft-prepared/readbackConfirmed + not-required + released` 时，显示「B 草稿已准备 · 未发送 · A 未回填」「资源已释放」及「查询原请求」。原 Run 必须为 running、持有原槽、未启退役且原 B 有效，才提供「查看执行页面」。转为 pending/0 即隐藏按钮，已在途的查看只按原操作对账。E03 以独立活跃 Run 验此转换。已证交还后，原 B 仍在 A 窗且身份当前可验时显示「请在原窗口手动切换到已交还的草稿标签」。官网主样本须成功完成该交还后、用户查看前的原 B 检查。另跑 B 已导航、已关或身份未证的独立反例，均显示「原草稿标签不可验证」，仍可按引用读取原允许结果。已释放视图和历史查回都不激活、不重建 B。若同一 Result 已持久化但退役未证，则显示「结果已保存 · 等待退役确认」，只在原 Result 已证拟稿时加「B 草稿已准备 · 未发送」。

E03 复用 D-02 的最后激活门。最后一次异步查询确认原 R/Run、运行槽、retirementEpoch 和原 B 的 windowId/tabId/documentId。唯一 `tabs.update` 前在同一同步段核对观察代次和已知槽、退役、放置失效；原槽待退役或已知移窗均零调用。调用后才发现变化或无法定序时按同原 operationId 查证。E03 分别在最后异步校验和原调用后注入退役或移窗，对账零调用及已调用只读。

交接有两条独立事实。原定向 API 已调用仅显示「已发出交接」，原因果凭证被同 A background-ready 核销才显示「原页面已收到交接」。若权威账本确证未接纳，附「未启动运行」。未证则显示「运行状态未知 · 查询原请求」，保留最后已证事实。验收将实际操作、可见回执、同一原引用及许可/交接/Run/B/Send 增量放进一张收据。

| 最早停止点 | 可信使用者看到的状态与动作 |
|---|---|
| 回复还在流式输出或当前轮候选未完整 | 「等待本轮回复完成」。到原观察期限仍未完成，显示「本轮指令不完整 · 查看本次诊断」，提示回原 A 检查围栏。 |
| 同一轮多个完整围栏或无法唯一见证原轮 | 「本轮指令有歧义 · 查看本次诊断」，提示在 A 检查该轮内容。 |
| 唯一候选无已启、已审核的匹配 | 「没有可用的已安装任务」，从原安装管理查看候选 taskId 的可见状态。 |
| 安装身份冲突或多匹配 | 「无法确认唯一安装」，从原安装管理核对版本与状态，保留匹配失败原因。 |
| 已持久待审、尚无许可 | 「拒绝本次」只作废该原请求，返回「已拒绝 · 未运行」。 |
| 从未批准的候选跨过原审阅截止 | 原卡禁用批准并显示「审阅已到期 · 未运行」，保留有权读取的原引用。用仍开着的旧卡再点、关闭重开各一次，许可、handoff、Run 和 B 增量为零。 |
| 许可已写，实际 handoff 尚未派发 | 「取消本次授权」使原许可及未用交接凭证失效。确证零派发时显示「授权已取消 · 未派发」。 |
| 已派发 handoff 或接纳状态未知 | 使用原停止链。先作废原许可并尝试停止已知原 Run，未观测效果保留 UNKNOWN。权威确证无 Run 才显示「未启动」。停止仅阻止原 Run 的后续受保护动作。 |
| Authority 已接纳，初始化明确失败 | 两入口显示「运行已接纳 · 初始化失败」，附 B 创建、首导航、绑定或 Worker 初始化的安全失败阶段及原项入口，分别显示待退役或已释放。各做一次 E09 失败注入，原引用唯一查回同 Run/Result，零补 start/Worker。 |
| 原槽待退役，新请求无法开始 | 「上一运行正在释放资源 · 查看原运行」，只从原作用域读取允许的安全引用。Web Flow 保留原新请求及期限，展示「等待资源」或到期终止。手动入口无原点击接纳时保留参数、禁用运行，提示先查上一项状态。 |

前四项通过固定 Content、Worker、当前任务及原诊断表达，批准入口、Run 和 B 的增量均为零。只有独立新事件且用户授权当次 A 提交，才从 A 开新尝试。拿不到原账本或停止 ACK 时保留原引用和「停止待确认」。同 Run 的停止终态或未启动的权威回执到达后更新状态。重复点击返回原状态。

原 Ledger 的持久记录与「可审批」分两步。首次占用原候选键用于防重和查证，只记原引用及安全状态，待审卡不可操作。固定 Worker 做原轮完整唯一、顶层来源、应用注册和安装的最终复验，持原 fence 和卡片 revision 在原串行边界标记可审阅，发布卡片。停点、写入未知或末次复验失败仅投影当时允许的安全引用和原因，不能发挑战。迟到点击必须再次校验当前原文档/原轮、可审阅状态、卡 revision 和同作用域。E15 在首次账本持久化与最终复验之间分别切换原轮、原文档和安装，检查原引用、可审批卡、迟到 RPC、许可、handoff、Run 和 B 都无未经授权增量。

同一原 Ledger 事务同时占用既有候选键和可信原轮键（当前浏览器会话、实际顶层 A 文档、固定观察器见证的原用户提交序号）。提交序号取原可信源的用户轮边界，自动候选自报 ID、回复序号、重生成事件和 DOM 替换均不能推进它。重挂后无法确证原轮边界就停解析。两个键命中同一原行只查原引用，冲突停歧义，既有 UNKNOWN 保留。E15 验同轮改 ID、同轮重生成和真正独立新用户轮，前两项新增 Request/许可/Run 为零，后一项仍按当前授权独立审阅。

同顶层文档的固定可信提交处理器在第一次申请分配之前，为每次真实用户动作生成不透明提交键。键绑定实际顶层 sender、浏览器会话与原文档，同一动作经 ACK 丢失、重传或可证明的重挂只用同一键。Browser Worker 在原可信见证入口用同一持久事务将该键唯一关联分配的单调 native 提交序号及原提交收据，提交并读回原行后才允许该轮回复进入解析。重复键返回同一序号和同一收据。观察代次、变更候选 ID 或 DOM 重建均不产生新键或序号。丢了同一动作的可信键或无法读回、连结原收据时保留旧轮失败关闭，只读原项，不补分配；真正下一个独立可信提交才生成另一个键。E15 加验首次提交 ACK 丢失、重复申请、重挂后失键、旧轮 DOM 重建和后续独立提交，核原键、原序号、原收据和 Request 差量。

精确匹配旧持续 grant 的候选也必须先通过同一原轮复验标记。早期 grant 匹配仅在原键保留候选状态，实际有效授权、handoff、arm、claim 都检验原文档/轮次及其最终复验 revision；任何写入不明或换代使标记不可用。用合法持续授权分别注入占键后的切轮、导航、换代，要求零 handoff、有效 arm、claim、Run、B，再用独立未变化候选证原授权只推进一次。

原槽待退役时，手动可见 Host 在原结果已保存且命令门已封后显示「关闭本次运行所在侧栏，再打开查询释放结果」。受保护的新请求在原槽确证释放前不跨接纳边界。手动由用户重新确认原参数并对新请求点击一次，已排队且仍有效的 Web Flow 新请求沿现有队列继续；已过期的显示「授权已到期 · 未运行」。E09/E13 验上述可见提示、原 Result 不变及一次释放，新旧请求的点击和派发分别计数。

原 Broker/Authority 接纳事务同时裁决候选队列与原槽，外围读空仅用于就绪提示。若本 R 先领取、另一入口先占槽，只在原 dispatcher 与 Authority 同一事务确证原尝试没有接纳、创建或执行、封闭其接收及派发键，并记录「等待资源」处置时，给同一 R 保留一次等待继承凭证。保持同许可、绝对期限及逻辑接纳键；释放后原队列只能消费该凭证进入新的派发尝试。既有 UNKNOWN 始终只读，原槽暂占或 pending/0 都无法单独给出继承凭证。E09 注入真实 Broker 抢槽、重复消费和迟到旧派发：许可期内释放恰一原 Run，期限先到零 Run/B，旧键零接纳，不重新手势及交接。

「我的」原结果显示「草稿已准备」和「查看本次草稿」。只在原 Run 已交还且 Chrome 复核 retainedTarget 的原 window/tab/document 时启用。该可信动作仅选择原普通标签，变窗、导航或关闭显示「原草稿标签不可验证」，继续显示原结果。E01 对照同窗多个标签，点击只选原 B，零新标签及 Run。

接纳尚未观测时，先用原批准记录的 approvalExpiresAt 加 30 秒作为仅有许可／交接的观察上限；若原持久 dispatcher 凭证已有精确原 start.deadlineAt，改用该截止加 30 秒，有 Run 后以其原 deadlineAt 为准。上限只结束观察，状态为「截止后未取得准入回执」，有未知派发时另标未知；迟到的原 Run 可被同引用只读查出，不能自动新开。手动起始读回使用同次原开始记录的 deadlineAt，丢 ACK 同理。

手动的可信同步点击在等待 `client.ready` 前固定原 requestId 与同次 start.deadlineAt。原 start 未读回时仍用该截止加 30 秒收束观察，显示「点击已记录 · 启动回执未取得」及可在可信侧栏重开的原引用。手动没有原 Broker 键时依 S4/S6 的未发送或旧注册封闭凭证恢复。无确证时显示「启动待确认」。隔离样本只控制原传输，不能补派。官网原回复截止在真实 A 可信提交时固定为原提交时刻加 180 秒，独立于许可、start 或 Run。Content 的原轮观察时刻与 Worker 以同一原收据持久接受唯一完整见证的时刻分别记账；两者都须在该截止前得到可验证的权威时钟凭证。截止后才送达、写入未在截止前确证提交或无法校准时，停为超期或待对账，晚见证仅供原轮诊断，不转可审批；零许可、handoff、Run 和 B。E15 对照截止前观察且持久接受、截止前观察但延迟送达、期限内送达但未能在截止前确证提交，分别核对同一原收据与零推进差量。

实际输入沿用[双入口复跑手册的固定向量](execution-chain-reproduction-20261203.zh-CN.md#固定输入与最小命令)。该手册早期版本的审批、固定准入观察秒数和冻结先后作为历史。当前复跑期限、准入门和冻结判定按本候选。事件首轮用新 candidateId、`send:false` 和 `returnMode:none`。B 拟稿，A 除获准的起始提交外零程序写入和回传。官网 B 的 `send:true` 使用另一新候选并另获该次明确授权。夹具已证单次提交和完整回答。Developer 模拟复用可信解析和匹配，只出安全投影，零业务写入、Run、B 和发送。  本轮冻结需要明确授权的隔离 Send 正例及撤权反例，以及两条官网拟稿；官网实发属于单独任务，未作为本轮必项。

## D-02 · 可信窗口及 B 绑定

| 入口 | 创建和归属 | 继续凭证与失败停止点 |
|---|---|---|
| M1「我的」 | 用户创建调试窗。原可信 Side Panel 在真实上下文调用 windows.getCurrent()，Worker 用真实 SIDE_PANEL document、当前注册及 Chrome 确认的普通窗口与选中起始页建可信绑定。原 Authority 依该绑定停放 B。 | 原创建意图、Chrome 创建回执与 B 首次顶层绑定均证明同一 windowId。A 留原窗，启动页不借用。窗、标签、文档不符或证据不明时停在创建前或已派发只读对账，零后续写入。B 交还后用户可手动选择。 |
| M3 Web Flow | Browser Worker 从原 Content sender 与 Chrome 当前顶层 A 导出窗口，并在同一 Request 持久绑定。仍由原 Offscreen 托管。Authority 在 A 窗建 owned 后台 B，默认 A 保持选中及原系统前台。 | 同 R/Host/slot/B 的实际原窗凭证。A 经证明已启动后关闭，仅在 B 原身份及权限仍有效时可继续。关窗导致 B 失联按原动作对账，零补建。 |

用原 owned 入口，强制放置身份从可信 Host/A 导出并随原 Run 与 creation journal 保存，网页参数、调用方自报 windowId、最近活动窗均不参与取值。保留既有 borrowed Current Page 的 active 谓词。新 owned 分支调用 `tabs.create({windowId, active:false})`，查 Chrome 回执、bootstrap 和 B 顶层文档的原 tab.windowId。占槽先于创建，原 B 首次绑定先于脚本命令。核对 windowId/tabId/frameId:0/documentId/targetSessionId/targetVersion/origin/browserSessionIncarnation；捕获 detach/replace/remove、关窗和导航。错窗、移窗或首写前身份不符即停。原 Run 管理中的 B 不移窗。Authority/Controller owner 持有目标合同，②连固定事件入口，①保有脚本，④取原生证据。现有 owned 只传 active:false，且现有 expectedWindowId 会要求该标签 active。[已有可核侧栏](../../../src/ui/current-page-target.js#L200) · [创建](../../../src/platform/host/controller-methods.js#L367) · [目标检查](../../../src/platform/target/index.js#L39)

Web Flow 同时持久绑定原 A 的 windowId、documentId、浏览器会话及源 placement epoch。接收后订阅到的原 A detach/attach 会递增并持久作废旧放置，即使移回原窗、URL 未变。创建前已知变化使 create 零派发。若创建已派发才观测到移窗或无法定序，则用原 creationId 只查原动作，最多退休原 B，停在首次导航或业务动作前，禁止移动目标或新建。已起 Worker 的原 A 移窗同样使下一条动作失效，不套用 A 关闭的 close-only 例外。E13 分别验移出未回、移出又移回、事件迟到，记录原 A/B 窗、证据裁决和 create/navigation/业务差量。单纯切换活动窗口不更改已认证的放置身份。

A 与 B 的放置代次各带 Chrome 观察会话和已证连续覆盖。观察器断接、Worker 重启、浏览器会话变化或丢订阅区间时，原 placement epoch 进入不可验证；完整可信事件区间可以恢复原证，重读相同 windowId/tabId/documentId 只证明当前点。未取得覆盖的原条目暂停 create、首导航、Fill、Send、查看激活和 B 交还，已派发原动作只按原键对账。主样本要以原 Authority 和可信 Chrome 源的代次、事件序、源水位及交还凭证，正向证明 B 首绑、首写、交还和释放 ACK 后首次预查看/查回始终属于同一 window/tab/top document 和原放置代次。原监视在交还后继续到该读回；采样点、相同端点或无变更日志都不能单独证明中间区间。E13 对 A/B 在观察缺口内分别移出又移回，另在 B 交还后到首次检查之间重做，保持相同端点，验无后续派发且正例不通过。

Worker 按原 port 的 documentId/URL 求唯一 SIDE_PANEL，核对当前注册、hostInstance 及浏览器 session。原 context.windowId、固定侧栏 windows.getCurrent()、该窗选中启动页/tab/top document 一致才建可信绑定。Chrome 全局面板和 windowId=-1 需通过已有面板上下文能力预检，无法确认原面板文档与窗口唯一对应时停于预检。原生开调试窗之前订阅 windows.onCreated，关联其原回执与原绑定。另做两扇普通窗的焦点切换对照，从原可信窗口作出的点击后焦点切换不应改变 B 的放置，另一面板文档不得提交原绑定。M1 正常主验收的焦点门槛以 E01W/E11 统一判据为准。焦点变化对照独立执行。[已有侧栏原生窗校验](../../../src/marketplace/intent.js#L268)

查「我的」本次草稿时，可信面板以原 Authority 已释放且交还的原 retainedTarget 为唯一目标。从验证开始订阅原 tab 移窗、导航、关闭，读取原 tab.windowId 和顶层 documentId。最后一次真实读回与原 `tabs.update({active:true})` 调用之间在同一同步执行段核对已有失效、窗口身份和代次。此时已知失效记 `not-dispatched`，原 native 激活差量为零。E01 为移窗、导航和关闭各留一例。Chrome 激活按 tabId 受理，读回与调用无法原子绑定 window/document。若实际调用后才观察到失效（包括迟到事件无法定序），或 ACK 丢失，记录一次原派发及「打开结果待确认」，只查询原 operationId 与原标签，不选替代标签或补发。仅原调用回执及同 window/tab/document 活动结果均可证且无未决变更时显示已打开。另用已调用后变化、ACK 丢失及同窗多标签对照分别验一次派发、零补发。

预检窗口归属不唯一时，「我的」原参数区显示「无法确认当前侧栏所属窗口」，禁用运行。用户关闭该侧栏，在自己新建的普通调试窗的非 ChatGPT 启动页从 Chrome 原入口重新打开侧栏，再点现有的「重新检查」。刷新只重查绑定；失败继续禁用且零 B/Run/写入。用两窗和全局面板报告 -1 的样本验证。

owned B 的独立原窗谓词用在每次有副作用的命令的实际 native 派发、导航换代和交还；借用 Current Page 继续用 active 校验。attach/detach/replace/remove 同步改变 placement epoch，移出再移回同样失效。导航仍按原受控顶层文档交接，但须保持原窗口和 placement epoch。失配零下一副作用、不执行错误交还，身份不明走原保留/隔离。验绑定后首次写入前移窗、拟稿后 Send 前移窗、移出又移回、导航换代及交还前移窗。已派发仅凭原效果对账。

**移窗的裁决边界。** 浏览器没有把 tab.windowId 与 Locator 写入合成原子操作。最后一次真实 tab/document/placement 读回通过，在原 Chrome/native API 调用的同步交接前最后校验本 Worker 同一 placement epoch；已收到 detach/attach/replace 的同步失效则在日记记 not-dispatched，零 API 调用。实际调用后才观测到移窗，或调用前后无法确定顺序，按原 operationId、Chrome 回执和效果查证，不能把动作标零；必要时保留 effect_unknown。已知移出又移回也拒绝下一条命令。隔离复查最后读回之前、读回后到 API 调用之前、实际调用后收到事件三个时点，同时查 Fill/Send 计数及原 B。

## E01W/E03/E11 · ④ 的被动复跑

按同一观察约定做有界 E03 回环、无暂停回环拟稿和官网实载。E03 用专属原生测试 Profile 与原回环工具，记录网络策略及两个外部对照，证明非回环出站受阻。单次 response hold 最长 15 秒且早于原 deadline。独立的 E03 活跃 Run 在持槽且 B 在 A 窗时点一次「查看执行页面」，应只让同窗 B 变活动标签，OS 前台进程和窗口保持原值；退休后原入口不可用。该例与官网主样本分开归档。E01W/E11 正常流程禁用 hold，不点运行中查看。Ego 依已安装 Skill，由④独占共享 Ego。既有原生隔离专项保留其配置。以下为合同，合流的只读观察器与 AX 能力待④同原 owner 落地预检。

| 步骤 | 采集与判据 |
|---|---|
| 1. 确认候选与就绪 | 记录观察器源 SHA-256、候选文档 SHA-256、实际开发 revision/扩展 ID、Chrome/Ego 版本、Profile/TaskSpace 与安装六元组。开窗前可信 Chrome 侧先订阅 windows.onCreated、tabs.onCreated/onActivated/onUpdated/onAttached/onDetached/onReplaced/onRemoved、windows.onFocusChanged/onRemoved、webNavigation.onCommitted，基线采唯一 SIDE_PANEL context、A/启动页及各窗 selected tab。Mac 侧读 NSWorkspace.frontmostApplication，订阅应用激活与原浏览器 PID 的 AXFocusedWindowChanged。以同 PID 的 AX 窗口几何、候选窗口数量及 Chrome 窗口坐标唯一映射；有歧义停于预检。每流输出 ready、序号、单调时钟校准区间、断线标记。 |
| 2. 首次绑定 | 从原 Authority 只读投影取 creationId、原 slot、首次 target commit；Chrome onCreated 与原 bootstrap token、tabs.get 和 webNavigation.getAllFrames 证明原 tab/window/top document。E03 隔离回环若复用旧 harness 只复用其只读目标映射和账本查询，禁启旧 headless/暂停配置。Chrome documentId 由 Chrome 原 API 提供。输出 authority-bound 与 native-top-document，关联同一 Run。 |
| 3. 首次写入 | 从原 driver 和命令边界观察同 B 的空 composer、首个业务写派发与写后逐字读回。原 operationId/目标代次/documentId 串首绑和写。Chrome/AX 按下述必取检查点采样；完整源事件流用于连续前台判定。M1 观察原启动页，E11 观察原 A。CDP 焦点只作配对。首写、必取快照或原绑定缺证则该样本待补。 |
| 4. 结账 | 查同一原 Run、Result、释放和 B 交还；保存 A 与启动页前后、B/Run/写/Send/A 回传差量。去敏后停观测，按手册仅清理自有已交还资源。回环与官网证据分别存，官网复用已过无暂停回环预检的观察器哈希。 |

只读观察不暂停 Worker、不打开 DevTools 面板、不激活 B、不写页面。正文和凭证不进日志。现有 harness 可以复用，缺少同候选观察收据时保持开放。[已有回环入口](../../../artifacts/webflow-r11-dev-01a230a9/native-dev-paragraph.mjs) · [原生验证工具](../../../tests/framework/k5-controller-product-native.mjs) · [运行中激活](../../../src/native-agent/webflow-execution-view.js#L13)

**原生回环启动约定。** ④ 仅为既有 Side Panel/AX 原生专项复用历史脚本的 CFT 固定版本、受审快照加载及临时独享 user-data-dir，以本机有窗进程启动，保留其 PID/Profile/扩展 ID/构建哈希；移除旧 headless 参数，将 CDP 自动附着设为 waitForDebuggerOnStart:false（官网不用 CDP）。用已审核的隔离网络入口把该 Profile 的浏览器出站限制为回环，保留策略关联的 PID/Profile、实际 Chromium net-log 或受控代理的拒绝计数。可使用本轮专有的回环拒绝代理配合浏览器禁用非代理 UDP/QUIC，并用原环境出站防护验证全非回环；仅有 resolver 规则或只有 HTTP 代理不足以宣称全网络隔离。回环服务端正常、授权的外部测试域名、非本地直接地址各一次，逐项核对在该 PID/策略下：回环成功、其他两项目的拒绝。实际能力不成立则止于原生预检。手动及官网主路径继续用④持有的现有浏览器和连续开发环境。[旧专项启动配置，仅作来源](../../../artifacts/webflow-r11-dev-01a230a9/native-dev-paragraph.mjs#L244)

对同版固定 Task 的通路，隔离 Profile 必须复用已有的 HTTPS 回环 origin 路由和该 Profile 专用受审证书，将固定 `https://chatgpt.com` 接到本例服务，原生产 URL/matcher/Authority 校验继续运行。启动前联读 A/B 的 HTTPS origin、固定 V2、安装 pin、回环命中和两个非回环拒绝。HTTP 127.0.0.1 的旧 V1 模式仅作夹具自身对照。持久化只留策略摘要、PID/Profile 标签、三种探测分类和拒绝计数。原始 net-log 若用于临时提取，仅留本隔离环境并在本次结账删除，归档扫描无完整 URL、请求头、正文或无关连接。

**观察器允许的动作。** ④ 在专用任务窗口固定实际 revision、浏览器 PID、侧栏、回环 Profile 或官网 TaskSpace。Chrome 侧只开可信事件和只读 get/getContexts/getAllFrames、原 Authority 投影，绑定后只看 A/启动页及原 B，不启用通用 CDP Runtime.evaluate、Debugger 或跨目标 DOM 读取。AX 只读本浏览器 PID 焦点窗及其通知，无输入或切换。回环对照记录生效网络规则、同 Profile 回环成功、外部 DNS 域名及外部直接地址均在连接阶段拒绝；外部对照不发业务内容。以同观察器哈希过范围拒绝、无暂停回环与官网预检。

**取证的精确顺序。** 先做一次预检可控焦点切换，确认 Chrome active/window 捕获切出和返回，AX 能采到三个必取离散时点，并记录其是否具有连续事件证据。开窗前两个观察源均 ready 并订阅 windows.onCreated。原 Task 的最后一次写前 editor.inputValue 预期为空，记录它的原 operationId。紧接着把该原 operationId、首个 fill 操作 ID、后续 inputValue 的原 ID 加入同一 B 目标代次和首写关联键。记录三个由 driver 发出的边界：空值的已读回、实际 native fill 派发、同 B 写后读回。权威源用单调序号证三者顺序，写后读回跟首写 ID 关联；不靠最终草稿猜时点。跨流用往返同步产生的时间区间：仅当两区间严格分离才称某事件先于另一事件；焦点/激活变动的区间碰到原点击至首写观测窗的任一边界，或事件序列/心跳有缺口，一律未观测。只有从点击前到写后完整覆盖、两头快照一致且无可能落入边界的活动/焦点变动，才可断言 E01W 的启动页或 E11 的 A 保持前台。报告不记录正文或凭据。[Task 真实前后读回](../../../task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js#L21)

**三个必取检查点。** ① 固定可信侧栏接受「运行任务」或「仅本次拟稿」的同步可信点击前，取同一原窗选中标签、Chrome 窗、系统前台进程与 AX 窗的独立快照。M1 随原点击记录手动 requestId 并带入原 RunHost，E11 随原点击记录原 R 和待审 revision；获准的 A 起始提交另计。② 同一 Run、原 B 首个非滚动 Fill 的关联 `inputValue` 逐字读回后取快照。③ 同一 Run 的持久结果、B 交还和 `releaseCount:1` 已有原释放 ACK 或等价权威读回后，在任何人工切换、点击打开或清理前取快照，同时只读检查原 B window/tab/top document、交还放置代次及原引用。三个快照的 Chrome/AX 相对顺序分别用源时间和区间证明。用户实际切换／打开 B 另记时间、动作发起者与 native 调用增量，不计入这三个检查点。

主样本的连续前台观察从检查点①覆盖到②，来源需证其队列已消费至写后水位。普通在线、静默或接收端连续序号不足以证明完整。隔离预检在其间切走再返回，至少一端延迟交付越过写后，以可信源事件时间归入区间。原点击、源时间或有界排空缺证，最迟原截止加 30 秒归未观测。B 放置另按 D-02 正向证明至检查点③的首次查回。

Chrome 与 AX 分别记录能力、源时间类型、独立时钟、水位、实际前置/写后/交还的离散窗口和 tab。跨流无法对齐时逐流报告。主样本只在可对齐的完整来源和水位均有证时主张连续性，否则保留「连续前台未观测」。独立切走回返对照的最低通过条件是可信 Chrome tab/window 流捕获预定切出及返回、回执证明其中至少一条对观察端的交付越过写后水位、AX 三个必取离散快照齐全。AX 若只供离散快照，仍可通过该对照并据实标连续未观测。两流均未捕捉实际转移、Chrome 没有转移或延迟凭证、任一必取快照缺失时，对照保持阻塞。

E01W/E11 主判据为原窗、同 B 首绑/首写/逐字读回、三个检查点的 Chrome 与 AX 快照、D-02 原 B 放置连续性、交还后预查看成功、零程序激活和独立延迟对照通过。主样本确证发生非预期切走或 tab/窗变化即失败。主判据齐全且只缺连续前台观察能力、无任何已证主样本切走时，主样本可通过，连续前台字段为「未观测」。归档各正常主样本、独立切走回返负对照和辨别收据。B 交还后的导航、关闭及身份丢失另取反例，不能代替主样本。

零程序激活由实际派发边界计数。⑤段在最后一次原 native 调用处计 `tabs.update(active:true)`、创建活动标签、`windows.update(focused:true)` 等原激活/前台请求，记录原 Run 或同原 operationId、目标和调用/回执顺序。E01W/E11 主样本从检查点①贯穿首写、释放前、释放后到首次原引用/结果只读查回及检查点③，三段均须零程序调用。Web Flow 主样本运行中和交还后均不得调用程序激活用户查看，人工从 Chrome 选原标签另记。手动入口可在③后用可信「查看本次草稿」独立验证原 B 激活。E03 的独立活跃 Run 仅同 B 一次派发，零另窗聚焦、零补派。计数边界不完整时零调用未观测。负对照除首写前既有调用外，另在逐字读回后、释放前向已活动测试标签调用一次使可见状态不变的激活，并在释放到首次原查回间重复另一独立例。计数须分别增一，主判据拒绝该样本，即使事件及画面无变化。

两条官网主样本从入口手势前的基线，到原 Result 持久、一次释放、首次交还后查回及测试清理结束，贯穿观察实际 native 调用和固定站点 Content 的最终动作。以原 requestId/runId/operationId、原 A/B window/tab/document、派发序号关联 B Send 的调用及实际点击、A 程序写入及交付回填的调用与实写。已获准的 A 起始提交单独计一次。人工查看及测试清理分列。两条链 B Send 为零，Web Flow 同时要求 A 程序写入及回填为零。计数源均须交出最后受理水位，断流或归因不明标未观测。隔离对照每类实际调用一次而保持页面终值不变，原计数须捕获该调用。

**计划中的回环配置。** ④ 与原夹具 owner 计划在现有 `projects/webflow/tests/generic-product-chromium.mjs` 增加模式 `--webflow-window-draft <同候选快照目录>`。该模式及下列配置尚未实现或实跑。唯一位置参数是已审独立候选快照目录，读取该目录内固定文件 `webflow-window-draft.json`，UTF-8 严格 JSON，拒绝重复键。顶层且仅含 `schemaVersion:1`、`suite:"webflow-window-draft"`、`revision`、`candidateSha256`、`snapshot`、`observer`、`native`、`route` 和 `probes`，字段必填且拒绝未知字段。`snapshot` 含 `manifestPath/sha256`，清单逐项覆盖候选产物、Task 及其固定输入；`observer` 含 `path/sha256`，标识无暂停的固定 Chrome/AX 观察器；`native` 含 `browserPath/browserSha256/browserVersion/extensionPath/extensionId/profileMode`，其中 `profileMode` 固定 `fresh-ephemeral`，扩展目录纳入快照清单。`route` 含 `policyPath/policySha256/certSha256`，固定该 Profile 的受审回环策略及证书。应用 revision 和扩展 ID 既校验清单，也在浏览器内实际读回。配置内相对路径均解析在快照内，浏览器绝对路径必须与已审本机固定二进制一致。越界、漂移、内容摘要不符、路径身份或当前隔离能力不可证均失败关闭。所有 SHA-256 用 64 位小写十六进制并核原字节。回执记录配置自身、候选、快照、策略、观察器与浏览器摘要；不将配置摘要写进配置自身。

`probes` 必须依下表顺序给出三项，每项且仅有 `role/url/urlSha256`，按表中含尾随 `/` 的 URL 原 UTF-8 字节校验。回环生产 origin 由受审策略固定到本机 HTTPS 夹具，保留原 host/SNI 和证书验证。外域和直接地址只做专用 Profile 的隔离探测。

| role | url | urlSha256 |
|---|---|---|
| `loopback` | `https://chatgpt.com/` | `5d9354f7cb0eac0c0506ad03735ee6263a1e4ed75aa107e7852a5e26d49ecd3a` |
| `external-dns` | `https://example.com/` | `0f115db062b7c0dd030b16878c99dea5c354b49dc37b38eb8846179c7783e9d7` |
| `external-ip` | `https://1.1.1.1/` | `727685d45a1ce370acbad201a88b8862a1851d02c21523786f44e2aa63b43a11` |

进程创建前核对模式、配置和静态隔离规则。未知、拼错、尚未接线或校验失败时非零退出，浏览器启动计数为零，绝不落入通用 V1。正确分支在专属有窗 PID/Profile 激活隔离，凭同一环境的策略摘要、回环正常响应与服务端命中、两个外部目的在连接阶段拒绝的原生证明，三项探测全合格后才解锁业务用例。拒绝计数、PID/Profile、Chrome/AX ready 与水位、原生无等待标志均须关联专用套件回执；只看到探测报错或 HTTP 拒绝页不足以证明隔离。任一运行前置不足仅清理本任务资源。沿双入口手册复用两条拟稿向量及原生只读采集，V2 用独立新 candidateId、`send:false/returnMode:none`。E01W/E11 模式禁用全部 hold 和调试等待；E03 独立模式才允许受控响应 hold。各做错误模式、篡改配置／摘要、隔离失败和正确模式对照。E01W/E11 只接受这一套件的完整回执。

两入口均先用原结果和原 cleanup 证实同 Run `released / releaseCount:1` 和 B 交还，再在检查点③完成原引用查回及原 B 验证。之后的用户实际查看单独记录。独立反例须覆盖交还后原 B 导航、关闭、移窗或证据失联，保留同原结果，且零替代激活或补建。随后④按原 windowId/tabId/documentId 复验专用任务资源，只清理同例且确认仍属于该例的 B、启动页或独立回环窗口，官网 A 与共享 Profile 内其他资源由用户保留。每个测试清理回执记录同 Run、安全资源标识、尝试/ACK/复查时间及 `closed | retained | unknown`，以及保留原因、观察订阅解除、回环 server/Profile 退出。身份或关闭效果未知时保留目标，注明接手人。Authority 的一次 release 和测试是否关闭标签分别存证。

无 Run 的明确未接纳、预检停止或 start 未知项，按测试例 ID 和已有原 Request 记录同等清理，Run 字段留空并注明原因。未知动作仅清理已证独占且与该动作无关的资源，原目标或效果待核时保留。E09 取明确未接纳与 start 未知两个收据，分别核清理目标和零补派。

首写日志的逐字比较仅在可信观察端内存进行，持久化只存空值已证、精确相等布尔量、原 ID、目标代次和序号。生产/官网观察导出不含任何可反推草稿的长度、稳定 hash/HMAC、原文、候选输入或响应正文；测试固定向量在其用例文件单独可见。

首写以原 native-driver 的最终 locatorCommit 为派发证据。记录父 Locator operationId、每次实际 commit 的 dispatchId、action、scrollOnly、原 target/version/document，以及第一次 `action=fill,scrollOnly=false` 的调用与写后读回。视口外 composer 对照要求先滚动、后一次写入。另一个隔离对照在滚动后使原目标失效，证零实际写入派发。进度日志或 scrollOnly 均不能充当首写。

## D-03/E15 · 一次审批、拒绝与撤权

从原可信 CurrentTask → controlBridge → Worker Gate 执行。复验真实审阅点击、原 R、原 A/候选、安装六元组及冻结 scope（协议、任务、入口 origin/URL、规范化 args、returnMode）。原 Gate 串行事务比较当前政策/撤权和原待审行，只在该 Request 写 `v2Authorization`、原 policy epoch、许可 ID、期限及 approved 状态。settings/enabled/grants/epoch 的原值、其持久化写计数均保持原样。一次许可不可借给第二请求；既有明确持续批准单独处理。`checkAuto` 中已有单次读取逻辑，可信写、下游校验及失效仍要验证。[现行持续写入](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L520) · [可信控制](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L761)

原 Gate 以规范化冻结参数强制判别许可效果。「仅本次拟稿」只匹配 `send:false/returnMode:none`，签发固定 `draft` 许可；输入无法判定、`send:true`、旧 `approve-range` 或持续 grant 均不能转换为该许可或替代发送许可。同一原动作围栏只允许明确审核发送效果的 `send` 许可执行 Send，核对原 R、原用户轮、六元组、预览 revision、作用域、`returnMode`、当前政策和原目标。拟稿 R 永远不发 Send。发送另用独立试验，需用户另行授权及固定可信发送动作。E15 验可信动作错配、旧卡及持续 grant 伪作发送，各为零许可、handoff、Run 和 Send；隔离独立获准且守卫通过的发送正例，同原 Run/B 必须恰一实际点击、一次页面提交并读回同 Result。配对撤权反例零点击、零提交。

Worker 无法从普通 Chrome 消息证明 DOM isTrusted。可信来源沿固定编译 Side Panel。Worker 为原卡发短时挑战，绑定同真实 port、registration/host document、当前卡片 revision、原 Request/pin/scope/action。原静态按钮在同步的 isTrusted 且 navigator.userActivation.isActive 时使用仅内部可达的发送器立即提交当前挑战，不对普通 RPC、扩展脚本桥、网页和沙箱开放。Worker 用原 Ledger 串行写边界核验挑战绑定和当前卡，再消费一次并落许可；端口销毁及卡片变化使挑战作废。nonce 只代替可重放请求，不冒充浏览器手势认证。验真实点击/键盘、合成事件、普通侧栏 RPC、另一张卡、旧挑战和重复。单次记录写原 Request 的 V2 标识，以及原授权分流所需的同请求 permit ID/epoch，零持续 grant 或 policy 写入。

原可信设置读取三种状态。合法新安装的 `enabled:false, epoch:0, grants:{}` 且无撤权围栏显示「逐条审阅」，只可从原卡批准。「暂停 Web Flow」是用户主动设置的原 policy 状态，禁发两类许可，并对已接纳 Run 使尚未派发的 V2 受保护动作失效。旧关闭且无法确认来源显示「自动运行关闭 · 请确认恢复方式」，保持暂停同等保护。原设置提供「只恢复逐条审阅」，显式写入原 policy 及新 epoch，保留长期 grant 记录且继续禁用其自动派发；开启持续派发仍走原独立范围复核。旧许可不得复活。暂停已接纳原项时「当前任务」显示「已暂停 · 停止后续操作」。原派发已证或未知的效果照原回执保留，Result/释放状态按原次结账。旧产品开关的在途语义以这个可信显式暂停动作更新，本地手动入口仍用原停止链。E15/E13 对照初始安装、旧关闭、新主动暂停、各派发边界、恢复及重启，暂停先于下一动作时该动作零派发。仅本次按钮全过程零 settings/grants/epoch 写。

原持久许可成功读回后，负责撤权和定向发送的同一可信 Worker 在实际派发前同步复验原 document/许可/政策与安装 fence。失效信号同步拒绝旧 fence，最后检查与调用定向发送之间无业务 await。定向原 documentId 的 handoff 只能一次。A 的 background-ready 仍须该 document 和同一许可，再 arm/ensureRunner。只观察到许可写入或 handoff ACK 丢失时只读查原手势、许可、原交接和 arm。②与原授权/UI owner 实施，③核对状态，④取实载收据。

原 Gate 的 handoff 和 arm 是原 R 各一次的推进。交接前占用序号并读回，再由实际发送方在同一任务最后同步校验原 document/permit/安装 fence。读取失败、写后至派发前撤权零 handoff 且不释放序号重发。原 background-ready 进入同一串行 Ledger 的 arm 写路径，原行复验 permit/期限/pin/document/同步撤权代次后才占用一次 webReady。最后检查与发出写入之间无 await；写已经发出后失效时不启动 runner，追记失效并按原栅栏拒绝 claim，分别保留物理 armed 位和有效 arm。屏障在最后复验前后测撤权、到期和换代，要求失效先行时零有效 arm、ensureRunner、claim、Run、B。

原 handoff 在原 R 序号下附一次 CSPRNG 回执凭证，明文只随定向发送给原 A 的固定 Content。Ledger 只存该凭证摘要、原 document/permit/序号/session 和期限，不经任何日志或查询投影。A 的 background-ready 必须回送同一凭证；真实 Chrome sender 和原原子 arm 边界同时复核并一次核销。只有原消息已到 A 才可能提供凭证，发送意图或仅确认许可不能 arm。原 handoff ACK 丢失但原回执确证送达可正常接续；回执丢失/写入未知时按原 R 查并保留 UNKNOWN，重启只读原消费状态，零补 handoff，旧凭证不能用于新请求或新文档。

| 动作 | 真凭证及停点 |
|---|---|
| 一次批准 | 原 R 的许可 ID、期限、原 epoch、pin 和 scope；批准前零 Run/B/Send，后恰一 handoff，读原账本和重启后的 settings/grants/epoch 全值。相同 scope 的新候选在无适用持续授权时仍待审。 |
| 重复、错身份、显式拒绝 | 重复返回原安全终态或稳定重复原因，零新许可/交接/Run。错 request/pin/scope 拒绝且原行不变。显式拒绝持久绑定原 R，零许可/交接/Run/B/Send。 |
| 撤权、换代、到期、写入或读回未知 | 写前失败零许可；写后到实际 handoff 前失效零 handoff/Run/B。已跨派发边界读原账本和计数，拒绝下一受保护动作。重启不复活旧许可。 |

E13 的全局暂停用现有持续批准（匹配且已启用）基线。取消本次、精确撤权、换代、关闭双序与 ACK 丢失用隔离的一次许可，初始无适用持续 grant；另设旧持续批准对照。每例独立 R/Host，保存原设置、许可和动作差量。
**E15 固定审阅对照。** 两条独立隔离新 R 都用 0.2.3、`send:false/returnMode:none`，保持效果、站点、Task pin 和非空白字符相同。A 项的 JSON 字符串为 `" [WF-E15]\n\n leading  spaces 🕊\ntrailing "`；B 项为 `"  [WF-E15]\n leading spaces 🕊\ntrailing  "`。各以 JSON 解码后的原字符串为向量，用 UTF-8 逐字节比较冻结参数、原审阅卡全文和该 R 对应 B composer 写后读回，保留空行、首尾空格及字符序列，不 trim、归一化或跨卡缓存。每例关联浏览器会话、原 A 文档及可信提交键／序号、原 Request、读代次/卡 revision、安装六元组、许可、同一 Run 和 B 目标会话/文档。换卡、换会话和旧挑战分别尝试，错配零许可、handoff、Run 和 B；各自独立可信审批才可产生各自的拟稿，均零 Send。归档测试向量及相等判据，官网正文仍按观察器白名单处理。

E15 的取消用隔离屏障停在原许可已持久、handoff 尚未派发，真实侧栏原卡先显示同引用的「取消本次授权」。④ 从该卡做一次可信点击并读回原许可作废，再释放屏障，核对原 handoff、Run、B 和 Send 差量为零，以及长期设置写入计数原样。另制 handoff 已先派发的样本，原卡进「停止待确认」或只读查询，按已证明的原阶段记录，不能显示未派发。仅在账本注入取消不通过 UI 样本。

领取回执沿用原许可的绝对 `approvalExpiresAt`，原 Authority 依据经验证的账本记录读取该值。接纳等待及队列重试沿用该截止。以同一原接纳事务检查原 requestId、原 dispatch key、安装、权威许可代次和当前服务端时间，在首次接纳写入前复验期限。E13 在 claim 确认后、接纳写入提交前持屏障，跨原期限后释放，以原拒绝或同事务 abort 证明零 Run、槽、B 和 Worker。已写未落定的事务在可中止阶段尝试 abort；若已提交但无法证明先于到期，保留原 Run 与不确定性，封 B/Worker/脚本动作，识别并退休原项。

开放 B 创建及 Worker 启动门的充分凭证是原写事务的正向 oncomplete 由该 Authority 在同一可信时钟的原许可截止前观察，而且原许可与来源围栏仍有效。凭证绑定原事务/dispatch key/Run 和观测时间，重启后只消费这一原凭证。E13 的跨期写场景分别验 deadline 前 oncomplete、原 onabort 与零接纳、写入后跨期才收到 oncomplete。最后一例即使读到原 Run，也只有同一安全终态/退役，B、Worker、业务派发均零。领取时刻和最后写入时刻不能提供这一凭证。

原 Gate 在短串行段验原行、许可、Host、安装 pin/scope 和 dispatch key，然后传给同 Worker 内的 Broker/Authority 一个不可外部构造的单次准入凭证。只携带原身份和截止，加可同步核验的来源、权限、安装及 policy fence。Gate 在调用或等待 Authority 之前释放自己的队列。Authority 同 admission key 的 origin transaction 内凭该原凭证做最后守卫，不排队回读 Gate。只有同 Worker 的原 Chrome 生命周期监听器同步失效相应 fence，并向原活跃事务调原受限 abort。事务退出撤销 abort 句柄。Gate 先验证、事务前收到关闭、事务活跃时收到关闭三处留同序回执，存储异常不能代替 native onabort。


原 start journal 的 B/Worker 门初值为封闭。Authority 在原 oncomplete 同步记录观察时间，再将上段匹配凭证落回同一 admission key，写成功和重验之前保持封闭。进程在提交后、凭证持久化前消失时，新 Worker 以原 Run 已存在、门仍闭结算和清理原项。零 create、首次导航、Worker、业务调用。E13 故障例分别读取原已提交 Run 和缺失凭证、同 Result 与一次释放。

每条有副作用的 Fill/Send 在原 Controller 操作取得目标校验后，实际进入原 native 调用的最后一个同步执行段再校验撤权、安装、目标代次和当前时间。跨层 await 后的最后 dispatch guard 仍须验证这些原身份。撤销当次、原范围撤回、Chrome 权限变更或安装换代的信号一经观察，立即使对应 Run 的命令门失效，并经原 Authority 账本持续生效。新 Worker 遇到缺失或无法验证的代次先停。仅关闭 A 的 `none` 续跑分支持有原已启动及 close-only 证明，也须通过硬撤权检查。E13 分别在一次拟稿 Fill 前和独立已授权的 Send 前注入硬撤权，读原命令 journal、实际 native 调用计数、B 页面计数及终态。到派发前已知撤权时该动作的调用、页面差量均为零；已派发且效果不明时只查该动作原键，零补发。

准入最晚可启动期限只限形成有效接纳。已在期限内确证接纳后，原 Run 的执行截止采用原 Authority deadlineAt，并继续受原动作授权与硬撤权围栏约束。正文硬截止独立生效。隔离 E13 分别在合法接纳后、受权 Fill 前和独立获准 Send 前跨越原准入截止，在原 run deadlineAt 之前且所有动作权限有效时，只允许同次原动作一次。再以原 run deadlineAt 已过或硬撤权先到为对照，要求该动作零派发，已知未派发存原停止/超时 Result 并正常退役，已派发未知按原命令和 Run 对账。

现有沙箱只检查 Task 参数及目标。为防同一文档的用户编辑竞态，原 Controller 在安装 pin 及原业务意图核准后，将受审站点 adapter 的闭合 composer 条件带入实际目标文档的可信 locatorCommit。Web Flow 保有站点选择器与内容条件，通用提交保留原 token/唯一元素/文档及派发门，只消费固定受审条件，无外部脚本或新任意执行面。Fill 的确认条件是原 composer 唯一、空、无附件、无生成、无 IME 输入。Send 还需独立可信授权、原文逐字等于预览并核对无附件、无 IME 和当前控制可操作。条件在实际 setter/文本编辑命令或点击前同步读回，无 await；Fill 若先 focus，因 focus handler 可同步改变内容，必须再次读回。已有用户输入、内容/附件失配或输入状态无法确证时终止同一 Locator 动作，驱动区分已滚动或 focus 与实际正文写入/点击，不走通用重试。E13 在最后脚本读与 commit 前、及 Fill focus handler 内分别注入编辑、附件和组合输入变化，证用户内容保留、写入和发送零差量。已实际调用但回执未知继续按原操作对账。此要求覆盖两个入口的同一受审任务。

原站点 adapter 在最终 setter/click 前同一同步段复验固定 Task 的精确 HTTPS origin、空会话根路由及无既有用户轮，保持原 DOM、文档和目标 ID 校验。Send 许可允许的路由按已审原 B 从拟稿到本次发送前一刻的固定状态校验，任何无法证实的同文档导航或已存在会话阻断。E13 在脚本完成前置检查后改变同文档路由或插入既有用户轮，要求实际 setter、click、提交及补派零增量。

原 Authority 从已核验安装六元组、原动作及受审 Task 清单选择固定 adapter 策略，绑定原 Run、operationId、当前目标代次及实际顶层文档。固定 native driver 将该策略身份和最小受审条件带入同一 commit token；可信 Content 核对固定策略及同 token/目标再同步执行。缺失或失配关闭动作，任何调用者输入不得覆盖策略。原 driver 对终止守卫拒绝用专门终态直接结束，不回 prepare 循环。证据分别计 Chrome message dispatch、页面 guard、focus/scroll 和实际 setter/click。同版本换代、滚动后失效、focus 同步改值均验证零正文写入、零 Send、零补 commit。
可信 B Content 在实际 setter/click 前的同一同步段另验原 Run 的绝对 `deadlineAt`（使用与原 Worker 保守校准的时钟）和原 Run/文档范围的有序权限 fence。原 Worker 通过同一有序可信通道交付单调 fence 及绑定序号的 commit：原 commit 只能核销一次；断连、缺序、失配、校时不明、已知旧代次、到期或已见撤权一律拒绝。若 Fill 先 focus，setter 前复验该 fence/截止和 composer。Worker 撤权已先于实际不可逆 transport 时零该派发；消息已在途、又无法证明不可逆传输／Content 动作与撤权顺序时，记录原动作 UNKNOWN，仅读原 dispatcher、Content 和页面证据，零补派。E13 分开注入已知 stale commit、先接收撤权再到 setter／click、原 Run 截止已过和不可定序在途样本，分别计 transport、guard、setter/click 与页面差量。已知拒绝样本须证实际 setter/click 为零，UNKNOWN 样本须证同原操作零重试。

## T3 · A 关闭与原 Authority 接纳

以 Browser Worker 观察到原 Chrome 关闭事件与原 Authority 接纳提交的顺序裁决。来源由原 Ledger/Chrome 提供，接入既有来源 fence 和 Authority 接纳事务：关闭事件在事务前同步使 guard 失效；在原 Run/slot/start journal 写事务活跃时直接尝试 abort，成功回滚三项；若事务已提交且不可撤销，读原 journal 确定 Authority 先接纳。事务结束回调排队时点、物理关闭但 Worker 未收到事件的时点，以及 controllerSubmitted 都不能代替提交结果。Worker 重建或回执不明时先查原记录。保留导航与显式撤权的独立否决语义。[原接纳写入](../../../src/platform/host/controller-methods.js#L1560) · [前置 Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L449)

| E13 顺序 | 继续或停止时的回执 |
|---|---|
| 关闭先被 Worker 看到 | 分别在事务前和事务已写待提交设屏障。记录原 R 的拒绝、事务回滚或权威零接纳、slot 无该 Run、Run/B/Worker/脚本命令/Send 零差量。证据中断标 UNKNOWN。 |
| Authority 先提交 | 原 Request/registration/host document/安装一致，同原 start journal、唯一 Run/resultId 和原 slot。源 A 的 close-only 继续只看原 Authority 是否已在关闭前持久接纳执行登记，且为 `none`。不以 ACK 到达或物理 Worker 单独裁决。未有执行接纳证据时只用原槽无业务副作用地结账，已派发初始化动作沿原键对账。覆盖已接纳未建 B、首次绑定后 ACK 丢失、已起 Worker，以及执行登记已提交但 RunHost 未收到 ACK 时关闭。 |

S4 接纳后，以同一原 Authority 的一次 Worker 启动和执行登记为两个边界。原 Offscreen 用原 Run/Host/ownerEpoch/R 与原 start 回执请求唯一 Worker 启动许可；原 Run 串行写边界持久记录、核销一次并受来源关闭/撤回守卫。原 Offscreen 仅构造 sandbox 一次，返回可信 bound/worker-created 证据。关闭先于发证时零新 Worker；许可已发但未能确证创建或核销时保留未知，按 S4/S6 只对账本次启动和退休，不得声称物理创建为零。未被 Authority 持久接纳执行登记前保持业务命令关闭。加测原 start ACK 已到未取许可、许可已发而启动证明未到、启动证明已到而执行登记未提交三序。原存储层提供只供原接纳事务使用的受限 abort 及 committed/aborted 回执。

原 RunHost 扣住 `controller.execute`，原 Sandbox 的 `bound/worker-created` 只确认绑定。close-only 裁决以原 Authority 已提交的原执行接纳登记与其关闭 fence 的顺序为准。登记绑定原 R/Run、原槽、Host、ownerEpoch、一次启动凭证及撤权代次。E13 在 Authority 提交登记后、RunHost 收到 ACK 前关闭 A：对同原槽的 `none`，若读回确证原登记先提交且原 Host/权限/B 仍有效，则仅由原 Host 继续同一已登记执行；只有原命令 journal 正向确证 execute 从未派发且一次执行权仍可在原槽原子核销，才可发其首次调用，已开始则沿原执行，状态无法确证就只读及退役。ACK 丢失可读回同一原登记与原执行状态，迟到 ACK 与读回共享同一核销，零补 start、零第二 Worker、零第二 execute。原登记无提交、提交顺序未知或撤权先行时关闭业务门，按原槽无副作用结账，不把已派发效果当零。另验关闭先于登记、撤权夹在登记与 ACK 间及纯 ACK 丢失。分别取原事务提交、关闭、RunHost ACK、Worker/execute/第一条命令及清理的同身份回执。

接纳之后将 B 的创建和首次导航作为两个独立 Chrome 派发。尚无关闭前执行接纳登记时，A 关闭在创建前被观测，记 create not-dispatched，B 为零；原 tabs.create 已发、A 关闭先于 tabs.update，保留原 create 结果，记 navigation not-dispatched，退休原可确认 bootstrap；首次导航已发再观察到 A 关闭，仅读原 create/navigation journal 与实际 B/顶层文档回执并退休。三组都须证明零业务命令。未知哪个浏览器边界先发生时按原副作用停留 UNKNOWN。E13 用原 creationId 分别取 create、navigation 的双计数。

②与原 Authority owner 在真实 Broker 路由取两序原账本、Run、slot、B/create、Worker 和命令计数，③投影，④只读核对实际候选。

## S4/S6 · 原 start fence 与 Worker 退役

**逻辑接纳、存储与派发。** 原 Authority 沿两个已有入口以可信调用类型、原命名空间和原 requestId 得出单一逻辑 `admissionKey`，贯穿队列、Host 重启和整个原 Request，独立于尝试序号、dispatcher 派发键、ownerEpoch 和 `@slot`。现有存储可用不同主键分别保存该键的唯一处置、每次尝试的命令 journal、Run/Result 及槽；同一事务用唯一逻辑索引串行回查及写入。每次允许的尝试才有独立 `dispatchKey`，序号只分隔其传输及证据，溢出、回滚、复用、缺号或无法核对原处置时封闭，不归零、重命名或创另一逻辑键。原 Authority 同一事务在接纳时绑定唯一 Run、槽、start journal 和 `admitted` 处置；若能正向证明原尝试未启动，则同事务关闭该尝试、设置 `not-admitted-final` 或严格受限的 `waiting-resource` 处置。只有抢槽的确定性未启动关闭可留下同许可、同期限、一次继承凭证，供原队列下一尝试；尚未证明的 disposition 保持 UNKNOWN。暂存槽、pending/0、超时及空读都不消费、释放或更新逻辑键，已接纳的键永久对回原 Run。E09 同测旧尝试迟到／重启、等待凭证争用与序号边界，验证同 Request 最多一 Run。

Web Flow 必须在原 Worker 持久化并读回该次 `dispatchKey` 及绑定逻辑键、原 R/许可、原 Offscreen 注册/session 与起始摘要的原发送前 journal 后，才把可发 start 的凭证交给 Offscreen。原 Broker 按同一键核实际接手，在独立 journal 阶段登记接手收据；原 RunHost 发 start 之前持有原发送前凭证。旧数据无键、键与 journal 不一致或已绕过发送门时，保留未知或只凭原 Authority 唯一正向关联读回原 Run/终态，不补写可再发的键、不借可用槽恢复。E09 在预写前、预写后发送前及 legacy 不一致分别取零发送、原键与只读对账。

RunHost 仅在自己确实已发原 start、具 `reconcileAdmission` 且回复 UNKNOWN 时发原 fence 请求。真实 Broker 完成 Host 和原 R/pin/scope 验证后交给原 Authority dispatcher。仅接收方确认收到并验证该实际 start 后，在原 commandJournal 写 dispatcher-received，绑定原 registrationId/host instance/document/browser session、requestId 和规范化 start 摘要。Broker 仅写意图后未交付或接手证据不明，只读 UNKNOWN。接手记录早于实际接纳事务；后者核对同一接手记录，以同一 admission key 与 fence 串行裁决。确定拒绝写原 rejected，禁止把已知拒绝转换为未知恢复。收到 fence 时重新核对原派发键、原 Host 与原 R、无确定拒绝。Authority 在原 admission key 的原子事务返回已提交的原 Run 或证明 not-admitted 并封迟到接纳。换 Host、仅领取、最终拒绝、仅自报 UNKNOWN 均不能写 fence；无可信派发键保持只读。接纳但 start ACK 丢失时只对账/退休原项，零新 Worker 和补 start。E09 注入实际 Broker 的仅领取、复验拒绝、派发意图已存但 dispatcher 未收、dispatcher 收到尚未接纳、接纳后丢 ACK、换 Host、重复 fence；比较 journal/slot 和副作用计数。现有入口夹具在 start 之前也能通过核验，仍需收紧。[原 RunHost](../../../src/run-host.js#L84) · [原 Broker](../../../src/platform/host/broker.js#L237) · [现有夹具](../tests/chatgpt-background-ingress.test.mjs#L218)

真实 Broker 的原 dispatcher 记录绑定两个入口。Web Flow 多验原 Offscreen R、permit、scope 和安装 pin；「我的」按原可信侧栏 registration/document/session、可信手势的原手动 requestId、同一 dispatch key 和原安装 pin。原手动入口已有 RunHost 对账方法，两条各丢一次 start ACK 并交叉 Host 各拒一次。只有原 Authority 账本和原 slot 能证未接纳才写 rejected；原接纳事务已提交时，如果建 B/首导航或绑定明确失败，返回「已接纳，初始化失败」及同一安全 R/U/S 和真实退休证据，若错误通道裁剪身份，从原已认证对账读取。E09 分别复查接纳前明确拒绝、接纳后明确初始化失败、接纳后 ACK 丢失，三组都零补 start/Worker。

共享 Broker 在收发同一次 start 时由真实 Host 类型、原领取凭证或已有 Cloud/计划/安装服务凭证判定调用类型。确认是 Web Flow 的 start 必须能读取同一原 Ledger 行、permit、来源、Host、安装 pin 与 scope。缺失、不可读、同键冲突或换代时拒绝该身份进入其他 start 分支。只写原拒绝或 UNKNOWN 原因，Run/B/slot 零新增。不能由调用方填类型标签来冒充手动、Cloud 或计划，也不能以未找到 Ledger 行推断合法手动。E09 经真实 Broker 做失踪行、坏存储和不匹配 pin 的隔离例，再对照合法手动、Cloud、计划与现有安装服务沿各自凭证接纳。

**已发出但未证 dispatcher 接手。** 原 Broker 一次 start 调用在进入 dispatcher 前沿原 journal 登记身份及 digest 的待接手键。只有认证到该原调用才能申请关闭接收入口。用与 dispatcher 接手、接纳共用的原 admission key 序列化，事务核对同一原 journal、Run 和 `@slot`。若实际 dispatcher 尚未接手，在同事务封存该键禁止任何迟到接手/接纳，读回「原键已关闭、当前无此 Run 或占槽」。重启后的 dispatcher 同样先核这个终态。关闭先赢和接手先赢均用实际 Broker 重放消息传输的迟到交付夹具验证，夹具只交付一次先前拦下的原消息。若无原身份键、原 journal 不可读或提交未知，只查原事件并维持 UNKNOWN。不能从空账本单独推出未接手。RunHost 收到与自己原 pending admission 指针匹配的确证后，仅清原 `active` 和该等待器。UI 仍保留真实交接证据和原效果状态。E09 验迟到 start 被拒、旧项零补发，独立新请求在同 Host 可以走正常接纳。存储恢复前无法给出确证时，保留本地停点并走原 Host 正常销毁与恢复，复验原权威槽和同派发键后再允许新 Host 接办新请求。

上述「复验同派发键」用于已经存在该键的分支。手动尚无 Broker 键时取两种正向凭证。原可信 RunHost 可在 `client.ready` 前以原调用边界的未发送状态结束该等待，保留原 requestId 和零调用收据。发送结果仍未知时，只能在原侧栏关闭后由原 Broker/Authority 确认原注册、port、document 与 session fence 已失效，先封住该注册的迟到接收，再在与接纳共用的边界读回权威原 R/slot，确证原旧注册再也不能接纳且无旧占槽。原未知效果继续按原记录。重开同原原生窗的可信面板后重新验证绑定，恢复原参数区的新点击。E09 在 `client.ready` 前断开以及 Broker 记键前扣住原消息各跑一次；重开后迟到消息零接纳、零 B、零补派，独立新点击可接纳一次。缺注册失效或权威槽回执时继续待确认。
**已发 Worker 启动许可、未确证创建。** 恢复本地原等待器之前，在原 Authority／Offscreen 注册生命周期锁内比较并封存同一 Run/Host/document/session/ownerEpoch、启动 token 和原 start journal。原 Offscreen 可信注册必须正向确认该原 token 未进入 sandbox 构造、以同一原栅栏不可逆地使注册／token 的旧启动资格失效，并持久读回封存及零创建收据。创建先赢则沿同一原 Worker 终止凭证结账；封存先赢则原 token 的迟到命令零创建，原 Authority 才能以未创建回执退役并允许匹配的 RunHost 本地解占。旧注册无法取得正向凭证、回执丢失、没有事件或超时均保留未知，不把它们当作未创建。保留下方精确原 Host 消失的独立退役路径。E09/E13 串起发证、封存／创建竞争、旧消息迟到、释放和本地解占；证新独立请求可继续且旧项零补派。

| 退休观察 | 同一原 Run 的处理 |
|---|---|
| 退休 ACK / 正向未创建凭证 | 原 ACK 或原未创建证据绑定 runId/owner epoch。原 finish 持久化同一 Result，原 retire 验证同一 B、一次释放与交还。没有看到 Worker 事件不能断言从未创建。 |
| 退休 ACK 超时或未知 | iframe 清理不足以证明 Worker 已退休。原 finish 以 `workerRetired:false` 封命令并可存原 Result；原 slot fenced，`pending / releaseCount:0`。UI 分开显示执行/持久结果和待退役。零重发、零新 Run，未证前不交还。 |
| finish/retire ACK 丢失、超时后原 Host 消失 | 先按原 snapshot/journal 查同一 Result、retirementId、slot 与已派发效果。超时清理已关闭 port，随后不等该通道迟到 ACK，也不重发不同参数的同一次 finish。复用原 recoverControllers/loseControllerHost，在 Chrome 成功返回的完整上下文清单确证原注册所持精确 hostDocumentId 已消失后，Authority 按原事务结算同 Run，释放至多一次。原 Host 仍在或 inventory 不可读均保留 pending/0；跨会话 B 无法证其身份时用原 quarantine 路径，不能关闭猜测标签。UNKNOWN 效果保留。 |

原 RunHost/Sandbox/Authority owner 验正常 ACK、确认未创建、超时有/无后续证据。候选测试跨实际 RunHost/Broker/Authority；当前直连只证明原 Run 可以保有 Result 与 pending 槽及后来一次释放。[原清理](../../../src/scripting/sandbox/controller.js#L85) · [原门禁](../../../src/platform/host/controller-methods.js#L2134) · [现有直连测试](../../../tests/framework/k3-controller-authority.test.mjs#L1100)

**原 Offscreen 仍在的恢复。** 原 sandbox 确认终止时，将绑定原 Run/ownerEpoch/启动凭证的终止事实由原可信 Host 经独立的可信回执路径写入原退役 journal，再给正常清理返回。原 Run/Result/retirementId 一致时此证据可供原 Authority 再次读回并完成原 retire，外层 ACK 丢失不需补发 finish 或业务命令。若 sandbox 内层 ACK 丢失且原 journal 无该凭证，原生命周期可在现有 Offscreen 队列及 admission lock 内安排一次限定恢复关闭。先证明原 Result 已保存、原 Run 处于 terminal/pending、业务命令门已封、原槽只指该 Run，请求精确绑定同注册/session 的唯一原 Offscreen documentId，且该文档无并行处理的领取、运行或结账。新请求保留排队。复用原生命周期阻止后台新建或接纳至恢复查证结束。不能从「仍有唯一 Offscreen」推断就是原文档。上下文有遗漏、同域竞争、原文档身份无法验证或任务仍活跃时保留 pending/0。

仅在持有上述围栏时调用一次原 `offscreen.closeDocument`。完整 Chrome 上下文清单确证原文档消失，由原 `loseControllerHost/recoverControllers` 校验同一 Run、原注册和 slot，保存一次 release 及 B 交还或隔离回执。close 回执未知时只查原关闭意图、上下文与退休；零再关闭。退役超时、原 Host 断开或 Worker 恢复可启动原有查证，读取历史不触发副作用。E13 分别验仅丢外层 ACK、仍存活且原文档可安全关闭、仍活跃或清单失效时 pending/0、完整清单确认消失后原 Run 一次释放。各时点保留同一 Result，新 Offscreen 能否创建需另取下段的全局 fence 回执。手动可见 Host 仍由用户关闭，原文档存活且缺终止证时保留 pending，原面板正常关闭后走消失查证。

同一原关闭意图持久绑定旧 Offscreen 注册/session/document、Run、retirementId 和待确认状态。所有既有 Offscreen 创建、恢复和接纳入口都读该意图，重启恢复全局生命周期 fence。原文档的完整消失证明只可用于旧 Run 的退役和释放；对 reserved 或已派发但未确认的调用，独立的新建 fence 只在原浏览器关闭调用有权威终态，或可信平台确证该原调用的作用域严格绑定已消失的旧 documentId 且不能影响新文档时解除。无 documentId 参数的关闭若无此作用域或终态凭证，即使原文档已消失、Run 已释放，仍禁止创建新 Offscreen；独立新请求只能排队或按自身期限到期。禁止从当前无文档推断旧调用已结束，禁止补关。E13 在 close 已调用且 ACK 未知后重启并排新请求，先证旧 Run 可一次释放、新建 fence 仍挡，再用原调用权威终态或可验证旧文档限定解除 fence，证恰一新建、零补关、零旧项补派。两份证据独立归档。

原关闭意图区分可确认无调用的 prepared 和在调用前持久落的 reserved。重启仅在原意图仍为 prepared，且路径保证没有 reserved 就不可能调用时，持同生命周期锁将原意图推进一次并调用。reserved 到调用或 ACK 间断按未知，只读原意图、完整 Chrome 清单和原退役。未证原文档消失时保持 pending/0 与「结果已保存 · 关闭待确认」；消失后原 Result 可显示已释放，独立全局 fence 仍按上一段结账。E13 分别在 prepared、reserved 未调用、调用后 ACK 前中断。后两者不得补调。缺原调用终态或作用域凭证时，新建仍被挡住，即使旧 Run 已释放。

原 Host 仍存活时，从原控制通道只读原 Run/ownerEpoch/retirementId 的 release 回执。同一 Host 的 pending 指针、Run 和 retirementId 均一致且 releaseCount=1 时，原 RunHost 原子清除该次本地 active/settlement 等待，通知现有 Runner 解除对应 executionPending。其他等待器、失配或读取失败不受影响。该回执只含原安全结账身份，正文撤回不妨碍确证释放。E13 单独丢外层 ACK、保持原 Offscreen 及连接存活，读同一 Result、全局释放一次、本地解占一次，下一独立新请求沿同 Host 进入常规队列，原项零补派。同 Run 的重复回执不再解占。

原 Authority 在同一终态事务把 Worker 原执行 ownerEpoch、终态 ownerEpoch、原终止证明摘要和派生 retirementId 持久关联。后续原 release 与本地解占均核这组关联，错执行代次、错退役 ID 和重复回执为零增量。E13 丢原外层 ACK 但保持原 Host 存活，从原 Authority 读这条关联再结账。

原 Offscreen 已证消失时，原 Worker 在生命周期恢复中按 release 回执绑定原 R、原 Run/Result、原执行 Host 注册/文档、安装 pin 和明确 returnMode:none。仅能幂等结清原 Ledger 的交付元数据 `not-required` 和原关联 ID，保留 Run 终态和未知动作，不读取或披露结果正文，不冒名原 Offscreen，也无 A 回填、重走交付或新派发。站点或正文权限已收回时仍保留安全结账，读取沿 T5 另验。E13 丢内层 ACK、确证原 Offscreen 消失并重复唤醒恢复，查同一 Result、一次释放、同原 R 的 not-required、原窗合法 close-only 回看及零 A API 派发。缺同一原关联时保持原交付 UNKNOWN。

原 Offscreen 存活时的 `none` 结账与消失恢复共用原 Authority 结账投影。Result 内容验证在 Authority 内部完成，只返回 requestId/runId/resultId、原退役/释放、持久校验布尔与许可的结构化原因码；到期或撤权后无原正文、精确参数、原始异常和原结果负载。E12/E13 在正文到期及撤权后保持 Host 存活，证同 Result、一次 release、not-required 和无 A 派发。

**只用于隔离夹具的故障屏障。** 每条 E09/E13 用独立新 R/Host，原步骤先发 barrier-ready，记录候选 revision/原 R、阶段（写事务是否仍活跃或接手是否提交）和计数基线。夹具控制器凭一张 release token 只注入一次关闭/丢 ACK，再只释放一次。看门狗是就绪后至多 15 秒，运行边界已有 Run 时再取 run.deadlineAt 较早者。针对跨准入期限的样本，安排 `approvalExpiresAt < 计划放开时间 < 夹具看门狗截止`，准备时先记录三个时间点并读回原 IDB 状态。此样本以 approvalExpiresAt 触发原保护，夹具无权延长原许可或 Run 期限。超时只解绑本例 hold 和结束测试。未命中指定边界或序列丢失记 UNKNOWN。清理仅本例已证拥有的资源，原 Run/Result 和账本保留。

E13「已写待提交」在原 IndexedDB 事务回调返回前、同一事务仍实际保活时记录 barrier-ready（事务/原 R／已写字段、尚无提交）。隔离控制器关闭原 A 一次，等待同一 Worker 的 native onRemoved 收据并尝试 abort，确认同一事务 onabort 后解除本例 hold，最后读原三个对象的零提交。释放 timeout 不再注入；事务已 oncomplete、Worker 未见事件、没有原 onabort 或不能关联原事务，均不能计作该分支通过，保留原状态。

故障屏障只由原隔离测试入口注入现有生命周期依赖，固定日常 Developer 和官网构建中不注册屏障 handler、测试 port 或回执凭证。命中时再核专用隔离候选、原测试进程/profile 指纹和本例 R。E16 的丢通知、续签延迟与渲染暂停同样只注入已核的隔离连接及侧栏渲染目标，观察端单独存活。任何一个身份不符停在注入前。E09/E13/E16 留同版依赖和打包入口检查，并从网页、沙箱、普通侧栏 RPC 和 Developer 模拟各试同一测试能力，拒绝且零屏障、事务 hold、渲染暂停、Run 和业务写入。

## T5 · 历史 scope 与原 Run 对账

原可信 Host 在服务端基于真实当前来源和读权限得出查询 scope，先筛允许范围再读 Run。省略 source 不扩大到所有账本。网页同 URL 新 document 不获得旧原文档权限；可信历史仅在独立核实原来源或合法 close-only、原 Host、原安装、现站点权限及原审批后允许展开。关闭 A 的例外限原已启且独立结算 none。旧无 Host 行不得按时间或 Request ID 推断原 Run。

**原 Authority 的所有快照出口。** 在原接纳事务记录受信调用类型，以已核准入凭证将 Web Flow Run 不可变地关联原 Trigger Ledger Request、原执行 Host 注册/文档/session 与安装 pin。归属由 Broker/Authority 真实路由和原记录给出，Task ID、参数和由调用方填写的来源字段均无权标记。对历史数据，可用原账本与原 Host 准入凭证证明归属的行沿该规则。归属缺失或冲突的行只保留经授权的安全状态，正文不发。对 `snapshotControllerRun({runId})`、`{requestId}`、`{}` 共用 Authority 投影。定向调用的主行及附带列表均限该原项，遍历列表时每行同样校验。`run`、`runs`、`results`、下载回执及 slot/拒绝信息在返回前一并重构，禁止在旁字段泄漏失权目标、URL、参数或正文。共享 slot 只报不可辨认的占用状态。

确认归属为 Web Flow 的 Run，在通用快照向「我的」和其他侧栏消费者只出本读者有权的安全状态。需要完整正文时，由原可信 Web Flow 历史以原引用和真实授权行走同一 Authority 投影，正文权利受下表及租期约束。原执行 Host 可按精确原 Run 在机器结账路径取所需的终态、原 Result 和退役凭证。真实 Host 注册/document/原 runId 与预期原 owner epoch 必须一致，不接列表和任意 requestId，不将机器回执供侧栏读取。正常脚本及参数继续由原 start claim 提供。已确认属手动的 Result 沿原 Source、namespace 及 Authority 权限合同，保留「我的」常规读取。测试用同 Task 同 pin 并存的手动和 Web Flow Run，批量及单项遍历三种入口和原历史；另验无来源的旧行、另一窗、同 URL 新文档、到期、安装换代、撤权、scope 改变及合法手动读取。每例核对整个响应及可见 UI，无正文借道。

**close-only 的读取者。** 审批卡明确允许本次已启动的 none 在关闭 A 标签后，从原 A 窗内可信历史查原项。服务端按原 R 持久的窗口与 session/placement 证明、原冻结 scope 和原已启动/close-only 证据，认证当前读取者是同扩展有效注册、同浏览器会话且 Chrome 独立确认仍属于原普通窗口的真实 Side Panel。正常关闭再重开该窗侧栏可以用新 Host 读原行，原执行 Host 仍绑定原 Run。原窗已关、incarnation 改变、窗口连续性未知或无法取得唯一 context 的，拒绝该例外；新同 URL 文档 Content、另一窗的真实侧栏与仅持引用者均不能从该例外获权。列表、直接引用与展开共用此准入；换窗或精确 scope 失效均按失权。

| 响应 | 服务端字段和 UI 行为 |
|---|---|
| 默认列表/诊断 | 可访问引用、时间、taskId/version、已核执行/持久/交付/释放、已证 Run/Result ID、安全原因码。来源仅受权别名。Content 只取原同文档同 R 的状态。 |
| 获准单项展开 | 可信 UI 按原引用选单行；服务端复验原范围、当前期限、原 Host 和安装，按原 Run/Result 定位 Durable Result，只构造受权结果及必要受权会话引用。候选/参数只在单独的原待审入口披露。 |
| 部分或整体失权 | 每行在批次最后复验。仍能验证当前读取权及原 scope，只失正文权限时，至多保留该读者获准的引用、受限态和通用原因。精确 scope 改变或比较器无法验证则从产品的所有出口整行移除，已有正文、引用和缓存按失权收回。不得保留 scope/candidate、正文、参数、原始错误、URL 查询、凭证或 B 草稿审阅材料。 |

UI 绑定 `{requestId, source/document, scopeRevision, policyRevision, expiresAt, readGeneration}`。失权通知、范围切换、安装变化、到期、读回核验失败或连接失去时，立即作废相应 generation 并收回正文、展开状态和缓存；到期按本地已知期限收回，不等轮询。恢复前台/连接时先收回，重验后可再展开，拦截旧代次迟到响应。焦点回原引用或历史标题。历史正文期限与一次启动许可分开，单次审批的正文展期至多到原 Request expiresAt；永久/持续权限沿原期限、epoch 与精确 scope。原 Result 保存沿 Authority，手动及旧数据沿其原合同。E12/E16 取多条同源、同 URL 新 doc、旧无 Host、到期/撤权/scope 变、批末失权与迟到响应的原 JSON 和 UI。②持有历史服务，③与原可信 UI owner 持有通知、投影和焦点，④取实载。[现有服务](../../../src/page-events/web-task-ingress.js#L502) · [现有 UI](../trusted/CurrentTask.tsx)

**服务端响应与撤权顺序。** 正文响应和失效通知使用原可信 Host 同一有序 port。服务端最后一次同步核验与发送共用授权读取边界，按同一连接单调 readSequence 排序，携带该行权威 policy/scope 代次。UI 接收时在同一同步 reducer 核对本地读取代次及期限，只接受当前连续序号；渲染提交再次核验待呈现状态，不能让异步详情回调复活先前已作废代次。若先收到失效，旧响应不入 DOM；若获准响应先按合法顺序提交，允许在新失效尚未送达前显示，收到该事件立即收回 DOM/缓存/展开及焦点。已知本地切换和到期优先，不等 port。批末复验前、复验后但渲染前、已展开后三时点都验；连接断开、乱序、丢序号、重连先收回再重新授权。不得把信号仍在途推断为屏幕已清空。

原可信服务签发的可见租期以服务端绝对 `leaseExpiresAt = min(服务端签发时刻 + 5 秒, 原正文截止)` 为上限，并签带原硬截止、同 scope/读代次、连接序号。客户端用同连接的保守时钟校准换算，选择最早可能到期的单调时钟时点作为失效点。校准不明时收回正文。收到续签只更新元数据，不从到达时间重新起计。上一租期已经到期、同 scope/代次已作废、连接重置或收到的截止已到时，拒绝续签，要再次展开必须走新受权读取。失效投递失败立即关原 port。任何事务或 UI commit 再核期限，无法调度到清除回调的时段不声称屏幕已清空。用可测非零校准误差与迟到续签分别证不会延长客户端显示。

每次续签都在原 Authority 复用首次正文披露的当前读取围栏。复核实际读者及原来源或 close-only、当前站点/安装/审批、scope 和原期限，并在同一有序 port 的最终 fence 与发送之间同步检查这些代次。缓存的授予不能签新租期。测试保持 port 在线，在服务端即将续签前注入撤权、安装换代及 scope 切换，采新签发次数为零，原已签截止不变。重连按新授权读取且无旧代次复活。

原可信待审卡的全文、候选、精确参数及预览缓存同样采用这套服务端复验、有序 port、原截止、当前读代次和保守租期。截止取原待审权限更早者，原卡 revision 变化、切文档、撤权、批准/拒绝后清除原展开和缓存。只保留安全回执，未经新读回不再显示。E15/E16 保持卡片打开，切换原文档或撤权并丢最后失效帧，再投递旧代次响应，要求原租期到点时敏感字段从当前卡、DOM 和内存缓存撤回，迟到响应不能恢复显示或可批准。


E16 以正常可调度渲染、丢最后失效帧并停止续签、过期后迟到续签、侧栏仍可见但渲染线程暂停跨截止分别验证。用不暂停的观察端保存服务端截止、最后一帧正文时间、能确定时的第一帧空白、恢复后首个可独立观察的帧与 DOM/缓存/readGeneration 状态。渲染正常时按上述最早可能截止失效，实际首次空白帧及其偏差以观察结果记账。线程被冻结时，清理任务在恢复时阻止下一次受控渲染提交并清空旧缓存，再验恢复首帧是否为空。平台无法证旧合成帧何时消失、或恢复首帧缺失时，屏幕收回上界标「未观测」。如恢复首帧可观察且仍有旧正文，记失败。服务端从截止停止发正文、恢复后 UI 不复活旧授权与屏幕画面收回分别验，5 秒只限定受控显示租期。

正常可调度 E16 的唯一计时基准是服务端原租期截止，在独立观察端换算成单调时间区间。预检须证时钟校准误差加帧采样间隔的总上界至多 100 ms。最早可确定在截止之后的采样帧必须无正文，有正文即失败。观察到截止上界加预检误差仍无可判定帧，或误差超过 100 ms，则标未观测。应用不得把采集误差用作额外显示时间。暂停样本仍以上一段的恢复首帧单独判定。

E16 冻结判据要求服务端停止披露有证、正常可调度收回通过、暂停样本有最后可见帧和恢复首帧且该恢复首帧无正文，另证旧缓存或迟到响应不能复活权限。恢复首帧或最后可见帧缺采样就保留该阻塞，恢复首帧仍含正文则失败。其余条件都证实且仅缺「冻结线程期间旧合成帧何时消失」，可把准确消失时点标「未观测」并结账，不声称暂停时存在固定的屏幕时限。

E16 以同一呈现帧源关联该原目标的恢复标记，读原窗/文档、恢复前后源帧序和连续水位，确认无缺号、丢帧和目标更换。观察端截图序号不足以证明首帧。隔离样本让恢复第一帧保留测试正文、下一帧清空，完整捕获应判失败，特意漏掉第一帧应判未观测。完整捕获的原绑定首帧为空且其余判据齐全才通过。采集器无此级证据时保存未观测停点。

E16 的独立观察端把真实 Chrome 窗口、同应用 PID／AX 窗、原 SIDE_PANEL documentId、其屏幕范围和正文 ROI 单独绑定。校准时用固定无敏感测试正文比对有正文、真空白、窗口遮挡和缓存帧四类。验收帧必须是原窗未遮挡、侧栏仍可见且像素帧时间／帧序可证为新，观察端同时保存单调时间及目标可见性。目标丢失、遮挡、超龄或帧序不明均未观测。恢复后首帧取同一原绑定的第一张可证明为新且未遮挡的帧，若中间缺采样以致无法证明它为首帧则保留阻塞。只存时间和判定结果，完整正文及可复原像素不入回执。

**用户可见期限与回看。** 一次许可正文的硬截止用原 Request.expiresAt，即候选持久准入后最多 10 分钟；若该原行期限更早使用更早值。批准前卡片显示真实截止及剩余时长。撤销/范围改变可提前终止。期限内完成且仍受权可展开；若完成晚于期限，原引用仍按安全白名单显示执行状态与可见的原 Run/Result 关联，正文显示「本次查看期限已过」，原 Durable Result 按原策略保留。不得自动延长。E12 从批准前复制引用开始，完成后重开可信侧栏，在同源两条以上记录用该引用命中原项并展开同一 Result，全程零新 Run；另测临近到期批准、期内完成、超期完成。

稳定引用有效期沿原 Trigger Ledger 的固定候选行保留方式：只要原事件候选账本仍保留、当前来源仍允许读安全状态，就能查同一引用。固定 V2 候选行同时承担原防重墓碑，不按七天淘汰普通行的规则删除，正文的 10 分钟上限不变。若原记录已按原官方数据清理策略消失，或该引用/来源不获准，统一显示「此请求已不可查询」，无身份/正文泄露，无还原或重跑；若用户对仍可访问的记录仅失去正文权限，保留安全状态及真实原因。管理员或旧数据的保留行为与本次稳定引用无关。

原 Trigger Ledger 在拒绝、未运行到期、撤权及正文硬截止，以原行事务清除候选全文、精确参数、原 scope 内容和已无用途的审批凭证，原防重和结账所需安全关联沿原策略保留。仍在途的隔离执行仅保留原 Authority 结账必需字段。启动恢复先完成已到期和已失权行的清理，再对外服务，各读取出口独立以当前权限阻止披露。E15/E16 分别在拒绝、超时、撤权后重启，只读检查原存储字段、原引用权限和零重放。

清原 scope 后，原行的最小保留集为受信来源定位、原 R/Run/Result 的安全结账关联、合法 close-only 权威标记、防重与必要时间戳，以及由原冻结 scope 派生的当前权限比较器。比较器只保留规范版本、服务端密钥代次和固定域分离、绑定原 R 的 HMAC-SHA-256；协议、Task/安装、入口 origin/URL、规范化 args（字符串精确 UTF-8）和 returnMode 用原冻结编码计算，删除原文且不可恢复。密钥仅原可信服务持有，摘要不进入 UI、诊断或普通快照，无可任意试值的公开入口。现权威服务只能用独立核准的当前精确 scope 以同一规范比较，再复验原来源／同窗 close-only、站点、安装、期限及现政策纪律。精确 scope 任一改变，或当前精确 scope、规范、密钥代次无法验证时，原行从列表、直接引用、单项、全量快照、旁字段、下载、历史与诊断等所有产品投影去除。产品端不给该引用的个案安全回执，统一显示不可查询；机器退役可用原绑定在内部分流结账。正文已到期而同 scope 的安全查询仍受权时才保留安全状态。E12/E16 验同 scope 原窗重开、另一窗、到期、撤权、重启、单字段 scope 改变以及缺比较器／密钥／现 scope，从每个原出口检查无身份、状态或正文泄露，无新 Run，并保留合法手动 Result 的原权限读回。

### 两条入口的凭证关联

保留 `requestId/runId/resultId`、原认证 Host 和安装 `{taskId,version,manifestHash,sourceHash,installationId,generation}`。源码哈希从已装 manifest/program 与 Authority saved revision/contentHash 交叉验证。按原 Run 的 pin/安装授权和原 Result 主键关联；禁止以 taskId/version、时间或 URL 代替。可见诊断遵守前述白名单，完整六元组从原可信安装与运行证据核对。

「我的」读可信运行点击分配的原 Request、精确安装、start 和 `snapshotControllerRun({runId})`，以 Run.resultId 与 Result.runId 连接。无 Run 时用原手动引用查询 S4/S6 的权威状态。实载验 `draft-prepared/readbackConfirmed`、B 逐字、零 Send 和释放。Web Flow 按候选安全引用找原 Request，经其原 Offscreen Host、pin 和同一 Run 定位原 Durable Result，查 `completed / not-required / released`。12 月 1 日旧链 `9631f561-bb94-43a6-bdfe-b2e090fa61b4 → 8a1ed67c-7d35-4fe6-9be6-e86e944a056e → 1d84c472-44f4-4530-b199-a5b9e414e6ac` 只证明一次 B、一次 fill 派发 `No tab with id`、零 Send 和原槽释放。原 fill 实效及 B 失联原因未知。禁止重放。另两笔 12 月 1 日的官网 `send:true/returnMode:none` 原 Result 只作历史开发证据，归其原候选，不是本版两条拟稿主链。[原字段与证据环境](../docs/execution-plan.zh-CN.md)

两入口各加同版本、同源哈希重新安装但 installationId 或 generation 不同的对照，原旧执行许可/旧 pin 不可借给新安装，旧结果的读取按原权限及本次历史白名单决策。

## 六段执行表

2026-12-03 现场沿用原 `dist/development`。此前真实侧栏曾读回 GrayDove Developer 2.0.6、扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、0.2.3 参数入口和已应用 revision `7749859d0274508af43d129c49d9809c472bf8cd8b6fd68bbf4081a65e834813`。后续④的 2.0.7 只读预检中 Worker 已连接，Worker／服务／磁盘同 revision `349c8c7ae817f50e818c87c129f6d292164aed7d71683bcc17dd2afde6d9f86a`，侧栏自身已应用 revision 仍未读到。最新已见的 Task 就绪诊断是已启用 0.2.3 / generation 5，`E_BUILTIN_VERSION_UNAVAILABLE`、整体 `not-ready`。精确 Task 诊断正在复查，Browser/Task Authority 或内置目录 owner 联同①核验精确安装与原发行校验；恢复条件是在原目录／受信诊断读回该精确六元组与 `ready`，④再走原入口。

并行 owner 已推进 `main` 到 `855b44265`，本稿只读核对时 HEAD 已为其后续 `597ea8b76`，同一 PID 91575 监听 43119/43120。Git、监听和既有 production 静态产物均不代表当前侧栏或官网实载。④ 的 Ego 对 `chatgpt.com` 和 `example.com` 最新均在登录前报 `ERR_PROXY_CONNECTION_FAILED`；同机经系统配置的 HTTP 代理只读对照返回 200，未证明 Ego 路径恢复。官网登录未知，Ego／网络 owner 恢复原路后由④确认两站可达并核对官网已登录，再按本候选复跑。没有新实载链，未产生新的官网 Request/Run/Result 或清理回执。两条主样本保持阻塞，继续守护原 watcher。原 54 项及另 4 项定向检查、离线持续批准、0.2.3 自有回环与 12 月 1 日实载归各自原环境。R13 此次只固定设计与判据。[原执行计划与现场记录](../docs/execution-plan.zh-CN.md#-ego-实载预检与原请求对账2026-12-03)

**同一候选归档。** 候选清单固定本文件 SHA-256、全体生产相关源码路径与字节摘要（含工作树未提交版本、构建依赖锁和 Task 包）、指定开发 revision、扩展 ID 和观察器 SHA-256。两条官网主链必须实际读回该组相同身份并分别保存真实安装六元组及原回执。隔离回环与故障屏障可以有独立构建、扩展 ID/Profile 和安装 ID/generation，清单逐一登记派生构建指纹、来源摘要及明确测试专用输入和注入差异，保持与主链相同的生产运行路径。未登记、关联源码漂移、官网主链 revision 不同均不能用于本次冻结。纯夹具或脱离候选的历史收据仅作对照。④ 先核该清单，再取新实载。

④ 在 A 提交前、手动「运行任务」前及官网「仅本次拟稿」点击前分别读回同原侧栏及 Worker 的应用 revision。任一不一致或连接证据丢失时，保留原参数区或待审卡、原引用和观察到的 revision，只读已经派发的动作，零旧卡批准和跨版结账。待实际应用与完整固定候选一致后再用独立获准新样本。隔离对照在 A 已提交且待审时切 revision，验零批准、handoff 和 Run。现有 watcher 继续由原 owner 管理。

实际见证 A 原轮及执行 B 末次 locatorCommit 的固定 Content 也各自提供编译标记，由 Worker 从实际 sender/目标文档复验，并与侧栏、Worker 和连续应用代次一起关联原 Request、准入、首写、持久结果、一次释放及首次查回。停更期间保留的旧 Content 三元组即使文档不变也只能按旧状态观察，不能出新可审阅标记或签许可。隔离对照保留旧 A，仅更新侧栏与 Worker，另验批准后切 revision 又切回。首尾相同但中间代次变更或无覆盖都只读对账原项，收据不能用于冻结。

| 段 | 「我的」已有回执与下一操作 | Web Flow 已有回执与下一操作 | 补证 owner |
|---|---|---|---|
| 1. 接收解析 | ④ 已读过 0.2.3 参数入口，① 在夹具读回包含空行与首尾空格的参数。由④在非 ChatGPT 调试窗读回新实载参数和同次引用。 | Node 覆盖本轮 V2 固定接收及解析，Developer 模拟独立。④ 待官网可访问、已登录且当次 A 提交获明确授权后，核原可信提交键/序号，以及 180 秒内观察与持久接受两份时点。E15 验迟到、不完整、歧义和零审批、Run、B。 | ①输入、②接收、③投影、④实载。 |
| 2. 唯一匹配 | 历史已见 0.2.3 参数入口。最新确证诊断 `E_BUILTIN_VERSION_UNAVAILABLE`，待原目录与 Task Authority 核回同一精确安装 `ready`，再取手动 saved pin。 | 固定 matcher 与模拟已有夹具。待同一精确安装和官网恢复，以新原 Request 核原安装六元组及同 Run pin，另验无匹配／多匹配及零审批、Run、B。 | ①Task、原 Browser/Task Authority 或内置目录、②匹配、③投影、④取证。 |
| 3. 授权 | 原可信运行按钮及安装/站点许可已有源码与夹具边界。取一次实际点击、原请求和 Chrome 权限。 | 原夹具批准前零运行，现 V2 控件写持续 grant。实载未见可信「仅本次」则停待审。E15 对照拒绝、重复、取消、仅本次、过期、撤权、换代和独立新候选仍待审，原 settings/grants/epoch 数值及写入计数原样。 | ②和原 Gate/可信侧栏 owner；③回执；④实载。 |
| 4. 准入与 B 绑定 | ①夹具提供 B 身份。待无暂停预检、可信调试窗绑定和原 B 创建／首导航／首绑。E09 取原 Broker、无 Run 引用重开、start ACK 丢失。 | 离线持续批准一次 Run/B。E09/E13 验原 dispatcher、逻辑接纳与派发键、未接手本地解占、启动许可封存、原截止、A 关闭双序及登记提交至 ACK 间关闭、建 B 与首导航之间关 A。④ 从同一真实原 A 窗取原 B 后台及正向放置证据。 | 原 Authority、Controller、Broker、RunHost owner，②接入、③投影、④原生。 |
| 5. 执行 | ① Ego 自有夹具拟稿逐字且零提交。另一夹具 Run 单次 Send 并读完整回答。待 E01W/E03/E11 预检、官网原 B 空读、首写、逐字读回、三个检查点与零激活收据。 | 离线拟稿通过。待新官网原动作、零 B Send、零 A 回填、主样本全程至首次原查回零程序激活。独立隔离例验 Fill／Send 前撤权、Content 的 stale commit 和到期拒绝。12 月 1 日旧未知只查原项。 | ①原 Task、Controller 派发与固定 Content owner、④原生。 |
| 6. 持久结果与交付 | 夹具 Result 已持久且释放。待新实载 `snapshotControllerRun` 联读原三 ID、一次释放、交还后原 B 预查看，之后独立验证选原 B。原 B 失效反例另取。 | 离线持续批准为 completed/verified/not-required/released。待新官网同原三 ID、零回填、一次释放和原 B 预查看。E09/E13 各证同 Result、pending/0、旧 Run 退休与新 Offscreen fence。E12/E16 验同引用、各出口收回和合法手动仍可读。 | 原 Authority/RunHost/Sandbox 生命周期、②原服务端、③可信投影、④取证。 |

④ 独占共享 Ego、官网登录和原生 UI。读实际侧栏/Worker/磁盘 revision 与唯一开发服务状态，复跑 E01W/E03/E11 无暂停预检后再取真实入口。手动用例等官网可达且读回精确安装，V2 还需原 Gate 与可信侧栏具备同版单次审批，当次 A 提交需明确授权。已派发效果未知的旧项保持只读。①、②、③及各原框架 owner 维护各自文件；当前评审对话写候选、复评和证据整合。两条新入口各保存原 Request、Run、Result 与原 cleanup 的安全引用，以及同一候选的构建、观察身份和关联证明。

**④ 本版实载顺序。** 先取清单、原目录 Task `ready`、官网与对照站可达／官网登录、无暂停预检回执，再从非 ChatGPT 的专属原生窗经「我的」取同次拟稿、交还后原 B 检查和原结果。若原 Run 开始回执丢失，用原引用重开只读，依原手动开始或 Authority deadlineAt 加 30 秒结束观察。随后从已核可达、已登录的官网 A 开始。在明确获准后仅提交一次，以原提交后 180 秒内观察且同截止前已由 Worker 持久接受的唯一原轮见证进入待审。现候选只提供持续授权则固定停待审。仅本次已批准时，没有原 start 截止则用实际 approvalExpiresAt 加 30 秒结束观察；已知原 start/Run 则用其 deadlineAt 加 30 秒。保持原 B 至交还后的预查看和首次查回；失效反例另跑。两个准入观察期限只决定证据采集，旧项保持只读，零补派。官网遇代理或登录墙时记录最早停点、缺证、接手人与恢复条件。只有四位同候选各至少 95 且全部实施阻塞关闭，两条新原链实证及清理齐全时才冻结。

## 独立评审

回报全文 SHA-256、逐维度分数、逐项扣分及严重度、复核路径和仍开放的实施阻塞。设计分评估合同是否具体、可实现、可判定；实施证据单列。同一轮不读取其他评审分数。

| 角色 | 固定维度 |
|---|---|
| 产品 | 操作与用户意图 30；范围、优先级和决策 25；异常与恢复 20；可验收性与证据 25 |
| Browser/Controller 架构 | 真实链与 owner 30；身份及安装绑定 25；执行/回执/失败生命周期 30；复用与证据边界 15 |
| 信任与授权 | 来源/身份 25；审批、撤权与冻结范围 30；未知、重放、结果权限 30；诊断与夹具隔离 15 |
| Ego UI 验收 | 前置/操作/可见与证据 30；身份及成功/失败覆盖 30；环境区分与可复现 25；停损及并行保护 15 |
