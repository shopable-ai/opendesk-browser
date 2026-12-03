# Web Flow R28 四份独立盲评原文

候选 SHA-256 `21fd51f2f83e0ec3c49f5960c8114f60eef3099b963408f22b6691e895aa4d71`。见 [R28 固定原件](r28-review-candidate-20261203.zh-CN.md)。

产品、Browser／Controller 架构、信任与授权、Ego UI 得分为 94／93／92／93。

## 产品

# Web Flow R28 · 产品独立盲评

**94/100，低于 95 分设计门槛，保持未冻结。** 两条拟稿成功路径、未知结果只查原项、原 B 交还和历史收回均有明确判据。扣分集中在「我的」入口如何从站点故障恢复、原标签打开失败后的键盘路径、复制能力缺失时的用户反馈，以及冻结清单漏列正文要求的用例。实施与实载缺证另列，未计入设计扣分。

唯一受评原件为 `r28-review-candidate-20261203.zh-CN.md`。已复算 SHA-256 `21fd51f2f83e0ec3c49f5960c8114f60eef3099b963408f22b6691e895aa4d71`，分段读完全部 1,233 行、273,993 字节。已核固定清单有 438 个唯一四维键。两个拟稿向量均可解码，完整 A 模板内的围栏与预期终结回复逐字相等，回复中的 `prompt` 等于 Web Flow 固定向量，A 输入与预期回复均无尾 LF。评审只读，未操作浏览器或服务。 [R28 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md)

## 可复算评分

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 用户路径与结果表达 | 20/20 | 两条入口的拟稿效果、原请求引用、两个截止和按原项查回均可验证。 |
| 双入口失败与恢复 | 23/25 | 开始收据丢失、同窗重开和新旧请求隔离有明确闭环。「我的」缺站点就绪恢复的用户操作合同。 |
| 窗口、B 绑定与找回 | 19/20 | 原窗、原 B、程序零激活和人工找回分别裁决。打开被拒后的键盘目的控件定义不一致。 |
| 授权、派发与退役 | 15/15 | 许可、派发、送达、接纳、动作和释放各有独立回执，拒绝、取消及未知状态均有实测判据。 |
| 历史、收回与可访问性 | 9/10 | 正文和安全行分权，实际首帧、AX 和读屏分别验收。复制能力缺失时的产品行为留空。 |
| 冻结规约与证据完整性 | 8/10 | 候选身份、用例结论、逐源尾界和迟到更正可复算。固定分母漏列正文要求的失败恢复分支。 |
| **合计** | **94/100** | **20 + 23 + 19 + 15 + 9 + 8** |

## 逐项扣分

1. **−2｜「我的」在非 ChatGPT 启动页缺少站点故障恢复合同。** 原文规定手动入口在非 ChatGPT 页运行，参数区预检窗口、安装和站点能力。连通与登录的可见状态和重查则写在官网 A 提交前。反例是 Task 已 `ready`、Chrome 站点能力已授予，但 Ego 的 ChatGPT 路径已知不可达。按当前条款，参数区可以继续启用「运行任务」，而验收操作者又须等官网可达才运行。修正是在原参数区明确已知不可达和连通未知时的按钮、焦点与只读重查行为，并规定登录只能在 B 确证时沿既有 B 登录分支处理，或由可信预检先行确认。验收应在非 ChatGPT 启动页走一次故障到恢复，重查期间 `start/Run/B` 均为零，恢复后由新点击开始。 [手动预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:13) · [官网连通与登录](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:84) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1231)
2. **−1｜原生打开被拒后的下一 Tab 缺少唯一目标。** E03 与 E01 分别定义「重新查看执行页位置」和「重新查看草稿标签位置」，共用焦点条款却要求下一 Tab 到「重新检查原标签位置」。反例是 E03 的原 B 仍有效，平台明确拒绝激活。实现可以同时渲染共用重查和 E03 位置控件，并把第一个交给键盘，仍能分别满足两处文字，却让键盘用户多走一步才能找到执行页。修正是明确共用条款指向各入口已有的唯一位置控件，固定 AX 名称与 Tab 顺序。E01 和 E03 分别验一次，旧 Enter 和位置重查的激活增量均为零。 [E01/E03 原生拒绝与焦点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:181)
3. **−1｜复制能力缺证有验收停点，缺对应的产品停点。** E15 要求真实选区逐字复制，E16 要求键盘和菜单在实际写入时仍受权，并明确能力缺证时保持阻塞。反例是正文仍可读，但平台只证实键盘路径，菜单路径无法证明最终写入围栏。规约未说明用户使用尚未获证的路径时会看到什么，或如何继续审阅。修正是在两个正文区域明确能力缺证时的可见反馈、可达焦点与继续审阅规则，并实测对应路径的旧标记写入为零。两条复制路径是否具备原生能力仍独立验收。 [E15 选择复制](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:867) · [E16 复制边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1115)
4. **−2｜438 行固定清单不足以判定两项已写入正文的失败恢复均已通过。** 正文要求两入口对已接纳后的 B 创建、首导航、绑定和 Worker 初始化失败各自验回原 Result。固定清单没有把这两个入口与四个阶段逐一对应。另一个可复现的缺口是 `V2|native-fixture|official|b-login` 只列 `provider,gate,rail,authority`，正文却要求原 B 站点见证、实际零 Fill/Send 和一次释放。反例是清单每行齐套，归档仍缺 Web Flow 绑定失败的用户回执，或只有 B 登录错误标签、没有 B 端零动作证据。修正是为各入口和阶段加固定键，或在已有行内列必须逐项交齐的子判据。V2 B 登录行补原 B 页面与动作计数、同 Result、释放及重查零派发。冻结负例删除其中一个分支或必取源，预期拒绝。 [初始化失败](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:63) · [B 登录合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:90) · [固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:340) · [V2 B 登录行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:766)

