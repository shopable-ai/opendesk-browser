# Web Flow R24 独立盲评原文

固定原件 SHA-256 为 8fe32ef538c1d004b0bdb3f6226fbf7d25449b370d8bdd6bb816735b11b45a00。按产品、架构、信任与授权、Ego UI 顺序为 94／94／93／93，R24 未冻结。

## 产品

## Web Flow R24 独立产品盲评

**94/100，未达到 95 分设计门槛。** 主要扣分来自一次拟稿的键盘审阅可能陷入重复重读，以及官网 A 已登录、执行页 B 随后遇到登录失效时缺少明确的用户恢复路径。

唯一受评原件共 638 行、197,559 字节，复算 SHA-256 为 `8fe32ef538c1d004b0bdb3f6226fbf7d25449b370d8bdd6bb816735b11b45a00`，与交付值一致。已逐段完整阅读。静态核对确认两条拟稿正文分别为 85 和 88 个 UTF-8 字节，A 展示模板与 JSON 规范模板一致，预期回复内的 `prompt` 精确匹配 Web Flow 正文，且两段模板均无尾随 LF。本次评分依据原件中的设计与验收规约。未加载浏览器或服务，未读取历史评分、评分汇总或其他评审。 [R24 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md)

### 可复算分项

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 「我的」入口及开始失败恢复 | 19/20 | 覆盖就绪重查、开始收据未知、同窗重开、防重和原 Result 查回。点击前的用户可读拟稿效果缺一条验收。 |
| 原窗、B 执行及交还 | 18/20 | 原窗绑定、首写、打开状态、同标题定位和失效查回可判定。B 登录失效缺少明确的恢复路径。 |
| 一次审批、拒绝、取消及撤权 | 23/25 | 预览绑定、权威截止、长期设置零写、真假回执与焦点收回均有对照。无障碍审阅与短挑战组合存在重复重读问题。 |
| 历史查回与收回 | 20/20 | 原引用、正文与安全行分权、同窗 close-only、手动结果对照，以及画面、AX、读屏和缓存的收回标准齐备。 |
| 双入口原始回执与冻结验收 | 14/15 | 两条链分别要求原 Request／Run／Result、原 B、一次释放与清理。冻结事务依赖的必验清单缺少可独立核对的枚举。 |
| **合计** | **94/100** | **19 + 18 + 23 + 20 + 14** |

### 逐项扣分

1. **一次拟稿可反复失去键盘批准机会，−2。** 反例是读屏用户展开正文，合法续签维持正文可读，但读完时首个挑战已过期。现行路径把焦点送到「重新查看本次拟稿」，用户重读后又可能在到达批准按钮前遇到同样的过期。E15 现有三个按键样本证明旧挑战作废和新挑战可消费，仍缺一条从慢速阅读走到批准的完整路径。最小改正是在正文和原 revision 持续有效时，允许用户阅读后从同卡主动取得新挑战，并让下一逻辑 Tab 到达「仅本次拟稿」。补一条真实键盘和读屏样本，阅读时间超过首个挑战期限，旧 Enter 零许可，用户完成审阅后取得新挑战，批准恰一许可。 [正文与重查](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:9) · [挑战到期与焦点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:302) · [五秒短租期](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:517)

2. **原 B 遇到登录失效后，用户缺少明确的恢复入口，−2。** 反例是 A 已通过官网登录预检，但在「我的」或 Web Flow 准入后，B 首导航进入可确证的登录页，或在首写前会话失效。当前登录恢复描述只覆盖 A 提交前。初始化失败和最终 guard 足以安全停止，但都允许界面只报导航、绑定或路由失败。用户无法从这条回执得知应在哪里完成登录，以及何时可开始下一次独立操作。最小改正是在同一原 Run 安全详情中增加已确证的登录原因，指向原入口的登录检查和只读「重新检查」。两入口各验一次 B 登录失效，原请求零 Fill、零 Send、同 Result 与一次释放。恢复登录后重查零派发，下一次运行仍由用户独立发起。 [提交前登录路径](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:65) · [初始化失败](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:53) · [最终站点边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:362)

