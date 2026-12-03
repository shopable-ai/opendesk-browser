# Web Flow R20 独立盲评原文

固定原件 SHA-256 为 2e4cbe9d612d8ae1cfb56e6e483f88ca551737285a498be8827a771149dd4e2b。按产品、架构、信任与授权、Ego UI 顺序为 94／92／94／93，R20 未冻结。

## 产品

## Web Flow R20 产品盲评 · 94/100

R20 距产品设计门槛差 1 分。复算 SHA-256 为 `2e4cbe9d612d8ae1cfb56e6e483f88ca551737285a498be8827a771149dd4e2b`，与交接一致。分段读完原件 526 行。两条正文向量均可解码，A 提交和预期回复的两种写法逐字一致，候选 ID 占位符各出现一次，均无尾 LF，围栏内拟稿与 Web Flow 固定向量一致。本次评分仅依据 R20 原件。 [固定原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md)

| 产品分项 | 满分 | 得分 |
|---|---:|---:|
| 双入口用户操作与拟稿成功闭环 | 20 | 19 |
| 双入口失败恢复与原请求查回 | 20 | 18 |
| 窗口、运行中查看与 B 交还 | 20 | 19 |
| 授权、派发与退役 | 25 | 24 |
| 历史回看、收回与无障碍 | 15 | 14 |
| **合计** | **100** | **94** |

### 扣分与最小改正

| 扣分 | 具体反例与原件依据 | 最小改正及通过条件 |
|---|---|---|
| **−1 · Web Flow 首次入口** | 官网可达、用户已登录，但生产 provider 预检判定能力不足，④ 因而在 A 提交前停下。原件定义了提交后无可信见证的诊断，以及实载人员的停止规则。此时尚无原提交键，用户从「当前任务」看到什么、如何检查恢复，仍未定义。 [预检与原轮诊断](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:47) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:524) | 给出区域级「此站点暂无法验证 Web Flow · 重新检查」。原生正反例分别验能力缺失与恢复，重查只能刷新就绪状态，两例均为零 A 提交、零 Request、零 Run。 |
| **−2 · 「我的」开始收据丢失** | 首次点击后收据写入或读回中断，原侧栏仍在。现规约允许同窗重开后查询未决操作，并定义了旧注册失效后的封存。保持原面板开启时，没有明确的键盘查询入口和收敛规则。实现可能让用户一直看见「开始记录待确认」，必须先猜到应该关侧栏。 [开始状态入口](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:15) · [开始收据与旧注册](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:345) | 在当前面板和同窗重开后的面板复用「查询本次开始状态」。E09 保持原面板打开，分别取迟到收据、权威已封且未发送、仍未知。逐例验证焦点和按钮，未知持续锁定，确证旧键封闭才恢复独立运行，零重复 start。 |
| **−1 · 原 B 打开被确证拒绝** | 「我的」打开原草稿时，Chrome 权威回执确认该次激活未发生，原 B 仍有效。规约只提供「查看原因」，原按钮保持停用。现有 E03 用例检验零补调用，但用户在该分支没有规定的原 B 找回路径。 [确证无效果状态](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:130) · [同窗人工找回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:136) | 将已有的只读同窗位置重查用于手动入口的确证拒绝分支。用同标题干扰页验证用户可手动选中原 B。身份不足时显示不可验证，两例均保持旧操作零补调用。 |
| **−1 · A 关闭后的继续状态** | 合法接纳及执行登记后关闭 A，且此时离准入截止仍有余量。规则表允许在原权限有效时继续，但下一段把「原页面已关闭 · 继续本次拟稿」和恰一 Fill 写成「只有启动截止先到」才出现。同一合法请求的较早关闭缺少明确的产品通过判据。 [关闭顺序和继续条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:311) | 把有效接纳后的准入截止前、后各做一个正例。两例均须显示继续拟稿、同 B 恰一受权 Fill，并关联同 Result 和一次释放。Run 截止或硬撤权先到仍验零 Fill。 |
| **−1 · 收回后的读屏回放** | 旧状态在读取权有效时已交给辅助技术，但尚未播报。随后读权失效，DOM 与 AX 已清，读屏仍可能播报排队的旧状态。原件要求旧播报为零，并覆盖撤权后迟到旧消息，尚缺旧消息**先进入真实读屏队列**的配对样本。 [状态播报](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:21) · [失权时的 AX 判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:436) | 补一例先入队、再失权、后实际播报的隔离样本，分别记录应用提交、AX 收回及实际播报。若无法控制已交给辅助技术的队列，播报内容限于通用状态，并实证失权后没有旧引用、正文或敏感状态被读出。 |

