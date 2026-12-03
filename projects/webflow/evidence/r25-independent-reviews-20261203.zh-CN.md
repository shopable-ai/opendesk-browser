# Web Flow R25 独立盲评原文

固定原件 SHA-256 为 fa6fe952d5addff9fa9960bea5bdfed34bfcb0286a94aab3fe39f7bd09a96fbf。按产品、架构、信任与授权、Ego UI 顺序为 94／92／93／93，R25 未冻结。

## 产品

## Web Flow R25 · 产品盲评

**设计与验收规约评分为 94/100，未达到本角色 95 分门槛。** R25 已明确双入口拟稿的效果、未知结果的原项查询规则，以及窗口、授权、历史收回三组关键 UI 的验收边界。扣分集中在用户如何避开已有持续授权、失败后如何回到正确入口、E03 查看后的焦点交接，以及冻结清单能否机械判定齐套。

指定原件 SHA-256 已复算为 `fa6fe952d5addff9fa9960bea5bdfed34bfcb0286a94aab3fe39f7bd09a96fbf`，共 697 行、211,792 字节，已分段通读。两条 JSON 输入均可解码，A 模板和预期回复的精确表示交叉相符，回复内的拟稿参数与固定向量一致，三项探测 URL 摘要也相符。本次只读评审限于 R25 原件，未打开旧候选、评分聚合或其他评审，未启动或操作浏览器及服务。[R25 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md)

### 可复算分项

| 分项 | 得分 | 原件依据 |
|---|---:|---|
| 双入口操作与效果知情 | 19/20 | 「我的」在运行前显示拟稿效果，Web Flow 审阅绑定冻结原文、站点、目标和期限。 |
| 双入口失败恢复 | 19/20 | 手动开始收据丢失可在同窗重查，官网解析、匹配、许可和派发未知各有安全停点。 |
| 窗口、B 绑定与找回 | 14/15 | 区分运行中查看、交还后打开和手动找回。覆盖同标题标签、移窗、ACK 丢失与退役。 |
| 一次授权、派发与退役 | 15/15 | 一次许可、长期设置、交接送达、有效接纳及实际动作各有独立回执。拒绝、取消和停止有各自的可信手势与竞态验收。 |
| 历史查回与失权收回 | 14/15 | 安全行与正文分权，覆盖同窗 close-only、原 Result、旧画面回闪和 AX／播报尾界。 |
| 冻结清单与证据可判定性 | 13/15 | 固定候选、两条实载主链、原键、清理与迟到更正均有门槛。样本展开键仍有歧义。 |
| **合计** | **94/100** | **19 + 19 + 14 + 15 + 14 + 13** |

### 逐项扣分、反例与最小改正

1. **双入口效果知情 −1。官网逐条审阅与持续授权的分流缺少用户可核对的前置状态。** 规约要求④在 A 提交前只读检查是否有适用的持续 grant，也允许精确匹配的持续 grant 走生产分流。反例是普通用户在既有匹配 grant 的环境中，看到「当前任务」就绪提示后按拟稿说明提交，预期会出现可拒绝的待审卡，实际直接进入已授权分流。最小改正是在原可信就绪或设置路径明确显示「逐条审阅」与「此范围已有持续批准」，状态无法确定时提示无法核对。加一对已有精确 grant、无适用 grant 的真实 UI 样本，验证用户在 A 提交前可辨认分流，重查本身零提交、零 Run、零设置写入。[官网入口与就绪](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:18) · [持续授权分流](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:91) · [可信设置状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:355)

2. **失败恢复 −1。无匹配或多匹配时，从停点到安装管理再回入口的操作没有闭合。** 原件给出了原因和检查地点，也要求只能用独立新事件再试。反例是键盘用户在安装管理恢复唯一可用安装后回到「当前任务」，仍看到旧失败行，无法分辨修复是否已被识别、是否需要再提交。最小改正是给出原失败行到安装管理的明确入口、返回后的焦点与安全就绪重查，保留旧失败终态，并提示「已就绪，可从原网页另发一次」。E15 验修复前后两种状态，旧请求的许可、handoff、Run、B 增量均为零，新提交另取授权。[匹配失败及新事件规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:47) · [六段表的唯一匹配](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:685)

