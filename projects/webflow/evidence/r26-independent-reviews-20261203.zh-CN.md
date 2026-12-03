# Web Flow R26 四份独立盲评原文

候选 SHA-256 `d8573af0050d60a9f2b8a1464b6e25595784dd9717ce2c0c0ab04cb4a413c32a`。原件为 [R26 固定候选](r26-review-candidate-20261203.zh-CN.md)。四份评审分别从独立会话交回。

产品、Browser／Controller 架构、信任与授权、Ego UI 得分为 92／90／93／94。

## 产品

## Web Flow R26 · 产品独立盲评

**92／100，低于 95 分设计门槛。建议保持未冻结。** 两条拟稿入口的主流程、原请求恢复和三组关键 UI 都有明确的用户路径。扣分集中在三处：同一等待资源情形可得到不同的用户状态，部分正文必验场景可以从冻结清单漏验，清单对业务结果和样本验收结果使用了同一个裁决字段。实载缺证另列，未计入扣分。

已分段完整读完 R26 原件 1–1011 行，复算 SHA-256 为 `d8573af0050d60a9f2b8a1464b6e25595784dd9717ce2c0c0ab04cb4a413c32a`。两条拟稿向量解码后分别为 85、88 UTF-8 字节。完整 A 模板与 JSON `aSubmit` 一致，围栏与 `expectedReply` 一致，V2 解码后的正文精确等于 Web Flow 向量。冻结表有 282 个唯一四维键，标注为 268 个 `PASS`、7 个 `FAIL`、7 个 `UNOBSERVED`。本次仅作只读核对，未启动浏览器或服务。 [R26 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md)

| 评分项 | 满分 | 得分 |
|---|---:|---:|
| 双入口用户操作与失败恢复 | 25 | 24 |
| 原窗、B 交还及原标签找回 | 20 | 18 |
| 授权、派发及退役状态 | 25 | 23 |
| 原结果回查、正文收回及无障碍 | 20 | 19 |
| 同候选验收与冻结裁决 | 10 | 8 |
| **合计** | **100** | **92** |

### 逐项扣分

1. **双入口失败恢复 −1。官网预检读不到连通或登录状态时，用户停点未闭合。** 第 73–75 行分别规定了已登录但缺 provider 能力、确证站点不可达、确证登录页。反例是原路径已恢复，官网可达，但登录探测无权威结果。此时既不能提示用户登录，也不能宣称站点不可达或允许 A 提交。第 20 行的「当前无法核对授权模式」也指向另一项检查。最小改正是定义「尚无法确认 ChatGPT 登录状态 · 重新检查」及键盘路径，明确当次 A 提交继续封闭。固定一条先读未知、再恢复为已登录且能力可验证的样本，两次重查均核零 A 提交、Request、Run。 [预检规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:73) · [现场顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:1009)

2. **原 B 找回 −2。「我的」交还后查看有明确规约，但缺独立冻结键。** 第 109、168、174 行要求验证用户编辑后再打开原 B、激活被拒后在同标题标签中手动找回、激活 ACK 丢失且侧栏销毁后重开查询。M1 固定表止于 `guard-zero-write`，随后是 Web Flow 入口和 E01W/E03/E11。反例是「我的」拟稿和释放都成功，运行中 E03 也通过，但「打开原草稿标签」误触发第二次激活，或恢复旧草稿覆盖了用户编辑。现有固定键可以齐备而漏掉这个回归。最小改正是在「我的」名下固定上述三个变体，分别核原 `retainedTarget`、原 `operationId`、鼠标或键盘路径、实际激活次数及零 setter、零 Send、零新 Run。 [编辑后找回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:109) · [激活失败及重开](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:168) · [固定表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:317)