## 实施与验证阻塞

以下状态取自固定原件中的现场记录，未在本评审中实时复测。

| 范围 | 原件记录的停点 | 接手与关闭条件 |
|---|---|---|
| 候选应用与官网就绪 | 同包更新后 0.2.3 generation 6 曾原生读回 `ready`。后续记录中侧栏和 Worker 仍为 `b6637171c183…`，磁盘及扩展资源已为 `2d0c5bda6218…`，等待工具页端口。A/B Content、Ego 原路径和官网登录缺现行回执。 | 开发服务 owner 与 Ego／网络 owner 恢复原路径，由④在原环境读回四端应用身份、Task 六元组、连通和登录。 [现场原证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1196) |
| 可信窗口与 B 找回 | E01W/E11 无暂停与独立 E03 的计划模式尚待接线。三锚的同刻证据、原 B 放置、Ego 迟到配对及人工找回均未齐。 | 夹具、原生观察器 owner 与④分别取回环和 Ego 原始回执。缺任一原源覆盖，相关切点保持 `UNOBSERVED`。 [回环模式](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:278) · [执行段](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1224) |
| 授权、派发与退役 | 原件登记定向 Node 179 PASS、原 Gate 的许可原语和部分撤权围栏。生产 provider 权威顺序、真实「仅本次」可信控件、原 Broker 接纳及后续退役没有同候选实载回执。 | ②和 provider／Gate／可信 UI owner 关闭真实入口，原 Authority、Controller、Broker、RunHost 和生命周期 owner 关闭 E09/E13，③与④核对实际 UI、原派发、接手及一次释放。 [实现边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1206) · [授权与准入段](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1222) |
| 历史与收回 | 已有正文硬截止和精确单项读取的定向证据。统一权限投影、合法 close-only、两库结账、有序 port、两处正文区域的最终呈现与 AX，以及复制和读屏原生尾界仍待证。 | ②、③及原 Authority／可信 UI owner 补服务与投影，④和原生观察 owner 各取正式判据所需的原回执。 [历史段](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1225) · [最终呈现闭环](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1119) |
| 两条新官网主链 | 两条都缺当次原 Request／Run／Result、原 B、一次释放和清理回执。 | ④在同一固定候选上分别取齐。Web Flow 须先证生产来源能力，A 提交须获当次明确授权。两条均归档分段原收据与最终 `sealed`。 [现场缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1198) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1231) |

产品复评以另行固定的后继原件为准，重点核对上述四项的可见行为和冻结必验键。实载与最终冻结继续按原件列明的独立门槛裁决。

## Browser／Controller 架构

## Browser／Controller 架构盲评 · 93/100