3. **「我的」点击前只验新建网页，未验用户能确认未发送，−1。** 反例是参数区显示「将新建独立网页」，测试人员在夹具中传入 `send:false`，但视觉文案和无障碍描述仍未表明本次只写草稿。完成后验证零 Send 可以证明执行结果，无法证明用户在点击前看清了效果。最小改正是在原参数区按冻结前的实际参数显示「仅拟稿 · 不发送」，并关联「运行任务」的可访问描述。M1 在点击前读渲染和实际 AX，点击后核同一冻结参数及零 Send。 [手动参数入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:13) · [点击时冻结参数](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:419) · [执行回执](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:629)

4. **冻结依赖「完整清单」，但规约未给出可核对的必验项枚举，−1。** 反例是两个执行者均提交带摘要的清单，其中一个登记了 E16 正常到期和首帧，却漏掉 160 ms 的旧帧回闪对照。六段表能定位责任和缺证，但冻结方无法仅凭清单摘要判定遗漏。最小改正是为三组关键 UI 与两条官网入口固定必验样本 ID、环境、预期裁决和必取源。冻结验收增加删掉一个必验反例的样本，即使两条主链和其余收据齐全也必须拒绝冻结。 [冻结事务](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:263) · [旧帧回闪对照](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:534) · [六段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:623)

### 实施与验证阻塞

| 阻塞 | 原件记录及关闭条件 |
|---|---|
| **同候选实载与官网前置条件** | 原件记录同包更新后 0.2.3 generation 6 已读到 `ready`。后续现场读回中，磁盘与实际侧栏／Worker 仍存在版本差，A／B Content、Ego 路由和官网登录仍缺证。由原开发服务 owner 与④读回同候选实际应用、安装六元组和原路径连通。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:601) · [后续读回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:608) |
| **窗口与 B，E01W／E03／E11** | 专用回环模式和原生观察预检待接通。同候选须取得实际原窗与同 B 绑定、空 composer、逐字读回、三个 Chrome／AX 同刻锚、E03 原启用与退役收回、同标题人工找回、迟到更正和零程序激活计数。④与原观察器、夹具和 Controller owner 取各自环境的原收据。 [观察合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:221) · [预检接口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:231) |
| **授权、派发与退役，E15／E09／E13** | 生产 provider 的原提交因果和原轮排序能力待证，真实可信侧栏「仅本次」尚未接入。原 Broker 接手、有效接纳与 close-only、最终动作撤权、未知 ACK 对账、退役及本地解占均须同候选实证。由②及原 Provider、可信 UI、Authority、Broker、RunHost owner 接线，③核投影，④取实际回执。 [源码与验证状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:611) · [授权与准入待证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:627) |
| **历史与收回，E12／E16** | 定向 Node 证据覆盖正文硬截止和精确单项快照。待证同源多行与 close-only、统一投影和旁字段、清正文后机器结账、真实有序 port 与租期，以及两处 UI 的最终 macOS 可见首帧、旧帧尾界、AX、焦点和读屏输出。由②、③、④及原 Authority／观察器 owner 取各出口原回执。 [历史样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:579) · [最终可见合成判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:544) |
| **两条全新官网主链与最终清理** | 两条新的原 Request／Run／Result 和清理回执均缺。由④按原授权串行取证。Web Flow 还须当次授权 A 提交、真实待审零 Run、可信批准后恰一 Run。两条各证原 B、零 Send、一次释放及清理终态，Web Flow 另证零 A 回填。 [实载顺序与结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:636) |

本轮产品评审停在 **94 分，R24 保持未冻结**。四项规约修订应进入后继固定原件，再按该原件独立评分。实施与验证阻塞以上表所列同候选原始回执为关闭依据。

## Browser / Controller 架构

## Browser／Controller 架构盲评 · 94／100