3. **授权与退役 −2。等待资源后到期的显示条件互相冲突。** 第 67 行允许旧尝试曾派发，但在权威确证已封键且无接纳、无 B、无执行后显示「授权已到期 · 未运行」。第 814 行在后台关闭围栏情形将该文案限定为「该新请求任何派发之前、有零派发确证」，第 816 行又要求旧尝试已封、后台关闭待确认且许可先到期的样本进入已证到期终态。具体反例是 handoff 已送达，抢槽后的旧尝试已封且确证无 Run，随后后台关闭围栏一直挡到许可到期。用户应能看到授权到期和未运行的确证，同时查到原交接事实。最小改正是共用一张状态表，分开显示「未派发」「已交接但确证未运行」「已派发且接纳待确认」，并固定每支的按钮、焦点、原键及零后继派发断言。 [用户等待状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:67) · [后台关闭围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:814) · [组合反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:816)

4. **历史与收回 −1。一直未展开正文的安全行缺独立冻结键。** 第 886、892、897 行要求在 port 仍在线、从未展开正文的条件下验证安全行独立失效。固定表只给 `preview` 和 `history` 的一般性到期、撤权及丢通知行。反例是两个正文区域均正确清除，但用户始终停留在历史列表时，丢最后失效通知后列表仍显示旧引用和 Result ID。以已展开历史跑通同名变体不能证明这一路径。最小改正是为未展开安全行固定撤权送达、丢通知且不续签两个变体。验期限、列表字段与缓存、AX、焦点仍在该行或已移出的两种落点，以及旧引用重查。 [独立安全行]( /Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:884) · [两个正文区域及附加样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:897) · [E16 固定键](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:473)

5. **冻结裁决 −2。`expected-verdict` 同时承载产品断言与用例验收。** 第 192 行规定 E03 扣错响应、缺首绑或点击前已退役时，指定阶段未命中记 `UNOBSERVED`。对应三条固定记录填 `PASS`。第 313 行解释负例得到规定结果可记 `PASS`，同一列也直接放了回闪的 `FAIL` 和某些缺覆盖的 `UNOBSERVED`。反例是扣错响应、确证零激活。记录者可以提交阶段 `UNOBSERVED`，也可以提交用例 `PASS`，而冻结比较只有一个裁决字段。最小改正是分别记录预期产品断言、实际产品裁决、注入命中证据和用例验收。该例须证明扣错响应与零激活，阶段为 `UNOBSERVED`，用例才通过。未运行或缺回执保持缺证。 [E03 阶段判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:192) · [裁决约定](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:313) · [对应三条固定记录](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:356)

### 独立实施与验证阻塞

| 阻塞 | 原件证据与关闭条件 | 接手 |
|---|---|---|
| 同候选应用、Ego 路由及登录 | 原件记录 0.2.3 generation 6 同包更新已读到 `ready`。后续记录的侧栏与 Worker 仍为 `b663…`，磁盘与扩展资源曾读到 `2d0c…`，A/B Content、官网登录和同候选运行身份待证。沿原开发服务读回四端应用代次、安装六元组、官网原路径及登录。 [现场回执](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:974) · [后续原生读回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:981) | 原开发服务、Ego／网络 owner，④实读 |
| 官网 V2 接收与可信一次审批 | 生产 provider 权威来源及真实原提交因果、分支与终结回复、审批与接纳覆盖均待证。现有 `CurrentTask` 代码仍呈现持续批准路由。关闭条件是取得生产原凭证、接入可信单次卡，并以同一原 R 证待审零 Run、真实手势后一许可及一 Run、长期设置零写。缺 provider 能力时停解析前。 [原轮围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:89) · [当前可信侧栏源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:330) | ②、原 provider／Gate／可信 UI owner，④验收 |
| 第一组原窗与 B | 回环双模式未接通。Ego 同版迟到链、原生三源锚点、实际 E03 查看、原 B 逐字写后读回、交还找回与清理均待同候选凭证。按回环和官网各自环境结账。 [回环配置](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:257) · [两环境结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:275) | ①、原观察器及窗口 owner，④ |
| 第二组授权、派发与退役 | Node 定向证据覆盖部分 Gate、撤权与首导航。真实 port、原 Broker 接手、原 Authority 接纳与 close-only、末端实际动作围栏、Offscreen 退役和本地解占待证。补原键、实际调用与页面效果、`pending/0`、一次释放、独立新请求继续及旧项零补派。 [六段准入及执行证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:1000) | 原 Gate／Broker／Authority／Controller／RunHost／Offscreen owner，②③④ |
| 第三组历史与收回 | 现有定向证据覆盖正文硬截止及精确单项。持久归属、全出口权限投影、同窗 close-only、内部结账、可信 port 租期、两个正文区域最终 macOS 呈现及 AX／VoiceOver 尾界仍待证。观察能力缺失时保留 `UNOBSERVED` 与缺证端。 [历史样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:948) · [最终呈现预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:905) | ②③、原 Authority／观察器／辅助技术 owner，④ |
| 两条独立官网回执 | 两入口均缺全新原 Request／Run／Result、原 B、一次释放及最终清理。先取「我的」固定拟稿，再在当次 A 提交授权和可信一次卡均成立后取官网 V2。按同候选和六段表逐格关联，Web Flow 另核零 B Send、零 A 程序回填。 [现场缺口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:976) · [原生顺序与交付](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:1009) | ④，证据 owner 汇总 |

