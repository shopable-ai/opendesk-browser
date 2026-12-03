# Web Flow R21 独立盲评原文

固定原件 SHA-256 为 416ebdda192a7fddd8fb17f643566ac5647750de531eb5478161f10d45ec52db。按产品、架构、信任与授权、Ego UI 顺序为 94／94／93／94，R21 未冻结。

## 产品

## Web Flow R21 · 独立产品盲评

**94/100，距设计门槛差 1 分。** 已复算原件 SHA-256 为 `416ebdda192a7fddd8fb17f643566ac5647750de531eb5478161f10d45ec52db`，174,693 字节，分段通读全部 556 行。评分权重由本次独立评审设定。实施和实载缺口另列，未计入设计扣分。评审仅使用该原件，未启动浏览器或服务。 [R21 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:1)

| 产品分项 | 得分 | 评分依据 |
|---|---:|---|
| 双入口操作与知情审阅 | 19/20 | 固定向量、全文和空白预览、B 目标、一次批准和效果说明均可验。官网提交前的用户恢复覆盖有缺口。 |
| 双入口失败恢复 | 23/25 | 手动开始收据、同窗重查、未知只读及防重均有反例。等待资格跨后台关闭围栏时，存在两种可读出的恢复结果。 |
| 窗口、草稿与交还 | 20/20 | 覆盖原窗原 B、空 composer、逐字读回、零副作用、交还后编辑保留及同标题人工找回。离散证据与连续主张分别裁决。 |
| 授权、派发与退役 | 17/20 | 许可、交接、接纳、执行和释放有独立回执。终态原因的可读范围和卡片退出后的键盘路径仍需补齐。 |
| 历史查回与内容收回 | 15/15 | 按引用查原 Result、原窗 close-only、正文和安全行分期、手动结果独立权限，以及实际呈现和 AX 均有正反判据。 |
| **合计** | **94/100** | **19 + 23 + 20 + 17 + 15** |

### 逐项扣分

1. **−2｜后台恢复后，同一合法等待请求可能继续，也可能被永久留在等待区。** 一个 Web Flow 请求已批准，首个派发尝试因争槽而被权威封闭，确证零接纳、零 B、零执行，并取得一次继承凭证。旧 Offscreen 随后进入关闭待确认，最终在许可期内解除围栏。第 83 行允许同一请求消费凭证继续，第 397 行只允许「从未派发」的请求接续，且未说明该条件按请求还是按尝试计算。**最小改正**为写明两条规则的优先级，并增加跨两道围栏的组合验收。许可有效且旧尝试确证封闭时，同一请求恰一后继尝试、恰一 Run。先到期或接纳仍未知时，零后继尝试，保留对应的到期或查询状态。 [等待继承凭证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:83) · [后台恢复规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:397)

2. **−2｜承诺可查看停止原因，终态投影却没有足够字段。** 许可到期且权威确证零派发后，用户在原窗重开侧栏，仍处于终态安全读取期。第 23 行为「批准已失效 · 未派发」提供查看原因，第 486 行只允许原引用、终态标签及到期时刻。若原请求先到期与更早权威许可截止都映射同一标签，验收无法判断同窗重开后原因控件应该显示什么。**最小改正**为给每个允许查看的终态固定安全原因码及相应文案，由同一短租期控制。加验两个截止来源在原卡及重开后的原因、焦点和截止后收回。 [用户回执](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:23) · [未接纳终态投影](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:486)

3. **−1｜官网提交前的失联网和未登录缺用户可执行的恢复判据。** 现有「重新检查」样本以已连通且已登录为底。Ego 路由失败或登录态失效时，原件交代了④和网络 owner 的排查顺序，但未规定用户在「当前任务」看到什么、如何重查，以及何时能重新走独立的提交授权。**最小改正**为补两个入口状态及键盘可达的恢复动作，分别验恢复路由、用户完成登录后重查能回到就绪检查，且全过程零 A 提交、Request 和 Run。 [提交前就绪判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:57) · [现场路由和登录停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:527)