### 独立实施与验证阻塞

以下为原件记录的现场与交接状态，未作为设计扣分。本轮只读原件和校验固定输入，未操作浏览器或服务。

- **同候选运行身份与两条官网链。** 原件载明 0.2.3 更新至 generation 6 且已读回 `ready`。实际侧栏和 Worker 仍与磁盘 revision 不同，A/B Content 未核，Ego 路由与登录仍缺新凭证。两条新 Request／Run／Result、原 B、一次释放和清理回执均缺。④ 在 Ego／网络及 watcher owner 恢复条件后取证。 [现场与候选身份](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:497)
- **窗口与 B。** E01W／回环 E11 的无暂停入口、独立 E03、官网 E11、同版本 Ego 迟到对照、三切点 Chrome／AX、真实激活与零激活计数，以及观察接手和清理尾界仍开放。④ 与原夹具、观察器 owner 负责。 [窗口入口及实载条件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:193) · [执行与交付证据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:516)
- **授权、派发与退役。** 生产 provider 权威能力和可信「仅本次」侧栏尚未接通。还需真实手势、原 Broker 接纳及 close-only 两序、最后动作围栏、原 ACK 丢失、退役接手和后继独立请求回执。②、③、原框架 owner 与④分别补接线、投影和原生证据。 [六段表授权至执行](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:513)
- **历史与收回。** 现有 Node 回执覆盖定向正文截止与精确单项。统一归属及权限投影、机器结账恢复、有序端口短租期，以及两个 ROI 的实际首帧、迟到回闪、AX 和焦点仍待实证。②、③、原 Authority 和观察器 owner 与④负责。 [历史验证合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:479) · [交付证据停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:518)

父任务可将本次 **94/100** 作为 R20 产品角色的独立原始评分。修订采用新的固定候选复评。冻结仍须补齐同候选实施证据和两条新官网原始回执。


## Browser／Controller 架构

## Browser／Controller 架构盲评：92／100

**R20 未达 95 分设计门槛，保持未冻结。** 原件 526 行、167,780 字节，分段完整阅读，审阅前后复算 SHA-256 均为 `2e4cbe9d612d8ae1cfb56e6e483f88ca551737285a498be8827a771149dd4e2b`。两条拟稿向量、A 输入与预期回复的 JSON 解码结果、三项探测 URL 的摘要均已静态核对。评分针对设计与验收规约，以下实载阻塞独立列出。 [R20 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:1)

| 分项 | 得分 | 裁决 |
|---|---:|---|
| 原平台归属 | 23／25 | 保留原 Gate、Broker、Authority、Controller 与 RunHost 的职责。一次许可的持久提交语义仍需落到原存储接口。 |
| 因果并发 | 28／30 | 区分交接送达、实际接纳、执行登记和物理 Worker 构造。抢槽后的继承消费与下一次派发缺少同一事务裁决。 |
| 实现合同 | 23／25 | 原 Run 结账、槽释放和全局 Offscreen 解锁各有独立凭证。迟到证据与发布冻结之间还缺明确的状态转换。 |
| 原始证据闭环 | 18／20 | 区分调用、末端动作、页面效果和实际画面。Chrome／AX 同刻见证缺失时，主样本能否进入冻结仍有两种解读。 |
| **合计** | **92／100** | **满分 100，扣 8 分。** |

### 逐项扣分与最小改正