**R28 未达到 95 分设计门槛，保持未冻结。** 原平台归属清楚，尤其是 Authority 对逻辑接纳键和原槽的唯一裁决、Offscreen 生命周期对全局关闭的独立裁决，以及失权后按原键继续机器结账。扣分集中在四处：提交前的能力门未覆盖完整主链，授权模式变化跨阶段时的回执不明确，创建 ACK 丢失后的因果恢复缺少可执行判据，以及固定清单漏列强制的期限对照。未实载项另列，未重复扣分。[R28 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md)

复算 SHA-256 为 `21fd51f2f83e0ec3c49f5960c8114f60eef3099b963408f22b6691e895aa4d71`，共 **1,233 行、273,993 字节**。已分段读完，结束时复算一致。两条正文解码后分别为 85、88 个 UTF-8 字节，完整 A 模板、预期终结回复与 Web Flow 正文逐字一致。固定清单有 438 个唯一有序四维键，预期产品裁决为 417 PASS、10 FAIL、11 UNOBSERVED，这些是规约中的预期值。[固定向量与模板](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:130) · [固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:340)

| 分项 | 得分 | 扣分 |
|---|---:|---|
| 原平台归属 | 24/25 | 提交前的跨 owner 能力门 −1 |
| 因果与并发 | 26/30 | 固定样本授权模式变化 −2，B 创建归因 −2 |
| 实现合同 | 25/25 | 接纳、退役、交还、产品读权和机器结账均指向原 owner 与原持久记录 |
| 原始证据闭环 | 18/20 | 正文强制期限用例未完整进入固定分母 −2 |
| **合计** | **93/100** | **−7** |

### 逐项扣分与最小改正

1. **−1｜官网提交前的能力门只明确核到许可和接纳。** 反例是 provider 已能证明原轮、许可与接纳，但同一 Chrome 候选已知没有能覆盖实际首导航或 B setter 的站点权限原语。按现行实载顺序可以先提交 A，到后段才触发封门。最小改正是由各原 owner 在现有只读就绪入口返回同候选的**能力可用性**，区分已知缺失、未知与可用。固定主样本在 A 提交前核齐完成它所需的能力，实际凭证仍在各边界取得。原证据取 readiness 的来源和实际 revision，以及缺能力时零 A 提交、Request、Run 的计数。[前置能力门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:96) · [逐动作的权威能力](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:921) · [官网实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1231)

2. **−2｜固定样本的逐条审阅策略在许可落盘与首次交接之间缺一条裁决。** 反例是合法一次许可已持久读回，适用持续 grant 随后生效，首次 `sendMessage` 尚未调用。第 148 行要求首次派发复验，也给出「许可零增量」，而原许可已经存在。最小改正是显式分开许可前与许可后：前者零许可，后者保留原许可及失效回执，封尚未发送的原交接键。若实际发送先行，则保留原派发事实并按同键对账。E15 加入原生配对，按原 policy 事务、许可持久回执和实际 `sendMessage` 顺序核对，再查 arm、Run、B 和当次动作产生的设置写入差量。[固定样本分流](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:148) · [已有交接时的事实保留](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:112) · [实际发包与取消顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:871)

3. **−2｜B 创建 ACK 丢失时，唯一存活匹配仍需证明由原调用创建。** 反例是原 B 创建后关闭，同窗复制 bootstrap 标记的另一标签存活。恢复时精确 URL、一次 `creationId`、原窗及顶层文档均可唯一匹配。R28 要求排除复制，但没有规定什么原生回执能把创建事件绑定到那次 `tabs.create`。当前实现以 `tabs.create` 返回的 `created.id` 持久绑定，失去该返回后不能从现行代码推出等价归因。最小改正是只接受能绑定原调用和原创建转换的独立权威回执，或经实证的隔离创建保证。两者都缺时保留 UNKNOWN，零导航、零按标签清理。固定加入「原 B 已关闭、复制者唯一存活」对照，保留原调用、两次创建、关闭、顶层绑定和导航／清理计数。[R28 创建恢复合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:163) · [现行创建与持久绑定](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:361)

