# Web Flow R29 四份独立盲评原文

候选 SHA-256 `1203aacc85220dcaf0998246d157c6853f0aa1ce77231769620f3fb579af4418`。见 [R29 固定原件](r29-review-candidate-20261203.zh-CN.md)。

产品、Browser／Controller 架构、信任与授权、Ego UI 得分为 94／93／92／93。

## 产品

# Web Flow R29 · 产品独立盲评

**94/100，未达到 95 分设计门槛。** 双入口的成功路径、原请求对账和失权后收回已有明确判据。主要缺口是 Web Flow 已交接但尚无可确认 Run 时，用户的停止意图缺少唯一的界面处置。另有四处用户可见反例或清理拒绝条件未被固定验收清单完整约束。

唯一受评原件为 R29。先复算 SHA-256，再分段通读全部 1,324 行。实读 286,341 字节，SHA-256 为 `1203aacc85220dcaf0998246d157c6853f0aa1ce77231769620f3fb579af4418`。两条拟稿向量已解码核对，A 模板末段与预期回复逐字一致，两者均无尾随 LF，Web Flow 向量与围栏参数一致，`send:false`、`returnMode:none`。固定分母实数为 505 行，四维键全部唯一。评审仅依据该原件，未操作浏览器或服务。 [R29 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1)

| 评分项 | 满分 | 得分 |
|---|---:|---:|
| 用户可见操作与双入口失败恢复 | 25 | 24 |
| 窗口、原 B 与查看恢复 | 20 | 19 |
| 授权、派发与退役 | 20 | 18 |
| 历史查回、收回与无障碍恢复 | 20 | 19 |
| 固定验收、清理与冻结 | 15 | 14 |
| **合计** | **100** | **94** |

## 逐项扣分与最小改正

1. **授权、派发与退役 −2。已交接但尚无 Run 时，停止意图缺少唯一可执行的界面合同。** 反例是原 `sendMessage` 已发，原 A 可能已收到，交接 ACK 丢失，尚无可核的 Run。用户立即尝试停止，并在原窗重开侧栏。原件要求先作废许可并尝试停止已知 Run，但真实停止控件须命中 Run／退役键，取消控件又只适用于仍可取消的许可。该分支允许出现「停止待确认」或只有只读查询，两种实现会给用户不同的后续控制。最小改正是给这一状态指定唯一的原请求级操作或明确的只读停点。若允许用户撤回后续推进，需规定控件、实际点击后的持久回执、焦点、同窗重开和迟到 Run 的处置。固定一条真实侧栏反例，证明原键零重复交接、撤回后零后续受保护动作，且仍如实保留已发或未知效果。 [用户停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:63) · [动作资格](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:948) · [交接先行样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:954)

2. **双入口失败恢复 −1。官网入口两个已确证停点的恢复可以被固定清单漏验。** 正文明定分别从「无法连接 ChatGPT」和「请在原标签登录 ChatGPT」恢复，固定清单的官网预检行只列连通未知、登录未知。B 已接纳后遇登录页是另一阶段。反例是官网入口探测明确读到登录页，却不给原标签键盘路径，或者用户手动登录后点击重查意外触发 A 提交。现有两个未知分支用例都可能通过。最小改正是把这两个已确证停点各列独立必验键，记录实际状态、原区域 AX 和焦点、手动恢复、只读重查以及零 A 提交、Request、Run；恢复后仍需当次 A 授权。 [官网就绪与恢复](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:86) · [现有官网预检行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:691) · [B 登录行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:845)

3. **窗口、原 B 与查看恢复 −1。固定清单未锁定迟到重排后找错标签的恢复链。** 原件已规定，同标题标签在提示后重排、通知晚到，用户点到错误标签时该次人工找回判失败，重查后再实际选中原 B 才算恢复。固定清单只有 `reorder`、`same-title` 和 `keyboard-find` 等通用行。实现可在通知及时到达时正确刷新序位，仍在迟到对照中把误选误记为成功。最小改正是固定独立迟到重排行，或为现有行明确冻结必取子回执。须读到旧提示、实际重排先于首次选择、通知晚到、首次身份不符、重查后选中原 window/tab/document，以及全程零程序激活。 [迟到重排的产品判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:203) · [固定窗口样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:416)