R24 的设计评分低于 95 分门槛，**维持未冻结**。候选正确保留了原 Broker、Authority、Controller、RunHost、Trigger Ledger 和 Durable Result 的职责，并把派发、接纳、实际作用、持久结果与释放分成可核对的事实。主要扣分在执行登记到原 Sandbox 实际构造之间的撤权竞态，其余扣分来自共享锁、许可时序和验收判据的歧义。现场尚未实载的事项单列，未据此扣设计分。[R24 范围与门槛](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:3)

完整分段读完 638 行。原件 197,559 字节，审阅前后复算 SHA-256 均为 `8fe32ef538c1d004b0bdb3f6226fbf7d25449b370d8bdd6bb816735b11b45a00`。已用只读脚本核对两条正文向量、A 完整模板与预期回复的 JSON 字节关系，以及三条网络探测 URL 的摘要。两条正文分别为 85、88 个 UTF-8 字节，A 输入和预期回复分别为 449、280 字节，均按原件规定处理尾部换行。源码仅作定点澄清，未启动浏览器或服务。[固定输入](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:101) · [探测向量](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:237)

| 分项 | 得分 | 扣分 |
|---|---:|---|
| 原平台归属 | 24／25 | −1，共享生命周期与原接纳锁的调用顺序 |
| 因果并发 | 32／35 | −2，真实 Worker 构造和 execute 的最后裁决。−1，许可确认与读回对预览租期的关系 |
| 实现合同 | 24／25 | −1，固定向量样本的可信分类 |
| 原始证据闭环 | 14／15 | −1，冻结必验清单缺少可复算分母 |
| **合计** | **94／100** | **−6** |

## 逐项扣分

1. **−2 · 执行登记后的最后撤权裁决。** 原件规定先耐久登记，再一次核销 token 构造 Worker，并对 B 的实际 setter／click 单独规定最后围栏。**反例**是登记已提交、原 Host 已收 ACK、Sandbox `start` 已入队，硬撤权随后权威提交，Sandbox 此后才处理消息。一次消费只解决重复构造，现场还需要裁决这一笔构造是否合法。现行源码中构造发生在 Sandbox 消息处理器内，`execute` 又经过独立消息边界。**最小改正**是分别为 `NativeWorker` 构造和实际 `execute` 转发指定最终裁决方、权限凭证覆盖点与缺证停点。E13 在 ACK 后、构造前，以及构造后、execute 前各做撤权双序，保存对应 token、撤权权威序和各边界实际计数。[执行登记](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:389) · [ACK 裁决](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:393) · [Sandbox 实际边界](/Users/shopme/Documents/workspace/opendesk-browser/src/scripting/sandbox/sandbox.js:57)

2. **−1 · Offscreen 队列与原接纳锁缺少调用顺序。** R24 将关闭、创建和相关接纳放入原生命周期队列及原 admission lock。现有 Controller 接纳已自行获取同一排他锁。**反例**是恢复路径持锁等待后继 `startControllerRun`，而后继又申请同一把锁，导致冻结在已经具备接续资格的请求。**最小改正**是指定唯一持锁入口。锁内完成生命周期 journal 与资格裁决，锁外唤醒后继，由原接纳事务复验同键资格。E13 记录持锁者、释放、后继接纳及各自计数，覆盖恢复与 Cloud、计划、Web Flow 并发。[生命周期合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:434) · [现有 Controller 获取锁](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1232) · [原排他锁](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/run-admission-lock.js:5)

3. **−1 · 提交成功确认与同一行读回跨预览截止，判决可分叉。** **反例**是同一活 Worker 在预览租期到期前收到成功确认，原行读回在预览截止后到达，但 `approvalExpiresAt` 尚未到且权限仍有效。第 298 行允许仅持久读回晚到，第 300 行对现用存储的约束可读作成功确认与同一行读回都须在租期内。**最小改正**是写一张时序判定表，分别固定持久提交、成功确认、原行读回、Worker 重启和实际 handoff 的判定。为该反例明确唯一预期，并在 E15 留同存储键、两个截止和实际 handoff 增量。[点击期限与许可落账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:296) · [提交与读回规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:298)

