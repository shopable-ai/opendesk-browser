# Web Flow R19 独立盲评原文

固定原件 SHA-256 为 47ab2e86460c57e6ad7eaca22103d097dfd06fccff207d70bc7204559c7bc5be。按产品、架构、信任与授权、Ego UI 顺序为 94／93／93／93，R19 未冻结。

## 产品

## Web Flow R19 产品盲评 · 94/100

**设计与验收规约未达 95 分门槛。** 扣 6 分，集中在三个用户恢复场景和一个审批交互边界。下列未实载事项单独判定，未计入扣分。

已复算原件 SHA-256 为 `47ab2e86460c57e6ad7eaca22103d097dfd06fccff207d70bc7204559c7bc5be`，逐段读完 492 行，共 157,628 字节。另核实两条固定草稿分别为 85 和 88 个 UTF-8 字节。A 的展示模板、JSON 解码后的完整提交、预期围栏及 Web Flow 草稿逐字对应。提交和回复各有一个候选 ID 替换位，末尾均无 LF。评审仅依据该原件，验证范围为静态核对。 [R19 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md) · [固定向量和完整模板](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:77)

| 分项 | 得分 | 计分依据 |
|---|---:|---|
| 双入口的操作、失败恢复与对账 | 28/30 | 手动开始收据丢失、同窗重开、已接纳初始化失败、未知后只查原项均有明确判据。扣第 1 项。 |
| 窗口、原 B、交还与查看 | 24/25 | 区分执行中的原 B、交还后的原 B、已请求打开和实际已打开，验原键及零替代动作。扣第 3 项。 |
| 审批、派发与退役 | 23/25 | 许可、发出交接、接收、接纳和实际动作分别举证，待退役可保存 Result，拒绝与取消有实际点击负例。扣第 2 项。 |
| 历史、失权与无障碍收回 | 14/15 | 同源查回、正文与安全行独立失效、恢复首帧、原生 AX 和持焦回退均可判定。扣第 4 项。 |
| 同候选归档与冻结判据 | 5/5 | 实际运行身份、六段原凭证、一次释放、清理终态和迟到更正均可对账。 |
| **合计** | **94/100** | **30 + 25 + 25 + 15 + 5 − 6** |

### 逐项扣分

1. **−2 · 原轮超时提示和诊断入口在同一时刻失去资格。** 第 29 行要求 180 秒观察期结束仍无完整回复时显示「本轮指令不完整 · 查看本次诊断」。第 45 行规定无 Request 诊断最迟也在提交后 180 秒到期，到期收回按钮、行及缓存。反例是回复持续流式至 180 秒，用户首次看到失败便按 Enter，按后一规则只能得到「本轮诊断已不可查询」。**最小改正**：如果同一原轮的安全读权仍成立，为已证超时原因明确一个短的终态可查窗口。读权或窗口已结束时，只呈现获准的无引用停点。E15 在到点后验证真实按钮、同窗重开和原原因，再以切轮或失权对照验证收回，全程零业务 Request、Run 和 B。 [超时呈现](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:29) · [诊断的身份和截止](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:45) · [180 秒观察窗口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:75)

2. **−2 · 审阅时的正常续签缺少键盘和挑战衔接规则。** 原件规定短租期最长 5 秒、旧挑战到期须作废，并验证丢续签后重新查看。反例是用户已用 Tab 聚焦「仅本次拟稿」，正文保持可见，此时一次合法续签到达。在旧期限刚过、新期限内按 Enter，仍无法据规约判定应消费哪个挑战、焦点是否保留，以及一次可信点击应产生零许可还是一个许可。**最小改正**：规定正常续签如何处理挑战和焦点。例如原挑战保留原截止，到点时正文可继续按续签展示，批准须取得同卡新挑战后才恢复。补测按键落在旧挑战到期前、作废后和新挑战可用后三个时点，逐次核焦点、实际控件、许可和 handoff 数。 [预览重读与挑战](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:9) · [挑战事务时序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:228) · [租期与续签](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:401)