4. **历史查回、收回与无障碍恢复 −1。历史暂读失败后的重查分支没有固定验收键。** 正文要求区分详情读取失败与安全行读取失败，明确给出两种反馈、不同焦点和新代次重查，且要求测试重查前撤权和恢复成功。505 行中未见对应的独立固定键，现有 `currenttask-failure-cache-*` 三行固定的是到期、撤权和同 URL 新文档。反例是详情 RPC 暂时失败，安全行仍受权，但界面移走原引用，或将迟到旧详情恢复到重新查询后的卡。最小改正是锁定正文失败留原引用、安全行失败回区标题、重查前撤权、重查后新代次恢复四种结果，以实际焦点、AX、缓存和旧响应零复活裁决。 [历史失败恢复合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1175) · [固定失败缓存样本](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:486)

5. **固定验收、清理与冻结 −1。共享 TaskSpace 交还缺失的负例没有锁定独立见证收据。** `shared-seal-missing-space-return` 预期用例通过，但只列 `rail,authority,cleanup`。原件同时规定缺交还不得封账，且缺尾界或拒绝封账的负例应由外层独立见证结账。反例是业务已结账且其他资源均已清理，共享 TaskSpace 交还回执缺失，归档仍以普通 `cleanup` 字段把该行计作通过。最小改正是在固定行明确内层未封账、外层必须提供 `witness-sealed` 或等价的独立原收据，并验删去交还或外层见证任一项即拒绝冻结。 [共享资源封账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:310) · [内外层结账规则](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:336) · [固定清单行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:411)

## 独立实施与验证阻塞

以下按原件登记，未计入设计扣分。

- **两条全新主链都缺同候选原始回执。** 原件记有 0.2.3 同包更新后 generation 6 和 `ready`。实际侧栏、Worker、A／B Content 同候选应用、Ego 原路由与登录、新的 Request／Run／Result、原 B、一次释放和最终清理仍缺证。④ 与原 watcher、Ego／网络 owner 先恢复并读回当前入口，再按原授权执行两条独立链。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1287) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1322)
- **窗口与找回。** 两个回环 CLI 仍为计划接口。无暂停三锚同刻证据、E03 实际激活和退役后恢复、官网同版 Ego 迟到配对、人工选回原 B 和各源最后收据均待同候选验证。由④、原夹具及观察器 owner 取得原生回执。 [回环接口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:288) · [执行阶段待证项](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1315)
- **授权、实际动作与退役。** 生产 provider 的提交因果、分支和终结回复见证，以及真实可信侧栏「仅本次」尚未接入。原 Broker 的实际接手、Chrome 首导航及实际动作的权威撤权顺序、ACK 丢失、原槽恢复和一次释放仍待实证。②及原 provider、Gate、侧栏、Authority、Controller、RunHost owner 补原边界，③核可见状态，④采实载。 [生产来源停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:104) · [授权与准入待证项](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1313)
- **历史与收回。** 仍缺统一权限投影、合法 close-only、机器结账和独立安全行的原端到端证据。E16 两处侧栏的最终 macOS 呈现、原生 AX、焦点、VoiceOver 尾界及实际剪贴板写入边界也待能力预检和验证。②、③、原 Authority／呈现／辅助技术 owner 与④按各自原入口结账。 [呈现能力停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1208) · [持久结果与交付待证项](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1316)

**本角色结论为设计门槛未过，候选保持未冻结。** 评分权重由本次评审确定。处置上述扣分后，应另固定候选送同版盲评。实施阻塞关闭仍以同候选原始回执为准。

## Browser／Controller 架构

## Browser／Controller 架构盲评 · 93/100

R29 保留了原 Browser Worker、Authority、Broker、Controller、RunHost 和 Offscreen 的职责边界。逻辑接纳键、实际派发键、页面效果、持久 Result 与一次释放可以分别按原键对账。距离 95 分门槛差 2 分。主要缺口是查看动作与退役的排序、Locator 编辑的末端作用边界，以及部分正文必验反例缺少独立冻结键。候选应保持未冻结。

