# Web Flow 固定候选与实载核验

## 候选与现场身份

- 2026-12-03 起审时，现有 `main` 从 `597ea8b7659358ae2f77823ad52228cd85b72903` 经过 `53db8331a2180d90e4283a28a6e58e31559bfbe4` 推进至 `d17e4fdcdd7cdeb2cb849cfdf848396d0de71c30`。工作树仍含并行改动。起审 watcher PID 91575 随后退出。经原 owner 恢复，最新复核唯一 PID 44095 监听 43119／43120，`dist/development` 的磁盘 revision 为 `2d0c5bda62180c0557a60c838734097480f684e2b3ac0a1d16078f1a4f1e0924`，162 项文件摘要一致。原生实际应用见下文现场回执。
- R17 共 138,167 字节、431 行，严格 UTF-8。SHA-256 为 `db939229f74d969db96069cc6368e2f37ee7330f386a25d938c8103de070008b`。核对 35 个 Markdown 链接目标文件。两条固定向量和完整 A 模板经本地解码，替换唯一占位符后由现有 V2 结构解析器逐字读回。删去一个尾空格仍可结构解析，但与固定 Web Flow 向量不等。该检查发生在 Node，生产 Worker 的固定回复限制待现场证据。[R17 原件](r17-review-candidate-20261203.zh-CN.md)
- ④ 在原 Ego TaskSpace 16 的可信目录点击一次「确认更新安装」。12:44:22 的原生 `diagnostics.snapshot` 返回 ready。原安装 `aa3663d9…9027`（回执脱敏）的 `chatgpt.conversation.create` 0.2.3 从 generation 5 到 6。Manifest SHA-256 为 `fb95e65808513aa3116cdeb7f6e87a4414a344721fe6e2e3dd3a9c045674c20b`，source SHA-256 为 `05555aaad0ad9a6bccd2aae7b67490576c7215e106d13670d847b1a1000f341c`，范围为 `https://chatgpt.com` 和 `page.automation`，额外网络 origin 为空。原任务 Request/Run/Result 在操作前后均为 18/19/19。业务槽和预览槽为空。更新尝试与读回文件 SHA-256 已核对清理回执的登记值。[原生点击](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-attempt-2.0.7.json) · [更新后读回](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-rebind-readback-2.0.7.json)
- 原扩展 `ccfcjegpkdlgbclopjmadlcjedelidmf`（GrayDove Developer 2.0.7）的 Worker 和侧栏应用 `b6637171c1839c46c8808dfb1fb955eda33f612047cf3c2e6527c5521be1dc74`。Worker 等待全部工具页连接，侧栏折叠区读回更新保留。A、B Content 应用版本均为 UNOBSERVED。同一设计原件、生产相关源码、观察器摘要和实际四处应用版本尚无完整映射。[④ 现场记录](../../../artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json)
- 同一 Ego 路径的官网和公网对照都在登录前报 `ERR_PROXY_CONNECTION_FAILED`。同机 7897 代理经命令行访问两站均为 HTTP 200。临时探测标签已关闭，原目录标签 1114147059 和窗口 1114147058 已交还用户，原生 UI 租约已释放。两条入口没有新业务清理回执。[④ 清理与路由回执](../../../artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json)

## 两条入口的六段执行表

| 阶段 | 非 ChatGPT 独立调试窗「我的」→ 官网拟稿 | 官网 V2 → 后台 B，零回填 |
|---|---|---|
| 1. 接收解析 | 已证原目录可读、固定手动输入本地解码。无新普通调试窗的可信运行点击。④在实际版本与 Ego 路径就绪后打开非 ChatGPT 启动页，从参数区逐字读回再执行一次。 | 固定 A 模板和 V2 围栏在 Node 解码。Ego 在登录前停，零新 A 提交。Ego／网络 owner 恢复原路径、②及原 provider owner 确证原轮提交／分支／终结回复后，由④确认官网登录与当次提交授权。歧义和超时按原轮停点观察。 |
| 2. 唯一匹配 | 已证原安装 0.2.3 generation 6 ready，证据中安装 ID 脱敏。④与①在新手动点击收据读全六元组和候选实际 revision。 | 已证 readiness 恢复，无同一原轮的唯一匹配记录。②核注册、安装和匹配原因，④从原可信侧栏按本轮引用读全六元组。 |
| 3. 授权 | 无原手动可信点击持久收据。原可信侧栏与 Authority owner 核首次同步锁与原开始收据，④从实际参数区对账同键、零重复。 | 既有 Node 证据只覆盖 Gate 原语。无生产 provider 见证、可信一次卡或原许可。原侧栏与 Authority owner 接实际端口，④见待审零 Run 及真实「仅本次」卡再获准操作，仍为持续批准即保留待审。用原账本实证拒绝、重复、取消、过期、撤权及换代。 |
| 4. 准入和 B 绑定 | 无新 Run、原 B 或原槽。①与④先跑 E01W／E11 无暂停回环，再跑独立 E03。现场须读原 B 自持槽起的窗、tab/document、A 与启动页、Chrome 活动标签和系统前台。 | 无新 Run、原 B 或原接纳回执。原 Authority／Broker／RunHost owner 和②验 E09/E13 事件双序、首导航围栏、ACK 丢失与退役。④逐项读同一原窗的后台 B、原槽和接纳键。 |
| 5. 执行 | ① 独立夹具证逐字拟稿和零发送。现场无 B 首写与读回。原 Controller owner 验实际派发围栏，④取空 composer、首写、逐字读回及零 B Send。连续前台若只有离散样本仍为 UNOBSERVED。 | 官网未有 B 首写、零 Send 或 A 零回填的成套计数。原 Controller／Content owner 证失效零派发，已派发按原键结账；④对照同一原 A/B 和 Request/Run，取实际调用及站点动作计数。 |
| 6. 持久结果与交付 | 无新 Result、一次业务 release 或原 B 交还。Authority owner 与④读原 `snapshotControllerRun` 的同 Run Result、一次释放、原 B 可打开或失效反馈，以及本例清理回执。保留正常手动历史。 | 原历史正文硬截止、指定单项读回只有定向证据。②、③与原 Authority／可信 UI owner 接同源权限投影及结账凭证，④复验 E12/E16，再读同一原 Result、一次业务释放、原 B 与本例清理。 |

