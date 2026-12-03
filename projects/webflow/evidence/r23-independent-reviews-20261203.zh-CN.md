# Web Flow R23 独立盲评原文

固定原件 SHA-256 为 336621ef540f6cc0dca28aaff41d4970f4ffca102a463da937fc1bd5c1b85965。按产品、架构、信任与授权、Ego UI 顺序为 94／93／92／92，R23 未冻结。评审引文原样保存。

## 产品

## Web Flow R23 · 产品独立盲评

**94／100，低于 95 分设计门槛。** 复算 SHA-256 为 `336621ef540f6cc0dca28aaff41d4970f4ffca102a463da937fc1bd5c1b85965`，与指定值一致。已分段读完 618 行。评分仅依据该固定原件，现场状态引用原件所载回执。本次评审全程只读。[R23 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 双入口操作与就绪 | 18／20 | 两条拟稿路径、固定输入和零发送预期可复跑。手动入口的安装就绪失败缺少产品恢复合同。 |
| 双入口失败与原请求恢复 | 18／20 | 开始收据丢失、同窗重开、原键对账和防重有可测判据。未知请求的两个截止尚无唯一时序。 |
| 窗口、B 绑定与交还 | 19／20 | 原窗绑定、逐字读回、零激活取证、同标题与重排反例齐全。运行中查看被平台明确拒绝后缺少可用的找回路径。 |
| 授权、派发与退役 | 19／20 | 审阅、拒绝、取消、撤权、待退役及一次释放覆盖充分。入账后丢失来源见证时，用户所见状态与恢复动作仍有缺口。 |
| 历史、权限收回与无障碍 | 20／20 | 正文与安全状态期限分开，原引用、手动结果对照、迟到续签、首帧与回闪、AX 和焦点均有独立判据。 |
| **合计** | **94／100** | **18 + 18 + 19 + 19 + 20** |

### 扣分、反例与最小改正

1. **−2，手动入口的安装就绪失败没有可执行的恢复路径。** 原件记录同包确认后从 generation 5 到 6 并读到 `ready`，也要求实载前再次读 `ready`。反例是用户进入「参数与运行」时仍能看到 0.2.3 和「将新建独立网页」，但原 Task 就绪检查已失败。规约没有规定参数区显示什么、从哪里打开原安装审阅或如何重查，因此界面停住也能满足“等待 ready”的验收文字。最小改正是在原参数区定义安全原因、禁用运行和保留参数，提供键盘可达的「重新检查」，需要审阅时链接到原安装入口。补测就绪失败、审阅取消、同包恢复后三态，重查阶段零 start／Run／B，读回新六元组后由用户独立点击一次运行。[手动入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:13) · [安装更新回执](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:581)

2. **−2，已派发但未证接纳的请求缺少唯一的可见时间线。** 第 93 行以原许可或 start 截止加 30 秒结束观察，第 534 行又以「已证原观察截止加 30 秒」裁定 UNKNOWN 行的读取上限。反例是原许可 `10:02:00` 截止，handoff 已发，尚无 start 或 Run，其他硬截止更晚。两个实现可分别在 `10:02:30` 和 `10:03:00` 收回原引用，各自都能从文中找到依据。最小改正是给「停止主动观察」和「原引用停止可查」分别定义绝对时刻，直接列有无 start 的公式。对上述样本写明两个时间及标签变化，再测截止前可查、截止后 AX 和缓存收回、迟到同 Run 按新权威读代次联读，全程零补派。[观察上限](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:93) · [UNKNOWN 安全行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:534)

3. **−1，E03 明确拒绝打开后的用户路径只到「查看原因」。** 实际唯一激活调用被平台拒绝、原 B 仍有效且原 Run 仍持槽时，E03 要求禁用原按钮并允许读原因。交还后的「我的」另有「重新查看草稿标签位置」，运行中的 Web Flow 未定义对应处置。反例是原窗有两个同标题标签，平台拒绝激活，用户读完原因仍无法安全辨认执行页。最小改正是复用已有只读位置查询规则，仅在原运行槽与 B 身份仍受权且可唯一辨认时给人工线索；无法确认时明确当前只能查原请求。E03 补鼠标、键盘及转待退役的断言，原 operationId 零补调用。[明确拒绝](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:146) · [现有位置查询规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:156)

4. **−1，入账后丢失 provider 围栏，待审卡缺少确定的用户停点。** 原件定义了提交前的站点重查和入账后的服务端封门。反例是用户正在查看一张已持久化的待审卡，官网仍在线，但 provider 的权威比较能力断开。此时没有新正文、续签或挑战，规约却未明确该卡解释什么、焦点落在哪里，以及能力恢复后能否重读同一原卡。最小改正是在可信卡定义「来源轮次待核对」的安全状态，按现有收回规则处理正文和焦点。有当前安全行读权时提供只读重查，同轮权威证据和原卡资格重新确证后才签新挑战。E15 配对同轮恢复与切轮后恢复，重查均零许可／handoff／Run／B，只有前者能恢复审阅。[入账后封门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:67) · [预览发行边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:278)

### 实施与验证阻塞

以下按原件当前证据登记，独立于设计扣分。

| 阻塞 | 实读状态、接手人与关闭条件 |
|---|---|
| 同候选应用与官网就绪 | 原件记录 Task 0.2.3 generation 6 已 `ready`。侧栏／Worker 与磁盘指纹曾不一致，A／B Content 应用、Ego 原路由和登录仍待同候选读回。开发服务 owner 与 Ego／网络 owner 负责各自恢复，④重查实际四端身份、安装六元组及官网状态。 |
| 窗口与 B 的原生验证 | E01W／回环 E11 专用入口仍待接线，E03 指定阶段和官网 E11 缺原生收据。同版 Ego 独享迟到对照能力待证。④、①及观察器 owner 分别取得 Chrome／AX 同刻锚点、原 B 首写与交还、迟到更正和零调用尾界。取不到权威覆盖的判据保持 `UNOBSERVED`。 |
| 授权、派发与退役 | 生产 provider 与可信「仅本次」尚未接入原 ingress，日常入口仍为持续批准。②与 provider／Gate／可信侧栏 owner 先证生产权威来源和真实待审卡。原 Broker／Authority／RunHost／Offscreen owner 补 E09/E13 的接手、Close-only、最后动作围栏、丢 ACK、待退役与一次释放。③对照实际可见状态，④取原生回执。 |
| 历史与收回 | 定向 Node 已证历史正文硬截止和精确单项查询。统一权限投影、持久凭证、机器结账、可信 port 和租期、两类可见区域的实际 macOS 呈现、AX／焦点与读屏时序仍待 E12/E16 实证。②、③、原 Authority 与原生观察器 owner 分别接手，④取实际呈现及辅助技术回执。 |
| 两条全新官网入口 | 两条新链均缺原 Request／Run／Result、原 B、一次释放及最终清理回执。④按原件顺序先取「我的」链，再在生产 provider、可信单次审批和 A 当次授权齐备后取 Web Flow 链。逐条补齐六段表、零 B Send、Web Flow 零 A 写入或回填，以及清理 `sealed` 和末序号。 |

[现场状态与六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:579)

**本角色结论为保持未冻结。** 四项扣分修订后应固定后继原件并重新盲评。同候选实施阻塞及两条全新官网回执仍须按原件冻结条件独立结账。

## Browser / Controller 架构

# R23 独立盲评 · Browser／Controller 架构

**93／100，未达到 95 分设计门槛。** R23 明确沿用原 Authority、Broker、Controller、RunHost 和 Durable Result，也为两条入口规定了可对账的身份、派发、结果和释放证据。扣分集中在三个跨边界场景：旧版本 Offscreen 调用跨版未决、硬撤权与 B 实际动作竞争、观察源断流与最终冻结竞争。这三处需要在合同里明确唯一裁决。 [R23 平台边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:3)

唯一受评原件为 `projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md`。复算 SHA-256 为 `336621ef540f6cc0dca28aaff41d4970f4ffca102a463da937fc1bd5c1b85965`，共 189,841 字节、618 行，已分段完整通读。只读核验了两条固定输入、完整 A 模板及预期回复、唯一替换位、无尾 LF 和三条探测 URL 的摘要。评分采用四项各 25 分。当前源码仅用于核对归属及现有边界，现场回执状态按原件登记。 [固定输入](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:97) · [完整 A 模板](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:115) · [探测摘要](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:227)

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 原平台归属 | 23／25 | 两入口复用原接纳键、槽和 RunHost，Offscreen 生命周期由现有 owner 管理。旧版全局调用进入新围栏前的交接缺规则。 [接纳归属](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:389) · [生命周期归属](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:424) |
| 因果并发 | 22／25 | 接纳、执行登记、Worker 构造和实际派发各有裁决边界。provider 原轮与硬撤权在 B 最终动作处缺统一裁决。 [动作围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:330) · [两次接纳事务](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:365) |
| 实现合同 | 25／25 | 对已接纳但初始化失败、双 ACK 丢失、槽复用后结账、历史与机器回执分别给出原键、权限和失败停点。该项评规约质量。 [双 ACK](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:379) · [机器结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:453) · [历史投影](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:475) |
| 原始证据闭环 | 23／25 | 六段表区分派发、效果、持久结果和清理，原生锚点要求逐源覆盖。最终冻结对活接手凭证的准入条件有两种写法。 [锚点证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:195) · [冻结条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:247) |
| **合计** | **93／100** | **23 + 22 + 25 + 23** |

## 逐项扣分

1. **−3 因果并发｜硬撤权与 B 最终动作缺一个共同裁决。** 反例时序为：provider 原轮短承诺仍有效 → Worker 合法发送 commit → 权威站点权限撤销且 Worker 已观察 → B 尚未收到新 fence，按旧代次到达实际 setter。原件允许对这条在途链记录实际效果，但最终动作的正向条件只明确要求 provider 承诺持续覆盖，B 的站点／政策权限依据仍是已收到的 fence。因而即使取得完整回执，规约也缺少一个可判定的结果来区分「允许的在途完成」与「最后授权门失效」。**最小改正**是由原 Gate／Controller 明定每类硬撤权与 setter／click 的线性化点。即时生效的权威须以同一动作边界裁决，能力未证则关闭该路径。若原合同允许已派发动作在途完成，则明确哪一类撤权适用、何时生效和何时判失败。**应补原证据**为权威撤销事务或原生凭证、Worker transport、B 所见 fence、同一 `operationId/dispatchId` 的终结 guard 或实际 setter／click，以及独立页面效果。 [在途分支](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:351) · [最终动作能力](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:357) · [当前 Authority 撤权观察](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2344)

2. **−2 原平台归属｜Offscreen 围栏缺跨版首次开门规则。** 当前生命周期 owner 直接调用全局 `createDocument()` 和 `closeDocument()`。反例是旧版已发出全局关闭且 ACK 未明，随后新 Worker 首次应用带 journal 的版本。同一浏览器运行时中，旧文档可以已经从清单消失，新 journal 也可能为空。原件写清了如何处理新版 `reserved`，但没有规定这个旧调用归谁结账，也没有规定首次启用时的新建门如何裁决。旧调用是否可能作用于新文档仍未知，正是该分支需要保护的原因。**最小改正**是在原生命周期 owner 增加同一浏览器 incarnation 的首次启用核对，在同一 admission lock 内读回旧路径已排空的正向凭证，或消费原件已经允许的原生调用终态／旧进程终止凭证。证据缺失时沿现有「后台关闭待确认」，旧 Run 仍可独立结账。**应补原证据**为旧版实际调用、ACK 阶段、版本及浏览器 incarnation、首次开门事务，以及 Cloud／计划／Web Flow 各自实际创建与接纳的计数。配对取旧调用未决和已排空。 [当前创建路径](/Users/shopme/Documents/workspace/opendesk-browser/src/cloud-control/runner-lifecycle.js:34) · [当前关闭路径](/Users/shopme/Documents/workspace/opendesk-browser/src/cloud-control/runner-lifecycle.js:44) · [R23 原生解围栏条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:424)

3. **−2 原始证据闭环｜活接手与最终冻结的事务条件不一致。** 第 247 行要求逐源权威尾界，或覆盖冻结实际提交的连续性凭证。第 249 行允许事务核「当前有效接手或已证尾界」，第 253 行的候选记录又只比较已落库的更正水位。反例是 AX 源在冻结提交前已经断流，接手租期仍有效，更正尚未落库。候选记录上的版本和水位可以同时匹配，真正的观察覆盖已经丢失。**最小改正**是将第 247 行的强判据写成唯一的最终事务准入条件。每个必验样本逐源消费已证尾界，或读取同源代次且确实覆盖本次提交的权威凭证。活接手只支持可撤销审定。**应补原证据**为源断流时序、旧租期、冻结实际提交、逐源凭证及更正事务。断流先发生而更正晚到的样本须从未取得最终资格，业务和清理回执仍沿原键查回。 [逐源接手与期限](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:245) · [冻结事务及竞态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:253)

第一项的取舍是即时撤权与已派发动作的可完成性。后两项会延长缺少平台凭证时的等待，但能让旧 Run 的安全结账继续，并使新建或冻结资格保持可审计。 [撤权后的原键结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:361) · [旧 Run 与新 Offscreen 分开裁决](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:424)

## 实施与验证阻塞

以下是同候选的开放项，未计入上述七分扣分。

| 范围 | 当前停点与关闭证据 |
|---|---|
| 生产 A、可信 Side Panel 与一次授权 | 原 Gate 已有一次许可及预留交接原语。已打开的 V2 审阅卡仍调用 `approve-range`，原件登记生产 provider 尚无实证。②和原 provider／Gate／可信 UI owner 须补真实提交因果、分支顺序、实际可信手势、一次许可及交接核销。 [Gate 源码](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:661) · [现行卡片源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:349) · [原件状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:591) |
| 原 Broker、B 与退役 | 当前 owned 创建已使用唯一 bootstrap URL 和 `active:false`，调用仍未指定原 `windowId`。原 Authority／Broker／RunHost／生命周期 owner 须取得 E09/E13 的原窗创建与首绑、两笔 IDB 原生终局、两种 ACK、实际 Worker 构造与动作计数，以及同 Run 一次释放和解占。 [当前创建源码](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:361) · [当前 RunHost](/Users/shopme/Documents/workspace/opendesk-browser/src/run-host.js:84) · [原件准入证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:608) |
| 历史与收回 | 当前历史服务仍读取通用 Authority 快照。原 Authority、②、③及④须取得不可变归属、受权单项及旁路直接调用的真实回包、机器结账、双租期、两个实际呈现区域及 AX／焦点收回。缺最终呈现或尾界时保留 `UNOBSERVED`。 [当前历史读取](/Users/shopme/Documents/workspace/opendesk-browser/src/page-events/web-task-ingress.js:535) · [逐路回包](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:559) · [实际呈现层级](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:524) |
| 两条新入口与最终结账 | 原件登记同包更新后 Task `ready`。其 13:31–13:35 回执仍显示 Side Panel／Worker 实际 revision 与磁盘不同，A/B Content、Ego 路由及登录待证。④须先读回同候选实际应用与原生观察能力，再各取一条全新原 Request／Run／Result、精确 B、一次释放和逐项清理回执。V2 的 A 提交仍需当次授权。 [最新原生读回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:588) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:616) |