已复算并完整通读指定原件。原件为 **1,324 行、286,341 字节**，SHA-256 为 `1203aacc85220dcaf0998246d157c6853f0aa1ce77231769620f3fb579af4418`。两条拟稿正文解码后分别为 85 和 88 个 UTF-8 字节。A 模板与机器字段逐字一致，预期回复与模板围栏逐字一致，两者均无尾随 LF。固定清单有 505 行、505 个唯一四维键。本次为只读静态评审，运行缺证单列。 [R29 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md) · [固定向量](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:134) · [固定清单](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:352)

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 原平台归属 | 25/25 | Gate 管许可，Authority 唯一裁决逻辑接纳及释放，原生命周期 owner 管全局 Offscreen 创建与关闭。机器结账凭证与产品读取权独立。 |
| 因果并发 | 23/25 | 接纳、执行登记、构造、执行与退役各有原终局。查看动作尚缺与退役生效共享的顺序。 |
| 实现合同 | 23/25 | 六元组、目标代次、绝对期限和终局裁决明确。普通输入分支的后续事件仍缺可执行的动作合同。 |
| 原始证据闭环 | 22/25 | 两条主链的身份、业务计数、清理和源尾界定义明确。冻结清单遗漏两组独立反例。 |
| **总分** | **93/100** | **25 + 23 + 23 + 22** |

平台归属评分所据为原接纳日志、全局 Offscreen 围栏、机器结账和产品读取投影。 [原 Authority 接纳](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1056) · [Offscreen 围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1093) · [机器结账](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1127) · [历史投影](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1150)

## 逐项扣分

1. **−2 因果并发｜运行中查看缺少与退役提交共序的激活资格。** 反例是最后一次 Authority 读回仍为 held，原退役事务随后提交 pending/0，本地失效信号尚未到，查看处理器调用 `tabs.update`。R29 要求退役先行时零调用，但给出的最后同步检查只覆盖已知槽状态。当前入口也在 Authority 读回和最后本地检查后直接调用 Chrome。最小改正是在原 Authority 的退役裁决边界上为同 `operationId` 签发覆盖实际调用的一次资格。执行端无法取得该覆盖时封调用。补取退役提交先于调用、调用先于退役、无法定序三例，保存原事务终局、资格核销与实际 `tabs.update` 差量。 [查看判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:47) · [查看操作日志](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:197) · [当前查看实现](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/webflow-execution-view.js:54)

2. **−2 实现合同｜普通输入分支的末端副作用只细化到 setter。** 当前 Locator 在写值后还分别发出 `input` 和 `change`。反例是 setter 在权内执行，绝对截止在 `change` 之前到达，而站点订阅的 `change` 仍会推进业务状态。R29 细分了 focus、scroll、选区、实际编辑与 click，却未指定这两个事件何时受权、怎样结算部分成功。最小改正是让原 Controller 与固定 Content 明确每个真实作用边界及其覆盖凭证。若沿一个受权同步操作覆盖整段，则证明覆盖持续至最后事件。若分步裁决，则保留已写事实、封住后续事件，并按原键报告部分效果。补取 setter、两次事件、站点效果与零补派的独立序号。 [逐边界合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1014) · [当前普通输入分支](/Users/shopme/Documents/workspace/opendesk-browser/src/scripting/packaged/locator-dom.js:363)

3. **−2 原始证据闭环｜清理前末端排空的三种终局缺少独立冻结键。** 正文要求最后 commit 越过清理准备时，分别证明 B 端确证拒绝、实际完成及端证丢失。固定表的两个 `late-commit-*` 键按 Host 消失前后区分，无法单独强制上述三个末端终局。反例是 B 端证丢失的样本从未运行，表内既有键仍可填满。最小改正是为三种终局各固定键及必取源。保存 Browser 派发、B 末受理序号和实际终局、清理顺序。缺端证的样本以独立外层见证证明被测样本保持开放，并验证删去任一键会拒绝冻结。 [末端排空](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:316) · [外层见证合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:336) · [现有迟到用例键](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:655)

4. **−1 原始证据闭环｜A 与终结回复的尾随 LF 缺独立冻结键。** 正文要求分别测试 A 多一个 LF 和回复多一个 LF。表中只有通用 `fixed-a-change` 与 `fixed-reply-change`，各自可由普通字符变化或删除尾空格填满，两个 LF 边界仍可能漏测。最小改正是分别固定变体键。A 变体留逐字读回及零提交，回复变体留同原提交、权威终结回复及零候选后续，并验删任一键拒绝冻结。 [尾随 LF 合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:154) · [现有固定向量用例键](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:846)