## 三组关键 UI 的实证门槛

| 组 | 当前缺证 | 下一项与失效裁决 |
|---|---|---|
| 窗口及两条入口 | 专用 `--webflow-window-draft`、`--webflow-window-view` 尚缺正向入口回执。两条现场均缺原 Request/Run/Result，实际 revision 未齐。 | ①与④用专用回环验证原槽与 B，主样本无暂停，E03 单独验证 hold 和运行中查看。④采不同事件源的活动标签／系统前台，另测切走返回、事件迟到。原 B 或观察边界证据缺失标 UNOBSERVED。 |
| 授权、派发及退役 | 缺生产 provider、真实 SIDE_PANEL 端口和最后实际围栏，以及原 Broker 的接手与退役回执。较早 Node / 离线回归仅随环境引用。 | ②及原接线 owner 用实际原键区分派发与送达；④读零准入或原 Request 对账结果、接手槽恢复或解除、pending/0、一次释放、新请求可进行和旧项零补派。未知保留原键。 |
| 历史及收回 | 缺持久归属、所有读取面投影、原 Offscreen 机器凭证、可信有序 port、客户端租期／缓存／AX。 | ②、③及原接线 owner 先完成同源投影和原键结账，④验两窗／新文档／换代／到期／撤权／scope 与手动历史。E16 对照迟续签、丢通知和暂停跨截止，记录权威截止、最后旧帧、恢复首帧及 AX／焦点。缺观测端标 UNOBSERVED。 |

历史只读请求 `9631f561-bb94-43a6-bdfe-b2e090fa61b4` 曾记录 Fill 调用一次、`No tab with id`、已释放及零 Send。Fill 实效及失联原因未知。[历史只读对账](../../../artifacts/webflow-ego-acceptance-20261203/old-request-reconciliation.json)