3. **−1 · Web Flow 手动找回原 B 的序位会在用户从侧栏转向标签条时过时。** 原件已覆盖重排触发复验、旧线索收回和同标题干扰页。反例是④刚读到「从左数第 3 个标签」，此后发生插入或重排，旧提示尚未收回，原第 3 位已变成同标题干扰页。现有正例无法覆盖这次误选。**最小改正**：把序位提示标为当前快照，并将「标签顺序有变化，先重新查看」接入现有动作。E11 补测提示显示后、人工选择前重排并延迟通知。确证误选时，该次查回判失败。随后只读重查，验证用户能凭新线索选到原 B，程序激活为零。 [原 B 线索与重查](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:126) · [官网实载判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:490)

4. **−1 · 安全行短租期单独到点后的历史恢复入口缺少明确验收。** 第 397 行为安全行读取失败规定了区域级「重新查询历史」。第 401、403 行的另一个场景是连接仍在、短租期到点、整行及所持焦点一并收回。若这次只是续签延迟，当前权威仍可授权，原件未明确用户能否从区域标题以键盘走同一重查路径。**最小改正**：明确复用现有区域级重查，且仅在新代次的权威响应后恢复原项。E16 配对验证读权仍在与重查前已撤权，实读键盘焦点、AX、原引用和迟到旧响应零恢复。 [历史失败重查](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:397) · [安全行租期与迟到续签](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:401)

### 独立实施与验证阻塞

| 阻塞 | 恢复条件与接手人 |
|---|---|
| 同候选实际应用、Ego 网络和官网入口 | 原件记录 0.2.3 generation 6 已读回 `ready`。侧栏与 Worker 的实际 revision 仍与磁盘不同，A/B Content 待证，Ego 路由与登录缺新凭证。Ego／网络 owner 恢复原路径，④重读全链实际身份和登录。两条新 Request／Run／Result、原 B、一次释放和清理回执均待取。 |
| 窗口与原 B | 两个计划中的回环 CLI 尚未接通，E01W／回环 E11 无暂停预检、E03 专用屏障及同版本 Ego 迟到配对待证。④与原夹具、观察器 owner 补对应环境的 Chrome／AX、同 B、零激活、原目标交还与最终结账。 |
| 一次审批、准入与退役 | 可信侧栏原「仅本次」及生产 provider 待接入。官网缺原提交因果、分支与许可／接纳覆盖的权威证据，按合同停第 1 段。Web Flow 的官网 A 提交还需当次明确授权。②与原 provider、Gate 和可信 UI owner 接通原路径。原 Broker／Authority／RunHost／Offscreen owner 与④补 E09/E13 的原接管、最后动作围栏、未知效果、退役和本地解占实证。 |
| 历史与收回 | 现有证据为定向正文截止和精确快照。完整来源与权限投影、持久安全读取、机器结账、有序读端及 E16 两个 ROI 的真实呈现首帧和 AX 仍开放。②、③及原 Authority／可信 UI／观察器 owner 接手，④取原生实证。 |

当前阻塞以 R19 的现场记录和六段执行表为依据。本角色结论为 **94/100**，该固定原件未达设计门槛，冻结仍开放。 [实读停点与源码状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:461) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:477)


## Browser／Controller 架构

## Browser／Controller 架构盲评 · 93/100