4. **−1｜用户触发拒绝或取消后，原按钮退出时的焦点落点未闭合。** 键盘用户在原卡点「取消本次授权」，持久回执到达，按钮随状态退出，原安全引用仍可读。E15 核对取消和零派发，通用合同覆盖正文或安全读权被收回，但没有约定这次操作后焦点落到哪里。**最小改正**为规定拒绝和取消后，焦点落在同卡仍受权的原引用或下一项合法操作；整行收回时落区域标题。以实际 AX、下一次 Tab 和旧 Enter 零重复动作验收。 [拒绝与取消状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:43) · [E15 取消验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:295) · [现有焦点规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:449)

### 实施与验证阻塞

| 阻塞 | 接手人及关闭条件 |
|---|---|
| **同候选运行身份与两条官网入口** | 构建和开发服务 owner 恢复唯一 writer，Ego／网络 owner 恢复原路由，④重查登录、Task `ready`、侧栏、Worker 和实际 A/B Content revision。两条新入口各取得六元组、原 Request／Run／Result、同一原 B、一次释放和最终清理回执。原件报告 0.2.3 generation 6 曾读到 `ready`，随后现场记录的原生侧栏及 A/B Content 仍未观测。 [现场记录](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:525) · [最新停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:529) |
| **窗口与交还 UI** | ④与夹具、观察器 owner 接通 E01W/E11、独立 E03 及同版本 Ego 迟到对照。交付实际同刻 Chrome／AX 锚点、零程序激活和副作用计数、原 B 交还及用户查回。原件记载两条计划 CLI 当前退出 2。 [计划入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:209) · [执行与交付缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:547) |
| **授权、派发与退役 UI** | ②与 provider、Gate、可信侧栏及原 Authority/Broker/RunHost owner 接通生产原轮见证和真实「仅本次」按钮。③、④补 E09/E13/E15 的真实手势、到期和撤权、关闭与丢 ACK、同键接手、一次释放及独立新请求恢复。 [当前实现状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:531) · [授权与准入缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:545) |
| **历史与内容收回 UI** | ②及原 Authority owner 补统一读权投影与机器结账，③及可信 UI owner 补有序读代次、短租期与收回，④及原生观察器 owner 补 E12/E16 同窗 close-only 和两个区的真实呈现、AX、焦点及读屏证据。候选目前只登记了正文硬截止及按原项读回的定向证据。 [两区原生验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:464) · [历史与收尾缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:548) |

### Open Questions

- [ ] 后台关闭围栏解除时，持有合法继承凭证、旧派发尝试已经权威封闭的原请求是否仍可接续？ — 该决策决定同一用户操作是继续等待一次结果，还是停在不可自行恢复的等待状态。
- [ ] 哪些未接纳终态继续提供「查看原因」，分别允许披露哪个安全原因码？ — 原卡和同窗重开的控件、文案、读权截止需要同一条可验合同。


## Browser／Controller 架构

## R21 Browser／Controller 架构盲评：94／100

已复算指定原件，共 556 行、174,693 字节，SHA-256 为 `416ebdda192a7fddd8fb17f643566ac5647750de531eb5478161f10d45ec52db`。本角色距 95 分门槛差 1 分。评分依据为完整 R21 原件和下列现行源码，核验方式为只读。 [R21 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:1)

| 分项 | 得分 | 裁决 |
|---|---:|---|
| 原平台归属 | 25／25 | 原 Gate 管许可，Broker／Authority 管接纳，Controller 管实际派发，RunHost／Offscreen 管执行与退役。机器结账沿原内部权限，产品读取沿 Authority 投影。 |
| 因果并发 | 23／25 | 原轮、接纳、执行登记和退役各有裁决点。Offscreen 新建回执未知时缺恢复合同，扣 2 分。 |
| 实现合同 | 23／25 | 原键、发送资格和安装身份定义明确。「我的」可信点击所见参数缺持久绑定至实际 start，扣 2 分。 |
| 原始证据闭环 | 23／25 | 已拆分派发、实际动作、效果和释放。运行中查看的回执状态缺分界，扣 1 分。零动作计数缺无关联键反例，扣 1 分。 |
| **合计** | **94／100** | **25 + 23 + 23 + 23** |