### Open Questions

- [ ] 已交接、确证未接纳且旧键已封，随后许可在后台关闭围栏内到期时，是否统一显示「授权已到期 · 未运行」，并在原详情保留交接事实？ — 该状态决定用户可见文案、可用控件和冻结样本的唯一裁决。
- [ ] 官网连通已证而登录状态未知时，是否采用区域级只读重查并继续封闭 A 提交？ — 该状态决定用户能否从预检缺证回到同一入口。

本轮产品评分以 R26 固定 SHA 为准。上述规约修订应进入后继固定候选，再按同版重新独立评审。

## Browser／Controller 架构

## Browser／Controller 架构独立盲评

**90/100，低于 95 分设计门槛。R26 保持未冻结。** 平台归属总体清楚，原 Request、派发、接纳、实际动作、持久 Result 和资源释放各有独立的裁决依据。扣分集中在四处：Gate 与 Authority 的后继派发交接、A 关闭的裁决时点、各撤权源如何约束实际动作，以及固定清单能否强制收齐两条主链的原始回执。

已分段读完 [R26 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:1) 全部 **1,011 行、242,459 字节**。复算 SHA-256 为 `d8573af0050d60a9f2b8a1464b6e25595784dd9717ce2c0c0ab04cb4a413c32a`。两条拟稿向量解码后为 85、88 字节。A 模板和预期回复分别与固定 JSON 逐字相等，各有一个候选 ID 占位符。固定分母实数为 282 个唯一四元组，预期裁决为 268 PASS、7 FAIL、7 UNOBSERVED。核验限原件及相关当前源码，未打开其他候选或评分资料，未操作浏览器或服务。 [固定向量](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:115) · [固定清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:313)

| 分项 | 满分 | 得分 | 扣分依据 |
|---|---:|---:|---|
| 原平台归属 | 25 | 23 | 后继派发缺跨存储的唯一写入与恢复合同 |
| 因果并发 | 25 | 22 | A 关闭观察、原生关闭转换与执行登记终局的排序规则有歧义 |
| 实现合同 | 25 | 23 | 实际动作围栏缺逐权威源的凭证发行与消费合同 |
| 原始证据闭环 | 25 | 22 | 固定清单的主链证据字段弱于正文的冻结条件 |
| **合计** | **100** | **90** | **扣 10 分** |

## 逐项扣分与最小改正

1. **原平台归属 −2。为 H1 → H2 的继承确定唯一持久写入者。** R26 让 Gate 在原 Authority 事务核销继承凭证，由 Authority 同事务为新 `dispatchKey` 保留发送资格。当前 Gate 的领取状态通过自己的队列写入，Authority 的接纳和封存走 Controller journal。反例是 H2 的 IDB 资格已提交，Gate 仍持 H1 的领取行，此时 Worker 退出。如果恢复路径以 Gate 旧行为准，H2 会被挡住，或者不同恢复路径对谁可首次出包给出不同答案。**最小改正**是明确由 Authority 的同一事务封旧键、消费继承凭证并保留 H2 资格，Gate 只按该事务回执投影并复验当前授权。写明 Gate 队列与 admission lock 的获取顺序，禁止持锁回等。**必取原证据**为 `admissionKey`、H1 封存与零效果回执、该次 IDB 终局、H2 注册与实际出包计数。分别在提交前和提交后、Gate 合并前中断，证明唯一后继及 H1 零补发。 [继承合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:103) · [现有 Gate 领取](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:1204) · [现有 Authority 封存](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1204)

