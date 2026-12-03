# Web Flow R22 独立盲评原文

固定原件 SHA-256 为 60a0f0f2cbaa5c11a8e1b3634eced4ae84ee2058aecb5628cec0598283374a8b。按产品、架构、信任与授权、Ego UI 顺序为 94／93／94／94，R22 未冻结。

## 产品

## Web Flow R22「产品」独立盲评 · 94/100

**设计验收规约低于 95 分门槛。** 三处扣分均来自可复现的用户流程缺口。实施和实载缺证单独列出，未计入扣分。

已复算 [R22 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md)，共 586 行、181,553 字节，SHA-256 为 `60a0f0f2cbaa5c11a8e1b3634eced4ae84ee2058aecb5628cec0598283374a8b`。已分段读完，另核两条拟稿向量可解码，完整 A 模板与预期回复逐字对应，候选 ID 占位符各出现一次，两段均无尾部 LF。

| 分项 | 得分 | 原件依据 |
|---|---:|---|
| 双入口用户操作 | 18/20 | 固定输入、真实入口、提交前检查、原请求查回及明确效果。见第 7–23、97–115、567–569 行。 |
| 双入口失败恢复 | 18/20 | 开始回执丢失可从原参数区查回，未知按原键对账，权威确证后才开放独立新请求。见第 17–21、39–55、330–336、385–391 行。 |
| 窗口与 B 查看 | 20/20 | 同窗后台拟稿、运行中查看与退役收回、交还后原标签查找、错目标和未知 ACK 均有可判定对照。见第 121–176、209–217 行。 |
| 一次审批、拒绝与撤权 | 20/20 | 全文及空白可核、一次许可、拒绝与取消、到期与撤权、真实手势和长期设置零写均有正反用例。见第 264–345 行。 |
| 历史查回与收回 | 18/20 | 原引用、正文与安全状态期限、错窗和失权、键盘与 AX、恢复首帧及迟到回闪均有判据。见第 453–541 行。 |
| **合计** | **94/100** | **18 + 18 + 20 + 20 + 18** |

### 逐项扣分

1. **入口版本漂移后缺少用户可执行的恢复合同（−2）。** 第 567–569 行规定保留原参数区或待审卡并封推进，但只定义④的取证与恢复顺序。反例是「我的」参数已填，或 Web Flow 原卡已展开，Worker 与相关 Content 此时跨版，用户回到原界面按 Enter。即使旧动作零派发，验收仍无法裁决用户应看到什么、焦点落哪里、如何确认环境已恢复。最小改正是为两入口补一个可读的更新等待态及只读重查，明确保留可读参数区或原引用、旧控件不可操作、重查零派发。配对验证仍不一致和已恢复两种结果，旧 Web Flow 卡不得因 revision 切回而恢复批准。 [原件第 567 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:567)
2. **已派发 Fill 被 composer 终结守卫确定拦下时，部分原因缺少产品回执与恢复判据（−2）。** 第 330–336 行要求 composer 唯一、未生成，并阻断路由变化或已有会话，但用户可见的已证原因及恢复样本只明确覆盖输入、附件和 IME。反例是 B 仍为空且无附件，最后检查发现生成中或 composer 多匹配，收到原 guard 终态且 setter、Send 均为零。规约可以判零副作用，却无法判两入口是否给出正确停点及可行下一步。最小改正是补一个覆盖这类可证拦截的安全原因和只读原结果入口，用一条两入口配对样本核「本次未写入 · 未发送」、释放一次、旧键零补派及恢复后独立新操作。效果证据不足仍显示未知。 [原件第 330 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:330)
3. **同一 A 文档正常进入新一轮后，旧历史能否继续按引用查回缺少唯一判定（−2）。** 第 479 行规定 A 开放时按 provider 原分支代次裁决出包，第 533 行要求同源多条历史按引用命中各自 Result。反例是在同一 A 文档、同一分支连续完成两个独立拟稿，第一条仍在正文期限且权限未撤，用户随后查第一条。规约未明确正常追加一轮、revision 前进但未切分支时，第一条应可读还是收回。最小改正是明确该转换对旧正文、安全行与原引用的规则，在 E12 加入连续两轮后查两条原引用，并与切走再切回对照，逐条断言 Result 命中或不可查询。 [原件第 479 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:479) · [原件第 533 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:533)

### 独立实施与验证阻塞