### 扣分与最小改正

1. **−2｜Offscreen 新建调用跨 Worker 回收，缺同键裁决。** R21 规定了全局关闭未知时的围栏，现有 owner 在清单为空时直接调用 `createDocument`。反例是首次创建已提交、ACK 未达、Worker 回收，后继首次查询仍为空，计划入口再次创建。现合同无法裁决旧调用是否仍在途，也无法证明后来出现的文档应归哪次创建。由原生命周期 owner 在同一锁内持久记录新建意图和派发资格。已保留资格而结果未知时，只查原调用与文档注册，直到有正向接手或权威终局。E13 要保留两代 Worker、原创建键、实际 API 调用计数、文档注册和新请求接纳差量。 [R21 新建围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:390) · [现有创建入口](/Users/shopme/Documents/workspace/opendesk-browser/src/cloud-control/runner-lifecycle.js:34)

2. **−2｜「我的」开始收据缺点击参数到实际派发的可校验绑定。** 规约要求首击固定参数，但 `prepared` 收据列出的绑定只有手势、窗口、安装和期限。Broker 对实际收到的 start 取摘要时，已无法单凭这份收据判定参数是否等于点击时的值。反例是收据待读回期间，调用误取重渲染后的表单值，沿同 requestId、同安装和期限派发。最小改正是在原 `prepared` 事务内绑定冻结 `paramsWire` 的内部承诺，在授予发送资格和 Authority 接纳时复核。E09 用同键替换正文，取原点击、收据、参数比较结果以及零 start 派发、零 Run、零 B 的回执。 [R21 首击冻结](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:91) · [开始收据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:371) · [现行参数传入](/Users/shopme/Documents/workspace/opendesk-browser/src/ui/task-workbench.js:1442)

3. **−1｜运行中查看缺可恢复的派发前后状态分界。** R21 要求退役及重开后按原 `operationId` 查询。当前 Gate 在实际激活前就写 `dispatched-unknown`，记录只有 `runId`、时间和状态。反例是写入后退役，最终同步检查确证零调用，随后侧栏关闭。重开需要区分这次确证零调用与真正调用后丢 ACK。沿原 Ledger 耐久绑定 `operationId`、目标和槽代次，区分发送资格已保留、确证未派发、已派发及终态。崩溃窗口缺证时保持未知。E03 对照最后检查拒绝和调用后丢 ACK，两例均在重开后读同键、核实际调用差量。 [R21 重开查询](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:146) · [现行预留记录](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:909) · [实际激活边界](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/webflow-execution-view.js:54)

4. **−1｜零调用缺原键掉链的计数反例。** 计数条款要求按 Run／operation 和末受理序号关联。若原可信路径对已活动标签多发一次激活，而且漏带本例 operationId，只按业务 journal 聚合就可能得到零，画面也不变。先在本例已认证的调用端与目标范围内对实际调用计数，再做原键归因。增加一条漏键负例，有实际调用即判零调用门失败，观测断流则留 `UNOBSERVED`。保留调用端、目标和末序号即可。 [R21 派发计数](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:205) · [收尾对账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:227)

### 独立实施／验证阻塞

- **入口与候选身份。** 最新现场记录中唯一 watcher 已退出，实际侧栏和 A／B Content 的同候选应用、Ego 路由及官网登录待证。恢复原开发链后，由④读回实际 revision、安装六元组及两条全新入口的原 Request／Run／Result、原 B、一次释放和清理终态。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:525) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:554)
- **生产准入与原生执行。** ②和原 provider owner 须证明真实提交因果、分支切换代次及跨许可、接纳、最终动作和 close-only 的权威顺序。原 Gate／Broker／Authority／RunHost owner 须接通并实证可信一次审批、真实 dispatcher 接手、原生 IDB 双事务、最后派发、退役及恢复。缺生产 provider 能力时，Web Flow 停在第 1 段。 [生产权威围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:67) · [六段当前证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:543)
- **窗口与历史证据。** ④和原观察器 owner 须取 E01W／E03／E11 的同刻 Chrome／AX、迟到及末序号证据。原 Authority、②、③和可信 UI owner 须取 E12／E16 的统一读权限、两库恢复、真实首帧／AX 和失权收回。缺实际覆盖的判据保持 `UNOBSERVED`。 [窗口判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:201) · [历史实载](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:507)