2. **因果并发 −3。明确 close-only 使用哪个关闭时点。** T3 先按 Worker 的关闭监听与两个 IDB 终局描述裁决，后面又要求把 provider 失效、登记 `oncomplete` 和原 Chrome 关闭转换放在同一权威顺序中。反例是 A 已实际关闭，执行登记随后 `oncomplete`，`onRemoved` 最后才送达。按监听顺序可落入继续分支，按实际关闭转换则必须封闭。即使 provider 能证明原轮一直有效到关闭，缺失的仍是登记相对关闭的先后。**最小改正**是把监听到达用于封门和触发 `abort`，把 close-only 正例限定为有效接纳及执行登记已可权威证明先于原生关闭转换。原生转换与事务终局不能保守定序时，仅留同键机器结账。**必取原证据**为原 Chrome 关闭转换区间、监听到达、两事务 ID 及终局、provider 覆盖区间、后续 Worker／Fill 计数及历史读取裁决。增加真实关闭先行但通知晚到的负例，并与登记确证先行配对。 [T3 裁决与顺序表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:738) · [close-only 来源围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:752)

3. **实现合同 −2。把逐源撤权条件写成实际边界可消费的接口。** R26 要求 scope、安装、Chrome 站点权限和 provider 等权威分别覆盖实际 transport 或最终副作用，也明确旧 epoch 和有序通知不足。缺的是每个来源由谁发行何种证明、以何时为撤权生效点、分别覆盖 `tabs.create`、首导航、focus／scroll 或 setter／click 的哪一个边界。反例是 B 已收到有效 commit，Chrome 站点权限随后发生权威撤回，目标在通知到达前执行 focus。当前的内存 `permissionEpoch` 加有序通道无法裁决这次调用。**最小改正**是在原 owner 内为每个强制来源固定发行者、权威生效点、凭证可覆盖的边界及消费规则，并将无受支持原语的路径明确绑定到对应的预检停点。**必取原证据**为该源的实际撤权回执、原凭证范围及截止、实际 Chrome 调用或 B guard 与副作用计数、同一 `operationId/dispatchId`。配对验证撤权先行、调用先行和无法定序。生产端能否取得这些凭证另列实施阻塞。 [终结凭证及调用范围](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:728) · [B 创建与首导航围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:760) · [当前 Gate 的 epoch 检查](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:1493)

4. **原始证据闭环 −3。让固定清单逐项拒绝缺失的主链回执。** 正文要求两条主链保留逐端动作计数、尾界及 `sealed` 清理。固定清单的 M1 `main` 只要求 `rail,authority,page,focus`，V2 `main` 只多 `provider`。按清单定义，`page` 是 B 的原动作和站点效果，`cleanup` 是独立来源。反例是 V2 的三锚、B 首写及 Authority 一次释放齐全，但 A 交付末端没有零程序写入的完整计数，原订阅解绑也缺回执。固定记录仍可满足已枚举来源。**最小改正**是为两条 `main` 固定逐端计数和 `cleanup/sealed` 必取件，为 V2 固定原 Gate 许可、交接因果回执及 A 交付端零写入。每件绑定同一候选、原样本、目标代次、末受理序号与终态。**必取原证据**为实际 A/B 端计数、原 Gate 账本、一次 Authority 释放、逐资源清理和观察解绑终态。用字段删除对照分别证明缺 A 尾界、缺 B 尾界或缺解绑时均不能冻结。 [零动作计数](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:249) · [清理及末端封账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:277) · [两条主链固定行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:313)

## 独立的实施与验证阻塞

下列停点依据原件及所读当前源码登记，未当作实载完成证据，也未因未实载重复扣分。