4. **−1 · 固定 A 向量缺少独立于被校验文本的可信样本身份。** **反例**是隔离 E15 改一个 A 模板字符，assistant 仍返回合法 V2。若 Worker 只有在 A 字节与模板完全匹配时才进入向量检查，反例会落入普通 V2 解析，无法保证在候选入账前停止。**最小改正**是让受审验收清单在提交前把固定向量用例绑定至本次可信提交见证，样本身份只用于选择额外拒绝判据。并列验证同一偏离字节在固定用例中的零入账，以及普通合法 V2 按原规则处理。[固定 A 与预期回复](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:108) · [固定向量拒绝规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:117)

5. **−1 · 冻结事务有正确的比较机制，必验分母仍不可从原件复算。** 原件要求比较完整清单摘要和各源更正水位，但 E13、E15、E16 各自覆盖多项独立正反例，六段表也没有枚举稳定用例键和每例必取源。**反例**是归档器只收一个 E13 汇总结果，漏掉普通空闲关闭后丢 ACK 的独立用例，两条主链和已登记项仍可对齐摘要。**最小改正**是在取证前固定用例 ID、环境、必取源、应有结论以及允许独立登记的 `UNOBSERVED` 字段。冻结时对预期清单逐项比较，并验漏一项、重复项以及用错环境证据均拒绝。[冻结比较](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:263) · [独立空闲关闭对照](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:450) · [六段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:623)

## 独立实施与验证阻塞

| 停点 | 缺证、接手方与恢复条件 |
|---|---|
| 同候选应用及两条官网入口 | 原件记载 Task 0.2.3 generation 6 已读到 `ready`。侧栏、Worker、A/B Content 的同候选应用与连续代次，以及 Ego 原路径和官网登录仍待证。④与原 watcher／Ego owner 补实际读回，之后分别取得两条新链的 Request／Run／Result、原 B、一次释放及清理回执。[现场读回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:601) · [候选身份合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:615) |
| 官网生产见证与真实一次审批 | ②、原 provider／Gate／可信侧栏 owner 需证明官网提交因果、当前分支代次和各提交边界的权威覆盖，并接通真实 `SIDE_PANEL` 一次审批。生产能力缺证时停在接收解析前。真实审批接线缺证时保留原待审停点。[生产停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:75) · [源码状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:611) |
| 原生绑定、派发、退役与恢复 | ④和原观察器 owner 需取得 E01W/E03/E11 的实际 Chrome／AX 锚点及同环境迟到回执。原 Broker、Authority、Controller、RunHost、Sandbox 与 Offscreen owner 需用 E09/E13 补真实接纳、动作撤权双序、ACK 丢失、旧 Host 接手和一次释放。本次源码确认已有 bootstrap、原锁和退休链可沿用。[现有创建路径](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:361) · [原生与退役待证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:628) |
| 统一读取与真实收回 | 原 Authority、②历史服务、③可信投影与④需用 E12/E16 补真实出包、快照旁字段和下载拒绝、close-only、机器结账、短租期、AX 和最终 macOS 可见呈现。现行源码可见快照和 `finish` 各自的实际返回路径。验收须以同候选的原回包、两个 ROI 的实际呈现及旧帧尾界裁决。[当前快照](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:266) · [当前 finish 返回](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2142) · [E16 最终呈现门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:540) |

架构上应保留 R24 的原键对账、权威证据缺失时封门，以及产品读取与机器结账的独立权限。代价是 Chrome 或 provider 无法证明顺序时，原项可能持续待核对，新请求也可能受共享资源围栏阻挡。后继候选优先补齐 Worker 最终裁决和共享锁调用顺序，再用独立的原生回执决定这些路径能否解封。[原键与接纳处置](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:405) · [后台围栏解除条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:451)

## 信任与授权

