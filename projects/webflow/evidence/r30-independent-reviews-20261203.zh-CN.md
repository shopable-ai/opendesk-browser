# Web Flow R30 四份独立盲评原文

候选 SHA-256 `601931e0ae9e2f3895f59e6665daef2f27e297ecca81de72a7e93a2daca1d044`。见 [R30 固定原件](r30-review-candidate-20261203.zh-CN.md)。

产品、Browser／Controller 架构、信任与授权、Ego UI 得分为 93／92／92／92。

## 产品

## Web Flow R30 · 产品独立盲评

**93/100，未达到 95 分设计门槛。** 双入口的成功条件、原请求对账和三组关键 UI 的主要判据已经明确。扣分集中在四处：部分写入后的用户状态、交接未知时的操作选择、复制能力不足时的查回路径，以及冻结清单遗漏正文要求的反例。

唯一受评原件为 `projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md`。复算 SHA-256 为 `601931e0ae9e2f3895f59e6665daef2f27e297ecca81de72a7e93a2daca1d044`，逐段读完 1396 行。静态核对确认两条向量可解码，A 提交模板与预期回复逐字对应，Web Flow `prompt` 与固定向量一致，两个模板值均无末尾 LF。冻结表实数为 561 行，四维键无重复。本评审仅查固定原件，未读取历史评分或其他评审，未运行浏览器或服务。[R30 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 |
|---|---:|
| 双入口用户操作、知情与失败恢复 | 23/25 |
| 窗口与原 B 的放置、查看和交还 | 20/20 |
| 一次审批、撤回、派发与退役反馈 | 19/20 |
| 历史查回、内容收回与可访问恢复 | 18/20 |
| 验收规约及冻结判定 | 13/15 |
| **合计** | **93/100** |

### 逐项扣分

1. **双入口失败恢复 −2。已知发生部分写入时，缺少用户可见结果和恢复动作。** 原件规定 setter 已执行、随后的 `input` 或 `change` 因失权而被拦截时保存已知部分。但用户状态主要定义了「本次未写入」「B 草稿已准备」和「已派发，结果未知」。反例是 setter 确已改变 B，`input` 未发，站点是否采纳正文未知，且 Send 已证为零。用户需要知道现有 B 可能含草稿，以免按普通失败另开一份。最小改正是在两入口复用同一状态，分别显示已证写入、未完成拟稿验证和已证未发送。有现行查看权且原 B 已交还时给原 B 查验入口，其余情况只查原 Result。验收取同一原动作的 setter 一次、后续事件零、站点采纳未知、Send 零及旧键零补派，并核文案和 AX。[用户状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1051) · [分步写入边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1080)

2. **授权与退役反馈 −1。交接已发、Run 未证时，两个段落给出不同的用户动作。** 第 65 行要求提供唯一「撤回后续推进」，紧接的表格为同一状态指向原停止链，等待到期表又保留「适用的停止」。反例是交接已证发出、接纳未证，并跨过许可截止。实现可以据此显示不同按钮，键盘焦点和确认语义也会分叉。最小改正是合并成一张状态表，明确在读权内无已知 Run 时的唯一可写动作及到期后的适用条件。迟到 Run 由原撤回回执关联停止链，界面分别显示撤回和停止的实证状态。验截止前后和迟到接纳时的实际控件、下一 Tab、原回执及零补交接。[撤回与停止](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:65) · [等待到期表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:73)

3. **历史查回与可访问恢复 −2。安全引用仍有读权时，复制能力失败后的恢复链缺一段。** 同窗重开流程依赖复制引用再粘贴查询。E16 定义了正文复制能力缺证时的反馈，也规定了引用复制的授权边界，但未给引用复制不可用时回到同一原项的明确键盘路径。反例是正文已到期、安全行仍获准、实际剪贴板写入能力缺证，且同窗有两个同名同版条目。最小改正是复用现有查询，从受权原行直接带入同一原引用，或让同窗历史列表可用键盘精确选回原项。验关闭重开、两条同名记录、剪贴板零写、命中同一 Result，以及读权失效后统一不可查询。[按引用查回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1233) · [复制边界与降级](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1268)

4. **验收与冻结 −2。固定分母未锁住正文要求的两入口 composer 反例。** 正文要求两入口分别验已有输入、附件、IME、生成中及多匹配。561 行表有 M1、V2 各一条通用 `guard-zero-write`，未将这些分支展开，也未定义该通用键所绑定的固定子清单。反例是只跑「已有输入」，遗漏「正文仍空但有附件」和「正文仍空但 IME 正在组合」，两条通用键仍可能被填为 PASS。最小改正是逐入口列固定变体，或锁定并校验同等精度的子清单摘要。每项要求真实触发、同 B 的终结 guard、用户状态保留、零 setter/Send、同 Result 和一次释放。删去任一变体后，冻结事务应拒绝提交。[固定分母规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:358) · [通用验收键](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:884) · [composer 反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1053)

### 实施与验证阻塞

以下按原件登记，未计入上述扣分。

| 停点 | 原件已有证据与关闭条件 | 接手人 |
|---|---|---|
| 同候选现场和双入口 | 同包 0.2.3 generation 6 已读到 `ready`。实际侧栏、Worker、A/B Content 同版及 Ego 原路径、登录仍缺凭证。恢复后分别取两条全新的原 Request／Run／Result、原 B、一次释放、首次查回及逐资源清理回执。 | ④、原开发服务与 Ego／网络 owner |
| 窗口、查看与交还 | E01W/E11 无暂停与 E03 独立 hold 的计划入口待接通。补三锚同刻、实际激活和零调用、原 B 人工找回、Ego 迟到对照及各源封账。 | ④、①及原窗口／观察器 owner |
| 授权、派发与退役 | Node 已有原 Gate 和部分 Authority 证据。待证生产 provider 因果及原轮顺序、可信 Side Panel「仅本次」、真实 Broker 接手与撤权最后边界、原 B 动作、pending/0 和一次释放。 | ②、原 Gate／Broker／Authority／RunHost／Controller owner，④取证 |
| 历史与收回 | 定向证据覆盖正文硬截止和精确单项。待证统一投影、close-only、机器结账、有序 port，以及待审和历史两处最终可见帧、AX／焦点、VoiceOver、剪贴板和旧帧尾界。 | ②、③、④及原可信 UI／呈现 owner |

[现场与现有证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1359) · [六段执行表与接手人](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1381)

R30 固定为本次评分原件。修订后应另固定候选并重新盲评。冻结仍须同候选四评分各至少 95、必验项及实施阻塞闭合，并交齐两条新官网入口的原始回执。

## Browser／Controller 架构

## R30 独立盲评 · Browser／Controller 架构

**92／100，未达 95 分设计门槛。** R30 的平台归属清楚，原 Request、接纳尝试、Run、Result 和一次释放各有独立的权威记录。扣分集中在实际调用的放置门、close-only 的效果范围、部分写入的终态，以及固定验收清单对原始证据的约束。

已在阅读前后复算 SHA-256，均为 `601931e0ae9e2f3895f59e6665daef2f27e297ecca81de72a7e93a2daca1d044`。分段读完 1,396 行。复核了 A 模板与预期围栏全文、Web Flow 拟稿向量、无末尾 LF 及三个探测 URL 的摘要。固定清单共有 561 行，四维键唯一。以下为规约评分。源码仅用于澄清现有入口，全程只读，未启动浏览器或服务。 [R30 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1)

| 分项 | 满分 | 得分 | 扣分 |
|---|---:|---:|---:|
| 原平台归属 | 25 | 25 | 0 |
| 因果与并发 | 35 | 31 | 4 |
| 实现合同 | 25 | 23 | 2 |
| 原始证据闭环 | 15 | 13 | 2 |
| **合计** | **100** | **92** | **8** |

平台归属给满分。原 Authority 持有唯一逻辑接纳和槽事务，Broker 确认实际接手，RunHost 只解除与原键匹配的本地等待，Offscreen 生命周期 owner 管理全局创建和关闭。机器结账凭证随接纳落库，正文清理或槽位复用之后仍可关联原 Result。这个分工能保留既有 Controller 执行链，也把产品披露与机器恢复分开。 [逻辑接纳](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1122) · [本地解占](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1180) · [机器结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1194)

## 逐项扣分

1. **−3 因果与并发 · B 放置有两条可执行判定。** D-02 允许用最近一次 Chrome 点读和 Worker 同步已知的 `placement epoch` 裁决派发。D-03 又要求权威排序或承诺覆盖 B 的实际 focus、scroll、选区、编辑和 Send，缺支持封动作。反例是最后一次 `tabs.get` 通过后，B 在实际编辑前已移窗，`onDetached` 晚到。按 D-02 的局部门可以进入原调用并对账，按 D-03 应在缺覆盖时封住该边界。**最小改正**是在原 Controller 明定逐边界的唯一判定，分别写明 transport 可否发送、B 是否可消费，以及已发送后的对账结果。保留点读用于离散验收。用同一 `operationId/dispatchId` 比对原生移窗、实际 transport、B 终结 guard 与 setter 四份原回执。 [D-02 点读规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:177) · [D-02 移窗裁决](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:219) · [B 末端围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1062)

2. **−1 因果与并发 · close-only 缺少按效果的明确分支。** 隔离 Send 也使用 `returnMode:none`。T3 以该模式及原接纳、执行登记和关闭顺序开放后续动作，正例只规定「继续本次拟稿」。D-03 的 close-only 命令入口同时涵盖 setter 和 click。反例是隔离 Send 已接纳并登记，拟稿已完成，A 在实际 Send click 前关闭，其他权限仍有效。规约没有明确原 Send 资格此时能否继续消费。**最小改正**是由原 Gate／Authority 按冻结效果写一行转移规则，分别裁决 `draft` 与隔离 `send`，并用原关闭回执、独立 Send 许可和实际 click 计数验收。 [隔离 Send 合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:958) · [关闭后的动作入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1064) · [T3 正例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1098)

3. **−2 实现合同 · 部分写入尚未闭合到原 Result。** 普通输入分支要求分别记录 setter、`input`、`change`，上层已有明确的未写入、拟稿成功和效果未知文案，但没有为已知部分效果规定确定的终态。反例是 setter 已把 DOM 值改为目标正文，撤权随后拦下 `input`，站点编辑状态未接收变更。即便逐字读取 DOM 值相等，也仍需裁决这次部分作用。当前 Locator 确实分开执行这些调用，固定 Task 则在 `fill` 返回后以读回给出 `draft-prepared`。**最小改正**是在原命令回执定义可区分的部分效果终态，并明确它如何进入同一 Result、安全状态、B 处置和一次释放。把完成、部分作用、效果未知的证据分别绑回原操作键。 [部分写入规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1080) · [结果投影规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1051) · [Locator 实际调用](/Users/shopme/Documents/workspace/opendesk-browser/src/scripting/packaged/locator-dom.js:363) · [固定 Task 结果](/Users/shopme/Documents/workspace/opendesk-browser/task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js:33)

4. **−2 原始证据闭环 · 固定分母允许必验变体消失。** E13 明确要求两入口分别证明「生成中」和「composer 多匹配」两个终结 guard，并核零 setter／Send、同 Result 和一次释放。固定清单每入口只有一个泛化的 `guard-zero-write`，V2 行也未列 `page` 或 `cleanup`。反例是归档仅提供生成中的停点，完全遗漏多匹配与页面尾界，四维键仍可齐套。**最小改正**是固定两入口各两个变体键，或固定必须逐项满足的子键清单，绑定同 B 原 guard、动作计数尾界、Result 与释放。再删除其中一项，验证冻结事务拒绝。 [固定分母规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:358) · [两入口必验反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1053) · [M1 清单行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:890) · [V2 清单行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:914)

## 独立实施与验证阻塞

- **生产接收与可信一次审批。** 原件记录生产 provider 和可信侧栏尚未接入原 ingress。源码仍显示 V2 持续批准入口。②与原 provider／Gate／可信侧栏 owner 需取得原提交收据、终结回复、原轮权威围栏和真正 SIDE_PANEL 许可回执。缺 provider 能力时停在解析前。 [生产停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:106) · [现行侧栏入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:349)
- **Browser／Controller 准入、动作与退役。** 当前 owned 创建传 bootstrap URL 和 `active:false`，尚未传原 `windowId`。原 Controller、Broker、RunHost 与 Offscreen owner 仍需证明精确放置、有效接纳和执行登记、丢 ACK 后原键对账、实际动作围栏、末端排空及一次释放。现有定向检查只按原件登记的环境与边界计。 [当前创建调用](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:396) · [准入与执行证据状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1386)
- **历史、原生呈现与两条官网主链。** 统一权限投影、合法 close-only、两库恢复及 E16 的最终可见帧、AX 和尾界仍开放。④还需核同候选侧栏／Worker／A／B 四端 revision、Ego 路由和登录，再取得两条新 `Request → Run → Result`、原 B、一次释放、首次查回及逐资源清理原回执。固定回环与官网分别结账。 [历史与退役缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1388) · [同候选实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1394)

**本版保持未冻结。** 修订上述四处后固定后继原件复评。新增平台围栏的取舍是，缺原生排序能力时可用性会下降，运行仍须停在最早无权威覆盖的边界。冻结需另取同候选的实施阻塞关闭证据及两条官网原始回执。 [冻结合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:3)

## 信任与授权

**REJECT · Web Flow R30「信任与授权」92 / 100，低于 95 分设计门槛。**

R30 对一次许可、原轮与安装绑定、实际动作前的撤权围栏、历史正文与安全状态的独立读权，以及原键机器结账，均给出了明确的封闭条件。扣分来自五处可让实现或验收得到不同裁决的规约缺口。实施与原生验证缺证单独列出，未计入扣分。

唯一受评原件已分段通读。实测 **1,396 行、296,634 字节**，SHA-256 为 `601931e0ae9e2f3895f59e6665daef2f27e297ecca81de72a7e93a2daca1d044`。固定清单有 **561 行、561 个唯一四维键**。只读核对了有关源码，未启动或操作浏览器及服务，未读取旧候选、评分聚合或其他评审。 [R30 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 扣分 |
|---|---:|---|
| 可信端口与知情手势 | 19 / 20 | −1，批准可用性未明确绑定实际预览披露 |
| 一次许可、取消与撤回 | 18 / 20 | −2，交接后撤回的竞态和恢复合同不完整 |
| 撤权与末端执行 | 18 / 20 | −2，VoiceOver 主动撤权锚存在两种规定 |
| 所有读取面 | 18 / 20 | −2，原退役 RPC 回包与 Content 查询缺独立冻结判据 |
| 机器结账与恢复 | 19 / 20 | −1，丢 ACK 的最小回执与原 RunHost 恢复分支未明确接合 |
| **合计** | **92 / 100** | **−8** |

### 五项扣分与最小改正

1. **−1 可信端口。把批准可用性绑定到同一读代次的实际预览披露。** 第 9、950–962 行要求有效预览、挑战和真实手势，第 1247 行另把服务端发送和首次实际披露分开。两处没有明确规定，在实际预览仍被遮蔽时，挑战是否可以核销。反例是合法响应和新挑战已经到达，固定按钮可经键盘实际触发，但该读代次正文的首帧或 AX 公布仍未获准。最小改正是写明鼠标与键盘的批准入口均须等到同卡 revision、同读代次的完整预览已可供用户审阅。E15 加一组合法发包但预览未可读的真实手势，验零许可、零交接，再以预览已可读且仍获准的独立手势验恰一许可。现有 E16 首次显示反例的固定行没有要求读许可差量。 [R30 挑战核销](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:950) · [首次实际披露](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1245)

2. **−2 一次许可。明确交接后「撤回后续推进」与有效接纳的共同裁决边界。** 第 65 行定义了原动作和迟到 Run 的去向，第 1020–1022 行明确的受理顺序与重启规则写的是交接前取消、对手是 `sendMessage`。第 1041 行给出通用撤权恢复要求，但没有将这项交接后动作明确接到原 arm、有效接纳及迟到 Run 停止的同一恢复键。反例是原 A 已收到交接，可信侧栏受理撤回，撤回写失败或 ACK 丢失，随后 Worker 回收，旧 claim 到达 Authority。执行者需要知道何时封旧接纳、何时仅结账、已经接纳时由谁消费原停止资格。最小改正是在现有 Gate／Authority 上明确该撤回的排序点、跨重启覆盖要求和同键停止消费。清单把第 747 行扩成撤回先赢、接纳先赢、写失败或回执未知三支，分别验有效接纳、B 和受保护动作计数，以及重开后的真实状态。 [R30 交接后撤回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:65) · [取消恢复与接纳](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1018)

3. **−2 撤权。统一 VoiceOver 主动撤权的裁决锚。** 第 37 行以 Authority 权威生效时刻为准，第 45 行又指定主动撤权「实际失效到达」。待审与历史的固定反例都要求权威撤权后、通知到达前播报旧字段判 FAIL，支持第 37 行。按两段文字分别执行，`撤权生效 → 播报旧字段 → port 实收` 会得到相反裁决。最小改正是把第 45 行改为同一权威生效锚，继续单列 port 实收和视觉预算。两处 ROI 各保留通知前晚播和权威取消／耗尽正例，记录实际字段输出区间。无法定序为 `UNOBSERVED`。 [R30 两处锚定义](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:37) · [历史晚播固定反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:794)

4. **−2 读取面。为实际退役回包和 Content query 补齐逐出口冻结判据。** 现有 Broker 暴露 `retireControllerTarget`，原 RunHost 直接消费该回包。Authority 首次释放可返回 `retirementId`，重复读取已释放状态走另一返回分支。R30 已定义内部释放回执与通用白名单，但 T5 没有为这个实际出口指定首次回包、重复回包及产品订阅的投影。反例是释放合法提交后、回包前产品安全读权失效，原机器仍可完成释放，而旧订阅者收到本次退役标识。另有一项明确的验收缺口，第 1339 行要求 Content `query` 覆盖四种读权与竞态，固定清单第 488 行只有一个通用 `content-query` 键，缺逐条件的必取回执。最小改正是为退役 RPC 明列「内部同键回执／产品端当前权限投影」，把首次、重读、失权与手动对照列入 E12，并把 Content 四种变体各自绑定固定键和原发送证据。源码证实出口存在，现有证据未判定 R30 实载泄漏。 [R30 读取出口规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1333) · [固定清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:488) · [退役 RPC](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2154) · [首次释放返回](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2274)

5. **−1 机器结账。把最小机器回执接到 RunHost 的丢 ACK 恢复分支。** R30 要求产品快照收起正文，机器路径以最小受信回执继续。现有 `finishControllerRunWithRecovery` 在 finish 失败时找 `snapshot.results`，并要求 `snapshot.run`。反例是原 Result 已存、finish ACK 丢失、正文已到期，新的快照投影不再提供旧结果。若只改投影，原 Host 可能继续保留本地未结账；若维持旧字段来兼容恢复，又破坏读取边界。最小改正是明确把 Web Flow 首次 finish 和丢 ACK 恢复接到同一个已认证内部回执，确定能区分「Result 已存」「退役待确认」「已释放一次」的必要字段及原键校验。验收须同时看到同 Result、同键一次释放、仅对应本地等待器解除、新独立请求可继续，以及产品端零正文。 [R30 机器结账边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1193) · [RunHost 丢 ACK 分支](/Users/shopme/Documents/workspace/opendesk-browser/src/run-host.js:228)

### 实施与验证阻塞

| 停点 | 缺证、接手人与恢复条件 |
|---|---|
| **生产来源与可信审批** | ②、provider owner、原 Gate／可信侧栏 owner 须补生产提交因果、终结回复、分支代次和能覆盖实际许可、交接及接纳的权威凭证。原件记录生产 provider 与可信「仅本次」仍未接入。由④用真实 SIDE_PANEL 取可信手势、一次许可、长期设置零写及交接核销回执。 |
| **末端撤权、接纳与退役** | 原 Authority、Broker、Controller、RunHost、Offscreen 与固定 Content owner 须补 Chrome 站点权限及放置的权威定序、实际编辑边界、撤权跨 MV3 恢复、close-only、原接手及一次释放。已有 Node 围栏和零首导航仅覆盖原隔离场景。 |
| **读取与原生收回** | ②、③、可信 UI、原生呈现及辅助技术 owner 须完成统一投影、内部结账、可信有序 port、正文／安全状态租期。④须取得待审与历史实际最终呈现、AX、读屏队列尾界和剪贴板实际写入证据。能力缺证维持 `UNOBSERVED`。 |
| **两条新主链** | ④与原开发服务、Ego／网络 owner 须先读回同候选四端实际 revision、安装六元组及 `ready`、Ego 原路径和登录。原件记录同包更新至 generation 6 且 `ready`，两入口的新 Request／Run／Result、原 B、一次释放与清理仍缺。官网 A 提交仍须当次授权。 |

阻塞依据见原件的 [现场与源码状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1357)、[六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1381)。

**复评条件。** 由 planner 将五项修订落实到后继固定候选及其必验清单，再独立复评。冻结另须同一合格候选关闭上述实载阻塞，并交齐两条新入口六段原始回执。

## Ego UI

## Web Flow R30 · Ego UI 独立盲评

**92/100，低于 95 分设计门槛，保持未冻结。** 复算 SHA-256 为 `601931e0ae9e2f3895f59e6665daef2f27e297ecca81de72a7e93a2daca1d044`，与指定摘要一致。已分段读完 1,396 行、296,634 字节。固定分母实数为 561 行，四维键均唯一。两条拟稿向量、A 模板与预期回复的精确字节关系也已静态核对。评审仅使用该原件，未启动浏览器或服务。 [R30 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 裁决依据 |
|---|---:|---|
| 原生侧栏、真实手势与键盘恢复 | 23/25 | 待审、拒绝、取消、重开和旧手势均有可观察状态。扣分在授权模式预检的 AX 取证门。 |
| 原窗、原 B 与观察时序 | 25/25 | 计划区分三源离散读回、业务锚同刻与连续覆盖。E03 使用原激活转换区间，E01W/E11 有无暂停、实际迟到和同标题找回对照。 |
| E16 最终画面、AX 与辅助技术 | 25/29 | 两个正文区域各有首帧、回闪、AX 更新和暂停恢复门。扣分在 VoiceOver 主动撤权计时及 CFT 向 Ego 的适用边界。 |
| 固定分母、证据封账与复跑 | 19/21 | 完整键、逐源尾界、接手及迟到更正均有裁决。扣分在一个明确的反例判定冲突。 |
| **合计** | **92/100** | **100 − 2 − 2 − 2 − 2。** |

### 逐项扣分

1. **−2 · 授权模式预检允许缺 AX 的样本封账。** 第 24 行要求「逐条审阅」「此范围已有持续批准」「当前无法核对授权模式」三态均有实际视觉、AX 和权威读数。固定表的 `grant-absent`、`grant-matches`、`grant-unknown` 均未列 `ax`。反例是界面视觉正确，VoiceOver 仍读上一种模式，Gate、Authority 和侧栏视觉回执均齐备，固定行仍可满足现有必取源。最小改正是在三行加入实际 AX 名称或状态及对应的 Gate 读数，绑定同一侧栏文档和读代次，同时保留重查零提交、零 Run、零设置写。 [三态规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:24) · [固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:911)
2. **−2 · VoiceOver 主动撤权有两个可读成裁决锚的时刻。** 第 37 行取 Authority 权威生效，第 45 行写「主动撤权实际失效到达」。若权威撤权在 0 ms，旧字段实际播放在 40 ms，port 在 80 ms 收到失效，按两段文字可分别得出 FAIL 和通过。固定反例要求 FAIL。最小改正是统一读屏锚为权威失权时刻，将 port 实收与恢复单独记录，并让待审和历史各自的主动撤权正例也强制携带权威时刻、旧字段输出区间或可归因的队列尾界。 [权威锚](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:37) · [冲突措辞](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:45) · [固定反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:794)
3. **−2 · E16 的 Ego 替代取证只钉住撤权与暂停恢复表面。** 四条 Ego 固定行要求最终画面和 AX，但没有把原生自动播报或系统菜单的实际写入路径纳入等效门。反例是两款浏览器均可提供干净首帧和干净 AX 树，而 Ego 的原生焦点队列仍在截止后播出旧字段，或系统菜单仍可写入旧选区。CFT 的对应证据与 Ego 四行均可通过。最小改正是在待审、历史各自的 Ego 资格中固定逐能力映射，至少覆盖最终合成和旧帧尾界、AX 公布、VoiceOver 自动队列、键盘及菜单 pasteboard 写入。等效缺证的路径由同版本隔离 Ego 单独复跑。 [Ego 固定行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:790) · [现有等效门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1288)
4. **−2 · E15 空白折叠反例的固定裁决写反。** 正文明确要求 CSS 折叠后可见判据失败，`css-collapses` 却写成 `PASS|PASS`，且未单列实际像素或行几何为必取源。反例是空行视觉消失，但 `textContent`、AX 文本和复制内容仍逐字相等。按正文判 FAIL，按固定行则可收为 PASS。最小改正是将该行设为 `expected-product-verdict=FAIL`、`required-test-outcome=PASS`，并强制保存同卡、同读代次的实际可见布局证据。 [固定行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:753) · [可见空白判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1012)

### 实施与实载阻塞

以下项目独立于设计扣分。现场状态取自原件，未在本次盲评中重新观察。

| 阻塞 | 接手人与关闭条件 |
|---|---|
| **同候选四端、Ego 路由及登录未证。** 原件已记录同包更新至 0.2.3 generation 6 且 `ready`。13:31–13:35 的原生侧栏、Worker 仍为 `b6637171c183…`，磁盘及扩展资源为 `2d0c5bda6218…`，等待工具页端口。A/B Content、Ego 路由和官网登录仍缺同候选回执。 | ④与开发服务及 Ego／网络 owner 取原安全应用后四端 revision、连续应用代次、安装六元组和原路径登录读回。 [现场回执汇总](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1359) |
| **E01W/E03/E11 的原生预检与复跑尚开放。** 两个回环模式仍是计划接口，三个原生能力探测也未接线。 | ④与夹具、观察器 owner 取得无暂停回环、E03 指定响应 hold、同版本隔离 Ego 迟到与接手、三个业务锚的 Chrome／NSWorkspace／AX 同刻原证。缺权威区间或尾界的主张保持 `UNOBSERVED`。 [复跑与预检入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:294) |
| **真实 SIDE_PANEL 单次审阅及原生准入、动作和退役未闭合。** 原件记录生产 provider 与可信审批侧栏尚未接入原 ingress。 | ②、原 provider、Gate、可信侧栏及原运行时 owner 接线，③核投影，④取真实手势、许可、交接、接纳、原 B 实际边界及一次退役释放。 [现行状态与分段补证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1369) |
| **E12/E16 的失权查回和收回仍缺原生证据。** | ②、③、原 Authority／可信 UI、Browser/macOS 呈现和辅助技术 owner 与④，实证原历史统一权限投影、合法 close-only、两个正文区域及独立安全行收回。归档最终可见帧、AX 公布与焦点、实际音频及剪贴板的原生回执。 [呈现能力门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1278) · [历史与收回补证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1388) |
| **两条全新官网链均缺原始业务回执。** | ④在同候选从正常入口分别运行。「我的」拟稿与经当次授权提交 A 后的 V2 仅本次拟稿，各交原 Request／Run／Result、同原 B、逐字读回、零发送、一次释放及最终 `sealed` 清理。V2 加待审零 Run、批准后恰一 Run、零 A 程序回填。 [两条主链执行顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r30-review-candidate-20261203.zh-CN.md:1394) |

建议将四处规约修改纳入另行固定的后继候选，按新 SHA 复评。R30 的评分与原件保持原样。
