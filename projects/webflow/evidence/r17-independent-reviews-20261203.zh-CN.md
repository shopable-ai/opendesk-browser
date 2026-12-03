# R17 四份独立盲评原文

固定原件 SHA-256 `db939229f74d969db96069cc6368e2f37ee7330f386a25d938c8103de070008b`。评分中的运行状态来自 R17 固定时点，更新以 [实载核验](r17-verification-20261203.zh-CN.md) 为准。

| 角色 | 原始评分 |
|---|---:|
| 产品 | 93 |
| Browser／Controller 架构 | 91 |
| 信任与授权 | 92 |
| Ego UI | 92 |

依角色收录原文。

---

## 产品 · Franklin

评审 ID `01a23a3b-2e48-78d0-969f-30cc0cdceb57`。

## Web Flow R17 产品盲评 · 93/100

**设计及验收规约未达 95 分门槛。** 扣分集中在四个用户恢复分支：找不到尚未取得引用的手动请求、资源等待跨过授权期限、交还后无法定位原草稿、历史读取临时失败后的恢复。实施和运行缺证单列，未计入设计扣分。

原件 SHA-256 复算为 `db939229f74d969db96069cc6368e2f37ee7330f386a25d938c8103de070008b`，匹配指定值。已分段完整阅读 431 行，核对两条固定正文和完整 A 模板。评审仅使用原件，未打开链接目标或启动运行环境。[R17 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md)

| 分项 | 满分 | 实得 | 判分依据 |
|---|---:|---:|---|
| 双入口操作顺序与失败恢复 | 20 | 18 | 固定输入、可信手势、重复防护和原三 ID 查回清晰。手动请求尚无可复制引用时缺恢复入口。 |
| 窗口、B 绑定与交还 | 20 | 19 | 后台拟稿、原标签交还、主动查看与未知回执区分清晰。交还后定位线索失效的恢复未闭合。 |
| 授权、派发与退役 | 25 | 23 | 预览、一次授权、取消、撤权及原动作对账详实。资源等待到期时的按钮和终态有两种读法。 |
| 历史回看与收回 | 25 | 23 | 正文与安全行分权，实际呈现、AX 和焦点有明确判据。临时读取失败后的再次进入缺合同。 |
| 原始证据与冻结判据 | 10 | 10 | 同候选、分环境、精确关联、零动作计数、一次释放和最终清理均有明确判据。 |
| **合计** | **100** | **93** | **100 − 2 − 1 − 2 − 2** |

### 扣分与最小改正

以下反例均为按规约推导的测试情形，未实跑。