**REJECT · 93/100 · R24「信任与授权」独立盲评**

**判定依据**　R24 已明确一次许可、有效接纳、实际派发、动作效果和机器结账各自的证据条件。距 95 分门槛的差距来自五处规约缺口，集中在最后一次检查之后，实际回包、原生调用或 B 交还之前。未实载项目单列，未计入扣分。

原件复算为 **638 行、197,559 字节**，SHA-256 为 `8fe32ef538c1d004b0bdb3f6226fbf7d25449b370d8bdd6bb816735b11b45a00`。已分段通读全部正文。两条固定向量均可解码，A 模板、预期终结回复和 Web Flow 正文逐字一致，A 输入及预期回复末尾均无 LF。本次只读原件及其指向的相关源码，未启动浏览器或服务。 [R24 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md)

### 可复算分项

| 分项 | 得分 | 满分 | 扣分 |
|---|---:|---:|---:|
| 可信端口与手势 | 19 | 20 | 1 |
| 许可与作用域 | 19 | 20 | 1 |
| 撤权、恢复与实际动作 | 23 | 25 | 2 |
| 所有读取面 | 19 | 20 | 1 |
| 机器结账与一次释放 | 13 | 15 | 2 |
| **合计** | **93** | **100** | **7** |

### 逐项扣分

1. **可信端口 −1。运行中「查看执行页面」缺最后可信调用门的反例。** E03 在最后异步查询后覆盖退役和移窗。若原 Side Panel port 在该查询后销毁或换注册，而原 B、槽和位置都还有效，现有规约未明确裁决实际 `tabs.update` 是否仍可调用。源码辅助函数在调用前已有 `assertAuthorizationCurrent()`，有现成接点。最小改正是在该边界明确校验原手势所绑定的 port/document/当前注册、原窗及现行查看权。E03 增加注册先失效与原调用先行两序，分别证明零调用和同 `operationId` 只读对账。 [R24 E03](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:39) · [原调用边界](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/webflow-execution-view.js:54)

2. **许可与作用域 −1。隔离 Send 的审阅目标与实际 B 的绑定语义不够明确。** E15 要求发送手势前核「指定隔离对话」，而 Task 只接受批准后创建的空会话根路由。若隔离环境中有两个合格空白 B，评审者无法从条款判定审阅覆盖的是逻辑目标，还是某个已存在的对话。最小改正是明确审阅时可核的隔离 Profile、原窗、精确 origin 和新建空会话约束，再声明许可只绑定本 Run 创建并首次认证的唯一 B。增加同 Profile、同 origin、同为空会话但替换 document 的负例，验零 Send transport、点击和提交。 [R24 隔离 Send](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:294) · [Task 新会话约束](/Users/shopme/Documents/workspace/opendesk-browser/task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js:17)

3. **撤权 −2。`claim` 的执行参数回包缺接纳前的最终撤权规约。** 原 `claim` 先取得 Ledger 行，异步查安装后直接返回 `row.scope.args`。R24 要求 claim 复验原轮，接纳后的 `Run.paramsWire` 也有同 Host 读取围栏，但未给接纳前的实际 claim 回包同等明确的撤权和恢复判据。具体反例是领取已提交，等待安装查询时撤权落盘并清参数，旧异步调用仍握有原行副本。即便后续准入拒绝，旧正文也可能已交给 Offscreen。最小改正是在真正发出 claim 载荷前，用原领取键、目标 Host 注册、期限及各源权威代次做最终裁决。E13 在该等待点配对撤权先行和回包先行，分别取完整回包、零敏感载荷或已交付实证，以及接收端失效和重启后的零重交付。 [R24 claim 围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:337) · [R24 执行参数清理](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:481) · [原 claim 实际回包](/Users/shopme/Documents/workspace/opendesk-browser/src/page-events/web-task-ingress.js:203)