## 独立实施与验证阻塞

| 边界与接手方 | 关闭所需的同候选原证据 |
|---|---|
| **实际应用与两条主链** · ④、唯一 watcher owner、Ego／网络 owner | 原件记录 Task 0.2.3 generation 6 已读回 `ready`，同候选四端实际应用、Ego 原路由及官网登录仍待证。两条新入口各需原 Request／Run／Result、原 B 逐字读回、零 Send、一次释放和完整清理。V2 另需待审零 Run、可信仅本次批准后恰一 Run、零 A 程序回填。 [现场记录](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1287) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1322) |
| **生产 provider 与可信一次审批** · ②、原 provider／Gate／可信侧栏 owner、④ | 原提交因果收据、分支切换代次、完整终结回复，以及许可、handoff、接纳和实际动作所需的权威排序。现行原生审批入口仍显示持续批准。须取得真实 SIDE_PANEL 一次许可、定向送达与核销、长期设置零写的原回执。 [生产能力停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:104) · [当前审批控件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343) |
| **准入、实际动作与退役** · 原 Broker、Authority、Controller、RunHost、Offscreen owner | 真实 Broker 的接手／封存和双 ACK 对账，原 IDB 有效接纳及执行登记，Chrome 创建／首导航，B 每个最终动作与撤权顺序，以及同 Result、pending/0、一次释放、原等待器解占和新独立请求。现有隔离 Authority 与 Node 回执覆盖原件列出的局部行为。 [准入与 B 绑定](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1314) · [执行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1315) |
| **窗口锚点、历史与收回** · ②、③、④、原 Authority／观察器／原生呈现 owner | 回环计划入口、官网 Ego 三锚及同版迟到接手的实际源回执。历史需同 Result 的统一权限投影、合法 close-only、清明文后同键机器结账。E16 待审与历史均需原租期、最终 macOS 表面、AX／焦点和适用读屏尾界。 [计划入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:288) · [最终呈现预检](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1216) · [持久结果与交付](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1316) |

R29 的保守策略会让部分旧请求长期停在同键对账，也可能延迟新请求。原件已明确这项代价，并把旧 Run 的一次释放与全局 Offscreen 解围栏分开。复评应以另行固定的后继原件核对上述四笔改正。冻结仍须独立取得同候选的实施与原始回执。 [全局围栏与恢复条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1093) · [冻结条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:3)

## 信任与授权

**REJECT · 92/100**

R29 的「信任与授权」设计未达到 95 分门槛。需要修订四处：原窗权限在 B 最终动作前的裁决、在途旧响应的首次披露、安全引用的剪贴板出口，以及固定验收清单的覆盖范围。当前实现与实载缺证单列，未计入设计扣分。