3. **窗口与找回 −1。E03 确认打开后，标签专属侧栏消失时缺少键盘用户的焦点验收。** 原件要求旧注册停止更新，并在原窗重新认证后查原 `operationId` 和实际焦点。反例是用户用 Enter 成功激活 B，旧标签专属侧栏随即隐藏，焦点落在不可继续操作的位置。Chrome 仍可证明原 B 已选中，操作也确实只派发一次。最小改正是为该分支指定可接受的实际焦点落点和下一次键盘操作，验证用户能到达可操作的 B 或从同窗原生入口重新打开侧栏查询，旧注册零更新、零再激活。验收不要求程序额外聚焦或写入 composer。[E03 面板换文档分支](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:186) · [原操作查询与退役焦点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:162)

4. **历史查回 −1。稳定引用的复制已定义，重开后用复制值进入同一原项的输入方式未定义。** 规约要求按引用查回，也验证服务端精确单项。反例是同源有两条状态、任务名和版本都相同的历史行，用户复制第一条引用后关掉侧栏。重开后即使两行都获准，仍无法按规约确认粘贴引用的位置、命中后的焦点或不可查询时的反馈。最小改正是在原历史入口明确一种精确使用引用的交互，并规定键盘焦点与命中反馈。E12 验两条并列记录分别命中各自 Result，错窗和到期沿统一「此请求已不可查询」，不改变引用本身的权限。[复制与查回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:19) · [历史响应规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:556) · [E12 同源多行样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:636)

5. **冻结清单 −2。配对子键规则无法唯一表达表内全部必验维度。** 清单用 `样本键:先行事件:权威来源` 展开。反例是待审预览与历史结果各有一个 `E16-LATE-FRAME`，两者都在干净首帧后由同一呈现源输出旧帧，先行事件和权威来源完全相同。若只用所列三字段，两个必验样本发生碰撞，去重后还可能误认齐套。最小改正是随固定候选附上逐行展开的必验清单，键明确纳入环境、入口或 ROI、变体及所需来源，逐行标预期裁决。删除历史 ROI 一项而保留待审 ROI，或互换两项证据，冻结都应拒绝并返回具体缺失键。[清单展开规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:283) · [E16 必验样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:296)

### 独立实施与验证阻塞

以下状态依据 R25 原件记载，未作现场重验，也未因缺少实载重复扣设计分。

| 阻塞 | 接手人与关闭凭证 |
|---|---|
| 实际应用与官网环境 | 原开发服务 owner、Ego／网络 owner 和④。原件较晚记录为磁盘 `2d0c5bda6218…`、原生侧栏与 Worker `b6637171c183…`，仍待工具页端口。Task 0.2.3 generation 6 曾读回 `ready`。关闭条件是同候选四端实际标记与连续应用代次、原安装全六元组、官网原路径连通和登录实读。[现场记录](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:660) |
| 官网解析与逐条审阅 | ②、原 provider／Gate／可信侧栏 owner、④。生产 provider 的实际提交因果、分支切换代次、完整终结回复与各提交边界的权威覆盖仍待证，生产可信一次卡尚未接入。先证真实来源，再凭当次明确授权取 A 提交回执，验待审零 Run、可信仅本次后一 Run。[生产来源与硬门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:81) · [当前源码状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:670) |
| 窗口、授权及退役实载 | ①、④与原 Authority／Broker／Controller／RunHost／观察器 owner。拟议回环 CLI 与原生探测仍待接通。需同候选 E01W／E03／E11 的原生锚点、原 B、计数尾界和迟到配对，以及 E09／E13／E15 的可信端口、真实顺序、动作最后围栏、原槽待退役与一次释放回执。[回环接口现状](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:243) · [准入和执行缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:686) |
| 历史、原生收回与机器结账 | ②、③、④及原 Authority／辅助技术观察 owner。仍需原归属和统一投影实际回包、合法 close-only、丢 ACK 后原键结账，以及待审和历史两个 ROI 的 macOS 最终呈现、AX、焦点与实际读屏尾界。各端缺少权威覆盖时保留 `UNOBSERVED`。[E16 原生呈现](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:585) · [持久结果缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:689) |
| 两条新官网链与清理 | ④串行实载，证据 owner 归档。两条新 Request／Run／Result 均未齐。须分别取原 B、逐字草稿、零 B Send、一次释放、交还后查回和 `sealed` 清理。Web Flow 另取零 A 程序回填。每条均绑定同一候选身份与各自原键。[实载顺序与交付](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:691) |

