# Web Flow R27 四份独立盲评原文

候选 SHA-256 `a99a0bf1d6112d4c80f107cf7b3973bf26e8d5e79c845b49a1f4e3c197d64b3c`。见 [R27 固定原件](r27-review-candidate-20261203.zh-CN.md)。

产品、Browser／Controller 架构、信任与授权、Ego UI 得分为 94／92／92／93。

## 产品

## Web Flow R27 独立产品盲评 · 94/100

**低于 95 分设计门槛，R27 保持未冻结。** 已分段读完唯一指定原件的全部 1161 行，读前、读后复算 SHA-256 均为 `a99a0bf1d6112d4c80f107cf7b3973bf26e8d5e79c845b49a1f4e3c197d64b3c`。固定验收表实数 386 条，四维键均唯一。本评分只计产品设计与验收规约质量。实施和实载缺证单列。 [R27 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md)

| 分项 | 满分 | 得分 | 评分依据 |
|---|---:|---:|---|
| 双入口操作与失败恢复 | 25 | 24 | 两条入口均定义了正常操作、原项查回、防重复、初始化失败和登录恢复。手动入口缺站点能力预检停点的可操作反馈。 |
| 窗口、执行页与交还 | 20 | 20 | 区分运行中查看和交还后找回。指定原 B、同标题干扰、键盘回路、激活未知和清理回执，并分开裁决离散读回、业务锚点与连续覆盖。 |
| 授权、派发与退役 | 25 | 23 | 预览、一次批准、拒绝、取消、停止和释放各有原键及反馈。固定逐条审阅主样本缺跨预检的授权模式竞态规则。 |
| 历史、失权与收回 | 20 | 19 | 正文与安全状态分期，覆盖同窗查回、画面、AX、焦点及读屏。早于主动观察结束的安全读权截止缺组合状态的 UI 验收。 |
| 验收可复算性 | 10 | 8 | 固定输入、原收据和六段执行表可对账。固定分母有一处预期判定冲突，且遗漏逐 ROI 的强制反例。 |
| **合计** | **100** | **94** | **100 − 1 − 2 − 1 − 2** |

### 逐项扣分与最小改正

1. **双入口恢复 −1。** 「我的」在安装 `ready` 后有明确的运行按钮，窗口归属失败也有禁用、重查和焦点路径。若原窗及安装均正常，但在手势前已知 Chrome 站点能力无法给出 B 创建所需的权威凭证，动作合同要求封门，用户操作规约却没有指定这一状态显示在哪、是否留下开始收据，以及能力恢复后如何继续。反例是参数区仍显示可运行，用户点击后只看到「开始记录待确认」，实际没有开始记录可查。最小改正是在原参数区补一个已知能力缺失或无法核对的状态，保留参数、停用运行、提供键盘可达的只读「重新检查」。E09 验重查前后零 start／Run／B，能力恢复后仅由一次新点击启动。手势后才失效时，继续按原键对账。 [安装就绪与重查](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:17) · [窗口预检反馈](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:197) · [动作能力停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:863)
2. **授权模式竞态 −2。** 固定官网主样本先只读确认「逐条审阅」，但新请求仍由 Gate 按现行设置裁决。反例是原预检读到无适用 grant，用户授权 A 提交，随后同范围持续 grant 在最终裁决前生效。按当前文字，固定主样本可进持续派发，而它要求先显示待审、待审零 Run。最小改正是复用固定样本的可信标记，将「只接受逐条审阅」设为 Gate 的附加拒绝条件。在首次允许执行的最终边界复验。若模式已变或不可核，显示「授权模式已变化 · 本次未运行」，保留安全诊断，许可、handoff、Run、B 和设置写入均为零。补一个预检后 grant 生效的隔离变体，持续批准对照独立取证。 [授权模式预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:18) · [固定样本可信标记](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:142) · [官网主样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:318)
3. **历史收回 −1。** 主动观察在 `D + 30 秒` 收束，安全读取却可因更早的权威期限先结束。例中 `D = 10:02:00`，安全读取在 `10:02:10` 截止，至 `10:02:30` 时可查询窗口从未成立。T5 已要求到期收回，但用户操作段仍规定切入「结果待核对 · 可查原请求」，组合场景缺明确可见结果。最小改正是明确安全读权优先，`读取截止 ≤ D + 30 秒` 时跳过可查询状态。到线收回原引用与查询控件，仍在原控件上的焦点回区域标题，旧引用查询返回统一不可查。E12/E16 为早于及恰等于主动观察截止各取一次，核零原引用恢复和零补派。 [主动观察状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:122) · [安全行焦点规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1038) · [UNKNOWN 读取截止](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1073)
4. **固定验收分母 −2。** 正文规定对已选标签实际执行一次 `tabs.highlight`，即使画面不变，零程序激活产品判据也应为 `FAIL`。固定行 `E01W|loopback-cft|my|native-highlight` 却要求产品判据 `PASS`，无法同时满足。另一个可复算反例是待审或历史在恢复首帧把旧正文移出原 ROI、AX 已清，正文要求两个 ROI 各判一次 `FAIL`，固定表却没有这两条重排变体。最小改正是将 `native-highlight` 设为产品 `FAIL`、用例 `PASS`，并把实际调用收据列为必取源。为待审和历史各补 `first-frame-reflow` 独立键，要求最终可见表面、原帧与 AX 同锚。重算清单摘要，并验证漏任一行或错填判定都会拒绝冻结。 [原生激活反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:264) · [固定行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:342) · [E16 固定表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:638) · [逐 ROI 重排反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1059)