4. **所有读取面 −1。Content 的生产 `query` 缺独立验收。** T5 只说 Content 读取原同文档、同 R 的状态，而原接口还返回 `requestId`、`runId`、`resultId` 和交付状态。逐路验收表枚举了可信侧栏、Authority 和下载路径，未明确该响应的字段白名单、适用截止或最终出包反例。同一顶层文档切走再切回且通知晚到时，侧栏和快照都可能正确关闭，Content 仍可能读到旧关联。最小改正是把生产 `query` 加入 E12/E16，明确实时状态与原标识的资格，抓完整响应，覆盖正文到期、安全权失效、同文档切回及发送前撤权。 [R24 T5 字段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:501) · [R24 逐路验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:579) · [原 Content query](/Users/shopme/Documents/workspace/opendesk-browser/src/page-events/web-task-ingress.js:278)

5. **机器结账 −2。生产退役缺 B 末端封闭与交还之间的明确依赖。** R24 的验收清理要求逐端封受理并核对最后动作，但生产退役段允许在精确证明 Host 消失后推进一次释放和 B 交还或隔离。Host 消失只能证明原执行宿主退出。若旧 `locatorCommit` 已到 B、尚未进入 setter，单凭 Host 退出和 Worker 本地关门，无法证明这条命令不会在 B 交还后续行。最小改正是把同 B 文档、同代次的最终受理封闭和在途键终局列为 `retainedTarget` 的生产条件；缺证时明确对应的隔离或待退役处置。E13 在旧 Host 消失前后分别注入迟到 commit，取 B 最终 guard、setter 计数、原 Result、一次释放及新槽未被旧键触碰的回执。 [R24 逐端封闭](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:253) · [R24 原 Host 消失退役](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:434) · [R24 释放事务](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:461)

### 独立实施与验证阻塞

- **可信入口与许可。** 生产 provider 尚缺原提交因果、当前分支代次以及覆盖实际事务提交的权威能力。生产可信侧栏尚缺原 ingress 的一次审批接线和真实 E15 回执。由②、原 provider 和 Gate／可信侧栏 owner 补齐，④取同候选原生证据。 [生产来源停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:75) · [当前接线状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:611)
- **撤权、接纳与退役。** 定向 Node 证据覆盖 Gate 等待时撤权落盘和 B 创建后零首导航。真实 Broker 接纳双序、close-only、各权威撤权源到最终动作的定序、跨 MV3 回收连续性，以及原 Host 解占和一次释放，仍需原 Authority／Broker／Controller／RunHost／Offscreen owner 联证。 [六段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:627)
- **读取与结账。** 已有定向历史硬截止和精确快照证据。完整读取面、持久安全凭证、可信有序 port、E16 真实呈现与 AX，以及清参数后跨两库、跨槽复用的原键结账仍开放。由②、③和原 Authority／可信 UI owner 实施，④及观察器 owner 取证。 [T5 验收矩阵](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:579) · [持久结果与交付现状](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:630)
- **同候选官网回执。** 原件登记的 Task `ready` 属于同包更新现场。侧栏、Worker、A/B Content 的同候选实际应用，Ego 原路由及登录，两条全新的原 Request／Run／Result、原 B、一次释放与最终 `sealed` 清理仍待④沿原使用路径取得。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:601) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:636)

本角色在后继固定原件补齐上述边界及配对判据后复评。R24 保持未冻结。

## Ego UI

# Web Flow R24 · Ego UI 独立盲评

**93 / 100。低于 95 分设计门槛，候选保持未冻结。**

复算 SHA-256 为 `8fe32ef538c1d004b0bdb3f6226fbf7d25449b370d8bdd6bb816735b11b45a00`，与指定值一致。分段读完全部 638 行，共 197,559 字节。两条固定正文的空行和首尾空格、A 完整模板与 JSON 字节定义、候选 ID 的唯一替换位、无尾 LF、三个探测 URL 摘要均核对一致。本评审只读原件及其引用的当前源码，未启动或操作浏览器、服务。以下评分只计设计与验收规约质量，实载缺证另列。 [R24 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md)