4. **−2｜冻结清单无法强制执行正文的期限正反例。** 反例是实现把 `approvalExpiresAt` 错用为有效接纳后所有 B 动作的截止。两条主链若都在该时刻前完成，四种等待资源到期用例也可通过，仍漏掉合法 Run 跨过启动截止后应继续一次的回归。第 900–902 行明确要求 Fill 与独立 Send 的跨截止正例，以及 Run／动作截止先到的反例，固定 438 行中没有对应的独立必验键。最小改正是分别固定 Fill 和隔离 Send 的变体，冻结时逐键核原有效接纳证明、启动／运行／动作截止、实际调用、同 Result 和一次释放。删除任一变体应由同一冻结事务拒绝。[冻结分母规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:318) · [现有到期行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:373) · [强制跨期限对照](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:900)

取舍上，沿用原 journal、原槽和原生命周期队列，可避免第二套执行权威，也意味着平台无法证明某次调用的终局时，原项可能长期停在 pending/0 或 UNKNOWN。R28 对此给出了合理边界：旧 Run 的一次释放、全局 Offscreen 能否再建、已派发动作能否结账，各自需要原权威回执。当前生命周期代码也确实是复用入口，create 和 close 仍是直接 Chrome 调用，耐久意图与恢复围栏属于待接线合同。[R28 退役与全局围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:992) · [现行生命周期](/Users/shopme/Documents/workspace/opendesk-browser/src/cloud-control/runner-lifecycle.js:18)

### 独立实施与验证阻塞

| 停点 | 原 owner 与关闭条件 |
|---|---|
| **同候选应用与两条真实入口** | ④与开发服务、Ego／网络 owner 读回实际侧栏、Worker、A/B Content 的同版连续应用及原路径登录。原件记载同包已到 generation 6、Task `ready`，但侧栏和 Worker 仍是旧 revision，两条新 Request／Run／Result、原 B、一次释放和清理均未齐。回环、旧官网链及 Node 回执各自留在原环境。 |
| **生产见证与可信许可** | ②、原 provider、Gate 与可信侧栏 owner 补生产提交因果、分支切换代次、终结回复和跨实际边界的权威凭证，再由④取真实 SIDE_PANEL 的一次许可、定向调用、原 Content 核销及零长期设置写。现行审批卡仍调用 `approve-range`。 |
| **核心 Controller 与窗口原生链** | 原 Broker／Authority／Controller／RunHost／Offscreen owner 补接纳和执行登记双序、B 创建与首导航、实际动作撤权、未知 ACK、末端封闭和一次退役。④取 E01W／E03／E11 的原生三源锚点、计数、尾界及清理。现有回环 CLI 的参数白名单尚无 R28 两个计划模式。 |
| **历史与收回** | 原 Authority、②、③与可信 UI owner 补持久归属、统一最后出包投影、机器凭证、可信有序 port 与租期。④与原观察 owner 需对两个 ROI 分别取得最终 macOS 呈现、AX／焦点、读屏及剪贴板原回执。缺任一源保留 UNOBSERVED。 |

[现场与既有验证状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1196) · [现行可信审批](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343) · [现行回环 CLI](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/tests/generic-product-chromium.mjs:13) · [E16 原生呈现要求](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1119) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1218)

本次只读核验固定原件及相关当前源码，未启动或操作浏览器或服务。**本角色结论为 93/100。四处规约修正应进入另行固定的后继候选后复评。**

## 信任与授权

**REJECT · 92/100 · Web Flow R28 信任与授权盲评**

R28 明确了可信侧栏、一次许可、动作末端撤权、历史读取和机器结账的边界。四处规约缺口仍会让实现者自行决定跨事务行为，或让冻结漏掉必验反例。原生未实载项单列，未计入扣分。