| 阻塞 | 接手人和关闭条件 |
|---|---|
| **同候选应用与两条官网主链** | ④与开发服务、Ego／网络 owner 读回官网可达及登录、Task ready 和完整六元组，以及实际 Side Panel、Worker、A/B Content 的同候选应用身份。两条新入口分别补原 Request／Run／Result、原 B、一次释放与清理。原件收录的最近一次原生记录仍显示侧栏及 Worker 与磁盘 revision 不同。 [现场与交付合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:974) · [四端应用身份](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:988) |
| **官方 provider 与可信一次审批** | ②、原 provider／Gate／可信侧栏 owner 与④补真实提交因果、当前轮切换代次、完整终结回复及许可和接纳事务的权威覆盖，再走真实 SIDE_PANEL 手势和原账本。当前源码可见入口仍为 `approve-range`。缺生产 provider 权威凭证时停在接收解析前。 [生产源停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:87) · [当前可信审批](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343) |
| **实际 Broker 准入、最后动作、退役及 Offscreen 恢复** | 原 Broker／Authority／Controller／RunHost／Offscreen owner 联合②、④补真实接手、两类 ACK、A 关闭双序、实际末端撤权围栏，以及原 Host 存活或消失后的同键结账。全局 Offscreen 关闭调用未证终态时保持新建围栏。解除须取得原调用权威终态、经证实的作用域保证，或旧浏览器进程实例真实终止凭证。 [准入与执行未证项](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:1001) · [全局关闭围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:803) |
| **统一历史投影、机器结账与实际收回** | 原 Authority、②、③与④补有效接纳凭证、两库原键恢复、完整真实出口和有序 port。待审及历史各自补最终 macOS 可见表面、AX、焦点和适用读屏尾界。缺原生映射或尾界保持 UNOBSERVED。 [历史及清理停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:1003) · [实际呈现及 AX 能力判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:907) |
| **窗口、三锚及迟到更正** | ④与观察器 owner 补 E01W/E03/E11 计划入口、三源在实际锚点的覆盖、同版本 Ego 隔离迟到对照，以及逐源权威尾界或跨冻结提交证明。回环与官网各自结账。 [原生探测计划](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:257) · [迟到接手与冻结](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:285) |

最小修订可以继续沿原 Gate、Authority、Controller、Offscreen 生命周期和证据记录完成。把缺权威凭证的情形收紧为可见停点，会减少可通过的环境，但能保住同键防重、一次释放和可追溯的冻结决定。R26 当前设计分为 **90/100**，同候选实载与冻结条件仍开放。

## 信任与授权

**REJECT · 信任与授权 93/100**

R26 距 95 分设计门槛差 2 分。可信审批、撤权、产品读取与机器结账的主体规则已明确。仍需修订两处事务竞态、一条现有读取路径的迁移边界，以及冻结清单对读取和结账分支的覆盖。