| 扣分 | 原件行号与具体反例 | 最小改正与验收证据 |
|---|---|---|
| **−2** | **L15、L69–71、L282–286。** 用户点击「我的」运行，Authority 已写开始收据，侧栏在读回前关闭。用户没拿到可复制引用。同窗重开虽要求检查未决操作并保持防重，规约只明确了按已知引用查询的路径，没有指定无引用时用户从哪里看原操作，或者再次查询。 | 在同一参数区显示可操作的「查询本次开始状态」，按原参数入口绑定只读查找。E09 分别丢收据读回、让原请求迟到关联 Run、确证原键未发送。录下重开后的实际控件、查询结果、按钮状态和原账本。只有收据耐久读回才出现引用，只有原键已封且确证未启动，或原 Run 终态并已释放，才重新开放运行。[手动开始收据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:282) |
| **−1** | **L19、L96、L110–114。** Web Flow 已交还原 B，B 与干扰页同标题，用户打开侧栏时 B 所在标签组已折叠。文档规定收回旧序位并显示「重新查看」，但没有说明这是可用控件还是提示，也没有说明用户如何使原标签重新可辨认。反复刷新仍可能停在同一画面。 | 明定该控件仅重新检查原窗标签顺序。顺序仍不可判定时，提示用户先在原窗展开相关标签组，再重查。E11 录下折叠、展开后重查和原 B 选择三步，核原 window/tab/document，程序激活、替代标签和新 Run 均为零。原 B 已失效时显示对应停点。[交还后手动定位](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:114) |
| **−2** | **L31–37、L63–65、L299–308。** 新 Web Flow 请求先进入「等待资源」，获一次许可后有交接，随后抢槽失败，原尝试被确证未接纳并留下等待凭证。许可先于旧槽释放到期。L63 给出「授权已到期 · 未运行」，L306 将同一文案限定在新建围栏挡在任何派发之前，L34 则让已派发分支进入原停止或未知路径。规约缺少一处统一判定，说明哪一层已派发、何时仍能确证未运行，以及等待时当前可用按钮。 | 在原状态表补三行：未批准且尚未派发、已有许可且权威证实原尝试封闭未接纳、已派发且接纳待证。逐行固定可见动作、采用的截止和到期文案。E09/E13 对照释放先到、期限先到、迟到接纳待证，逐项读回实际卡片、原派发键、接纳处置及 Run/B 差量。只有权威确证未接纳时才显示「未运行」。[用户状态表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:25) · [后台关闭围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:301) |
| **−2** | **L13、L338–350、L355–359、L388–390。** 历史原行和正文仍获准，详情读取发生一次临时失败，侧栏与 port 仍存活。规约要求立即清 DOM、展开、缓存和 AX，并写明连接恢复时重验，但未规定这类同连接失败后的可见提示、再次查询入口，以及正文与安全行分别如何恢复。用户可能在合法期限内失去可见原引用。 | 定义同连接读取失败时的 UI。仅详情读取失败且安全行仍有有效租期时，焦点回该原引用并提供重新查询；安全行也无法验证时，收回原行并保留区域级重查入口。恢复走新的权威读取。E16 用真实侧栏对照单次详情读取失败、安全行验权失败、重查前发生撤权，记录实际画面、AX、焦点、缓存、读代次和迟到旧响应。只有新读获准才恢复内容。[历史失权与客户端恢复](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:338) |

### 实施与运行阻塞

以下状态来自固定原件的现场记录，review 未复查实时环境。

- **两条真实入口均待环境和安装就绪。** 现场记录中的 0.2.3 为 `E_BUILTIN_VERSION_UNAVAILABLE`，同包确认后的 `ready` 和安装六元组未载入原件。Ego 代理报错、官网登录未知，侧栏、Worker 及 A/B Content 同候选应用尚无完整凭证。影响「我的」官网拟稿与 Web Flow E11。接手为④、①、Task Authority／内置目录及 Ego 网络 owner。[现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:402)
- **真实 Web Flow 当前无法走完接收与一次审批。** 生产 provider 的原提交因果、分支切换代次及许可和接纳两道权威覆盖未证，可信 Side Panel 的「仅本次」也未接入。分别影响可信解析、待审零 Run、批准后恰一 Run，以及 E15 的拒绝、取消、重复、过期和换代。官网 A 提交须有当次授权。接手为②、provider／Gate／可信侧栏 owner，④取原生回执。[生产见证门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:49) · [授权回执状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:420)
- **窗口、交还与退役仍缺同候选实证。** E01W/E11 的无暂停入口、独立 E03 的指定 hold、Chrome/AX 切点与 Ego 迟到配对未闭合。E09/E13 的真实 Broker 接手、关 A 双序、最后 Fill/Send 围栏、两种 ACK 丢失和原槽解占也开放。影响原窗放置、运行中查看、交还后找回、一次释放和下一独立请求。接手为④、①、原观察器及 Broker／Authority／Controller／RunHost／Offscreen owner。[回环入口状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:159) · [准入至交付](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:421)
- **E12/E16 的历史权限与真实收回仍待证明。** 缺持久归属、各出口同一权限投影、清参数后的机器结账、有序 port 与租期，以及两个 ROI 的实际首帧、AX 和焦点。影响原窗 close-only、错窗／同 URL 新文档拒绝、状态截止和正文收回。首帧覆盖缺证时保留 `UNOBSERVED`。接手为②、③、原 Authority／可信 UI／观察器 owner 与④。[历史样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:388) · [实际呈现门](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:355)