唯一受评原件已完整读取并复算，共 1,324 行、286,341 字节。SHA-256 为 `1203aacc85220dcaf0998246d157c6853f0aa1ce77231769620f3fb579af4418`。固定验收清单共 505 个唯一键。A 模板的预期围栏与固定 Web Flow 拟稿向量一致，两个字段各有一个替换位且无尾随 LF。[R29 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 依据 |
|---|---:|---|
| 可信端口与读者身份 | 20/20 | 真实 SIDE_PANEL、原窗与文档、注册代次及 provider 原轮，贯穿预览、挑战签发和许可核销。 |
| 一次许可与交接 | 20/20 | 完整冻结参数、可信手势、一次挑战和绝对许可期限均有明确边界。许可、实际派发、送达和接纳分别取证，长期设置零写。 |
| 撤权与最终动作 | 23/25 | 许可、政策、安装、Chrome 站点权和 provider 都有最终动作裁决。原窗放置仍有一个动作前的权威缺口。 |
| 全部读取面与收回 | 21/25 | Authority 统一归属和投影，覆盖单项、列表、旁字段、下载和回包。首次披露与安全引用复制各缺一道终端约束。 |
| 机器结账与验收规约 | 8/10 | 同键冻结证明和不可变释放回执支持清参数、重启、槽复用后的结账。固定清单容许若干独立安全断言缺失。 |
| **合计** | **92/100** | **20 + 20 + 23 + 21 + 8** |

### 四项扣分与最小改正

1. **−2 撤权与最终动作。B 可以在 transport 后、实际写入前离开原窗。** D-02 要求原窗身份约束每个副作用，但允许以最后一次 Chrome 点读和 Worker 已知事件裁决。反例是 transport 时 B 仍在原窗，随后同一个 tab/document 被移到另一普通窗，事件晚于 B 的 setter。此时文档、许可和站点权都可仍有效，最终 guard 仍可能写入另一窗。事后按原键记 UNKNOWN 只能说明结果证据不足。最小改正是明确把原窗放置列入实际动作的必要权威凭证，覆盖 transport 之后直到 setter/click。缺覆盖时封该动作。增加「实际移窗先于 setter、通知后到」与「setter 先于实际移窗」的配对，逐项核真实动作计数。[D-02](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:213) · [最终动作围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:998)

2. **−2 读取面。已合法出包的旧正文可以在权威撤权后首次出现。** T5 在发送端核权，客户端依赖有序端口及最长 5 秒的租期。反例是正文获准出包后，权威先撤权，正文随后第一次到达并渲染，失效帧再到。按现有顺序和租期，这次全新的披露可以通过。最小改正是给首次展开、重开恢复和新代次首次提交增加覆盖实际呈现边界的授权条件。缺覆盖时保持遮蔽。保留已经合法呈现的旧画面按 E16 计时收回，单独验「合法发送 → 撤权 → 首次渲染 → 失效帧」的顺序。[有序端口与租期](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1179) · [E16 呈现裁决](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1206)

3. **−2 读取面。可复制的安全引用缺少最终剪贴板写入约束。** 原件明确把请求引用当作可收回字段，也明确提供复制。E16 的剪贴板规定覆盖待审和历史正文的选区，但未规定列表或安全行独立复制引用的出口。反例是正文早已到期、安全行仍在短租期，用户点击复制引用，安全权先失效，系统随后才写入旧引用。最小改正是让复制引用复用最终写入裁决，绑定原行、安全读代次和安全截止。增加安全行无正文展开时的合法复制、撤权通知迟到及界内手势跨截止写入三例，实读 pasteboard 计数和标记。[复制请求引用](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:25) · [独立安全行租期](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1185) · [剪贴板规约](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1200)

4. **−2 验收规约。505 个固定键无法单独强制几项正文规定的安全反例。** 例如，E15 固定表有待分流及分流提交未知时调用旧批准路由的两行。正文还要求同一个 R **已耐久分流为逐条审阅**后，用真实旧可信卡调用原 `approve-range`，核长期设置与所有业务差量为零。这是第三种事务状态，现有旧路由实际可进入 `v2-approve-pending`。类似地，正文要求 Worker 退出期间真实移除再恢复站点权限，并与具有连续凭证的普通回收配对，固定表无对应的独立键。最小改正是补齐这些可单独封账的键，或在现有行下固定必取子项并将其纳入摘要。删除任一子项时，冻结事务必须拒绝。[固定分母合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:352) · [旧路由固定行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:708) · [正文旧路由要求](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:885) · [跨 Worker 撤权对照](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:979) · [现行旧路由](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-fixed-bridge-host.js:761)

### 独立实施与验证阻塞

- **生产 provider 与可信审批。** 原件记载已有 Gate `cardRevision`、一次许可等定向 Node 证据。生产 provider 原提交因果、分支代次和覆盖实际边界的权威能力，以及真实 SIDE_PANEL 一次许可仍未接线取证。②、原 provider 与可信侧栏 owner 接手，④取得 E15 同候选原端口、手势、许可、交接和长期零写回执。[阶段 1–3](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1311)
- **准入、撤权与退役。** 原件有创建 B 后失效、零首导航的定向 Authority 证据。真实 Broker 接纳和登记、A 原生关闭双序、各源实际撤权、最终编辑边界、原 Offscreen 接手和一次释放仍开放。由 Authority、Controller、Broker、RunHost 和 Offscreen owner 补齐 E09/E13 原调用、终结与恢复回执。[阶段 4–5](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1314)
- **读取与收回。** 正文硬截止及精确单项快照有定向证据。持久归属、统一投影、close-only、最终出包、机器最小结账需逐出口实证。现行快照的 `run/runs`、下载旁字段及 Broker 的 `{artifact,blocks}` 应捕获完整实际返回。E16 还需原端口、macOS 最终呈现、AX 更新、读屏尾界及原生剪贴板回执。②、③和原 Authority／可信 UI owner 接线，④与原生观察 owner 取证。[现行快照](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/controller-methods.js:266) · [下载实际返回](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/broker.js:198) · [阶段 6](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1316)
- **同候选主链。** 原件报告 0.2.3 generation 6 已读到 `ready`，实际侧栏、Worker、A/B Content 与候选的同版连续应用，以及 Ego 原路径与登录仍待④实读。两条全新入口均缺原 Request／Run／Result、原 B、一次业务释放和清理回执。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1287) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1322)