已复算原件全部 1011 行、242,459 字节，SHA-256 为 `d8573af0050d60a9f2b8a1464b6e25595784dd9717ce2c0c0ab04cb4a413c32a`，与委托一致。逐段读完原件，核得 282 个互异的冻结样本键。评分以 R26 为唯一对象，引用源码仅用于核对当前接口。全程只读，未启动浏览器或服务。[R26 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 可信端口与读者身份 | 18/20 | 同窗、真实 SIDE_PANEL、当前注册、原 A 顶层文档和挑战的绑定充分。注册失效与许可提交之间的竞态仍需裁决。 |
| 一次许可与交接 | 19/20 | 效果和冻结参数绑定、可信点击起算、原期限、拒绝及送达核销均可验。取消耐久提交与实际交接之间缺明确的同步机制。 |
| 撤权与实际动作 | 20/20 | 分别裁决 transport、末端 guard、实际调用和页面效果。覆盖迟到撤权、跨期、重启、close-only 及未知结果。 |
| 所有产品读取面 | 23/25 | 正文和安全行分租期，涵盖原快照、推送、操作回包、下载与 AX。现有固定桥接读取路径缺逐出口处置。 |
| 原键结账与冻结验证 | 13/15 | 明文清理后的最小结账证明、槽复用和一次释放已有规约。固定分母仍允许几个独立必验分支共用一份通过记录。 |
| **合计** | **93/100** | **18 + 19 + 20 + 23 + 13** |

### 逐项扣分与最小改正

1. **可信端口 −2。明确原注册失效与许可提交的先后。** 具体反例是有效原卡发起审批，Gate 已初验并写入，旧 `SIDE_PANEL` document 随后销毁或被新注册替换，许可最后在正文租期内提交。D-03 要求旧挑战失效，许可时序表又允许按时提交、迟到读回的许可首次 handoff。两条规则没有明确裁决这个交叉顺序。由 Gate 与可信侧栏 owner 将原 `port/document/registration` 代次纳入许可提交的同一裁决，写明失效先行、提交先行、不可定序三种结果。E15 在初验后、提交前实际销毁原注册，取得注册失效、原存储终局、有效许可及 handoff 计数，再做提交先行对照。[读者与挑战](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:622) · [许可提交时序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:634)

2. **一次许可与交接 −1。补齐取消提交与实际发送的同步点。** E15 已明确要求「取消先耐久提交，零 handoff」。反例是取消写入已提交、原回调仍在途，发送任务却通过旧内存 fence 调用 `sendMessage`。发送前无 `await` 仍容许这个顺序。由 Gate owner 在可信取消受理时同步关原发送资格，在原取消事务与实际发送共用的串行边界裁决。取消失败或终局未知时按原键查证。验收在取消提交和确认之间放行发送任务，联读原事务和实际调用计数。[交接最后检查](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:661) · [取消竞态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:684)

3. **所有产品读取面 −2。逐个处置现有固定桥接包装出口。** 当前 `readBridgeState` 通过 runtime `history` 和原文档 `sidebar-probe` 组装 `history/session/receipt`，控制调用结束也会返回这份状态。`CurrentTask` 读失败时仍可能保留旧 `history`。具体反例是新历史详情已切换到有序 port，旧轮询或控制回包迟到，继续把旧状态放回客户端，或者读取失败后引用仍留在旧缓存。R26 规定了统一投影和清缓存，欠缺这些现有路径的明确迁移表。由可信 UI 与历史 owner 逐一指定旧轮询、probe、控制返回和失败缓存的 V2 处置。E12/E16 在撤权、租期到点和错文档下捕获各路径的完整实际回包，再核 DOM、缓存与 AX。[R26 读取边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:858) · [固定桥接读取](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-fixed-bridge-host.js:636) · [旧失败缓存](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:49)

4. **原键结账与冻结验证 −2。让冻结校验能拒绝缺失的独立回执。** 正文要求逐条验证 `prepareArtifact`、`prepareAttempt`、`readArtifact`、`reconcileDownload`、`dispatchDownload` 及机器清理出口，固定分母却只有聚合的 `download`。同样，`offscreen-settle` 无法单独约束「先清参数、重启、原槽已被复用、再迟到结账」的拟稿与隔离发送分支。具体反例是用一次下载拒绝填满聚合项，同时遗漏旧 attempt 的 `reconcileDownload` 完整回包，或用普通结账通过掩盖槽复用分支缺证。由证据 owner 增加独立键或强制校验的子清单，绑定路由、权限状态、原收件端与必取回执。删除任一子项应使冻结事务拒绝。[固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:453) · [槽复用结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:842) · [下载与机器清理出口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:958)

### 独立实施与验证阻塞

以下缺证未从设计分重复扣除。

| 阻塞 | 解除条件与接手人 |
|---|---|
| 生产 provider 与真实一次审批 | ②及原 provider owner 取得原提交因果、当前分支代次、完整终结回复，以及覆盖许可、有效接纳和实际动作的权威顺序。原 Gate／可信侧栏 owner 接入真实一次审批，④取真实 SIDE_PANEL、许可、长期设置零写、实际 handoff 与原 A 核销回执。 |
| 真实撤权、接纳与退役 | 原 Authority、Controller、Broker、RunHost 和 Offscreen owner 取得各撤权源与实际调用可定序的凭证，完成 A 关闭双序、原槽退役、丢 ACK、准确接手及一次释放。现有 Node 证据覆盖原 Gate 等待期间撤权和 B 创建后零首导航等局部用例。 |
| 读取、收回与机器结账 | ②、③及原框架 owner 证明生产持久归属、读取投影、可信有序 port 和同键结账。④与原生观察 owner 取待审和历史实际 macOS 首帧、旧帧尾界、AX 与 VoiceOver 回执。缺最终呈现或实际播报边界的判据保持 `UNOBSERVED`。 |
| 同候选与两条新真实入口 | ④及原开发服务／网络 owner 读回实际侧栏、Worker、A/B Content 的同候选版本和连续应用代次，以及 Ego 路由和登录。原件记载了更新后 0.2.3 generation 6 `ready`，两条新官网链的原 Request／Run／Result、原 B、一次业务释放与清理回执仍缺。 |

实施状态与证据按原件六段表裁决。[原件当前状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:974) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:996)