### 实施与实载阻塞

| 阻塞 | R27 原件记载的停点 | 关闭条件与 owner |
|---|---|---|
| 候选应用、官网可达及登录 | 同包更新已读回 0.2.3 generation 6 `ready`。13:31–13:35 的侧栏与 Worker 仍为 `b6637171c183…`，磁盘与扩展资源已读到 `2d0c5bda6218…`，等待工具页端口。A/B Content、Ego 原路径及登录未观测。 | 开发服务及源码 owner 恢复原安全应用链，Ego／网络 owner 恢复原路径。④ 复读同一候选四端 revision、应用代次、连通、登录和安装六元组。 [现场原记载](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1124) |
| 窗口、查看及交还 | 无同候选无暂停 E01W、独立 E03 和官网 E11 的完整原生回执。计划中的回环入口和关键观察预检尚待接线。 | ④、夹具及原观察器 owner 补原窗同 B、空 composer、逐字首写、实际激活边界、三个权威锚点、Ego 迟到对照、人工找回和清理尾界。连续前台或放置缺源覆盖时单记 `UNOBSERVED`。 [计划入口与预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:270) |
| 授权、派发及退役 | 原件记载最新定向 Node 为 179 PASS。生产 provider 与真实可信「仅本次」入口仍缺，实际动作撤权顺序、Close-only、原 Broker／RunHost 接手与退役待实证。 | ②、原 provider／Gate／可信侧栏与 Authority／Broker／RunHost owner 接线并取得原收据，③补状态投影，④取真实手势及 UI。逐项证明零长期设置写、原派发键对账、一次释放及独立新请求可继续。 [源码及验证边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1134) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1146) |
| 历史及收回 | 已有正文硬截止和精确快照的定向 Node 证据。持久归属、统一权限投影、机器结账、真实短租期端口及两个 ROI 的最终画面、AX、焦点、VoiceOver 尾界仍待同候选实证。 | ②与 Authority、③及可信 UI owner 补接线。④与原生呈现及辅助技术 owner 按原锚提交实际收据。任何无法核对的最终表面或尾界保留 `UNOBSERVED`。 [历史投影](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:993) · [最终呈现预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1057) |
| 两条新官网主链 | 两条均缺新原 Request／Run／Result 及清理回执。 | ④按原顺序先跑「我的」。官网 V2 在生产前置能力成立并取得当次 A 提交授权后运行。两链各交六段原收据、原 B、逐字草稿、零 B Send、一次释放及 `sealed` 清理，V2 另证待审零 Run、仅本次批准后一 Run及零 A 程序回填。 [官网实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1159) |