1. **−2，明确一次许可的持久生效点。** D-03 要求挑战核销和许可原子落账，还允许“租期内已提交、持久读回晚到”继续。现有 Gate 在 `chrome.storage.local` 上执行整行 `set` 后读回，Authority 的原生 IDB `oncomplete` 属于另一存储边界。反例是写在预览租期内发出、应答丢失、Worker 重启后在租期外读到 `approved` 行。相同读回可以来自期限内或跨期提交。**最小改正**是由原 Gate 定义具体持久生效信号，将挑战消费与许可状态纳入同一记录，明确无期限内提交凭证的行只能对账。E15 应保存原挑战、租期、写回执与恢复读回，并核零 handoff。晚到读回的放行分支须有独立的期限内提交凭证。 [R20 §D-03](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:244) · [Gate 写入与读回](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:668) · [Gate 存储接线](/Users/shopme/Documents/workspace/opendesk-browser/src/native-agent/chatgpt-bridge-trigger-gate.js:1441)

2. **−2，把等待继承消费与后继派发资格放入原 `admissionKey` 事务。** 规约明确旧 `dispatchKey` 的封存和一次继承凭证的签发，仍需写明谁原子消费凭证并认领唯一后继键。反例是旧尝试因抢槽确证未接纳，队列先消费继承凭证、尚未持久化后继派发键就崩溃。恢复方无法区分尚未安排后继和后继资格已被领取。即使同一逻辑键最终只允许一个 Run，发送和恢复仍可能卡死或产生两次传输。**最小改正**是在原 Authority 事务内一并核许可与期限、消费凭证、保留唯一后继 `dispatchKey`。E09 在落账前后分别中断并并发唤醒，保存原事务、前后两键、实际发送计数及唯一 Run。后继发送资格已保留而调用不明时，继续走原键对账。 [R20 等待继承](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:73) · [R20 §S4/S6](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:333)

3. **−2，让冻结与迟到证据由同一份耐久样本状态裁决。** R20 覆盖 `sealed` 后更正以及冻结后撤销资格，还缺“审定方已读到合格样本，迟到失效已落账，冻结尚未发布”这一顺序。此时按旧快照发布可得到已冻结状态，而更正处理时尚无冻结记录可撤。**最小改正**是冻结提交引用两条样本的审定版本和更正水位，提交时重新比较，迟到更正按同一候选键推进状态。补取“更正先赢”和“冻结先赢”两种持久回执，分别证明拒绝发布及已发布记录失效，原清理收据保留。 [R20 `sealed` 顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:209) · [R20 迟到接手与更正](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:215)

4. **−2，明确 Chrome／AX 同刻见证对主样本的门槛。** 第 154 行要求无共同有效时段时把共同快照记为 `UNOBSERVED`。主判据只列双重 200 ms 时间窗，并允许离散正例。原件自身的反例已经足够区分两者：Chrome 读到 A 选中时原窗在后台，AX 读到原窗前台时已选 B，两条记录均在预算内。**最小改正**是在 E03 和 E01W/E11 判据中分别列两条离散读回、同刻见证和连续覆盖。凡验收主张为“原窗处于系统前台且原标签选中”，同刻见证 `UNOBSERVED` 要阻止该主张通过。归档两流有效区间与原顺序回执，明确该反例的整例裁决。 [R20 双流反例](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:154) · [R20 主判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:187)

### 独立实施／验证阻塞

| 停点 | 缺证与接手人 |
|---|---|
| 同候选加载与官网入口 | 原件记录 Task 0.2.3 generation 6 已 `ready`。侧栏／Worker 应用 revision 与磁盘不同，A/B Content 标记、Ego 路由和官网登录待证。由原开发环境与 Ego／网络 owner 恢复对应入口，④ 读回同候选身份。 [R20 现场](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:497) |
| 生产 provider 与一次审批 | ②、原 provider 和可信侧栏 owner 须交原 A 提交因果、当前分支、完整终结回复、许可及接纳覆盖，以及接纳后动作与 close-only 的定序凭证。缺生产权威能力时停解析前。现行可信卡仍走持续批准，真实「仅本次」须由④取证。 [R20 生产来源](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:59) · [R20 close-only](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:321) · [现行审批控件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:352) |
| 原 Broker 到执行、退役与清理 | 原 Authority、Broker、Controller、RunHost 和 Offscreen owner 须补真实接手／封存、两种 ACK、B 创建与首导航、末端 Fill／Send 围栏以及原槽和本地等待器的各一次解占。回环 E01W/E11、独立 E03 和同版本 Ego 迟到对照仍待取证。 [R20 回环配置](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:193) · [R20 执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:516) |
| 历史收回与最终交付 | 原 Authority、②、③、④及观察器 owner 须补完整读取投影、槽复用后的机器结账、E16 两个区域的真实首帧／AX 与迟到响应回执。两条新官网链均缺各自的原 Request／Run／Result、原 B、一次释放及 `sealed` 清理回执。 [R20 历史与交付](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:518) · [R20 实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:524) |