## 信任与授权

**REJECT｜93/100 · Web Flow R21 信任与授权盲评**

已复算 SHA-256 `416ebdda192a7fddd8fb17f643566ac5647750de531eb5478161f10d45ec52db`，与指定值一致。已分段完整读完 556 行。评分仅依据 R21 的设计和验收规约，实施与实载缺证单列。评审全程只读，未启动浏览器或服务。 [R21 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 裁决 |
|---|---:|---|
| 可信端口与读者身份 | 15/15 | 真实 SIDE_PANEL、原窗及文档身份、可信手势和挑战绑定均有正反例。 |
| 许可与一次性派发 | 20/20 | 许可、交接、送达和接纳分别取证，长期授权零写及旧键零补派可验。 |
| 撤权与恢复 | 18/20 | 恢复检查点和在途动作裁决明确。有效接纳证明缺少事务内撤权次序。 |
| 所有读取面与收回 | 25/30 | 有序端口、双租期、实际呈现和 AX 判据完整。历史续签与下载边界仍有缺口。 |
| 机器结账与一次释放 | 15/15 | 原接手资格、冻结证明、槽复用和一次释放有明确裁决及反例。 |
| **合计** | **93/100** | **低于 95 分门槛。** |

### 逐项扣分

1. **−2｜硬撤权与有效接纳的事务次序缺失。** 第 297–304 行规定了接纳写前核验，以及原 `oncomplete` 的期限和 provider 覆盖。第 306–312 行要求撤权立即关门，但没有明确规定硬撤权先于接纳终局时，如何拒写有效接纳证明。反例是原 IDB 事务已发出 Run/slot 写入，站点权限撤回先被可信权威确认，随后事务在期限内 `oncomplete`，原轮也未切换。按现有文字，执行门可以被封，物理提交能否被误记为有效接纳仍需执行者猜测。最小改正是让有效接纳证明同时消费原撤权围栏的有序凭证，覆盖到 `oncomplete` 及证明落盘。撤权先赢则中止仍活跃的原事务。无法中止或无法定序时，只保留原物理行和机器退役，零有效接纳、历史资格、B 和 Worker。E13 增加撤权先于终局、终局先于撤权、顺序缺证三例。 [接纳证明](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:297) · [撤权检查点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:308)

2. **−2｜A 仍在时，历史读取的原轮权威检查不够明确。** 第 302 行要求分支失效或顺序不明时封历史门。第 258 行明确要求待审正文在实际发送前核 provider 权威顺序，但 T5 对历史正文和安全行只写「原来源或 close-only」，E12/E16 也未指定同文档切轮先于历史发送、通知迟到的配对。反例是一个已完成 Result 仍有正文租期，A 在同一 document 内切走再切回同一 `branchId/revision`，续签早于失效通知。最小改正是把 `switch generation` 和覆盖实际发送的权威凭证写进 A 在世时的历史正文、安全行首读及续签门。E12/E16 同时验直接引用、列表和续签，要求新增原行、正文及租期均为零。 [历史门关闭条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:302) · [历史续签](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:457) · [E12/E16 样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:507)

3. **−2｜下载资源回执有实际出口，验收未逐个覆盖。** 第 509–511 行列出了五个 artifact/attempt 路由。原 Broker 还暴露 `recordResourceRelease` 和 `retirePreparedArtifact`，前者返回完整 attempt，后者返回 `attemptIds`。反例是原 Host 仍通过身份校验，但 Web Flow 已失权，随后用撤权前的引用完成资源回收。回收本身可能合法，产品回包仍可能带出已失权的 attempt 或标识。最小改正是把两条实际路由列入 E12/E16，并为内部资源回收定义最小回执。分别验正文到期、全失权和重复调用，以实际回包证明字段收回，同时保留原手动下载对照。 [下载验收清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:509) · [Broker 路由](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/broker.js:178) · [资源释放回包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/downloads/index.js:718) · [退役回包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/downloads/index.js:804)

4. **−1｜正文期内能否发放 Web Flow 下载引用，正例没有唯一预期。** 第 439 行将原正文限定在可信 Web Flow 单项历史。第 511 行又要求尝试截止前创建的旧下载引用，并允许用「没有可获准的下载引用」分支结案。对于同一个尚有正文权的真实读者，两种实现会给出不同的 `prepareArtifact` 结果。最小改正是明确 V2 的下载权限矩阵。若正文只从历史单项发出，就为正文期内的 V2 原项也规定直接拒绝，旧引用另作负例。若确有获准下载，再明确其读者、允许字段和期限，并同步修订第 439 行。 [正文唯一出口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:439) · [下载用例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:511)

### 独立实施与验证阻塞

- **生产来源与可信侧栏。** 仍缺生产 provider 的原提交因果、分支顺序及跨提交和实际动作的权威凭证；真实「仅本次」尚未接入。已报告的 Node 结果覆盖原账本及局部围栏。由②、原 provider/Gate/UI owner 接线，④取真实可信端口、原手势及零长期写入回执。 [生产来源停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:69) · [当前源码与证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:531)
- **接纳、撤权与退役。** 缺真实 Broker/Authority 有效接纳、MV3 回收前后撤权检查点、B 最后动作边界、close-only 和原接手一次释放的配对回执。由原 Authority/Broker/Controller/RunHost 与 Content owner 补齐，④核原键和实际差量。 [六段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:545)
- **完整读取、机器结账与收回。** 现有定向证据只覆盖历史正文硬截止及精确快照。还须验证所有生产回包、持久读权凭证、清参数及槽复用后的机器结账，以及丢通知和暂停后的实际帧、AX、焦点与尾界。由②、③、原框架及观察器 owner 补齐，④取原生回执。 [历史验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:507) · [当前缺证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:548)
- **同候选实载。** 同包更新后的 generation 6 和 `ready` 有历史读回。当前实际应用、A/B Content、开发服务、Ego 连通与登录仍待证，两条新官网 Request/Run/Result 和最终清理回执均未齐。由原开发服务、网络 owner 和④按六段表补证。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:525) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:554)