**本次结论为 R23 架构设计 93／100，保持未冻结。** 两条官网链、原生竞态和撤权呈现的验证状态仍以同候选原始回执为准。

## 信任与授权

**REJECT · Web Flow R23「信任与授权」独立盲评 92／100**

R23 距本角色 95 分门槛差 3 分。设计已将可信审批、一次性许可、产品读取和机器结账放在各自的权威路径。扣分来自四个规约缺口，其中两个发生在**权威失权已生效、通知仍在途**的窗口。实载缺证独立列出，未计入设计扣分。

唯一受评原件已完整读完，共 618 行、189,841 字节。复算 SHA-256 为 `336621ef540f6cc0dca28aaff41d4970f4ffca102a463da937fc1bd5c1b85965`。两条固定拟稿向量及 A 模板的文本与 JSON 版本交叉验证一致。源码只读抽查限原件链接，未打开旧固定候选、历史评分、评分聚合或其他评审，未启动浏览器、服务或测试。 [R23 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 扣分依据 |
|---|---:|---|
| 可信端口、读者与手势绑定 | 18／20 | 拒绝、取消、停止的 Worker 端调用资格未闭合 |
| 一次许可、持续授权隔离与期限 | 20／20 | 卡 revision、正文读代次、可信手势、原子核销、绝对期限和旧审批链对照足够明确 |
| 撤权、恢复与实际派发 | 23／25 | 有效接纳之后，B 创建和首导航缺权威撤权迟到的派发判据 |
| 产品读取面、投影与收回 | 18／20 | 最终出包缺跨撤权源的顺序凭证及对应反例 |
| 机器结账、清理与冻结 | 13／15 | 原键结账和一次释放规约充分，冻结对活接手凭证的裁决有两种读法 |
| **合计** | **92／100** | **18 + 20 + 23 + 18 + 13** |

### 逐项扣分

1. **可信端口 −2。拒绝、取消、停止需要各自的 Worker 端资格。** D‑03 明确把同一读者谓词用于待审详情、challenge 签发和许可落账。拒绝和取消有真实点击及事务竞态样本，但规约没明确旧注册、其他窗的合法侧栏、普通 RPC 持原请求键时，能否进入拒绝、取消或原停止路径。现行源码存在按侧栏 sender 或页面来源进入的 `revoke-request` 路径，因此“复用原停止链”留下了实质选择。反例是另一普通窗的真实侧栏持正确 `requestId` 和来源，尝试取消原窗已批准的项。最小改正是在原 Gate 列出三类操作各自的证件、当前上下文和最后写入谓词，另外声明合法 close-only 时谁有权停止。E15 加错窗、旧端口和普通 RPC 的真实调用，核原决定不变、零停止派发，同时保留原可信停止正例。 [R23 §D‑03 读者谓词](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:276) · [批准与拒绝竞态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:311) · [现行撤权路由](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:1566)

2. **撤权 −2。将权威顺序覆盖到 B 创建和首导航的实际调用。** R23 要求有效接纳证明覆盖 IDB 终局，也要求原撤权权威覆盖 Fill／Send transport。B 创建和首导航虽有同步复验和 A 关闭顺序用例，却缺少对权威撤权先于真实 Chrome 调用、通知晚到的同等裁决。反例是接纳有效、bootstrap 已建，随后原站点权限被撤回，Chrome 通知在 `tabs.update` 之后才到。仅凭最后一个本地 fence，验收可能接受一次失权后的首导航。最小改正是在原 Controller 的 `create`、`navigate` 两个既有派发键上要求可对序的权威凭证。权威撤权先行或凭证缺失时零下一次 Chrome 调用，派发已先行时按原键查证。E13 对两个边界各取撤权先行且通知迟到、调用先行的配对，分别核实际 create／navigation 次数与原清理。 [R23 接纳及动作围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:326) · [B 创建与首导航规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:383) · [现行首导航调用](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:422)

3. **读取 −2。最终出包须证明撤权尚未在权威源生效。** 有序 port、读序号和短租期能约束已合法发出响应的收回。R23 也明确要求 provider 换轮覆盖历史实际出包，但对独立的站点、scope 或安装撤权，末段只写复验和发送共用同步边界。反例是历史正文已构造，安装换代在权威源先提交，旧 Worker 的失效通知延迟，旧连接仍连续并发出正文或续签。最小改正是明确哪些权威能与出包共序，其他来源如何提供覆盖实际发送的凭证，缺证时封出口。E12/E16 加权威撤权先于出包、通知后到的实包对照，逐项核新增正文、安全行和续签为零。发送确证先行时，继续按现有在途和收回判据裁决。 [R23 有序响应及租期](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:493) · [续签与 provider 出包围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:499) · [现行历史批末复验](/Users/shopme/Documents/workspace/opendesk-browser/src/page-events/web-task-ingress.js:585)

4. **结账与冻结 −2。冻结事务只能消费逐源尾界或覆盖提交的权威连续性凭证。** 第 247 行要求这项强判据，第 249 行又允许冻结事务核「当前有效接手或已证尾界」，第 253 行明确比较更正水位，但未消除两种读法。反例是 AX 接手源在冻结提交前已断流，接手租期仍有效，更正尚未到达，清单和水位也未变。按后两处的读法，候选可短暂取得冻结资格。最小改正是将第 247 行的强条件直接写成第 253 行的冻结事务前置条件，并加一例在源先断、通知未到时申请冻结，要求初次提交即拒绝。已持久 Result、一次释放及清理回执仍按原键保留。 [R23 接手与冻结条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:245) · [冻结事务及竞态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:253)

### 独立实施与验证阻塞

- **生产可信入口与许可。** ②、原 provider／Gate／可信侧栏 owner 尚需接通并实证原提交因果、终结回复、分支顺序和权威覆盖，再由④取真实 SIDE_PANEL、一次批准及拒绝／取消回执。候选登记的 Node 证据只覆盖各自用例。 [R23 生产来源停止条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:71) · [现行源码及验证状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:591)
- **原生撤权、准入和退役。** 原 Authority／Broker／Controller／RunHost、Offscreen 与固定 Content owner 尚需同候选证明两个 IDB 事务、关闭双序、持久撤权及恢复、B 最后动作、ACK 丢失、原键退役和一次释放。现有首导航定向用例不能关闭权威撤权通知迟到的用例。 [R23 六段表的准入及执行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:608)
- **全部读取面及结账。** ②、原 Authority 与可信 UI owner、③和④尚需取逐路真实回包，覆盖单项、全量、旁字段、动作缓存、下载及机器回执，并证明合法 close-only、失权收回、清参数后跨库迟到结账。E16 待审与历史各需实际呈现、AX 与旧帧尾界。 [R23 逐接口验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:559) · [E16 呈现预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:518)
- **同候选与两条新入口。** ④尚需取侧栏、Worker、A/B Content 的实际应用身份，新 Ego 连通与登录证据，以及两条新入口各自的原 Request／Run／Result、原 B、一次释放和清理封账。 [R23 同候选身份](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:595) · [实载顺序及停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:612)

本角色的复评条件是后继固定原件明确裁决上述四个反例。冻结仍须同一固定候选四评各达 95、全部实施阻塞取得原回执、两条全新入口证据齐套。R23 保持未冻结。

## Ego UI

## Web Flow R23 · Ego UI 独立盲评

**92/100。未达 95 分设计门槛，保持未冻结。** 评分针对原生侧栏、窗口、观察时序、AX 和实际取证规约。尚未实载的项目单列，未计入设计扣分。

完整分段读完指定原件 618 行，共 189,841 字节。复算 SHA-256 为 `336621ef540f6cc0dca28aaff41d4970f4ffca102a463da937fc1bd5c1b85965`。两条拟稿向量、A 提交模板、预期回复的转义和末尾字节，以及三条隔离探测 URL 的摘要均一致。本次仅只读核对原件和其中两处当前源码，未启动或操作浏览器与服务。 [R23 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md)

### 可复算评分

| 分项 | 得分 | 判据 |
|---|---:|---|
| 原生侧栏与窗口、原 B 归属 | 20/20 | 两入口分别证明原窗和面板身份，B 首绑、移窗、查看和交还使用原窗口、标签、文档及操作键。 |
| 观察时序与冻结 | 23/25 | 离散读回、锚点同刻和连续覆盖分开裁决。冻结前观察接手的资格条件仍有冲突。 |
| 键盘、AX 与读屏 | 16/20 | 大部分停点规定了真实焦点、下一 Tab 和旧 Enter 的验证。异步焦点归还和原生读屏排队的边界仍有缺口。 |
| 实际取证可执行性 | 18/20 | 回环、官网、迟到注入和首帧测试各有独立身份、正反例及停止条件。关键原生来源缺少可交接复核的能力探测入口和回执。 |
| 原回执、清理与环境归属 | 15/15 | 原 Request、Run、Result、B、一次释放及清理逐项关联。Node、回环 CFT 与 Ego 现场证据分属各自环境。 |
| **总分** | **92/100** | **20 + 23 + 16 + 18 + 15** |

### 逐项扣分

1. **−2｜冻结事务对观察接手凭证有两种判法。** 第 247 行要求逐源消费权威尾界，或以权威连续性凭证覆盖至冻结实际提交。第 249 行又允许冻结事务核「当前有效接手或已证尾界」。反例是 AX 接手租期仍有效，源已断流，断流更正尚未送达。按后一条可冻结，按前一条必须拒绝。最小改正是全篇统一以第 247 行的强条件裁决，逐源记录权威覆盖上界及其与冻结提交的顺序。配对验证租期仍活跃但覆盖缺失时拒绝，以及确证尾界或跨提交覆盖时才取得冻结资格。 [强条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:247) · [冲突条款](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:249) · [冻结事务](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:253)
2. **−2｜异步收回的焦点落点缺少原焦点归属条件。** 第 489 行在敏感区持焦时才要求归还焦点，第 294、505 行则直接规定到期后的落点。反例是卡 A 的租期到期时，用户已把焦点移到卡 B 的「查询原请求」。照到期条款聚焦区域标题会中断卡 B 操作，下一次 Enter 的接收方也会改变。最小改正是在收回提交时核对当前焦点是否仍落在本次移除或失效的控件上，再执行原引用、重查或标题的落点规则。增加焦点已移至另一卡及浏览器原生控件的反例，实读焦点、下一 Tab 和零旧许可。 [焦点优先级](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:294) · [持焦条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:489) · [安全行到期](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:505)
3. **−2｜读屏队列的零泄漏判据缺少原生自动播报对照。** 通用 live region 提示与隔离标记覆盖了应用主动入队。反例是原生读屏在失权前因焦点或 AX 值变化排队朗读卡片字段，随后 AX 树已收回，旧朗读才开始。现有标记可证明通用提示合格，同时漏掉该输出。最小改正是明确区分应用状态播报、原生焦点或值变化触发的自动播报、用户主动朗读三类，并为前两类各取独立的真实入队及输出或尾界回执。对无法撤销的失权前合法朗读单独记录可证事实。 [播报与队列规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:27) · [实际 AX 与焦点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:510)
4. **−2｜关键原生能力预检缺少可直接复跑的入口和稳定回执定义。** 回环 CLI 有计划接口，E16 也规定了 Chromium token 到 macOS 可见表面的证据要求，但原件未指定同版本 Ego 的源尾界、跨解绑接手和 E16 最终可见输出各由哪个探测入口出具何种原始回执。反例是同版本 Ego 能读三次窗口快照，接收桥也有连续编号，但拿不到源端尾界。④ 能判现有样本缺证，接手 owner 仍无法从一份预检回执定位缺的是原生源、事件桥还是归档接手端。最小改正是每项补只读探测入口、固定目标、正负触发和回执字段，标明首个缺证端。能力未选定时也可先固定返回 `UNOBSERVED` 的最小探测契约。 [Ego 配对及隔离条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:211) · [计划 CLI](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:225) · [E16 原生呈现通道](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:520)

### 独立的实施与验证阻塞

| 停点 | 缺证与恢复条件 |
|---|---|
| **同候选应用与官网就绪** | 原件最后一次原生读回记录侧栏和 Worker 仍为 `b6637171c183…`，磁盘及扩展资源为 `2d0c5bda6218…`。原件记录同包 `ready`，实际 A/B Content 和连续应用代次、Ego 路由及登录仍缺证。由原开发服务与 Ego／网络 owner 恢复原路径，④ 读回同候选应用身份和官网就绪。 [现场记录](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:581) |
| **E01W／E03／E11 窗口实载** | 计划回环模式、原生 AX 和浏览器锚点、迟到配对及跨解绑接手未获同候选回执。由④、夹具与观察器 owner 取得指定 hold 下的 E03，以及无暂停主链的三锚点、原 B、动作计数和清理尾界。回环与官网各自结账。 [回环模式](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:225) · [环境归属](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:237) |
| **E15 可信一次卡与 E09／E13 可见退役** | 当前可见 V2 路由仍是持续批准。生产 provider、一次审批、可信点击及在途状态，和原 Broker／Authority 的实际接纳、撤权、退役及解占均需同候选闭环。由②、③及原框架 owner 接原路径，④ 用真实侧栏取待审零 Run、一次许可、原账本、焦点和停止回执。 [现行审批源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:351) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:603) |
| **E12／E16 历史与收回** | 缺统一权限投影、可信有序 port／读代次、两个 ROI 在 macOS 的实际首帧和旧帧尾界，以及相应的 AX、焦点与读屏回执。由②、③、可信 UI 与原生观察器 owner 接原路径，④ 分别取待审和历史样本。缺任一端继续记 `UNOBSERVED`。 [E16 取证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:510) |
| **两条全新官网入口** | 两条主链均缺同候选原 Request／Run／Result、原 B、一次释放及清理回执。由④先取「我的」，V2 在真实「仅本次」及当次 A 提交授权具备后取证。 [原件实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r23-review-candidate-20261203.zh-CN.md:616) |