本角色对固定 R25 的评分为 **94/100，保持未冻结**。最先修订可机械展开的冻结清单，以及用户在 A 提交前对授权分流的可见判断。后继候选按其固定原件重新独立评分。

## Browser / Controller 架构

## Browser／Controller 架构盲评 · 92/100

**R25 未达到本角色的 95 分设计门槛，保持未冻结。** 规约把 Run、槽、派发和退役留在原 Authority、Broker、Controller 与 RunHost，并分别要求接纳、实际调用、页面效果和释放回执。扣分集中在两处跨生命周期交接、动作期限的定义，以及两处可能让同一份原始证据得到不同验收结论的规则。 [平台归属与冻结条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:3)

唯一受评原件为 `projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md`。分段通读全部 **697 行、211,792 字节**，起止两次复算 SHA-256 均为 `fa6fe952d5addff9fa9960bea5bdfed34bfcb0286a94aab3fe39f7bd09a96fbf`。静态核对通过两条精确拟稿向量、完整 A 模板与预期回复、尾部换行规则及三个隔离探测 URL 摘要。评审依据为 R25 与所引当前源码的只读核对。 [固定输入](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:107) · [A 模板字节定义](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:125) · [探测摘要](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:251)

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 原平台归属 | 24/25 | 复用原 Broker、Authority、RunHost 和生命周期锁。交还后手动查看的最终调用缺当前可信注册与读权复验。 |
| 因果并发 | 23/25 | 区分逻辑接纳、派发尝试、两类 ACK 和一次释放。旧 Offscreen 消失后的等待继承缺受权载荷交接。 |
| 实现合同 | 23/25 | 区分接纳、执行登记、Worker 构造、execute 和最终 setter/click。最终 guard 所用的动作授权截止未落成明确契约。 |
| 原始证据闭环 | 22/25 | 原键、直接回执、清理和迟到更正均有判据。释放观察锚有两种读法，必验清单也无法唯一展开。 |
| **总分** | **92/100** | **24 + 23 + 23 + 22** |

## 逐项扣分

1. **原平台归属 −1｜交还后打开原 B 缺最后一道调用方复验。** 运行中查看明确要求在 `tabs.update` 前复验 Foundation port、侧栏 document／注册与查看权。手动 Result 的「打开原草稿标签」在相同边界只明确复验目标代次，同窗重开时的读权复验则写在 ACK 查询路径。反例是原 B 及 `retainedTarget` 均有效，最后异步目标读回后旧侧栏注册已销毁或手动查看权已撤，旧操作仍可能通过只核目标的门。最小改正是让两个查看入口共用实际调用前的同步身份与读权门。原证据应含注册失效序号、同一 `operationId` 和 `tabs.update` 增量，证明失效先行时为 0，调用先行时为 1 且仅对账。 [运行中查看](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:43) · [交还后激活](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:152) · [手动重开查询](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:166)

2. **因果并发 −2｜等待继承能保留派发资格，缺跨 Offscreen 的载荷承接。** 反例是 Host H1 已领取原 R，抢槽失败后旧派发键被权威封存且确证零接纳、零 B、零执行；随后 H1 消失，全局关闭围栏合法解除，原许可仍有效，H2 启动。规约允许消费继承凭证生成唯一后继 `dispatchKey`，但同时要求 claim 跨重启零重交付。当前 Gate 将已领取行标为 `consumed` 并绑定旧 `webHostDocumentId`，Runner 恢复也只对账已领取项。最小改正是明确规定这条分支终止等待，或者由原 Gate 与 Authority 对已封闭尝试向 H2 一次签发绑定同一 `admissionKey`、新派发键、原期限及冻结载荷的新资格。原证据应含旧封存、两代 Host 注册、继承消费与实际出包增量，并证明迟到旧键和重复消费均无法再启动。 [继承事务](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:97) · [claim 回包](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:386) · [关闭围栏后接续](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:504) · [现行 Gate](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:1221) · [现行 Runner](/Users/shopme/Documents/workspace/opendesk-browser/src/cloud-control/runner.js:69)