本次只读原件，未启动浏览器或服务，未读取其他候选或评分，也未独立核实原件所载的现场状态。产品评审至此结案。R27 应保留原字节，修订固定为后继候选后重新盲评。

## Browser／Controller 架构

## Web Flow R27 · Browser／Controller 架构盲评

**92／100，低于 95 分设计门槛。** R27 保留了现有平台的职责边界，并把许可、交接、接纳、实际动作、持久结果和退役分开取证。扣分集中在四处：Offscreen 创建未决时的反向关闭围栏、源更正与冻结提交的顺序、真实富文本写入的终结围栏，以及固定验收清单的覆盖。**现场保持未冻结。**

原件复算为 **1161 行、262,297 字节**，SHA-256 为 `a99a0bf1d6112d4c80f107cf7b3973bf26e8d5e79c845b49a1f4e3c197d64b3c`。已分段完整阅读。解码后的 A 输入和预期回复与可读模板逐字一致，均无尾部 LF，模板内 B 正文与 Web Flow 固定向量一致。三项网络探测 URL 摘要复算一致。固定清单有 386 行、386 个唯一四维键。本次仅做只读文本与源码核对，运行状态引用 R27 所载回执。 [固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md) · [固定输入](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:126) · [样本清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:328)

### 评分

| 分项 | 得分 | 依据 |
|---|---:|---|
| 原平台归属 | 25／25 | 原 Gate 签发许可，原 Broker 认证派发，原 Authority 持有逻辑接纳键、Run 和槽，原 RunHost／Sandbox 持有执行生命周期。机器结账和产品读取各自消费原权限。 [许可](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:743) · [接纳](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:903) · [结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:972) |
| 因果并发 | 22／25 | Offscreen 反向关闭围栏 −2，冻结提交与源更正顺序 −1。 |
| 实现合同 | 22／25 | 富文本真实写入边界及零写入判据 −3。 |
| 原始证据闭环 | 23／25 | 正文强制反例缺少固定样本键与必取源 −2。 |
| **合计** | **92／100** | **25 + 22 + 22 + 23** |

### 逐项扣分

1. **−2 · Offscreen 创建未决时，关闭也需要同一持久裁决。** R27 详细规定旧 `closeDocument` 未决时如何挡新建，也规定 `createDocument` 丢 ACK 后只查原创建键，但未明确空闲回收在创建未证终局时如何取得关闭资格。反例是创建已实际发出，旧 Worker 在 ACK 前退出，原文档随后出现，后继 Worker 读到单一上下文和空槽。现有回收分支会据这些状态进入全局关闭路径。最小改正是在原生命周期事务明确双向互斥：创建 `reserved/unknown` 同时封关闭资格，直到同键原生终态或可归因于该次创建调用的注册回执持久可查。补两个次序的实际 API 调用计数，并读取原创建键、关闭键和注册身份。代价是终局缺证时延后空闲回收。 [创建与关闭规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:940) · [现行生命周期](/Users/shopme/Documents/workspace/opendesk-browser/src/cloud-control/runner-lifecycle.js:26)

2. **−1 · 冻结事务缺少源端已发生更正的提交前围栏。** R27 比较候选记录现有水位，并允许连续性凭证覆盖冻结提交。反例是原生源在冻结前已接收一条足以降级 E03 的换窗事实，观察链仍连续，但更正还排在写入候选记录的队列中。候选事务可以读到仍未变化的水位，短暂授予冻结资格。最小改正是明确连续性凭证同时证明：截至受认证水位的可否决事件均已纳入审定，且该水位至候选提交之间有源端栅栏。取不到该证据时保持可撤销审定。补「源已受理、审定尚未落账」与「冻结后才发生新事实」两个次序，保留源、接收端与审定事务的原序号。 [冻结及更正合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:298) · [冻结竞态样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:722)