已复算原件 SHA-256 为 `21fd51f2f83e0ec3c49f5960c8114f60eef3099b963408f22b6691e895aa4d71`，共 1233 行，已完整通读。两条固定向量的空行与首尾空格、完整 A 模板、预期终结回复及解码后的 Web Flow 正文均核对一致。证据来自固定原件和当前源码的只读检查。 [R28 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 评定 |
|---|---:|---|
| 可信端口与审批路由 | 18/20 | 原窗、真实注册、静态手势和挑战绑定明确。旧审批路由缺占键至分流期间的明确阻断。 |
| 一次许可与接纳 | 20/20 | 点击起算、原绝对截止、挑战原子核销、交接与送达分证，以及接纳终局均有明确判据。 |
| 撤权与实际动作 | 23/25 | 分源权威顺序、末端 guard 与 UNKNOWN 裁决明确。取消写入失败或不明后的跨 Worker 规则仍有歧义。 |
| 全部读取面与收回 | 18/20 | 正文、安全行、旧轮询、操作缓存、下载及原生收回已有明确规则。停止 ACK 缺独立的最终回包裁决。 |
| 机器结账与验收 | 13/15 | 同键结账、槽复用和一次释放有可核凭证。固定分母漏列正文明确要求的独立验收。 |
| **合计** | **92/100** | **18 + 20 + 23 + 18 + 13** |

### 逐项扣分与最小改正

1. **−2｜旧持续审批需要正向分流资格。** R28 第 94 行先占原候选键，之后才标可审阅。第 806 行的拒绝条件只明确覆盖已分到「仅本次」的 R。反例是在原行已占键、最终分流尚未提交时，让同 R 的迟到旧 `approve-range` 到达。当前 `approveV2Pending` 可接收满足条件的 `prepared/pendingAuto` 行，并写长期 grant 和 epoch，说明这个窗口需要显式规则。最小改正是在原 Gate 持久事务中要求旧路由读到同 R 已确证的持续审批资格。分流未定或写入不明时封两条审批路由。E15 加一条分流提交前的真实旧路由对照，核原行和长期写入零变化。 [R28 原证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:806) · [当前 Gate](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:743)

2. **−2｜取消受理后的封闭需要明确跨 Worker。** 第 875 行规定取消先占原派发顺序，即使取消事务失败或终局未知也保持封闭。第 894–898 行有通用撤权恢复围栏，但没有钉死这种单次取消如何进入检查点。反例是可信取消已封住当前 Worker 的发送资格，耐久写失败，Worker 随即退出。继任者读到仍在期限内的旧许可及原提交凭证，却缺取消顺序的耐久证据。最小改正是把 per-Permit 取消受理纳入原派发序列的恢复凭证。继任者无法证明该许可的取消受理区间完整时，只能对账原键。E15 加真实重启，覆盖写失败、ACK 丢失及确证无取消三支，逐支读取实际发送计数。 [取消串行边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:875) · [撤权恢复](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:894)

3. **−2｜停止动作的许可与停止 ACK 的披露权须各自裁决。** 第 865 行覆盖可信停止的实际派发，第 1174 行覆盖 `controller-fenced` 推送，但逐出口规约未覆盖 `stopControllerRun` 的直接与同键缓存回包。当前实现缓存含 `runId`、`state`、`cancelSeq`、`runRevision` 的响应，异步处理后才返回。反例是原停止合法受理，原窗在 ACK 发出前失去安全行读权，或同键重试命中缓存。最小改正在 Broker／RunHost 实际回包处对两个分支使用同一 T5 最终投影。已受理停止沿原键结账，产品端只收到现行权限允许的字段。E12 分别抓直接 ACK、缓存 ACK 和内部机器收据。 [R28 出口验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1172) · [当前停止回包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2047)

4. **−2｜冻结清单未覆盖已写明的独立判据。** 已复算表内 438 行、438 个唯一四维键。第 815 行要求隔离 Send 的完整终结回复及缺末字节反例，第 1042 行要求另一合法 Host 持正确原键时零结账写。这些判据在固定表中没有对应键或明确的行内必验关联。反例是所有已列键合格，但从未验证末字节截断，或从未由另一合法 Host 试同键结账，冻结事务仍可消费完整的 438 项。最小改正是为这些独立判据补固定键，或在既有键的受摘要保护定义中强制逐子例收据，再加删除单个子例必拒冻结的对照。 [固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:340) · [隔离 Send 判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:815) · [机器接手判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1042)

### 独立实施与验证阻塞

- **②、生产 provider 与 Gate／可信侧栏 owner** 尚缺生产提交因果、切换代次及覆盖实际授权和接纳的权威凭证，也缺真实 `SIDE_PANEL` 一次挑战及手势回执。前者缺证停解析前，后者缺证停待审。现有 Gate 和 Node 回执只证明各自已测边界。 [接收与授权停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1220)
- **原 Authority／Broker／Controller／RunHost／Offscreen owner** 尚缺真实接纳与执行登记、Chrome 关闭和各源撤权的原生定序，以及 B 最终动作、ACK 丢失接手、原 B 末端排空和一次释放的同键回执。Chrome 或 provider 的权威顺序能力缺证时，对应下一动作保持封闭。 [末端动作围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:919) · [准入与执行停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1223)
- **②／③、Authority 与④及原生观察 owner** 尚缺完整 E12/E16 的真实包、close-only、两库恢复与槽复用结账，以及有序租期对最终 macOS 呈现、AX、读屏尾界与原生剪贴板写入的实证。缺相应原始边界时保持 `UNOBSERVED`。 [历史与结账停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1225) · [原生收回判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1117)
- **④与开发服务／Ego 网络 owner** 尚缺同候选侧栏、Worker、A/B Content 的实际应用证据、原路由与登录读回，以及两条全新入口各自的 Request／Run／Result、一次释放和最终清理回执。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1196) · [实载次序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1231)