- **同候选实载。** 原件登记 Task 0.2.3 generation 6 已 `ready`。实际侧栏、Worker、A/B Content 的同候选连续应用，以及 Ego 原路径和官网登录仍缺凭证。④需在授权范围内取两条全新原 Request/Run/Result、原 B、一次释放和最终清理。 [原件第 553 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:553) · [原件第 565 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:565)
- **窗口与 B。** E01W/E03/E11 的专用回环模式仍待接通。官网仍需原生 Chrome/AX 锚点、同 B 绑定与交还、零程序激活、同版本 Ego 迟到配对及观察尾界。 [原件第 219 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:219) · [原件第 577 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:577)
- **授权、派发与退役。** 生产 provider 权威能力和真实可信「仅本次」接线未证。E09/E13/E15 仍需实证原 Broker 接手、A 关闭双序、实际最后派发围栏、退役与一次释放、真实手势及拒绝和撤权回执。 [原件第 573 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:573) · [原件第 575 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:575)
- **历史与收回。** 仍需 E12/E16 的持久归属、完整快照权限投影、机器结账、可信有序 port、两处实际呈现首帧与尾界、AX、焦点和读屏回执。现有定向证据覆盖正文硬截止与精确原项读取。 [原件第 486 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:486) · [原件第 578 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:578)

父任务可据三条反例固定后继原件后再盲评。此次仅完成原件与向量的只读核验，未启动或操作浏览器、服务。

## Browser / Controller 架构

## 独立盲评结果

**Browser／Controller 架构 93/100，未达 95 分设计门槛。** R22 保留了原 Authority、Broker、RunHost 和 Trigger Ledger 的职责，把接纳、派发、实际动作、持久结果和一次释放分开取证。四处规约缺口仍会影响实作或验收裁决，其中两处允许实际状态先失效、负责执行或冻结的一方仍凭旧证推进。

唯一受评原件为 R22，共 181,553 字节、586 行，已分段完整阅读。复算 SHA-256 为 `60a0f0f2cbaa5c11a8e1b3634eced4ae84ee2058aecb5628cec0598283374a8b`。两个正文向量、完整 A 输入、预期终结回复、唯一占位 ID、无尾随 LF，以及三个探测 URL 的摘要均通过静态核对。本评审只读，全程无浏览器、服务或原生操作。[R22 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:1) · [固定输入](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:97) · [探测向量](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:221)

| 评分项 | 得分 | 裁决依据 |
|---|---:|---|
| 原平台归属 | 24/25 | 原平台继续持有接纳、槽、执行登记及退役。正文单项缺少明确的 Authority 内部读取边界。 |
| 因果并发 | 23/25 | 两笔 IDB 事务、两种 ACK 和原派发键分开裁决。Offscreen 关闭与新领取缺少共同序列。 |
| 实现合同 | 23/25 | B 的固定策略、目标代次、一次消费和终结 guard 有明确要求。校时加同步 guard 无法证明短承诺覆盖实际动作。 |
| 原始证据闭环 | 23/25 | 原回执、观察覆盖、清理和迟到更正各有判据。当前冻结事务仍可先于已发生的源失效被登记。 |
| **合计** | **93/100** | **100 − 1 − 2 − 2 − 2** |

## 逐项扣分与最小修正

1. **原平台归属 −1｜明确历史正文的内部读取边界。** R22 把通用快照限制为安全投影，把正文限定在可信 Web Flow 单项历史。当前历史实现恰好经 `snapshotControllerRun` 取原 Result。反例是按规约收紧快照后，合法历史展开也失去正文。为恢复功能，实作者可能给通用快照加宽入口，或让历史服务直接读取 Durable Result。最小修正是在原 Authority 定义一个仅供可信历史单项使用的内部投影，明确经原认证读者、原 R/Run/Result、有效接纳和当前读权裁决。原历史负责调用和有序交付，旧快照调用随之迁移。验收抓同一 Result 的三份实际回包：合法历史单项有正文，通用快照只有获准安全字段，最终发送前失权的单项为零正文。[R22 快照与历史投影](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:457) · [现行历史读取](/Users/shopme/Documents/workspace/opendesk-browser/src/page-events/web-task-ingress.js:532) · [原 Authority 快照](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:260)