3. **实现合同 −2｜接纳后的动作授权截止缺唯一输入。** 规约允许及时接纳的 Run 跨过 `approvalExpiresAt` 继续执行，末端却仍须核「权限截止」和「原许可的权威结束」。反例是 10:02 启动截止、10:05 Run 截止，10:03 执行 Fill 或独立获准的隔离 Send，其余权威凭证均有效。若 B 把 `approvalExpiresAt` 当动作许可的结束时刻就会拒绝，若只用 `Run.deadlineAt` 又可能漏掉更早的动作授权截止。最小改正是在原 Authority 的接纳证明和 Controller commit token 中定义动作授权从何处取得、如何计算绝对截止，并列明硬撤权仍独立裁决。原证据应配对同一形态的接纳、transport、终结 guard 与实际 setter/click，验证跨启动截止仍合法、动作权先到期零实际动作，以及硬撤权先行零动作。 [接纳后期限](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:403) · [B 末端凭证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:418)

4. **原始证据闭环 −1｜释放事务提交与 `oncomplete` 回调混用。** 第三个检查点称锚在释放事务完成，取样步骤又指定 `oncomplete`，偏移判据用「原释放提交」计时。反例是存储提交时原窗不在前台，到 `oncomplete` 前已经切回。覆盖回调时刻的 Chrome／AX 样本可以合格，覆盖实际提交时刻的主张仍缺证或失败。最小改正是统一锚为可信 `oncomplete` **观察时刻**并按此命名，或另取能界定实际提交的权威区间。原证据须分别记录事务、回调及前台变更顺序，并对两者之间的切换做独立反例。 [释放锚与采样](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:211) · [200 ms 判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:219)

5. **原始证据闭环 −2｜冻结事务要求比较全集，原件仍以组键和散列反例描述全集。** 例如 E13 的最终动作合同要求对各硬撤权权威分别取两种先后顺序，表内却只有聚合的 `E13-EFFECT`，未固定动作、来源、顺序与环境如何形成每条键。漏掉「Chrome 站点权限先撤、B 尚未收到 fence、已 transport」这一支，仍可能得到一份组键齐全且摘要一致的清单。最小改正是把具体子键、环境、期望裁决、必取源和原回执类型固定为逐条可比较的清单，明确区分预期应得到 `UNOBSERVED` 的负例与负例本身缺证。保留删去该撤权支、重复键和换环境的真实拒绝回执。 [冻结全集规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:283) · [E13 聚合行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:293) · [逐权威的动作反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:420)

## 待关闭的实施与验证阻塞

以下项目独立于上述设计扣分。

| 阻塞 | 原 owner 与关闭所需的同候选证据 |
|---|---|
| **生产 provider 与真实一次审批** | ②、原 provider／Gate 和可信侧栏 owner、④。先实证原提交因果、分支切换代次、终结回复及可覆盖许可、接纳、动作和 close-only 的权威顺序；再从真实 SIDE_PANEL 取得手势、一次许可、零长期设置写、定向送达及撤权负例。provider 权威能力缺证时停在解析前。 [生产入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:83) · [现行持续审批按钮](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:352) |
| **原生接纳、B 放置、执行与退役** | 原 Broker／Authority／Controller／RunHost／Offscreen owner、②与④。真实代理链取接纳与登记终局、create/首导航/首绑、两 ACK、最终动作及迟到效果、`pending/0`、一次释放、本地解占和新请求继续。全局 close 调用未确证终局时，新建围栏保持关闭。 [E09/E13 验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:293) · [全局关闭凭证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:493) |
| **历史披露、跨库恢复及原生收回** | 原 Authority、②、③、④与观察器 owner。实证同原 Result 的统一投影、close-only、旧快照和下载引用、机器结账、独立租期，以及待审与历史各自的 macOS 实际首帧、旧帧尾界、AX／焦点与播报。现有历史实现仍经通用快照取结果，原件所列 Node 证据覆盖到定向查询与正文硬截止。 [现行历史取结果](/Users/shopme/Documents/workspace/opendesk-browser/src/page-events/web-task-ingress.js:535) · [E12/E16 原证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:636) |
| **两条新官网主链及原生观察能力** | ④、原开发服务／Ego 网络／观察器 owner。原件载明同包更新后 Task `ready`，实际侧栏与 Worker revision 仍与磁盘有差，A／B Content、Ego 路由及官网登录待证。先取得实际四端同候选身份、回环和 Ego 各自预检，再分别取两条新原 Request／Run／Result、同原 B、逐字读回和零 Send，Web Flow 另证零 A 回填，最后取一次释放、首次查回和原清理 `sealed`。 [现场原记录](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:660) · [最新应用停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:667) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:695) |