由 planner 将四项修订写入后继固定候选，再复评。R28 保持未冻结。

## Ego UI

# Web Flow R28 · Ego UI 独立盲评

**设计与验收规约 93/100，未达到 95 分门槛。** 已逐段完整读取原件 1233 行。复算为 273,993 字节，SHA-256 为 `21fd51f2f83e0ec3c49f5960c8114f60eef3099b963408f22b6691e895aa4d71`，与指定值一致。固定清单实数为 438 行，四维键全部唯一。本轮只读，未启动或操作浏览器与服务，未读取历史评分或其他评审。 [R28 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md)

| 分项 | 满分 | 扣分 | 得分 |
|---|---:|---:|---:|
| 原生侧栏与键盘、读屏操作 | 25 | 1 | 24 |
| 原窗口、原 B 绑定与查看恢复 | 25 | 1 | 24 |
| 观察时序、最终呈现与 AX | 30 | 2 | 28 |
| 取证可执行性与封账 | 20 | 3 | 17 |
| **合计** | **100** | **7** | **93** |

规约已区分原生调用、实际页面效果与可见回执。三锚要求 Chrome、NSWorkspace、AX 的权威有效区间覆盖业务锚点，明确排除了 200 ms 内错时读数拼成同刻证据。E16 又把最终 macOS 呈现、首帧、旧帧尾界、AX 和读屏分别裁决。这些判据保留。 [三锚规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:217) · [E16 最终呈现与 AX](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1119)

## 扣分与最小改正

1. **原生侧栏 −1。VoiceOver 降级路径缺少可判定的焦点和下一次按键。** 第 842 行要求 `AXPress` 缺有效 `userActivation` 时给可感知停点及键盘路径。反例是读屏光标在批准按钮，真实 `AXPress` 返回零许可，系统键盘焦点仍在预览区。此时出现一条提示即可满足字面要求，用户却可能无法从当前位置执行下一步。固定停点的可访问名称、实际焦点、下一按键及所达控件。隔离样本从失败的 `AXPress` 接着操作，读回 `AXFocusedUIElement`、旧动作零许可及新可信键盘动作恰一次许可。 [AXPress 原规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:842)

2. **窗口与原 B −1。E03 激活拒绝后，人工找回与 hold 的释放条件未接齐。** 第 183 行要求确证拒绝后在原槽有效时读位置、人工选中原 B，再转待退役。第 211 行按实际激活或明确停止回执释放夹具响应。反例是唯一程序激活被确证拒绝后立即解 hold，原 Run 先退役，导致位置控件在键盘用户到达前消失。为拒绝例规定独立释放条件，在现有看门狗内等到人工选中原 B 的原生回执或明确停止，并分别归档程序拒绝、人工选中和退役三件事。 [拒绝后人工找回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:181) · [E03 hold](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:211)

3. **时序与 AX −1。E16 的 100 ms 在总述中缺少按场景唯一解释。** 第 1119 行从实收撤权或权威租期截止计时，第 1123 行总括为「恢复后」，并同时列正常撤权、到期、丢通知和暂停。反例是正常撤权到达后 120 ms 才清除 AX，期间原侧栏从短暂卡顿恢复仅 40 ms。两种起算能给同一证据相反结果。固定三种锚点，实收撤权取可信 port 到达，自然到期或丢通知取服务端权威截止，指定暂停例取真实恢复。每个回执行写入 `anchorKind` 和预算终点。 [E16 撤权与租期时钟](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1119) · [暂停裁决](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1127)