2. **因果并发 −2｜限定关闭必须与领取共用序列。** R22 要求先确认原 Offscreen 无并行领取、运行或结账，并在恢复期间封住创建和接纳。反例是检查读到空闲后、实际 `closeDocument()` 前，同一 Offscreen 接到并领取 Cloud、计划或 Web Flow 工作，尚未进入 `startControllerRun`。此时槽仍可为空，接纳锁也无法证明没有领取。当前 Broker 对 `cloudNext`、`listDueSchedules` 的路由与 start 分开，Web Flow 的领取也是独立步骤。最小修正是在原 Offscreen 生命周期里按注册、document 和 session 持久关闭新领取入口，让已领取、在途接手和未确认结账先按原键裁决，再准许唯一关闭。E13 增加领取先赢和关闭封门先赢的双序，归档原领取键、Owner、关闭意图、实际调用及后续接纳差量。[R22 限定关闭](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:402) · [原生命周期空闲检查](/Users/shopme/Documents/workspace/opendesk-browser/src/cloud-control/runner-lifecycle.js:44) · [Broker 路由](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/broker.js:238) · [Web Flow 原领取](/Users/shopme/Documents/workspace/opendesk-browser/src/page-events/web-task-ingress.js:203)

3. **实现合同 −2｜短承诺须覆盖实际 setter／click。** R22 要求 provider 围栏覆盖 B 的实际动作，B 侧实现描述落在同一同步段比较绝对截止。反例是 B 的最后时钟检查通过后线程被抢占，承诺到期、A 切轮，B 随后恢复并执行 setter，而失效通知仍在途。无 `await` 只约束 JS 任务顺序。最小修正是定义 provider 与 B 单次动作共用的裁决协议，让 provider 承诺覆盖至同键动作终结，或以平台原语原子裁决失效和实际动作。若原平台缺少该能力，生产能力预检须封住该路径。E13 增加**最后检查之后、实际动作之前**跨期切轮的反例，保留 provider 原序、B 最后校验、对应 dispatchId 和实际动作计数。现有的「先到期、再到最后 guard」样本无法区分这两个窗口。[R22 B 端命令围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:337) · [短承诺与现有样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:341)

4. **原始证据闭环 −2｜区分可撤销审定与最终冻结。** R22 已覆盖更正先落账和冻结先落账，并定义同键撤销。仍存在第三种应单独裁决的顺序：AX 接手源已重启或丢失覆盖，原租期尚未到，失效更正晚于冻结提交。此时完整清单及更正水位都可能仍显示旧版本，冻结事务会短暂产出合格资格。最小修正是把仍依赖活接手的记录标为可撤销审定，最终冻结消费逐源权威尾界，或消费能覆盖冻结提交的权威连续性证明。加一条「实际断流 → 尝试冻结 → 失效更正到账」反例，核断流原锚、冻结事务和资格读回，确保期间无最终冻结资格。代价是等待证据尾界，已保存的业务与清理回执仍可对账。[R22 观察接手与冻结事务](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:239)

## 独立实施／验证阻塞

| 停点 | 缺证与恢复条件 |
|---|---|
| **候选和现场身份** | 同包更新的原始回执已核，0.2.3 generation 6 为 `ready`，业务计数未变。该次现场记录仍有 Ego 两站代理失败、登录 DOM 未到达及实际 revision 与磁盘不同。④ 与原开发服务、Ego／网络 owner 须取得新的实际 Side Panel／Worker／A、B Content 同版读回，确认原路由和登录。原更新回执的 SHA-256 与现场文件登记一致。[Task 读回](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/task-same-package-rebind-readback-2.0.7.json:72) · [现场原始回执](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json:35) · [R22 应用身份门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:565) |
| **E01W／E03／E11** | 计划的回环模式尚缺正向启动、隔离和指定 hold 回执。④ 与夹具／观察器 owner 须补真实 Chrome／AX 锚点、原 B 放置、实际调用尾界及同版本 Ego 迟到配对。两条官网主链尚缺各自新 Request／Run／Result、逐字草稿、一次释放和清理。 [回环模式](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:219) · [两入口原生清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:573) |
| **E15／E09／E13** | ② 与 provider、Gate 和可信 UI owner 须证明生产原提交因果、权威切轮顺序、真实「仅本次」手势及同文档接收。原 Broker／Authority／RunHost／Offscreen owner 须实取接纳与执行登记原生终局、两种 ACK 各自的对账、B 动作末端、硬撤权恢复、待退役及一次解占。现有 Node 与直连证据各自有效，覆盖止于原用例。 [生产 provider 停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:71) · [现有证据边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:561) · [准入和执行缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:575) |
| **E12／E16** | ②、③ 与原 Authority／可信 UI owner 须验证统一投影、合法 close-only、槽复用后的原键结账及独立安全行失权。④ 与原观察器 owner 须取得两处真实 ROI 的首帧、旧帧尾界、AX 和焦点原回执。缺相应原生能力时保留 `UNOBSERVED`。 [首帧与 AX 能力预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:496) · [结果与交付缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:578) |