| 可复算分项 | 满分 | 得分 |
|---|---:|---:|
| 原生侧栏、窗口与 B 查回 | 20 | 19 |
| 观察时序、同刻证据及实际调用计数 | 25 | 23 |
| 可信审批的焦点与辅助技术交互 | 20 | 19 |
| 历史收回、实际呈现与 AX | 25 | 23 |
| 原生取证、清理与封账可执行性 | 10 | 9 |
| **合计** | **100** | **93** |

R24 已把相距 200 ms 内的离散读回、覆盖业务锚点的同刻证据、连续观察分开裁决。E16 也要求读到最终 macOS 可见表面，并用后续回闪反例约束首帧通过条件。这些判据能防止收据齐全或首次画面干净时提前记 PASS。 [锚点与预算](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:201) · [首帧与回闪](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:530)

## 逐项扣分

1. **−1，E03 切到 B 后原侧栏文档的命运未定义。** 反例是实际一次激活选中了正确 B，Chrome 同时因标签专属侧栏切换而隐藏或换掉原 `SIDE_PANEL` document。放置和激活回执均可成立，但留在原卡上的状态更新、焦点和退役后控件消失无法从替代面板取证。最小改正是先固定并实读 A→B 是否保持同一原面板 document；若平台实际换文档，明确原激活单独判定，并用原窗重新认证后读同 `operationId` 验证状态和焦点。加一条真实换面板的负例，旧注册零更新、零再激活。 [侧栏绑定](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:142) · [E03 操作顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:178) · [退役后原操作查回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:156)

2. **−1，系统前台应用和该进程的焦点窗缺少明确的流内同刻裁决。** 反例是 `NSWorkspace` 先读到 Ego 前台，另一应用随即激活，后读的 Ego `AXFocusedWindow` 仍返回其原焦点窗。若把两次读取合成一个 AX 区间，仍可能与 Chrome 样本一起赶上 200 ms 预算。最小改正是分别记录前台进程实例和该进程焦点窗的权威有效区间，先验证两者交集覆盖原锚，再与 Chrome 相交。增加前台应用与 AX 窗读取之间真实切走的对照。 [原生观察源](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:188) · [逐源有效区间](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:208)

3. **−1，零程序激活仍缺可审计的调用覆盖清单。** 反例是程序对已选 A 发 `tabs.highlight`，或经 Ego 原生输入重新选择已选标签。画面和选中状态可保持一致，也不会经过示例中的 `tabs.update({active:true})` 计数点。最小改正是为实际候选列出所有能选标签或聚焦窗口的扩展、Ego 和原生控制入口，逐一给出实际调用计数或本例不可达凭证。增加一次走不同入口、可见状态不变的真实调用反例。 [零调用与原生计数](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:225)

4. **−1，审批的实际辅助技术激活缺少验收分支。** 反例是 VoiceOver 可以聚焦并朗读「仅本次拟稿」，普通 Enter 也通过，但原生辅助操作没有满足 `navigator.userActivation.isActive`，用户得不到许可或明确反馈。原件验了 AX 描述、逐键焦点和可信鼠标／键盘，仍需用实际 VoiceOver 激活动作记录可信处理器、激活态、原挑战和许可增量。若平台确实拒绝该动作，验可感知的停点和受支持的键盘完成路径，同时保持原可信门。 [可信手势](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:296) · [审批 AX 与焦点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:304)

5. **−1，E16 的回闪尾界覆盖了画面，未给实际 AX 更新建立等价门槛。** 反例是清除后首份 AX 和焦点都合格，旧代次的原生 AX 更新随后短暂恢复旧描述，最终视觉帧始终干净，且这次没有触发播报。首份 AX、画面尾界和播报结果都可能通过。最小改正是对同原生子树增加延迟旧 AX 更新的反例，并要求可审计的 AX 更新或丢弃尾界。确认失权后重新暴露即 FAIL，覆盖缺口标 `UNOBSERVED`。 [首份 AX 判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:532) · [画面尾界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:534) · [实际 AX 预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:546)