设计复评以包含四项改正的后继固定原件为准。冻结还须达到四份独立评分各至少 95 分，同候选关闭全部必验阻塞，并交齐两条新主链的原始回执。本轮只读，无浏览器或服务操作。

## Ego UI

# Web Flow R29 · Ego UI 独立盲评

**93/100，未达到 95 分设计门槛。** 已逐段读完固定原件的 1324 行。复算 SHA-256 为 `1203aacc85220dcaf0998246d157c6853f0aa1ce77231769620f3fb579af4418`，与指定值一致。固定清单有 505 行、505 个唯一四维键。评审全程只读，未操作浏览器或服务。 [R29 固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md)

| 分项 | 满分 | 得分 |
|---|---:|---:|
| 原生侧栏与可信交互 | 20 | 19 |
| 窗口归属、原 B 与找回 | 20 | 19 |
| 观察时序与样本裁决 | 20 | 18 |
| 原生 AX、最终呈现与读屏 | 20 | 18 |
| 取证可执行性与环境归属 | 20 | 19 |
| **合计** | **100** | **93** |

R29 已把原窗、原标签、顶层文档和激活操作键绑定到原 Run；把离散读回、业务锚点同刻证据和连续覆盖分别裁决；把最终屏幕、AX 公布和实际读屏输出各自取证。以下扣分针对规约可能放过的具体回归。尚未实施或实载的项目另列。

### 扣分与最小改正

1. **原生侧栏 −1。长审阅的恢复链缺少逐阶段冻结凭证。** 正文要求同一有效正文租期内分别证实旧挑战有效、已失效且新挑战未发、用户主动取得新挑战三个分支，各为一次、零次、一次许可。固定清单只有通用 `old-challenge` 和 `slow-review` 键，后者也未将 Authority 与实际语音列为必取源。反例是旧 Enter 确实被拦，用户从「准备本次批准」却无法用下一次 Tab 到批准按钮。一次普通批准和一次旧卡拒绝仍可填满通用行。最小改正是给三阶段固定子键或强制子回执，在过期后恢复分支联读同卡 revision、仍有效的正文读代次、新挑战、实际读屏和逐键焦点、原许可及交接差量。 [长审阅判据，第 915 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:915) · [固定行，第 714 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:714)

2. **窗口与原 B −1。稳定顺序下找回成功，无法约束提示发出后的重排竞态。** 正文要求「视觉序位明确但 AX 无法唯一映射」和「重排通知晚到、用户凭旧提示选错」两个独立对照。固定清单只列 `keyboard-find` 和 `reorder`，均预期 `PASS`，未要求保留第一次误选的失败回执。反例是位置提示为「第 3 个」，两个同标题标签在按键前交换，通知晚到。用户初次选错，重查后选对，归档若只记最后选中的 B 就会通过。最小改正是把 AX 歧义、迟到重排误选和只读重查后的恢复各固定一行，分别核 AX 映射或实际选中身份，并保留零程序激活回执。 [原 B 找回判据，第 203 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:203) · [E11 固定行，第 416 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:416)

3. **观察时序 −2。两个关键误判路径未进入可核销的固定分母。** 正文要求测「三源在预算内但状态错开」和「曾有共同有效时点，却未覆盖业务锚」。现有提前、迟到、单流超界及区间未覆盖行，无法要求实际命中这两个事件次序，E03 也没有对应固定行。反例一是 Chrome 读到 A 选中时 Ego 已失去前台，系统读回 Ego 前台时已选 B，所有读数仍在 200 ms 内。反例二是三源曾共同证明状态正确，用户随后在 Fill 锚前切走。最小改正是对 E01W、E03、E11 固定这两类对照，持久化各源离散区间、共同有效区间、锚区间及实际变更原回执。第一例共同快照缺证，第二例共同快照可通过而锚点独立裁决。 [共同快照与业务锚判据，第 227 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:227) · [固定窗口样本，第 362 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:362)