架构盲评指出另一个需要原 Authority 和 RunHost owner 验证的结果出口。`finishControllerSettlement` 当前用快照结果 ID 检查后返回原 `answer`，RunHost 把 `settled.result` 纳入返回。若 Web Flow 安全投影保留 Result ID，这个条件本身不足以裁决正文是否可读。已核对源码形状。正文到期后的实际 finish 与 ACK 恢复仍待实证，按 E12/E16 查同 Result 字段、一次释放及正常手动结果。[Authority](../../../src/platform/host/controller-methods.js#L2142) · [RunHost](../../../src/run-host.js#L220)

## R17 盲评扣分与 R18 处置

产品 93，Browser／Controller 架构 91，信任与授权 92，Ego UI 92。四位在同一固定原件上独立评分，R17 保持未冻结。R18 SHA-256 为 `2fa47927d504346798dd4ae97c7c5d18c044cbbef1b21b6ff6b34742c03b57d5`，148,020 字节、460 行。两条固定向量和完整 A 模板与 R17 字节一致，35 个文中本地链接指向已存在目标。以下处置已写入 R18 规约，现场和源码改动仍需对应 owner 实证。[四份评审原文](r17-independent-reviews-20261203.zh-CN.md) · [R18 原件](r18-review-candidate-20261203.zh-CN.md)

| R17 扣分 | R18 处置及待证 |
|---|---|
| 产品 −2 手动尚无引用、−1 交还定位、−2 等待跨授权期、−2 同连接历史读取失败 | 同参数区加无引用只读重查。折叠标签组由用户展开后从原卡重查。资源等待按权威接纳事实分支。历史按正文和安全行独立恢复。E09/E11/E13/E16 验真实交互、读回和旧响应阻断。 |
| 架构 −3／信任 −3 完成回包 | 原 Authority 与 RunHost 的 V2 完成、恢复回包只返回原机器结账状态。E12/E13/E16 对照到期、落盘后回包前撤权、丢 ACK、原安全行与手动结果。 |
| 架构 −2 接纳与登记事务、−2 隔离 Send、−2 迟到放置接手 | 将两笔 IDB 事务分别核原生终局和差量。结账证明冻结原许可效果，隔离 Send 可按该证明对账。解绑前由原放置权威签接手回执，用同键接实际迟到更正。E09/E13 核无重发、槽复用及旧项释放。 |
| 信任 −3 close-only、−2 Authority 参数副本 | 原 provider 的权威原轮顺序须覆盖关闭转换。原执行副本由 Authority 在原围栏内读取和清除，硬撤权封读取并耐久确认清理。E12/E13/E16 验先切轮后关闭、错序、重启、到期仍合法运行和清理结账。 |
| Ego UI −2 三切点、−2 卡片 AX、−1 键盘恢复、−1 E16 AX 预检、−1 Ego 隔离、−1 sealed 迟到更正 | 两独立无暂停采样源按原锚和校准选读数。界面明确可访问关系、期限、次序和原卡重读。预检原 AX 窗／文档和校准。迟到配对须实际独享 Profile／进程且注入只命中隔离订阅。另取解绑后的接手与原样本更正。④按 E01W/E03/E11/E15/E16 归实际回执。 |

## R18 盲评扣分与 R19 处置

产品 93，Browser／Controller 架构 93，信任与授权 93，Ego UI 94。R18 未冻结。R19 为 157,628 字节、492 行，SHA-256 `47ab2e86460c57e6ad7eaca22103d097dfd06fccff207d70bc7204559c7bc5be`。两条固定拟稿正文和 A 模板逐字保留。另用原件内两字段 JSON 固定 A 提交与预期回复的尾字节。Node 校验了逐字一致、末尾 LF 反例、现有 V2 结构解析和 35 个本地链接目标。[R18 四份原文](r18-independent-reviews-20261203.zh-CN.md) · [R19 原件](r19-review-candidate-20261203.zh-CN.md)

| R18 扣分 | R19 处置及待证 |
|---|---|
| 产品 −2 后台关闭等待按钮、−1 在途打开查询、−2 跨启动截止 close-only、−2 未接纳终态 | 统一后台关闭期间按钮，从原请求详情查原打开并定义焦点。按有效接纳、实际 close-only 凭证和 Run 截止裁决。未接纳终态仅同原 A 和原窗的仍获准读者短时可读。E03/E13/E15 等实际卡、原回执及零重复。 |
| 架构 −2 普通 Offscreen 回收、−2 接纳后切轮、−1 跨版结账、−1 焦点接手、−1 E03 激活锚 | 全局关闭先记原生命周期意图。原 provider 证明覆盖实际传输与执行，跨版只继续内部同键结账。Chrome／AX 各有接手或可信尾界，E03 增原查看动作前后两锚。E03/E09/E13 待原生双序与原平台 ACK。 |
| 信任 −2 旧路由、−1 预览租期、−1 跨键 Send、−2 全读取面、−1 冻结撤销 | E15 用同请求真实旧可信路由验拒绝与零长期写。许可事务提交必须可确证在预览租期。Send 按原许可／Run／B 的逻辑键消费一次。E12/E16 列真实各读取入口的三种读权结果，含下载及旁字段。迟到更正可撤冻结资格。 |
| Ego UI −2 焦点接手、−2 重排泄露、−1 查看按钮失焦、−1 末尾 LF | 增晚到焦点样本，实际呈现帧同期验证完整侧栏像素覆盖；凭原卡查在途打开并核实际焦点；固定 A／回复 UTF-8 无尾 LF。E03/E15/E16 待实载及隔离配对。 |

## R19 盲评扣分与 R20 处置

产品 94，Browser／Controller 架构 93，信任与授权 93，Ego UI 93。R19 未冻结。R20 固定为 167,780 字节、526 行，SHA-256 为 `2e4cbe9d612d8ae1cfb56e6e483f88ca551737285a498be8827a771149dd4e2b`。两条固定向量与 R17 逐字一致。A 输入和回复与 R19 的 JSON 模板逐字一致，无尾 LF。现有 V2 验证器接受固定围栏，37 处本地链接目标存在。[R19 原始盲评](r19-independent-reviews-20261203.zh-CN.md) · [R20 固定原件](r20-review-candidate-20261203.zh-CN.md)

| R19 扣分 | R20 处置及待证 |
|---|---|
| 产品 6 分 | 原轮观察硬截止后，已证未生成 Request 且尚有读权时才开放有界安全诊断。续签收回旧挑战并定义键盘路径。B 序位增加晚到重排反例。安全行到期走同一键盘重查路径。E11/E15/E16 待原生读回。 |
| 架构 7 分 | 原 Browser owner 统一签发及恢复普通窗 incarnation。短排他承诺进入 B Content 最后同步动作围栏。手动打开丢 ACK 后同原窗重查。清理前逐端封受理、证明末序和同键终态。E01/E09/E13 待实际回执。 |
| 信任与授权 7 分 | 同卡批准和拒绝串行提交。旧 Worker 退出后权限移除再恢复，需要原权威连续证据。未证接纳的 UNKNOWN 安全行硬截止。单独验证 artifact 字节读取和最终下载动作。后继执行端经旧注册失效、当前注册和原恢复锁取得机器接手资格。E12/E13/E15/E16 待原路径实证。 |
| Ego UI −2 激活失败无终态、−2 双流拼接、−2 旧帧回闪、−1 状态播报 | 同原动作正向确证失败才显示「本次未打开」。Chrome／AX 分别保留有效时段，共同时点凭稳定区间或权威交集。E16 持续取实际呈现至旧代次尾界。原卡复用异步状态区域，验焦点不动及失权后迟到旧播报为零。E03/E13/E16 待双流及真实读屏回执。 |

## R20 盲评扣分与 R21 处置

产品 94，Browser／Controller 架构 92，信任与授权 94，Ego UI 93。R20 未冻结。R21 固定为 174,693 字节、556 行，SHA-256 为 `416ebdda192a7fddd8fb17f643566ac5647750de531eb5478161f10d45ec52db`。两条固定向量与 R17 原文逐字一致。完整 A 模板和预期回复无尾 LF，生产 V2 结构验证器接受固定围栏。38 处本地链接目标存在。[R20 原始盲评](r20-independent-reviews-20261203.zh-CN.md) · [R21 固定原件](r21-review-candidate-20261203.zh-CN.md)

| R20 扣分 | R21 处置及待证 |
|---|---|
| 产品 6 分 | A 提交前可安全重查站点状态。「我的」原面板或同窗重开均可查原开始，原 B 打开确证失败后可只读重查位置。关闭 A 的正例覆盖启动截止两侧。真实读屏已排队再失权须查实际输出。E03/E09/E13/E15/E16 待原生回执。 |
| 架构 8 分 | 一次许可必须有期限内持久生效证据。原接纳事务原子消费等待继承并留唯一派发键。冻结比较原样本版本和更正水位。要求原窗及标签同刻主张的样本必须有该锚的同刻证据。E01W/E03/E09/E11/E15 待原双序和观测。 |
| 信任与授权 6 分 | 初读／重读／续签在最终发送边界取 provider 权威原轮。逐个验证现有下载回包及整包最后权限门。无登记结账核原接纳、原 Authority 已证未登记或 onabort、同 Result 和一次释放。E12/E13/E15/E16 待真实端口、退役与读回。 |
| Ego UI 7 分 | 卡片先描述原 A 窗后台新建，绑定后呈现原 B。分别记录 Chrome／AX／同刻／连续。读屏按代次、实际输出、队列取消或耗尽取证。E15 复制必须有本次系统写入且对照旧值相等。接手后断档耐久更正。E01W/E03/E11/E15/E16 待原生读回。 |

## R21 盲评扣分与 R22 处置

产品 94，Browser／Controller 架构 94，信任与授权 93，Ego UI 94。R21 未冻结。R22 固定为 181,553 字节、586 行，SHA-256 为 `60a0f0f2cbaa5c11a8e1b3634eced4ae84ee2058aecb5628cec0598283374a8b`。两条固定向量与 R17 逐字相同，A 提交与预期回复逐字校验且无尾 LF。现有 V2 验证器接受固定围栏，三个隔离探测 URL 摘要相同，38 个本地链接目标存在。[R21 原始盲评](r21-independent-reviews-20261203.zh-CN.md) · [R22 固定原件](r22-review-candidate-20261203.zh-CN.md)

| R21 扣分 | R22 处置及待证 |
|---|---|
| 产品 6 分 | 跨抢槽和关闭围栏使用同一继承资格。为仍可读的未接纳终态定义有限原因码。提交前区分失联与未登录。拒绝和取消后验证原卡焦点。E09/E13/E15 待真实回执。 |
| 架构 6 分 | 原 owner 以同键裁决 Offscreen 新建不明。原手动 prepared 承诺绑定点击参数。查看预留、已派发和确证未派发分别落账。用原生无关联键的实调用反证零计数。E01W/E03/E09/E11/E13 待实载。 |
| 信任与授权 7 分 | 硬撤权权威次序覆盖有效接纳与证明。A 在世时历史投影核最后出包的权威原轮。将资源回收回执列入同一出口验收，正文仅走受权历史单项，手动下载保留原合同。E12/E13/E16 待实际回包。 |
| Ego UI 6 分 | 单独跑交还后「我的」激活拒绝。共同状态成立与覆盖业务锚分开。普通撤权、到期与暂停均验旧帧尾界。冻结比较完整必验清单，以 E03 迟到更正验证两种次序。E01/E03/E11/E16 待原生证据。 |

## 恢复实际开发版本的只读核对

12 月 3 日 13:13，④ 原空间的扩展资源与磁盘均读到 `3fae073200cfeee8b0819a92bd745389df07d7ee45a48b24466c0ccb8e5853f5`。目录调试 DOM 与 Worker 会话记录均为 `b6637171c1839c46c8808dfb1fb955eda33f612047cf3c2e6527c5521be1dc74`。该目录状态当时不可见，原生侧栏实际 revision、最新 prepare／port 阶段和 A／B Content 均为 UNOBSERVED。0.2.3 安装卡仍在，上次 readiness 为 generation 6 `ready`。原空间归还，新增业务 Request／Run／Result 各为 0。Ego 原路径恢复、登录和官网／公网复测仍待证。[④ 原生回执](../../../artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json)

本对话复核 PID 91575 已不在，两开发端口无监听且回环连接都返回 ECONNREFUSED，原 `.wxt/development.lock` 仍记该 PID。原日志最后在构建 `ui/tool-shell.js` 时拒绝 `task-intent-contract.js` 的可信源码摘要。按现有构建校验复算，当前共享工作树另有 `chatgpt-bridge-page.js` 与 `CurrentTask.tsx` 的原 pin 差异。原可信源码与 bundle provenance owner 先逐份审阅这三项，更新且验证正确的 pin 后，由原开发服务 owner 恢复单一 writer。④ 待正常安全更新链能推进，再读回原侧栏、Worker 和每个真实目标 Content 的实际应用指纹。[原 watcher 日志](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/watcher.log) · [构建校验](../../../scripts/bundle-provenance.mjs#L135)

在 `main d17e4fdcdd7c` 的该并行工作树，`node --test projects/webflow/tests/task-intent-contract.test.mjs projects/webflow/tests/current-task.test.mjs` 为 24／24，含 V2 保留合法标量、拒绝孤立代理码点和当前卡审批文案。旧长期按钮仍走 `approve-range`。此证据来自 Node／静态视图，可信 port、真实一次审批和产物应用仍待验证。旧 watcher 的原启动在「Web Flow Developer 诊断 · 原生首屏截图验收」结案中有据。[原运行身份](../docs/execution-plan.zh-CN.md#L618)

12 月 3 日 13:29，原 owner 已在原目录恢复唯一 `node scripts/dev.mjs`，实读 PID 44095 同时监听 43119／43120。复算三处可信输入已匹配原 pin，磁盘 `development-update.json` 更新为 `2d0c5bda62180c0557a60c838734097480f684e2b3ac0a1d16078f1a4f1e0924`，共 162 项。④ 已收到同一已授权范围的复核更新，负责从原 Ego 正常链读实际 revision 与路由。两条新入口依旧无业务回执。[新磁盘清单](../../../dist/development/development-update.json)

原 watcher owner 已逐项复算 162 个产物，全部匹配磁盘标记。其定向 Web Flow 检查 187 项通过，来源门禁 2 项通过。独立跨入口 esbuild 检查报 Tab Depot 的 `?raw` 导入错误。该错误的相关路径未获通过，原 WXT 构建和磁盘发布有各自成功回执。[原恢复回执](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/watcher-restored-receipt.json) · [定向测试](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/watcher-restored-webflow.tap)

13:31–13:35，④ 实读原生 Side Panel 与 Worker 应用 revision 均为 `b6637171c1839c46c8808dfb1fb955eda33f612047cf3c2e6527c5521be1dc74`。扩展资源与磁盘均为 `2d0c5bda62180c0557a60c838734097480f684e2b3ac0a1d16078f1a4f1e0924`。界面依次显示「任务、原生请求或未知结果仍未释放，自动刷新已延后」及「等待全部工具页连接开发服务」。最后停在 prepare 之前，缺哪一个文档的 port 与实际 prepare 回执均为 UNOBSERVED。恢复条件是原 Worker／工具页 owner 从同一原尝试核预期文档及已连接 port，再按原安全链读回实际应用。此轮官网和公网对照、登录 DOM、A 与 B 均为 UNOBSERVED。原生侧栏返回 Web Flow 概览，空间 16 与 UI 租约已归还，新增 Request／Run／Result 各零。[原只读回执](../../../artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json#L150)

### ② 生产入口复核

固定 Content 与 Worker 具可信手势、顶层 Chrome 文档和当前 DOM 回复的读回。生产 provider 尚缺原提交到唯一 user 的因果凭证、稳定的当前分支与权威终结 assistant，以及跨审批、接纳、关闭和实际 B 动作的顺序。当前 adapter 会在生产来源证明前进入解析，原 adapter owner 须接前置停点并取 E15 的零候选 Request 对照。真实侧栏仍走持续批准；原可信 UI／Host／Gate owner 按已有 Foundation Host Port 接通待审读者、一次挑战和许可，封闭同请求旧长期写入口。原 Broker／Authority／Controller owner 分别补有效接纳和 close-only、原键退役、B 动作前最终围栏。② 的两组定向 Node 夹具通过，均记为夹具证据。真实历史各投影及 E12/E16 仍由原 owner 接线，③做诊断，④取原生结果。

### 六段停点增补

| 段 | 「我的」下一步和恢复条件 | 官网 V2 下一步和恢复条件 |
|---|---|---|
| 接收解析 | ④等原开发服务与网络恢复，从独立普通窗读当前待运行参数。无新点击或 Request。 | ②和原 provider／adapter owner 先取得原提供方权威凭证或接解析前停止。④阅就绪状态；当次授权后才可提交 A。 |
| 唯一匹配 | ①与④复验运行面同一 0.2.3 安装的全六元组和实际 revision。已有安装和上次 ready。 | ②核固定 V2 单候选与唯一匹配；需生产原轮和实际匹配收据。 |
| 授权 | ④从实际参数区取可信 Run 点击和同一持久开始收据。 | 原可信 UI／Host／Gate owner 接一次可信控件并封旧长期写。④取真实批准前零 Run、单次原许可和长期零写。 |
| 准入和 B 绑定 | ①、④与观察器 owner 在 E01W/E03/E11 验原窗 B、槽和真实活动焦点。两路均无新 B。 | 原 Broker／Authority owner 闭合接纳和执行登记双序，④验批准后一 Run 与原 A 窗后台 B。 |
| 执行 | ④从原 B 读空 composer、逐字首写、同 B 零 Send。夹具拟稿回执保留环境。 | 原 Controller／Content owner 将许可围栏接到实际动作，④读原 B 同字节拟稿、零 Send、零 A 回填。 |
| 持久结果与交付 | ④和原 Authority owner 需同一新 `snapshotControllerRun`、原 B、一次释放及清理。 | 原 Authority／RunHost owner 闭合原键退役，②／③及可信 UI owner 补历史投影，④读同 Run Result、一次释放与清理。两路均无新结果回执。 |

开发 Worker 的两个等待原因对应不同阶段。「等待全部工具页连接」来自实时扩展工具文档与已连接 port 的差集。「等待任务结束和草稿成功保存」来自 prepare 回执或空闲复核。④与原开发服务 owner 在同一次最新采样核实际等待阶段、涉及的受信工具文档、其 owner 和对应草稿／业务动作回执。只由对应 owner 通过正常工具入口处理其资源；完成后读回安全更新。Worker／侧栏实际应用后，再由④沿原浏览器的正常刷新和文档绑定读 A/B 标记。新 V2 请求仍等官网和生产能力门，旧项只读。[开发 Worker 等待阶段](../../../src/development/worker.js#L103) · [仓库开发入口](../../../docs/framework/extension-development-r131.zh-CN.md#已有扩展迭代与内部页限制处理2026-11-09)

## R22 盲评与 R23 固定

- R22 固定原件为 181,553 字节、586 行，SHA-256 为 `60a0f0f2cbaa5c11a8e1b3634eced4ae84ee2058aecb5628cec0598283374a8b`。产品、架构、信任与授权、Ego UI 独立评分为 94／93／94／94。[R22 原件](r22-review-candidate-20261203.zh-CN.md) · [四份评分原文](r22-independent-reviews-20261203.zh-CN.md)
- R23 固定原件为 189,841 字节、618 行，SHA-256 为 `336621ef540f6cc0dca28aaff41d4970f4ffca102a463da937fc1bd5c1b85965`。两条固定向量与 R17 逐字一致，完整 A 模板和预期回复逐字通过本地复核，V2 合同接受固定回复，三个探测 URL 摘要和 39 处本地链接目标符合。每份新评审均以同一固定 SHA 为对象。[R23 原件](r23-review-candidate-20261203.zh-CN.md)

| R22 扣分 | R23 处置与验证 |
|---|---|
| 产品 6 分 | 三端实际版本不合时的重查及焦点、已 transport 而原 guard 确证零写的用户停点、同分支新旧轮历史。E09/E12/E13/E15 需原生读回。 |
| 架构 7 分 | 可信历史专用 Authority 单项、关闭和领取的原键竞争、实际 setter/click 围栏及冻结事务前的原生尾界。E11/E12/E13/E16 需权威原键。 |
| 信任与授权 6 分 | 可信 port 连续应用代次、通知迟到的最后 transport、Controller 命令回包与持久载荷权限。E13/E16 需原回包、实际动作及持久清理回执。 |
| Ego UI 6 分 | 合并清除后的唯一焦点、同标题标签的原生键盘定位、各源跨业务锚的有效区间与尾界、Chromium 帧和 macOS 最终可见输出的分层取证。E01W/E11/E15/E16 需原窗、实际 AX 和帧回执。 |

本对话再次逐项复算 `dist/development` 的 162 个文件，均匹配磁盘 revision `2d0c5bda62180c0557a60c838734097480f684e2b3ac0a1d16078f1a4f1e0924`。两端口仍由 PID 44095 监听。Side Panel 与 Worker 最新实际应用仍以④原生回执为据，A/B Content 与官网路由均无更新读回。工具页差集、缺项归属和 prepare 仍待原 Worker／工具页 owner 与④采证。[原生回执](../../../artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json#L150)

Node 内存夹具以可信 `sidepanel.html` 和 `app.html` 路由复跑同一 Worker。只连接侧栏时，等待提示出现，prepare 0、reload 0、仍应用旧 revision。补接合法 app port 后，两端均收到 prepare 并回 ACK，夹具读到一次普通 reload 和新 revision。现场缺少 port 的文档与原因仍须同源读回。[原 Worker](../../../src/development/worker.js#L116) · [app 路由校验](../../../src/tool-document-url.js#L31)

## R23 盲评与 R24 固定

- R23 固定原件为 189,841 字节、618 行，产品、架构、信任与授权、Ego UI 独立评分为 94／93／92／92，SHA-256 为 336621ef540f6cc0dca28aaff41d4970f4ffca102a463da937fc1bd5c1b85965。[R23 原件](r23-review-candidate-20261203.zh-CN.md) · [四份评分原文](r23-independent-reviews-20261203.zh-CN.md)
- R24 固定原件为 197559 字节、638 行，SHA-256 为 8fe32ef538c1d004b0bdb3f6226fbf7d25449b370d8bdd6bb816735b11b45a00。固定向量及完整 A 模板逐字复算，现有 V2 解析器通过，三个探测 URL 摘要及 39 处本地链接目标符合。R24 待同版独立评分。[R24 原件](r24-review-candidate-20261203.zh-CN.md)

| R23 扣分 | R24 处置与验证 |
|---|---|
| 产品 6 分 | 原手动参数区的就绪恢复、主动观察与 UNKNOWN 安全行各自的绝对截止、E03 明确拒绝后的只读原 B 定位、入账后 provider 停点。M1/E03/E12/E15/E16 待真实原回执。 |
| 架构 7 分 | 立即生效的独立撤权源需覆盖实际 setter/click；已有 transport 时按同键守卫与效果定序。旧版 Offscreen 全局调用未决时，首次应用中的新建门继续封闭。冻结统一逐源权威尾界或覆盖实际冻结提交的凭证。E11/E13 待实际跨代次及提交序。 |
| 信任与授权 8 分 | 拒绝、取消、停止按原动作和最后写入或派发权限复验；B create、首导航和历史最终出包取权威来源迟到通知的正反对照；冻结共享同一强前提。E13/E15/E16 待真实可信 port、原 Chrome 调用和真实包。 |
| Ego UI 8 分 | 可撤销接手与最终冻结同架构处置；收回提交即时复验当前焦点归属；读屏分别取应用播报和原生自动播报；为 Ego 的观察链及 E16 实际窗口输出固定只读能力探测和首个缺证端回执。E11/E15/E16 待原生取证。 |

## R24 盲评与 R25 固定

- R24 固定原件为 197559 字节、638 行。产品、架构、信任与授权、Ego UI 独立评分为 94／94／93／93，SHA-256 为 8fe32ef538c1d004b0bdb3f6226fbf7d25449b370d8bdd6bb816735b11b45a00。[R24 原件](r24-review-candidate-20261203.zh-CN.md) · [四份评分原文](r24-independent-reviews-20261203.zh-CN.md)
- R25 固定原件为 211792 字节、697 行，SHA-256 为 fa6fe952d5addff9fa9960bea5bdfed34bfcb0286a94aab3fe39f7bd09a96fbf。两条固定向量、完整 A 模板、V2 解析、三个探测 URL 摘要及 39 处本地链接目标通过。R25 同版独立评审待回。[R25 原件](r25-review-candidate-20261203.zh-CN.md)

| R24 扣分 | R25 处置与验证 |
|---|---|
| 产品 6 分 | 慢速读屏审阅后在同一有效正文上主动取得新挑战，B 登录失效短停点与只读重查，手动拟稿效果与按钮 AX 描述，固定冻结样本键。M1/V2/E15 待实际首写、权限和 AX。 |
| 架构 6 分 | 实际构造与 execute 各有撤权终结裁决，原生命周期队列与 admission lock 顺序确定，预览截止和持久化读回按表决策，固定样本来源绑定可信提交，冻结校验必取分母。E11/E13/E15 待原权威顺序。 |
| 信任与授权 7 分 | 原运行查看在实际调用边界验原注册，隔离 Send 绑定唯一新 B，claim 完整回包最后授权，Content query 独立投影，交还先证同 B 尾端封闭与在途终态。E03/E12/E13/E15/E16 待真实调用、回包、清理。 |
| Ego UI 7 分 | E03 面板文档换代，系统前台与 AX 窗双源合证，实际激活入口覆盖，真实 VoiceOver 可信激活及安全回退，AX 旧更新尾界、VoiceOver 队列预检及进程退出后最终封账。E01W/E03/E11/E15/E16 待原生回执。 |

## R25 盲评与 R26 固定

- R25 四份独立评分按产品、Browser／Controller 架构、信任与授权、Ego UI 为 **94／92／93／93**。各角色原始扣分、反例、建议及实施阻塞见 [R25 四份评分原文](r25-independent-reviews-20261203.zh-CN.md)。
- R26 为 242459 字节、1011 行，SHA-256 为 d8573af0050d60a9f2b8a1464b6e25595784dd9717ce2c0c0ab04cb4a413c32a。两条固定向量与 R17 逐字相同，完整 A 模板及原回复逐字核对，V2 解析通过，三个探测 URL 摘要和 39 处本地目标可核。282 个样本键唯一，待审与历史两处呈现区、各撤权源与动作双序均入表。见 [R26 固定原件](r26-review-candidate-20261203.zh-CN.md)。

| R25 扣分 | R26 处置及待取实证 |
|---|---|
| 产品 6 分 | A 提交前显示逐条／持续／未知，匹配失败可经安装管理回到原卡重查，E03 原面板失去后验证下一键，原可信历史可按复制引用精确命中，冻结给全行清单。待实际用户操作、AX 与负例。 |
| 架构 8 分 | 交还后打开原 B 复验真实 caller，原零接纳继承经唯一载荷凭证和原派发键跨 Offscreen 承接，明确 Authority 接纳与逐动作权威截止，释放观察使用原提交回调锚并单列实际落盘，分母固定各边界双序。待原端口、事务、实际调用与两锚取证。 |
| 信任与授权 7 分 | 实际发送与取消提交双序保留派发未知，逐个 focus／scroll／setter／click 设动作权限围栏，Fence／RunHost 通知／启动 claim 走原调用方与权限投影，创建与首导航分键。待真实调用、差量、旧读回包和状态。 |
| Ego UI 7 分 | 明确已决卡焦点，Chrome／AX 窗口 incarnation 跨锚保持，激活只按实际活动转换与操作原键，VoiceOver 分字段按权威截止裁决，两个呈现区各自入冻结样本。待 E03/E15/E16 原系统、焦点、呈现和读屏。 |

## R26 盲评与 R27 固定

- R26 四份独立评分依次为 **92／90／93／94**。候选 SHA-256 为 d8573af0050d60a9f2b8a1464b6e25595784dd9717ce2c0c0ab04cb4a413c32a。见 [R26 固定原件](r26-review-candidate-20261203.zh-CN.md) 与 [四份评分原文](r26-independent-reviews-20261203.zh-CN.md)。
- R27 已固定为 262297 字节、1161 行，SHA-256 为 a99a0bf1d6112d4c80f107cf7b3973bf26e8d5e79c845b49a1f4e3c197d64b3c。复算两条固定向量、完整 A 模板及预期回复、V2 解析、三处探测 URL 摘要、39 处本地目标与 386 个唯一样本。独立复评进行中。[R27 固定原件](r27-review-candidate-20261203.zh-CN.md)

| R26 扣分 | R27 处置及验证 |
|---|---|
| 产品 8 分 | 补连通／登录未知的只读恢复；交还后找回及安全行未展开独立入表；资源等待期限统一按原耐久事实和焦点，区分已交接证实未运行与接纳未知；分别核产品、真实触发和测试结论。待 E01/E09/E13/E15/E16 原生配对。 |
| 架构 10 分 | Authority 唯一持久后继写入者、跨 Gate 合并前后中断；close-only 用实际关闭转换，监听仅封门；逐撤权发行者及实际边界；主链强制 A/B 尾界、一次释放、解绑及原 Gate／交接收据。待原事务、时序、逐侧计数和完整性反例。 |
| 信任与授权 7 分 | 许可提交纳入注册代次，原取消序列同步封发送；旧 history／probe／控制回包／失败缓存逐出口迁移；五下载出口及清参重启槽复用派生独立固定键。待可信端口、完整迟回包、缓存和实际发送计数。 |
| Ego UI 6 分 | 交还后及运行中原生打开明确被拒时的真实 AX 恢复；两个呈现区对已排队旧表面证明丢弃或可信遮蔽；受权前后实际新复制；E01 明列且 E03 阶段与用例独立。待原生焦点、最终表面、AX 与剪贴板测试标记。 |

本轮 162 项磁盘文件 SHA-256 全部复算通过，当前唯一 watcher PID 44095。最新原生应用回执仍是 13:31–13:35 的侧栏、Worker、目录工具旧 revision，等待全部工具页连接发生在 prepare 之前。A/B Content 未读到同候选，原 Ego 官网登录未核实。两条新入口原始回执均缺，保持上表各段原停点及接手边界。[④ 原生清理回执](../../../artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json)

## R27 盲评与 R28 固定

- R27 四份独立评分依次为 **94／92／92／93**，候选 SHA-256 为 a99a0bf1d6112d4c80f107cf7b3973bf26e8d5e79c845b49a1f4e3c197d64b3c。[R27 原件](r27-review-candidate-20261203.zh-CN.md) · [四份评分原文](r27-independent-reviews-20261203.zh-CN.md)
- R28 固定为 273993 字节、1233 行，SHA-256 为 21fd51f2f83e0ec3c49f5960c8114f60eef3099b963408f22b6691e895aa4d71。两条固定向量、A 模板与回复、V2 解析、3 个探测 URL 摘要、40 处本地目标及 438 个唯一四维键通过复核。[R28 原件](r28-review-candidate-20261203.zh-CN.md)

| R27 扣分 | R28 处置及验证 |
|---|---|
| 产品 6 分 | 「我的」站点能力停点与只读恢复；固定 V2 样本拒绝预检后授权模式漂移；安全历史截止优先于主动观察；真实 highlight 反例和两个移出 ROI 的负例分键。待原 UI、Gate、实际首次调用、呈现和 AX。 |
| 架构 8 分 | Offscreen 未结创建反向封关闭；源端受理至冻结提交须覆盖排队更正；富文本选区与实际 insertText 分开验证；创建 ACK 原 bootstrap 和同一隔离许可双命令补固定样本。待实际 API、原序号、原编辑调用和原效果。 |
| 信任与授权 8 分 | 实际 handoff／有效 arm 各证明 provider 权威先后；键盘和菜单复制以实际 pasteboard 写入定序；Controller 三类回包和两个机器清理出口固化；正反效果凭证错配分键。待原凭证、撤权和真实出包。 |
| Ego UI 7 分 | E03 单列转换区间判据；复制跨截止单列；待审及历史的重排首帧各取实际帧和 AX；进程提前退出由外层见证封账，内层缺证保持开放。待真实观察者、原生呈现及外层见证。 |

## R28 盲评与 R29 固定

- R28 四份独立评分依次为 **94／93／92／93**，对应 SHA-256 21fd51f2f83e0ec3c49f5960c8114f60eef3099b963408f22b6691e895aa4d71。[R28 原件](r28-review-candidate-20261203.zh-CN.md) · [四份评分原文](r28-independent-reviews-20261203.zh-CN.md)
- R29 固定为 286341 字节、1324 行，SHA-256 为 1203aacc85220dcaf0998246d157c6853f0aa1ce77231769620f3fb579af4418。复核两条固定向量、完整 A 模板和原回复、V2 解析、3 个探测 URL 摘要、40 处本地目标和 505 个唯一四维键。R29 原件与独立评审按同一 SHA 关联。[R29 原件](r29-review-candidate-20261203.zh-CN.md)

| R28 扣分 | R29 处置及验证 |
|---|---|
| 产品 6 分 | 手动连通失败／未知先停参数区并只读重查；E01/E03 唯一位置控件、复制缺能力可见反馈；双入口四初始化失败和 B 登录补真实页面、动作、Result 与清理。待原用户恢复和原生回执。 |
| 架构 7 分 | 官网前置能力覆盖整个原链；模式在许可落账与 handoff 跨界时保留原事实；ACK 丢失的 bootstrap 归因与唯一复制者负例；原接纳后动作跨启动期限配对。待真实权威凭证与实际调用。 |
| 信任与授权 8 分 | 旧审批须原正向耐久分流；取消受理纳入每一原派发键的跨 Worker 恢复；原停止首次、缓存、机器回包分开；终结回复末字节和另一合法 Host 同键结账入表。待原 Gate、真实出包、终局与零写。 |
| Ego UI 7 分 | VoiceOver 降级明确落点和按键；E03 拒绝 hold 至人工接续或明确停止；E16 场景锚点、首份干净 AX 前的真实更新；三锚注入和 E03 更正双序；共享及独享原资源分别封账。待实际原生窗口、AX、显示和解绑／交还。 |

## R29 盲评与 R30 固定

- R29 四份独立评分依次为 **94／93／92／93**。候选 SHA-256 为 1203aacc85220dcaf0998246d157c6853f0aa1ce77231769620f3fb579af4418。[R29 原件](r29-review-candidate-20261203.zh-CN.md) · [四份评分原文](r29-independent-reviews-20261203.zh-CN.md)
- R30 固定为 296634 字节、1396 行，SHA-256 为 601931e0ae9e2f3895f59e6665daef2f27e297ecca81de72a7e93a2daca1d044。两条向量、完整 A 模板及原回复、V2 解析、三个探测摘要、40 处本地目标与 561 个唯一四维键均复核。[R30 固定原件](r30-review-candidate-20261203.zh-CN.md)

| R29 扣分 | R30 处置及验证 |
|---|---|
| 产品 6 分 | 真实交接后未知 Run 的原请求撤回入口、已证官网停点的恢复、人工误选与重查、暂读失败分支和外层交还见证分行。待真实可信手势、AX、原账本与续接证据。 |
| 架构 7 分 | 查看须使用覆盖实际调用的 Authority 退役资格，普通输入将赋值和 input/change 分列，末端排空三终局及两种尾 LF 固定。待实际 Chrome 调用、B 端末序及原效果。 |
| 信任与授权 8 分 | 实际动作绑定原窗权威放置，首次披露在原生呈现验权，安全引用复制验最终 pasteboard，旧路由和跨 Worker 站点撤权增加必验。待真实原权威及完整出包。 |
| Ego UI 7 分 | 慢审阅三阶段、同标题两种恢复、三源错时及错锚、VoiceOver 权威失权锚和 Ego 两处表面证据。待真实焦点、原生首帧、AX 和 VoiceOver 尾界。 |

## R30 盲评与 R31 固定

- R30 四份独立评分为 **93／92／92／92**。SHA-256 为 `601931e0ae9e2f3895f59e6665daef2f27e297ecca81de72a7e93a2daca1d044`。[R30 原件](r30-review-candidate-20261203.zh-CN.md) · [四份原文](r30-independent-reviews-20261203.zh-CN.md)
- R31 固定为 307,416 字节、1,459 行，SHA-256 为 `448777bf1067894f5837102cf56f40361a7ee7a0fbd171f8897d515a58da8b28`。已核两条固定向量、完整 A 提交与终结回复、无尾 LF、V2 解析、三个探测摘要、40 个本地链接目标及 613 个唯一四维键。[R31 固定原件](r31-review-candidate-20261203.zh-CN.md)

| R30 扣分 | R31 处置及关闭证据 |
|---|---|
| 产品 −7 | 双入口部分写入使用同原停止 Result 和同一可见状态；交接未知且无已知 Run 时只给同请求撤回；精确历史查回补原行键盘入口；每入口展开五种 composer 反例。待同 B 权威计数、原 Result、一次释放、实际焦点和剪贴板零写。 |
| Browser／Controller 架构 −8 | 原 Controller 运输及 B 终结 guard 共享 placement 权威凭证；close-only 按冻结效果裁决，移除 A 关闭后的隔离 Send 资格；补部分写入终局及双入口实际页面尾界。原 Controller／Authority／Content owner 与④取移窗三序、真实调用及同键结果。 |
| 信任与授权 −8 | 实际可审阅的完整同代预览先于批准；交接撤回与 arm／有效接纳共用原键顺序和重启检查点；统一读屏权威锚；退役 RPC 和生产 Content query 独立出包；RunHost 丢 finish ACK 用原内部凭证结账。②、③、原 Gate／Authority／RunHost／可信 UI owner 和④取原生许可、出包、恢复及零补派。 |
| Ego UI −8 | 授权模式三态绑定真实 AX；统一 VoiceOver 权威时间与实际输出；两个 ROI 分别锁最终帧尾界、AX、自动播报、键盘及菜单实际剪贴板；空白折叠反例要求产品 FAIL 且保存真实可见布局。④与原观察及呈现 owner 实测。 |

最新现场复核仍为 13:31–13:35 的原生 Side Panel／Worker `b6637171c183…` 回执。磁盘产物已逐项复算。该次停在等待工具页连接、实际 prepare 前。缺 port 文档和 A/B Content 均为 UNOBSERVED。原生租约已释放。两条入口六段表均无新增业务原证据。R31 文档修订未改产品代码或重新触发 watcher。[最新④回执](../../../artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json#L147) · [原 watcher 恢复](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/watcher-restored-receipt.json)