两条全新官网链均缺原 Request／Run／Result、同一原 B、一次释放和最终清理回执。**R17 保持未冻结。** 产品复评以另行固定的后继原件为准，运行阻塞须由同候选原始证据关闭。[冻结与结账条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:425)

---

## Browser／Controller 架构 · Carver

评审 ID `01a23a3b-327d-7890-a78b-0bad1a210983`。

**Browser／Controller 架构盲评 91／100，低于 95 分冻结门槛。** R17 原件复算 SHA-256 为 `db939229f74d969db96069cc6368e2f37ee7330f386a25d938c8103de070008b`，与指定值一致。已完整阅读 431 行，共 138,167 字节。评分只计设计和验收规约缺口，运行与验证阻塞单列。[R17 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:1)

| 分项 | 得分 | 扣分 |
|---|---:|---:|
| 原有运行时归属与接线 | 22／25 | −3 |
| 因果与并发事件顺序 | 23／25 | −2 |
| 实现合同可执行性 | 23／25 | −2 |
| 验收与证据闭环 | 23／25 | −2 |
| **合计** | **91／100** | **−9** |

## 扣分与最小修订

1. **−3 · 统一历史投影漏列 `finishControllerRun` 的返回路径。** 原件第 318、332、334、388 行规定机器结账和产品读取的边界，验收主要枚举快照、历史及旁字段。现有 Authority 在快照中找到同一 Result ID 后返回原始 `answer`，RunHost 再把 `settled.result` 交给调用方。反例是正文已到期、安全状态仍可读，快照中的安全 Result ID 使存在性检查通过，首次 finish 响应仍可能携带 `valueWire`。这是按现有返回形状推演的反例，尚无实测。最小修订是在原 Authority 明定 V2 finish 及其恢复路径的最小结账回执，正文经受权历史单项展开；保留手动调用的原返回合同。验收在正文截止后各走一次正常 finish 与丢 ACK 恢复，检查实际返回字段、同 Result 和一次释放，再对照原手动结果可读。[R17 第 318 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:318) · [第 332 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:332) · [Authority finish](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2142) · [RunHost 返回](/Users/shopme/Documents/workspace/opendesk-browser/src/run-host.js:202)
2. **−2 · T3 的关闭先行判据混用了两笔事务。** 第 255 行要求关闭先行时 Run／槽／B 增量为零；第 258、324 行又要求执行登记回滚时保留原 Run。具体反例是接纳已提交、B 已首绑、执行登记已发写入，随后收到 A 关闭并取得登记事务 `onabort`。此时正确证据包含既有 Run 和 B。最小修订是拆成「接纳先被关闭拦截」与「接纳已生效、登记被关闭拦截」两行，并把第 256 行的 `none` 明写为 `returnMode:none`，另核原许可。验收分别保存两笔事务的 ID、原生终局、关闭监听顺序及各自基线差量；登记回滚例查同 Run／Result、零 Worker／首命令和一次退役释放。[R17 第 251 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:251) · [第 255 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:255) · [第 324 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:324)
3. **−2 · 隔离 Send 的结账效果未纳入冻结证明。** 第 198、247 行要求独立 Send 许可、实际提交及同 Run 持久 Result；第 318 行将 Web Flow 的机器结账效果写为 `send:false/returnMode:none`。反例是隔离 `send:true` 已完成，撤权先清参数，重启后槽已复用，结账只能读冻结证明。此时拟稿字面值会拒绝合法旧项，或错误记录其效果。最小修订是在原接纳事务将经核 `draft`／隔离 `send` 效果写入同一证明，并明确官网主链只接受 `draft`。验收让隔离 Send 经历先清参数、重启和槽复用，核同 Result、一次释放及零补 Send；拟稿证明错配 Send 样本须拒绝。[R17 第 198 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:198) · [第 247 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:247) · [第 318 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:318)
4. **−2 · 最终解绑后的迟到放置事件缺可执行接手协议。** 第 106、175 行要求最终结账后仍按原键追加更正，同时要求解绑本例订阅，未指定哪条权威订阅继续接收、如何保留样本关联。反例是 B 在必取区间内移出又移回，原事件在观察器解除后才投递，首尾点读一致。最小修订是在原 Browser Worker 的放置权威上明确接手收据，绑定原样本、窗口／文档、观察代次和更正键；接手或投递顺序缺证时，受影响切点保留 `UNOBSERVED`。验收让真实事件越过解绑边界，核同一封账记录被追加更正；顺序不可证的配对例须留下缺证。[R17 第 104 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:104) · [第 106 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:106) · [第 175 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:175)