4. **AX 与读屏 −2。主动撤权的语音跨界锚可被不同解释。** 正文同时要求服务端失权后零旧字段播报，并使用「主动撤权实际失效到达」表述读屏锚。两个 ROI 的 `voiceover-field-crosses` 行要求 `port,ax,voiceover`，未强制记录 Authority 实际生效时刻及 `anchorKind`。反例是 Authority 在 0 ms 撤权，原生队列在 40 ms 播出旧字段，可信端口在 80 ms 收到通知。按权威失权时刻裁决为 `FAIL`，按端口实收时刻裁决则可通过。最小改正是明确语音使用哪个权威时刻，将视觉实收预算单列。对两个 ROI 固定主动撤权晚通知、静默到期及暂停跨期的语音行，强制关联权威截止、端口实收、实际字段输出区间、原 AX 公布和队列尾界。 [读屏跨界规则，第 37 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:37) · [历史与待审固定行，第 783 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:783) · [视觉预算，第 1206 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1206)

5. **取证可执行性 −1。E16 的 CFT 结果缺少对 Ego 侧栏表面的适用裁决。** 原件限定 E16 在固定 CFT/native 环境，官网 Ego 主链另取窗口、AX 和业务证据。冻结清单未要求证明两环境使用等效的原生侧栏合成、AX 公布和暂停恢复路径，也没有 Ego 两处表面的撤权可见性样本。反例是 CFT 恢复首帧干净，Ego 嵌入窗口恢复后仍保留一帧旧侧栏表面，两条官网拟稿也都能成功。最小改正是增加一个冻结条件，逐项实证两环境的相关原生路径等效；无法证明等效时，在同版本隔离 Ego 对待审和历史各补一条带实际最终呈现、AX 和焦点的撤权或恢复门，并保留各环境原回执。 [E16 能力预检，第 1216 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1216) · [环境边界，第 1320 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1320)

### 独立实施与验证阻塞

| 停点 | 原件所载缺证、接手人与恢复条件 |
|---|---|
| **真实候选与官网就绪** | 原件载同包更新到 0.2.3 generation 6 后 Task 已读回 `ready`，但侧栏和 Worker 实际 revision 仍与磁盘不同，A/B Content、Ego 原路由和官网登录缺同候选原回执。原 watcher owner 沿现有安全应用链恢复，由④读回四端 revision、安装六元组、路由和登录。 [现场与源码状态，第 1287 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1287) |
| **原生窗口、三锚与 E03** | 回环两种 CLI 模式在原件中仍是计划接口，三源权威有效区间、Ego 隔离迟到对照、跨解绑接手和最终尾界尚缺实证。④、原夹具及观察器 owner 先取隔离能力原回执，再分别执行无暂停回环与独立 E03 的指定响应 hold。 [回环与能力探测，第 288 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:288) · [观察接手，第 318 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:318) |
| **真实一次审批、执行与退役** | 原件载生产 provider 和真实可信侧栏尚未接入原 ingress，实际授权、交接、准入和原 B 最后动作边界仍开放。②与原 provider、Gate、Foundation 和 Controller owner 接线，③补可见投影，④取 SIDE_PANEL 原手势、账本、B 实际动作和同 Run 退役回执。官网 A 提交仍须当次授权。 [六段表，第 1311 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1311) |
| **E12/E16 回看与收回** | 两处表面的有序 port、当前读代次、最终 macOS 呈现和排队帧尾界、原生 AX 公布、读屏队列尾界及键盘／菜单实际 pasteboard 边界仍缺同候选实证。②、③和相关原生呈现及辅助技术 owner 先定位最早缺证端，由④逐 ROI 验证实际恢复首帧、焦点及尾界。 [回看收回，第 1198 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1198) |
| **两条全新入口与清理** | 原件未载两条新链的原 Request／Run／Result、原 B、一次释放及最终 `sealed`。④按原定顺序取得两条独立主链，分别核对六段和清理终态。 [实载顺序，第 1322 行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r29-review-candidate-20261203.zh-CN.md:1322) |

**本角色裁决为 R29 设计未过门槛，候选保持未冻结。**