3. **−3 · 富文本 Fill 的实际写入与零写入规约漏掉原生编辑命令。** 0.2.3 明确支持 `contenteditable`，实际 Locator 先聚焦，再改选区，最终调用 `document.execCommand('insertText', …)`。R27 的关键围栏和差量反复枚举 setter/click。反例是富文本 `insertText` 已调用，随后编辑器回滚或 ACK 丢失，字段 setter 计数仍为零，最终正文也可能为空。照现有枚举无法排除一次真实编辑。最小改正是在原 Locator commit 下逐支定义实际动作，显式纳入富文本选区修改、`execCommand` 和普通输入字段写入。选区建立后，在真正编辑调用前复验同一权限、目标及 composer 独占状态。回执按同 `operationId/dispatchId` 记录各分支调用，并另取逐字效果。补富文本撤权先行零编辑、调用后回滚或丢 ACK 两例。 [R27 终结围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:838) · [实际副作用枚举](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:853) · [0.2.3 Fill 入口](/Users/shopme/Documents/workspace/opendesk-browser/task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js:21) · [Locator 实际编辑](/Users/shopme/Documents/workspace/opendesk-browser/src/scripting/packaged/locator-dom.js:335)

4. **−2 · 386 行固定分母可全部满足，同时漏跑正文强制反例。** E13 要求 B 创建 ACK 丢失后完成原 bootstrap 唯一认领，并拒绝复制标记、错窗和缺顶层凭证。另要求同一隔离 Send 许可用两个不同命令键，在第一次 ACK 丢失、页面尚无新用户轮时证明第二键零派发。固定清单有创建撤权和 Send 撤权的行，缺这两组反例的独立键及必取源。最小改正是把正文的强制变体逐一映射到清单键，为这两组分别要求原 creation/Chrome 文档回执、原许可消费/双命令/页面提交回执，并加删除任一变体即拒绝冻结的对照。 [创建 ACK 反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:159) · [创建清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:479) · [隔离 Send 清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:459) · [Send 逻辑消费反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:867)

### 独立实施与验证阻塞

| 停点 | 恢复条件与接手人 |
|---|---|
| **生产见证与可信一次审批** | ②、原 provider／Gate／可信侧栏 owner 取得原 A 提交到 provider 事务的因果收据、分支切换代次和完整终结回复，实证许可、接纳与实际动作所需的权威围栏。④在实际 SIDE_PANEL 取原挑战、耐久许可、交接送达及长期设置零写回执。当前源码可读到一次许可原语，实际卡片仍调用持续批准路径。 [生产见证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:98) · [Gate 原语](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:661) · [当前卡片](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:349) |
| **准入、窗口与退役** | 原 Authority／Broker／Controller／RunHost／Offscreen owner 用真实路径取得接纳与登记各自终局、Chrome 实际关闭先后、原 B 首绑与首导航、末端动作拒绝或实效、`pending/0` 转一次释放及本地解占。④核对应窗口和 UI。原件所载 Node 证据覆盖 B 创建后失效时零首导航，以及精确快照等定向用例。 [接纳关闭顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:873) · [末端封闭与交还](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:959) · [现有证据边界](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1151) |
| **历史投影与实际收回** | ②、③、原 Authority／UI owner 交付统一归属与权限投影、可信有序 port、机器结账凭证和实际出包的正反例。④与原观察器 owner 取得待审和历史各自的最终 macOS 可见呈现、AX、焦点和读屏尾界。缺哪一端即按原规约保留 `UNOBSERVED`。 [历史出口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:991) · [实际呈现与 AX](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1043) |
| **同候选两条新官网入口** | R27 所载最后一次原生读回仍有磁盘与 Side Panel／Worker 应用 revision 差异，A／B Content、Ego 路由及官网登录待证。开发服务及 Ego 网络由原 owner 恢复，④先重查实际四端和安装六元组，再按手动、Web Flow 顺序取得两套新 Request／Run／Result、同原 B、一次释放及清理封账。官网 A 仍需当次授权。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1124) · [实载条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1138) |

优先修订真实写入边界和两项并发合同，再同步固定清单。后继候选需重新固定并盲评。设计分与同候选实证分别裁决，本轮两道门槛均未关闭。

## 信任与授权

**REJECT · 92/100 · Web Flow R27「信任与授权」独立盲评**