复评以另行固定的后继原件为准，逐条核对上述四处裁决和验收反例。冻结仍以同候选的实施阻塞全部关闭、两条新入口原始回执及最终清理齐套为停止条件。


## Ego UI

**R21「Ego UI」盲评 94/100，低于 95 分设计门槛。** 已复算唯一原件 SHA-256 为 `416ebdda192a7fddd8fb17f643566ac5647750de531eb5478161f10d45ec52db`，分段读完全部 556 行。两条 B 向量的空行与首尾空格、A 模板和预期终结围栏的精确字节及无尾 LF、三项探测 URL 摘要均已复核。本次只读原件及少量现行源码，未启动浏览器或服务。 [R21 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 裁决依据 |
|---|---:|---|
| 原生侧栏交互与停点 | 24/25 | 原引用、鼠标与键盘防重、同窗重开、未知状态及只读恢复均有验收。交还后拒绝激活的用例入口有歧义。 |
| 窗口身份与观察时序 | 28/30 | 原窗与 B 的身份、放置代次、实际派发计数、迟到更正均明确。共同快照与业务锚点之间仍有判定缺口。 |
| 实际呈现、AX 与焦点 | 23/25 | 分开验服务端停发、实际呈现、原生 AX、焦点和读屏队列。正常撤权及到期缺少覆盖后续回闪的尾界。 |
| 原始取证与冻结可执行性 | 19/20 | 区分隔离与官网证据，原键、末受理序号、清理与解绑可对账。冻结提交未明确比较全部必验样本的审定版本。 |
| **合计** | **94/100** | **24 + 28 + 23 + 19** |

### 扣分与最小改正

1. **−1，交还后的激活拒绝与运行中的查看拒绝共用了 E03。** 第 144 行要求从「我的」已交还结果区重查原草稿位置，却指定 E03。第 164 行的 E03 在首写前持槽并点击「查看执行页面」。反例是运行中的激活确证被拒，退役后用户也能按提示找到原 B，但从未触发或验证「我的」结果区自己的拒绝、焦点和查询状态。最小改正是把第 144 行列为独立的 E01 交还后用例，先读回 `releaseCount:1` 与 `retainedTarget`，再核该结果区自己的 `operationId`、拒绝回执、键盘焦点及零补调用。 [交还后结果区](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:144) · [E03 的固定阶段](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:164)
2. **−2，双流同刻证据尚可错过业务锚点。** 反例是 Chrome 与 AX 在点击前 80 ms 有真实共同有效区间，此后原窗口切到后台，点击发生时切换通知仍在途。两条采样都能满足 200 ms 预算，仍只证明前一时点。第 203 行要求锚点同刻，但取样规则未说明共同有效区间如何覆盖锚点。最小改正是分别存证「窗口内某一时点共同成立」及「业务锚点成立」。后者要求共同有效区间覆盖锚点的保守时间范围，或以无缺口的权威事件顺序跨接到锚点。增加“两源确有交集、变化发生在交集和锚点之间”的反例，后者判 `UNOBSERVED`，若能确证锚点状态不符则判 `FAIL`。 [共同时点规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:168) · [锚点与通过规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:187)
3. **−2，正常撤权和自然到期缺少旧帧排空证明。** 第 466 行要求首张实际帧、AX 和焦点按期清除，第 468 行把持续呈现序和旧帧尾界加在暂停恢复路径上。反例是普通撤权后 60 ms 已呈现干净画面且 AX 已归位，160 ms 时旧代次帧再次实际呈现。按第 466 行的检查点可先行判过。最小改正是把第 468 行的旧帧尾界判据复用到正常撤权、自然到期及丢通知样本。100 ms 继续作为首次收回的取证上界，旧帧任何后续实呈均判 `FAIL`，缺尾界记 `UNOBSERVED`。 [实收撤权与租期](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:466) · [恢复回闪判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:468)
4. **−1，冻结事务的比较项只明确列出两条官网样本。** 第 233 行允许任何必取样本的迟到证据撤销冻结资格，第 235 行只明确比较「两个样本」的审定版本及更正水位。反例是 E03 在预检后、冻结事务提交前收到迟到的实际换窗事件，两条主链版本均未变。若实现只比较主链，仍可能提交旧裁决。最小改正是把全部必验项的已审版本和水位纳入同一耐久比较，可用完整清单摘要，并用 E03 的迟到更正验证提交前后两种顺序。 [更正与冻结事务](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:233)

### 独立实施与实载阻塞

- **实际候选身份和官网就绪。** 原件记录同包更新后 0.2.3 generation 6 曾读回 `ready`。较新的只读记录仍缺实时原生侧栏、A/B Content 和当前 port 阶段，开发服务已停止，Ego 路由与登录缺新回执。由开发服务与 Ego／网络 owner 恢复各自原路径，④读回实际应用代次、安装六元组及登录。 [最新现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:525)
- **原生窗口、观察链与两条主链。** 现行回环 CLI 的选项白名单尚无两个计划模式。④与夹具／观察器 owner 仍须实证有窗无暂停、独立 E03 hold、官网同版 Ego 隔离迟到对照、Chrome／AX 三切点、原 B 放置及清理尾界。两条官网入口仍缺各自全新的原 Request／Run／Result、一次释放、交还和最终 `sealed` 回执。 [现行 CLI](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/tests/generic-product-chromium.mjs:14) · [回环与官网分别结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:221)
- **可信审批与收回。** 当前侧栏仍走 `approve-range`。②、③及原 Gate／可信 UI owner 须接通生产 provider 和原生「仅本次」路径，④再取真实手势、同窗重查、拒绝／取消／撤权和待退役状态。E12/E16 仍待同窗 close-only、失权投影、两个 ROI 与安全行的实际呈现、AX、读屏及焦点回执。 [现行审批源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343) · [六段实施账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r21-review-candidate-20261203.zh-CN.md:541)