**父任务处置：保持未冻结。** 四项规约修正纳入后继固定候选后重新盲评。实施与验证按同候选原回执独立关闭。[R22 冻结门槛](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:3)

## 信任与授权

**REJECT · R22「信任与授权」独立盲评 94/100**

R22 距 95 分设计门槛差 1 分。扣分来自三处规约缺口：跨 revision 的可信端口读权、权威撤权早于实际派发但通知迟到的裁决，以及 Controller 命令账本的正文返回与保留规则。未实载事项单列，未计入扣分。

已逐段读完原件 586 行，复算 SHA-256 为 `60a0f0f2cbaa5c11a8e1b3634eced4ae84ee2058aecb5628cec0598283374a8b`。A 提交模板、预期回复和 Web Flow 拟稿向量逐字一致。评审仅执行只读核对。 [R22 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 判据 |
|---|---:|---|
| 可信端口与读者身份 | 19/20 | 原窗、顶层文档、可信注册、卡与挑战绑定明确。缺跨版旧端口的读权闸门与反例。 |
| 单次许可与效果约束 | 20/20 | 手势起算、挑战与许可原子核销、拟稿与发送分权、旧持续入口隔离、派发与送达区分均有正反例。 |
| 撤权与在途裁决 | 23/25 | 涵盖恢复检查点、接纳事务和已发动作对账。缺正常在线时权威撤权先于 transport、通知迟到的反例。 |
| 所有读取面与收回 | 22/25 | 快照、历史、下载和实际呈现的规则细致。Controller 命令回包及其耐久副本缺明确验收。 |
| 机器结账与一次释放 | 10/10 | 可按原登记、原 Result 和不可变释放回执跨 Host 恢复。清正文、槽复用、迟到合并、错 Host 和重复恢复均有判据。 |
| **合计** | **94/100** | **19 + 20 + 23 + 22 + 10** |

### 扣分与最小改正

1. **可信端口 −1。** 原侧栏保持连接并展开正文，Worker 安全应用新 revision，旧侧栏注册仍可解析，随后发出续签或收到已排队的正文响应。R22 明确了跨版零批准和样本失效，但初读、续签及 reducer 的门没有明确绑定侧栏与 Worker 的共同协议版本及连续应用代次。执行者仍须决定旧连接能否取得或呈现新授权响应。最小修订是在原端口绑定双方实际 revision、协议和连接代次，明确不匹配时作废旧租期及排队响应。E16 加旧侧栏与新 Worker、切版后切回两例，验零敏感包、零续签、零旧响应恢复。 [R22 可信读者](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:268) · [有序端口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:473) · [跨版规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:567)

2. **撤权 −2。** 反例是权威站点权限先撤销，Worker 仍在线，但通知在下一次 Fill 或隔离 Send 的 transport 之后才到。R22 对接纳规定了权威顺序，对动作则在 Worker 收到撤权后同步关门。现有 E13 在途样本从 transport 已发开始，遗漏了权威撤权已生效、transport 尚未发生的窗口。最小修订是在实际派发处指定可覆盖该调用的现行权威凭证及缺证停点，加入两种顺序配对。撤权先行验零 transport、零实际动作；transport 先行沿原键核销实际效果。缺少可比较权威顺序时，样本保持未证。当前 Gate 的 Chrome 权限回调提供了明确的源码对照。 [R22 接纳围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:318) · [在途样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:345) · [Chrome 权限回调](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:1607)

3. **读取面 −3。** 固定 Task 的写后 `inputValue` 读回会经过 `controllerOperation`。当前 Authority 会存命令 `envelope`、`valueWire` 和 `reply`，同键调用还可能走缓存回包或共享在途 Promise。反例是 Fill 已派发，读回结果在 Web Flow scope 被撤回后才抵达，原 Host 随后重查同键。R22 给出了产品读取和启动副本的规则，第 535 行的逐路验收缺该命令的首次返回、同键返回和持久副本。源码证明这些出口存在，尚无实载证据判定泄露。最小修订是明确列入这三条路径，在返回边界区分仍获准的原执行读取与仅允许的最小结账回执，并明确原 journal 中各载荷的清理时点。E13/E16 在撤权、丢 ACK 和重启后核实际回包、持久字段及零补派。 [R22 执行副本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:445) · [逐路验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:535) · [同键返回](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1769) · [命令持久化](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1967)

### 独立实施与验证阻塞

- **生产 provider 与可信审批。** ②、provider 和可信 UI owner 须证明官网原提交因果、终结回复和权威切轮顺序，接通真实 `SIDE_PANEL` 一次审批。④取原手势、许可、handoff、送达及长期设置零写的回执。缺 provider 权威能力时停在解析前。 [R22 六段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:573)
- **撤权、有效接纳与退役。** Gate、Broker、Authority、RunHost 和固定 Content owner 须补 E09/E13 原生证据，覆盖 Chrome 权限跨 Worker 回收、接纳与 A 关闭的双序、最后 Fill/Send 边界、原槽一次释放，以及 Offscreen 关闭未知时的新建围栏。 [R22 准入与执行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:576)
- **读取与结账。** ②、Authority、③、④须补 E12/E16 全出口实包、合法同窗 close-only、提前失权与租期、实际画面和 AX 收回。机器路径另取先清参数、重启、槽复用后凭同一 Result 和一次释放回执完成结账的证据。 [R22 历史验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:533) · [机器恢复用例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:441)
- **同候选实载。** 原件记录同包更新后 generation 6 已 `ready`。实际侧栏、Worker、A/B Content 的同版身份、Ego 路由与登录、两条全新原 Request/Run/Result、一次释放及清理回执仍待④与原 owner 实证。原件登记的 Node 和旧夹具结果仅用于各自覆盖的用例。 [R22 现场记录](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:553) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:584)