R19 设计与验收规约低于 95 分门槛，保持未冻结。原件 492 行、157,628 字节，复算 SHA-256 为 `47ab2e86460c57e6ad7eaca22103d097dfd06fccff207d70bc7204559c7bc5be`。已完整通读，核对两条正文向量、A 提交模板与预期回复的字节对应、尾部无 LF，以及三项回环探测 URL 的摘要。全程只读，未启动浏览器或服务。 [R19 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 原平台归属 | 24/25 | 原 Broker、Authority、Controller、RunHost 和 Offscreen 各自保留裁决职责。窗口身份的签发与恢复责任还需落到具体 owner。 |
| 因果并发 | 27/30 | 逻辑接纳键、传输尝试键、两种 ACK 和一次释放各有原账本。B 实际动作处缺短承诺过期时的明确裁决。 |
| 实现合同 | 24/25 | 权威未接纳、已接纳初始化失败和未知状态均有不同处置。手动查看动作跨侧栏重开的恢复合同还缺一段。 |
| 原始证据闭环 | 18/20 | 三个原生锚点、迟到更正和清理均有判据。命令受理封账还缺 Browser 与 B 两端的排空关联。 |
| **合计** | **93/100** | **24 + 27 + 24 + 18** |

### 逐项扣分与最小改正

1. **−1 原平台归属。窗口 incarnation 缺签发与恢复合同。** 用户保留原普通窗，关闭侧栏，期间 Worker 被 MV3 回收，再在原窗重开。规约要求认定新侧栏能否查询原开始收据及 close-only 历史，却未规定谁签发并恢复窗口代次、观察断档后靠哪份原回执判定连续。现有全局侧栏校验能认证文档并确认传入的是普通窗，尚不提供这份窗口生命期证明。最小改正是指定 Browser Worker 持有窗口代次及恢复凭证，Authority 消费同一身份，并用同窗重开与观察断档各验一次。 [原窗口绑定](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:118) · [手动恢复](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:325) · [原生窗口校验](/Users/shopme/Documents/workspace/opendesk-browser/src/marketplace/intent.js:268)

2. **−3 因果并发。Provider 短承诺到期尚未成为 B 最终执行门的明确输入。** Worker 在承诺有效时发出 commit，B 延迟处理。承诺先到期，A 随后切轮，失效通知仍在途，Run 自身也未到期。此时 B 的本地权限 fence 仍可能通过。原件要求 provider 覆盖实际 setter/click，但没有规定 B 如何在该同步段判定覆盖仍成立。最小改正是让同一 commit token 携带绑定原 `operationId`、B 文档和原轮的保守截止，B 在 focus 后、setter/click 前复核。补「传输发生在承诺期内、实际动作落在期外」的独立反例，要求原 transport 一次、实际 setter/click 为零，并读回同键 guard 终态。 [权威承诺](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:57) · [B 最终围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:275) · [持续动作围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:277)

3. **−1 实现合同。手动「打开原草稿标签」缺跨侧栏重开的原操作恢复判据。** 原 `tabs.update` 已调用但 ACK 丢失，用户关闭再打开同窗侧栏。共用状态规定了等待时禁用重复激活，重开后查询同一 `operationId` 的合同却只写给运行中查看。最小改正是明确手动入口在调用前耐久保留同一查看操作，新侧栏按原窗和 `retainedTarget` 恢复原查询。补丢 ACK 后重开、旧热键零追加调用、同一原操作读回。现有运行中查看已有调用前一次保留，可供复用。 [共用查看状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:122) · [重开入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:124) · [现有一次保留](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/webflow-execution-view.js:54)

4. **−2 原始证据闭环。末序号缺跨受理端的封账规则。** Browser 的最后一个 commit 已派发，B 末端仍在处理。若清理先销毁 B，Worker 端末序号可以齐全，B 的最后 guard 或动作仍可能没有回执。最小改正是规定每个可能产生被计数动作的受理端先封入口，逐键读回已受理命令的末端终态或权威拒绝，再销毁目标并读回清理。用末条 commit 延迟跨过清理起点的反例，缺 B 末端证据时保持 `UNOBSERVED`。 [零动作取证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:177) · [最终 sealed 顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:195) · [在途动作回执](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:281)

### 独立实施与验证阻塞

- **同版环境与两条主链。** 已读原同包更新回执，0.2.3 从 generation 5 到 6 并返回 `ready`。现场回执仍记录侧栏／Worker 与磁盘 revision 不同，Ego 两个探测均报代理失败。④ 与 Ego／网络 owner 需补当前连通和登录、A/B Content 实际版本及同候选运行身份，再取得两组新 Request／Run／Result、原 B、一次释放和清理。 [安装回执](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/task-same-package-rebind-readback-2.0.7.json:74) · [现场回执](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json:13) · [主链顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:490)
- **原始入口、接纳和退役。** ② 与 provider、Gate、可信侧栏 owner 尚待证明生产提交因果、权威切轮顺序和真实「仅本次」。Broker／Authority／RunHost／Offscreen owners 尚待实证接纳与关闭竞争、双 ACK、在途撤权、原槽一次释放、本地解占和新请求恢复。 [接收至执行六段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:479)
- **原生观察与结果收回。** ④ 与观察器 owner 尚待完成 E01W/E03/E11 的同版原生取证与 Ego 迟到对照。Authority、历史和可信 UI owners 尚待补统一出口投影、清参数后迟到机器结账、两处 ROI 的实际首帧及 AX。缺原生覆盖的判据保留 `UNOBSERVED`。 [窗口验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:169) · [首帧预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:414) · [持久结果与交付](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:484)


## 信任与授权

**REJECT · 93/100 · Web Flow R19「信任与授权」盲评**

已完整读取唯一受评原件的 492 行，复算 SHA-256 为 `47ab2e86460c57e6ad7eaca22103d097dfd06fccff207d70bc7204559c7bc5be`。固定 A 模板、预期回复及 Web Flow 拟稿向量的字节关系一致。本次为只读评审，未运行测试或操作浏览器、服务。 [R19 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md)

**判定依据**　R19 已给出可信侧栏、原轮权威、一次许可、派发与送达、有效接纳、历史读权和机器结账的独立凭证。五处扣分集中在竞争结果、读取期限和验收覆盖。生产与原生缺证另列，未计入设计扣分。

| 分项 | 得分 | 评审 |
|---|---:|---|
| 可信端口与来源 | 20/20 | 实际 port、注册、原窗与顶层文档共同裁决。生产原轮缺权威证明即停解析前。 |
| 许可与派发 | 19/20 | 预览、挑战、可信手势和一次许可绑定清楚。缺批准与拒绝的并发裁决用例。 |
| 撤权与恢复 | 19/20 | 区分撤权的耐久确认、已派发效果和 B 的实际动作。缺 Worker 从未观察到 Chrome 权限变化的恢复用例。 |
| 所有读取面与收回 | 16/20 | 正文与安全行各有租期，覆盖旁字段、呈现及 AX。准入未知的安全行缺硬截止，已有导出凭证缺直读验收。 |
| 机器结账 | 19/20 | 先冻结证明，再清明文，按原键处理槽复用。原 Host 消失后的接手身份还需明确。 |
| **合计** | **93/100** | **20 + 19 + 19 + 16 + 19** |

### 逐项扣分

1. **许可 −1｜同卡批准与拒绝竞争缺验收。** E15 分别验证拒绝、重复，以及许可落盘后的取消。反例是可信批准先开始、原许可尚未读回时，同卡的可信拒绝到达。两个独立测试均可通过，实际 UI 却可能先报「已拒绝 · 未运行」，随后读到有效许可。最小改正是在原 Gate 的同一 R 串行边界定义胜负，并验证两个顺序。拒绝先提交时许可和 handoff 为零，批准先提交时旧拒绝返回已处理，后续取消或停止走原入口。 [R19 许可与取消验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:240)

2. **撤权 −1｜恢复矩阵漏掉 Worker 从未见过的权限撤销。** R19 已要求连续权威检查点，列出的恢复反例覆盖内存已见撤权、持久意图已写及序列缺失。再补一个 Chrome 实际权限用例：旧 Worker 退出后，同一站点权限先移除再恢复，后继 Worker 查到的当前权限与旧值相同。现有 Authority 源码先记内存撤权，再异步落盘。最小改正是让 E13/E16 用原生对照证明，有连续权威证据时旧世代仍失效，证据缺失时旧读权、续签、接纳及动作均封闭。另以无权限变化的正常回收保留正例。 [R19 恢复矩阵](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:262) · [Authority 撤权入口](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:2344)

3. **读取 −2｜未证接纳的 `UNKNOWN` 安全行缺硬截止。** R19 允许观察到期后按原引用查准入未知，T5 却只为有效接纳和权威确证零 Run 的终态规定安全截止。反例是已发 start、长期无权威接纳或未接纳回执、A 文档仍有效。执行者无法由现条文算出该行最后一次五秒续签的时间。最小改正是为该实时投影规定绝对截止、允许字段及迟到 Run 转入持久回看的条件，并验证过线后原引用、列表和 AX 一并收回，机器仍可按原键结账。 [R19 未观测接纳](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:73) · [T5 安全状态截止](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:424)

4. **读取 −2｜下载验收未明确覆盖持已有凭证直读字节。** E12/E16 要求查下载列表、旁字段及可用的二次下载动作。实际 Broker 另有 `readArtifact(artifactId)`，直接返回描述和字节块，`dispatchDownload` 也有独立派发路径。反例是在截止前已有 artifact 或 attempt，截止后用旧 ID 直读或派发，此时列表已正确过滤。最小改正是点名这两个真实路由，加入已有凭证、到期或撤权后直调，以及最终检查到回包或实际派发之间撤权的对照，核 Web Flow 的描述、字节与派发均被拦截，并保留同 pin 手动对照。此项是验收缺口，尚无实载泄漏结论。 [R19 读取出口验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:449) · [Broker 字节回包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/broker.js:198) · [下载服务](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/downloads/index.js:446)

5. **结账 −1｜原 Host 消失后的机器接手需明确。** R19 同时要求已认证的原机器持有者，并允许原 Offscreen 消失后由 Browser Worker 恢复。反例是原 Host 已消失、Browser Worker 也已换代，另一合法 Host 与合法恢复方都持有相同安全关联键。原键能确定被结算对象，恢复方的执行资格仍需独立证明。最小改正是写明由谁根据 Authority 的恢复围栏验证接手方、授予哪些原键内的幂等合并权限，并配对测试合法后继、旧注册重放及另一 Host 持正确原键。合法后继只能合并同一原 Result；其他调用零结账写入。 [R19 机器结账与恢复](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:357)

### 实施与验证阻塞

- **生产来源与真实审批**　②及 provider owner 尚需证明官网原提交因果、当前分支顺序，以及覆盖许可、接纳、动作和 close-only 转换的权威能力。可信侧栏 owner 与④仍缺真实「仅本次」端口、手势、许可、handoff 和原 A 核销的同候选收据。现有 Node 证据限原 Gate 和定向围栏。 [R19 来源能力](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:53) · [源码和验证状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:467)
- **撤权、读取与结账**　原 Gate、Authority、Controller、RunHost、Offscreen 及可信 UI owner 尚需关闭真实 Broker 双序、撤权恢复检查点、最终 B guard、close-only、所有读取出口、两库恢复与一次释放。④及观察器 owner 尚缺 E16 两个敏感区的实际呈现首帧、AX 和焦点证据。已有定向历史截止和精确查询证据的覆盖范围见六段表。 [R19 六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:477)
- **同候选实载**　原件引用的回执记录了 0.2.3 同包更新至 generation 6 并读回 `ready`。仍需④核实侧栏、Worker、A/B Content 的同候选身份，并在原 Ego 路径恢复后取得官网连通和登录证据。两条全新入口的原 Request／Run／Result、原 B、一次释放及清理终态仍缺。 [同包更新回执](/Users/shopme/Documents/workspace/opendesk-browser/artifacts/webflow-ego-acceptance-20261203/task-same-package-rebind-readback-2.0.7.json) · [R19 现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:463)

父任务先把上述规约修订纳入独立固定后继件，再送盲评。冻结继续要求同一候选四份各达 95、全部实施阻塞实证关闭，以及两条新入口的原始回执齐备。


## Ego UI

## R19 · Ego UI 独立盲评 93／100

设计与验收规约未达 95 分门槛，保持未冻结。完整读完原件 492 行，复算 SHA-256 为 `47ab2e86460c57e6ad7eaca22103d097dfd06fccff207d70bc7204559c7bc5be`。静态核对通过，包括 A 模板与预期围栏的逐字关系、尾部无 LF、解码后的 Web Flow 拟稿向量，以及三项隔离探测 URL 的摘要。本次为只读评审，未启动浏览器或服务。 [R19 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 计分依据 |
|---|---:|---|
| 原生侧栏与用户反馈 | 23／25 | 原引用、重开、待退役与已调用未知有明确回查路径。扣分见 1。 |
| 窗口归属与观察时序 | 23／25 | 原窗与顶层文档绑定、三个原始时钟锚、200 ms 预算、迟到更正均有反例。扣分见 2。 |
| 实际呈现、AX 与焦点 | 22／25 | 两个 ROI 分别核实实际首帧、原生 AX、租期、失权与焦点。扣分见 3、4。 |
| 取证可执行性与结账 | 25／25 | 固定身份、环境配对、阶段回执、尾序号和解绑顺序均有停止条件。可执行能力仍待实证，见实施阻塞。 |

### 逐项扣分

1. **已请求打开且确证无效果，缺独立终态（−2）。** E01/E03 规定了已打开、目标失效和效果未知。另有一种原目标仍有效、唯一 `tabs.update` 已调用、随后收到能确证该次激活被拒且未生效的原生终态。按现有文案，这一例可能仍显示「结果未知」。最小改正是在同一 `operationId` 添加「本次未打开 · 查看原因」，仅由正向无效果回执驱动。补一例真实平台拒绝且原目标仍有效，核鼠标和键盘可读、零补调用。 [打开状态与反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:120)

2. **双流落在同一时间窗，仍可能拼出从未同时成立的前台状态（−2）。** 例如锚后 20 ms Chrome 读到 A 选中时系统已切到另一个窗口。60 ms 后 AX 读到原窗前台时 B 已选中。两读都可满足 200 ms，四个字段却不能合成一次共同快照。最小改正是分别报告两条离散读回的有效时段。需要断言同一时刻同时成立时，须有端点间原生状态稳定的正向证据，缺证标 `UNOBSERVED`。增加两流均在预算内、期间状态交叉的反例。 [E03 双锚](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:140) · [E01W/E11 三切点与时间预算](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:159)

3. **E16 首帧干净后，缺少强制观察旧帧回闪的尾界（−2）。** 恢复后首帧已清，AX 在 100 ms 内归位，但恢复前排队的一帧在第 120 ms 才实际呈现。原件要求已知的恢复后旧画面判 `FAIL`，通过条件却没有要求观察到能排除该回闪的边界。最小改正是将 100 ms 保留为首次清除取证预算，另要求连续核对实际呈现，直至旧代次待呈现帧有权威的呈现或丢弃尾界。补「首帧干净、之后回闪」反例，尾界缺证标 `UNOBSERVED`。 [实际呈现判据及预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:410)

4. **焦点留在原处时，缺异步状态的无障碍播报判据（−1）。** 例如读屏用户停在「查询原请求」，后台把「结果已保存 · 等待退役确认」更新成「资源已释放」。即使事后 AX 树文字正确，用户也可能收不到变化。最小改正是在当前卡复用可访问的异步状态区域，播报必要的状态变更，保持焦点，并验证失权后旧消息不再播报。 [侧栏结账状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:19) · [原卡可达性与焦点合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:230)

### 实施与验证阻塞

- **同候选 Ego 实载。** 原件记录 0.2.3 generation 6 已 `ready`，侧栏和 Worker 实载 revision 与磁盘不同，A/B Content 实载身份、Ego 官网路由和登录仍缺凭证。由④与原 Ego／网络、watcher owner 补同候选读回。两条入口各自的新 Request／Run／Result、原 B、一次释放及最终清理仍开放。 [现场停点与六段表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:463)
- **E01W／E03／E11 原生能力。** 现行 CLI 的允许列表没有两条计划模式。仍缺④与原夹具／观察器 owner 的有窗无暂停回环、E03 指定响应与真实持槽回执、Chrome／AX 三切点，以及独享同版本 Ego 的实际迟到投递。 [计划模式](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:179) · [现行 CLI](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/tests/generic-product-chromium.mjs:14)
- **可信「仅本次」与原生对账。** 现行侧栏源码仍有 `approve-range` 按钮。生产 provider 权威围栏、同候选「仅本次」卡、E15 的真实手势与原账本、E09/E13 的丢 ACK、退役和副作用计数仍待实证。由②、③、④与原 Gate／侧栏／Authority owner 补齐。 [现行按钮](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343) · [当前源码与验证状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:467)
- **E12/E16 历史与收回。** 仍缺统一历史投影的真实回包、可信有序 port 的租期与失权回执，以及待审预览和历史正文各自的真实呈现 token、原生 AX 与焦点。由②、③、④与原 Chromium 观察器 owner 分别补证。呈现能力或原生子树绑定未通过预检时，对应用例保持 `UNOBSERVED`。 [E16 原生预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:408) · [持久结果与交付现状](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r19-review-candidate-20261203.zh-CN.md:484)
