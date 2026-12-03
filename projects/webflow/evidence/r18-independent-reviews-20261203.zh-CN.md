# R18 四份独立盲评原文

固定原件 SHA-256 `2fa47927d504346798dd4ae97c7c5d18c044cbbef1b21b6ff6b34742c03b57d5`。现场实读以 [实载核验](r17-verification-20261203.zh-CN.md) 为准。

| 角色 | 原始评分 |
|---|---:|
| 产品 | 93 |
| Browser／Controller 架构 | 93 |
| 信任与授权 | 93 |
| Ego UI | 94 |

依角色收录原文。

---

## 产品 · Halley

评审 ID `01a23a43-35c6-7cb1-8ddc-e787719074fe`。

## R18 产品盲评 · 93/100

**未达到 95 分设计门槛。** 扣分集中在四个用户可见的状态交界。实载缺证单列，未计入设计扣分。已逐段读完 460 行，复算 SHA-256 为 `2fa47927d504346798dd4ae97c7c5d18c044cbbef1b21b6ff6b34742c03b57d5`。两条拟稿向量均可解码，A 模板只有一个待替换 ID，解码后的 `prompt` 与 Web Flow 向量逐字一致。评审全程只读，未启动浏览器或服务。 [R18 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 原件中可直接验收的行为 |
|---|---:|---|
| 双入口正常操作与交付 | 20/20 | 固定输入、原请求关联、同 B 逐字拟稿、零 Send、Web Flow 零 A 回填、一次释放。 |
| 双入口失败恢复 | 18/20 | 手动开始收据丢失可同窗查回，未知效果只沿原键对账。扣 1。 |
| 关键 UI 一 · 原窗口、焦点与原 B 查验 | 19/20 | 原 B 绑定、离散焦点、手动辨认及无替代激活均有对照。扣 2。 |
| 关键 UI 二 · 审阅、授权、派发与退役 | 23/25 | 审阅全文及空白、可信批准、取消、逐段回执与退役均有可核判据。扣 3。 |
| 关键 UI 三 · 历史查回与失权收回 | 13/15 | 已接纳历史的正文与安全状态分开授权，呈现、AX、焦点和迟到响应均有判据。扣 4。 |
| **合计** | **93/100** | **20 + 18 + 19 + 23 + 13** |

### 扣分与最小改正

1. **−2，后台关闭待确认时，待审卡是否还能拒绝有两套规则。** 反例是新 Web Flow 请求已持久待审、尚未批准且零派发，旧 Offscreen 关闭仍待确认。第 41 行允许在审阅截止前拒绝，第 39、323 行把该分支限制为只查原引用。建议明确该围栏下每种状态的按钮：待审仍可拒绝，批准禁用，已授权时按原许可状态决定是否可取消。E13 用实际同一张卡验证鼠标和键盘入口、原拒绝或取消回执，以及零 start、Run、B。 [等待资源规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:39) · [新建围栏的可见规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:323)
2. **−1，执行页查看按钮消失后，原在途打开操作缺少明确的查回入口。** 反例是用户已点「查看执行页面」，激活已派发、ACK 丢失，随后原 Run 进入 pending/0，侧栏关闭重开。原件要求隐藏查看按钮，也要求查询原 `operationId`，但未规定重开后从哪里查询、键盘焦点如何找到操作。建议在仍有安全读权的原请求详情保留独立的「查询本次打开」，并在 E03 验证重开后可键盘查回、读到原操作、零再次激活。 [运行中查看与待退役](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:21) · [原打开操作的可见状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:116)
3. **−2，启动截止之后关闭 A，已合法接纳的 Run 是否继续拟稿不唯一。** 反例是接纳与执行登记均在启动截止前完成，用户在 `approvalExpiresAt` 后、Run 自身 `deadlineAt` 前关闭 A，原分支覆盖与 B 身份均已证，拟稿尚未写入。第 250 行允许合规动作继续，第 271 行仍要求「原许可仍有效」，未明确此处是否继续比较启动截止。建议在关闭裁决中明确沿用已证接纳、Run 截止和当下动作权，写明用户看到的继续或停止状态。E13 配对验证仅跨启动截止时恰一 Fill、跨 Run 截止或硬撤权时零 Fill。 [准入与执行的期限](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:250) · [A 关闭后的继续条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:271)
4. **−2，未接纳的到期卡缺少可验收的终态回执可读窗口。** 反例是用户从未批准，原卡跨过 `expiresAt`，随即关闭并在同一原窗重开。E15 要查「审阅已到期 · 未运行」及仍获准的原引用，但 T5 只给已接纳项定义安全状态硬截止，未接纳项仅走实时读权。规约无法判定重开应看到终态回执还是「此请求已不可查询」。建议明确未接纳终态安全行的原窗权限及绝对截止，并在 E15 验证截止前同窗重开、截止后收回、错窗拒绝，四项业务增量均为零。 [未审批到期的用户行为](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:34) · [安全状态期限与未接纳行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:396)

### 实施与验证阻塞

- **共同就绪与两条新入口 · ④、Ego／网络 owner。** 同包更新记录已读回 0.2.3 generation 6、`ready`。现场记录仍显示磁盘与侧栏／Worker revision 不同，A/B Content 实际 revision、Ego 官网连通及登录待核。两条新入口均缺同候选原 Request／Run／Result、原 B、一次释放及最终 `sealed` 清理回执。A 起始提交还需当次明确授权。 [安装原始读回](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/task-same-package-rebind-readback-2.0.7.json) · [现场与六段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:429)
- **窗口和原 B · ①、④、原观察器 owner。** 缺同候选 E01W／E11 的无暂停回环和 Chrome／AX 三切点，E03 缺原 B 持槽阶段的真实操作，官网 E11 缺同版本 Ego 隔离迟到对照及同标题标签下的人工辨认回执。 [窗口实载规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:128)
- **授权、派发与退役 · ②／③、原 provider／可信侧栏／Authority／Broker／RunHost owner、④。** 生产 provider 的提交因果、当前分支及权威围栏未证，真实「仅本次」入口尚未接通。E09／E13／E15 仍缺原 Broker 接手、丢 ACK、关闭双序、在途撤权最后动作和原槽一次退役的同键回执。 [授权和退役证据状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:435)
- **历史与收回 · ②／③、原 Authority／观察器 owner、④。** 定向正文截止和单项读回已有 Node 证据。E12／E16 仍缺持久归属、各读取出口统一投影、合法 close-only、机器结账，以及待审与历史两个区域的实际呈现、AX、焦点和安全行收回。 [持久结果与交付证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:452)

R18 产品评审在此结束。四项设计缺口应在后继固定候选中复评。冻结仍需同候选关闭实载阻塞并交齐两条新入口回执。

---

## Browser／Controller 架构 · Copernicus

评审 ID `01a23a43-31be-7910-a43a-13f9190a3be2`。

## Browser／Controller 架构盲评 · 93/100

R18 未达本角色的 95 分设计门槛。它把接纳、执行登记、浏览器派发、页面实际动作和一次释放交给原平台各自裁决，也为丢回执定义了同键对账路径。主要扣分在两个跨边界时序：有效接纳后的切轮如何影响下一动作，以及共享 Offscreen 的普通关闭如何纳入耐久围栏。[R18 接纳与退役合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:263)

原件逐段读完，共 460 行、148,020 字节。复算 SHA-256 为 `2fa47927d504346798dd4ae97c7c5d18c044cbbef1b21b6ff6b34742c03b57d5`。两条固定拟稿向量的首尾空格与空行、A 模板唯一占位符、预期围栏与 Web Flow 向量的一致性，以及三个探测 URL 的摘要均已复核。本评审全程只读，浏览器、服务与测试均未启动。[受评原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 扣分 |
|---|---:|---:|
| 原平台归属 | 23/25 | 共享 Offscreen 关闭路径 −2 |
| 因果并发 | 28/30 | 有效接纳后切轮与下一动作 −2 |
| 实现合同 | 24/25 | 跨 revision 的机器结账语义 −1 |
| 原始证据闭环 | 18/20 | 迟到前台事件 −1，E03 激活锚点 −1 |
| **合计** | **93/100** | **−7** |

### 逐项扣分

1. **−2 · Offscreen 围栏覆盖了新建入口，普通关闭入口的记账规则仍不明确。** 反例是原 Cloud／计划 runner 的空闲回收已调用全局 `closeDocument()`，Worker 在收到回执前重启。若只有 Web Flow 退役路径写 `reserved`，恢复后的新建路径就没有旧意图可查。现行普通回收在共享 admission lock 内直接调用该 API，正是需要写清的入口。最小改正是由原生命周期 owner 明确列出所有全局关闭调用点，统一在调用前写耐久关闭意图，或给出等价的原生终局证明。E13 增加普通空闲关闭丢 ACK 后重启，分别取旧关闭键、旧文档终局、实际调用次数，以及 Web Flow、Cloud、计划三路的新建或接纳差量。[R18 关闭围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:314) · [原生命周期调用](/Users/shopme/Documents/workspace/opendesk-browser/src/cloud-control/runner-lifecycle.js:44)
2. **−2 · 有效接纳后，原轮权威顺序还没有接到下一动作的实际派发。** 反例是 Authority 在有效原轮内接纳，随后 A 实际切轮且仍开着，通知晚于首个 Fill 的 transport。T3 的 close-only 门此时不触发，B 仍可持连续的旧 fence，而规约要求旧来源的下一受保护动作零派发。最小改正是明确该承诺按权威切轮还是 Worker 已观测切轮裁决。若按权威切轮，原 Gate／Controller 应把可覆盖该派发边界的证明绑进原命令。若采用观测语义，该反例须走已派发或效果未知的原键对账。E13 应并列取 provider 切轮序号、原有效接纳、transport、B setter／click 和页面效果。[R18 权威围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:57) · [接纳后切轮](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:239) · [末次动作围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:259)
3. **−1 · “零跨版结账”与同键机器退役的边界未写清。** 反例是旧 revision 已保存 Result 并提交一次释放，实际应用切版后才须把这笔回执合并回原 Ledger。按归档段字面应停止跨版结账，按 S4/S6 则应恢复同键安全字段。最小改正是分别定义验收封样与原 Authority 机器结账：跨版样本失去冻结资格，原结账按可验证的同键回执继续。增加切版发生于 Result 提交后、Ledger 合并前的样本，取原 Result、`releaseCount:1`、Ledger 合并回执和零新增动作。[R18 机器结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:335) · [应用 revision 门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:439)
4. **−1 · 最终封账后的迟到更正只交接了放置事件。** 反例是同窗切换标签后返回，原 `onActivated` 越过最终解绑才送达。A、B 均未移窗，放置接手链没有明文义务接收这条足以推翻前台判定的事件。最小改正是对影响判定的活动标签与系统焦点流分别规定末序号、接手或已证尾界、同键更正。缺覆盖时标对应项 `UNOBSERVED`。负例须取真实切换、最终解绑后投递和原样本降级三份原回执。[R18 迟到对照](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:155) · [最终封账与接手](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:185)
5. **−1 · E03 缺少围绕实际激活的原生取证锚点。** 已定义的三个切点锚在入口手势、首写读回和释放。反例是 E03 的查看动作短暂切换系统焦点，首写和释放时已恢复，三个切点与一次 `tabs.update` 仍可满足。最小改正是围绕 E03 的原 `operationId` 固定激活调用前后 Chrome／AX 取样窗，加短暂失焦回返对照，并明示离散证据覆盖到哪里。原证据应包括 `barrier-ready`、实际激活调用与回执、同窗选中原 B、系统前台和退役后入口收回。[R18 E03](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:130) · [三个取证锚点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:149) · [原激活调用](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/webflow-execution-view.js:54)

### 独立实施与验证阻塞

- **生产 Web Flow 停在第 1 段。** ②与原 provider owner 须证明实际提交键到原用户轮、终结回复、分支切换代次及许可／接纳的权威覆盖。合法 close-only 另需取得覆盖关闭转换的顺序凭证。原 Gate 与可信侧栏 owner 仍须接通真实「仅本次拟稿」。隔离 provider 和现有 Node 回执各自只覆盖其用例。[生产停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:49) · [close-only 凭证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:275) · [当前接线状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:435)
- **原平台并发与历史未闭环。** 原 Broker／Authority／RunHost／Offscreen owner 仍需交付 E09/E13 的真实接手、两笔 ACK、B 首绑定、动作最后围栏、一次释放与本地解占回执。②、③和原 Authority／可信 UI owner 仍需交付 E12/E16 的两库关联、统一读取投影、清参数后的同键结账，以及真实首帧和 AX。当前历史正文路径仍从 `snapshotControllerRun` 取原结果，完整投影须跨实际出口验收。[现有历史读取](/Users/shopme/Documents/workspace/opendesk-browser/src/page-events/web-task-ingress.js:532) · [六段表未证项](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:449)
- **两条全新官网链仍待实载。** 原回执证实 0.2.3 generation 6 已 `ready`，当次更新新业务 Request／Run／Result 增量均为零。该次 Ego 官网和公网对照均报代理连接失败。④与对应 owner 仍须证同候选侧栏、Worker、A/B Content 和连接身份，跑通 E01W/E03/E11，再各交一套新 Request／Run／Result、原 B、一次释放和 `sealed` 清理回执。回环两个计划参数在现有 CLI 仍走未知参数退出路径。[同包更新及网络回执](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json:35) · [当前 CLI](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/tests/generic-product-chromium.mjs:14) · [同候选实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:454)

---

## 信任与授权 · Rawls

评审 ID `01a23a43-2db0-76b0-8b88-7e72a1e31f2d`。

**REJECT · 93/100 · R18 未达到信任与授权设计门槛**

复算 SHA-256 为 `2fa47927d504346798dd4ae97c7c5d18c044cbbef1b21b6ff6b34742c03b57d5`。原件 148,020 字节、460 行，已分段读完。35 个不同链接指向 26 个文件，目标及显式锚点均可定位。固定 A 模板解码后的 `args.prompt` 与 Web Flow 向量逐字相同。[R18 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 可信端口与来源 | 18/20 | 原窗、原文档和 provider 原轮绑定明确。旧可信审批入口的迁移验收缺一条关键反例。 |
| 许可与实际动作 | 23/25 | 原卡、参数、作用域和绝对期限绑定明确。预览租期与许可事务的交界、不同命令键下的重复 Send 各缺一条裁决。 |
| 撤权与恢复 | 20/20 | 持久撤权、MV3 回收、Worker 与 B 的在途顺序，以及未知效果分别有明确的证据要求。 |
| 所有读取面与收回 | 23/25 | 两类租期、统一投影、实际呈现和 AX 判据明确。下载与恢复包装的原生入口覆盖仍可漏测。 |
| 原项结账与封账 | 9/10 | 两库原键、槽复用、一次释放及机器最小回执完整。封账后更正与冻结资格之间缺状态转换。 |
| **合计** | **93/100** | **扣 7 分。下列实施和实载缺证独立登记。** |

### 逐项扣分与最小改正

1. **−2｜旧可信审批入口缺同请求迁移反例。** R18 给出了新待审卡的三道读者门，旧 `approve-range` 的明确反例只覆盖伪作发送。当前可信控制仍能将该动作路由为 `v2-approve-pending`。反例是让同一个 `send:false` 待审请求持有旧卡，在新版待审期间从旧可信入口提交。规约缺少对该请求和长期权限增量的明确判据。指定这个旧动作对原待审请求的拒绝回执，或要求它进入同一新读者、挑战与审批事务。E15 直接走真实旧路由，核 settings、grants、epoch、许可、handoff、Run 和 B 的差量，同时保留独立持续授权的正例。[R18 授权规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:205) · [现有可信路由](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-fixed-bridge-host.js:748)

2. **−1｜预览租期跨许可事务的裁决可能产生两种实现。** E15 覆盖到期后的旧点击及延迟落账。仍需覆盖一个不同边界：点击和挑战初验均在预览租期内，许可写入或持久读回跨过该租期，但仍早于 `approvalExpiresAt`。明确同一预览读代次的挑战在哪个原子点完成有效核销，以及跨界时原许可和 handoff 各自的期望。用同一时轴做提前、跨界配对，记录点击、核销、持久读回与派发序号。[预览重读](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:9) · [点击与许可期限](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:212)

3. **−1｜一次 Send 缺跨命令键的消费约束。** 原 commit 的一次核销可拦同 token 重传。若首个 Send 已派发但 ACK 丢失、页面还未出现新用户轮，第二个 `operationId/dispatchId` 仍可能遇到同一份有效许可和相同 composer。给原 Permit/Run/B 定义唯一逻辑 Send 消费键，将保留、派发和未知效果绑定该键。E13 用同一许可的两个不同命令键配丢 ACK，验实际点击与提交最多各一次，第二键无派发。[隔离发送许可](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:210) · [最终动作围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:258)

4. **−2｜读取面的验收矩阵缺原入口覆盖。** T5 要求统一投影，E12/E16 仍可只测可信历史与快照主行，再用一次回包抽查代表下载和恢复包装。现有 Authority 的 `downloads` 旁字段含 `downloadId`、`artifactHash`，另有独立的完成回包与恢复包装。应列出这些真实调用入口及调用身份，每个入口取仍有权、仅正文到期、全失权三种实际响应。若有可二次打开的下载引用，也须从原入口复验。保留同 pin 手动结果正例，证明隔离按归属生效。[T5 投影](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:357) · [验收样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:417) · [现有快照旁字段](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:290)

5. **−1｜迟到更正缺冻结资格的明确转换。** 原权威可以在 `sealed` 后追加放置更正。若更正在该样本已用于冻结后才到达，并证实必取区间内发生过 B 移窗，原件定义了样本降级，尚未定义候选冻结记录如何同步失效。让同原更正键撤销样本的冻结资格并使候选回到待验证，保留原清理回执。配对一次封账后、冻结后才送达的真实事件，验资格撤销及零二次清理。[封账与迟到接手](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:185)

### 独立实施与验证阻塞

- **生产来源和可信审批。** ②、provider 与可信 UI owner 尚须取得生产提交因果、终结回复和切换代次，证明权威顺序覆盖许可、有效接纳与 close-only 转换，再由④取真实端口、卡片、手势及账本回执。生产权威能力缺证时停在解析前。[六段表 1–3](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:445)
- **准入、撤权、派发和退役。** 原 Authority、Broker、Controller、RunHost 与固定 Content owner 仍须在原路径取得 IDB 双序、接纳证明、撤权恢复检查点、Fill/Send 的实际动作边界、原接手与一次释放。原件所列 Gate 等待期间撤权及 B 首导航前阻断证据属于定向 Node 环境。[六段表 3–5](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:449)
- **历史、呈现及机器结账。** ②、③、Authority 与④仍须取原持久归属和统一投影、合法 close-only、先清参数再复用槽的迟到结账，以及 E16 两处 ROI 的实际呈现、AX、焦点和缓存证据。首帧或原生排序缺证时保留 `UNOBSERVED`。[E16 原生预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:382) · [六段表 6](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:452)
- **同候选实载。** 原件记载 0.2.3 generation 6 已读回 `ready`，侧栏／Worker 应用 revision 与磁盘有差异，A、B Content、Ego 路由和官网登录仍待证。④须取得两条全新原 Request／Run／Result、原 B、一次释放及清理封账回执。这些现场状态沿用原件记录，本次评审为只读源码与规约核对。[现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:431) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:458)

**复评条件** 固定后继原件，补齐上面五项可执行裁决与反例。同候选实证、六段表及两条原始回执齐套后，才能裁决冻结。

---

## Ego UI · Einstein

评审 ID `01a23a45-ed54-7fd2-9455-a336fbb62ac6`。

**R18「Ego UI」独立盲评为 94/100，低于 95 分设计门槛。** 已复算原件 SHA-256 为 `2fa47927d504346798dd4ae97c7c5d18c044cbbef1b21b6ff6b34742c03b57d5`，逐段读完 460 行。两条拟稿向量、A 模板的唯一占位符及 Web Flow 正文映射、三个探测 URL 摘要均已静态核对。本次仅作只读评审，浏览器和服务均未操作。[R18 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 原件证据 |
|---|---:|---|
| 可信侧栏、原窗与 B 绑定 | 25/25 | 可信面板身份、原生窗口与顶层文档相互校验。已知失效零调用，调用后未知沿原操作键查回。[D-02 第 95 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:95) |
| Chrome／AX 观察时序 | 23/25 | 三个业务锚点、保守校时、200 ms 窗口和独立迟到反例完整。扣迟到焦点证据的接手缺口 2 分。[第 147 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:147) |
| 原生呈现、AX 与键盘交互 | 22/25 | 待审与历史分别验证真实呈现、AX 和焦点。扣固定 ROI 漏判 2 分、控件异步消失时的焦点缺口 1 分。[第 382 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:382) |
| 取证与复跑可执行性 | 24/25 | 回环、官网及同版本 Ego 迟到对照各有独立判据和清理回执要求。扣 A 模板终端换行未固定 1 分。[第 169 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:169) |

**逐项扣分与最小改正**

- **−2，最终解绑后的迟到焦点证据缺交接。** 反例是带可信源时刻的 AX 窗口切换事件晚于最终 `sealed` 到达，时刻落在一个已判通过的必取采样区间。原件明确了放置事件的耐久接手，焦点事件缺对应收件路径和更正规则。为 Chrome 活动状态与系统 AX 焦点分别指定接手方或可信结尾凭证，加入解绑后实际迟到的对照。无法证实受影响切点的记录完整时，该切点标 `UNOBSERVED`。[第 157 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:157) · [第 185 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:185)
- **−2，固定 ROI 可能把移出取景范围的旧正文判为已收回。** 反例是恢复首帧发生侧栏重排，旧正文绘制到原矩形外，旧 AX 节点已经删除。固定 ROI 和 AX 都能呈阴性，用户仍看得到原正文。两个 ROI 各加一例重排负对照，在同一实际呈现 token 上核对完整侧栏可见区域，或验证逐帧 ROI 覆盖正文全部可能位置。[第 388 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:388) · [第 394 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:394)
- **−1，「查看执行页面」消失后的键盘焦点未定义。** 反例是键盘用户聚焦该按钮时原槽进入 `pending/0`，按钮卸载，焦点落到页面根，在途查询入口仍在。补齐该转换的焦点落点和实际 AX 断言。有在途操作时落到同卡「查询本次打开」，其余情况落到仍受权的原引用或区域标题，并验旧 Enter 零激活。[第 21 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:21) · [第 116 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:116)
- **−1，A 提交与预期回复的末尾 LF 缺少独立字节定义。** 反例是从渲染后的代码块复制时带入闭围栏后的换行，另一方按闭围栏最后一个反引号截断，两者随即在逐字门得出不同结论。给两个比较对象各固定一份机器可读的 UTF-8 向量，显式约定末尾 LF，并加入只差末尾 LF 的反例。[第 84 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:84) · [第 93 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:93)

**独立的实施与验证阻塞**

- **现场身份与两条官网链。** 原件记录 Task 0.2.3 generation 6 已 `ready`，侧栏和 Worker 的应用 revision 仍与磁盘不同，A／B Content 同候选身份、Ego 官网连通和登录均待证。两条新链尚缺原 Request／Run／Result、原 B、一次释放及清理回执。由④在原 watcher 和网络 owner 恢复条件满足后重读。[第 431 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:431)
- **E03、E01W、E11 和 E15。** 两个回环 CLI 模式待接入，同版本 Ego 隔离迟到配对、三切点及原生计数待实取。生产 provider 围栏和可信「仅本次拟稿」仍未接通，现有侧栏源码走 `approve-range`。由原夹具、provider、可信 UI owner 接线，④取真实回执。[第 169 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:169) · [现行可信侧栏源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343)
- **E12／E16。** 完整历史权限投影、合法 close-only、真实呈现 token、恢复首帧及同目标 AX／焦点均待证。由原 Authority、可信 UI、Chromium 观察器 owner 和④分别取得原回执。连续证据或首帧无法核实时保持 `UNOBSERVED`。[第 388 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:388) · [第 452 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r18-review-candidate-20261203.zh-CN.md:452)