复评条件是后继固定原件写明上述三处裁决及其原路径反例。冻结仍以同候选关闭实施阻塞、交齐两条新入口原始回执为准。

## Ego UI

## Web Flow R22 · Ego UI 独立盲评

**设计与验收规约 94/100，未达 95。** 唯一原件为 /Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md。先复算 SHA-256 为 `60a0f0f2cbaa5c11a8e1b3634eced4ae84ee2058aecb5628cec0598283374a8b`，共 586 行、181,553 字节，已分段完整读完。离线检查两条拟稿向量保留首尾空格和空行，A 模板和预期回复与机器向量相符、均无末尾 LF，Web Flow 正文逐字匹配且为 `send:false/returnMode:none`。三个网络探测 URL 的固定哈希均吻合。运行缺证列在下方，本评分仅依据规约质量。

| 分项 | 得分 | 扣分 |
|---|---:|---:|
| 原生可信侧栏、键盘与状态反馈 | 24/25 | 1 |
| 原窗、B 绑定及交还后的可达性 | 24/25 | 1 |
| Chrome 与 AX 观察时序 | 22/25 | 3 |
| 实际取证、清理及封样 | 24/25 | 1 |
| 合计 | **94/100** | **6** |

### 扣分、反例与最小改正

1. **侧栏焦点迁移 −1。** 正文和挑战由关联读代次一起失效，安全行可独立存活。原批准按钮持焦、正文与挑战在同一提交中共同到期时，挑战到期条款把焦点移到「重新查看」，正文收回条款把焦点移到原引用且下一 Tab 才到「重新查看」。分开验证两种单独到期，仍可留下同一终态的两个首焦点。按合并提交后的权限和原持焦控件固定优先级，约定安全行退场、正文收回、仅挑战到期三者的唯一焦点和下一 Tab。加同批与相反送达顺序两例，核原生 AXFocusedUIElement、下一 Tab 和旧 Enter 零许可。[挑战到期](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:282) · [正文及安全行焦点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:284) · [独立读代次与收回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:469)
2. **交还后的人工定位 −1。** E11 把同标题 B 的人工找回系于原生视觉序位，但缺键盘和读屏用户的等价定位判据。比如原生条视觉位置唯一，当前 Ego 的 AX 可访问标签只报同名，分组/固定标签又使 Tab 顺序无法证明等于视觉序位。按现条款鼠标例可通过，键盘仍不能仅凭提示定位原 B。仅在原生 AX 可验同一分组、固定标签计数和位置映射时报告对应键盘路径，或明确位置不可确认。补一例让用户仅按受支持原生键盘路径命中精确 window/tab/document，另做 AX 顺序不明的保守对照，均保留零程序激活。[E11 序位与同标题对照](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:156) · [重排与折叠处理](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:158)
3. **必取锚点的正向证明 −3。** 规约正确区分同刻、业务锚点与全程连续，也明确短时配对不能替代原生顺序。缺的是逐锚可复跑的正向证明格式。反例是两流都在点击前合格、也确证点击前有共同有效时刻，但有一流最后一次可证状态止于点击前。其镜像是释放后两流同时对上原窗，但在此前释放时刻仍缺覆盖。同样点读和计时回执可以给离散项 PASS，却只能给主锚点 UNOBSERVED。锚点规则要求跨过整个校准区间，现 200 ms 样本完整区间却规定只在锚前或锚后，不能自动填入这段缺口。为每源、每锚明确分别记录采样区间与权威状态有效区间，指定跨锚的证据载体、边界语义和尾界，正例提供一份最小回执样式。加释放时状态缺证但稍后配对正确的反例。若当前两源无跨锚能力，保留现门槛并将官网主样本继续标未观测。[同刻与锚点裁决](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:174) · [三业务锚点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:195) · [单侧窗口、200 ms](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:198) · [主样本判定](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:211)
4. **E16 实际可见输出的证明边界 −1。** 规约要求真实呈现 token、同 token 像素、无遮挡和旧帧尾界，仍未定义所选 Chromium 反馈在哪一层足以断言原 macOS 窗口屏幕可见。具体反例为 Chromium 已为干净侧栏报告首个新帧及队列尾界、AX 已清，但窗口合成路径仍复用先前提交的旧表面，实际屏幕旧像素并未同步清除。最小改正是在预检回执声明观测层级及原窗口最终可见输出如何与 token、像素和尾界正向对应，并在无敏感包上加入浏览器层已干净而窗口层仍旧的区分对照。只能证明浏览器内部层时，屏幕判据保持 UNOBSERVED。两个 ROI 均独立裁决。[实收撤权及帧尾界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:488) · [首帧能力预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:496) · [实际像素覆盖和原窗绑定](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:498) · [输出归档](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:504)