**复评条件**是将四处修订写入新的固定候选并复算摘要。冻结仍须同一候选四份独立评分各达 95、全部必验阻塞关闭，并交齐两条新真实入口的原回执。R26 保持未冻结。

## Ego UI

**Web Flow R26 · Ego UI 独立盲评得分为 94/100，未达 95 分设计门槛。** 实施与现场验证仍开放，候选保持未冻结。

复算原件 SHA-256 为 `d8573af0050d60a9f2b8a1464b6e25595784dd9717ce2c0c0ab04cb4a413c32a`，分段读完全部 1011 行。另核对 A 模板与机器可读向量逐字一致、预期回复没有尾换行，以及固定分母确有 282 个互不重复的四维键。评分仅依据指定原件。全程只读，未启动浏览器或服务，未读取其他候选或评分。[R26 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md)

| 分项 | 满分 | 得分 |
|---|---:|---:|
| 原生侧栏操作、状态与键盘恢复 | 25 | 24 |
| 窗口、原 B 身份与观察时序 | 25 | 25 |
| E16 最终可见呈现与收回 | 20 | 18 |
| AX、VoiceOver 与原生读取操作 | 15 | 14 |
| 固定样本分母与取证裁决 | 15 | 13 |
| **合计** | **100** | **94** |

### 扣分与最小改正

1. **侧栏焦点恢复 −1。** 原件详细规定了退役收回时的焦点去向。原生打开动作被拒后的规约只要求原因可读，或称焦点保留在原结果区。反例是用户用 Enter 触发「打开原草稿标签」，系统确证原调用被拒，持焦按钮随即停用或卸载。界面即使显示正确回执，焦点仍可能掉到页面根节点，下一次 Tab 从侧栏顶部重走。最小改正是用提交时的实际焦点裁决。若仍在退出的原控件上，落到同项「查看原因」或仍受权的原引用，并指定下一 Tab 到只读位置重查。若用户已移走焦点，则不抢回。E01 与 E03 各取实际 AX 焦点、下一 Tab 和旧键零补调用。[平台拒绝与人工恢复](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:164) · [已有退役焦点合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:170)

2. **最终呈现收回 −2。** E16 对第一张真实呈现和旧帧回闪的失败判据明确，设计缺少正常撤权及静默到期时拦下已排队旧表面的控制边界。反例是旧正文帧已提交给合成链，可信 port 随后收到撤权，UI 同步清掉 DOM 和 AX，macOS 却先呈现此前排队的旧帧。现有应用步骤可全部完成，仍会按 R26 的首帧规则失败。最小改正是为两个 ROI 指定呈现控制的 owner 和生效回执，明确哪个经验证的受信边界能拦截旧代次或先呈现遮蔽。正例保留已排队旧帧获确证丢弃或遮蔽的原收据，并以首张干净帧及尾界结账。平台能力未证时，该严格判据保持阻塞。[首帧与尾界判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:899) · [最终 macOS 呈现映射](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:911)