## 实施与验证阻塞

| 当前缺证 | 受影响场景与接手方 |
|---|---|
| 同候选侧栏、Worker、A／B Content 实际 revision；0.2.3 `ready` 与六元组；Ego 官网路径和登录 | 两条真实入口。④核应用与原生环境，①及 Task Authority 核安装，Ego／网络 owner 核原路径。[R17 第 402 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:402) · [第 410 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:410) |
| 生产 provider 的原提交因果、权威分支代次及跨许可和接纳的覆盖；可信一次审批接线和实际 A 提交授权回执 | E15 生产链先停解析前；具备见证后，仍须原可信卡和当次手势。②与原 provider／Gate／侧栏 owner 接线，④取证。[R17 第 49 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:49) · [第 406 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:406) |
| 真实 Broker 双序、IDB 原生终局、两类 ACK、最后动作围栏、原 Offscreen 退役和本地解占；全局关闭意图缺受支持的解除证明 | E09／E13、close-only 及新独立请求继续。原 Authority／Broker／Controller／RunHost／Offscreen owner 实施并核原账本，④取原生回执。[R17 第 297 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:297) · [第 420 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:420) |
| 回环专用模式、Chrome／AX 切点和 Ego 同链迟到配对；统一历史投影、租期及两个 ROI 的实际呈现首帧；两条全新三 ID、原 B、一次释放和清理 | E01W／E03／E11、E12／E16 与最终冻结。原夹具、历史和观察器 owner 各补所管回执，④串行核真实入口。[R17 第 159 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:159) · [第 361 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:361) · [第 423 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:423) |

当前结论为**未冻结**。现场状态取自固定原件，未重新核验。本轮仅复算、通读原件并只读核对其链接源码。

---

## 信任与授权 · Harvey

评审 ID `01a23a3e-3cfe-7d71-8871-e5dec5f6589b`。

**REJECT · 信任与授权 92/100**