本次为只读静态评审。上述缺证仍按原件所列环境和 owner 保持开放。


## 信任与授权

**REJECT · Web Flow R20「信任与授权」盲评 94/100，低于 95 分。**

已复算原件 SHA-256 为 `2e4cbe9d612d8ae1cfb56e6e483f88ca551737285a498be8827a771149dd4e2b`。完整读完 526 行，核对 35 条不同链接及其锚点。两条固定向量可解码，完整 A 模板与预期回复逐字一致，均无末尾 LF。评审全程只读，采用原件及其当前源码和回执引用。 [R20 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 依据 |
|---|---:|---|
| 可信端口与读者 | 23/25 | 绑定真实 `SIDE_PANEL`、原窗、文档与注册。待审披露缺迟到切轮的权威裁决。 |
| 一次许可与派发 | 25/25 | 真实手势、冻结预览、绝对期限和挑战原子核销有明确判据。许可、发送、送达与接纳各有原键及独立回执。 |
| 撤权与在途动作 | 20/20 | 覆盖耐久撤权、Worker 恢复、B 端最终守卫，以及在途已发生、已证无效果和未知的裁决。 |
| 全读取面与收回 | 18/20 | 统一投影、独立租期、实际呈现与 AX 判据明确。下载验收遗漏现有直接回执，并把单响应数组写成可分别续读的块。 |
| 机器结账与释放 | 8/10 | 清明文、槽复用和一次释放的凭证明确。已接纳但从未完成执行登记时，后继结账条件仍有歧义。 |
| **合计** | **94/100** | **23 + 25 + 20 + 18 + 8** |

### 扣分与最小改正

1. **可信端口 −2。待审披露可能跨过实际切轮。** 反例：原可信侧栏保持连接，provider 已切轮，通知晚于一次「重新查看」或预览续签。Worker 本地仍是旧代次，规约中的同步复验、有序 port 和短租期仍可能放出旧全文。原件对许可事务和 Authority 接纳明确要求 provider 权威定序，但对初读、重读和续签没有同等要求。最小改正是在每次待审正文发出和续签的最后边界，要求原轮权威比较或覆盖该次发送的短承诺。缺证时零正文、零续签、零新挑战。E15/E16 加一例「实际切轮先于发送，通知后到」，分别读服务端发送回执和 UI。 [R20 权威围栏](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:61) · [待审读者谓词](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:236) · [续签](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:429)

2. **全读取面 −2。旧下载尝试的查询回执仍可能绕开验收。** 反例：持旧 `attemptId` 的原 Host 在正文到期或全失权后调用 `reconcileDownload`，不读 artifact、不发起下载，仍可能收到 `attempt`、`receipt` 和 `job`。现有 `readArtifact` 则把 `artifact` 和全部 `blocks` 放进同一个 Broker 响应，现路径没有独立续块交付点。最小改正是在 E12/E16 点名 `prepareArtifact`、`prepareAttempt`、`reconcileDownload` 的实际回包，并对现有 `readArtifact` 在整包回复前设最后权限门。以预存旧 ID 验证正文到期、全失权、最终回包前撤权和同 pin 手动正例。 [R20 下载验收](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:481) · [Broker 直接路由](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/broker.js:178) · [整包回包](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/host/broker.js:198) · [下载对账响应](/Users/shopme/Documents/workspace/opendesk-browser/src/platform/downloads/index.js:313)

3. **机器结账 −2。无执行登记的原 Run 缺明确接手分支。** 反例：接纳已提交，初始化失败或 A 关闭使执行登记确证未开始或回滚。原 Result 已存并释放一次，Offscreen 在 Ledger 合并前消失。T3 明确允许这种终局，但后继接手条文要求校验「原登记」，没有说明此处接受哪一种无登记凭证。最小改正是写明两条分支：有登记时核原登记，无登记时核 Authority 的原未登记或 `onabort` 回执，并在两条分支共用原接纳、Result 和不可变释放回执。E13 加一例跨 Host 恢复，要求同键只结账一次、零新 Worker 或业务调用，缺证时继续保留 `UNKNOWN`。 [R20 接纳后登记被拦](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:314) · [后继接手与结账证明](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:383)

### 独立的实施与验证阻塞

以下未实载项未计入设计扣分。

- **②、provider 与可信侧栏 owner、④** 尚缺生产 provider 原提交因果与权威顺序、真实「仅本次」端口和手势，以及拒绝、取消、到期、换代和长期设置零写的原生回执。 [六段表第 1 至 3 段](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:513)
- **Authority、Broker、RunHost、固定 Content owner 与④** 尚缺真实接纳和执行登记双序、最后派发撤权、MV3 恢复、原 Host 退役与一次释放。历史 owner、可信 UI owner 与④仍需实际验证各读取出口、close-only、跨库结账，以及 E16 的呈现尾界、AX 和焦点。 [六段表第 4 至 6 段](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:516)
- **④与 Ego／网络 owner** 原件已记录同包更新后 generation 6、Task `ready`。同候选侧栏、Worker、A/B Content 的实际 revision，Ego 官网连通和登录，以及两条全新 Request／Run／Result、原 B、一次释放和最终清理仍待证。 [现场停点](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:497) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:524)