3. **原生读取操作 −1。** E15 验证真实选区复制能够保留空白，E16 验证失权后画面、AX 和缓存收回。两者之间缺少对**失权后新复制**的裁决。反例是在待审或历史正文仍获准时先选中文字，之后收到撤权或短租期到点，再通过原生键盘或菜单触发复制。DOM、AX 和焦点已经清理的证据，无法回答原生复制路径是否新写入旧选区。最小改正是用无敏感标记做截止前后配对，关联原侧栏 document、原生选区、可信复制时刻和 pasteboard 变更。断言失权后的新动作不会写入旧标记，不触碰用户此前合法复制的内容。[真实选区与 pasteboard 合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:677) · [短租期与恢复](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:884)

4. **必验分母与裁决 −2。** 固定分母没有独立 `E01` 键。「我的」主链和 `E01W` 无暂停样本齐套时，冻结比较仍无法识别「已交还 B 经用户编辑后打开不能覆写」或「打开 ACK 丢失后，同窗重开只能查询同一操作」的原生回执缺失。另一个歧义在 E03。正文将错 hold 或缺首绑导致的阶段未命中标为 `UNOBSERVED`，平表 `wrong-hold`、`bind-absent` 却只给出 `PASS`。最小改正是给 E01 的独立变体固定键和必取源，并让 E03 分列反例验证结论与业务阶段观测结论。错 hold 可以确证安全停机通过，同时保留业务阶段未观测。冻结事务逐字段比较这些结果。[交还后编辑](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:109) · [原打开 ACK 丢失](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:174) · [E03 阶段合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:192) · [固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:313)

窗口与时序项给满分。原件分别要求 Chrome 活动标签、NSWorkspace 前台进程和 AX 焦点窗给出可覆盖原锚区间的证据，区分离散读回、锚点同刻与连续覆盖，并能用原键降级迟到确证的错误样本。这足以拒绝「两次读数都在 200 ms 内，却从未同时成立」及「稍后已切回原窗」的假阳性。[锚点与三源的判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:221) · [迟到更正与冻结事务](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:285)

### 独立实施与验证阻塞

| 停点 | 缺失原证据与接手 |
|---|---|
| 同候选实载就绪 | 原件记录 0.2.3 generation 6 已读到 `ready`。随后一次原生记录仍是侧栏和 Worker 应用 `b6637171c183…`，磁盘及扩展资源为 `2d0c5bda6218…`。实际 A/B Content、缺连接端口和 Ego 原路径登录待证。由④、开发服务及 Ego 网络 owner 读回同候选应用及原路径，关闭就绪缺口。[现场回执](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:974) |
| 窗口与两条新入口 | 回环两种模式和原生观察预检仍是计划接口。缺 E01W/E11 无暂停三锚、E03 的真实 hold 与激活回执，以及同版 Ego 的独享实例迟到配对和跨解绑尾界。④、①及原观察器 owner 接手。官网另需两套全新原 Request/Run/Result、原 B、零动作计数、一次释放和清理 `sealed`。[预检与隔离范围](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:241) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:1009) |
| 审批、派发与退役 | 缺生产 provider 原轮因果与权威顺序、原可信 SIDE_PANEL 的真实「仅本次」及 E15 手势回执，以及 E09/E13 原 Broker、Authority、RunHost 的接纳、末端派发和一次退役回执。由②和原 provider／Gate／框架 owner 按原路由补齐，③做可见投影，④取实载。[六段表及既有证据界限](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:984) |
| 历史、最终屏幕与辅助技术 | 缺 E12 各真实出口统一投影、合法 close-only 与机器结账实包。E16 两个 ROI 均缺有序 port、最终 macOS 表面首帧及旧帧尾界、真实 AX 子树与焦点、VoiceOver 实际字段播报及队列尾界。②与原 Authority 补服务端，③和可信 UI owner 补收回，④与原呈现／辅助技术观察 owner 取证。缺哪一端就保留该端的 `UNOBSERVED`。[历史与失权样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:948) · [原生呈现与 AX 预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r26-review-candidate-20261203.zh-CN.md:907) |
