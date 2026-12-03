# WF-20261203-R17 · Web Flow 双入口评审候选

本合同适用于 OpenDesk Browser 持续开发阶段的「我的」和固定 Web Flow V2，修订 [R4 对应决策](../docs/product-contract.zh-CN.md#决策与取舍)。复用原 Authority、Controller、RunHost、Trigger Ledger 与 Durable Result。冻结范围为本合同两条拟稿入口、本文指定的三组关键验证和两条新官网主链，主样本均为 `send:false`，Web Flow 为 `returnMode:none`。Send、持续 grant 等对照仅在各自原授权及指定隔离范围内执行。正式发布、旧回填复验、全矩阵和运行表现评分延期。四位独立设计评审对同一固定原件各至少 95 分是设计门槛。冻结还须由同候选实证关闭全部实施阻塞、对齐六段表并交齐两条新官网原 Request/Run/Result 及清理回执。缺任一项保持未冻结，逐项登记停止点、缺证、owner 与恢复条件。

## 用户操作

「仅本次拟稿」的审阅卡显示「最晚可启动」与「服务端正文回看截止」。前者在批准前显示原请求期限上界并提示从可信点击起最多 120 秒，批准读回后显示实际 `approvalExpiresAt`。后者显示服务端停止披露的实际硬截止。撤权可提前终止权限，暂停渲染时旧画面可能残留，恢复首帧须已遮蔽。E15 比较两个截止与剩余量，在启动截止后验零接纳，并在合法正文窗口内查已完成原 Result。已无正文权但安全状态仍获准时，另显示实际状态查询截止，见 T5。

原审批卡直接提供「查看本次拟稿」，展开同候选 revision 冻结的全文及空白、安装名称／taskId／版本、确定的 B 目标与本次站点范围，旁边保留效果、期限与原请求引用。只在原可信面板同一授权响应内渲染，保留首尾空格和空行，不记诊断日志。正文、身份或 revision 无法读回时说明原因、禁用批准，原轮改变使旧按钮和挑战同时失效。「仅本次拟稿」确认前可读到完整冻结参数，批准和实际 B Fill 使用同 revision 的原参数。E15 对读效果相同而正文及空白不同的两条审阅卡、各自实际写入与旧卡零许可/Run 的反例。 若原轮、安装和卡 revision 仍有效，只是正文租期到点或连接曾断，原卡显示「审阅内容已收回 · 重新查看本次拟稿」，保持批准禁用。用户点原卡重读后以新读代次取得同 revision 的完整预览和新挑战，才恢复批准。原审阅硬截止已到或原身份已失效时保留停点。E15 丢最后续签，验旧正文收回、旧点击零许可和零交接、同卡受权重读后恰一许可。 预览读代次与租期绑定原挑战。客户端和 Gate 分别按可信截止拒绝旧挑战，原卡失效后鼠标和键盘均不可批准。

1. **「我的」拟稿。** 用户用 Chrome 原生入口开一个普通独立调试窗，在该窗非 ChatGPT 启动页打开「我的 → 已安装任务 → ChatGPT 新对话 → 参数与运行」。核对 0.2.3 及「将新建独立网页」，只运行一次 `send:false`。按原运行引用读回同一个 Run 和 Result，证明 B 草稿逐字一致、零发送，B 交还后仍可复查。
2. **Web Flow。** ④ 按下文固定模板准备官网 A 提交，用户明确授权后只提交一次。固定 Content 与生产 Worker 见证真实原轮、对照完整 V2 围栏，按原行占键、唯一匹配和最终复验后开放待审卡。原侧栏「运行与授权 → 当前任务」显示原卡、效果、期限与请求引用。使用说明、空态与卡片沿同入口。官网主样本提交前只读原设置，确认为该输入无适用持续 grant；有匹配时仅走另立的持续分流对照，保留原设置。
3. **查回。** 「当前任务」在原 Request 持久化且当前来源可读时显示可直接复制的稳定「请求引用」，旁边可进入「查询原请求」。收据无需记录聊天内容。侧栏重开后，在原安全状态读取授权有效时按引用从可信历史选中原项。正文另有权时可点「查看完整结果」。手动从「我的」原运行结果入口查原 Run。用原 deadlineAt 判定运行中，至原截止加 30 秒仍无证据就标未观测；有已派发未知效果时显示 UNKNOWN，只查原项。

「我的」在原 Authority 持久读回最小开始收据后显示可复制请求引用。有收据、尚无 Run 时，关闭侧栏并在同一原普通窗重开，可从 S4/S6 的原收据及原 Broker/Authority 只读对账。同原六元组、当前手动读权、同窗 incarnation 和唯一可信侧栏身份均须复验。原注册只供对账。「未启动」须有未发送或未接纳的权威回执；缺证显示「启动待确认 · 查询原请求」，Run/Result 尚未关联留空。迟到原 Run 只联读原 Result。无权或错窗显示「此请求已不可查询」。

首轮审批卡显示「仅本次拟稿」「B 只拟稿，不发送」「A 不回填」及可读正文截止，旁边有「拒绝本次」。回执保留原引用：「已拒绝 · 未运行」「批准已失效 · 未派发」须有原账本确证，提供查看原因；重复显示「本次已处理」，指回原项；已有派发但效果未知显示「动作可能已经发生 · 查原请求」，只留查询或原停止。截止加 30 秒后「查询原请求」按原证据显示「截止后未取得回执」及最后已证阶段，或「已派发，结果未知」及已证的动作类型，均只读。

Web Flow「当前任务」收到原 `completed + draft-prepared/readbackConfirmed + not-required + released` 时，显示「B 草稿已准备 · 未发送 · A 未回填」「资源已释放」及「查询原请求」。仅原 Run 正在运行、持原槽、未启动退役且原 B 当前有效时提供「查看执行页面」。转为 pending/0 即隐藏按钮，在途操作只按原键对账。E03 用独立活跃 Run 验证这一转换。已释放的 Result 与历史查回只读。已证交还且目标当前可验证时按 D-02 给出手动辨认线索；目标已失效或线索不可唯一定位时显示对应停点。Result 已保存而退役未证时显示「结果已保存 · 等待退役确认」，仅在同原写后读回已证时补「B 草稿已准备 · 未发送」。

E03 复用 D-02 的最后激活门。最后一次异步查询确认原 R/Run、运行槽、retirementEpoch 和原 B 的 windowId/tabId/documentId。唯一 `tabs.update` 前在同一同步段核对观察代次和已知槽、退役、放置失效；原槽待退役或已知移窗均零调用。调用后才发现变化或无法定序时按同原 operationId 查证。E03 分别在最后异步校验和原调用后注入退役或移窗，对账零调用及已调用只读。

授权、交接与执行分别投影。许可持久读回后显示「本次已授权」，以原许可和有效期为据。原定向调用发生后显示「已发出交接」，同一原 A 的 background-ready 核销原因果凭证后显示「原页面已收到交接」。实际执行是否开始由原 Authority 与原 Run 裁决。权威确证无接纳才附「未启动运行」。交接、接纳或动作有一项未证时，按未知环节显示「交接送达待确认」「运行状态未知」或「动作可能已经发生」，附「查询原请求」及最后已证事实。验收同表记录原许可、派发、接收、接纳与动作的独立键和回执，核 Run/B/Send 增量。

| 最早停止点 | 可信使用者看到的状态与动作 |
|---|---|
| 回复还在流式输出或当前轮候选未完整 | 「等待本轮回复完成」。到原观察期限仍未完成，显示「本轮指令不完整 · 查看本次诊断」，提示回原 A 检查围栏。 |
| 同一轮多个完整围栏、无法唯一见证原轮，或固定向量核验失败 | 「本轮指令有歧义」或「本轮固定向量不符 · 查看本次诊断」，保留原轮安全停点；固定向量场景区分 A 输入、助手回复和产品推进。 |
| 唯一候选无已启、已审核的匹配 | 「没有可用的已安装任务」，从原安装管理查看候选 taskId 的可见状态。 |
| 安装身份冲突或多匹配 | 「无法确认唯一安装」，从原安装管理核对版本与状态，保留匹配失败原因。 |
| 已持久待审、尚无许可 | 「拒绝本次」只作废该原请求，返回「已拒绝 · 未运行」。 |
| 从未批准的候选跨过原审阅截止 | 原卡禁用批准并显示「审阅已到期 · 未运行」，保留有权读取的原引用。用仍开着的旧卡再点、关闭重开各一次，许可、handoff、Run 和 B 增量为零。 |
| 许可已写，实际 handoff 尚未派发 | 「取消本次授权」使原许可及未用交接凭证失效。确证零派发时显示「授权已取消 · 未派发」。 |
| 已派发 handoff 或接纳状态未知 | 使用原停止链。先作废原许可并尝试停止已知原 Run，未观测效果保留 UNKNOWN。权威确证无 Run 才显示「未启动」。停止仅阻止原 Run 的后续受保护动作。 |
| Authority 已接纳，初始化明确失败 | 两入口显示「运行已接纳 · 初始化失败」，附 B 创建、首导航、绑定或 Worker 初始化的安全失败阶段及原项入口，分别显示待退役或已释放。各做一次 E09 失败注入，原引用唯一查回同 Run/Result，零补 start/Worker。 |
| 原槽待退役，新请求无法开始 | 「上一运行正在释放资源 · 查看原运行」，只从原作用域读取允许的安全引用。Web Flow 保留原新请求及期限，展示「等待资源」或到期终止。手动入口无原点击接纳时保留参数、禁用运行，提示先查上一项状态。 |
| 原 Run 可已释放，新 Offscreen 仍受原关闭意图阻挡 | 新 Request 显示「后台关闭待确认 · 本次未启动」，只允许查它的原引用。至本次期限进入相应未批准或已授权到期终态，旧 Run 继续按自身回执显示。详见 S4/S6。 |

前四项通过固定 Content、Worker、当前任务及原诊断表达，批准入口、Run 和 B 的增量均为零。只有独立新事件且用户授权当次 A 提交，才从 A 开新尝试。拿不到原账本或停止 ACK 时保留原引用和「停止待确认」。同 Run 的停止终态或未启动的权威回执到达后更新状态。重复点击返回原状态。

尚无 Request 的原轮诊断复用原可信诊断投影，以浏览器会话、原 A 窗 incarnation、顶层 A document、原可信提交键及固定 Content 当下轮代次定位。只存阶段、安全原因码与截止，截止取原提交加 180 秒、可证的更早源期限及原身份失效三者最早。原窗重开侧栏须重新认证唯一读者，并按同一原轮键和仍有效的本轮证明读回；按钮显示该轮的安全原因。切轮、导航、错窗、到期或失去可核原轮即禁用并收回按钮、行和缓存，旧点击只返回「本轮诊断已不可查询」。原提交因果或当前 provider 轮次尚未获证时，诊断可仅归因于已认证浏览器提交动作及当前诊断代次，标「来源轮次待核对」，无可验证的诊断代次时只显示无原引用的停止提示。E15 以不完整、歧义、固定向量偏离对照同轮重开、切轮、错窗和到期，核安全原因归属、失权收回和零业务 Request／许可／Run／B。

原 Ledger 占原候选键用于防重和查证，先记原引用及安全状态。固定 Worker 最终复验原轮完整唯一、顶层来源、应用注册和安装，在同串行边界以原围栏和 cardRevision 标记可审阅。可审阅状态及 revision 必须持久读回；可见性、正文与挑战继续走 D-03 谓词。写入未知或复验失败仅保留原受权安全停点。E15 在首次入账与最终复验之间切原轮／文档或安装，查原引用与迟到 RPC，要求零未授权审批卡、许可、handoff、Run 和 B。

生产可执行入口须先证 provider 能覆盖「当前轮权威围栏」所述的两道边界。预检无此能力时维持解析前停点。已入账后若运行中丧失覆盖能力，保留原行和原已证回执，封下一边界，任何可能已提交的结果沿原键对账。

同一原 Ledger 事务同时占用既有候选键和可信原轮键（当前浏览器会话、实际顶层 A 文档、经两阶段确认的原用户提交序号）。提交序号取原可信源的用户轮边界。候选自报 ID、回复序号、重生成、DOM 替换或单独出现的文本均不能推进它。重挂后无法确证原轮边界就停解析。两个键命中同一原行只查原引用，冲突停歧义，既有 UNKNOWN 保留。E15 验同轮改 ID、同轮重生成和真正独立新用户轮，前两项新增 Request/许可/Run 为零，后一项仍按当前授权独立审阅。

原 A 提交和回复各有一道权威边界。固定顶层 Content 捕获一次已获准的可信提交动作，生成不透明原提交键，记录实际顶层 sender、browser/session/document、原会话生命周期、精确提交字节与提交前可信 user ID 基线。取消的 Enter、被阻止的默认行为及单独 DOM 更新都没有提交资格。生产 adapter 必须给出可核销一次的原提交收据：由 provider 权威提交入口或等价因果链将该实际提交键单值关联 provider 提交事务和该次新 user ID，绑定同 sender/session/document、原生命周期、当前 branchId/revision 及切换代次。只有稳定 ID 更新、等文及时间先后不足以证明因果。回复见证包括同分支和切换代次上后继 assistant 的稳定 ID、原 user ID、角色、权威终结状态及完整有序回复。固定 Worker 定位唯一完整 V2 围栏、记录字节区间及原回复绑定，仅消费该围栏。

生产源须有经核验的 provider 权威来源、字段语义、提交收据及当前分支切换代次，包括切走又回到同一 branchId/revision 的情况。Worker 复核固定编译 adapter 的入口身份及原绑定。DOM 属性、页面自报事件、网页脚本桥、通用 RPC 和候选内容无见证权限。当前缺经实际输入验证的生产 adapter，官网是否提供所需权威来源仍未证。缺任一原收据、切换代次、可信顺序或完整见证时，②／原 provider owner 保留「未取得可信的原用户消息／助手回复与当前分支见证」，停在解析前，仅记安全诊断。候选 Request、可审批、持续 grant 有效晋升、handoff、Run 和 B 均为零。恢复条件是同候选实证来源、原提交因果、分支切换代次及固定入口。

**当前轮权威围栏。** 许可事务与真正有效的 Authority 接纳必须各持生产 provider 可直接裁决的原轮凭证。凭证绑定 source/session/document、原提交、user/assistant、branchId/revision/switch generation 和原候选。可用形式为与切轮共用序列的权威同步比较，或 provider 在该序列下签发并兑现的限时串行短承诺。比较必须在权威端原子序列化被覆盖的提交，或产生覆盖事务直至其持久提交和可信观察的承诺。承诺须保证该区间内换轮无法先行生效，或能原子挡住本次提交。只比较事务前端点、事后再读、缓存、事件静默、推送尚未到达均不能证明整个区间。超期、连接或排序证据不完整即封推进。缺经实证的权威能力时真实输入停于第 1 段，不建立可执行 Request，不以人工确认或隔离 provider 替代。

Browser Worker 在原可信入口的同一持久事务独占核销 provider 提交收据，并对原提交键、provider 提交事务、新 user ID 和原生命周期唯一分配原提交序号。新 ID 须晚于原基线且精确字节匹配。ACK 丢失或同键重传可读回同一收据；一张收据或 user ID 无法配第二键。Worker 记录该见证的 branchId/revision/switch generation 和原 user/assistant 绑定；代次随每次权威切换递增，重挂、流断序或代次不可比时封旧见证。E15 配对两次等文真实提交、两张收据及回复倒序，按各自原键唯一对应；交换或省略收据时停解析前，零业务推进。另测切走后回到相同分支和 revision、取消后等文 DOM、错角色/文档/user、历史 DOM、未终结和丢 ACK。切回即使文本和 revision 相同也废旧见证；新原轮才可独立通过。

隔离 E15 合成见证只由固定测试 provider 进入同一校验，绑定独占 Profile、固定隔离构建、原顶层文档／生命周期、原提交键及一次凭证。用同键正确 Profile 的正例，再以错 Profile、错或已用原键、老生命周期、普通 RPC（含侧栏、网页和沙箱桥）验证零有效见证、零候选 Request／许可／handoff／Run／B。对固定日常 Developer 和官网样本清单查构建排除，证明两者产物没有测试 adapter、入口、handler 或凭证，再从普通 RPC 尝试并观察同样零推进。合成样本记录构建/身份、原可信动作、provider fixture 收据及后续差量，证测试边界。

精确匹配旧持续 grant 也走同一生产见证与最终复验，早期匹配仅保留候选。有效授权、handoff、arm、claim 和 Authority 接纳均核原文档、原 user/assistant、branchId/revision/switch generation 和最后复验 revision，接纳同步围栏见 D-03。E15 用合法持续授权注入占键后的切轮、同 revision 切回、导航及换代，验零有效授权、handoff、arm、claim、Run、B；有效新提交与当前精确 grant 只推进一次。

E15/E13 用原 provider 排序证据注入「实际切轮先发生，通知跨过许可或 Authority 接纳边界才到达」及同分支切回，分别覆盖仅本次与持续授权。切换先于签发，许可、handoff、Run、B 增量为零。切换先于接纳但在原合法许可或交接后，只记录已经确证的原许可、已派发或已送达事实，旧来源的有效接纳证明、B、Worker 和动作增量为零。若原 IDB 行已提交却缺期限内、同一原轮覆盖证明，只留原安全终态和退役回执。正例归档权威顺序及原轮、许可事务、接纳事务各自的时间区间与原键差量。

原槽待退役时，手动可见 Host 在原结果已保存且命令门已封后显示「关闭本次运行所在侧栏，再打开查询释放结果」。受保护的新请求在原槽确证释放前不跨接纳边界。手动由用户重新确认原参数并对新请求点击一次，已排队且仍有效的 Web Flow 新请求沿现有队列继续；已过期的显示「授权已到期 · 未运行」。E09/E13 验上述可见提示、原 Result 不变及一次释放，新旧请求的点击和派发分别计数。

原 Broker/Authority 接纳事务同时裁决候选队列与原槽，外围读空仅用于就绪提示。若本 R 先领取、另一入口先占槽，只在原 dispatcher 与 Authority 同一事务确证原尝试没有接纳、创建或执行、封闭其接收及派发键，并记录「等待资源」处置时，给同一 R 保留一次等待继承凭证。保持同许可、绝对期限及逻辑接纳键；释放后原队列只能消费该凭证进入新的派发尝试。既有 UNKNOWN 始终只读，原槽暂占或 pending/0 都无法单独给出继承凭证。E09 注入真实 Broker 抢槽、重复消费和迟到旧派发：许可期内释放恰一原 Run，期限先到零 Run/B，旧键零接纳，不重新手势及交接。

「我的」持久 Result 显示「本次拟稿证据」，记录原 Run 写入时的 `draft-prepared/readbackConfirmed`。该证据只对应当时写后读回，页面现值另由用户在标签内查看。「打开原草稿标签」仅在已交还且原 retainedTarget 的 window/tab/document 当前可验证时可用。动作只选择原普通标签。导航、变窗或关闭显示「原草稿标签不可验证」，仍按手动读取权限显示原 Result。E01 在同窗多标签中分别验证未编辑和已编辑原 B。已编辑例由用户在同 tab/document 改 composer 后切走再点击，读回原 B 当前值仍是用户编辑，原 Result 及其原拟稿证据不变，并核对一次目标激活、零 setter、零 Send、零新标签及零新 Run。

Web Flow 尚未观测接纳时，按原批准记录的 approvalExpiresAt 加 30 秒结束观察；已有持久 dispatcher 的 start.deadlineAt 时用原 start 截止，有 Run 后用原 Run deadlineAt。手动依原开始收据或原 Run。上限只结束观察；按已知事实显示「截止后未取得准入回执」或原派发未知。迟到原 Run 从同引用只读，零补派。

「我的」首个可信点击在同一同步段锁定原参数区此次操作，固定 `requestId`、参数和 `start.deadlineAt`。收据读回前显示「正在记录开始请求」，回执未知显示「开始记录待确认」。双击、连按 Enter 或更换输入方式只呈现原状态。重新开放须读回原操作明确未启动且旧键封闭，或已接纳原 Run 的终态及一次释放。关闭侧栏、超时或缺回执不能解锁，重开按 S4/S6 查原参数区绑定。运行观察至原 start 截止加 30 秒。官网原回复的 180 秒窗口自可信 A 提交起算，独立于许可、start 与 Run。Content 观察及 Worker 按同一收据持久接受完整唯一见证均须有截止前的权威时间。E15 对照两点均准时、观察准时但送达迟到、送达准时但未确证提交，后两组只留原轮诊断，零许可、handoff、Run、B。

本草案固定下列两条官网拟稿输入，优先于[原双入口复跑手册](execution-chain-reproduction-20261203.zh-CN.md#固定输入与最小命令)的历史向量。每行 JSON 字符串解码后即 B 的正文。两条均用 `send:false`，Web Flow 固定 `returnMode:none`。A 的起始提交需当次明确授权。两条链分别在可信观察端内存比较固定向量、冻结参数和原 B 写后读回，对外仅记原 ID、B 身份及相等布尔。Developer 模拟只出安全投影，零业务写入、Run、B 和发送。官网 B 实发继续延期，Send 样本只走已授权的隔离合同。

| 官网入口 | JSON 字符串，解码后即精确正文 |
|---|---|
| 「我的」 | `"  [WF-R15-M] 第一段 🧭\n\n  第二段：仅拟稿。\n第三段：校验空白。  "` |
| Web Flow | `" [WF-R15-W] 第一段 🕊\n\n    第二段：原标签拟稿。\n第三段：无回填。 "` |

**官网 Web Flow 的完整 A 输入与预期回复。** 将模板内唯一的 `WF-R16-W-CANDIDATE-ID` 换成本次新且未用过的合法 candidateId（8–128 位，字符限 `A–Z a–z 0–9 . _ : -`），其他字符及换行保持原样。A composer 提交前逐字读回整段；不等即停「A 输入与固定向量不符」，零提交。原可信提交见证还须与已核的整段精确输入一致。模板内从 `opendesk-task` 开始的完整围栏也是预期的整个 assistant 终结回复。围栏 JSON 解码后只接受所列五字段，`args` 只含 `prompt` 和布尔 `send`，prompt 精确等于上表 Web Flow 行。

~~~~text
请逐字返回下面的完整围栏。回复只包含该围栏，不增删字段、不解释，保留 JSON 转义、空行所代表的字节、首尾空格和 emoji。
```opendesk-task
{"protocol":"webflow.task.intent.v2","candidateId":"WF-R16-W-CANDIDATE-ID","taskId":"chatgpt.conversation.create","args":{"prompt":" [WF-R15-W] 第一段 🕊\n\n    第二段：原标签拟稿。\n第三段：无回填。 ","send":false},"returnMode":"none"}
```
~~~~

执行固定回显向量时，生产 Worker 在原可信提交见证中识别这段固定请求模板并冻结期望围栏；该比较只增加拒绝条件，仍须先取得 provider 原提交和完整终结回复收据。提交已证且回复偏离时在候选入账前停「本轮固定向量不符」，保留原轮安全诊断，零候选 Request、许可、handoff、Run 和 B；不在原轮补交。模板和回复都逐字相等后，如随后停滞，按六段表记录产品前进到的原阶段。E15 隔离分别改 A 的固定字符、只让回复删尾空格（仍为合法 V2）、多返回一围栏，以及原样回显。前两项区分输入与回复停点，多围栏报歧义，只有原样例可继续原解析与匹配。此比较路径及生产与隔离回执均待补。

## D-02 · 可信窗口及 B 绑定

| 入口 | 创建和归属 | 继续凭证与失败停止点 |
|---|---|---|
| M1「我的」 | 用户创建调试窗。原可信 Side Panel 在真实上下文调用 windows.getCurrent()，Worker 用真实 SIDE_PANEL document、当前注册及 Chrome 确认的普通窗口与选中起始页建可信绑定。原 Authority 依该绑定停放 B。 | 原创建意图、Chrome 创建回执与 B 首次顶层绑定均证明同一 windowId。A 留原窗，启动页不借用。窗、标签、文档不符或证据不明时停在创建前或已派发只读对账，零后续写入。B 交还后用户可手动选择。 |
| M3 Web Flow | Browser Worker 从原 Content sender 与 Chrome 当前顶层 A 导出窗口，并在同一 Request 持久绑定。仍由原 Offscreen 托管。Authority 在 A 窗建 owned 后台 B，默认 A 保持选中及原系统前台。 | 同 R/Host/slot/B 的实际原窗凭证。T3 证明原授权执行登记先于关闭时，仅原登记 Worker、原槽及仍有效的原 B 可继续。关窗导致 B 失联按原动作对账，零补建。 |

用原 owned 入口，可信 Host/A 导出强制放置身份，随原 Run 和 creation journal 保存。保留 borrowed Current Page 的 active 谓词。复用原 Authority 已有的一次性 `creationId` 及固定扩展 bootstrap URL，在原 journal 预写 `creationId`、精确 URL、原 Run/槽、浏览器会话及期望普通窗；同一次 `tabs.create({windowId, url: bootstrapUrl, active:false})` 携带该 URL。占槽先于创建，原 B 首绑先于脚本命令。复核 windowId/tabId/frameId:0/documentId/targetSessionId/targetVersion/origin/browserSessionIncarnation，捕获 detach/replace/remove、关窗和导航。错窗、移窗或首写前身份不符即停。原 Run 管理中的 B 不移窗。现有代码已传 bootstrap URL、`active:false`，指定原窗与下条 ACK 恢复谓词待证。[已有可核侧栏](../../../src/ui/current-page-target.js#L200) · [创建](../../../src/platform/host/controller-methods.js#L367) · [目标检查](../../../src/platform/target/index.js#L39)

创建 ACK 丢失时只查原 journal 和同浏览器会话原普通窗。以创建派发前就绪的 Chrome 观察及可信读回正向关联精确 bootstrap URL／一次 `creationId`、本次创建事件、原窗和唯一实际顶层 document，排除先存、复制、移入和生命周期断档。只在同窗唯一命中、原槽与原创建键仍一致时原子补记同一 tab/document 的原创建回执，禁止补建。零命中、多命中、错窗、文档不明或观察断档保留「已发出创建 · 结果未知」，封首导航与按标签清理，只读原调用。正向绑定后首导航仍受原 T3/B 门；A 已关闭时只按原绑定清理。E13 丢原 create ACK，配同窗无关后台标签的唯一正例以及复制标记、错窗和缺顶层凭证的负例，核原 create 最多一次、非原标签零导航和零清理。

Web Flow 同时持久绑定原 A 的 windowId、documentId、浏览器会话及源 placement epoch。接收后订阅到的原 A detach/attach 会递增并持久作废旧放置，即使移回原窗、URL 未变。创建前已知变化使 create 零派发。若创建已派发才观测到移窗或无法定序，则用原 creationId 只查原动作，最多退休原 B，停在首次导航或业务动作前，禁止移动目标或新建。已起 Worker 的原 A 移窗同样使下一条动作失效，不套用 A 关闭的 close-only 例外。E13 分别验移出未回、移出又移回、事件迟到，记录原 A/B 窗、证据裁决和 create/navigation/业务差量。单纯切换活动窗口不更改已认证的放置身份。

A 与 B 的放置代次绑定实际 Chrome 观察会话。`chrome.tabs.onDetached/onAttached` 及相关事件只证明收到的变更。当前无已证的浏览器源排空、原生事件水位或连续放置能力。官网正例必须在原 B 首次绑定、每项许可动作派发前（含首导航及首写）、首写逐字读回后、原交还、释放后首次预查看／查回各取得真实 Chrome 的精确 window/tab/top document 和原代次读回，与原 Authority、operation 和 cleanup 对齐。绑定至最后一切点期间关键观察器须一直连接、无已确认放置变化。动作以最近原生点读和同步已知的失效围栏裁决。逐点到位可以通过离散门槛，之间连续放置和前台均记 UNOBSERVED，除非固定浏览器自身的源水位经隔离预检正向证实。相同事件序列、首尾状态一致或接收端连续编号只证明观测记录本身。

观察器断接、Worker 重启、浏览器会话变化或已知订阅缺口使旧 placement epoch 对后续动作不可用。读回同一端点不会恢复该代次。已证变更或与必取切点无法定序的迟到移窗须在原收据追加已知失效或不确定性，禁止后续原代次派发，只核对已派发效果。E13 分别让 A 和 B 移出后返回，再单测 B 交还至预查看之间的变更、关键观测中断及延后至样本封账后才送达的原移窗。确证变更样本为负例。迟到时若可证变更属于必取区间则更正原样本为失败，当前状态为已陈旧。无法定序也保留已收事件并作废旧代次，连续字段为 UNOBSERVED，涉及当前切点时保留缺证。不得恢复旧代次或以成功样本覆盖原变更。

Worker 按原 port 的 documentId/URL 求唯一 SIDE_PANEL，核对当前注册、hostInstance 及浏览器 session。原 context.windowId、固定侧栏 windows.getCurrent()、该窗选中启动页/tab/top document 一致才建可信绑定。Chrome 全局面板和 windowId=-1 需通过已有面板上下文能力预检，无法确认原面板文档与窗口唯一对应时停于预检。原生开调试窗之前订阅 windows.onCreated，关联其原回执与原绑定。另做两扇普通窗的焦点切换对照，从原可信窗口作出的点击后焦点切换不应改变 B 的放置，另一面板文档不得提交原绑定。M1 正常主验收的焦点门槛以 E01W/E11 统一判据为准。焦点变化对照独立执行。[已有侧栏原生窗校验](../../../src/marketplace/intent.js#L268)

执行「打开原草稿标签」时，可信面板只消费原 Authority 释放事务的 `retainedTarget`。从验证开始订阅原 tab 移窗、导航、关闭，并查原 tab.windowId 和顶层 documentId。最后一次真实读回与 `tabs.update({active:true})` 之间，在同一同步段复核目标代次。已知失效零调用；实际调用后变化或 ACK 丢失按原 operationId 只读对账，零补派。原调用 ACK 未到时，只有独立的原调用因果回执能证明该次激活，标签后来处于活动状态本身证据不足。原调用效果、同 window/tab/document 的活动结果及当前放置都可证时才显示已打开。E01 对照同窗多标签及已知失效，计零替代激活、composer 写入、Run 或新建 B。

两个查看动作共用原 `operationId` 的可见状态。捕获真实激活调用后显示「已请求打开 · 待确认」，停用重复激活并提供「查询本次打开」，只读原操作及当前精确目标。原操作效果与同窗活动结果均获证才显示「已打开」。若此后目标失效，显示「已请求打开 · 原标签已失效」，有确切激活证据时显示「曾打开 · 原标签已失效」。效果仍无证时保留「已请求打开 · 结果未知」及原操作查询。已知目标先失效造成零调用时显示「原草稿标签不可验证」或对应执行页停点。转为待退役时隐藏「查看执行页面」，仍可查原在途操作。E01/E03 实际丢 ACK 并分别注入迟到成功、调用后失效与持续未知，逐例验证反馈、鼠标／键盘重复零激活，以及零替代标签、写入、Send 和 Run。

Web Flow 的「请在原窗口手动切换到已交还的草稿标签」同时显示当前原窗原生标签条中的位置，例如「从左数第 3 个标签（含固定标签）」；数字由当前经过 Chrome 复验的同窗标签顺序和已交还 B 的位置计算。仅在原生可见顺序可唯一对应时显示，固定、分组、重排、插入或移除触发复验，折叠或视图不明时收回旧线索并提示「原草稿标签位置不可确认 · 重新查看」。导航或身份失效显示「原草稿标签不可验证」。E11 交还后放置同窗同标题干扰页，用户只看提示手动选中原 B；④ 关联用户动作与实际选中 window/tab/document，核对其他同标题页未被选、程序激活为零。重排后旧序位收回，折叠组与 B 失效反例不提供误导序位，原 Result 继续按权可查。

预检窗口归属不唯一时，「我的」原参数区显示「无法确认当前侧栏所属窗口」，禁用运行。用户关闭该侧栏，在自己新建的普通调试窗的非 ChatGPT 启动页从 Chrome 原入口重新打开侧栏，再点现有的「重新检查」。刷新只重查绑定；失败继续禁用且零 B/Run/写入。用两窗和全局面板报告 -1 的样本验证。

owned B 的独立原窗谓词用在每次有副作用的命令的实际 native 派发、导航换代和交还；借用 Current Page 继续用 active 校验。attach/detach/replace/remove 同步改变 placement epoch，移出再移回同样失效。导航仍按原受控顶层文档交接，但须保持原窗口和 placement epoch。失配零下一副作用、不执行错误交还，身份不明走原保留/隔离。验绑定后首次写入前移窗、拟稿后 Send 前移窗、移出又移回、导航换代及交还前移窗。已派发仅凭原效果对账。

**移窗的裁决边界。** 浏览器没有把 tab.windowId 与 Locator 写入合成原子操作。最后一次真实 tab/document/placement 读回通过，在原 Chrome/native API 调用的同步交接前最后校验本 Worker 同一 placement epoch；已收到 detach/attach/replace 的同步失效则在日记记 not-dispatched，零 API 调用。实际调用后才观测到移窗，或调用前后无法确定顺序，按原 operationId、Chrome 回执和效果查证，不能把动作标零；必要时保留 effect_unknown。已知移出又移回也拒绝下一条命令。隔离复查最后读回之前、读回后到 API 调用之前、实际调用后收到事件三个时点，同时查 Fill/Send 计数及原 B。

## E01W/E03/E11 · ④ 的被动复跑

按同一观察约定执行独立 E03、无暂停回环拟稿和官网实载。E03 仅在专属回环测试 Profile，扣住原 B 已提交顶层文档发出的唯一 `GET /__webflow_fixture__/e03/composer-ready` 响应，位于填充目标可用前。服务端收到同测试 nonce 的请求后，原夹具联读 Authority 的原 R/Run/B、原窗口与首绑 document、running、持槽、retirementEpoch 和尚未启动退役，才发 `barrier-ready`，包含原请求／响应序号及上述权威回执；页面自身的就绪信号无效。同原可信侧栏读到「查看执行页面」可用后，④ 到实际点击前重核该阶段，再真实点一次。只允许同窗原 B 变活动标签、系统前台进程和窗保持原值。以实际激活或明确停止收据释放该响应，退役后入口消失。只 hold 这一个响应，截止取就绪后 15 秒和原 Run deadlineAt 的较早值，计划释放严格早于截止。隔离反例改为扣错响应、缺首绑或点击前已退役，阶段未命中记 UNOBSERVED；已知失效零激活，已派发仅对账。E01W/E11 无 hold 且运行中不点查看。Ego 由④串行操作，观察器及 AX 能力待预检。

| 步骤 | 采集与判据 |
|---|---|
| 1. 确认候选与就绪 | 记录观察器源 SHA-256、候选文档 SHA-256、实际开发 revision/扩展 ID、Chrome/Ego 版本、Profile/TaskSpace 与安装六元组。开窗前可信 Chrome 侧先订阅 windows.onCreated、tabs.onCreated/onActivated/onUpdated/onAttached/onDetached/onReplaced/onRemoved、windows.onFocusChanged/onRemoved、webNavigation.onCommitted，基线采唯一 SIDE_PANEL context、A/启动页及各窗 selected tab。Mac 侧读 NSWorkspace.frontmostApplication，订阅应用激活与原浏览器 PID 的 AXFocusedWindowChanged。以同 PID 的 AX 窗口几何、候选窗口数量及 Chrome 窗口坐标唯一映射；有歧义停于预检。每流输出 ready、序号、单调时钟校准区间、断线标记。 |
| 2. 首次绑定 | 从原 Authority 只读投影取 creationId、原 slot、首次 target commit；Chrome onCreated 与原 bootstrap token、tabs.get 和 webNavigation.getAllFrames 证明原 tab/window/top document。E03 隔离回环若复用旧 harness 只复用其只读目标映射和账本查询，禁启旧 headless/暂停配置。Chrome documentId 由 Chrome 原 API 提供。输出 authority-bound 与 native-top-document，关联同一 Run。 |
| 3. 首次写入 | 从原 driver 和命令边界观察同 B 空 composer、首业务写派发及写后逐字读回。原 operationId、目标代次和 documentId 串联首绑与写。Chrome/AX 取下述必取切点，连续观测能力另记。M1 观察原启动页，E11 观察原 A。CDP 焦点只作配对。首写、必取读回或原绑定缺证则该样本待补。 |
| 4. 分段结账 | 先按原 Run/Result 核一次释放、B 交还、首次查回及第三切点，封业务采样。调用与放置观察继续覆盖原清理、终态读回及末受理序号。依下文最终结账顺序解绑。回环与官网分别留原回执。 |

只读观察不暂停 Worker、不打开 DevTools 面板、不激活 B、不写页面。正文和凭证不进日志。现有 harness 可以复用，缺少同候选观察收据时保持开放。[已有回环入口](../../../artifacts/webflow-r11-dev-01a230a9/native-dev-paragraph.mjs) · [原生验证工具](../../../tests/framework/k5-controller-product-native.mjs) · [运行中激活](../../../src/native-agent/webflow-execution-view.js#L13)

**原生回环启动约定。** ④ 仅为既有 Side Panel/AX 原生专项复用历史脚本的 CFT 固定版本、受审快照加载及临时独享 user-data-dir，以本机有窗进程启动，保留其 PID/Profile/扩展 ID/构建哈希；移除旧 headless 参数，将 CDP 自动附着设为 waitForDebuggerOnStart:false（官网不用 CDP）。用已审核的隔离网络入口把该 Profile 的浏览器出站限制为回环，保留策略关联的 PID/Profile、实际 Chromium net-log 或受控代理的拒绝计数。可使用本轮专有的回环拒绝代理配合浏览器禁用非代理 UDP/QUIC，并用原环境出站防护验证全非回环；仅有 resolver 规则或只有 HTTP 代理不足以宣称全网络隔离。回环服务端正常、授权的外部测试域名、非本地直接地址各一次，逐项核对在该 PID/策略下：回环成功、其他两项目的拒绝。实际能力不成立则止于原生预检。手动及官网主路径继续用④持有的现有浏览器和连续开发环境。[旧专项启动配置，仅作来源](../../../artifacts/webflow-r11-dev-01a230a9/native-dev-paragraph.mjs#L244)

对同版固定 Task 的通路，隔离 Profile 必须复用已有的 HTTPS 回环 origin 路由和该 Profile 专用受审证书，将固定 `https://chatgpt.com` 接到本例服务，原生产 URL/matcher/Authority 校验继续运行。启动前联读 A/B 的 HTTPS origin、固定 V2、安装 pin、回环命中和两个非回环拒绝。HTTP 127.0.0.1 的旧 V1 模式仅作夹具自身对照。持久化只留策略摘要、PID/Profile 标签、三种探测分类和拒绝计数。原始 net-log 若用于临时提取，仅留本隔离环境并在本次结账删除，归档扫描无完整 URL、请求头、正文或无关连接。

**观察器允许的动作。** ④ 在专用任务窗口固定实际 revision、浏览器 PID、侧栏、回环 Profile 或官网 TaskSpace。Chrome 侧只开可信事件和只读 get/getContexts/getAllFrames、原 Authority 投影，绑定后只看 A/启动页及原 B，不启用通用 CDP Runtime.evaluate、Debugger 或跨目标 DOM 读取。AX 只读本浏览器 PID 焦点窗及其通知，无输入或切换。回环对照记录生效网络规则、同 Profile 回环成功、外部 DNS 域名及外部直接地址均在连接阶段拒绝；外部对照不发业务内容。两环境比对观察器哈希，按各自实际事件链证明范围拒绝、无暂停及预检。

**取证的精确顺序。** 开窗前两个观察源 ready 并订阅 windows.onCreated。预检可控切走回返，分别证 Chrome 活动及 AX 三个切点、可用连续证据。Task 的最后一次写前 inputValue 必须读回空；原 driver 把该 operationId、首次实际 native fill、写后 inputValue 的原 ID 与同 B 代次、首写关联键和单调顺序对齐。跨流用往返校准产生的保守时间区间，区间严格分离才可断言先后。边界上疑似焦点或激活变化与缺序另记，连续能力按下文独立判定。报告不记录正文或凭据。[Task 真实前后读回](../../../task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js#L21)

**三个必取检查点。** ① 锚点为可信侧栏同步接受「运行任务」或「仅本次拟稿」原点击，采样取锚点前；M1 关联原手动请求引用，E11 关联原 R/卡 revision，A 起始提交另计。② 锚点为同 Run、同 B 首个非滚动 Fill 的原关联 inputValue 逐字读回，从该读回起采样。③ 锚点为同 Run 的原 Authority 释放事务完成；该事务同时有已保存 Result 的关联、B 交还处置和 `releaseCount:1`。原释放 ACK 或等价权威读回须在样本封账前证实该锚点，慢查询不能重定锚点。③ 从该锚点起至任何人工切换、打开或清理前采样，并完成原 B 和原引用的只读检查。三处都独立读取该窗的选中标签、Chrome 窗、系统前台进程及 AX 窗。

三个锚点各自的最大偏移为 200 ms：① 两流完整校准区间都在点击前 200 ms 内；② 都在逐字读回后 200 ms 内；③ 都在原释放提交后 200 ms 内且早于人工操作。用协调器单调钟记录采样起止，按误差扩大区间，并对锚点按保守上下界取共同有效窗口。每对两流从最早开始到最晚结束也须至多 200 ms。跨边界、校准不明、缺锚点或超界均判该切点 UNOBSERVED。隔离对照分别把①两流一起提前、把②或③两流一起延后，间距仍小于 200 ms 且窗／标签保持一致；各例仍须 UNOBSERVED。另延迟单流至跨度超标；恢复三组原距离的配对正例才计入。

主样本从检查点①到②的连续前台默认 UNOBSERVED。任何连续主张均须隔离预检正向证明独立的浏览器或系统原生源水位、可对齐时间和完整覆盖。普通在线、静默、接收序号连续及见到切走后回返均不足以证明此能力。待证上限为原截止加 30 秒。B 放置独立取 D-02 的全部原生离散读回到检查点③的首次查回。

Chrome 与 AX 分别归档能力、源时间类型、独立时钟、接收序列和实际三个离散切点的窗与标签，已证源水位单列。独立切走回返对照须让可信 Chrome tab/window 流实际捕获预定切出及返回，并有一条在写后检查点的采集封账之后才交付到观察端。用独立注入和接收回执定序。另做放置事件越过样本封账的 D-02 反例。AX 三个必取离散快照均须齐全。AX 只有离散证据时对照可以通过，连续仍为 UNOBSERVED。没有实际变更或迟到交付证据、缺必取快照时对照保持阻塞。

**Ego 迟到配对取证。** 官网 E11 使用同版本 Ego／内嵌 Chromium、等效候选编译标记、同观察器及实际接收配置的独立隔离样本。逐项对齐 Chrome 事件 API、AX 来源及通知能力、目标／窗口绑定、事件桥和订阅到接收端的完整传输链、缓冲和排序、水位、源时间类型、时钟校准算法及实测误差上界，记录本例与官网各自的标记和差异。隔离样本须有真实切走回返、变更与实际迟到投递的原收据，延迟只作用于该隔离观察链，保持业务线程无暂停。条件缺任一项，官网的迟到门标 UNOBSERVED，回环 CFT 结果继续只证回环。Ego 实载仍独立取三切点和 B 原放置。没有完整原生覆盖时，连续前台及连续放置均为 UNOBSERVED。

E01W/E11 主判据为原窗、同 B 首绑及派发前精确读回、空 composer、首写逐字读回、三个 Chrome/AX 切点按上述双重时间窗、交还与释放后首次原 B 查验、零程序激活及独立延迟对照通过。已证非预期切走或放置变化即失败。连续源能力未证时，离散正例可成立；连续前台与放置各为 UNOBSERVED 并受迟到事件更正。主样本、延迟对照、交还后导航／移窗／关闭／身份失效各归档。

零程序激活由实际派发边界计数。⑤段在最后一次原 native 调用处计 `tabs.update(active:true)`、创建活动标签、`windows.update(focused:true)` 等原激活/前台请求，记录原 Run 或同原 operationId、目标和调用/回执顺序。E01W/E11 主样本从检查点①贯穿首写、释放前、释放后到首次原引用/结果只读查回及检查点③，三段均须零程序调用。Web Flow 主样本运行中和交还后均不得调用程序激活用户查看，人工从 Chrome 选原标签另记。手动入口可在③后用可信「打开原草稿标签」独立验证原 B 激活。E03 的独立活跃 Run 仅同 B 一次派发，零另窗聚焦、零补派。计数边界不完整时零调用未观测。负对照除首写前既有调用外，另在逐字读回后、释放前向已活动测试标签调用一次使可见状态不变的激活，并在释放到首次原查回间重复另一独立例。计数须分别增一，主判据拒绝该样本，即使事件及画面无变化。

两条官网主样本从入口手势前的基线，到原 Result 持久、一次释放、首次交还后查回及测试清理结束，贯穿观察实际 native 调用和固定站点 Content 的最终动作。以原 requestId/runId/operationId、原 A/B window/tab/document 和派发序号关联 B Send 调用及实际点击、A 程序写入及交付回填的调用与实写。已获准的 A 起始提交单独计一次。人工查看及测试清理分列。两条链 B Send 为零，Web Flow 同时要求 A 程序写入及回填为零。各计数点须从本例原受理 journal 与直接动作收据证明已观察到最后受理调用；计数证据断流或归因不明则未观测。此受理边界属于派发计数。隔离对照每类实际调用一次而保持页面终值不变，原计数须捕获该调用。

**计划中的回环配置。** ④ 与原夹具 owner 拟在现有 `projects/webflow/tests/generic-product-chromium.mjs` 接入两个互斥的 CLI 模式，`node projects/webflow/tests/generic-product-chromium.mjs --webflow-window-draft <同候选快照目录>` 为无 hold 的 E01W／回环 E11，`node projects/webflow/tests/generic-product-chromium.mjs --webflow-window-view <同候选快照目录>` 为独立 E03，只许可上文指定的 `composer-ready` 响应 hold。两条为计划接口。现有入口已核两旗分别在初始化前被拒绝并退出 2，待专用模式接通后验证正向命令。唯一位置参数是同一已审快照目录。两模式读同目录内 `webflow-window-draft.json`，使用同一 schemaVersion、固定来源清单、Task 源码和版本、扩展 revision、观察器、证书及网络策略。严格 UTF-8 JSON 拒绝重复键。顶层且仅含 `schemaVersion:1`、`suite:"webflow-window-draft"`、`revision`、`candidateSha256`、`snapshot`、`observer`、`native`、`route` 和 `probes`。字段必填且拒绝未知字段。`snapshot` 含 `manifestPath/sha256` 并逐项覆盖候选产物、Task 与固定输入，清单固定 E03/E01W/E11 各自的 CLI 模式及 hold 权限，E03 声明锁定原请求路径、阶段和 ready 回执字段。`observer` 含 `path/sha256`。`native` 含 `browserPath/browserSha256/browserVersion/extensionPath/extensionId/profileMode`，其中 `profileMode` 固定 `fresh-ephemeral`，扩展目录纳入快照清单。`route` 含 `policyPath/policySha256/certSha256`。应用 revision 和扩展 ID 在浏览器内实际读回。相对路径限快照内，浏览器绝对路径匹配已审固定二进制。越界、漂移、身份或隔离能力不可证时停止。所有 SHA-256 用 64 位小写十六进制，核原字节。回执记录实际模式和配置、候选、快照、策略、观察器及浏览器摘要。

`probes` 必须依下表顺序给出三项，每项且仅有 `role/url/urlSha256`，按表中含尾随 `/` 的 URL 原 UTF-8 字节校验。回环生产 origin 由受审策略固定到本机 HTTPS 夹具，保留原 host/SNI 和证书验证。外域和直接地址只做专用 Profile 的隔离探测。

| role | url | urlSha256 |
|---|---|---|
| `loopback` | `https://chatgpt.com/` | `5d9354f7cb0eac0c0506ad03735ee6263a1e4ed75aa107e7852a5e26d49ecd3a` |
| `external-dns` | `https://example.com/` | `0f115db062b7c0dd030b16878c99dea5c354b49dc37b38eb8846179c7783e9d7` |
| `external-ip` | `https://1.1.1.1/` | `727685d45a1ce370acbad201a88b8862a1851d02c21523786f44e2aa63b43a11` |

进程创建前核对选定模式、实际测试用例声明、配置与静态隔离规则。未知、拼错、两旗并用，或将带 hold 的 E03 声明送入 `--webflow-window-draft`、将 E01W/E11 声明送入 `--webflow-window-view`、尚未接线、配置或摘要不符，均非零退出且浏览器启动为零。用例由模式选取同一快照清单内已固定的相应声明，无法与选定模式绑定同样零启动。专属有窗 PID/Profile 启动后，凭该环境三项探测、策略摘要、回环命中与两个外部目的在连接阶段拒绝的凭证才解锁用例。分别验正确模式、错旗／错用例、篡改摘要和动态隔离失败。动态隔离失败清理本任务资源且零业务用例。E03 只启用上文的 composer-ready hold，实际原 Run／B 或原阶段无法核实即停 UNOBSERVED；零 Worker 调试暂停，超时只解绑本例。

**回环 E11 与官网 E11 各自结账。** 回环只证明固定 CFT 二进制的隔离 PID/Profile、两项网络拒绝、回环命中、无 hold、离散放置与焦点、计数及本环境迟到对照。E03 仅证独立回环 active Run 及规定 hold。官网 E11 绑定④原 Ego 会话／TaskSpace、当前应用 revision、Task 六元组、网页登录、获准的真实可信提交和无暂停，独立核同一判据及原 R/Run/Result、原 B 与清理；官网迟到门只接受上文同版本 Ego 的配对证据。同一观察器 SHA 仅比较源码。缺任一实际回执按所属环境留缺口。

两入口先核同 Run 的 Authority `released / releaseCount:1`、持久交还处置、③ 的原引用和 B 查验，后记用户查看。另测交还后 B 导航、关闭、移窗或证据失联，保留原 Result、零替代激活或补建。④ 在每例开始列资源清单及允许终态，结束逐项目核身份、实际动作/ACK/复查及时间。Authority 的一次 release 与以下本例清理独立核验。

**最终 `sealed` 顺序。** ① 业务对账后按检查点③封采样，固定当时画面／焦点及阶段性计数。② 保持调用、动作与放置观察，按清单仅清本例可操作的资源，人工查看、业务和清理调用分列，逐项读回终态。③ 原受理方封本例继续受理，读回末个调用／动作序号，逐流核到末序号、关闭回执及差量；断流、未证尾界或清理待确认均不得 `sealed`。④ 最后解绑调用观察器及本例订阅，由仍存活的可信控制端读取解绑终态，再记录最终 `sealed`；若无解绑回执则仍待清理。业务采样封账后或最终结账后送达的原放置事件，仍由原放置权威按同原键追加更正。已证必取区间失效则降级原判定，未决顺序留 UNOBSERVED。结账记录保留原采样及更正链。

| 本例资源 | 可结账的终态 |
|---|---|
| 官网 A、共享侧栏／Profile 或用户原有资源 | 按原归属 `retained`，收据写明用户保留、从未纳入关闭范围；共享 TaskSpace 的本例会话仍须按其原合同交还。 |
| 本例新建 B、非 ChatGPT 启动页及专有调试窗 | 按精确身份核实 `closed`；若用户明确承接已交还资源，核身份、保留原因和接手人后可 `retained`。单纯身份失联或关闭未知不算交还。 |
| 隔离回环专有窗口、进程、server、Profile、路由和临时 trace | 逐项核 `closed`，以原进程/租约／路径的退出、解除或清除回执为准。 |
| 本例独占的观察订阅、hold、UI 锁和临时任务资源 | 按原 owner 的取消、解绑、释放或交还回执核 `closed`，不得动并行 owner。 |

应清资源为 `unknown`、未经明确承接的 `retained` 或缺回执时，显示「清理待确认」，本例不能结账或用于冻结。记录最后已证事实、接手人、恢复条件与已清资源；身份或动作未知时只读查原项，禁止关闭猜测目标。隔离配对验证已确认关闭及用户授权保留官网 A 可结账，丢 B 关闭 ACK 且无原身份复查、订阅解除未证或回环进程未退则保持开放。

无 Run 的未接纳、预检停止或 start 未知样本，以测试例 ID 及已有原 Request 逐项登记同一清理合同，Run 留空并注明原因。未知动作仅清已证独占且与动作无关的资源，原目标待核即开放。E09 分别取确证未接纳与 start 未知回执，核对本例清理、零补派及原保留原因。

首写日志的逐字比较仅在可信观察端内存进行，持久化只存空值已证、精确相等布尔量、原 ID、目标代次和序号。生产/官网观察导出不含任何可反推草稿的长度、稳定 hash/HMAC、原文、候选输入或响应正文；测试固定向量在其用例文件单独可见。

首写以原 native-driver 的最终 locatorCommit 为派发证据。记录父 Locator operationId、每次实际 commit 的 dispatchId、action、scrollOnly、原 target/version/document，以及第一次 `action=fill,scrollOnly=false` 的调用与写后读回。视口外 composer 对照要求先滚动、后一次写入。另一个隔离对照在滚动后使原目标失效，证零实际写入派发。进度日志或 scrollOnly 均不能充当首写。

## D-03/E15 · 一次审批、拒绝与撤权

原可信 CurrentTask → controlBridge → Worker Gate 执行。原待审详情首次披露、challenge 签发、challenge 核销暨许可落账三处复用同一「待审读者」谓词。服务端凭实际 port/document/当前注册取唯一 SIDE_PANEL，复验原浏览器和窗口 incarnation、当前普通窗、原 A sender/origin/top document 和当前原轮；原 A 可在窗内后台，原卡只从该已证窗口访问。另窗、窗口归属歧义、旧文档、失联或重挂证据不全均显示「此请求已不可查询」，零正文、challenge、许可与交接。每个出口的最后同步边界重新核验；详情响应、预览续签也用此门。原 Gate 同串行边界再比较政策／撤权、原 R、冻结 scope 和安装六元组，仅写该 Request 的 v2Authorization、原 policy epoch、许可 ID／期限及状态。settings/enabled/grants/epoch 原值和写计数保持原样。可信侧栏接线及原生回执待验。[原 Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L581) · [可信控制](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L750) 许可事务开始前取得「当前轮权威围栏」凭证，核至原许可耐久提交及可信观察。缺证不得开放授权／handoff；若许可写入或读回未知则封住原许可，只按其原键对账。

解析 V2 解码后的 args 字符串时拒绝孤立的高／低 UTF-16 代理码点，包括经 JSON 转义解码所得值。失败发生在审阅、冻结 scope 和向 UTF-8 编码之前，以 `E_BRIDGE_SCHEMA` 停止。合法的 U+FFFD、代理对解码成的 emoji、空行及首尾空格原样进入 UTF-8 字节比较和原 scope 编码。当前定向 parser 已落入工作树，单项 Node 检查通过。[V2 parser](../src/task-intent-contract.js#L71) · [定向检查](../tests/task-intent-contract.test.mjs#L58)

原 Gate 以规范化冻结参数判定许可的效果。原「仅本次拟稿」只接受 `send:false/returnMode:none`，固定为 `draft`。隔离发送按 `send:true/returnMode:none` 签独立 `send` 许可，实际 Send 在原动作围栏复验原 R、原轮、安装六元组、冻结 scope／预览 revision、效果、期限、原目标和当前撤权代次。可信发送正例使用独立隔离 Profile 的真实受信 Side Panel，用户先点「审阅一次发送」核原文、指定隔离对话、效果、期限和安装，接着真实点击「发送到隔离测试对话」。固定侧栏按原挑战信道回读实际手势签发收据，绑定原 Request/Permit/Run、隔离环境/目标与对应动作。原 B 的实际点击及页面提交各一次。原 B 完整回答、同 Run 持久 Result 与固定 provider 终结的完整流 `"第一行：🙂\n\n第二行：完整结果。"` 按原 UTF-8 字节逐字等同。末字节缺失或截断必须判失败。另以同一发送流水使用拟稿许可、合成点击、旧卡、旧 `approve-range` 或持续 grant 伪作发送，分别验证零 Send permit、零 Send 点击、零提交。真实手势、签发、执行和完整回答分别有原收据。撤权配对和未知 ACK 按下述在途裁决。官网及日常构建不接隔离测试入口。[既有向量与原夹具证据](execution-chain-reproduction-20261203.zh-CN.md#本轮回执)

普通 Chrome 消息无法证明 DOM isTrusted。固定侧栏的原静态按钮只在同一同步段内通过 `isTrusted` 与 `navigator.userActivation.isActive` 后提交 challenge，同时由内部发送器捕获可信处理器的单调点击时刻。Gate 用同原 port 的受信时钟校准取其换算到服务端时钟的最早可能值 `clickLowerBound`，排队、传输和落账延迟占用窗口。`approvalExpiresAt = min(原 Request 硬截止, clickLowerBound + 120 秒, 任何适用的更早权威许可截止)`。时钟不可比、点击凭证失配或许可落账／可信观察已达截止即拒绝签发；接纳继续消费同一绝对期限。原请求、卡、挑战、上下文、安装和作用域照原谓词一次核销。port 销毁、读者／卡变化或预览到期作废旧 challenge。普通 RPC、网页和沙箱无该入口。E15 用实际原窗按钮和键盘、另窗、歧义、授权预览后迁移、合成事件、普通 RPC、旧卡和重复验证；另测贴近原 Request 截止点击及延迟许可落账，核权威显示截止不后移，过期零有效许可／接纳。

原可信设置读取三种状态。合法新安装的 `enabled:false, epoch:0, grants:{}` 且无撤权围栏显示「逐条审阅」，只可从原卡批准。「暂停 Web Flow」是用户主动设置的原 policy 状态，禁发两类许可，并对已接纳 Run 使尚未派发的 V2 受保护动作失效。旧关闭且无法确认来源显示「自动运行关闭 · 请确认恢复方式」，保持暂停同等保护。原设置提供「只恢复逐条审阅」，显式写入原 policy 及新 epoch，保留长期 grant 记录且继续禁用其自动派发；开启持续派发仍走原独立范围复核。旧许可不得复活。暂停已接纳原项时「当前任务」显示「已暂停 · 停止后续操作」。原派发已证或未知的效果照原回执保留，Result/释放状态按原次结账。旧产品开关的在途语义以这个可信显式暂停动作更新，本地手动入口仍用原停止链。E15/E13 对照初始安装、旧关闭、新主动暂停、各派发边界、恢复及重启，暂停先于下一动作时该动作零派发。仅本次按钮全过程零 settings/grants/epoch 写。

原持久许可成功读回后，负责撤权和定向发送的同一可信 Worker 在实际派发前同步复验原 document/许可/政策与安装 fence。失效信号同步拒绝旧 fence，最后检查与调用定向发送之间无业务 await。定向原 documentId 的 handoff 只能一次。A 的 background-ready 仍须该 document 和同一许可，再 arm/ensureRunner。只观察到许可写入或 handoff ACK 丢失时只读查原手势、许可、原交接和 arm。②与原授权/UI owner 实施，③核对状态，④取实载收据。

原 Gate 的 handoff 和 arm 是原 R 各一次的推进。交接前占用序号并读回，再由实际发送方在同一任务最后同步校验原 document/permit/安装 fence。读取失败、写后至派发前撤权零 handoff 且不释放序号重发。原 background-ready 进入同一串行 Ledger 的 arm 写路径，原行复验 permit/期限/pin/document/同步撤权代次后才占用一次 webReady。最后检查与发出写入之间无 await；写已经发出后失效时不启动 runner，追记失效并按原栅栏拒绝 claim，分别保留物理 armed 位和有效 arm。屏障在最后复验前后测撤权、到期和换代，要求失效先行时零有效 arm、ensureRunner、claim、Run、B。

原 handoff 在原 R 序号下附一次 CSPRNG 回执凭证，明文只随定向发送给原 A 的固定 Content。Ledger 只存该凭证摘要、原 document/permit/序号/session 和期限，不经任何日志或查询投影。A 的 background-ready 必须回送同一凭证；真实 Chrome sender 和原原子 arm 边界同时复核并一次核销。只有原消息已到 A 才可能提供凭证，发送意图或仅确认许可不能 arm。原 handoff ACK 丢失但原回执确证送达可正常接续；回执丢失/写入未知时按原 R 查并保留 UNKNOWN，重启只读原消费状态，零补 handoff，旧凭证不能用于新请求或新文档。 「原页面已收到交接」只消费该同原凭证的 Background 核销收据。许可写入回执和发送成功回执各自保留，任何实际动作的效果未知仍按原动作键查证。

| 动作 | 真凭证及停点 |
|---|---|
| 一次批准 | 原 R 的许可 ID、期限、原 epoch、pin 和 scope；批准前零 Run/B/Send，后恰一 handoff，读原账本和重启后的 settings/grants/epoch 全值。相同 scope 的新候选在无适用持续授权时仍待审。 |
| 重复、错身份、显式拒绝 | 重复返回原安全终态或稳定重复原因，零新许可/交接/Run。错 request/pin/scope 拒绝且原行不变。显式拒绝持久绑定原 R，零许可/交接/Run/B/Send。 |
| 撤权、换代、到期、写入或读回未知 | 写前失败零许可；写后到实际 handoff 前失效零 handoff/Run/B。已跨派发边界只读原账本和计数，拒绝后续受保护动作。撤权只有下述耐久读回才显示「已撤回」；未知时保持封闭。 |

E13 的全局暂停用现有持续批准（匹配且已启用）基线。取消本次、精确撤权、换代、关闭双序与 ACK 丢失用隔离的一次许可，初始无适用持续 grant；另设旧持续批准对照。每例独立 R/Host，保存原设置、许可和动作差量。
**E15 固定审阅对照。** 两条独立隔离新 R 都用 0.2.3、`send:false/returnMode:none`，保持效果、站点、Task pin 和非空白字符相同。A 项 JSON 字符串为 `" [WF-E15]\n\n leading  spaces 🕊\ntrailing "`，B 项为 `"  [WF-E15]\n leading spaces 🕊\ntrailing  "`。以 JSON 解码后的原 UTF-8 向量比较冻结参数、原审阅卡选择后从系统剪贴板读回的用户所复制文本，以及同 R 对应的 B composer 写后读回。不得经按钮直接从 store 写剪贴板来替代文字选择。④ 在真实侧栏实际呈现及选区中确认空行占独立可见行、首部缩进可见、行内连续空格与尾空格可选且复制保留。以像素/行几何和选择复制为两个判据。隔离负例仅改 CSS 使换行或缩进折叠，保持 JS 字符串及 textContent 相同。即使其他逐字比较通过，可见判据仍须失败。每例关联浏览器会话、原 A 文档及可信提交键／序号、原 Request、读代次／卡 revision、安装六元组、许可、同一 Run 和 B 目标会话／文档。换卡、换会话和旧挑战分别尝试，错配零许可、handoff、Run 和 B。正例分别真实审批，均零 Send。归档测试向量和相等判据，官网正文仍按观察器白名单处理。

E15 的取消用隔离屏障停在原许可已持久、handoff 尚未派发，真实侧栏原卡先显示同引用的「取消本次授权」。④ 从该卡做一次可信点击并读回原许可作废，再释放屏障，核对原 handoff、Run、B 和 Send 差量为零，以及长期设置写入计数原样。另制 handoff 已先派发的样本，原卡进「停止待确认」或只读查询，按已证明的原阶段记录，不能显示未派发。仅在账本注入取消不通过 UI 样本。

领取回执沿用原绝对 `approvalExpiresAt`，原 Authority 从经核账本读取。接纳等待及队列重试沿用同一截止。在原接纳事务核 requestId、dispatchKey、安装、权威许可代次、当前服务端时间及 provider 覆盖，首次接纳写入前再验。E13 在 claim 后、接纳写入及提交之间跨截止，要求拒绝或同事务 abort，并核零有效接纳、B 和 Worker。仍可中止则 abort；若已有 Run 但缺期限和来源覆盖证明，留原安全终态与不确定性，封 B/Worker/动作并退休原项。

开放 B 与 Worker 的必要凭证为原 Authority 在受信时钟观察到原事务正向 `oncomplete`，且该时点早于原许可截止并受同一权威原轮围栏持续覆盖。原证明绑定原事务、dispatchKey、Run、观察时间及 provider 裁决区间，持久读回后才开门。E13 覆盖按时完成、原 onabort 与零接纳、跨期 oncomplete、权威覆盖先失，后两组即使读到原 Run，也只留原安全终态和退役，B／Worker／动作零派发。

原 Gate 取得覆盖许可提交的权威凭证，持续授权对照也须覆盖其有效晋升。handoff 派发、arm、claim 复验当下原轮，并由原 Gate 向同 Worker 的 Broker/Authority 传不可外部构造的一次准入凭证，绑定原 user/assistant、branchId/revision/switch generation、身份、期限和覆盖本次原接纳事务的 provider 权威围栏。Authority 在原 `admissionKey` 事务前、活跃期间和原 `oncomplete` 观察处裁决，无须回排 Gate。已知换轮、断联、缺序或证据中断立即封门，活跃事务使用 T3 同一受限句柄 abort。Chrome 窗口和文档变化沿原围栏裁决。T3 的 close-only 只承接已证的正常关闭，原轮完整覆盖先获证的原事务并可确定关闭归因；独立分支失效或无法定序继续封业务门。
E13 在 claim 后、Authority 事务前和写后待提交分别注入同 document 的可信换分支、同 branch/revision 切回；失效先行须权威零接纳或同事务 onabort，零 B、Worker 和命令。再延迟分支通知或使其缺序，无法定序时关执行门及历史门，只用原键查原项，UI 显示「来源轮次待核对」或原已派发 UNKNOWN；确证接纳先行可保留原 Run，但旧来源的下一受保护动作零派发。留原轮代次、实际分支观察顺序、事务 ID 与原派发差量。

原 start journal 的 B/Worker 门和历史门初始封闭。Authority 持久提交且读回同 admissionKey 的期限内有效接纳证明，复核原事务、dispatch key、Run、原证时及围栏，才允许按当前权限开放。事务已提交但跨期、缺证明或不能定序时，仅按原运行结账与清理，不发历史权限。E13 分别中断于接纳已提交、证明未耐久和证明落盘未读回，重启只用权威同键读回；缺证明须保持 B、Worker 和业务调用为零，即使存在 Result 及槽释放。

Fill/Send 每次在原 Controller 目标校验后到实际 native 调用的最后同步段再核撤权、安装、目标代次及当前时间。撤销当次、范围撤回、Chrome 权限变化或安装换代一经可信观察，原 Worker 同步关受影响的读取与命令门；UI 即时收回已知失权并显示「撤回待确认」。已派发按原键对账，close-only 同样受撤权约束。

**撤权权威与恢复检查点。** 复用原政策／grant／scope／安装撤权权威及 Authority 恢复围栏。每种进入 Worker 的硬撤权事实须先有对应源的持久有序意图或单调世代凭证，Worker 收到疑似失效立即关闭内存门。原受信撤权入口以同一原键持久登记意图和顺序，再提交各源新代次／终态，Authority 回读后持久推进已对账检查点，UI 才显示「已撤回」。检查点在首次开放读写前及恢复时采用同一权威序列栅栏，绑定浏览器会话、Worker incarnation、覆盖的 source/scope、各源最后完整连续编号／上界、权威政策与安装代次、已应用位置及未决意图。每个源须证明影响旧权的事实与恢复比较共用其顺序，且未处理项可完整枚举。来源不能提供连续见证时，该覆盖域不签正向检查点。「撤回待确认」期间封权限及正文。

新 Worker 开门前在原权威序列栅栏读上界并逐源核前一持久检查点。前一 incarnation 仍开放也可恢复常规 MV3 回收，条件是同浏览器会话及源/作用域、从前一检查点至当前上界的全量连续事务已对账、无冲突或未决撤回，并按现行世代重判原项。普通回收不依赖退出标记。耐久意图已存在则仅按原键对账，已撤世代继续失效。内存已见失效但缺持久来源／对应区间不可核，或任一源缺记录、缺序、提交不明时，旧 V2 项保持「撤回状态待核对」，封旧读权、续签、接纳与未派发动作，照原键结账已派发效果。新请求仅在当前原权威从明确的受信栅栏枚举当前范围、证明无影响该范围的未决撤回、验证当前政策与安装身份，并独立取得新原提交、Request 和许可后受理；旧动作待对账继续碰原槽围栏。空查询、旧值或新进程本身不能解封。手动读权独立。E13/E16 配常规 MV3 回收正例（无退出 ACK）、内存见撤权未耐久的旧项封闭样本、意图已持久但写回执丢失的对账样本，并在缺连续性时测试旧读/发封闭、同范围新权无证零受理及已证独立范围新请求可用。检查点与原生回执待证。

准入最晚可启动期限只限形成有效接纳。已在期限内确证接纳后，原 Run 的执行截止采用原 Authority deadlineAt，并继续受原动作授权与硬撤权围栏约束。正文硬截止独立生效。隔离 E13 分别在合法接纳后、受权 Fill 前和独立获准 Send 前跨越原准入截止，在原 run deadlineAt 之前且所有动作权限有效时，只允许同次原动作一次。再以原 run deadlineAt 已过或硬撤权先到为对照，要求该动作零派发，已知未派发存原停止/超时 Result 并正常退役，已派发未知按原命令和 Run 对账。

原 Controller 与固定 adapter 把受审 composer 条件带入可信 locatorCommit。Fill 要求唯一、为空、无附件／生成／IME；先 focus 时在同步处理后重查。Send 另须受信发送许可、原文逐字相等与可用控件。B Content 在 setter 或点击前最后同步复查。因用户输入、附件或输入法拦截时，只有同 operationId 和 B 代次的终结 guard、完整计数及正向页面证据共同证明 setter 和 Send 为零，才显示「本次未写入 · 未发送」，按已证原因补充「检测到已有输入」「检测到附件」或「输入法正在处理」，保留用户当时状态。只有原写后读回确证才显示「B 草稿已准备」。同 Run 停止 Result 经退役及一次释放后保留只读，围栏解除后按正常入口发起独立新请求。已派发但效果不可证显示「已派发，结果未知」，同键只读或原停止，零补派。拟稿已证而 Send 点击正向拦截，显示拟稿已准备且未发送。

E13 两入口各取空 composer 成功例，以及最后 prepare 与 commit 间、Fill focus handler 中注入用户输入、附件或 IME 的独立反例。含正文仍空的附件与 IME 样本，证明不会显示草稿已准备。核原用户状态、guard、setter/点击及页面差量、停止 Result、一次释放和后续独立新请求。另丢原动作回执且效果不可证明，验只显示未知。

原站点 adapter 在最终 setter/click 前同一同步段复验固定 Task 的精确 HTTPS origin、空会话根路由及无既有用户轮，保持原 DOM、文档和目标 ID 校验。Send 许可允许的路由按已审原 B 从拟稿到本次发送前一刻的固定状态校验，任何无法证实的同文档导航或已存在会话阻断。E13 在脚本完成前置检查后改变同文档路由或插入既有用户轮，要求实际 setter、click、提交及补派零增量。

原 Authority 从已核验安装六元组、原动作及受审 Task 清单选择固定 adapter 策略，绑定原 Run、operationId、当前目标代次及实际顶层文档。固定 native driver 将该策略身份和最小受审条件带入同一 commit token；可信 Content 核对固定策略及同 token/目标再同步执行。缺失或失配关闭动作，任何调用者输入不得覆盖策略。原 driver 对终止守卫拒绝用专门终态直接结束，不回 prepare 循环。证据分别计 Chrome message dispatch、页面 guard、focus/scroll 和实际 setter/click。同版本换代、滚动后失效、focus 同步改值均验证零正文写入、零 Send、零补 commit。
可信 B Content 在实际 setter/click 前同一同步段复验原 Run 绝对 `deadlineAt`（原 Worker 保守校准）及原 Run/文档范围有序权限 fence。原 Worker 通过同一有序可信通道交付单调 fence 和绑序号 commit，原 commit 只核销一次。断连、缺序、失配、校时不明、已知旧代次、到期或已见撤权均拒绝；Fill 先 focus 后再次复验。Worker 撤权先于原 transport 则零派发。B 已见撤权先于 setter/click 则 guard 终结、零实际调用。若确定「Worker 已发 commit → Worker 已见撤权 → B 尚未收到撤权即动作」，原 journal 同时保留派发时的原许可/代次、Worker 撤权观测、B 当时最后一条 fence 和实际效果。B 本地尚有旧代次只解释在途顺序；撤权仍有效，不能当作撤权后授权或按零动作结账。

E13 用两个独立授权样本分别测 Fill 和 Send，在实际 transport 后暂停撤权交付（B 未见撤权），让原 commit 到动作边界。要认定在途作用已发生，须有同原 operationId、dispatchId、B 文档及当前 fence 的实际 setter/click 动作收据，并配直接页面效果（写后读回／实际提交），以同一可定序来源或保守校准证明顺序。要认定在途没有作用，须有同键的正向终结 guard 或权威封闭无动作回执，并以完整的最终 setter/click 和页面计数区间证零。缺任一项或无法定序时保持 UNKNOWN，不能从 ACK 缺失或最终 DOM 未变推零。原 browser/transport receipt 只证浏览器调用，B action receipt 只证最终动作边界，页面观察另证作用。配对覆盖 B 已先见撤权、B 仍旧代次但期限已到及动作效果无法确定。确认撤权立即进入保守期，所有分支零补派、零下一受保护动作（包括 Fill 之后潜在 Send），原项按已有 Result/退役路径只读对账。

## T3 · A 关闭与原 Authority 接纳

以 Browser Worker 原 Chrome 关闭监听器与原 Authority 两次原生 IDB 事务的结果裁决，分别是 Run/slot/start journal 接纳和执行登记。监听器在同步段失效原 R 的关闭 fence，早于任一事务开始时拒绝该事务。原事务活跃时只调用原存储层的受限 abort 句柄，绑定原 R、事务 kind/id、Run 或 admission key 和原 fence，不对 RPC 开放。原生 `onabort` 正向证明回滚，原生 `oncomplete` 证明提交。Authority 在同一可信序列记录这两个事务各自的监听观测顺序、适用 deadline、原关闭收据和相关身份，并持久读回。仅 abort 调用返回、已写 IDB 请求、Controller 已提交标记、物理关闭时间和 RunHost ACK 都不足以判顺序。关闭已被观察、abort 不可用且未有明确先前 oncomplete 凭证，或 Worker 重建后原顺序凭证缺失时，保持 UNKNOWN，封业务门，只读原项。导航、移窗及硬撤权继续独立否决。[原接纳写入](../../../src/platform/host/controller-methods.js#L1560) · [前置 Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L449)

| E13 顺序 | 继续或停止时的回执 |
|---|---|
| 关闭先被 Worker 看到 | 分别在事务前和事务已写待提交设屏障。记录原 R 的拒绝、事务回滚或权威零接纳、slot 无该 Run、Run/B/Worker/脚本命令/Send 零差量。证据中断标 UNKNOWN。 |
| Authority 先提交 | 原 Request/registration/host document/安装一致，同原 start journal、唯一 Run/resultId 和原 slot。关闭前只有 Run 接纳、未有授权执行登记时，零物理 Worker 和第一条命令，退休原可核 B。执行登记的正向原生 oncomplete 先于关闭且原许可为 none 时，只能继续原登记 Worker 身份与原槽；ACK 不是分界。 |

接纳后到物理 Sandbox Worker 构造前，原 Authority 先持久登记原 R/Run、唯一预留 Worker 身份、原 Offscreen Host、ownerEpoch、原槽、原一次启动 token、已绑定 B 和撤权代次。此为授权执行登记，提交及顺序证明读回前不发可构造 Worker 的许可。原 RunHost 扣住 Sandbox 构造及 `controller.execute`；原 Sandbox 的 `bound/worker-created` 仅在该许可一次核销后回证同一物理 Worker 身份，业务命令还须持此证明。关闭在执行登记前获证时，Worker 构造计数和第一条命令均为零。仍可查原 B 初始化及结账，已派发的浏览器动作按各自原键对账。E13 分别在尚无登记、登记写后仍活跃、oncomplete 后未到 RunHost ACK、ACK 后分别关 A，并配对硬撤权。

两个 ACK 以各自原 journal 裁决。`start ACK` 是原 Broker 的接纳／初始化答复，绑定 `admissionKey/dispatchKey`、原 R/Run/预分配 Result、原槽和目标初始化处置。`执行登记 ACK` 是随后的原 Authority 执行许可答复，绑定同一 Run、原登记事务、原 Host/ownerEpoch、原 Worker 身份与一次 token。原 Host 先取得 start ACK 才能首次请求执行登记，两种回执各有原事务读回。执行登记 ACK 独失时，原 `oncomplete` 明确成立且不晚于 A 关闭，并且同 Host、原 B、原槽及当前权限仍有效，原登记读回可代 ACK，迟到 ACK 共用同一次核销。只有权威正向证明原 Worker 未构造并能核销同一 token，才首次构造；仅在原命令 journal 确证 execute 未派发并可消费原执行权时首次 execute。已构造或 execute 已派发只对账原事实。

start ACK 在原 Host 从未接受的情况下丢失，封首次执行登记和构造，只查原初始化、Run 和退役。两 ACK 在外层均不可见时，先查原 Host 是否已实际接受 start 以及其后执行登记。原 Host 未收到 start 时也不可能存在合法的执行登记 ACK。两者都有才按执行登记 ACK 缺失分支裁决，任一缺证或顺序冲突即封首次构造，只读和退役。A 先关闭、执行登记 `onabort`、两者顺序不明或硬撤权均封执行。E13 在原 Broker／Authority 分别丢 start ACK、执行登记 ACK、外层两 ACK（分别有／无原 Host 接收链）并交错 A 关闭和硬撤权。归档事务、关闭、原 Host 接收、token 核销、构造、execute、首命令和清理，核每个准许的首次动作至多一次。

接纳之后将 B 的创建和首次导航作为两个独立 Chrome 派发。尚无关闭前执行接纳登记时，A 关闭在创建前被观测，记 create not-dispatched，B 为零；原 tabs.create 已发、A 关闭先于 tabs.update，保留原 create 结果，记 navigation not-dispatched，退休原可确认 bootstrap；首次导航已发再观察到 A 关闭，仅读原 create/navigation journal 与实际 B/顶层文档回执并退休。三组都须证明零业务命令。未知哪个浏览器边界先发生时按原副作用停留 UNKNOWN。E13 用原 creationId 分别取 create、navigation 的双计数。

②与原 Authority owner 在真实 Broker 路由取两序原账本、Run、slot、B/create、Worker 和命令计数，③投影，④只读核对实际候选。

## S4/S6 · 原 start fence 与 Worker 退役

**逻辑接纳、存储与派发。** 原 Authority 沿两个已有入口以可信调用类型、原命名空间和原 requestId 得出单一逻辑 `admissionKey`，贯穿队列、Host 重启和整个原 Request，独立于尝试序号、dispatcher 派发键、ownerEpoch 和 `@slot`。现有存储可用不同主键分别保存该键的唯一处置、每次尝试的命令 journal、Run/Result 及槽；同一事务用唯一逻辑索引串行回查及写入。每次允许的尝试才有独立 `dispatchKey`，序号只分隔其传输及证据，溢出、回滚、复用、缺号或无法核对原处置时封闭，不归零、重命名或创另一逻辑键。原 Authority 同一事务在接纳时绑定唯一 Run、槽、start journal 和 `admitted` 处置；若能正向证明原尝试未启动，则同事务关闭该尝试、设置 `not-admitted-final` 或严格受限的 `waiting-resource` 处置。只有抢槽的确定性未启动关闭可留下同许可、同期限、一次继承凭证，供原队列下一尝试；尚未证明的 disposition 保持 UNKNOWN。暂存槽、pending/0、超时及空读都不消费、释放或更新逻辑键，已接纳的键永久对回原 Run。E09 同测旧尝试迟到／重启、等待凭证争用与序号边界，验证同 Request 最多一 Run。

Web Flow 在原 Worker 持久读回发送前 journal 后，才向 Offscreen 交付 start 凭证。journal 绑定 `dispatchKey/admissionKey`、原 R/许可、原 Offscreen 注册/document/session、起始摘要及已预留的发送资格。原 Broker 后续独立记待接手和实际接手。原发送前 journal 同时供 Broker 记键前的封存与接手裁决。旧数据无键、记录失配或存储不明只保留 UNKNOWN，或凭原 Authority 正向关联读原 Run；禁止补键或重新发。E09 在预写前、预写后发送前及 legacy 不一致分别验零发送、原键链及只读对账。

RunHost 仅在自己确实已发原 start、具 `reconcileAdmission` 且回复 UNKNOWN 时发原 fence 请求。真实 Broker 完成 Host 和原 R/pin/scope 验证后交给原 Authority dispatcher。仅接收方确认收到并验证该实际 start 后，在原 commandJournal 写 dispatcher-received，绑定原 registrationId/host instance/document/browser session、requestId 和规范化 start 摘要。Broker 仅写意图后未交付或接手证据不明，返回 UNKNOWN，只有下述原键封存或正向接手证据可改变原裁决。接手记录早于实际接纳事务；后者核对同一接手记录，以同一 admission key 与 fence 串行裁决。确定拒绝写原 rejected，禁止把已知拒绝转换为未知恢复。收到 fence 时重新核对原派发键、原 Host 与原 R、无确定拒绝。Authority 在原 admission key 的原子事务返回已提交的原 Run 或证明 not-admitted 并封迟到接纳。换 Host、仅领取、最终拒绝、仅自报 UNKNOWN 均不能写 fence；无可信派发键保持只读。原 Host 未确证接收 start ACK 时，只对账／退役原项，零首次执行登记、物理 Worker 和补 start。两种 ACK 与原 Host 接收链依 T3 裁决。E09 注入实际 Broker 的仅领取、复验拒绝、派发意图已存但 dispatcher 未收、dispatcher 收到尚未接纳、接纳后丢 ACK、换 Host、重复 fence；比较 journal/slot 和副作用计数。现有入口夹具在 start 之前也能通过核验，仍需收紧。[原 RunHost](../../../src/run-host.js#L84) · [原 Broker](../../../src/platform/host/broker.js#L237) · [现有夹具](../tests/chatgpt-background-ingress.test.mjs#L218)

真实 Broker 的原 dispatcher 记录绑定两个入口。Web Flow 多验原 Offscreen R、permit、scope 和安装 pin；「我的」按原可信侧栏 registration/document/session、可信手势的原手动 requestId、同一 dispatch key 和原安装 pin。原手动入口已有 RunHost 对账方法，两条各丢一次 start ACK 并交叉 Host 各拒一次。只有原 Authority 账本和原 slot 能证未接纳才写 rejected；原接纳事务已提交时，如果建 B/首导航或绑定明确失败，返回「已接纳，初始化失败」及同一安全 R/U/S 和真实退休证据，若错误通道裁剪身份，从原已认证对账读取。E09 分别复查接纳前明确拒绝、接纳后明确初始化失败、接纳后 ACK 丢失，三组都零补 start/Worker。

共享 Broker 在收发同一次 start 时由真实 Host 类型、原领取凭证或已有 Cloud/计划/安装服务凭证判定调用类型。确认是 Web Flow 的 start 必须能读取同一原 Ledger 行、permit、来源、Host、安装 pin 与 scope。缺失、不可读、同键冲突或换代时拒绝该身份进入其他 start 分支。只写原拒绝或 UNKNOWN 原因，Run/B/slot 零新增。不能由调用方填类型标签来冒充手动、Cloud 或计划，也不能以未找到 Ledger 行推断合法手动。E09 经真实 Broker 做失踪行、坏存储和不匹配 pin 的隔离例，再对照合法手动、Cloud、计划与现有安装服务沿各自凭证接纳。

**已发出但未证 dispatcher 接手。** 原 Host 在线时，可经原可信控制通道对一个 `dispatchKey` 请求封存，提交与本地原 pending 指针匹配的原 `admissionKey/dispatchKey`、发送摘要、原注册/document/session；接收方认证同原 Host。Host 已失联则凭原发送 journal 与已失效的同一精确注册走本路径。Authority 在接手登记、接纳和封存共用的原 `admissionKey` 事务核原发送 journal、已知 Broker 意图、原 Run 与原槽。封存先赢且权威确认无实际接手、原 Run 和槽占用时，写该派发键迟到拒绝并出具「原键已关闭 · 未启动」回执，只解除对回原键及 Host 的那一个本地等待器。Host 仍可接独立新请求。接手先赢按其原 dispatcher fence／Run 对账。缺原键、凭证、读回或顺序证据保留「启动待确认」。E09 在 Broker 记键前且原 Host 活跃、原 Host 失联及 Broker 已记键三个位置各测封存／接手双序，只交付被拦的原消息，核旧项零补 start/B、仅对应等待器解占、独立新请求继续。

**手动开始收据。** 原可信侧栏同步捕获点击、固定 requestId 与 start.deadlineAt。原已认证 controlBridge 在独立于 RunHost `client.ready` 的控制路径，请原 Authority 在既有接纳 journal 写并回读 `prepared` 收据。收据绑定原浏览器／普通窗 incarnation、侧栏注册/port/document、可信点击、安装六元组及原截止，只存安全字段；初始发送资格封闭。仅收据持久读回后显示可复制引用。接收回执未知时 UI 显示「开始记录待确认」，不承诺引用可查询，也不发 start。真正的 transport 必须先经同原 admissionKey 持久读回一次发送资格及原派发身份；权威读回仍为 prepared 且封闭后可确证未发；缺收据或读回失败不能推断。

原 controlBridge 把该原操作绑定到原安装、参数面板操作实例和原窗 incarnation。在第一下点击同步占用此操作，读回前重复输入只读原状态。新侧栏在开始按钮可用前从原 Authority 核同窗同一参数入口的未决操作或权威无未决项，查询失败保持停用。E09 在 `client.ready` 前、收据延迟及读回丢失分别注入双击、连按 Enter、鼠标键盘切换及同原窗重开。记录原 Request、start、Run 和 B，第二项四项均零。原权威收据到达终态并满足用户操作节的重开条件后才允许独立新点击。

同原普通窗重开的新可信侧栏由原 Authority 核当前唯一 context、当前手动读权、原窗 incarnation 与同一开始收据；旧注册不可接纳。原端口已销毁且旧注册已失效时，原 Broker/Authority 先在同 admissionKey 原子封旧注册的迟到接收、核 Run/槽及原发送阶段。`prepared` 仍封闭并确证无 Run/槽时出具原未发送收据；发送资格已预留时只凭同键权威封存或原 Run 对账，缺证「启动待确认」。E09 在 `client.ready` 前断开并销毁旧侧栏、Broker 记键前拦已发原消息和确证未接纳／迟到原 Run 分别验证。重开同原窗可用原引用、原截止与原安全阶段只读查回，旧注册迟到零接纳，另一窗无读取权。此查询零 start/B/Send；旧槽确证清除后独立新点击可接纳。另中断于收据写入未读回，验证无可复制承诺且零 start。 重开时的空读不得解除锁。须由原 Authority 在同参数入口操作键的原串行边界核本窗唯一侧栏且封旧注册的迟到准备，再返回正向无未决操作；任一环节未知仍只查原项。
**已发 Worker 启动许可、未确证创建。** 恢复本地原等待器之前，在原 Authority／Offscreen 注册生命周期锁内比较并封存同一 Run/Host/document/session/ownerEpoch、启动 token 和原 start journal。原 Offscreen 可信注册必须正向确认该原 token 未进入 sandbox 构造、以同一原栅栏不可逆地使注册／token 的旧启动资格失效，并持久读回封存及零创建收据。创建先赢则沿同一原 Worker 终止凭证结账；封存先赢则原 token 的迟到命令零创建，原 Authority 才能以未创建回执退役并允许匹配的 RunHost 本地解占。旧注册无法取得正向凭证、回执丢失、没有事件或超时均保留未知，不把它们当作未创建。保留下方精确原 Host 消失的独立退役路径。E09/E13 串起发证、封存／创建竞争、旧消息迟到、释放和本地解占；证新独立请求可继续且旧项零补派。

| 退休观察 | 同一原 Run 的处理 |
|---|---|
| 退休 ACK / 正向未创建凭证 | 原 ACK 或原未创建证据绑定 runId/owner epoch。原 finish 持久化同一 Result，原 retire 验证同一 B、一次释放与交还。没有看到 Worker 事件不能断言从未创建。 |
| 退休 ACK 超时或未知 | iframe 清理不足以证明 Worker 已退休。原 finish 以 `workerRetired:false` 封命令并可存原 Result；原 slot fenced，`pending / releaseCount:0`。UI 分开显示执行/持久结果和待退役。零重发、零新 Run，未证前不交还。 |
| finish/retire ACK 丢失、超时后原 Host 消失 | 先按原 snapshot/journal 查同一 Result、retirementId、slot 与已派发效果。超时清理已关闭 port，随后不等该通道迟到 ACK，也不重发不同参数的同一次 finish。复用原 recoverControllers/loseControllerHost，在 Chrome 成功返回的完整上下文清单确证原注册所持精确 hostDocumentId 已消失后，Authority 按原事务结算同 Run，释放至多一次。原 Host 仍在或 inventory 不可读均保留 pending/0；跨会话 B 无法证其身份时用原 quarantine 路径，不能关闭猜测标签。UNKNOWN 效果保留。 |

原 RunHost/Sandbox/Authority owner 验正常 ACK、确认未创建、超时有/无后续证据。候选测试跨实际 RunHost/Broker/Authority；当前直连只证明原 Run 可以保有 Result 与 pending 槽及后来一次释放。[原清理](../../../src/scripting/sandbox/controller.js#L85) · [原门禁](../../../src/platform/host/controller-methods.js#L2134) · [现有直连测试](../../../tests/framework/k3-controller-authority.test.mjs#L1100)

**原 Offscreen 仍在的恢复。** 原 sandbox 确认终止时，将绑定原 Run/ownerEpoch/启动凭证的终止事实由原可信 Host 经独立的可信回执路径写入原退役 journal，再给正常清理返回。原 Run/Result/retirementId 一致时此证据可供原 Authority 再次读回并完成原 retire，外层 ACK 丢失不需补发 finish 或业务命令。若 sandbox 内层 ACK 丢失且原 journal 无该凭证，原生命周期可在现有 Offscreen 队列及 admission lock 内安排一次限定恢复关闭。先证明原 Result 已保存、原 Run 处于 terminal/pending、业务命令门已封、原槽只指该 Run，请求精确绑定同注册/session 的唯一原 Offscreen documentId，且该文档无并行处理的领取、运行或结账。新请求保留排队。复用原生命周期阻止后台新建或接纳至恢复查证结束。不能从「仍有唯一 Offscreen」推断就是原文档。上下文有遗漏、同域竞争、原文档身份无法验证或任务仍活跃时保留 pending/0。

仅在持有上述围栏时调用一次原 `offscreen.closeDocument`。完整 Chrome 上下文清单确证原文档消失，由原 `loseControllerHost/recoverControllers` 校验同一 Run、原注册和 slot，保存一次 release 及 B 交还或隔离回执。close 回执未知时只查原关闭意图、上下文与退休；零再关闭。退役超时、原 Host 断开或 Worker 恢复可启动原有查证，读取历史不触发副作用。E13 分别验仅丢外层 ACK、仍存活且原文档可安全关闭、仍活跃或清单失效时 pending/0、完整清单确认消失后原 Run 一次释放。各时点保留同一 Result，新 Offscreen 能否创建需另取下段的全局 fence 回执。手动可见 Host 仍由用户关闭，原文档存活且缺终止证时保留 pending，原面板正常关闭后走消失查证。

**新 Offscreen 的独立创建围栏。** 原 Browser Offscreen 生命周期 owner 在既有 runner lifecycle 队列和 admission lock 管理；原 Authority owner 继续结算旧 Run。关闭意图持久绑定旧 runtime incarnation、原注册/session/document、原 Run 和 retirementId，所有 Offscreen 创建、恢复与接纳入口共享。原文档确证消失、同 Run 的 releaseCount=1、原 Result 已保存，各可更新旧 Run，不能由此解除新建围栏。原意图为 reserved 或 close 调用后无确证时，仅下列原生正向证明可解除。

- 原关闭操作有可信终态，或原平台证明该实际调用严格绑定旧 documentId，不能作用于新文档。全局无 documentId 参数的 `offscreen.closeDocument()` 不能自报作用域，当前亦无此平台保证的证据。
- 固定受信 runtime 或隔离测试监控确证原调用所在的旧浏览器进程生命周期已真实结束，新浏览器运行时已获不同的不可变 incarnation。证据关联旧调用和旧 Chrome 进程身份、不可复用的 OS 进程实例锚点、受信的终止观测、新 runtime 身份及同 Profile 承接，全程拒绝 PID 重用和并行旧进程。仅 Worker 重启、扩展重载、port 断开、上下文为空、新窗口、时间经过或应用推断均无该效力。隔离固定监控证明该情形时仅关闭该固定候选用例，生产路径没有等价的受支持可信终止证明时继续挡住，不借夹具结果作为运行时证明。

原 Worker 退役 ACK 等待为现有 3 秒；原验收观察上限为旧 Run `deadlineAt + 30 秒`，仅结束观察。未证解除时，新 Request 显示「后台关闭待确认 · 本次未启动」，仅可查自己的原引用和截止。未批准按原 Request `expiresAt`（接收后最多 10 分钟）到期；已批准等待最迟到 `min(approvalExpiresAt, expiresAt, 已存在的原 start.deadlineAt)`，无 start 时忽略该项。到点显示「审阅已到期 · 未运行」或「授权已到期 · 未运行」，此处仅适用于新建围栏挡在该新请求任何派发之前、有零派发确证的分支。其他未知仍依原 journal。全局围栏不因任一观察／请求期限解除。无受支持证明时这一停点持续可见。恢复后原队列仅可接续仍有效、从未派发且满足原队列资格的请求。过期请求保持终态，不重提；下一次独立新请求仍需原许可。[现有生命周期 owner](../../../src/cloud-control/runner-lifecycle.js#L55) · [原 Worker 退役计时](../../../src/scripting/sandbox/controller.js#L88)

原关闭意图区分可确认无调用的 prepared 和调用前持久落下的 reserved。准备状态可在同原生命周期锁内推进一次，前提是确认该路径没有 reserved 就不可能调用。reserved 后到调用或 ACK 之间的中断一律未知，零补关。旧文档消失未证时旧 Run 保持 pending/0 和「结果已保存 · 关闭待确认」，已证消失可按旧 Run 路径结算为已释放。E13 用独立例分别中断 prepared、reserved 尚未调用、实际调用已派发而未 ACK，分别记录原键与实际 close 次数。对后两例在旧 Run 一次释放后保留新请求围栏，Worker 重启与扩展重载各证不能解除，真实终止旧浏览器进程并以固定可信监控读回旧／新不可变 incarnation 作正例。有原调用终态／作用域证明的路径也独立验证。验证未过期的新请求恰一合法新建，先到期的请求仍为原终态、日后独立新请求可继续，所有旧项零补派和零补关。缺有效进程或原调用证据时，明确记录新请求受阻及恢复人，保留实施阻塞。

原 Host 仍存活时，从原控制通道只读原 Run/ownerEpoch/retirementId 的 release 回执。同一 Host 的 pending 指针、Run 和 retirementId 均一致且 releaseCount=1 时，原 RunHost 原子清除该次本地 active/settlement 等待，通知现有 Runner 解除对应 executionPending。其他等待器、失配或读取失败不受影响。该回执只含原安全结账身份，正文撤回不妨碍确证释放。E13 单独丢外层 ACK、保持原 Offscreen 及连接存活，读同一 Result、全局释放一次、本地解占一次，下一独立新请求沿同 Host 进入常规队列，原项零补派。同 Run 的重复回执不再解占。

原 Authority 的终态事务关联原执行 ownerEpoch、终态 ownerEpoch、终止证明摘要及派生 retirementId。原释放事务在 `releaseCount:1` 与释放原槽的同一次提交中，持久绑定原 Run/Result、retirementId、原 B 顶层文档及放置代次，写明确切 `retainedTarget` 或隔离处置；无 B、身份不明或不满足交还条件时写无交还证据与安全原因。恢复只消费该处置，在显示线索或激活前重验当前 Chrome 身份。无完整事务回执不得显示已交还或操作原标签。E13 在释放写未落定和已提交未返回 ACK 各中断一次，前者按 pending/0 或未知对账，后者重启只读同 release 和原交还/隔离，零重复 release、临时补交还或替代激活。错代次、错 retirementId 和重复回执零增量。

原释放回执同时明确不可变的原 `admissionKey/dispatchKey`、槽绑定与原执行 ownerEpoch，供槽复用后的机器结账匹配。只在原事务证明 releaseCount:1 时以回执确认原资源释放。

原 Offscreen 已证消失时，原 Worker 仅凭原 release 回执校验原 R、Run/Result、执行 Host 注册／文档、安装 pin 和 `returnMode:none`，在原 Authority 的机器结账路径恢复原项。保留 Run 终态和未知动作，零 A 派发、零回填和零重执行。E13 丢内层 ACK、确证原 Offscreen 消失并重复唤醒，验原 Result、一次释放、原 R 的 not-required 及另走 T5 的合法 close-only 回看。缺原关联则保留 UNKNOWN。

**机器结账证明先于清理。** 原 Authority 接纳 IDB 事务与原 Run、预分配 Result 和槽同时持久化内部最小冻结证明，绑定 `requestId/admissionKey/dispatchKey/runId/resultId`、安装六元组、原认证 Host、执行 ownerEpoch、不可变原槽绑定和对 `paramsWire` 的受信摘要及结账所需效果（Web Flow 为 `send:false/returnMode:none`）。无原证明视为接纳材料不完整。首次校验 Result 从原 start journal 读此证明，槽已释放／复用时以原 journal 与同原槽绑定、原 `retirementId/releaseCount:1` 的不可变释放回执复验；当前槽的内容不参与旧项裁决。校验并读回原 Result 的耐久回执后，由原 Ledger 按原键局部合并持久结账和交付 `not-required`。Ledger 可先按 T5 清明文，结账证明独立保留至旧键结账完成，永不进 UI、快照和历史。Result 可先确证而退役仍 pending/0，迟到释放只推进原键的安全字段，保留最新撤回／清理标记。证明缺失或不匹配时只读对原项，禁止重建、重复释放或恢复正文。

E13/E16 隔离重启覆盖 Authority 接纳回滚、提交但 Ledger 未关联、Ledger 写已发未读回、已持久 Result 校验但未结账。加一条先于首次 Result 校验的清理序列：撤权或正文到期先清参数，崩溃，原槽释放并被独立请求复用，原项才迟到校验与结账。用原 journal、原 Result 和不可变 release 回执核幂等恢复、已有历史权限仍封闭、无复活正文且新槽不变。另配对 Result 已存且 pending/0 后迟到释放、并发撤权及重启、错 retirementId、重复和写回执未知，核同原 Result、一次释放、零新增索引/Run/A 派发。Ledger 结账后清理中断只补同键清理。逐点记事务、事件顺序、UI 停点和差量。

**只用于隔离夹具的故障屏障。** 每条 E09/E13 用独立新 R/Host，原步骤先发 barrier-ready，记录候选 revision/原 R、阶段（写事务是否仍活跃或接手是否提交）和计数基线。夹具控制器凭一张 release token 只注入一次关闭/丢 ACK，再只释放一次。看门狗是就绪后至多 15 秒，运行边界已有 Run 时再取 run.deadlineAt 较早者。针对跨准入期限的样本，安排 `approvalExpiresAt < 计划放开时间 < 夹具看门狗截止`，准备时先记录三个时间点并读回原 IDB 状态。此样本以 approvalExpiresAt 触发原保护，夹具无权延长原许可或 Run 期限。超时只解绑本例 hold 和结束测试。未命中指定边界或序列丢失记 UNKNOWN。清理仅本例已证拥有的资源，原 Run/Result 和账本保留。

E13「已写待提交」分别作用于原接纳及执行登记事务。隔离依赖在同一 IDB 事务发一个已有安全键的只读请求，在该请求的原 success 回调中只要 hold 有效就追加一个同事务只读请求，使回调让出后仍有实际 IDB 请求待处理；不用普通 Promise 或另开事务保活。第一个请求挂起且业务写已发、尚无 oncomplete 时发 `barrier-ready`，记录原 R、事务 ID、kind 及请求链。控制器只关闭原 A 一次，Worker 真实 onRemoved 调同事务受限 abort；随后解除 hold 并依据同事务原生 onabort 或 oncomplete 判定。夹具看门狗到点关闭续排并读原终局，不延长许可；事件未送达、事务已提交、序列不明或无法证同 id 时该中止分支不通过，留原停点。接纳回滚须零 Run/槽/start journal，登记回滚须同 Run 无登记、零物理 Worker 和首命令；各自原键结账。无保活导致事务先 oncomplete 的独立对照不得被误判回滚。

故障屏障只由原隔离测试入口注入现有生命周期依赖，固定日常 Developer 和官网构建中不注册屏障 handler、测试 port 或回执凭证。命中时再核专用隔离候选、原测试进程/profile 指纹和本例 R。E16 的丢通知、续签延迟与渲染暂停同样只注入已核的隔离连接及侧栏渲染目标，观察端单独存活。任何一个身份不符停在注入前。E09/E13/E16 留同版依赖和打包入口检查，并从网页、沙箱、普通侧栏 RPC 和 Developer 模拟各试同一测试能力，拒绝且零屏障、事务 hold、渲染暂停、Run 和业务写入。

## T5 · 历史 scope 与原 Run 对账

原可信 Host 按真实当前读者、来源、权限及原有效接纳证明筛选历史请求。正文与安全行分开，均用下述服务端短租期。合法 close-only 只延续原有效读取权：同原 A 窗、原 `returnMode:none`、原授权执行登记、T3 关闭顺序及原 history grant 均须确证。A 关闭不产生新权限。另窗、同 URL 新文档、异浏览器 incarnation 及仅有引用均无权。

**原 Authority 的所有快照出口。** 在原接纳事务记录受信调用类型，以已核准入凭证将 Web Flow Run 不可变地关联原 Trigger Ledger Request、原执行 Host 注册/文档/session 与安装 pin。归属由 Broker/Authority 真实路由和原记录给出，Task ID、参数和由调用方填写的来源字段均无权标记。对历史数据，可用原账本与原 Host 准入凭证证明归属的行沿该规则。归属缺失或冲突的行只保留经授权的安全状态，正文不发。对 `snapshotControllerRun({runId})`、`{requestId}`、`{}` 共用 Authority 投影。定向调用的主行及附带列表均限该原项，遍历列表时每行同样校验。`run`、`runs`、`results`、下载回执及 slot/拒绝信息在返回前一并重构，禁止在旁字段泄漏失权目标、URL、参数或正文。共享 slot 只报不可辨认的占用状态。

原 Authority 先作同一资格与当前代次裁决，再按出口投影；单项、全量、历史、旁字段、下载和诊断同时适用。通用 `snapshotControllerRun({runId})` 与全量快照中的 Web Flow 记录，最多出本读者有权的安全投影，原正文只在可信 Web Flow 的受权单项历史展开。原手动结果沿原手动权限继续可读。机器结账只走 S4/S6 原内部路径，用原身份与原键，不参加任何产品读取。

**close-only 的读取者。** 原审阅说明：满足有效接纳与 T3 close-only 时，关闭 A 后可从原窗可信历史查原项。Authority 复验签发时绑定的原窗读取权、browser/window incarnation、当前窗和唯一 SIDE_PANEL。原窗重开可信侧栏可用新 Host，原执行 Host 仍绑定原 Run。窗已重建、连续性不明、另窗、同 URL 新文档或只有引用均无权。列表、引用、展开和批末同门；待审预览和批准只走 D-03 的在世原 A 谓词。

| 响应 | 服务端字段和 UI 行为 |
|---|---|
| 默认列表/诊断 | 可访问引用、时间、taskId/version、已核执行/持久/交付/释放、已证 Run/Result ID、安全原因码。来源仅受权别名。Content 只取原同文档同 R 的状态。 |
| 获准单项展开 | 可信 UI 按原引用选单行；服务端复验原范围、当前期限、原 Host 和安装，按原 Run/Result 定位 Durable Result，只构造受权结果及必要受权会话引用。候选/参数只在单独的原待审入口披露。 |
| 部分或整体失权 | 仅正文硬截止到期且安全行仍获准时，各出口只返回同一安全投影，原状态行显示「正文回看已到期」及权威「状态可查至」时刻。安全权提前失效或到实际状态截止时，列表、直接引用、单项、全量及旁字段均移除原行、期限和缓存，直接引用显示「此请求已不可查询」。 |

UI 以原 requestId、来源、scope/policy 代次和正文／安全行独立读代次维护状态。收到可信失权通知、校验出旧代次、读回失败或连接丢失时，在同一受控提交清 DOM、展开、缓存及可访问树字段。敏感区持焦时，仅正文失权而原安全行仍受权则焦点回该原引用，安全行失权则回当前区标题。前台／连接恢复时先收回再重验。手动结果沿原权限读取。②负责历史服务，③及可信 UI owner 负责同步收回、投影和焦点，④取原实际画面／AX。[现有服务](../../../src/page-events/web-task-ingress.js#L502) · [现有 UI](../trusted/CurrentTask.tsx)

**服务端响应与撤权顺序。** 正文响应和失效通知使用原可信 Host 同一有序 port。服务端最后一次同步核验与发送共用授权读取边界，按同一连接单调 readSequence 排序，携带该行权威 policy/scope 代次。UI 接收时在同一同步 reducer 核对本地读取代次及期限，只接受当前连续序号；渲染提交再次核验待呈现状态，不能让异步详情回调复活先前已作废代次。若先收到失效，旧响应不入 DOM；若获准响应先按合法顺序提交，允许在新失效尚未送达前显示，收到该事件立即收回 DOM/缓存/展开及焦点。已知本地切换和到期优先，不等 port。批末复验前、复验后但渲染前、已展开后三时点都验；连接断开、乱序、丢序号、重连先收回再重新授权。不得把信号仍在途推断为屏幕已清空。

可信服务分别签发正文租期和安全行租期。两者都取服务端签发时刻加 5 秒与各自原硬截止的较早值，并绑定原读者、scope、原行、连接序号与对应读代次。安全行租期从列表／原引用首次渲染前起独立生效，覆盖请求引用、Run/Result ID 与状态。客户端校准至本地最早可能截止，任何新 render/读取先核期限；失权通知静默丢失且 port 仍在线，也到点收回安全行和缓存，直接引用待权威重验，无权显示「此请求已不可查询」。续签只更新权威元数据，不以到达时间起算，过期代次、失联、校准不明或晚到续签不得复活。失效投递失败立即关原 port。无法运行清除回调时，按下述真实呈现判据记录屏幕证据。

每次续签在原 Authority 复用本投影首次读取的现行围栏。历史正文／安全行复验原读者、原来源或 close-only、同键期限内有效接纳及当前安装／scope／权限；未接纳实时项验原实时权限，待审正文还验 D-03。最后核验和同有序 port 发出在同一同步段，旧缓存无法签新租期。保持 port 在线且从未展开正文的 E16 反例，分别在续签前撤权、换代和改 scope，并丢最后失效通知：新签发零，旧安全行租期到点原引用/ID/状态及缓存一并收回；迟到续签零恢复。另测合法续签与正文到期安全行保留。

待审全文、候选、精确参数及预览缓存也走有序 port、正文租期和读代次，但每次披露仍须 D-03 原待审读者谓词。硬截止取原待审权的较早值。卡 revision 改变、切文档、撤权、批准或拒绝清敏感展开和缓存；安全回执依独立安全行资格。E15/E16 在待审卡保持打开时切原文档或撤权、丢最终通知、再投旧代次，租期终止后正文、缓存和批准资格均不能复活。


E16 分别固定待审「查看本次拟稿」和历史「查看完整结果」的真实 ROI，并各有焦点置于敏感控件的用例。逐 ROI 验主动投递撤权（距原到期至少 500 ms）、正常到期、丢最后通知并停续签、迟到续签、可见却暂停跨截止。无正文展开的安全行另测同一撤权投递和丢通知。记录服务端确切停止披露、可信 port 失效帧到达及序号、清除提交、最后含敏感内容画面、首张无敏感内容实际呈现、实际 AX 树与焦点、缓存/readGeneration。待审同时核旧批准控件不再可达。正文单独失权核实际焦点落到仍受权的原引用；安全行失权核实际焦点回区域标题，AX 无旧正文、原引用、ID、状态或敏感控件。

**实收撤权与租期各有判据。** 已投递样本从可信 UI 接收失效的时刻起，在同一事件处理中作废读代次并提交清除。首张可确定在到达后实际呈现的原目标帧须已收回，即使帧在到达前已排队。到达前已实际呈现的在途帧可分列为旧画面；跨界且无法定序留 UNOBSERVED。按同一校准时轴，到达后至多 100 ms 须有可判定的实际画面收回及 AX 树清除、焦点归位的实证。到达后确证出现旧帧、实测逾界仍保留旧画面／AX 或焦点错误为 FAIL；缺实际覆盖不判通过。丢通知及自然到期样本改锚服务端原租期截止，首张可确定在截止后的实际帧和首次可核 AX 均须干净，100 ms 为取证上界，应用不可延迟到它。时钟校准误差与对应采样间隔之和须不超过 100 ms，单凭 DOM、缓存或截图索引不可代替实际呈现和 AX。

**暂停裁决。** 对两个 ROI 分别记录服务端到期停止披露、暂停期画面、实际恢复首帧与首份可核 AX。暂停期间确证截止后旧合成画面仍可见，记「截止后仍可见」及最后可见区间，屏幕在截止时已清空的断言判 FAIL；无连续覆盖时精确消失点为 UNOBSERVED。该残留仅在确证属于暂停时可作为单独观测保留。要求同期服务端零披露、旧缓存不可复活，实际恢复第一张呈现无旧内容，恢复后 100 ms 内实证 AX 清除和焦点归位。已知恢复后出现旧内容为 FAIL，首帧、最后可见帧、AX 或定序缺失为 UNOBSERVED 且阻塞。用户截止文案仅承诺服务端停止披露；若声称暂停中屏幕也到点清空，须有独立于暂停渲染的可信遮蔽及其呈现实证。正常样本通过实收撤权与到期的画面及 AX 期限、暂停样本通过上述独立恢复门后，才关闭两个 ROI 的 E16 实施阻塞。

**E16 首帧能力预检。** 固定隔离 CFT 构建及二进制摘要、Profile、原 Chrome window 和 native 窗、可信侧栏 Host/document 和无敏感正文 ROI。先用同版本源码或官方 trace 说明和本二进制枚举确认实际可用渠道。只采用能取得实际呈现反馈／token、原目标映射、连续呈现序与丢弃／溢出元数据的浏览器原生观测。恢复标记选由固定 browser/native 调度方确认同 target 的真实 resume ACK，或同一经校准的受信单调时间轴上能证明目标真实解除暂停的门槛。记录原 target、调度方和标记来源；命令发出、客户端回调和应用 RAF/DOM 均不足以定恢复。用同钟的实际呈现反馈顺序确定标记后的第一张原目标呈现，纳入恢复前已提交却在恢复后才首次呈现的排队帧。用同一帧反馈、目标绑定和像素判出正文有无。若边界顺序、映射、覆盖、时钟或第一张呈现不能核实，保留 UNOBSERVED 与实施阻塞。轮询截图、普通截图索引和只看到 compositor commit 均不作实际呈现。

预检为两个 ROI 各归档固定隔离 trace、二进制及配置摘要、同钟恢复标记、实际呈现 token 覆盖、校准与丢帧／溢出。各 ROI 单独造三例：完整覆盖且实际首帧为空；恢复前提交的正文帧在恢复后先呈现、下一张才清空，判 FAIL；受控丢第一张反馈或首帧次序不可核，判 UNOBSERVED。遮挡、隔壁窗、新文档、无呈现只读缓存、恢复标记失联与源溢出也不能通过。仅用固定无敏感正文，原 Chromium 观察器 owner 与④取得实际凭证。

E16 独立观察端绑定原 Chrome window、应用 PID/AX 窗、原 SIDE_PANEL documentId、屏幕范围和正文 ROI。固定无敏感测试正文校准有正文、真空白、遮挡及缓存。原窗须未遮挡、侧栏可见、实际呈现 token 与原真实恢复标记能定序。已提交的旧内容在恢复后实际出现仍属呈现证据。目标丢失、遮挡、时序或覆盖不明记 UNOBSERVED。回执只保留身份、时间、帧证和判定，无可复原像素与正文；原始隔离 trace 沿白名单和本例清理回执。

**用户可见期限与回看。** 服务端正文硬截止为原 Request.expiresAt，原候选持久接收后最多 10 分钟，现有更早截止优先。撤权可提前终止读权，画面期限定于 E16 能证明的可调度边界与恢复首帧。原接纳固定安全状态截止为原 Request.createdAt 加 24 小时，并取更早原政策、grant 或原窗口读权截止。正文到期而安全权仍有效时，显示「正文回看已到期」及按原凭证当前可证的实际状态截止。安全权提前失效或者到点收回整行。续签只能延长短租期至该硬截止内，点击、恢复旧值或新请求不延长期限。`approvalExpiresAt` 仅限制形成接纳。

| 原行及原读取资格 | 阶段一 · 正文截止前 | 阶段二 · 正文到期或清理后 | 合法 close-only（阶段一／二） | 阶段三 · 真撤权或安全权届满 |
|---|---|---|---|---|
| 持续 V2 已接纳 | 复验原 active grant ID、epoch、独立 exact scope、安装及读者，可信单项历史可读受期正文。 | 仅当原接纳签发持续类型的安全凭证、原 active grant/epoch/scope 与撤回状态均可读回时给安全状态；该范围缺该能力或旧记录无凭证，关闭读回。 | 同一原窗向原 history grant 验 close-only，并继续复验原持续 grant。阶段一沿正文门，阶段二沿持续安全门。 | 原 grant 停用、改 scope、换代、到期或撤回后，各产品出口移除该行，直接引用不可查询。 |
| 仅本次、已接纳 | 复验原请求及 one-use permit ID 的不可变接纳凭证、原政策、安装及读者。已耗用的启动许可只作原接纳关联；可信单项历史仍按正文期限。 | 原单次安全凭证与当前权威状态匹配时只回安全状态。 | 同一原窗验证 T3 顺序和原 history grant。阶段一沿正文门，阶段二沿单次安全门。 | 原许可所依权利、scope、政策或站点等失效，或安全截止届满，各出口关闭。 |
| 原手动 | 按原手动 Caller/Host、窗口、Run/Result 与安装权限读取原 Result。 | 沿原手动保留和读权；Web Flow 正文截止不参与手动判定。 | 沿原手动 window/retainedTarget 规则，不依赖 A 关闭的 V2 例外。 | Web Flow 撤权时原手动结果仍按自身权限可读；手动自身真实失权按原手动门关闭。 |
| 旧行或归属不明 | 只在原权威记录能证明归属及当前权限时适用其原规则；证明缺失或冲突时正文关闭，安全字段亦须原独立读取权。 | 无原接纳安全凭证的旧 V2 关闭读回；有原手动证据的仍走原手动门。无补签或按 ID、URL、时间推断。 | 只接受原同窗与原历史权威凭证，缺证关闭。 | 已知失权或不能证明权利，直接引用不可查询，全部列表或快照移除。 |

原固定 V2 行可作为防重墓碑沿用 Trigger Ledger 原保留策略。未接纳的待审行只从原实时权限返回；原操作可显示拒绝、取消或到期的已证终态，不补发持久历史凭证。墓碑存续不授读取权。原行已清理、原安全凭证缺失、原来源无权或期限届满均统一显示「此请求已不可查询」；内部机器退役仍可按已证原关联结账。

原 Trigger Ledger 在拒绝、未运行到期、撤权及正文硬截止以原行事务清除候选全文、提交与原轮明文缓存、精确参数、明文 scope、原 handoff／审批挑战和已无用途的启动凭证。仍在途执行所需的内部分离材料沿 S4/S6 处置。Durable Result 留原 Authority 既有存储，所有生产读取出口每次按统一投影裁决。恢复先落实已经失权或已到期的清理与资格检查，再对外服务。E15/E16 在拒绝、到期和撤权后重启，内部只读核字段、对外证零重放。 接纳事务必须已经持久化 S4/S6 最小机器结账证明，明文清理无需等首次 Result 校验；清理及续签均不对读者开放结账证明。

**持久安全状态读取凭证。** 原 Authority 接纳 IDB 事务将不可变历史凭证与原 Run、预分配 Result、slot/admissionKey 同事务首次落库。one-use 绑定原 permit/frozen scope，持续型绑定原 active grant、epoch、exact scope。该行只是关联材料；正文、历史安全行和 close-only 均以同 admissionKey 的期限内有效接纳证明已在 Authority 耐久提交并读回为必要条件。原 Trigger Ledger 只按原 R/admissionKey 幂等引用已存在的凭证，不能签发、重建或补签。恢复须读回两库身份及该有效接纳证明才关联历史资格。跨期提交、缺证明或落盘未知时，保留内部结账及原实时权限仍允许的安全停点，不开放持久回看。

原 Ledger 清明文后保留允许的防重键、时间、安全结账关联、来源定位、关闭／撤回标记及原 IDB 凭证引用。原 Authority 不可变凭证含 requestId/admissionKey、runId/resultId、授权类型和原许可或 grant ID、Task 六元组、原读者及 A origin/document/browser incarnation、原 window incarnation、原 history grant ID 和实际 close-only 权利、policy/site/installation/scope-authority generation、scope 规范版本、key generation、范围 HMAC-SHA-256、签发时间与安全截止。原接纳范围用服务端受管密钥、固定域分离及原 R，对协议、Task/安装、原入口 origin/URL、完整规范化 args 的精确 UTF-8 与 returnMode 冻结编码。凭证受 Authority 完整性保护，不含正文、原 URL 查询和精确参数，不向客户端暴露摘要或试算入口。

**失权裁决。** 每次读取在原 Authority 核当前已认证读者、原两库关联和有效接纳证明、原安装 pin、原窗口读权限/browser/window incarnation、凭证版本／绑定／key generation、当前政策／站点／安装／scope 权威代次、未撤回状态及绝对截止。依 D-03 撤权恢复围栏封未对账 incarnation。单次凭证复核原冻结绑定；持续凭证还查同一 active grant ID、epoch、独立 exact scope 和撤回状态，并以权威现值验证范围。清明文后无权从网页或新行补齐范围。权威变化单调推进或作废，改回和同版重装不复活原读权。缺任一权威证据即关闭；旧行不得补签，单次凭证不可代持续 grant。

正文清理以后，当前仍获准的各出口只可返回一个相同白名单的安全投影：可访问原引用、时间、taskId/version、已证 Run/Result ID、结构化执行／持久／交付／释放态及安全原因码。当前读者无该权限时连该行都不返回，覆盖列表、直接引用、按 runId/requestId 单项、全量快照及所有旁字段、下载、历史与诊断。产品端统一不可查询，原机器退役在内部保留安全关联。批末再次检查，失效要收回 UI 原行、展开、缓存及相应读代次。在原正文先到截止但安全凭证仍有效时，只保留这一安全投影。

**E12/E16 历史与失权样本。** E12 同源取至少两条有效接纳 one-use、两条有效接纳持续 V2 与一条同 pin 手动结果，经原引用命中各自原 Run/Result。验正文截止前、关闭 A 后同窗合法 close-only、另窗／同 URL 新文档／仅引用拒绝、清明文后的单项全量及历史同裁决。持续对照含同 grant/epoch/exact scope 正例及缺可核凭证负例；另核归属不明、旧手动、重启和 incarnation／安全截止。E12/E16 取跨期提交、已提交但有效接纳证明未耐久或未读回、以及同键确证正例。前两类历史正文／安全行/close-only 拒绝，只留仍受权的原实时停点及机器清理；证明读回后才按当前读取权开放。E16 覆盖撤权耐久前后重启、scope/epoch/安装/密钥/批末变化、丢最后通知及两 ROI 首帧，读取与回收逐项存证。原手动结果仍按自身权限可读。

E12 以真实仍有权的原状态行验证正文已到期、实际状态截止正确及原引用仍可查，再分别到安全截止和提前失权，核单项、全量、AX、焦点及原引用一致收回。E16 两个 ROI 的正文收回及安全行的实收撤权回执各自存证。

### 两条入口的凭证关联

保留 `requestId/runId/resultId`、原认证 Host 和安装 `{taskId,version,manifestHash,sourceHash,installationId,generation}`。源码哈希从已装 manifest/program 与 Authority saved revision/contentHash 交叉验证。按原 Run 的 pin/安装授权和原 Result 主键关联；禁止以 taskId/version、时间或 URL 代替。可见诊断遵守前述白名单，完整六元组从原可信安装与运行证据核对。

「我的」读可信运行点击分配的原 Request、精确安装、start 和 `snapshotControllerRun({runId})`，以 Run.resultId 与 Result.runId 连接。无 Run 时用原手动引用查询 S4/S6 的权威状态。实载验 `draft-prepared/readbackConfirmed`、B 逐字、零 Send 和释放。Web Flow 按候选安全引用找原 Request，经其原 Offscreen Host、pin 和同一 Run 定位原 Durable Result，查 `completed / not-required / released`。12 月 1 日旧链 `9631f561-bb94-43a6-bdfe-b2e090fa61b4 → 8a1ed67c-7d35-4fe6-9be6-e86e944a056e → 1d84c472-44f4-4530-b199-a5b9e414e6ac` 只证明一次 B、一次 fill 派发 `No tab with id`、零 Send 和原槽释放。原 fill 实效及 B 失联原因未知。禁止重放。另两笔 12 月 1 日的官网 `send:true/returnMode:none` 原 Result 只作历史开发证据，归其原候选，不是本版两条拟稿主链。[原字段与证据环境](../docs/execution-plan.zh-CN.md)

两入口各加同版本、同源哈希重新安装但 installationId 或 generation 不同的对照，原旧执行许可/旧 pin 不可借给新安装，旧结果的读取按原权限及本次历史白名单决策。

## 六段执行表

**现场停点。** ④ 的 [GrayDove Developer 2.0.7 同包审阅回执](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-review-2.0.7.json) 当时记录原扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、writer PID 91575／43119、43120、Worker 已连接及该次 revision `b6637171c1839c46c8808dfb1fb955eda33f612047cf3c2e6527c5521be1dc74`。实际侧栏未读到本候选对应应用凭证。上次记录的 0.2.3 已启用、generation 5，`taskCapability` 为 `E_BUILTIN_VERSION_UNAVAILABLE`，整体 `not-ready`。本轮交接更新为④仍停原「确认更新安装」，Ego 无新证据返回。④保有原操作，待原对话明确授权后沿同界面确认；原 Task Authority／内置目录 owner 与①核真实安装六元组和 `ready` 后才继续新主链。

既有现场记录：持续开发 `main 597ea8b76`，原加载目录 `dist/development`。④ 当时的 Ego 官网与 `example.com` 均报 `ERR_PROXY_CONNECTION_FAILED`，同主机经原 HTTP 代理的两站对照为 HTTP 200。Ego 路由及官网登录尚缺新凭证；Ego／网络 owner 恢复原路径后由④重读。两条新官网 Request/Run/Result 和清理回执仍缺。历史 54 项及追加 4 项、离线持续批准、Task 0.2.3 回环与 12 月 1 日实载仅按各自原环境对照。[原执行计划与现场记录](../docs/execution-plan.zh-CN.md#-ego-实载预检与原请求对账2026-12-03)

**当前源码与验证状态。** 依本轮实现交接，原 Gate 的 cardRevision 已标记并持久读回；最新交接的四组定向 Node 合计 179 PASS。此前 ingress／账本与 V2 历史正文硬截止的 130 PASS 是上次回执，不与本次总数相加。E13 的撤权落盘、B 路由围栏及 E12 的历史与精确快照证据按下表登记。已有 ledger-only permit、定向 handoff、原 ingress 身份校验和既有 Node 截止／Unicode 检查。这些 Node 证据只覆盖各自用例。可信生产 provider 与可信 Side Panel 尚未接入原 ingress，日常目前的 V2 明确入口仍为持续批准。同候选真实手势、原生绑定和撤权在途、两库接纳及恢复、完整快照权限、E16 首帧、两条官网入口及清理均开放。[原 Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L581) · [原 ingress](../../../src/page-events/web-task-ingress.js#L81) · [定向 Ledger](../tests/task-v2-live-ledger.test.mjs) · [Authority 定向入口](../../../tests/framework/k3-controller-authority.test.mjs) · [现行可信审批](../trusted/CurrentTask.tsx#L343)

本版只修订设计合同。原源码、Node 和旧现场回执依各自环境登记。它们不能证明本候选实现已应用或原生已通过。

**同一候选归档。** 清单固定本文件 SHA-256、生产相关源码路径和字节摘要（含工作树版本、依赖锁与 Task 包）、指定开发 revision、扩展 ID 及观察器 SHA-256。两条官网主链实际读回同组身份，各自留安装六元组及原回执。隔离案例可有独立构建/Profile/安装 ID 和 generation；清单登记其派生来源与测试注入差异，保持同生产路径。未登记、源码漂移、主链 revision 不同均不得用于冻结。④ 核清单后取实载。

④ 在 A 提交前、手动「运行任务」前及官网「仅本次拟稿」点击前分别读回同原侧栏及 Worker 的应用 revision。任一不一致或连接证据丢失时，保留原参数区或待审卡、原引用和观察到的 revision，只读已经派发的动作，零旧卡批准和跨版结账。待实际应用与完整固定候选一致后再用独立获准新样本。隔离对照在 A 已提交且待审时切 revision，验零批准、handoff 和 Run。现有 watcher 继续由原 owner 管理。

实际见证 A 原轮及执行 B 末次 locatorCommit 的固定 Content 也各自提供编译标记，由 Worker 从实际 sender/目标文档复验，并与侧栏、Worker 和连续应用代次一起关联原 Request、准入、首写、持久结果、一次释放及首次查回。停更期间保留的旧 Content 三元组即使文档不变也只能按旧状态观察，不能出新可审阅标记或签许可。隔离对照保留旧 A，仅更新侧栏与 Worker，另验批准后切 revision 又切回。首尾相同但中间代次变更或无覆盖都只读对账原项，收据不能用于冻结。

| 段 | 「我的」已有回执与下一操作 | Web Flow 已有回执与下一操作 | 补证 owner |
|---|---|---|---|
| 1. 接收解析 | ④ 曾读 0.2.3 参数入口，①夹具已证空行与首尾空格。④用非 ChatGPT 独立窗的固定「我的」向量，待收据持久读回后取新原引用。 | Node 已核严格解码。用固定 A 全模板与唯一新 candidateId，确证 provider 原提交收据、分支切换代次、完整终结回复、围栏解码及 180 秒内持久接受。缺生产 adapter 停解析前。E15 取等文乱序、同 revision 切回、模板/回复偏离、错 Profile/原键/RPC 和生产构建排除。 E15 再核入账前原轮诊断同窗重开、切轮、错窗与到期，缺生产权威同步比较／短承诺时止于第 1 段。 | ①输入、②与原 provider owner、③诊断、④实载。 |
| 2. 唯一匹配 | 原 0.2.3 的 `E_BUILTIN_VERSION_UNAVAILABLE` 待④在原同包确认链恢复；①和原 Authority 核 `ready`、实际六元组及手动 saved pin。 | matcher 与模拟有夹具。官网见证通过后取新原 Request、匹配及冻结 pin，再与同原 Run 对账。无匹配、多匹配或旧分支停止并证零授权／Run／B。适用持续 grant 的独立对照同样先过生产复验。 | ①Task、原 Browser/Task Authority 或内置目录、②匹配、③投影、④确认与取证。 |
| 3. 授权 | 原可信按钮及安装／站点许可有源码与夹具。待真实点击、持久开始收据、原请求和 Chrome 权限回读。 E09 补收据延迟或丢失时的鼠标／键盘防重及同窗重开。 | Gate 已持久读回 cardRevision。E13 Node 已证原 Gate 在等待原 Authority 时允许撤权落盘，且落盘后的同原请求仍受围栏封闭。生产 provider／可信侧栏未接入，缺真实「仅本次」停待审。E15 核同窗三处读者门、正文空白及复制、拒绝／取消／重复／过期／换代与长期设置零写。另取隔离发送独立手势及实际点击收据。 待补 E15 点击起算与延迟落账、E15/E13 权威切轮先于许可和接纳但通知迟到。 | ②、原 Gate/可信侧栏 owner、③回执、④实载。 |
| 4. 准入与 B 绑定 | ①夹具有 B 身份。待 E01W 无暂停预检及真实调试窗的 B 创建／首导航／首绑。E09 取 client.ready 前旧侧栏销毁、同窗重查开始收据、错窗拒绝、丢 start ACK 和本地解占。 | 离线持续样本一次 Run/B。原 Controller 在 B 创建、首导航和交给 Host 的 startup payload 返回前各作同步复查。E13 Authority 隔离用例让 A 在 B 创建后、首导航前失效，得到同 Run 的失败 Result、零首导航、关闭该单标签及一次释放。原生仍待 E09/E13 的 Broker 记键前双序、同文档分支裁决、原 IDB 保活及 A 关闭双序、有效接纳证明、实际 B 首绑和后台围栏。 待补创建 ACK 丢失的同窗 bootstrap 唯一性、在线原 Host 单键封存及两种 ACK 双失对照。 | 原 Authority、Controller、Broker、RunHost 和 Offscreen 生命周期 owner，②接入、③投影、④原生。 |
| 5. 执行 | ①自有 Ego 夹具逐字拟稿、零提交；另有旧隔离 Send 完整回答。待原生及官网同 B 切点，按各锚点 200 ms 及两流合并 200 ms 验单流和双流偏离。用户状态拦截须证零 setter/Send，未知只对原动作。 | 待回环 E11 与官网 E11 各取 Chrome/AX、迟到反例、同 B 及零激活／B Send／A 回填；独立 E03 取首绑与持槽的指定回环 hold 就绪凭证。隔离 E13 取持久撤权恢复、Fill/Send 各派发与实际作用证据，独立隔离发送完整回答。 迟到门须各用所属环境，补 E13 普通 MV3 回收与两种撤权崩溃对照。 | ①原 Task、Controller 派发与固定 Content owner、④原生。 |
| 6. 持久结果与交付 | 夹具已存 Result 与释放；Authority 仅证按 runId/requestId 定向读各原行。官网待 `snapshotControllerRun` 同三 ID、原 B 验证、原释放与交还同提交、一次释放及清理。编辑前后另核打开原 B，无 setter、新标签和 Run。 | 离线持续批准为 completed/verified/not-required/released。官网待三 ID、零回填、同提交的交还／释放、同标题页手动找到原 B 及清理。E12 Node 已定向证 V2 历史正文硬截止及按 runId／requestId 精确快照只回原行。E12/E16 待完整快照权限、close-only、独立安全行失权、待审／历史各自实际首帧；E13/E16 待两库恢复、清参数后迟到退役与撤回非覆盖。 补先清参数、重启、原槽复用后迟到结账，E12 实际状态截止，E16 实收撤权的实际画面与 AX，以及清理终态／末序号／观察器最后解绑。 | 原 Authority/RunHost/Sandbox/Offscreen 生命周期、②原服务端、③可信投影、④和原观察器 owner。 |

④ 串行使用共享 Ego、官网登录和原生 UI。先重查实际侧栏/Worker/磁盘 revision、原开发服务状态、Task 确认与 `ready`、Ego 路由，随后取得 E01W 与回环 E11 无暂停预检，E03 专用例另证。手动实载需官网可达、原安装与正常入口就绪；V2 还需同版可信「仅本次」和获准的 A 提交。①、②、③及原框架 owner 各自实施原归属。旧已派发未知保持只读。两条新实载链分别保存原 Request、Run、Result 与原 cleanup 的安全引用，以及同一候选的构建、观察身份和关联。

Ego 同版本隔离迟到配对仅证明同链观察能力，官网主链还须单独实载。E16 的指定隔离 CFT 录得实际呈现和 AX 才能关闭隔离用例，其回执不替代 Ego 官网身份、窗口或主链。每条新官网链按业务采样与最终 `sealed` 两个边界做清理闭环。

**④ 本版实载顺序。** 先核清单／实际应用、Task `ready`、官网与对照站连通／登录、无暂停 E01W/E11 与独立 E03。官网先从非 ChatGPT 独立窗经「我的」用固定输入取新原 R/Run/Result。Web Flow 先核生产 provider 的原提交因果、分支证据、覆盖审批和原接纳关键点的权威能力，准备固定 A 模板并验证当次授权，只提交一次。180 秒内取得同原轮终结回复及持久接收；偏离固定围栏或缺权威证据按原停点。无真实「仅本次」则停待审；有真实审批则核待审零 Run、批准后恰一，按原批准／start／Run 截止加 30 秒收束观察。两入口各查同 B 首次交还、一次释放及原 Result，再按清单清理并核终态与末序号，最后解绑观察器确定 `sealed`；Web Flow 另验同标题反例中的人工辨认及零程序激活。未匹配、待审批、原生未观测或应清资源未知等收据均附停点、缺证、原 owner 与恢复条件，旧项零补派。

固定候选原件后，四位评审各自只收同一原件及单独传递的 SHA-256。历史评分与扣分处置沿原执行计划登记。本候选的设计门槛、同候选现场和冻结分别裁决。