严格封住证据未知的旧键能降低重复副作用与越权风险，代价是旧 Host、全局 Offscreen 调用或原生观察源失去权威回执时，部分新请求会持续等待。R25 对这些停点的保守处理应保留。复评条件是固定后继候选并补齐上述五项规则，冻结仍须由该候选的原始回执关闭全部必验项。

## 信任与授权

**REJECT · 信任与授权独立盲评 93/100**

R25 距 95 分设计门槛差 2 分。主要缺口是撤权后的页面副作用，以及快照之外的对账回包和异步通知。规约已要求这些路径遵守原授权，但现有验收仍可能在它们失效时给出通过。

只读复算原件为 697 行、211,792 字节，SHA-256 为 `fa6fe952d5addff9fa9960bea5bdfed34bfcb0286a94aab3fe39f7bd09a96fbf`。已分段读完，核对两条固定向量、A 模板和预期回复的字节边界，并定向核对现行源码与原件引用的现场回执。评分采用五项等权。现场缺证单列，未计入设计扣分。[R25 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 裁决依据 |
|---|---:|---|
| 可信端口与读者身份 | 20/20 | 实际 SIDE_PANEL、端口、文档、注册、窗 incarnation 和原轮绑定贯穿读回、挑战及核销。错窗、旧端口、普通 RPC、跨版及重挂均有明确停点。 |
| 一次许可与撤销决定 | 19/20 | 审阅字节、作用域、点击计时、原子核销及长期设置零写可验证。取消缺交接实际发送和持久撤销的双序判据。 |
| 撤权与实际动作 | 18/20 | 区分权威生效、通知、transport 和末端效果。末端撤权验收遗漏可先于 setter 发生的 focus 和 scroll。 |
| 全部读取面与收回 | 17/20 | 正文和安全行分租期，历史、快照、下载及 Content 查询覆盖较细。现有接纳对账回包和异步通知缺独立验收。 |
| 机器结账与冻结验收 | 19/20 | 接纳证明、原槽复用、迟到结账及一次释放的身份约束完整。必验清单键不足以唯一标识同阶段、同顺序、同权威源的不同反例。 |
| **总分** | **93/100** | **20 + 19 + 18 + 17 + 19** |

### 逐项扣分

1. **−1，取消许可与实际交接缺双序。** E15 的两例分别把取消放在已知未发送和已知已发送之后。还缺一种情形：用户在原卡点取消，原发送方已取得资格，实际 `sendMessage` 先于取消落账，派发回执却晚到。验收须以**实际发送和耐久撤销**的顺序裁决。撤销先赢时，handoff、arm、Run、B 均为零。实际发送先赢或顺序缺证时，保留原交接事实或 UNKNOWN，进入原停止或查询，不显示「已取消 · 未派发」。最小改正是在现有 E15 加这组双序及丢派发回执，记录原许可键、派发序号、撤销事务和实际计数。[R25 交接边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:357) · [R25 取消样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:378)

2. **−2，硬撤权后的 focus 和 scroll 可漏判。** 当前 Locator commit 可以先调用 `scrollIntoView()` 或 `focus()`，源码明确把它们视为页面副作用。反例是 transport 已发，站点权限先在权威端撤销，B 仍持旧代次，随后执行 scroll-only，或触发 `focus()` 及页面同步处理器。最终 setter 被拒且 Send 为零，依然发生了失权后的页面副作用。最小改正是让已有 commit 凭证覆盖到每个实际 focus、scroll、setter 和 click 边界，并保留 focus 后复查。E13 对 focus 与 scroll 各取撤权先行、调用先行两序，单列实际调用、页面效果及 UNKNOWN。[R25 末端撤权判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:414) · [Locator 实际副作用边界](/Users/shopme/Documents/workspace/opendesk-browser/src/scripting/packaged/locator-dom.js:316)

3. **−3，现有读取验收漏掉直接对账回包和事件出口。** `fenceControllerAdmission` 当前可直接返回 `project(run)`，其中包含目标与交还字段。RunHost 有独立的 `notify(claim)`，而 Authority 的原启动 claim 可含 `sourceUtf8`、`paramsWire`。停止链另有 `controller-fenced` 推送。反例是产品快照与历史都已收回，但丢 start ACK 后的对账回包，或失权后才交付的旧通知，仍携带原 B 位置、原标识或启动载荷。最小改正是在 E12/E16 给这三个出口各列真实接收身份、最终返回或投递门与字段白名单。分别捕获现行有权、仅安全权、全失权和旧队列迟送的实际包；原机器接手仍须能以最小回执结账。[R25 现有出口验收清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:638) · [接纳对账实际返回](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1204) · [Run 投影](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:245) · [RunHost 通知](/Users/shopme/Documents/workspace/opendesk-browser/src/run-host.js:114) · [启动包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1666) · [停止推送](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2067)

4. **−1，冻结事务无法按现行键规则唯一展开所有必验例。** 原件用 `样本键:先行事件:权威来源` 生成子键。以 `E13-ADMISSION` 所覆盖的准入边界为例，**创建 B 前**和**首次导航前**都必须测试同一站点权限源、同一撤权先行顺序。两个样本需要独立回执，现行展开规则却未规定用哪个字段区分动作边界。最小改正是固定唯一子键和完整预期清单，至少包含入口、动作边界和变体。删除其中一个首导航撤权反例，保留相同权威源和先后顺序的创建反例，冻结必须准确报告缺失键。[R25 子键规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:283) · [创建和首导航各自的必验对照](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:448)

### 独立实施与验证阻塞

| 阻塞 | 原证据与关闭条件 | 接手 |
|---|---|---|
| 生产 provider 与可信审批 | 原 Gate 有 `approveV2DraftOnce`，源码中的现行可信 V2 按钮仍走 `approve-range`。缺生产提交因果、终结回复、分支换代及覆盖实际许可和接纳提交的权威凭证。补齐同候选真实 SIDE_PANEL 和 provider 回执后，才验证待审零 Run、仅本次恰一许可及长期设置零写。 | ②、原 provider／Gate／可信侧栏 owner，④取证 |
| 硬撤权、接纳与退役 | 原件记录了等待 Authority 时撤权可落盘、B 创建后零首导航等定向 Node 证据。真实 Broker/IDB 双序、权威撤权覆盖实际 Chrome 和 B 动作边界、MV3 恢复、ACK 丢失、Offscreen 接手仍开放。逐原键核实际调用、同 Result、`pending/0` 至一次释放和旧项零补派。 | 原 Authority／Broker／Controller／RunHost／Offscreen owner，②接线、④取证 |
| 读取、机器结账与实际收回 | 原件记录的 Node 证据限于 V2 历史正文硬截止及精确单项快照。仍需 E12 全部出口、同窗 close-only、独立安全行权限，及 E13/E16 先清参数、重启、原槽复用后同键结账。E16 两个 ROI 缺最终 macOS 可见首帧、旧帧尾界、实际 AX／焦点和读屏队列凭证。相应项保持 `UNOBSERVED`。 | ②历史服务、③可信投影、原 Authority 与观察器 owner、④取证 |
| 同候选应用与两条新入口 | 原回执确认 0.2.3 已到 generation 6，业务计数仍为 18/19/19。13:35 回执中侧栏及 Worker 仍为 `b6637171c183…`，磁盘为 `2d0c5bda6218…`。A/B Content、Ego 原路由与登录缺同候选实证。两条全新入口仍缺原 Request／Run／Result、原 B、一次释放及清理回执。 | ④，原开发服务与 Ego／网络 owner |

[原 Gate](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:661) · [现行可信审批](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343) · [技术证据与六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:670) · [同包更新回执](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/task-same-package-rebind-readback-2.0.7.json) · [现场与清理回执](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json)

停止条件是后继固定候选消除上述设计缺口并重新独立评分。冻结仍须同一候选四角色各至少 95、全部必验阻塞实证关闭，以及两条新入口原始回执齐全。R25 保持未冻结。

## Ego UI

# Web Flow R25 · Ego UI 独立盲评

**93/100，低于 95 分设计门槛。** 原件 211,792 字节、697 行，逐段通读。复算 SHA-256 为 `fa6fe952d5addff9fa9960bea5bdfed34bfcb0286a94aab3fe39f7bd09a96fbf`，与指定值一致。另核对了两条固定拟稿输入、A 模板与预期回复的精确字节关系，以及三条隔离探测 URL 的摘要。本轮只读，未启动浏览器或服务。 [R25 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 判据 |
|---|---:|---|
| 原生侧栏、可访问控件与焦点 | 24/25 | 审阅正文、效果和期限明确。未决、退役、失权均有可见状态与键盘路径。扣分在已决卡片的收回焦点。 |
| 原窗与 B 的绑定、交还和查回 | 19/20 | 原窗、顶层文档、目标代次与激活回执串联。人工查回覆盖同标题、重排和折叠。扣分在 Chrome 与 macOS 窗口的瞬时对应。 |
| Chrome、系统前台与 AX 的观察时序 | 23/25 | 分开裁决离散读回、同刻和连续覆盖，保留迟到事件对旧样本的更正。扣分在 E03 的激活锚。 |
| E16 实际呈现、AX 与读屏 | 19/20 | 区分服务端截止、最终可见帧、AX 和焦点，覆盖暂停、旧帧回闪与尾界。扣分在跨失权时刻的读屏输出。 |
| 取证可执行性与冻结清单 | 8/10 | 有分环境的能力预检、末端实调计数及清理回执。扣分在必验子样本无法按现规则唯一展开。 |
| **合计** | **93/100** | **24 + 19 + 23 + 19 + 8** |

## 扣分、反例与最小改正

1. **−1｜已决卡片缺少明确的下一焦点。** 第 349 行给出正文收回、安全行仍有效时下一 Tab 到「重新查看本次拟稿」的规则。第 9 行将重读限定在仍具审阅资格的原卡，第 582 行则明确批准也清除预览。反例是在「仅本次拟稿」持焦时批准成功，正文和按钮移除，安全回执仍可读。两条规则没有明确此时下一 Tab 到原请求查询还是重读。最小改正是让焦点表按当前阶段选择控件。仅仍可审阅的卡提供重读，已决卡进入原请求查询或当前有效动作。补一条真实键盘批准后的 AX、下一 Tab 和旧 Enter 零调用回执。 [审阅重读](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:9) · [焦点规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:349) · [批准后收回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:582)
2. **−1｜跨层窗口映射缺少贯穿锚点的身份绑定。** 第 196 行用同 PID 的 AX 几何、候选数和 Chrome 坐标唯一映射。反例是原窗关闭后，同进程新窗复用同一坐标，Chrome 与 AX 分别在替换前后读到各自唯一候选。第 216 行要求状态区间覆盖锚点，但没有明确要求映射本身覆盖该区间。最小改正是让映射回执绑定 Chrome 窗 incarnation、原生窗口实例及映射有效区间，原窗替换期间无法证明映射时记 `UNOBSERVED`。补同 PID、同坐标替换反例。 [窗口预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:196) · [锚点覆盖](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:216)
3. **−2｜E03 可以用事后读回重定激活锚。** 第 188 行允许用活动变更的「权威读取／事件」作锚。反例是 B 实际被选中时系统短暂切到另一窗口，随后切回。延迟的 `tabs.get` 读到 B 已活动，且其后的 Chrome 与 AX 配对均在 200 ms 内。这组读回无法裁决实际激活时的前台窗。最小改正是固定锚为同 `operationId` 的实际活动转换时间或保守发生区间。点读只补证活动结果，无法取得原转换区间时锚点记 `UNOBSERVED`。补「实际变更时错窗、晚读时正确」的配对。 [E03 激活锚](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:188) · [实际锚点裁决](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:214)
4. **−1｜读屏跨失权输出缺逐字段裁决。** 第 35–37 行要求记录实际输出起止及队列尾界。反例是 VoiceOver 在截止前开始读通用前缀，截止后才读出旧请求标识。仅有整条语句的开始、结束和耗尽回执，无法裁决该标识何时输出。最小改正是为主动撤权、静默到期及暂停样本各固定读屏裁决锚，用可独立辨认的无敏感标记覆盖跨界语句。锚后实际输出旧字段判 `FAIL`，字段与锚无法定序时记 `UNOBSERVED`。 [读屏来源和尾界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:31) · [撤权与到期的锚](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:587)
5. **−2｜冻结清单的展开无法唯一复算。** 第 283 行用 `样本键:先行事件:权威来源` 展开必验子键。E16 实际要求待审和历史两个 ROI 各验完整首帧、旧帧先呈现及首帧反馈缺失。同一事件顺序及来源下，两个 ROI 可能得到同键。反例是证据包只交待审的旧帧回闪，历史同例缺失，按当前键维度仍可能看起来齐套。最小改正是随继任候选固定逐行机器清单，明确环境、ROI 或入口、变体、预期裁决和必取源。删掉其中一个 ROI 的同名负例时，冻结回执必须报出确切缺键。 [冻结展开规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:283) · [E16 两个 ROI 的独立样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:605)

## 实施与验证阻塞

以下按本轮缺证登记，未作为上述设计扣分重复计算。

| 未关闭项 | 接手人和恢复条件 |
|---|---|
| **同候选实际应用及官网入口。** 原件记载 0.2.3 同包更新至 generation 6 并读到 `ready`。现场侧栏、Worker 与磁盘曾有 revision 差异，A/B Content、Ego 官网路由和登录仍缺同候选回执。两条新原 Request／Run／Result、原 B、一次释放和最终清理均缺。 | ④、原开发服务及 Ego／网络 owner 先核实际应用与原网络路径。V2 还需生产 provider 的原轮权威凭证、真实「仅本次」控件和当次 A 提交授权。 [现场回执摘要](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:660) · [两条入口的实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:695) |
| **E01W／E03／E11 原生窗口链。** 回环模式与三项能力探测仍是计划接口。缺实际同刻锚、Ego 同版隔离迟到配对、原生调用覆盖和末序号，以及 E03 的真实 hold、激活与退役收回。 | ④、原观察器和夹具 owner 先交各环境预检，再交绑定原窗及同 B 的正反例。连续覆盖缺证继续记 `UNOBSERVED`。 [计划入口与预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:243) |
| **E15 可信手势及 E09/E13 可见收尾。** 当前源码的 V2 审阅控件仍走 `approve-range`，显示「持续批准」。缺真实一次卡、原 port、键盘／AXPress、逐字选择复制、撤权与迟回执配对，以及同原键的可见停点。 | 原 Gate／可信侧栏 owner、②／③和④补同版接线与实际 UI 收据，按原 Authority／Broker／RunHost 对账。 [当前可信审批源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:329) · [候选验证状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:670) |
| **E12／E16 失权与实际呈现。** 缺完整同源权限投影、真实有序 port 和两类租期回执，以及两处侧栏区域的 Chromium 帧到 macOS 最终可见表面映射、AX 更新尾界、真实 VoiceOver 输出和尾界。 | ②／③、原 Authority、原生及辅助技术观察 owner 与④先交两个区域的能力预检，再验真实撤回、丢通知、暂停、恢复首帧和晚回闪。 [呈现与 AX 预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:595) · [六段表交付缺口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r25-review-candidate-20261203.zh-CN.md:689) |

**裁决：R25 保持未冻结。** 上述五处规约修订应纳入另一个固定候选，再由同候选补齐原生证据。