4. **时序与 AX −1。首份干净 AX 之前缺覆盖判据。** 第 1135 行取预算内首份可核 AX，第 1137 行从首份清除后继续取更新或尾界。反例是失权后 20 ms 原生 AX 曾再次公布旧描述，60 ms 首次查询已干净，随后尾界完整，画面和语音全程干净。现有起读和尾界仍可能漏过 20 ms 的披露。两个 ROI 均补从各自权威锚点到首份干净 AX 的可定序更新覆盖。确证跨界公布旧字段判 FAIL，覆盖缺失判 UNOBSERVED。 [实际 AX 与尾界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1135)

5. **取证可执行性 −2。固定清单缺正文所要求反例的可核销映射。** 第 252 行要求整体早采、整体晚采及单流超界各自测试。清单里的 `click-uncovered`、`fill-uncovered` 和 `release-uncovered` 没有绑定这三种注入。第 257 行还明确给出离散采样合格但权威区间未覆盖锚点的反例，两者能独立通过或失败。另一缺口是第 786 行要求用 **E03** 的迟到实证更正跑冻结双序，固定表仅列泛化的 E11 更正键。给这些原反例独立键，或在现有键下固定必填子变体、触发原证据及逐项结果。用删去单流超界及删去 E03 一侧更正顺序的清单各验证一次拒绝冻结。 [时序反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:252) · [固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:340) · [E03 冻结竞态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:786)

6. **封账 −1。共享 Ego 主链缺少一条完整的 `sealed` 转移。** 第 300 行把精确专用进程退出列入最后一步，第 790 行规定共享 Profile 保留并交还本例会话。反例是官网两条链业务尾界、解绑及 TaskSpace 交还均已确证，共享 Ego 进程继续运行。按资源表合格，按通用封账顺序仍缺退出回执。把 `sealed` 按资源归属写成两条可执行转移。共享主链消费本例各端尾界、解绑、保留及交还回执。独享进程样本另外消费进程退出回执。两条各配一个缺证拒绝样本。 [最终封账顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:300) · [资源终态表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:788)

## 实施与验证阻塞

- **实际候选与两条新入口仍开放。** 原件记录同包更新后 0.2.3 generation 6 已返回 `ready`。随后原生侧栏和 Worker 仍报 `b6637171c183…`，磁盘及资源另报 `2d0c5bda6218…`，实际 A/B Content、Ego 原路由和官网登录待证。由原 watcher、Ego／网络 owner 与④读回同候选四端应用身份和原路径。两条全新官网 Request／Run／Result、原 B、一次释放及清理回执均缺。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1196) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1231)
- **原生「仅本次」及其上游权威见证仍开放。** 原件列明生产 provider 与可信侧栏尚未接入。核读到的 `CurrentTask.tsx` 入口仍调用 `approve-range`，V2 卡显示「持续批准」。②、原 provider／Gate／可信侧栏 owner 接线后，由④在获准的新样本上取得待审零 Run、真实单次手势、原账本、防重、焦点与撤权回执。 [候选实施状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1206) · [现行可信卡](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343)
- **窗口观察链仍缺原生能力与同环境实证。** 两个回环 CLI 在原件中仍为计划接口；准确的源水位、跨解绑接手、Ego 独享迟到注入及三锚同时覆盖尚未证。④与夹具／观察器 owner 先交出各模式的能力回执，再分别验无暂停回环、独立 E03 和 Ego 实载。 [原生计划接口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:278) · [Ego 隔离要求](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:262)
- **历史收回与最终呈现仍开放。** 两个 ROI 缺原有序 port 与租期实录、最终 macOS 表面映射和旧帧尾界、真实 AX 与 VoiceOver 队列证据，以及键盘／菜单复制的最终 pasteboard 边界。②、③、原可信 UI／macOS 观察 owner 与④逐源取证。缺覆盖的判据保持 UNOBSERVED。 [历史原生判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1113) · [最终呈现来源预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r28-review-candidate-20261203.zh-CN.md:1129)

R28 保持未冻结。此分数只裁决本 SHA 对应规约的质量，原生通过情况以同候选原始回执裁决。