### 实施与验证阻塞

- **同版就绪和两条新入口。** 原件记录同包更新至 0.2.3/generation 6 且曾读回 ready，当前侧栏、Worker、A/B Content 同版应用尚未获证，Ego 官网连通与登录仍待新凭证。Ego／网络 owner 和原 watcher owner 恢复原路径与安全应用后，④核对各端 revision、安装六元组与 readiness。④再单独取「我的」和官网 V2 新 Request/Run/Result、原 B、零 Send／适用的零 A 回填、一次释放和清理。官网还需原 provider 权威提交／分支凭证与原可信「仅本次」入口，并沿原明确当次授权。[现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:553) · [源码与验证状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:561) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:584)
- **E01W/E03/E11。** 文中两计划 CLI 尚未接通。④及夹具、观察器 owner 需固定有窗隔离回环、实际三项网络探测、原生 Chrome/AX 目标映射和捕获能力。独立拿 E03 的原 hold、真实激活与退役收回，另拿无暂停拟稿的三锚、原 B、零程序激活与清理尾界。官网迟到配对需同版 Ego 独享隔离和同事件链，CFT 对照仍按原件所列环境归档。[E03 专用 hold](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:170) · [Ego 迟到配对](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:205) · [计划中的 CLI](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:219) · [最终结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:235)
- **E15/E09/E13。** 现行可信卡仍为持续批准。原可信 UI/Gate/provider/Authority owner 接线后由④取同窗真实鼠标键盘、原文空白呈现及原生选择复制、一次审批/拒绝/取消/过期/撤权/换代、开始只读查回和执行页收回，联读原账本与实际计数。原 Broker/RunHost/Offscreen owner 提供同键接纳、任务退休、未知对账和原释放回执。已有 Node 检查只覆盖原件标出的用例。[实际选区和剪贴板](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:303) · [现行接线状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:561) · [六段原生验证缺口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:575) · [现行可信卡源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:329)
- **E12/E16。** ②、③与原 Authority/UI/原生观察器 owner 需实载统一历史投影、close-only、有序 port、正文与安全行独立收回，以及真实 AX、焦点、屏幕首帧／旧帧尾界和读屏队列。待审与历史各用独立 ROI。④取得实际原生回执，缺源能力时保留原样本及具体 UNOBSERVED。[真实 AX 预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:500) · [原历史样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:533) · [读屏原队列](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r22-review-candidate-20261203.zh-CN.md:29)

评审为只读。未启动或操作浏览器、服务，未打开其他候选或评分资料。