**依据**　已复算 SHA-256，与指定的 `db939229f74d969db96069cc6368e2f37ee7330f386a25d938c8103de070008b` 一致，并分段完整读完 431 行。三处设计缺口集中在 `close-only` 转换、完成回包和 Authority 明文清理。未实载事项单列，未计入扣分。[R17 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 评定依据 |
|---|---:|---|
| 可信端口与手势 | 20/20 | 披露、签发和核销复用同一读者谓词。原文档、原卡、读代次、点击时间和挑战均有绑定，也有错窗、合成事件和旧挑战对照。 |
| 许可、准入与失权围栏 | 27/30 | 许可期限贯穿 claim 到有效接纳，Worker 派发与 B 实际动作分别取证。`close-only` 转换缺接纳后的原轮定序。 |
| 撤回后各读取面 | 27/30 | 安全行与正文分别租赁，有序投递、失联和实际画面／AX 判据明确。完成 RPC 的实际回包缺专门投影与验收。 |
| 内部结账与清理 | 18/20 | 原键、不可变释放回执、槽复用及幂等恢复有明确判据。Authority 执行参数副本的保留和清理边界未定义。 |
| **合计** | **92/100** | **20 + 27 + 27 + 18** |

### 三处扣分与最小改正

1. **`close-only` 转换的原轮顺序缺证，扣 3 分。** 第 53 行的 provider 凭证覆盖许可与有效接纳。第 225–226、251–258、330、336 行随后以原执行登记、A 关闭与历史授权裁决 `close-only`，但没有指定谁证明**接纳以后、A 关闭以前**的原轮顺序。反例是有效接纳后，A 已切轮，通知被延迟。执行登记读回后 A 关闭，Worker 先看到关闭。两个 IDB 事务与关闭的顺序都成立，仍可能把先失效的原轮视为正常关闭。最小改正是在开启 `close-only` 前，要求 provider 权威顺序覆盖至关闭转换，并证明没有先行切轮。缺证时封后续动作与产品回看，原机器结账继续。E13/E12 应配对「切轮先于关闭、通知后到」和「原轮有效至关闭」，附 provider 顺序、执行登记回执、关闭回执、下一动作计数和同窗查询结果。[R17 第 53 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:53) · [第 225 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:225) · [第 251 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:251) · [第 330 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:330)

2. **读取白名单未落实到 `finishControllerRun` 的返回值，扣 3 分。** 第 318、332–334、386–388 行要求机器结账留在内部，并列出快照、历史、下载和诊断。现有完成 RPC 在落盘后用快照验证 `resultId`，随后返回原始 `answer`。执行者即使按计划完成快照投影，仍可能在完成响应中绕过它。具体反例是失权后原 Result 已持久，当前读者只剩安全行权，完成 RPC 中的 `resultId` 检查仍可能通过并回出原始结果。最小改正是写明 Web Flow 的完成回包只提供原内部结账所需的最小回执，产品详情继续从受权单项读取。E13/E16 在持久化后、回包前撤权，分别抓完成 RPC、快照、历史及下载旁字段的实际载荷，证无正文或失权标识、原 Result 仍在、释放一次，同 pin 手动结果仍按自身权限可读。[R17 第 318 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:318) · [第 332 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:332) · [第 386 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:386) · [现有完成回包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2142)

3. **清理规约只明确清 Ledger，Authority 的执行参数副本缺终态，扣 2 分。** 第 378 行把在途材料交给 S4/S6，第 318–320 行规定结账摘要及迟到结账，却未明确谁收回 Authority Run 中现有的 `paramsWire`、何时停止读取，以及重启如何证明清理完成。反例是接纳后、启动载荷交付前发生硬撤权并重启。Ledger 已清，检查也可通过，但 Authority Run 仍可能留有精确 prompt，并存在启动载荷的原读取路径。最小改正是明确该副本的唯一受权消费者和可用期。硬撤权立即封启动读取，执行不再需要时按原键清除副本。正文到期后若原 Run 仍有合法动作，只允许原执行路径使用必要参数，并规定终止时的清除回执。E13/E16 应覆盖撤权后重启、正文到期但运行仍合法、槽复用后迟到结账，分别核两个存储的字段、旧启动零读取和同 Result 一次释放。[R17 第 318 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:318) · [第 378 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:378) · [Authority 持久副本](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1595) · [启动载荷](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1666)

### 实施与纯运行阻塞

- **实施及同候选验证。** 生产 provider 的提交收据、分支代次及许可／接纳覆盖未实证，影响官网 Web Flow 解析和两类许可。真实 `SIDE_PANEL` 接线、手势与有序端口未实证，影响 E15 与 E16。真实 Broker／Authority 的撤权在途、关闭双序、退役和本地解占仍缺回执，影响 E09/E13。全出口历史权限、机器结账恢复及待审／历史的实际首帧和 AX 仍缺证，影响 E12/E16。现有 Node 回执仅按原件所列用例计入证据。[R17 第 406 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:406) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:416)
- **纯运行。** 固定候选的侧栏、Worker、A/B Content 应用代次尚缺齐套读回，影响两条主链的归档。0.2.3 的记录停点为 `E_BUILTIN_VERSION_UNAVAILABLE`，同包确认后的 `ready` 和安装六元组待④取证。Ego 路由与官网登录未获新回执，阻塞两条官网主链。官网 A 起始提交仍须当次明确授权。隔离观察链的原生呈现与 AX 能力也待预检，影响 E16 取证。两条新官网 Request／Run／Result、原 B、一次释放和清理回执均未齐。[R17 第 402 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:402) · [第 412 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:412) · [第 425 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:425)