本轮评审止于 94 分。由 planner 修订并固定后继原件后复评上述三条。冻结仍取决于同一候选通过全部设计门槛、关闭实施阻塞，并交齐两条新入口的原始回执。


## Ego UI

**R20 Ego UI 独立盲评为 93/100，低于 95 分设计门槛。** 实施与实载阻塞另列，未重复扣分。

已完整分段审阅唯一原件，共 526 行、167,780 字节。复算 SHA-256 为 `2e4cbe9d612d8ae1cfb56e6e483f88ca551737285a498be8827a771149dd4e2b`。两条拟稿向量均保留空行及首尾空格。可读 A 模板和预期回复分别与 JSON 原值一致，候选 ID 各只出现一次，结尾均无 LF。三条隔离探测 URL 的摘要也一致。本轮只读，核对范围限于原件和直接链接的现行源码。[R20 原件](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md)

| 分项 | 得分 | 评分依据 |
|---|---:|---|
| 原生侧栏与反馈 | 24/25 | 授权、派发、送达、结果与资源释放分别显示，未知动作沿原键查询。待审卡的 B 目标缺少明确的呈现契约。 |
| 窗口绑定与观察时序 | 23/25 | 原窗及顶层文档绑定、三处锚点、200 ms 预算和迟到反例均可核对。双流离散样本齐全时的主样本裁决仍有歧义。 |
| AX、键盘与读屏 | 23/25 | 待审和历史各有首帧、焦点与 AX 判据。迟到的读屏播报缺少可归因的收据和结束边界。 |
| 实际取证可执行性 | 23/25 | 环境隔离、动作计数与清理顺序具体。剪贴板证据及解绑后的迟到更正各有一个未闭合的取证条件。 |
| **合计** | **93/100** | **24 + 23 + 23 + 23** |

### 逐项扣分