6. **−1，读屏自动队列有正确的失败定义，能力预检仍缺独立执行入口。** 反例是应用通用提示及 ACTUAL AX 清除都成功，VoiceOver 早先自动入队的旧字段在之后播出。只听到一次通用提示，或仅录到有限时间的静默，都无法验证零旧输出。最小改正是在 E16 无敏感预检中固定读屏版本、设置、原生触发、输出捕获和可核队列尾界，用可辨认标记正向证明能捕获失权后实际输出，再验取消或耗尽。预检无法取得尾界时，单独回执 `UNOBSERVED`，由④和原生辅助技术取证 owner 接手。 [读屏队列规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:29) · [现有计划预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:233)

7. **−1，最终封账顺序缺独享浏览器进程退出分支。** 反例是按清单先关闭 CFT 专有进程，Chrome 源及其可信控制端随即消失，下一步无法从活端读取原订阅的解绑终态或末序号。最小改正是将进程类资源分两步结账。进程仍活着时先收齐源尾界或耐久接手及解绑回执，由外层 owner 再关闭该精确进程实例并读回退出，最后提交 `sealed`。增加提前退出导致尾界缺失的反例。 [结账顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:251) · [逐源接手](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:255) · [进程清理终态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:267)

## 独立实施与实载阻塞

| 停点 | 需要的原始证据与恢复条件 | 接手 |
|---|---|---|
| 同候选应用与官网就绪 | 原件收录了 0.2.3 generation 6 的 `ready` 回执。仍需读回实际 Side Panel、Worker、A／B Content 及连续应用代次，并验证 Ego 原路径连通和原官网登录。清单身份对齐且真实入口就绪后才能采新样本。 | ④、唯一 watcher owner、Ego／网络 owner |
| E01W／E03／E11 | 原件记录回环两旗当前被拒绝，两项原生预检仍为 `NOT_WIRED`。需先取得固定隔离配置的正向入口、原 Chrome／AX 覆盖和接手尾界回执，再采三个锚点、同原 B 首绑与逐字读回、E03 实际一次激活及同版本 Ego 迟到对照。每环境独立结账。 | ④、原观察器／夹具 owner、Ego owner |
| E15 可信一次审批 | 当前源码的 V2 可见按钮仍使用 `approve-range`，文案为「持续批准」。生产 provider 若缺原提交因果、原轮顺序或权威覆盖，停解析前。provider 已实证且产出合法待审时，仍须原侧栏「仅本次」接线和真实手势、拒绝／取消／过期、读回及零重复派发证据。 | ②、原 provider／Gate／可信侧栏 owner、③、④ |
| E09／E13 启动与退役 | 需从真实 Broker、Authority、RunHost 读两种 ACK、原接手、最后动作围栏、待退役 `pending/0` 和随后同一 Result 的一次释放。原 UI 要显示与阶段匹配的读取、停止及等待控件，并取得同窗重开和原焦点回执。 | 原 Broker／Authority／Controller／RunHost／Offscreen owner、③、④ |
| E12／E16 权限投影与收回 | 需实读可信历史单项、各快照出口和有序 port，证明同一 Result 的权限投影与手动结果兼容。待审与历史两处各取实际呈现、同原生子树 AX、焦点及读屏回执。平台能力缺证时保留对应 `UNOBSERVED`。 | ②、原 Authority／可信 UI／观察器 owner、③、④ |
| 两条全新实载入口 | 「我的」和官网 V2 仍缺本候选各自的新 Request／Run／Result、原 B、一次释放及清理。前置能力恢复后，「我的」先走独立调试窗；V2 还需当次明确授权 A 提交及可信「仅本次」路径。两例均须留各自原键和最终 `sealed` 回执。 | ④、①、②、原 Authority owner |

[现场停点与源码状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:601) · [现行可信卡源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:329) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r24-review-candidate-20261203.zh-CN.md:623)