设计复评以另行固定的后继原件为准。三个反例都应有唯一裁决和可核的原回执要求。冻结仍取决于同候选补齐上述实载证据。

---

## Ego UI · Faraday

评审 ID `01a23a3b-36d3-77d1-90c1-4631d42d94da`。

**R17「Ego UI」独立盲评为 92/100，低于 95 分设计门槛。** 已复算 SHA-256 并读完原件全部 431 行。两条固定输入的空白、A 模板预期围栏与 Web Flow 正文的一致性，以及三个回环探测 URL 的哈希均通过静态核对。本评审只依据该固定原件，未操作浏览器或服务，未修改文件。 [R17 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md)

`db939229f74d969db96069cc6368e2f37ee7330f386a25d938c8103de070008b`

| 分项 | 得分 | 扣分 |
|---|---:|---:|
| Ego 窗口、活动标签、系统前台与 B 交还 | 26/28 | 2 |
| 侧栏审批辨识与键盘可达性 | 20/23 | 3 |
| 收回、实际呈现与 AX | 24/25 | 1 |
| 回环和官网取证、迟到对照与结账 | 22/24 | 2 |
| **合计** | **92/100** | **8** |

### 扣分及最小补正

以下反例均为按规约推演的场景。

1. **−2，三个 200 ms 窗口缺少无暂停采集方式（第 128–145、153 行）。** 如果批准点击后才触发跨进程读窗，两个读数即使彼此只差 30 ms，也都落在点击之后。若观察端等侧栏出现「资源已释放」再读取，同样可能错过原释放提交后的窗口。原件给出了正确的判废规则，仍需指定①如何保留并选取点击前读数，以及②③如何从原关联回执取得候选读数。最小补正是固定预检采样或受信触发方式、锚点到样本的关联字段和超界处置。验收提交一条无暂停链的三个原锚点、Chrome／AX 各自校准区间和原窗／标签身份，再以同一采集链证明整体早采、晚采均为 `UNOBSERVED`。 [原件第 143 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:143)
2. **−2，审批卡缺少效果和期限的可访问关联判据（第 7–9、17、200、217 行）。** 页面可同时通过视觉文案、正文复制和可信键盘批准，辅助技术聚焦批准按钮时却只读出「仅本次拟稿」，无法从卡片结构判明 B 不发、A 不回填、本次目标和两个期限的区别。最小补正是明确卡片和预览的 AX 名称、关系、展开及禁用状态，并要求两个期限各自可辨。验收用真实侧栏 AX 树及键盘路径，证明批准前能核对效果、目标、期限和原卡，随后关联同一原挑战与许可。 [原件第 200 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:200)
3. **−1，待审预览到期后的纯键盘恢复缺少闭环（第 9、344、352–355 行）。** 旧批准控件正持焦时租期到点，正文和挑战均正确收回，焦点也可以落到原引用，但键盘用户仍可能找不到同卡的「重新查看本次拟稿」。现有对照可以分别证明旧点击被拒和鼠标重读成功。最小补正是固定从收回后的焦点到同卡重读入口、再到新批准控件的键盘顺序。验收在原批准控件持焦时让租期到点，逐步读回实际焦点及 AX 状态，证明旧按键零许可、重读换代后恰一许可。 [原件第 9 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:9)
4. **−1，E16 的帧能力预检缺少并列的原生 AX 能力预检（第 355–365 行）。** 呈现反馈可以完整，AX 查询却可能命中同 PID 下的旧面板子树，或只采到晚于 100 ms 的更新。最小补正是固定实际 AX 查询入口、原窗口与侧栏文档对应、快照和焦点的取时规则，以及目标不明时的判定。验收在两个 ROI 分别提交带校准区间的目标 AX 树及实际焦点回执，并证明旧面板、错窗和迟到采样无法通过。 [原件第 361 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:361)
5. **−1，同版本 Ego 迟到配对的隔离缺少可核的环境凭证（第 149–151、171、427 行）。** 如果两个 TaskSpace 共用同一 Profile 或事件桥实例，仅凭空间标签区分，向隔离接收端注入的迟到事件仍可能影响官网观察。原件已列出等效性比较项，最小补正是同时固定隔离实例及其生效范围，并证明注入只能命中该实例。验收提交配对环境的实际身份、目标和通道绑定，以及隔离发生延迟而官网观察链未受注入的原回执。 [原件第 151 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:151)
6. **−1，最终 `sealed` 后迟到更正缺少可执行的交接验收（第 106、175、184 行）。** 原件指定原放置权威追加更正，但如果本例解绑并关闭 B 后才收到旧移窗事件，仍需证明哪一端保有旧身份绑定并能命中已归档样本。最小补正是固定 `sealed` 后接手的原观察端、保留的关联键及更正规则。验收在最终解绑回执之后交付真实迟到事件，证明同一样本追加更正，必取区间失效时降级，清理仍只执行一次。 [原件第 175 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:175)