**判断**　R27 低于 95 分设计门槛。可信侧栏、一次许可、有效接纳、B 最终动作与机器结账均有明确边界。仍有两处授权顺序需要明确，且冻结清单无法强制验收几条已点名的真实读取与结账路径。两条实载主链及原生能力另有开放阻塞，候选保持未冻结。

已复算 SHA-256 `a99a0bf1d6112d4c80f107cf7b3973bf26e8d5e79c845b49a1f4e3c197d64b3c`，分段完整读完 1161 行。两条固定向量、A 模板与预期回复字节相符。固定清单实计 386 个唯一键。评审只读核对了原件和相关当前源码。 [R27 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 依据 |
|---|---:|---|
| 可信端口与读者身份 | 20/20 | 真实 `SIDE_PANEL`、原窗与文档、当前注册、可信手势和挑战核销均绑定到实际边界。 |
| 一次许可与交接 | 18/20 | 许可事务和有效接纳有权威顺序。中间的实际 handoff 和有效 arm 缺同等顺序合同。 |
| 撤权、接纳与实际动作 | 20/20 | 对接纳、B 创建和首导航、Worker、Fill／Send 区分权威失效点、实际调用和页面效果。恢复断档保持封闭。 |
| 读取面与客户端收回 | 15/20 | 三类读权和有序 port 的设计清楚。剪贴板最终写入边界有歧义，若干真实回包缺固定验收键。 |
| 机器结账与冻结 | 19/20 | 原键、不可变释放回执及槽复用后的归属判定清楚。效果错配反例未进入冻结清单。 |
| **合计** | **92/100** | **20 + 18 + 20 + 15 + 19** |

### 扣分与最小改正

1. **实际 handoff 和有效 arm 缺权威定序（−2，规格缺口）。** 反例是原许可先合法落账，随后 provider 实际切轮，通知晚于原 Worker 的 `sendMessage`。按第 784–788 行，Worker 仍可能凭旧本地围栏发出一次交接凭证。之后 Authority 拦下 Run，也无法证明旧交接为零。第 815 行要求「复验当下原轮」，但未写明凭证覆盖实际发送与 arm 生效的边界。最小改正是在原 Gate 为两处分别消费覆盖该边界的权威比较或短承诺，明确物理 arm 写入与有效 arm 的区分。验收分别取切轮先行、调用先行和不可定序，读取实际交接、凭证核销、有效 arm 和 `ensureRunner` 差量。 [当前轮权威围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:102) · [原交接规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:784) · [原轮复验](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:815)

2. **剪贴板的撤权锚点有歧义（−2，裁决不唯一）。** 第 1024 行允许已合法送出的画面在失效通知送达前显示。第 1045 行要求失权后的新复制零写入，但原生撤权用例只走已送达通知。反例是用户先合法选中文本，服务端已撤权、通知延迟且租期未到，此时从原生菜单发起复制。规约也未裁决手势在界内、系统 pasteboard 写入跨界的情况。最小改正是明确键盘与菜单共用的最终写入围栏及权威失效锚，并在待审、历史各补通知在途与写入跨界两例，读取原生写入顺序和变更计数。若平台无法执行所选合同，记录该能力阻塞。 [有序 port](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1024) · [原生复制规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1045)

3. **固定清单漏掉独立回包路径（−3，确定缺项）。** 第 1106、1110 行点名 `controllerOperation` 首次、耐久缓存和共享在途回包，以及 `recordResourceRelease`、`retirePreparedArtifact`。386 行清单未给这些路径独立键或强制子回执。代表性反例是 `inputValue` 在撤权之后才从共享 Promise 返回，以及旧下载清理路径回出整个 `attempt` 或 `attemptIds`。当前源码确有这些独立返回分支。最小改正是逐路径绑定固定键或不可省略的子回执，要求实际出包、终端身份、撤权顺序和完整字段检查，并验证删去任一回执时冻结失败。 [固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:328) · [回包规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1106) · [Controller 回包分支](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:1769) · [资源释放回包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/downloads/index.js:718) · [制品退役回包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/downloads/index.js:804)

4. **机器结账的效果错配反例未进入冻结门（−1，确定缺项）。** 第 981 行要求拒绝拟稿证明与隔离发送历史互换。固定表只列各自的清理、重启和槽复用行。取一个同原键结账、Result 文本相同但冻结效果被错误配对的隔离反例，现行清单无法强制保留拒绝回执。最小改正是加入错配固定键，要求原效果凭证、拒绝回执、零 Ledger 合并、原槽和新槽均无变化、零补 Send。 [现有固定行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:459) · [原结账规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:973) · [效果错配反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:981)

### 独立实施与验证阻塞

| 仍缺的同候选证据 | 接手与恢复条件 |
|---|---|
| 生产 provider 的提交因果、终结回复、切轮代次和权威围栏。真实 SIDE_PANEL 一次审批、长期设置零写及定向交接尚无原生回执。 | ②、provider／Gate／可信 UI owner 接线并证明实际发行边界，④取真实回执。 |
| Chrome 站点权限硬撤权与实际调用可定序的原语，T3 原生关闭双序、有效接纳、B 最终动作，以及原 Offscreen 一次退役和释放。 | 原 Authority／Broker／Controller／RunHost／Offscreen owner 用同原键取得实际调用、终结 guard、效果及释放回执。 |
| 全读取面投影、合法 close-only、撤权后原机器结账，以及 E16 两处实际呈现、AX、VoiceOver 和原生剪贴板证据。 | ②、③、原 Authority／可信呈现与原生观察 owner 交付完整实际包和逐源回执，④取原生证据。 |
| 同候选实际 Side Panel／Worker／A、B Content 身份，Ego 原网络与登录，以及两条全新 Request／Run／Result、原 B、一次释放和清理。 | 原开发服务、Ego／网络 owner 与④恢复并实读正常入口，两链各自对账并取得 `sealed`。 |

原件记录的 Node 结果、安装 `ready` 和旧现场回执各自保有原证据效力。**复评条件**是规划者将四项修订纳入后继固定原件。**冻结条件**仍为同一候选四份设计评分各至少 95、实施阻塞均有同候选实证关闭，以及两条全新原始回执齐套。 [当前源码与现场证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1134) · [六段执行表及接手人](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1146)

## Ego UI

## Web Flow R27 · Ego UI 独立盲评

**设计与验收规约 93/100，低于 95 分门槛，保持未冻结。** 已分段完整读完指定原件，实算 1,161 行、262,297 字节，SHA-256 为 `a99a0bf1d6112d4c80f107cf7b3973bf26e8d5e79c845b49a1f4e3c197d64b3c`。全程只读。原件记录的尚未实施和未实载事项单列为阻塞。 [R27 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md)

| 评分项 | 得分 | 评分依据 |
|---|---:|---|
| 原生可信侧栏与交互 | 24/25 | 审阅效果、两类期限、同卡重查、旧控件失效、键盘焦点与未知状态均有可验规则。撤权跨越原生复制写入的分支仍缺裁决。 |
| 原窗、B 绑定与用户找回 | 20/20 | 同窗与原文档绑定、创建 ACK 丢失、移出再移回、查看权消失、同标题标签和 AX 无法映射都有明确停点及原键对账路径。 |
| 观察时序、呈现与 AX | 23/25 | 分开裁决离散读取、锚点同刻和连续覆盖，观察延迟及最终 macOS 呈现都有反证。E03 活动转换锚的区间语义仍有一处冲突。 |
| 取证可执行性与冻结合同 | 26/30 | 配置、环境、原始回执和冻结竞态已有明确结构。固定分母遗漏必验反例，缺尾界反例的封账条件也不可同时满足。 |
| **合计** | **93/100** | **24 + 20 + 23 + 26** |

### 扣分、反例和最小改正

1. **−1，E16 缺复制动作跨越失权的裁决。** 规约明确测试失权后才发起的新复制，也保留用户此前已合法复制的内容。中间还有一支：用户在截止前按下复制，实际 pasteboard 写入在截止后发生。现有两类样本均不能裁决它。把真实复制手势、原生受理和 pasteboard 写入分列，明确哪一边界使复制取得资格。对排队越过撤权的同一动作补一对定序样本，比较原选区、写入差量及标记相等布尔。 [E16 复制规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1045)
2. **−2，E03 的活动转换区间与通用锚点规则冲突。** 假设权威源只能把 A→B 转换夹在 `[100,104]`，A 可确证到 101，B 自 103 起可确证，原系统前台窗覆盖整段。原件允许使用这个保守转换区间，又要求活动状态覆盖整个锚区间。即使原调用因果、转换方向和同窗前台都已获证，正例仍可能被判缺证。给转换锚单列判据，要求同 `operationId` 的 A→B 权威转换、原系统前台覆盖整个转换区间、B 覆盖转换后首次合格读取。保留「转换时错窗、晚读已返回」的失败反例。 [E03 转换锚与通用规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:211)
3. **−2，固定分母漏掉两处 ROI 的重排负例。** 实算清单 386 行，四维键无重复。正文要求待审和历史分别制造「旧正文跑出原 ROI，AX 已清」的恢复首帧反例。清单有两处 `queued-old-first`，但没有固定键或字段要求这两行实际触发重排并读取旧 ROI 外的可见像素。执行者可用原 ROI 内的普通旧帧反例交齐清单，漏测规定的泄漏。为两个 ROI 各固定 `first-frame-relayout-outside-roi`，必取重排触发、同帧 token、最终可见像素覆盖和 AX 已清证据，预期判 `FAIL`。 [固定分母](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:328) · [重排反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1059)
4. **−2，缺尾界反例的合格条件与 `sealed` 互斥。** `process-exits-early` 是必验项。预期触发恰是进程提前退出且原权威尾界无法补证，产品样本必须保持开放。同一清单又要求每份实测保存逐源证据和 `sealed`，冻结逐样本消费必取源尾界。照此执行，正确拒绝封账的反例也无法成为合格证据。为该类用例明确两份回执：被测样本保持未封账且无冻结资格，外层独立见证记录真实触发、实际拒绝、精确进程退出与自身清理尾界。冻结只消费这份外层见证来证明反例通过。 [提前退出与封账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:292) · [必验项](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:382)

### 实施与验证阻塞

| 停点 | 缺证与恢复条件 |
|---|---|
| 实际候选与两条官网入口 | 原件记载同包更新至 0.2.3 generation 6 后已读到 `ready`。其后原生侧栏和 Worker 仍读到 `b6637171c183…`，同期磁盘及扩展资源读到 `2d0c5bda6218…`，等待工具页端口。A/B Content、Ego 路由和官网登录缺同候选回执。原开发服务及 Ego 网络 owner 恢复各自入口后，由④复核四端实际身份和登录，再分别取得新 Request／Run／Result、原 B、一次释放和清理。Web Flow 还须生产 provider 权威见证、真实「仅本次」卡及当次 A 提交授权。 |
| E01W／E03／E11 | 原件记载两个回环旗标仍在初始化前退出 2，三个观察预检模式为 `NOT_WIRED`。夹具及观察器 owner 与④须实证 Chrome、NSWorkspace、AX 三源覆盖，独享 Ego 实例的真实迟到及接手，E03 指定 hold 和真实换页，以及零调用计数和清理尾界。 |
| E15、E09／E13 | 原 Gate 和定向 Node 有部分回执。可信 SIDE_PANEL 端口及原生动作、长期设置零写、实际接纳与撤权双序、原 Broker 接手和 pending/0 后一次释放仍需同候选验证。由原 Gate、可信 UI、Authority／Broker owner 接通，④采原生控件、AX 及原账本。 |
| E12／E16 | 统一读权投影与有序 port、两处 ROI 最终 macOS 呈现和丢弃尾界、真实 AX 清除和焦点、VoiceOver 实际入队／播报尾界均待实证。由②、③、④及原呈现和辅助技术 owner 完成同候选验证。任一必取源无法把观察绑定至原目标和权威边界时，该项为 `UNOBSERVED`。 |

[现场停点与同候选要求](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1124) · [原生预检计划](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:270) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r27-review-candidate-20261203.zh-CN.md:1146)