1. **待审卡的 B 目标语义 −1。** 卡片在待审时要求显示「确定的 B 目标」，可访问名称也包含 B 目标，此时原 Run 和实际 B 均未创建。两扇普通窗都有同名页面时，同一句「新对话」可能指原 A 窗内新建后台标签，也可能让用户理解为切换到现有标签。最小改正是把批准前的目标定义为已认证的预定放置与站点，例如「将在发起请求的窗口新建 ChatGPT 后台标签」。绑定后再展示实际 B，E15 增加双窗同名页面样本，同验卡片文案、AX 描述和待审零 B。[审阅卡](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:9) · [B 放置](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:110) · [AX 描述](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:248)
2. **联合切点的通过规则 −2。** Chrome 在锚后 35 ms 读到 A 选中，此时原窗在后台。AX 在锚后 110 ms 读到原窗已回前台，此时已选 B。两个读数均符合 200 ms 预算，也可各自匹配预期。第 154 行要求联合快照为 `UNOBSERVED`，第 187 行的主判据仍容许将三组齐全的双流离散样本判为通过。最小改正是让每个锚点分别输出 `Chrome / AX / 联合 / 区间连续` 四个结果，明确哪些字段控制各入口的通过与冻结。将已有交错反例写成逐字段预期，禁止两个离散 PASS 自动合成联合 PASS。[双流配对](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:154) · [主判据](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:187)
3. **真实读屏的迟到播报裁决 −2。** 撤权前，更新已进入读屏队列。撤权后，DOM 与 AX 已清，焦点也已归位，但读屏在用户结束当前播报后读出旧消息。现有规约要求「旧播报为零」，未规定如何关联读屏实际输出与原读代次，也缺少队列耗尽或取消的结束证据。最小改正是用隔离无敏感标记，记录原更新入队、失效、实际播报开始及结束或取消，明确覆盖撤权前排队、撤权后才开始播报的情况。拿不到可信尾界时，该播报样本保留 `UNOBSERVED`。[播报合同](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:21) · [收回及焦点取证](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:436)
4. **E15 选择复制缺少本次写入收据 −1。** 用同一固定向量复跑时，如果侧栏失焦导致复制未发生，系统剪贴板可能仍含上次的正确文本。读回相等会误报本次复制通过。最小改正是在匹配的原生窗、原侧栏文档和预览选区上，分步记录真实选择、复制及系统剪贴板变更计数；增加「旧剪贴板已等于向量、本次无写入」反例。回执只存变更和相等判定。[E15 固定审阅对照](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:267)
5. **解绑后的迟到更正缺少可判定的交接终点 −1。** 活动标签流已交给常驻接收方，AX 同源接手也已读回，但 AX 接收方在样本 `sealed` 后、冻结裁决前重启，连续性丢失且没有事件可供追加。规约覆盖了迟到事件和接手当时的缺证，尚未明确这类后发断档如何使已归档样本降级。最小改正是明确每条接手凭证的有效期和终止条件，把接手后的重启、断连、覆盖丢失也写成同键更正事件；冻结时逐源读回有效接手或权威尾界。增加 `sealed` 后、无迟到事件但发生断档的反例。[迟到接手与更正](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:213)

### 实施与实载阻塞

- **实际候选与官网入口。** 原件记录 Task 0.2.3 已在 generation 6 返回 `ready`。侧栏及 Worker 的实际应用仍与磁盘指纹不同，A/B Content 的应用 identity 待证。Ego 原代理路径上次失败，官网登录与两条全新主链的原 Request／Run／Result、一次释放及清理均缺新收据。④ 与既有环境 owner 先核同候选应用、连接及登录，再走新入口。[现场读回](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:497) · [实载顺序](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:524)
- **原生窗口与 E01W/E03/E11。** 两个回环 CLI 模式仍待接通。原生离散切点、E03 指定响应屏障、Ego 同版本独占迟到对照、活动与放置观察接手、原 B 人工找回及最终清理都缺同候选回执。④、夹具和 Ego/观察器 owner 分别补证，按实测能力保留 `UNOBSERVED`。[回环配置](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:193) · [Ego 配对](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:183)
- **可信卡、退役与 E16。** 生产 provider 和真实「仅本次」侧栏接线待证，现行源码仍走 `approve-range`。E09/E13 的原 Broker 接手与退役状态，以及 E12/E16 的同窗历史权限、两个 ROI 的真实呈现、AX 焦点和读屏播报，也未以本候选关闭。由原 provider、可信 UI、Authority 和观察器 owner 补齐，④ 取得原生回执。[现行审批源码](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/trusted/CurrentTask.tsx:343) · [六段执行表](/Users/shopme/Documents/workspace/opendesk-browser/projects/webflow/evidence/r20-review-candidate-20261203.zh-CN.md:511)

本角色结论为**未通过设计门槛，保持未冻结**。