### 实施与实载阻塞，未计入扣分

| 原件记载的停点或缺证 | 受影响场景与恢复凭证 |
|---|---|
| Task 0.2.3 上次为 `E_BUILTIN_VERSION_UNAVAILABLE`。侧栏、Worker、A/B Content 缺同候选应用回执。Ego 官网和公网对照上次均代理失败，官网登录未证。 | 两条官网主链。④与原 owner 读回同包更新、六元组、`ready`、各运行面实际 revision、原 Ego 路由及登录。原件的上次观察不足以判定当前状态。 |
| 生产 provider 的原提交因果、当前分支和终结证明未实载，可信「仅本次」未接通。 | 官网 E11、E15 及 E13 相关分支。在 provider 缺证时停于解析前，持续批准卡不能作为一次审批正例。由②、原 provider／可信 UI owner 和④补实际回执。 |
| 回环双 CLI 模式仍待接通，E03 的指定 hold、Chrome／AX 三切点和同版 Ego 迟到配对均无同候选回执。 | E01W、回环 E11、E03 及官网 E11 的迟到门。由④与夹具／观察器 owner 补齐对应环境原回执。连续前台和连续放置仍为 `UNOBSERVED`。 |
| 原生 Broker 接手／退役、历史权限投影、有序 port／客户端租期及 E16 实际呈现与 AX 仍开放。 | E09/E13 的真实待退役和一次释放、E12 的原引用与合法 close-only、E16 的已展开两处及未展开安全行。由原 Authority／Broker／RunHost、②、③及④各取实际回执。 |
| 两条全新官网链均无原 Request／Run／Result、原 B、一次释放和清理结账的完整回执。 | 「我的」拟稿与官网 Web Flow 各自独立取证。④联读原三 ID、原 B 和释放处置，核末受理序号、清理及解绑后再记 `sealed`。 |

现场与实施状态依据原件第 402–429 行。设计分和同候选实载均未达冻结条件。 [现场与六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r17-review-candidate-20261203.zh-CN.md:402)
