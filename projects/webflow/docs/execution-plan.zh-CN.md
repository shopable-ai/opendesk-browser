## 1.1.7 官网实发、后台拟稿与刷新复验（2026-12-25）

**本轮已在官网完成上轮待发的两条消息，拟稿与刷新防重通过。** ego Default 使用 GrayDove Developer 2.0.16（8958ec5e5d47）、Web Flow 1.1.7 和脚本 0.2.4。复核四页、唯一脚本行和绑定后，在普通聊天 A 各发送一次接入说明及三行口令。接入后请求为 0。官网完整回复含唯一 V2 任务块，同窗后台新建 B，检查 B 前的 384 次采样均显示 A 选中。B 的两行草稿与口令后两行逐字相同，共 25 字符，读回成功、零消息。A 两问两答、输入为空。完成与刷新后均为同一条请求，记录和诊断的 Request、Run、Result 一致。取证后仅清空本次 B 草稿，保留 A。

核验中「结果未知」约 5.12 秒，回看时监听检查曾超时，随后恢复。刷新后原结果正文回看返回 E_WEBFLOW_V2_DENIED，编号保留，未重复执行。诊断为 PARTIAL，累计淘汰 336 条，不能归为本轮丢失量。未核实具体拒绝分支或底层调用次数。

用户自查这组本地测试数据时，保留可读的官网正文、输入框、标签和侧栏全窗画面，无遮挡或打码。主片 00:26 至 01:31 连续展示口令输入、官网发送、回复、后台建页、回执及 B 草稿。其余段落剪去部分静止等待，另存分段原片。录屏和账号信息仅在本地留存。

[官网实发主片](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网全窗实测-20261225/01-官网实发与后台拟稿.mp4) · [四页与脚本绑定](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网全窗实测-20261225/02-四页与脚本绑定.mp4) · [逐项验收与时间点](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网全窗实测-20261225/验收说明.md) · [离线核验结果](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网全窗实测-20261225/evidence.json)

## 1.1.7 日常复验与拟稿口令状态（2026-12-25）

**四个主标签和唯一脚本行通过，已修复旧持续授权与当前口令状态容易混淆的问题。官网 A 到 B 仍待本轮发送授权。** ego Default 的 GrayDove Developer 2.0.16 侧栏读回 Web Flow 1.1.7，依次进入概览、脚本、记录、诊断，从「运行与授权」返回诊断。我的已安装任务及应用脚本页均有「ChatGPT 新对话（仅拟稿）」。[展开绑定](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/frames/18-绑定复验.png)确认 chatgpt.conversation.create、0.2.4、已绑定、chatgpt.com、send=false、returnMode=none。手动未授权，未改安装或授权。Standard 三页由组件回归覆盖。

实机遇到相同任务 ID 留有 0.2.3 持续授权时，原界面只提示安装变化、需重新批准，看不到 0.2.4 口令状态。[运行与授权](../trusted/AutoSettings.tsx)现分别显示[拟稿口令及监听](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/frames/19-口令复验.png)与[旧版持续授权失效](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/frames/14-旧授权.png)。保留准入逻辑，补[回归](../tests/auto-settings-ui.test.mjs)并更新[来源校验](../../../scripts/bundle-provenance.mjs)的一项摘要。旧 watcher 缓存曾拒绝更新，原服务重新读取配置后从 7c36f40d4bc1 更新为 8958ec5e5d47，已实机重开复验。338 项定向回归、来源检查和 npm run check 通过。

本轮仅打开[空白普通聊天 A](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/官网输入前核对.json)，未输入或发送消息，无 B 和本轮 Request、Run、Result 编号。已释放 Space 14 和桌面锁。取得本轮在新 A 各发一次[接入说明](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/接入说明.txt)和[新口令](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/口令.txt)的明确许可后，重新核实实装与输入目标，确认接入无任务、正式对话监听就绪，再检查完整 V2 前零执行、等待提示、A 前台不回填、同窗后台 B 草稿逐字匹配且零消息、原结果读回与释放、记录及诊断各一条、刷新防重。旧官网与隔离结果不计入本轮。

[逐项报告](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/验收说明.md) · [四页和脚本录像](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/01-四页与脚本.mp4) · [修复后实录](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-117官网验收-20261225/02-修复后口令状态.mp4)

## 脚本列表与四页复核（2026-12-25）

**日常 ego Default 的 Web Flow 已由 1.0.0 更新到 1.1.7。** 用户授权后，在 GrayDove Developer 2.0.16 的导入审阅页核对本地[项目包](../webflow.opendesk-tool.json)，仅新增读取安装清单元数据的 `tasks.list`。按导入提示保留应用数据，本地包不保留官方来源标记。未替换浏览器扩展、重装脚本或增授手动运行权限。设置读回 1.1.7，退出应用回到扩展列表再打开，四个主标签和脚本行均可见。原有一条百度手动历史记录仍待核对，未重放。

上轮官网录制使用 Web Flow 1.0.0，独立任务已升至 0.2.4。该应用只列出百度、Google 两个固定脚本，开发版宿主另有诊断按钮。由宿主[核验安装](../../../src/native-agent/chatgpt-background-adapter.js)并按[拟稿条件](../trusted/script-bindings.js)匹配脚本。新应用通过[动态清单](../src/ui/main.js)展示已安装任务。项目包、实装应用和独立任务分别核对，旧录像的官网结果只适用于原组合。

### 每轮验收先核对安装和界面

1. 在同一 Profile 记录实装 Web Flow 版本、宿主版本与版本类型。Developer 逐页点击「概览、脚本、记录、诊断」。独立诊断按钮不能计为第四页。Standard 只要求前三页。
2. 在「我的 → 已安装任务」查到独立脚本，再到「扩展 → Web Flow → 脚本」查找唯一可见的「ChatGPT 新对话（仅拟稿）」行。展开「核对安装、绑定与参数」，核对 `chatgpt.conversation.create`、0.2.4、已绑定、chatgpt.com、`send=false`、`returnMode=none`。缺行、版本不符、只有摘要或目录候选时，停止本轮验收。手动运行权限与明确口令触发资格分开核对。
3. 按[产品合同](product-contract.zh-CN.md#仅拟稿脚本与口令触发2026-12-25)核实完整回复前无执行。执行后逐项比对安装版本、请求的任务 ID 和版本、实际运行脚本、唯一结果，以及记录与诊断里的三项编号。区分隔离样本与当轮官网消息，完整官网验收还需同轮草稿读回和刷新防重放。

[安装反例](../tests/background-task-verification.test.mjs)验证只有目录候选会返回 `E_TASK_NOT_INSTALLED`。[侧栏测试](../tests/e3/live-draft.mjs)通过[当前应用框架](../tests/e3/native.mjs)检查脚本行能否点击，并核对上述身份。七个测试文件共 240 项通过。K5 CFT 154 独立 Developer 浏览器使用真实侧栏和本地模拟对话，读回 30 字符，单请求、单次运行、单结果，B 未提交，重复触发被拒绝。单独使用官网目标页的尝试遇站点验证，未完成读回。本轮没有向官网发送消息。仅修改上述测试、README 与本执行计划，未改应用源码、安装包或依赖。

[日常更新、截图与不同轮次的复核说明](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-脚本与四页复核-20261225/复核说明.md) · [日常脚本和绑定](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-脚本与四页复核-20261225/05-绑定.png) · [隔离复跑报告](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-脚本与四页复核-20261225/offline-sample-NyE8CP/report.json)

## 官网重录与关键 UI 复验（2026-12-25）

**普通聊天 A 提交三行口令、后台 B 只拟稿、原请求与刷新防重放已在官网验证。** 沿用 ego Default、GrayDove Developer 2.0.16、实装 Web Flow 1.0.0 和仅拟稿脚本 0.2.4。上轮等待文案当时仅有回归证据，本轮用两个独立对话复现并修复了核验时的历史误报。未改变授权或安装，未发布。

- b127502e0088 周会待办，B 读回 48 字符，核验时误报历史约 3.46 秒。7c36f40d4bc1 交接清单，B 读回 38 字符，核验提示约 3.76 秒，未采到历史误报。两轮 A 均两问两答且输入为空，B 零消息。接入、完成、刷新时原请求依次为 0、1、1 条，Request、Run、Result 在同一轮记录和诊断中一致，资源已释放。修复后 Run 为 322a6da8-189f-418e-8c30-7d31a3f8046a。
- 修复后「结果未知」至准备中约 4.17 秒，等待后台确认的短文案只在延迟测试中核对。回看一度报告 E_WEBFLOW_AUTO_DENIED，随后恢复已核实。刷新后 E_WEBFLOW_V2_DENIED 保留三项编号和勿重发提示。首次读回 A 在前台，稍后 B 出现在前台，切换原因未确认。实装为概览、脚本、记录和独立诊断，目录版 1.1.7 的四主标签未实机验证。未覆盖底层调用计数、全仓或生产验收。
- 本轮改动在 [网页桥接](../trusted/chatgpt-bridge-page.js) 维持异步核验提示，在 [AutoSettings](../trusted/AutoSettings.tsx) 和 [CurrentTask](../trusted/CurrentTask.tsx) 补结果未知及回看受限指引。[来源校验](../../../scripts/bundle-provenance.mjs) 仅同步上述三个文件摘要。补充 [桥接时序](../tests/sidebar-bridge.test.mjs) 和 [侧栏文案](../tests/auto-settings-ui.test.mjs) 回归，测试宿主清理纳入 React.act。本执行计划登记证据，无新增依赖。18 个测试文件 454 项通过，来源定向 5 项及 npm run check 通过。既有开发服务应用修复，测试空间和 UI 锁已释放。

[目标与十项条件](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网重录-20261225/目标与关键UI条件.md) · [关键文案](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网重录-20261225/关键文案.md) · [分段实录](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网重录-20261225/01-官网拟稿与刷新核验.mp4) · [误报对照](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网重录-20261225/02-修复前问题复现.mp4) · [验收说明](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网重录-20261225/验收说明.md) · [核验数据](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网重录-20261225/evidence.json)

## ego 默认 Profile 的官网自动拟稿（2026-12-25）

以下为上轮现场记录，后续复验见本文顶部。

**已跑通从 ChatGPT 普通聊天原生发送到后台官网草稿读回的完整操作。** 用户选定并保留 chatgpt.conversation.create 0.2.4。沿用 ego Default 登录态、原扩展 ID 和 dist/development。GrayDove Developer 从 2.0.13 更新到 2.0.16，实际启用的 Web Flow 沙箱为 1.0.0。未切换到目录内置的 1.1.7，未改变持续授权或 Native 配对。

- A 首次发送接入说明，未产生候选或原请求。随后发送三行拟稿口令，官网返回一个 V2 任务。扩展自动创建后台 B，读回两行正文共 30 字符，换行与原文一致。B 零消息，A 保持两问两答，输入为空。原请求从 0 变为 1，侧栏和诊断的 Request、Run、Result 一致，结果已持久化，资源已释放。
- 实测构建指纹 59f29b0c10ee。发现等待回执时短暂误报历史回复，用 [sidebar-bridge.test.mjs](../tests/sidebar-bridge.test.mjs) 延迟准入与交接回执复现。在 [chatgpt-bridge-page.js](../trusted/chatgpt-bridge-page.js) 补两条等待提示，[来源校验](../../../scripts/bundle-provenance.mjs)仅同步该文件的摘要。原开发服务重读配置，浏览器应用 b127502e0088，只有固定网页桥接产物变化。相关回归 158 项及回看期限保护 1 项通过。新提示未重复发送官网口令实测。
- 刷新 A 后监听就绪，安装版仍为 0.2.4，原账本仍为相同的一条请求。此时原正文已过回看期限，显示 E_WEB_TASK_HISTORY_EXPIRED，完整结果以到期前的读回为准。事后探针曾显示采集覆盖中断。本次证据不覆盖底层写入或许可调用次数、所有网络请求或生产验收。已释放测试空间，未发布。

[验收说明与使用示例](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-ego实测-20261225/验收说明.md) · [官网原文](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-ego实测-20261225/14-任务原文.png) · [后台草稿](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-ego实测-20261225/12-后台草稿.png) · [核对摘要](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-ego实测-20261225/evidence.json) · [原始结果和身份](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-ego实测-20261225/原始结果.txt)

## 普通聊天发送拟稿口令（2026-12-25 补验）

**上次补验时，官网新消息的识别和隔离版执行分别通过，当时尚缺同一登录窗口从原生发送到后台官网草稿的连续证据。** 入口在原对话 A 的 ChatGPT 输入框。侧栏用于核对安装、监听、记录和诊断。普通聊天先接入能力说明一次，等正式对话建立后发送独立的三行口令。任务为 chatgpt.conversation.create 0.2.4，B 只拟稿，A 不回填。

- 在已登录的官网普通聊天先发送精简的 0.2.4 能力说明，再分别发送发版和周会两条口令。模型两次都只返回一个 V2 任务块。周会样本用独立只读观察程序运行仓库站点适配和轮次发现代码，记录到一次原生点击、对应新用户消息、生成中状态和一次完整候选。该程序没有向扩展派发任务。
- 官网当前的个人资料菜单与旧账号选择器不匹配，初次复读没有账号身份。修复后，收起和展开导航均能从同一条回复核对账号，缺少唯一有效菜单或身份字段冲突时停止。补充停止按钮、祖先生成状态和无角色属性的助手节点识别。正式侧栏、权限和脚本不变。
- 用 2.0.16 Developer 独立快照 official-PF6D2uBN、Web Flow 1.1.7 和 Chrome for Testing 154.0.8037.92 复验。把两份官网原文分别交给本地模拟 A，模拟 B 各收到一次写入、零提交。半段零请求，完整后各一次许可、一次运行、一条结果。A 未改动，重复投递被拒绝，记录与诊断按同一组编号核对。另测无头真实 B 时遇到官网验证页，地址校验终止执行并释放资源。
- 原生侧栏的独立有头窗口已核对载入文件、安装和绑定。需在这个测试窗口正常登录后，核验同一真实会话中的监听、官网回复、唯一请求、后台 B 逐字读回、未发送、未回填、记录与诊断。无头验证页和普通聊天首页均不能证明这一步。未替换日常安装，未发布。
- 针对性回归 1745 项通过。扩大回归 2073 通过、9 失败、5 跳过。两组受信源码摘要测试在未修改的 5b17a689e 上复现全部 9 项失败，未改摘要。5 项需外部 XMind SDK。

[本机验收说明](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网消息-20261225/验收说明.md) · [原生发送观察](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网消息-20261225/discovery.json) · [逐份核对证据](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-官网消息-20261225/evidence.json)。两份样本使用 [live-draft.mjs](../tests/e3/live-draft.mjs) 的 offline-sample 模式，参数依次为独立 Developer 快照、输出目录、短横线、offline-sample 和原始 JSON 文件。周会样本再追加 meeting。此模式先验证离线拦截，只允许两个固定样例和严格的仅拟稿参数。

## 原始交互恢复与网页自动执行（2026-12-25）

Browser 2.0.16、Web Flow 1.1.7、仅拟稿任务 0.2.4。按[产品合同](product-contract.zh-CN.md)和[唯一主预览](../preview/index.html)验收。实测覆盖模拟原对话 A 与真实未登录官网 B，登录后的模型回复和第三段录像仍待单独验证。未改动日常安装，未发布。

- 移除主页常驻正文、拟稿按钮、直接回执与技术说明。监听和使用说明归入独立抽屉，安装、手动运行与口令权限分别显示。脚本页可查绑定和参数，记录页可查自动任务。宽 320、360、380、400px，高 720px，Developer 空闲导航上沿从 418px 回到预览的 155px。保留 1.1.6 同版修复对照，沙箱包变更后升至 1.1.7。保留宿主工具按钮及实际数据。
- 模拟一条对话和完整 V2 回复，官网保持真实。半段零执行，完整后一条原请求、一次许可、一个后台标签、一次运行和一条结果。两行中文读回逐字一致，原输入、焦点、光标保持不变，无发送或回填。重投被拒绝，无额外写入。记录及诊断显示已完成、资源已释放。运行编号 dda562c4-0c5a-4974-b63c-fd4d171256ff。
- CFT 154.0.8037.92，独立快照 rebuild-CKFMmra9。Developer 有头导航与官网录屏通过，Standard 原生三页与诊断权限检查通过。离线双脚本回执各一次，0.2.3 单次审批和重投去重通过。扩大回归 1568 项通过。对照旧快照复现的 8 项测试失配已修正，测试仅转发已接收的同一原请求查询，并对领取前撤销核对零启动、零重放。
- 改动限项目 trusted 下 AutoSettings、CurrentTask、Diagnostics、chatgpt-trigger-diagnostics 和 host.css，沙箱 src/ui/main.js、tool.config.json 和唯一项目包，配套组件、受控恢复、诊断与 e3 测试、两份项目文档。共享 scripts/bundle-provenance.mjs 只同步上述五个受信文件的摘要。底层执行能力、预览、授权范围及公共运行链保持原样。

[本机手测说明](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-交互恢复-20261225/手动测试.md)和[证据索引](/Users/shopme/Documents/ChatGPT/opendesk-broswer/WebFlow-交互恢复-20261225/验收说明.md)保存于独立目录。从仓库根运行 [live-draft.mjs](../tests/e3/live-draft.mjs)，依次传入独立快照的 dist/production-developer、输出目录、macOS 单窗口录制程序以及 navigation 或 reply。每次新建测试资料，串行取得和释放 UI 锁。仅在隔离环境推进模拟回复，目标输入框由已安装脚本操作。

## 真实窗口验收（2026-12-25）

**历史构建 1.1.6。** 下列记录保留当时的入口与对应证据。侧栏直接拟稿入口已删除。

已完成 Web Flow 四页导航、官网直接拟稿和本地模拟回复自动触发。用户选择先验证未登录官网拟稿，另用模拟原对话。未测试登录后的真实模型回复，未发送、未回填、未更新日常安装或发布。保留原 0.2.3 离线案例和历史合同。

| 验收项 | 本轮证据 |
|---|---|
| 原生侧栏与导航 | CFT 154.0.8037.92 有头窗口，静态 Developer 快照 rebuild-kdvucRu8。核对实际载入的五个文件和 SIDE_PANEL，逐页检查「概览、脚本、记录、诊断」及横向溢出。|
| 直接执行 | 官网首页输入框 mobile-composer-prompt 与旧选择器不匹配，已增加限定选择器。Chrome 侧栏上下文没有有效窗口号时，使用侧栏原有窗口绑定并核对目标。运行 2e1f3772-a3d1-4a76-966a-f2a9e0c4dd58。|
| 模拟原对话 | 仅替换随机原对话地址的一次文档响应，页面显著标注模拟。半段回复产生零请求，完成后一次自动许可和一次执行，运行 b816182c-839f-4d2c-80f6-5c0d21a8616f。|
| 官网结果 | 两次新标签页均加载官网 HTTPS 200，后台与切至前台后全文一致。两次均已释放并保留目标，原页无回填。|
| 回归 | 876 项 Node 测试通过，覆盖指令改写、关闭竞争、无旧授权时撤销、窗口不符与未知结果。npm run check 通过。|

改动归属为本项目 trusted、src/authorization-policy.js 和 tests，原生固定桥、原页面任务入口、侧栏控制器与可选任务目录，以及独立 chatgpt.conversation.create 包、受信摘要和配套环境测试。沿用原安装器、监听、许可、RunHost 和结果库。未改已发布的 0.2.3 包。与并行修改共用的文件按本轮增量核对。

当时的驱动使用 direct 和 reply 两个模式。旧录制源码、分步报告、测试日志及带字幕和原始视频位于项目工作目录的 WebFlow-真实窗口-20261225，索引为「验收说明.md」。

## Web Flow 事件设计执行卡（2026-12-17）

**候选 WF-20261217-E3 · 冻结判定见下方评审记录。** [同版需求、时序与失败分支](product-contract.zh-CN.md#web-flow-请求可审阅事实设计2026-12-17)。可追踪目标已在本对话建立：唯一新轮 V2 → 一个可审阅 Request/事实 → 两个实际安装且独立授权的脚本各本地观测一次 → 用户可信单批 → 同窗后台 B 逐字拟稿。交付止于原合同、原执行计划、关键条件及独立评审，不进入产品实施、官网操作或发布。

### 当前基线、所有权与证据等级

- 2026-12-17 只读重查：工作目录 `/Users/shopme/Documents/workspace/opendesk-browser`，分支 `main`，HEAD `f3aef6d87`；`tool.config.json` 与正式 `webflow.opendesk-tool.json` 均为 1.1.6。README 中 1.0.0 为历史文字，未据此改包或声称安装完成。当前浏览器实载身份未知，本轮未打开浏览器。
- 本对话 `01a27fdd-f5c9-71c0-a6a3-475b99c7e029` 独占落盘范围只有本执行计划和 `product-contract.zh-CN.md` 的本日增量。写入前两文件无 diff。Cookie、市场、剪藏、框架图及 `src/sidebar-tools/bridge.js` 等未提交改动均保留并行 owner；本轮不改共享源码、索引/HEAD、dist/development、扩展 ID，不重启 watcher/服务，不占浏览器/Profile。用户指定只写两份原文档，本节同时作为写入归属记录，不另建项目或分工文档。
- 原 12 月 12 日三方时序、12 月 13 日原始证据以及 UI05/07/08/10/23 已读回。PRD 初稿、core-runtime 的业务地图/架构/验收矩阵、旧协议时序只作参考，不用旧评分替代本候选。历史不同方案最低 96/100；交接所述方案四维 99/100 是历史方案复评，本轮仍对同一文档候选独立评分。
- 历史 CFT154 隔离同 A 四轮拟稿 4/4、4 Run、4 B、逐字读回、零自动提交及受控重投有原记录；官网登录前 0/4、siteReady=false 仍是上次观察，当前需重查。原对话五组 Node 217/217 为交接记录，本轮未重跑。均不能证明新双订阅事实或本候选官网已验。

### 源码落地边界（只读盘点，非实现证明）

| 原入口 | 现有依据与本候选差量 |
|---|---|
| `src/page-events/document-subscriptions.js` / `subscription-registry.js` / `web-task-ingress.js` | 原文档共享监听、受审订阅、唯一命令消费及本地事务事实回执已存在；`reply.completed.v1` 的最小文档完成标记与 `task.result.released` 的 Web Flow 结果投影保持原语义，不算新事实双脚本接线。 |
| `src/native-agent/chatgpt-background-adapter.js` / `chatgpt-bridge-trigger-gate.js` | 原准入后复核、卡片修订入账、`markReviewable` 是设计锚点；内存可审阅见证不等于持久 T2 可披露。需在原 T1 追加待核事实/固定快照，并以原账 CAS T2 持久化最终来源证据，不能另建权威账。 |
| `projects/webflow/trusted/chatgpt-bridge-page.js` / `task-records.js` / `script-bindings.js` | 复用原请求、安装绑定及结果投影，唯一命令只选一个业务 Task；S1/S2 是观测订阅者，不是两个命令消费者。 |
| `src/sidebar-tools/bridge.js` | 沿已验证安装实例宿主传输拟增最小 list/read/ack，当前文件由并行 owner 持有。本候选尚未证明公开 SDK 完整支持这一语义，通用接口缺口记 `SDK_GAP_NOT_PROVEN`；实施前需最小复现、Schema/事务及跨工具价值证据，不能让沙箱调用私有 Gate 或自行执行宿主代码。 |

只读定位（本轮工作树，非运行证据）：[原准入与复核](../../../src/native-agent/chatgpt-background-adapter.js#L230)；[原账写入与存储降级](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L301)；[持久卡修订、读回与内存见证](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L1193)；[当前 Worker 审批见证](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L813)；[旧事实回执键](../../../src/page-events/subscription-registry.js#L193)；[原释放结果投影](../trusted/task-records.js#L5)；[沙箱实例端口](../../../src/sidebar-tools/bridge.js#L609)；[宿主安装与撤权核验](../../../src/ui/sidebar-tools.js#L4409)。原账无 IDB 时还有 `storage.set` 回退，不能统一称为原子 IDB；后续实现必须证明所选存储能提供 T1/T2、占槽及最终代次的事务保证，否则新事实能力封闭并明确缺证，不能以旧降级路径假称 CAS 成功。公开 SDK 最小探测本轮未执行。

### 本期需要冻结的决定

1. 不更换线上协议：唯一 V2 五字段、显式 false/none、实际安装 0.2.3，原 V1/旧 V2 及旧账语义不变。真实提交与完整回复唯一见证、两键防重、先落账 ACK、单独审批、动作前复核与 UNKNOWN 不重放继续适用。
2. 只新增“原 Request 已确认可审阅”事实。T1 原卡事务登记待核事实/接收快照，T2 读回与末次来源复核后原账 CAS，持久证据先于任何披露；零 Run/B/目标写入/自动发送。事实载荷只含不透明引用和类型/版本/阶段。
3. 快照按合同固定身份元组确定升序，最多 16；超出项显式 LIMIT_BLOCKED，无后续补位，重启/重投读原快照。待投截止取原审阅截止与 T1+10 分钟之早。原 Request 不再可审阅则封闭未披露项，观测不阻塞原审批。
4. 两订阅两固定投递键、首次 read 事务占槽，最终代次串行复权后才披露；有效在途无回执只等原ACK、不重派。确认失联或重启接管时与ACK在原账事务串行裁决：回执先持久则只查原回执，否则固化UNKNOWN，后续迟到ACK零新回执；已存回执丢ACK也只查原键。未知不能承诺handler恰好一次；正例各一次，失败独立。清诊断不删原回执/防重，沿原Request墓碑保留。
5. 重启按原来源、原冻结卡和 T2 证据复核，旧交互失效；缺任何关键证据则零新披露/批准。隔离注入结束必须逐项撤除钩子、恢复配置、读回并记录资源释放，恢复不清原未知或防重账。

### 关键 UI 条件增量（沿用原编号）

下表与下方原 UI01–24 合并使用；本日首期 false/none 覆盖历史发送/回填测试的阶段，不删除延期用例。计数向量为 `业务 Run / B / 目标写入 / 自动发送`；handler 和本地回执另记，用户手工提交 A 不计自动发送。每项记候选/Edition/构建及 Extension ID、真实安装和代次、时点、原身份与各修订、截图、独立目标计数和原账引用；缺任一关键证据不标通过。

| 原编号 / 新子用例 | 前置、操作与必需证据 | 通过 / 明确失败条件 |
|---|---|---|
| UI05 · 关闭侧栏已可审阅 | 独立已登录测试窗口核本轮固定候选、实际扩展与 0.2.3 安装，监听开、自动关、无持续授权。真实 A 关闭侧栏，从官方编辑器手工提交并等终稿。用可信只读序号/原账修订证明同一 Request 的 **T2 已持久且读回确认，先于侧栏重开事件**；不靠截图时间或内存标记推断。再打开「扩展 → Web Flow → 运行与授权 → 当前任务」。 | 只有一项原请求；来源/版本、完整多行参数、拟稿与不回填及截止准确，0/0/0/0。T2 未证则标“已入账 / 可审阅待核”，不可批准；按首失败阶段停止。 |
| UI07 · 单批后台拟稿 | 核 UI05 原卡，可信点击“仅批准本次 B 拟稿”，另以双击竞争证一次批准；可关闭侧栏。独立观察 Controller 与真实标签/编辑器。 | 一次许可/claim/Run、同 A 窗口一个后台 B、写一次并逐字读回；空行、双空格、emoji、尾换行按输入核，持久 Result、释放与保留页移交分别举证。1/1/1/0；A 标签保持活动、原输入不变、无控制器引起的失焦。用户主动查看 B 单列，不用前后空快照替代全程观察。 |
| UI08 · 官网四轮与重投 | 同一 A/安装/固定候选：前两轮不同多行参数，后两轮参数完全相同但真实用户消息、轮次槽、candidateId 各异，每轮 UI05→07 各批一次。重开及 Worker 重启查四组 Request/Run/Result，再重投原事件。 | 累计 4/4/4/0、4 份逐字草稿、4 次读回，A 写入 0；四组原引用独立。同事件重投所有新增计数为 0，不能新建事实或投递键。首轮前登录墙记0/4；完成k轮后登录失效保留k/4、累计动作与原引用，另记当前轮阻断阶段及siteReady现场，交用户登录，不清零或补发。测试条件覆盖首轮前及完成两轮后两个检查点；本计划阶段不发起官网操作。 |
| UI10 · 原来源/审批卡重启复核 | T1 后、T2 后未披露、已占槽、已回执和业务完成分别中断，重建宿主/Worker；读回原请求、固定参数/安装快照、原双消息/文档/账号/会话/见证与权限代次、T2 修订和证据引用。分别保持原文档与改变原文档/身份。挂起查询后先撤权再放迟到响应。 | 完整原证据一致才能重新显示可批准卡并生成绑定原 Request/当前卡修订的新交互；旧按钮/审批凭证无效。无证或文档已换时卡片明确待核/不可批准，零新披露/动作，已占槽不重送。已完成四组可按权查询，失权立即清正文/预览/导出缓存，迟到响应不回显。不得以新文档同文或旧内存“reviewable”复活原请求。 |
| UI23 · 双订阅实装正例（新增） | 在可证隔离环境装同版 S1/S2/S3 三包，核各自安装身份/代次、实际固定 handler 和可接收；仅 S1/S2 预先订阅。单个合法 V2 完成 T1/T2，批准前观察同一 eventRef 和两投递键。用下一独立轮启用 S3 订阅，单独证明 S3 能接收，不能只凭零计数认定隔离成立。 | 初轮实际 handler 与原持久回执分别 **1/1/0**，业务向量 0/0/0/0；同一事实、一个原 Request。未订阅 S3 无 list/read 内容。下一轮 S3 正常 1，不能补收初轮。只有单脚本日志、用宿主模拟回执代替 handler 或将观测计为 Run 均失败。 |
| UI23 · 生命周期、容量（新增） | 初轮流式中启用 S3，本轮零补发、下一轮才收。分别停用/撤权/换版 S2，S1 持续有效；撤权与占槽/最终外发分别安排先后。17 个合格订阅以相反注册顺序重放独立测试输入，核固定排序及第 17 个阻断，再令已选第 1 个退出。 | S2 后续披露 0，S1 每个合法新事实最多一次且无重复；撤权先胜外发 0，披露先胜仅原一次。16/17 边界、固定前16顺序与原快照读回一致；已选退出不让第17补位，主请求仍待审。独立共享生命周期阶段只留两订阅，证 `订阅2→1→0 / Observer1→1→0`，最后定时器/扫描为0；Web Flow 命令订阅计入总数并注明，不能混用事实订阅子集作总数。 |
| UI23、UI10 · 三中断（新增） | 每种用独立原事实和隔离注入：①待投未占槽重启；②已占槽无持久回执重启；③handler 完成且宿主持久回执成功，丢 ACK 后重启。对照 handler 独立计数、宿主原键与注入边界。 | ①全部资格仍有效，允许原首次交付，累计一 handler/一回执；②UNKNOWN，只查原键，恢复新增 handler/回执/动作为0；③查回原回执，恢复新增 handler/回执/动作为0。handler 已执行但 ACK 从未落库另列②，不能冒充③。待投恢复失权/过期则封闭，不能强求首次交付。 |
| UI23、UI10 · 迟到 ACK 裁决（新增） | 对②分别注入无迟到ACK、原凭证ACK在UNKNOWN固化后到达、同ACK再到达；每例在接管事务读回无回执后固化UNKNOWN，保存原在途handler数h（0或1）。另以ACK先于接管事务持久成功对照③，并以无故障仅延迟正常ACK作有效在途对照。 | ②三变体恢复后累计handler仍h、持久回执仍0、业务动作新增0，迟到/重复ACK明确拒绝新回执，状态仍UNKNOWN；不得伪造补偿回执。③恢复前/后handler为1/1、持久回执为1/1，只查原键。无故障延迟时保持在途等待，最终仅一handler/一回执，不提前固化UNKNOWN；图、原账与Developer显示一致。用原账事务序号证明ACK与固化的先后，不以网络到达时间推定。 |
| UI05、UI23 · 末次复核失败（新增） | T1 已持久后，T2 前切换账号/会话或使原文档/权限失效，放行旧异步回调。另测 T2 CAS 存储失败、read 竞争和审批先于尚未披露的 read。 | 原 Request 按权可对账，T2 未证时事实披露及业务向量均0；read 并发只一占槽，存储未知不外发。审批先胜封闭尚未披露项，不阻塞原单批；已合法披露的原回执不重调。 |
| UI05、UI23 · 存储、截止和身份负例（新增） | 强制IDB不可用并进入旧storage.set路径；分别测T1无法安全登记、原请求已确认后附加事实失败。可信时钟覆盖请求先到期/T1+10分钟先到期两种来源，每种在deadline前、等于、之后首次read，重启后再核原deadline。逐类错配安装实例/代次、consumer/subscription、投递键或披露凭证。 | 无事务保证则新事实能力明确封闭，不能报告CAS成功；T1不安全拒绝准入，后续附加失败不回滚已确认主请求，均零披露且诊断区分阶段。仅截止前且有权才可首次披露，等于/之后零载荷，重启不起算新十分钟。身份/凭证错配拒绝，零载荷/他人状态/他人回执，原键状态和计数不变，合法原投递仍可完成。 |

**共同负例与 UI 入口。** 流式中、普通文本、引用、历史、Stop、半段、多命令、坏协议、失效 DOM/站点丢权在对应阶段零准入或零动作；未知/未安装脚本止于绑定，不能谎报零候选。Developer 原诊断展示首个确定阻断或缺证及 S1/S2 各自原键状态，导出脱敏且不含正文/参数/账号/URL。Standard 保留三页与审批抽屉；Developer 第四页的接口访问由宿主 Edition 控制。沿 UI03/14/16/17/24 复核 320/380px、长文、键盘/输入法和焦点、关闭返回及脱敏导出；解析预览只证明 parse/match，零执行。组件、夹具、真实隔离扩展、官网分别记结果，不跨层升级证据。

**新增状态的最小交互断言。** 320/380px分别核“已入账/可审阅待核”、可批准卡及双订阅诊断：完整参数可键盘访问并滚动读完，无整页横溢，批准/拒绝按钮可达且不遮挡；待核时按钮禁用且有原因，不能用旧焦点Enter/Space或输入法候选回车批准。抽屉关闭后焦点返回原触发点；来源/权限失效立即清正文并使旧焦点和旧按钮零批准。Standard直接请求Developer接口也由宿主拒绝且不返回诊断正文；Developer逐订阅状态、原键与第一缺证准确，均不引入新执行入口。

**兼容防降级对照。** 新ChatGPT入口缺任一必需字段必须拒绝且不进入旧协议兼容分支；宿主确认的合法旧入口按原受审语义处理；既有账本只按原权限查询/恢复，不新建本候选事实或执行。三个结果独立留证，不以客户端自称版本作为存量资格。

### 故障注入结束与恢复记录（必填，当前未执行）

每个隔离测试批次记录：候选和 owner、测试 Profile/窗口/端口/进程归属；注入前原配置与摘要；每个钩子的文件/开关/故障位置和启用时点；停止注入时点及逐项撤除回执；监听、订阅、权限、自动开关与原基线的恢复后读回；无注入新轮的最小正常探针；原 UNKNOWN、投递槽、回执及墓碑保持不变的核对；本任务脚本/服务/临时窗口释放和残留检查。保留证据，不能清原账制造干净环境。只释放自己创建并持有的资源，不触碰他人 Profile、watcher、服务或共享 dist。任一钩子或临时授权未证明撤除则该批次不关闭，记录恢复负责人及下一条验证操作。本轮未创建注入/浏览器/服务资源，清理状态为 **不适用（未执行）**，不能填已验证恢复。

### 设计评审与冻结口径

本候选评审输入为两份文档开头至各自 `WF-20261217-E3-…-END` 标记（含标记）的 UTF-8 原字节，分别 SHA-256；下方“评审记录”不属于输入。四位原生子代理分别独立评产品、框架、授权、UI，同版输入不互看分数。每维按正确性30、边界隔离25、恢复25、可测试性20评分，列扣分、严重度、证据与复核条件；各自 ≥95/100 且设计 P0=0 才冻结。任何重复执行、越权披露或无法判定关键路径为 P0，分数不能抵消。实现/API未证及实装/官网未验明确留缺口，设计冻结不等于产品通过。

### 完成标准、缺证与下一条可验证操作

本期完成标准：两份原文档保存相同候选、协议/事实/授权边界、两图、五个原 UI 编号增量、三处历史扣分补齐、四项独立评审达到门槛；差量、分数及缺证可追溯。设计冻结后本期结束，不自动实施。

| 层级 | 本期状态 / 后续首项 |
|---|---|
| 需求/设计 | 本日增量已成候选，独立评审见下方记录；历史四维99不作本轮分数。 |
| 实现/公共接口 | **NOT_IMPLEMENTED / SDK_GAP_NOT_PROVEN**：未接新事实 T1/T2 CAS 与安装实例 list/read/ack，未改双脚本包。后续若进入实施，先由原 owner 对照原事务/安装实例传输给出最小接口复现和 Schema/权限边界，再按同版条件接线。 |
| 同候选隔离实装 | **NOT_TESTED**：双订阅1/1/0、三中断、容量/撤权竞争、原源重启复核及注入恢复均无本候选实证。历史 Observer 计数不能替代。 |
| 官网 | **NOT_TESTED**，历史登录前0/4；后续单独获准测试后，先核已登录独立窗口/原 A、实载候选/Extension ID/安装，遇登录墙保留现场交用户。当前不发起网页提交。 |
| 明确延期 | 真实发送、A回填、额外多脚本副作用编排、云端多设备、生产发布；不恢复旧评分/验收清单扩大本期。 |

<!-- WF-20261217-E3-PLAN-END -->

### WF-20261217-E3 评审记录

**E3 设计已冻结（2026-12-17），本期设计目标完成。** 四项独立复评最低99/100，各项≥95，设计P0=0、必须修项=0，均同意本维度冻结。E2的详细状态表已正确，但主代理未同步修改失败图与摘要，复评明确指出后已修正：有效在途等待原ACK，失联/接管才用原账事务裁决ACK与UNKNOWN固化；图、摘要、状态表及UI23用例现有相同三分支。E3同时保留E2对原三处必修和专项验收文字的补齐。以下最终摘要与四项独立结论共同标识冻结输入，后续实现或实测必须另记实际候选，不能借设计分数标PASS。

| E3 最终输入 | 字节数（不含标记后换行） | SHA-256 |
|---|---:|---|
| 产品合同至 E3-CONTRACT-END 含标记 | 14163 | `4b8bac7f9feedb878396c7b74835760238645739dd07157e7b982837954e1526` |
| 执行卡至 E3-PLAN-END 含标记 | 18325 | `3f027a11f14cd7260c627322e7cc34beaef88a5117466835865db890fde3a237` |

| E3 独立最终复评 | 正确性/30 | 隔离/25 | 恢复/25 | 可测试性/20 | 总分 | P0 / 必须修 |
|---|---:|---:|---:|---:|---:|---|
| 产品 · critic · `01a27fe4-b11b-7ed1-8e35-38f5267f4152` | 30 | 25 | 25 | 20 | 100 | 0 / 0 |
| 框架 · architect · `01a27fe4-adcd-71c1-9d68-8a0dc6250fd2` | 30 | 25 | 25 | 20 | 100 | 0 / 0 |
| 授权 · code-reviewer · `01a27fe4-b45e-7013-870f-856756866c57` | 30 | 25 | 25 | 19 | 99 | 0 / 0 |
| UI · designer · `01a27fe6-1bff-79c0-845f-569841bc7916` | 30 | 25 | 25 | 20 | 100 | 0 / 0 |

产品、框架、授权、UI均独立读回上述同一E3摘要并同意各自维度冻结。产品/框架/UI扣分0，确认E2图文不同步已修正。**授权唯一扣分为可测试性−1/LOW**：合同第36行已有撤权后不得新回执的规则，计划第42/44行尚未单列“披露后、ACK持久前撤权”的交叉竞争。评审认为无规则矛盾、无冻结阻断；保留99分。后续复核条件：分别使原ACK与撤权先持久，ACK先胜仅保留一个原回执且查询受当前读取权限制；撤权先胜旧凭证零新回执；均不重披露、不重调handler、业务动作新增0，用宿主代次和原账提交序号证明。此项仅作为未执行的非阻断测试补充记录，未改写E3冻结输入或自行补分。

**差量与收尾。** 仅在原合同与原执行计划增量增加唯一V2→原可审阅事实→双观测→单批后台拟稿的合同、时序图/失败图、UI05/07/08/10/23及新双订阅子用例；补齐固定前16超限政策、重启原来源/审批卡证据、隔离注入撤除与恢复记录，并统一ACK/UNKNOWN状态和登录中断/焦点/门禁条件。最终文档核验确认E3摘要未漂移、链接目标/围栏与diff检查通过，HEAD仍为f3aef6d87，原历史正文完整保留；图仅有文本/独立设计审阅，无渲染截图。本轮没有产品代码、构建、安装、官网或副作用测试，不提交、不发布。**缺证继续为：**拟议T1/T2和list/read/ack的事务/公开接口、双脚本同版实装、官网四轮，以及上述非阻断竞争实证。后续若进入实施，第一条可验证操作仍是原owner对原事务/安装实例公开传输的最小能力复现，按本卡补证，不自动进入官网发送、回填或其他延期范围。

### 四页导航与中文拟稿复测（2026-12-25，接续下方 E3）

在 main 5b17a689e 工作树复核。预览和隔离实装均为标准版三页、开发版四页。「运行与授权」独立覆盖主页，关闭后页签可见。实装为 CFT 154.0.8037.92 的真实 SIDE_PANEL、OpenDesk 2.0.16、Web Flow 1.1.6。两版从隔离快照 rebuild-gNSyiWe7 构建，分别逐文件核对加载身份。开发版用本地三行中文提问、预设完整 V2 回复和真实任务 0.2.3 跑通。标准版核对三页与抽屉，未跑该任务。日常安装仅核对磁盘，实载未知。官网 0/4，未发送、回填、云控或发布。

| 页面 | 实测路径与读数 |
|---|---|
| 概览 | 关闭抽屉后看消息监听与接入说明。消息监听默认开启，自动运行关闭。半段回复 0 请求，完整回复生成一张待审卡，经「审阅授权」进入当前任务。 |
| 脚本 | 展开「核对安装、绑定与参数」，确认 chatgpt.conversation.create 0.2.3、两行原文、send=false 和 returnMode=none。 |
| 记录 | 「查看原请求与结果」读回 Request 74ec4209-94e2-42e7-98bc-8eda0704c404、Run 891ef4cd-d073-4935-92e6-b4927bb61ba9、Result 28e53377-c725-4ebd-9fc9-5435a52b171d。批准前 0 执行，单批后 1 执行、同窗后台 1 个 B、1 次输入、0 提交。A 输入和焦点保留，光标 [23,23]。 |
| 诊断 | 事件显示同一轮已有原请求，重投返回 E_BRIDGE_REPLAY，无新增动作。两份通知各 ACKED 一次。批准前重启过隔离后台，诊断完整度为 PARTIAL，结果按原账与 B 读回验证。 |

**修复与复现。** 本机表单把换行渲染成空格，已先补原文回归并修正模拟页，保留正式发现逻辑的严格比对。页面对账未完成时，刷新保护可能被误报为运行中。可信桥只在同源、同文档、同请求且待审未启动或终态已核实的条件下校正显示，保留刷新限制。旧报告缺少当时的页面探针，确切触发条件未知。构造回归先失败后通过。本轮读回后 3.059 秒和 6.517 秒均已完成且已释放，无运行中提示，页面因 A 留有草稿限制刷新。

原隔离补丁七项已按当前输入整合到仓库来源校验，构建不再应用临时补丁。仓库根运行 `bash projects/webflow/tests/e3/build-isolated.sh` 后，以新快照路径替换下方变量。参数 `--release` 只选择本地发版安排用例。

~~~sh
WEBFLOW_E3_RESTART_REVIEW=1 node projects/webflow/tests/e3/driver.mjs --release "$SNAPSHOT/dist/production-developer"
node projects/webflow/tests/e3/standard.mjs "$SNAPSHOT/dist/production"
~~~

定向测试 808/808 通过。实装录制使用同一 scenario 加分屏采样与延时读回，最终 555 帧、采样错误 0，两个临时资料均已回收。[本轮读数、包摘要与证据路径](../evidence/webflow-draft-20261225/summary.json)单独保存，下方历史包和证据保持原样。

### WF-20261217-E3 本地实施与隔离验收（2026-12-25）

**本地目标通过。** 在 `main` 的 `5b17a689e` 工作树实现。以下为本轮新增记录，保留上方设计冻结输入和历史结论。实测使用原生 CFT 154.0.8037.92、真实 MV3 扩展与 SIDE_PANEL、独占临时 Profile、浏览器内拦截的本地表单和测试账号。官网四轮本轮 `NOT_RUN`。没有访问官网、真实发送、回填、发布或改动原安装。

#### 首个失败与实现归属

1. [原始最小回归与本轮结果](../evidence/webflow-e3-20261225/regression.json)记录了先红的两例。原卡已有 `cardRevision`，重启后原账没有 `DISCLOSABLE`。安装宿主对 `reviewFacts.list/read/ack` 均返回 `E_TOOL`，两份独立包的声明也未被接纳。原 `publishFact` 只负责事务内本地投影，原有 `reply.completed.v1` 和 `task.result.released` 继续原用途。
2. Web Flow 的 `trusted/chatgpt-bridge-page.js`、`script-bindings.js` 保留单一命令消费和五字段 V2。仅完整新轮、原来源见证和真实安装 `chatgpt.conversation.create@0.2.3`、显式 `args.send=false` 与 `returnMode=none` 可产生本期事实。`CurrentTask.tsx`、`AutoSettings.tsx`、`Diagnostics.tsx`、`useDiagnostics.ts` 和 `chatgpt-trigger-diagnostics.js` 显示可信卡、待核原因与脱敏回执。Web Flow 配置和正式包仍为 1.1.6。业务测试及三份 1.0.0 观测包归 [项目测试目录](../tests/e3)。
3. 原 `chatgpt-background-adapter.js`、`chatgpt-bridge-trigger-gate.js` 与 `src/page-events/{web-task-ingress,review-facts}.js` 在安装器目录锁下各自复核 T1、T2。T1 在原 `commandJournal` 事务写入请求、两个防重索引、待核事实、固定接收快照与独立投递键。读回并复核来源、原消息、账号、安装及权限后才按原修订提交 T2 并读回。无事务时封闭新路径。安装身份元组按 UTF-8 字节排序，固定前 16，溢出保留数量与集合摘要，退出不补位。首次披露截止取原审阅到期与 T1 后十分钟之早。
4. 原 `document-command`、`document-handlers`、`document-subscriptions`、`installation-subscriptions` 和 `src/sw.js` 使用共享观察器和提交时成员见证。`review-fact-transport.js`、`src/ui/sidebar-tools.js` 与 `src/sidebar-tools/bridge.js` 复用安装实例、工具锁和实际传输。[公开操作与声明](../../../docs/api/sidebar-tools.zh-CN.md)限定各安装读取自己的通知。沙箱就绪后自行读取，首次读取事务占槽，外发前再复权。处理器只看 `eventRef/type/version/phase`，凭证仅供原实例确认。回执和业务审批相互独立，执行沿用 Gate、Authority、Runner 与 RunHost。逐文件 SHA-256、启动归属和报告索引见[验收汇总](../evidence/webflow-e3-20261225/summary.json)。

#### 构建和实装身份

在 `artifacts/webflow-e3-20261225/candidate` 的隔离源码副本构建。两种静态 production 包均通过检查，源码漂移为空。用 [build-isolated.sh](../tests/e3/build-isolated.sh) 从当前源码再次独立构建，两个包的摘要分别与下表相同。两次尝试 ID 与收据摘要都在汇总中。运行时复核扩展 2.0.16 的关键文件、真实 Web Flow 1.1.6、任务及安装代次。实载 ID 仅对应本次隔离路径，换路径会改变未打包扩展 ID。

| Edition | 实测构建 ID 和 Extension ID | 包 SHA-256 |
|---|---|---|
| Developer | `48281c3b-7270-4652-ba46-ba3fa68f979f` · `ahbbgjjcjkijfehgdcogkkjaeggajogd` | `e891019bdbf2559fcc5f3b39eb11cb66cc21a8006a032f2476020f3d4d0162e5` |
| Standard | `7b048234-568e-4259-aa34-5c76cd87865d` · `hblenhgggeofiffggliicaifibkenhkm` | `5f5160c211b0d3789953c3c87cde176274c1c0bac06261f94e4c5dbb500a7340` |

**共享构建边界。** 原 `scripts/bundle-provenance.mjs` 和两份 WXT 构建收据已有并行修改，三文件原 diff 摘要复查一致。[七个 Web Flow 源文件的固定摘要补丁](../evidence/webflow-e3-20261225/webflow-pins.patch)仅应用于隔离副本。共享根目录尚未合入摘要，直接构建会遇到来源校验缺口。后续集成需与原文件维护者合并这七处并重新构建。未向 `dist/development` 写入候选，未更换 Native 配对或操作已有 watcher。

#### 分层实测与恢复

业务计数按 Run / 新建 B / 目标写入 / 自动发送排列。每份报告的序号属于该报告，原账事务序号与驱动步骤分别记录。六个隔离环境分别计数。

| 层级与用例 | 观测与结论 |
|---|---|
| Node 原账、安装、传输、组件与本地夹具 | 14 个文件 **654/654**。含两个并发审批只赢一次、审批先于未披露首读、并发 read、失联和迟到重复 ACK、撤权或换版与 ACK 两序、撤权后重授、T1/T2 之间停用、正反注册顺序与 16/17 不补位、两种截止前/等于/后及重启、无事务、旧协议、停流和原来源变化。 |
| UI05 / UI23 · [原始正例](../evidence/webflow-e3-20261225/positive.json) | 仅 S1/S2 预订阅。S3 在流式中启用，半段零准入。完整回复只有一条 Request，两个防重索引、一个事实、两个键。T1/T2 账序 1/2，驱动第 45 步复读时侧栏数 0，第 49 步才重开。三个真实沙箱处理次数和持久回执均为 **1/1/0**，S1/S2 回执账序 4/6。没有启动业务，重开新增处理 0/0/0。 |
| UI07 / UI10 · 重启后可信单批 | Worker 重启后核同一 A 文档与原账，进入“运行与授权 → 当前任务”核唯一来源、完整参数及版本。批准前 **0/0/0/0**，单击后 **1/1/1/0**。A 的未提交文字、输入、可见性与焦点事件序列完全相同。B 同窗后台保留，含空行、双空格、emoji、尾换行的草稿逐字读回。原 Run、Result 均完成，执行资源 `released`。 |
| UI08 本地重投 / UI23 下一轮 | 只更换原事件的 `attemptKey`，得到 `E_BRIDGE_REPLAY`。新增请求、处理、回执及业务动作全零。第二次独立提交，S1/S2/S3 对新事实均处理并确认一次，S3 没有旧事实。第二轮未批准，业务累计仍为 1/1/1/0。关闭命令订阅后独测总订阅 2→1→0，Observer 1→1→0。恢复后含 Web Flow 的总订阅 4、Observer 1，监听开、自动关、持续授权 0，原槽和索引未改。 |
| UI05 / UI10 · [中止 T2](../evidence/webflow-e3-20261225/pending.json) | 在原 IDB T2 写入前只中止一次，撤钩读回。重启保留原 T1、三份空收件箱和禁用的批准/拒绝按钮，动作全零。原文档已有未决卡，按既有单活动请求约束，另开同一隔离环境的本地文档做无注入探针，三个新轮回执 1/1/1，旧卡、原键无变化。 |
| UI10 / UI23 · 三个独立重启 | 各用一份真实 S1 和原文档。[未占槽](../evidence/webflow-e3-20261225/restart-pending.json)恢复后首次投递，累计处理/回执 1/1。[已处理、ACK 未入库](../evidence/webflow-e3-20261225/restart-in-flight.json)固化 UNKNOWN，累计 1/0。[已落回执、响应丢失](../evidence/webflow-e3-20261225/restart-lost-ack.json)只查 ACKED，累计 1/1。重复打开新增处理、回执与业务动作全零。有效在途等待原 ACK、UNKNOWN 后迟到及重复确认由原账事务测试另证。 |
| 窄屏与 Edition | 320/380px 分别核[待核](../evidence/webflow-e3-20261225/pending-narrow-320.png)、[可批](../evidence/webflow-e3-20261225/positive-narrow-380.png)和[双回执](../evidence/webflow-e3-20261225/positive-receipts-320.png)。Enter 展开完整参数，Tab 核对，Escape 关闭后焦点返回，按钮可见且无整页横溢。Developer 按两个原键查 ACKED，导出脱敏。[Standard](../evidence/webflow-e3-20261225/standard.json) 保留三页和审批抽屉，两个诊断请求均为 `E_WEBFLOW_DEVELOPER_REQUIRED`，零诊断正文。 |

[原始读数](../tests/e3/observations.mjs)和[中断驱动](../tests/e3/interruptions.mjs)记录注入位置。原事件只读监听、IDB 中止、ACK 暂停、网络拦截均已撤除，原槽与 UNKNOWN 先读回再由 K5 释放独占临时环境。六份验收报告附独立 PID、端口、临时 Profile 名、时间、安装身份与清理结果。含调试试跑的 23 个本次 Profile 均已释放，无残留。调试中修正了菜单定位、沙箱就绪读取、独立探针和 Enter 键字符输入。未删除原请求或重置账来获取通过结果，测试 Profile 回收后保留只读证据。

#### 在仓库根目录复现

使用本机现有依赖、支持 APFS 写时复制的 macOS 和 K5 专项 CFT154。固定摘要补丁仅应用于独立构建目录。命令仅运行隔离夹具。

~~~bash
set -e
node --test projects/webflow/tests/{chatgpt-invocation-gate,chatgpt-background-ingress,gate-authority-handoff,listener-events,task-intent-v2,auto-settings-ui,trigger-diagnostics,diagnostic-recovery}.test.mjs tests/environment/{web-task-ingress,page-subscription-registry,sidebar-tool-export-bridge-host,sidebar-tool-ui-confirm-bridge}.test.mjs tests/environment/review-fact-transport.test.mjs projects/webflow/tests/e3/fixtures.test.mjs
out=artifacts/webflow-e3-20261225
mkdir -p "$out"
log=$(mktemp "$out/reproduce-XXXXXXXX")
bash projects/webflow/tests/e3/build-isolated.sh > "$log" 2>&1
snapshot=$(sed -n '1s/^Snapshot //p' "$log")
test -n "$snapshot"
dev="$snapshot/dist/production-developer"
WEBFLOW_E3_RESTART_REVIEW=1 node projects/webflow/tests/e3/driver.mjs "$dev"
WEBFLOW_E3_ABORT_T2=1 node projects/webflow/tests/e3/driver.mjs "$dev"
node projects/webflow/tests/e3/interruptions.mjs "$dev" all
node projects/webflow/tests/e3/standard.mjs "$snapshot/dist/production"
~~~

**证据边界和下一步。** 17 个安装的容量、撤权/换版和迟到回执竞争均为定向夹具证据。没有用 17 个原生实装包复现全部竞争，没有真实输入法候选窗口验收。官网四轮仍单列，待用户主动发起并逐轮批准，遇登录墙由用户接管。本轮不推进官网、真实发送、结果回填、多脚本副作用编排、云控或发布。

### WF-20261217-E2 复评记录（未冻结）

E2未冻结，已由E3取代。E1的迟到ACK、登录失效累计轮次、窄屏/焦点/Edition条件及专项测试文字已补，但图与计划摘要还残留“无回执即UNKNOWN”。产品复评97（29/25/23/20）、框架98（28/25/25/20）、UI98（28/25/25/20），P0均0；产品/框架将同一根因列P1必须修，UI列P2必须修。复核条件均为图、状态表、摘要、UI23同时区分有效在途、ACK先持久、UNKNOWN先固化三路径。授权尚未进行E2复评即转入E3最终输入，不填分、不取E1代替。E2评分不证明E3冻结。

| E2 最终输入 | 字节数（不含标记后换行） | SHA-256 |
|---|---:|---|
| 产品合同至 E2-CONTRACT-END 含标记 | 13835 | `a40765e36c49e2805089b27758ff42647485a641178414c18bd28d2dba4ad5b7` |
| 执行卡至 E2-PLAN-END 含标记 | 18026 | `37381b48a6322ae7dc9e2b9a7f5544fce2c2485390ae7780363b200dad304cb7` |

**文档级验证：** 新增相对链接目标存在，围栏配对、两个 Mermaid 文本图和 `git diff --check` 已核；两份文件均以 HEAD 原文件完整字节为后缀，证明历史正文未改。未安装图渲染器，未做图像渲染或原生 UI 验证。只读源码盘点与文档校验不是产品测试；本轮没有运行 Node 产品用例、构建、浏览器或故障注入，也没有新建端口/服务/Profile。最终完成时只需追加本记录及目标状态，不越入延期实施。

### WF-20261217-E1 初评记录（未冻结）

**E1 未冻结，已由 E2 修订取代。** 虽四项分数均达95且P0为0，UI仍列三项必须修订，不能仅凭数值冻结。下表只记录E1设计，不继承历史99分，不代表实现或官网通过。评审均独立读取指定字节并返回一致摘要；E1原字节摘要保留，当前文件前缀已是E2，不能用E1分数冒充E2。

| 输入 | 字节数（不含标记后换行） | SHA-256 |
|---|---:|---|
| 原产品合同本日章节，至 CONTRACT-END 含标记 | 13460 | `a6034ae5ae3676e2d459a941897a204d5e2860703d502032235b95def465f479` |
| 原执行计划本日执行卡，至 PLAN-END 含标记 | 15405 | `5d4277c28d62bc6900d6af87548142fde62af5ffb4339439e9125338eda67fac` |

| 维度 / 原生独立评审 | 正确性/30 | 隔离/25 | 恢复/25 | 可测试性/20 | 总分 | 设计 P0 |
|---|---:|---:|---:|---:|---:|---:|
| 产品 · critic · `01a27fe4-b11b-7ed1-8e35-38f5267f4152` | 30 | 25 | 25 | 20 | 100 | 0 |
| 框架 · architect · `01a27fe4-adcd-71c1-9d68-8a0dc6250fd2` | 30 | 25 | 25 | 18 | 98 | 0 |
| 授权 · code-reviewer · `01a27fe4-b45e-7013-870f-856756866c57` | 30 | 25 | 25 | 17 | 97 | 0 |
| UI · designer · `01a27fe6-1bff-79c0-845f-569841bc7916` | 29 | 25 | 23 | 19 | 96 | 0 |

**逐项扣分与复核条件（保留原分，不通过主代理自行补分）：** 产品无扣分。框架可测试性 −1/P2：计划第21/44行尚未明确强制 IDB 不可用、落入旧 `storage.set` 的专项输入；后续分别证明 T1 无法安全登记时拒绝准入、原请求已确认后附加事实失败不回滚主请求，均零披露并区分诊断阶段。框架另 −1/P2：合同第37行虽规定 `now < deadline`，计划缺两种截止来源与等号的专项断言；后续用可信时钟分别核请求先到期、T1+10分钟先到期，以及截止前/等于/之后，等于及之后零载荷、重启不重新起算。

授权可测试性 −2/MEDIUM：合同第29/34–36行已绑定身份与凭证，计划第41–44行尚缺安装实例、consumer/subscription、投递键、披露凭证不匹配的逐类负例；复核须拒绝、零载荷/他人状态/原回执、原键状态和计数不变，同时合法原投递仍能完成。授权另 −1/LOW：合同第12行与计划第25/46行尚缺防降级的三个结果对照；复核须分别证新 ChatGPT 缺必需字段拒绝且不降级、合法旧入口原行为保留、既有账本按原权限恢复且不新建事实或执行。这些是E1非阻断测试文字缺口；E2补文后须重新独立评分，不能沿用E1原分加分。

UI恢复 −2/P1：E1合同第36行允许核对迟到回执，计划第43行却统一要求已占无回执恢复新增回执为0；须明确原ACK与UNKNOWN固化的事务顺序及无迟到/迟到/重复ACK计数。UI正确性 −1/P2：E1计划第39行未限定登录墙0/4仅发生于首轮前；须分别保留0/4及完成k轮后的k/4、累计动作/原引用。UI可测试性 −1/P2：E1计划第46行对新增待核状态/双订阅诊断的窄屏、焦点和Edition门禁未展开；须明确参数可达、按钮不遮挡、关闭还焦、旧焦点不可批准、Standard直调开发接口拒绝。这三项均纳入E2修订及同版复评，实证仍未执行。

本轮曾遇原生并发名额限制，评审改为分批；额外重复授权评审在运行中关闭，未取其结论或参与分数。上表仅为E1初评依据，最终冻结只认E3同版复评。

## WebFlow 框架与 UI 验收（2026-12-12）

### 2026-12-13 事件驱动与侧栏续验 · 01a26b56

本轮以同一真实 A 的首轮及四轮拟稿为主目标。官网 0/4，首缺用户登录和可核对的 A。110 项按各自环境通过 101 项，待验 9 项。UI01–04、UI06、UI09、UI15–20、UI22–24 通过，UI11–14、UI21 受控通过，50 个反例通过 46 项，11 个并发边界通过 10 项，25 个补充条件通过 25 项。启动按 Controller，自动提交按页面计。多处引用同一次观察只计一次。[证据续卷](../evidence/webflow-ui-20261213-01a26b56.json) · [分工](../../../docs/framework/workstreams/webflow-ui-20261213-01a26b56.md)

| 交付 | 本轮观察和首缺证 | 原始记录 |
|---|---|---|
| A 官网 | 官网任务 0/4。当前入口为新组 `standard-anchor-user`，扩展 `gkhbjfdfaclbboihbmnhheabhkignadg`，旧登录窗口仍保留。CFT154 冷启，开侧栏前站点权限有效、Content 与 Observer 已挂载。官网显示登录，siteReady=false。独立安装 0.2.3，核源文件和 manifest，监听开、自动关、持续授权 0，审批与运行原账均空。首个断点在用户登录及有效 A。受控重投已验证，官网重投入口与跨重启四组原账待验。 | [本组登录前](../../../artifacts/webflow-01a26b56/anchor-prelogin.json) · [受控重投](../../../artifacts/webflow-01a26b56/anchor-four.json) · [原账覆盖核查](../../../docs/framework/workstreams/webflow-coverage-20261213-01a26b56.md) |
| B 扩展与脚本 | Developer 实装 reply-meter，同一文档订阅 2→1→0，观察器 1→1→0。随机安装的受审 X 声明文档命令并委托 Controller，抢占被拒，原 X 唯一运行，重投查回原 Run，结果释放，1/0。此项使用测试手势，实装 reply-meter 仅测文档计数。新组实装随机扩展 witness-91421519，原生沙箱读本轮命令、单次执行与读结果，真实 Controller 1/0，重投同一 Run 和 Result。另一个动态脚本通过声明绑定、单批、独立 Worker、写入读回与释放，1/0。实装本地表单中途加入当前轮无回执，新轮一次，重读 clientRequestId 不变。关侧栏仍接收，撤权期与恢复后迟到轮均无回执。 | [实装派发](../../../artifacts/webflow-01a26b56/developer-proposal-review.json) · [实装委派](../../../artifacts/webflow-01a26b56/developer-view-counter-example.json) · [实装重启](../../../artifacts/webflow-01a26b56/developer-command-restart.json) · [委派回执](../../../artifacts/webflow-01a26b56/cmd-verified.log) · [新 ID](../../../artifacts/webflow-01a26b56/bindings-draft.log) · [中途加入](../../../artifacts/webflow-01a26b56/e01-midstream.log) · [注销后压测](../../../artifacts/webflow-01a26b56/e01-after-release.log) |
| C 调试与诊断 | 运行 `node projects/webflow/dev/server.mjs` 打开命令输出的回环地址。ego 实测预览、流式与受控联调，四组 ID 各异，4 次启动、4 次逐字拟稿、提交 0 次。重投和清理再重投均回到第四条。四个恢复点启动 0/1/1/1，恢复新增启动、写入和提交均 0。受控原事件仅换 attemptKey，核重复命中及重建读回四组 ID。 同名候选跨域核验，测试会话满 256 个名额后单独限额，原业务入口保留独立审批与结果。 | [分域](../../../artifacts/webflow-01a26b56/modes-quota.log) · [四轮](../../../artifacts/webflow-01a26b56/ego-four.json) · [四中断](../../../artifacts/webflow-01a26b56/ego-interrupt.json) · [重投](../../../artifacts/webflow-01a26b56/replay-regression-ey7ie231.log) · [脱敏调试页](../../../artifacts/webflow-01a26b56/dev-final.png) |
| D UI | UI03 两版抽屉、使用说明和焦点返回通过，开发注入拒绝，两版实测回环测试会话均为 0。UI04 实装通过。标准版未装、安装、停用、恢复、搜索和收藏均已核。隔离开发版三种异常声明分别显示未绑定、冲突和版本不符，三次实际拒绝，批准入口为零。Developer 实机撤销 Chrome 站点访问再恢复，同文档 1/1→0/0→1/1。Standard 实机复现新装后帮助仍旧、脚本页缺可信绑定，修复后组件 110/110。诊断组件 13 阶段、筛选、导出、重开和七次预览，抽屉四宽 × 明暗 × CSS 缩放 1/2 共 16 组合，溢出零。UI18 普通文本、引用、多围栏和重复键在对应阶段止，唯一流式终稿只准入一次。已补实际系统拼音、长列表与纯键盘。官网任务交互待验。 | [UI18](../../../artifacts/webflow-01a26b56/modes-cross.log) · [权限](../../../artifacts/webflow-01a26b56/developer-release-ui.json) · [复现](../../../artifacts/webflow-01a26b56/standard-tabs-red.log) · [回归](../../../artifacts/webflow-01a26b56/help-slider-green.log) · [布局](../../../artifacts/webflow-01a26b56/diag-layout.json) · [键盘](../../../artifacts/webflow-01a26b56/diag-keyboard.json) |
| E 编排与云控 | D02 受控 0.2.3 单批 B。正常和启动恢复并发领取，仅正常调度获胜。B 一页一写一提交，A 零写入零提交。原请求、job、许可和扣额关联，预算 1→0，新候选仍待批。另测 B 单批后 C 独立拟稿合计 2/1。早到 C 等 B 原结果和释放，独立批准后共 2/1。重复 C 只有一项待批。停止先于入账、待批中、已领取未派发三例均仅 B 1/1。0.3.0 同准备双 SUBMIT 仅提交一次，共 2/1。本机内存云控 C01–03 原领取 1/0，变更内容和目标新增 0/0。临时 PostgreSQL 17.11 通过 24+8+4。原生两阶段授权、跨设备、实站发送及回填待验。 | [单批与扣额](../../../artifacts/webflow-01a26b56/budget0-green-e7169f09.log) · [原扣额移交](../../../artifacts/webflow-01a26b56/budget2-green-01.log) · [编排](../../../artifacts/webflow-01a26b56/d06-early.log) · [重复 C](../../../artifacts/webflow-01a26b56/d09-dupe.log) · [停止后迟到](../../../artifacts/webflow-01a26b56/r09-claim.log) · [双提交](../../../artifacts/webflow-01a26b56/p2-controlled-retained.log) · [云控](../../../artifacts/webflow-01a26b56/p2-cloud-count-06.log) · [本机数据库](../../../docs/framework/workstreams/webflow-cloud-20261213-01a26b56.md) |

**最新实装**　`candidate-anchor`，Standard `9f0ac720cee1`、Developer `c4f6611d79c3`。双版各核 159 文件、46 项输入及 15 个来源锁。与 phase 相比仅 sw.js 和 agents/chatgpt-fixed-bridge.js 改变。原档消息 ID 延迟 750ms 时漏首次观察，两次同址更新引发两次早到投递。现在按受控原文档启动观察，在完整回复到达时校验原 Run、账号、提示、消息和授权。两次同址更新均发生于父结果前时，只投一次早到候选，释放后一次复核，独立批准 C 后累计 2/1。另档导航发生在已待批后，按原撤销规则 STOPPED，仅 B 1/1。回归 485/485。[原复现](../../../artifacts/webflow-01a26b56/developer-phasecheck-routes-example.json) · [时序与原账](../../../artifacts/webflow-01a26b56/anchor-checks.json) · [回归](../../../artifacts/webflow-01a26b56/routes-suite.log)

**上组实装**　`candidate-phase`，Standard `1e2ffe4b3a8d`、Developer `dd2862a997ad`。各核 159 文件、46 输入与 15 个锁，变动 5 个产物。UI13、21 已在隔离 Developer 复现并修复。实装 110 次采样，24 次已提交等待、47 次生成、14 次收到回复待核。C 早到 3265ms，父结果前 19 次核同一早到槽及原文摘要，此时只有父请求。父持久化且释放后才有 C 独立待批，批准后一次拟稿。合计 2/1，只有 B 的本机表单提交，A 零写入。回归 484/484。[原始采样](../../../artifacts/webflow-01a26b56/developer-phase-pair-example.json) · [核验](../../../artifacts/webflow-01a26b56/phase-checks.json) · [回归](../../../artifacts/webflow-01a26b56/phase-suite.log)

**上组实装**　`candidate-epoch`，Standard `eae5497812e6`、Developer `944710cbbdb4`，两版各验 159 个文件、46 个输入、15 项来源锁。与上一组相比产物仅 `sw.js` 改变。UI11 实装复现 V1 已领取却零启动，Gate 等待 Authority，Authority 回读同一队列的授权代次。保留提交时实时核验，队列外等待启动。回归 482/482。独立授权百度 1.1.6 只允许变更 query，代次 1→5。命中后关闭自动运行，成功检索一次，聊天自动提交零次。改固定项、关自动或撤权后均零新增。另一档持续开启，按 V1 约定原聊天表单自动提交一次，独立计 1/1。两档均为本机隔离页面。Standard 重新四轮 4/0，首轮双击 82ms，重建后台后从扩展列表重新打开 Web Flow，逐笔展开四组原账。本机 Worker 重投零增量。[新组核验](../../../artifacts/webflow-01a26b56/epoch-checks.json) · [关闭自动](../../../artifacts/webflow-01a26b56/developer-epoch-scope-disable-example.json) · [四轮](../../../artifacts/webflow-01a26b56/standard-epoch-example.json) · [重投](../../../artifacts/webflow-01a26b56/epoch-four.json)

**上组实装**　`candidate-terminal`，Standard `42094ce83b55`、Developer `915be04352d7`。各核 159 个文件、46 个输入、15 项来源锁。上一组 `candidate-receipt` 修复持久化草稿仍显示状态未知，0.2.2 超长拒绝复验发现原会话一直等待回填。新组在原页面复核请求、Run、Result 及交付前拒绝状态。与上组相比只有 agents/chatgpt-fixed-bridge.js 变化。定向回归 332/332。[复现](../../../artifacts/webflow-01a26b56/refusal-red.log) · [回归](../../../artifacts/webflow-01a26b56/refusal-green.log) · [前组摘要](../../../artifacts/webflow-01a26b56/receipt-delivery-checks.json)

**当前四轮 · Standard 本机隔离**　同一安装 0.2.3、同一 A，单批首轮 39ms 双击，后续逐次批准，批准后关闭侧栏。四组 ID 各异，4 次 Controller，4 个后台 B，4 份逐字一致的草稿，零自动提交。A 的输入、写值、可见性和焦点事件为零。新 SW 查回四项，全部从可信历史展开。受控 Worker 原事件仅换 attemptKey 重投，零增量。官网同版已安装，登录前 0/4。[四组原始 ID](../../../artifacts/webflow-01a26b56/anchor-checks.json) · [实装原账](../../../artifacts/webflow-01a26b56/standard-anchor-example.json) · [原事件重投](../../../artifacts/webflow-01a26b56/anchor-four.json)

**UI08、A03 · Developer 原事件重投**　`candidate-anchor` 开发版另起一组 K5 CFT154 隔离实装。原生侧栏 4 次单批，首轮双击 84ms。Controller 启动 4 次，创建 4 个后台 B，逐字写入和读回各 4 次，A 写入及自动发送均为 0。第 4 轮结算后由测试驱动在原 Content 重投，只更换 `attemptKey`。A03 原表的“更换 eventId”指核对系统为新诊断事件生成的 ID。投递方保留 `roundKey`，消息中无 `eventId`。诊断新记接收、解析、注册、匹配、准入，唯一 `duplicate` 的系统事件关联原请求，候选和原消息槽各有一个索引。新增任务、启动、建页、写入及发送均为 0。重建 SW 后 8 个索引一致，可信历史展开 4 条原始结果。官网 Standard 未提供这条开发诊断路径，真实重投仍待验。[四组 ID 与重投事件](../../../artifacts/webflow-01a26b56/anchor-retry-checks.json) · [原始观察](../../../artifacts/webflow-01a26b56/developer-anchor-retry-example.json) · [隔离驱动](../../../artifacts/webflow-01a26b56/anchor-retry.mjs)

**UI20 和 UI22 · 受控通过**　`candidate-terminal` Developer，四个独立 CFT154 测试档安装 0.2.2。B 每例只提交一次。A 的草稿、提交、填后改字、超长拒绝四例写入 1/1/1/0，提交 0/1/0/0。填后改字使用夹具事件。超长结果在原账保存，原页面收到拒绝终态后恢复空闲。提交一例的回填引发含合法命令的回复，重建后台仍只有原 Request。下一次独立输入和点击才产生新的待批，未新增执行。本组实测限本地表单。[交付原账](../../../artifacts/webflow-01a26b56/terminal-delivery-checks.json) · [阻断循环](../../../artifacts/webflow-01a26b56/developer-terminal-delivery-send-example.json) · [超长拒绝](../../../artifacts/webflow-01a26b56/developer-terminal-delivery-oversize-example.json)

**UI14 · 受控通过**　隔离实装仅丢一次页面发出的命令，诊断显示首缺可信入口接收，零原请求、零执行。另档 0.2.3 已写 B，丢失一次成功结算响应。无证据时显示 UNKNOWN，原结果已写但尚未核对时显示待核，查回同一 Result 后显示已持久化。执行 1，自动提交 0，读回后无重跑。Runner 释放后两次测试采样无法再读该宿主，独立核对侧栏与原账成功。[核验](../../../artifacts/webflow-01a26b56/phase-fault-checks.json) · [桥接缺收](../../../artifacts/webflow-01a26b56/developer-phase-loss-example-loss-verified.png) · [持久确认](../../../artifacts/webflow-01a26b56/developer-phase-ack-example-ack-restored.png)

**UI24 · 受控通过**　原生侧栏 50 条诊断记录，85 次键盘操作，首中末展开、返回筛选、抽屉 Escape 焦点归还通过。320/360/380/400 CSS px（CDP 设置宽度），Chrome 原生 100%/200% 与明暗主题共 16 组，80/80 命中，横向溢出 0。可见独立档通过 AX 聚焦，向自有 CFT 进程投递系统按键，macOS 拼音候选确认“你好”。空闲与有待批任务各一次组合态 Enter，均为可信组合键 229，同一原请求仍待批，0/0。长原文与抽屉矩阵沿用同判据实装证据。[键盘核验](../../../artifacts/webflow-01a26b56/anchor-key-checks.json) · [末项](../../../artifacts/webflow-01a26b56/developer-anchor-keys-example-last-detail.png) · [拼音选词](../../../artifacts/webflow-01a26b56/developer-anchor-ime-example-ime-selected.png)

**待验 9 项**　官网同一 A 的 UI05、07、08、10，实际跨设备与云端 C05、07、08、09、R07。 既有 Mac96 与 Mac24dev 双机记录使用 `312d5487`、固定表单和搜索脚本，Mac24dev 的两个 Profile 共用一台执行设备。C05 仍缺两台设备并发争领，C07、C08、C09、R07 还需专用云控环境中的换派、重配、丢 ACK 与撤权回执。原配对由原任务持有。[历史双机范围](../../../docs/framework/workstreams/cloud-control-p0-20261206-01a24737.md#312d5487-双机-t20-与真实业务四笔)

**前组截止时间实装**　`candidate-clock`，Standard `b8b7d52806ec`、Developer `c62932c0235f`。两版各复核 159 个文件、46 个输入、15 项来源锁。对照上一组仅 sw.js 与 ui/tool-shell.js 改动。审批状态按原请求截止时间显示，修复轮询跨过截止时短暂退到“待核验”的问题。定向回归 368/368。[两项红例](../../../artifacts/webflow-01a26b56/clock-race-red.log) · [回归](../../../artifacts/webflow-01a26b56/clock-race-green.log) · [Standard](../../../artifacts/webflow-01a26b56/clock-checks.json) · [Developer](../../../artifacts/webflow-01a26b56/clock-developer-checks.json)

**UI05–10 · 本机隔离**　四个候选逐次单批，首轮 51ms 双击，四次均在批准后关侧栏。四组 ID、四个独立 B、四次输入和读回，自动提交 0，A 在批准至结算期间输入、写值、隐藏和焦点事件均为 0。新 SW 逐笔展开四份原结果。受控重投仅改变 attemptKey，增量 0。独立第五个候选等满 600 秒，截止后 16ms 原生 Enter 未执行，33ms 首采过期、无正文，轮询和重开保持。切换两个来源后释放旧批准键，未批准任一项，分别核对拒绝与禁用。另档执行中查看激活原 B。挂起下一次成功历史响应 2422ms，实机撤权后交还，新增披露 0。[四轮与过期](../../../artifacts/webflow-01a26b56/standard-clock-example.json) · [重投](../../../artifacts/webflow-01a26b56/clock-four.json) · [切换](../../../artifacts/webflow-01a26b56/developer-clock-switch-example.json) · [查看、撤权和迟到响应](../../../artifacts/webflow-01a26b56/developer-clock-example.json)

**UI13、UI21 · 隔离表单**　B 页面两条原始消息和 C 候选早于持久结果采样 2307ms。此时只有父任务，协调状态 B_CREATING。确认父结果及释放后才出现同流程 C，单独批准后共 2/1，A、C 零提交。实装采样未见 early 槽，B 提交和生成阶段面板均显示“执行中”。[父子记录](../../../artifacts/webflow-01a26b56/developer-clock-pair-example.json)

**上组实装**　`candidate-view`，Standard `52089563c07f`、Developer `1080120cea70`。两版独立构建，相对 `candidate-focus` 改动 `sw.js`、`ui/tool-shell.js` 和 `agents/chatgpt-fixed-bridge.js`。补接宿主查看 B 的可信接口，单批准入后详情显示“仅批准本次”。审阅到期状态按原账投影。官网登录窗口仍为前组。定向 368/368。[红例](../../../artifacts/webflow-01a26b56/view-status-red.log) · [回归](../../../artifacts/webflow-01a26b56/view-approval-green.log)

**UI09、UI23 与独立编排**　查看操作激活原 Run 目标，关闭及导航后点旧按钮明确拒绝。实装独立扩展在当前轮加入无收件，下一轮唯一命令由已审阅的 Controller 返回 count=1。关侧栏仍能接收，撤权后恢复只收新轮，停用后归零。菜单前两次未悬停，原生悬停后完成停用。独立 B/C 用例在本机表单验证父子互查，两次 Controller 启动，只有 B 表单一次提交。实测 A、C 零发送。官网未执行。[配包](../../../artifacts/webflow-01a26b56/view-developer-checks.json) · [运行中查看](../../../artifacts/webflow-01a26b56/developer-view-example.json) · [关闭](../../../artifacts/webflow-01a26b56/developer-view-closed-example.json) · [导航](../../../artifacts/webflow-01a26b56/developer-view-navigation-example.json) · [两步实装](../../../artifacts/webflow-01a26b56/developer-view-pair-example.json)

**新组实装四轮 · 本机隔离**　同一临时档、同一 A、同一 0.2.3 安装。首轮 47 ms 双击单批，随后三次各一次，批准后立即关闭侧栏。4 次 Controller 执行、4 个后台 B、4 次写入和逐字读回，提交 0。A 批准至结算的输入、value 写入、可见性和焦点事件均为空。更换 SW 后四组 ID 相同，展开四条原结果。查询时驱动首次将按钮文案当作 CSS，改用原生文本按钮后读回。受控原事件重投另验。官网 0/4。[核对及四组原始 ID](../../../artifacts/webflow-01a26b56/view-standard-checks.json) · [原生实装](../../../artifacts/webflow-01a26b56/standard-view-example.json) · [受控重投](../../../artifacts/webflow-01a26b56/view-four.json)

**前组实装**　`candidate-focus`，Standard `3f615744d019`、Developer `35e6d6dcae51`。临时档实装 0.2.3，两包分别验证 159 个产物、45 个输入、15 个来源锁、四个运行入口与侧栏宿主。对比 `candidate-health` 仅桥接和侧栏入口改变。官网窗口仍为 `candidate-outcome`，未开始真实四轮。[核对及原始 ID](../../../artifacts/webflow-01a26b56/review-checks.json) · [定向 303/303](../../../artifacts/webflow-01a26b56/focus-regression.log)

**前组实装四轮 · 本机隔离 A 和 B**　K5 CFT154 在本机拦截文档，Standard 独立测试身份。先拒绝示例和长文，两条均 revoked。另起四轮各单击一次仅批准本次 B 拟稿并关闭侧栏。4 次 Controller 接纳与执行，同窗口 4 个独立后台页、4 次输入、逐字读回，0 次自动提交。A 前后快照均活动且为空，未逐事件核 A。原服务退出后，新后台四组 ID 一致，从记录逐一核对并展开原结果。第三、四轮同参但身份各异。实装原事件重投待验。Developer 另测 1/0，快速完成未捕获主动查看控件。展开原结果后撤销站点权限，正文和操作均清空。[原账](../../../artifacts/webflow-01a26b56/standard-focus-example.json) · [可信历史](../../../artifacts/webflow-01a26b56/standard-focus-example-history.png) · [查看与撤权](../../../artifacts/webflow-01a26b56/developer-focus-example.json)

**审阅与键盘**　V2 无账号见证拒绝后保留固定入口说明，取消后移除待审批提示。长原文原生可聚焦，旧焦点逻辑误跳回关闭按钮。修复后可用 Tab 依次到原文、参数、来源、批准及拒绝。长文本 16 种原生组合共 80 个中心命中，无横溢。十分钟截止后两动作禁用，轮询后过期原因退为待核验，UI06 待补。实体输入法仍待验。[长文](../../../artifacts/webflow-01a26b56/standard-focus-example-matrix-prompt-320-dark-2.png) · [复现与期限](../../../artifacts/webflow-01a26b56/standard-proposal-example.json)

**安装健康实装**　`candidate-health`，Standard `3ae75756ce56`，Developer `4a92ae728b77`。CFT154 临时档，逐包核 159 个文件、44 个输入、14 个来源锁、四个运行入口及侧栏宿主，相对上组仅 `sw.js` 摘要变化。保留的官网窗口仍是上组，真实验收尚未起组。[本组](../../../artifacts/webflow-01a26b56/health-checks.json) · [搜索收藏](../../../artifacts/webflow-01a26b56/standard-health-search-return.png) · [启停](../../../artifacts/webflow-01a26b56/standard-health.json)

**UI04 修复**　独立负例构建 `8fa342edc23c` 中脚本匹配已拒绝，脚本页将冲突、错版投影成 `E_SCHEMA`。只读安装核验在进入存储错误转换前返回具体错误和版本。原声明负例重建为 `92d6636ad466`，三种状态与预览及完整消息一致，原账无待批、执行和发送。恢复正式声明后均为已绑定。UI14 已补无用户见证和安装拒绝。定向 106/106，IDB 2/2。[复现](../../../artifacts/webflow-01a26b56/developer-binding-negative.json) · [复测](../../../artifacts/webflow-01a26b56/developer-binding-retry.json) · [正式声明](../../../artifacts/webflow-01a26b56/developer-health.json) · [回归](../../../artifacts/webflow-01a26b56/binding-targets.log) · [存储](../../../artifacts/webflow-01a26b56/binding-idb-after.log)

**上组实装**　`candidate-outcome`，Standard `141cf7bf80bc`，Developer `142ddb73c174`。K5 CFT 154.0.8037.92 实装逐包复核 159 个文件、42 个输入、14 项来源锁、4 个入口和侧栏宿主。0.2.3 已安装、已绑定。无界面临时档已清理。有界面 Standard 已切回官网，1 订阅、1 观察器，监听开、自动关、四账空。该组官网 0/4。Standard 同档重启后核对原安装、四入口和观察器。[本组摘要](../../../artifacts/webflow-01a26b56/outcome-checks.json) · [登录前](../../../artifacts/webflow-01a26b56/standard-outcome-user-before-login.json) · [上组](../../../artifacts/webflow-01a26b56/migration-checks.json) · [旧组](../../../artifacts/webflow-01a26b56/origin-checks.json)

**同档启停与原生缩放**　UI01–02 在 K5 Developer 0.2.3 实装、隔离 A 上通过。关闭监听后整档重启，旧进程退出，bootId 和文档 ID 更新，侧栏打开前观察器为 0。重开监听后只收新轮。无目标和站点撤权均有恢复入口。UI24 四种 CSS 宽度、两种主题、Chrome 100%/200% 缩放，概览、展开的当前任务和帮助共 48 组，208 次控件中心命中，整页横向溢出 0。输入法候选回车及长参数、长列表键盘操作仍待验。[冷启与缩放](../../../artifacts/webflow-01a26b56/developer-lifecycle-02.json) · [同档热启](../../../artifacts/webflow-01a26b56/developer-lifecycle-02-restart.json) · [脱敏抽屉](../../../artifacts/webflow-01a26b56/developer-lifecycle-02-matrix-expanded-320-dark-2.png) · [单次拟稿说明](../../../artifacts/webflow-01a26b56/developer-lifecycle-02-matrix-help-320-dark-2.png)

**诊断重建与撤权**　UI15–16 通过。K5 Developer 本地隔离文档，真实扩展后台重建后原三条各一次，手动刷新仍为三条，旧健康转未知。按事件 ID 搜索命中 1/3，阶段和轮次筛选 6→2→1。Chrome 站点撤权生效后返回三份仍有效的响应，剪贴板、下载、Console 均新增零次。另用同源 0.2.3 受控单批核对诊断 9→0，原许可、设置、任务及结果一致，原轮重投新增启动、建页、写入、提交均为 0。[实装重建](../../../artifacts/webflow-01a26b56/developer-diag-01.json) · [披露撤权](../../../artifacts/webflow-01a26b56/developer-diag-03.json) · [原账复核](../../../artifacts/webflow-01a26b56/diag-retention.json) · [边界 26/26](../../../artifacts/webflow-01a26b56/diag-boundary.log)

**停止与提交竞争**　UI12 受控通过。原任务已停止时，页面操作可能已经提交。发现历史错误显示“已停止 · 尚未发送”后，在 `src/page-events/web-task-ingress.js` 按 Controller 的 `outcomeUncertain` 复核查询和历史。原文档已确认接收、领取前撤销且无执行见证时显示尚未执行。未知回执仍只允许核对原请求。`projects/webflow/tests/chatgpt-background-ingress.test.mjs` 新增两例由失败转通过，定向 333/333。原 Runner、脚本 Worker、独立表单四例的启动/发送依次为 0/0、1/0、1/1、1/1。组件读回依次为尚未执行、已停止、结果未知、结果未知。[复现](../../../artifacts/webflow-01a26b56/migration-stop-worker.json) · [复测](../../../artifacts/webflow-01a26b56/outcome-stop-worker.json) · [组件对照](../../../artifacts/webflow-01a26b56/outcome-markup.json) · [回归](../../../artifacts/webflow-01a26b56/outcome-suite.log)

**同候选受控四轮**　`candidate-focus` 的 55 个同源输入，Node 本地隔离 A 和合成审阅手势，四轮各自一次批准，执行期间侧栏计数为 0。4 套原始 ID、4 个后台 B、4 次逐字写入与读回，A 写入和自动提交均为 0。第四轮只换 attemptKey，重复命中唯一原请求，新增启动、建页、写入与提交都为 0。后台服务重建后四组可查，第三、四轮参数摘要相同且身份独立。上组 0.2.2 回填四例及 0.2.3 的 B→C 同候选复测通过，真实侧栏联动待验。[四轮及重投](../../../artifacts/webflow-01a26b56/focus-four.json) · [受控输入](../../../artifacts/webflow-01a26b56/focus-offline-inputs.json)

**回归范围**　迁移及回填竞争修订后 597/597，另测并发解冻 2/2。扣额前失效保留余额，扣后移交沿用原扣额。无关标签页导航不撤销本次单批。[本组回归](../../../artifacts/webflow-01a26b56/migration-suite.log) · [解冻](../../../artifacts/webflow-01a26b56/migration-race.log) · [来源核对](../../../artifacts/webflow-01a26b56/migration-provenance.log)　D02 修订后定向 447/447，补充 108/108。固定来源 50/51，AI Proxy 英文资源仍为原有 `0255ce07` 与 `9e95832b` 差异。此前跨来源与四轮拟稿 308/308，本机云控七组 130/130。[定向](../../../artifacts/webflow-01a26b56/budget-chain2.log) · [补充](../../../artifacts/webflow-01a26b56/budget-more.log) · [来源](../../../artifacts/webflow-01a26b56/budget-provenance.log) · [前组](../../../artifacts/webflow-01a26b56/origin-gate.log) · [云控](../../../artifacts/webflow-01a26b56/check2-suite-final.log)

**账号与重投**　两个受控账号同名候选各完成一次，异账号查询与未知请求的响应一致。历史、诊断和旧凭证在切换后失效，切回可查。单侧及两索引丢失时，精确原请求可恢复索引；异主、换参及改回同文的旧修订继续冻结。批次间引入已完成原行时修订 2→3，旧扫描重查命中，新增 0/0。原文、转义 JSON、补默认三组 4095/4096/4097 与 prompt 2999/3000/3001 已逐项核对。[账号](../../../artifacts/webflow-01a26b56/fix1-a06-owner-account-verified.log) · [补索引](../../../artifacts/webflow-01a26b56/r02-pair-limits.log) · [竞争](../../../artifacts/webflow-01a26b56/scan-race-limits.log) · [参数回归](../../../artifacts/webflow-01a26b56/r06-joined.log) 两个 V1 站点分别获权后，旧原行只比候选 ID 导致后到来源误报重投。Gate 已按消费者和来源核对，原消息槽仍跨消费者防重。同名搜索 2/2，同源重投和跨域读写均无新增。[复现](../../../artifacts/webflow-01a26b56/audit1-red-a06-v1.log) · [复验](../../../artifacts/webflow-01a26b56/audit1-green-a06-origin.log) 双站另用独立 V1 包，各写入和读回一次，业务 2/0，安装试跑另计 1/0。[两站只写读回](../../../artifacts/webflow-01a26b56/audit1-readback-a06.log) A10、R01 旧行无归属时持久冻结。只用同主已消费原许可原子补索引，旧水位、错源、错代次、错键和异主均无新增。独立新文档轮次持水位完成一次 0.2.3 拟稿，旧行仍冻结。[水位](../../../artifacts/webflow-01a26b56/a10a-check-86b30d15-1.log) · [异主与回滚](../../../artifacts/webflow-01a26b56/a10d-epoch.log)

**独立订阅与预览**　Developer 实装两份随机 Fact 声明。同一文档先后为 1/1、2/1、3/1，关闭 Web Flow 后 2/1，同档重启后依次停用，两包从 2/1 到 1/1 再到 0/0。正式解析预览命中 0.2.3，非法 JSON 拒绝；开发模拟页 9 个预览状态均无 POST，改稿清旧预览，回解一致，重复键定位第 10 行。[实装](../../../artifacts/webflow-01a26b56/developer-limits.json) · [重启](../../../artifacts/webflow-01a26b56/developer-limits-restart.json) · [开发页面](../../../artifacts/webflow-01a26b56/ego-ui17-limits.json) UI19 四会话重建后原票据和会话失效，测试身份读业务记录、跨域访问或借用许可均拒绝。业务安装、授权和结果原账逐值一致，正式与恢复新增 0/0。[重建隔离](../../../artifacts/webflow-01a26b56/origin-isolation19.log) E+03 离线切换适配版本、重载同一受审实现，旧流式 0/0，新独立轮 1/0。[迟到旧租约](../../../artifacts/webflow-01a26b56/eplus3-reload-2.log)

**受控回填与云控**　0.2.2 写入、读回、提交、回执分别入原账。四个中断点恢复新增写入与发送均为零；原修订连续的正例仅首次提交一次。换宿主后迟到 ACK 保持 unknown。Provider 已记许可且本机未启动时，修复重复 E_PERMIT，保留原拒绝。补报、过租、重配、撤权和双客户端在本机验证，跨设备另验。[迟到 ACK](../../../artifacts/webflow-01a26b56/fix0-final-sent-new-9641f627.log) · [连续修订](../../../artifacts/webflow-01a26b56/fix0-final-positive-same-00774645.log) · [本机云控](../../../artifacts/webflow-01a26b56/fix2-verification.log) 0.3.0 准备和提交七组重建均新增 0/0。0.2.2 回填产生的新命令在重启前后均拦截。旧组在原提交 ID 未绑定时误拦新轮。[两阶段核对](../../../artifacts/webflow-01a26b56/last2-verification.log) · [防循环](../../../artifacts/webflow-01a26b56/d5-restored.log) · [未绑 ID](../../../artifacts/webflow-01a26b56/audit0-Dplus06-74adaa0f.log) D+06、R11 本机受控五例。0.2.2 提交后挂起回填 ACK，重建后改用 0.2.3。原交付保持未知。新消息对与用户编辑、点击见证一致时另批新轮 1/0，中途加入 X 本轮零回调。被动历史、无编辑同文及撤权后旧租约全部 0/0。观察器峰值一，原记录单列，运行槽不计入 Controller 次数。[全账](../../../artifacts/webflow-01a26b56/migration-domain-fresh-384e0ee0-0.log) · [中途加入](../../../artifacts/webflow-01a26b56/migration-domain-join-a8a8c01f-6.log) · [原同文](../../../artifacts/webflow-01a26b56/migration-domain-no-edit-aca3a09f-a.log) · [撤权迟到](../../../artifacts/webflow-01a26b56/migration-domain-stale-2296b286-c.log)

**受控发送边界**　提交前丢失末尾 LF 或模拟人工改稿时，原脚本以 `E_CHAT_SEND_PREFLIGHT` 停止。拟稿期间在 Controller 操作入口尝试 Enter，收到 `E_OPERATION_UNSUPPORTED`，三例均 1/0。点击前、点击后回执返回前中断分别为 1/0、1/1，恢复后新增 0/0。[尾换行](../../../artifacts/webflow-01a26b56/b02-lf-strip.log) · [人工改稿](../../../artifacts/webflow-01a26b56/b02-before-send.log) · [Enter](../../../artifacts/webflow-01a26b56/b03-key.log) · [中断](../../../artifacts/webflow-01a26b56/p2-d04-restart-final.log)

**上组实装与截图**　K5 CFT 154.0.8037.92 实装 Standard `0e5dfe816015` 和 Developer `d65ae97ae405`。每包 159 文件，33 个相关源码输入与当时工作区一致。实读 Worker、ToolShell、Bridge 和 Manifest 摘要均命中。两版脚本页展开“核对安装与任务授权”可见 chatgpt.conversation.create 0.2.3 已绑定，核对后帮助可见单批，关闭抽屉焦点返回原按钮。两版冷启、安装、帮助与权限观察各自记录。[构建摘要](../../../artifacts/webflow-01a26b56/packages-handoff.json) · [实装核对](../../../artifacts/webflow-01a26b56/handoff-checks.json) · [Standard 脱敏截图](../../../artifacts/webflow-01a26b56/standard-handoff-ui-verified-bindings.png) · [Developer 脱敏截图](../../../artifacts/webflow-01a26b56/developer-handoff-ui-bindings.png)

**首轮请求**　用户核准 A 来源、站点就绪、0.2.3 安装、监听开启、自动运行关闭且无持续许可后复制下文。只有侧栏的原请求完整显示拟稿动作与参数时才点“仅批准本次 B 拟稿”。每轮重新生成候选。

~~~text
请只回复一个语言标记为 opendesk-task 的代码块，不加解释。把下方 candidateId 的占位值换成 wf- 加一个全新的 UUID v4。其余字段和内容逐字保留，包括 JSON 换行转义、连续两个空格和布尔值。
{"protocol":"webflow.task.intent.v2","candidateId":"wf-<全新UUID>","taskId":"chatgpt.conversation.create","args":{"prompt":"请核对这两行。\n\n第二行保留  两个空格 🌱","send":false},"returnMode":"none"}
~~~

### 2026-12-12 生产包续验 · 01a26a86

用户已确认实施。[UI01–UI24 续卷](../evidence/webflow-ui-20261212-01a26a86.json) 继承[前卷](../evidence/webflow-ui-20261212-01a26a37.json)并逐项追加 followUp。各行实际次数按记录环境统计。[写入分工](../../../docs/framework/workstreams/webflow-ui-20261212-01a26a86.md)

在 Chrome for Testing 154.0.8037.92 的专属静态 development 档复核安装，0.2.3 已启用。官网仍显示登录，原文档 Content 与 Observer 就绪，siteReady=false。真实 A 轮次 0/4，批准、B、A 写入和自动发送均 0。首缺可核验账号和本轮官方双消息。[只读核验](../../../artifacts/webflow-01a26a86/official-checked.json) · [上次登录现场](../../../artifacts/webflow-01a26a37-PYPHai/standard-login.png)

对 candidate-current/dist/ 下两个 production 包重新计算文件摘要，与原构建记录一致。Standard 为 109b4cb0，Developer 为 f2ea1b82。[Standard 构建](../../../artifacts/webflow-01a26a37-PYPHai/production-standard.log) · [Developer 构建](../../../artifacts/webflow-01a26a37-PYPHai/production-developer.log)

- UI01、UI02 在 Developer 关闭监听，同档重启，旧进程已退。开侧栏前订阅和观察器均 0，恢复后同文档各 1，执行/发送 0/0。[重启前](../../../artifacts/webflow-01a26a37-PYPHai/developer-boot.json) · [重启后](../../../artifacts/webflow-01a26a37-PYPHai/developer-boot-restart.json) · [停用现场](../../../artifacts/webflow-01a26a37-PYPHai/developer-boot-restart-off-after-restart.png) · [恢复现场](../../../artifacts/webflow-01a26a37-PYPHai/developer-boot-restart-restored.png)
- UI03、UI17、UI19 在 Developer 从扩展进入 Web Flow，产品五个页签、工具四页。脚本页打开帮助，关闭后回到脚本和原按钮。预览只走解析与匹配，注入返回 E_WEB_TASK_SCHEMA，直达开发页 ERR_FILE_NOT_FOUND，前后执行、结果、测试标记均 0。[导航](../../../artifacts/webflow-01a26a37-PYPHai/developer-release.json) · [焦点](../../../artifacts/webflow-01a26a37-PYPHai/developer-release-after-help.png) · [边界记录](../../../artifacts/webflow-01a26a37-PYPHai/developer-release-boundary.json) · [直达现场](../../../artifacts/webflow-01a26a37-PYPHai/developer-boot-restart-direct.png)

设计评审历史最低分为 96/100。当前候选实机评分待验。

### 2026-12-12 续接实施 · 01a26a37

用户已确认实施。当前可安装指定版本、搜索收藏、独立开关消息监听、从 Developer 诊断预览 V2。原工作树基线为 main `341a2f900`。历史设计评分最低 96/100 单列。[逐项前置、操作、预期、失败判据、计数、四组原引用、候选身份及证据索引](../evidence/webflow-ui-20261212-01a26a37.json)

**官网首阻**　上海时间 21:33，独占 Standard 测试窗口已安装 `chatgpt.conversation.create@0.2.3`。官网 HTTP 200，显示登录，输入框不可用，`siteReady=false`。首缺可核验账号、会话、本轮提交与官方双消息。真实 A 已发起 0/4，批准、创建 B、A 写入和自动发送均为 0，真实重投待验。[登录现场](../../../artifacts/webflow-01a26a37-PYPHai/standard-login.png) · [实际就绪记录](../../../artifacts/webflow-01a26a37-PYPHai/standard.json)

**下一步**　用户在该 Google Chrome for Testing 的 ChatGPT 窗口登录后，先核对同一安装、站点就绪和账号。用户在同一 A 分四轮提交，前两轮不同多行文本，后两轮相同参数且候选 ID 各异。每轮保持 `send=false` 和 `returnMode=none`，逐次核对只批一次、同窗后台新标签、草稿读回、原账及 A 焦点，再重投末轮。真实自动发送及回填另需授权。

**开发候选**　独立静态 development，Chrome for Testing 154.0.8037.92。Standard 实机使用 13755d88，Developer 先后使用 8a5e9e9a、96daf152、c3557496、868da5a2。最新 Standard 03a1de42 和 Developer 16ad18a7 已构建，包含云控更新，实机记录对应各自操作时的包。完整摘要和时间见索引。[Standard 构建](../../../artifacts/webflow-01a26a37-PYPHai/current-standard.log) · [Developer 构建](../../../artifacts/webflow-01a26a37-PYPHai/current-developer.log)

#### 本轮 UI01–UI24 实测

表中执行/发送次数按各行环境计算。夹具、受控站点和 Node 原记录见日志，缺截图项仅有对应的数据证据。

| 编号 | 状态 | 实测与缺证 | 证据 |
|---|---|---|---|
| UI01 | 部分通过 | 实机启用 1.1.6，Foundation、Content 和 Observer 已就绪。登录后热启动待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/standard.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/standard-overview.png) |
| UI02 | 部分通过 | 实机关闭后刷新仍停用，恢复后只挂一个 Observer。真实撤销站点权限后的新轮次待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/standard.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/standard-switch.png) |
| UI03 | 部分通过 | 标准版三页，三次开发接口均拒绝且无数据。开发版四页。production 静态包直达与注入待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/standard-navigation.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/standard-overview.png) |
| UI04 | 部分通过 | 实机安装 0.2.3，搜索和收藏跨页保留。冲突、越权和版本错误有模块证据，实机逐态待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/standard-review.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/standard-review.png) |
| UI05 | 部分通过 | 组件和调试页核多行、空格、来源与待批标识。官网待批卡待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/four-rounds.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/pending.png) |
| UI06 | 部分通过 | 组件核切换来源、双击和到期拒绝。实机拒绝与截止竞争待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/checks-final.log) |
| UI07 | 部分通过 | 夹具首轮 1/0，原文逐字读回。真实焦点、关闭侧栏与 B 留存待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/four-rounds.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/pending.png) |
| UI08 | 部分通过 | 夹具累计 4/0，四组引用互异，重投新增 0/0。真实四轮待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/four-rounds.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/receipt.png) |
| UI09 | 部分通过 | 模块只激活原受控标签，导航和失权拒绝。实机待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/checks-final.log) |
| UI10 | 部分通过 | 夹具历史 1→4，模块拒绝失权回读。实际重启、撤权和迟到响应待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/four-rounds.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/replay.png) |
| UI11 | 部分通过 | 已验证单批无继承与范围撤权。持续授权的实机命中待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/standard.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/standard-bindings.png) |
| UI12 | 受控通过 | 领取前、停止先胜、提交先胜、撤权丢回执依次 0/0、1/0、1/1、1/1，后两项效果未知。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/stop.log) |
| UI13 | 受控通过 | B 1/1，双消息、结果和释放可核，A 零写。真实发送另需授权。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/controlled.log) |
| UI14 | 部分通过 | 组件区分首缺证和首拒绝，回调未知可与结果已存同时呈现。实机故障注入待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/diagnostic-snapshot.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/diag.png) |
| UI15 | 部分通过 | 持久诊断重建 3→3，检查容量、超龄、披露与存储降级。实机断电待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/checks-final.log) |
| UI16 | 部分通过 | 初版清空确认缺少 Host 转发，修复后实机取消和确认正常。非空日志、系统导出竞态待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/developer.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/developer-clear-failed.png) |
| UI17 | 通过 | 开发版实机完整参数匹配百度 1.1.6，缺参数在匹配阶段拒绝，坏 JSON 在解析阶段拒绝。编辑即清空旧结果。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/developer-final.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/developer-final-preview-match.png) |
| UI18 | 隔离通过 | 本地两段生成中 0，最终一次模拟准入，六负例执行 0。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/preview-stream.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/stream.png) |
| UI19 | 部分通过 | 四次中断执行 0/1/1/1，发送及恢复新增均 0。物理断电和正式域互访待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/restart.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/before-persist.png) |
| UI20 | 受控通过 | 四例 B 各发 1，A 分别发 0/1/0/0。草稿已读回，改稿后保留，未授权超限拒写。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/controlled-readback.log) |
| UI21 | 受控通过 | B 提交一次，C 独立批准后仅拟稿，同一流程两组原账，累计 2/1，A 零写。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/edge.log) |
| UI22 | 受控通过 | 回填产生的命令被 E_WORKFLOW_FEEDBACK 拒绝。另测重启与换会话，新增 0/0。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/controlled-readback.log) |
| UI23 | 部分通过 | 实机订阅 2→1→0，观察器 1→1→0。中途加入水位与唯一消费在模块验证。官网提交和撤权待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/developer-counts.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/developer-counts-review-x.png) |
| UI24 | 部分通过 | 真实面板四宽度和明暗、CDP 页面比例、键盘与中文合成已核。物理缩放、输入法候选和长列表待验。 | [原记录](../../../artifacts/webflow-01a26a37-PYPHai/standard-widths.json) · [截图](../../../artifacts/webflow-01a26a37-PYPHai/standard-light320.png) |

**关键操作**　调试页模拟窗口 7 内 B 5–8 分别写一次，四次读回准确，第三、四轮同参不同候选。第四条重投回原请求。四个重启点中仅最后一个具备已持久化读回证据。[四轮原记录](../../../artifacts/webflow-01a26a37-PYPHai/four-rounds.json) · [重投](../../../artifacts/webflow-01a26a37-PYPHai/replay.png) · [读回未存](../../../artifacts/webflow-01a26a37-PYPHai/before-persist.png) · [读回已存](../../../artifacts/webflow-01a26a37-PYPHai/after-persist.png) · [确认修复后](../../../artifacts/webflow-01a26a37-PYPHai/developer-fixed-confirm.png) · [解析拒绝](../../../artifacts/webflow-01a26a37-PYPHai/developer-final-preview-error.png) · [停用 X](../../../artifacts/webflow-01a26a37-PYPHai/developer-counts-x-off.png)

**生产接线**　沿用原 SW、订阅租约、Gate、Runner、Authority 和 Controller。按真实安装、逻辑 ID、版本、代次与 Schema 匹配。新 ChatGPT 调用显式指定发送与回填，历史四字段按原语义核对。受审 B→C 在原账事务核父双消息、账号、正文、结果与释放，C 单独批准。X 仅接收当前文档完成事实。订阅表的多消费者持久事实幂等与只读查询有模块证据，官网原记录的跨消费者读取仍待验。[受控回执](../../../artifacts/webflow-01a26a37-PYPHai/controlled-readback.log) · [流程原账](../../../artifacts/webflow-01a26a37-PYPHai/edge.log) · [共享观察](../../../artifacts/webflow-01a26a37-PYPHai/subscriptions.json)

**云控**　同一个 job 只有旧派发未签发、未启动、无效果且由管理员明确封闭，才能在原绑定和有效租约内递增代次。两个本地 Provider 同一 PostgreSQL 17.11 竞争换派，1 个赢家、1 个执行槽，旧尝试不能领取许可。换代后的客户端按原声明和封闭历史复核。过租、未知效果、改参数、丢回执均沿用原账保护。真实多设备网络、真实网页已发后断联与远端部署待验。[PostgreSQL 24/24](../../../artifacts/webflow-01a26a37-PYPHai/pg-current.log) · [云控最终 108/108](../../../artifacts/webflow-01a26a37-PYPHai/cloud-advance.log) · [回执补报](../../../artifacts/webflow-01a26a37-PYPHai/cloud.log)

**验证与范围**　最新定向 Node 621/621，通过组有重叠。确认转发 2/2。侧栏视图扩展检查 19/23，另四项在修复前已失败，涉及两处 chrome 测试全局和两处 SSR 审阅及预览结构。[定向日志](../../../artifacts/webflow-01a26a37-PYPHai/current-tests.log) · [修前](../../../artifacts/webflow-01a26a37-PYPHai/confirm-before.log) · [修后](../../../artifacts/webflow-01a26a37-PYPHai/confirm-after.log) · [视图日志](../../../artifacts/webflow-01a26a37-PYPHai/view-full.log) · [本轮文件归属](../../../docs/framework/workstreams/webflow-ui-20261212-01a26a37.md)

### 上次实施记录 · 01a269ba

**2026-12-12 实施更新 · 部分完成**　用户已确认实施。基线为 main `341a2f900` 加本工作树增量。设计评审取最低 96/100。定向 Node 测试 1,507 项通过，失败、跳过、取消均为 0。Standard 与 Developer 的 development 独立构建均通过。实机验收仍有阻塞。[构建身份、测试命令、四轮原引用与恢复记录](../evidence/webflow-ui-20261212-01a269ba.json)

**首个确定阻断**　Chrome for Testing 154.0.8037.92 两个独立临时 Profile 在关闭侧栏时均已注册并启用 WebFlow 1.1.6，有站点权限，Content 与 Observer 已挂载。全局 bootstrap 为 `pending`。两版均 `siteReady=false`，Developer 官网首页返回 HTTP 403 验证页，缺可用输入框。临时实例与 Profile 均已释放。

**首个缺证**　需可操作的原 A 会话、可核对的账号、本轮提交及其官方用户和助手消息 ID。5 个已登记的登录测试 Profile 均有其他 owner。恢复条件为可独占的验收窗口、用户完成官网验证，核对同一候选和脚本安装后由用户发起四轮。官网自动发送与真实回填另需明确许可。

### 开发调试与复验

在仓库根目录执行 `node projects/webflow/dev/server.mjs`，打开终端打印的本地地址。测试会话有效 15 分钟，每次拟稿票有效 120 秒。正式 Developer 的解析预览沿用原诊断入口。

1. 按「多行草稿」「多行草稿乙」「风险清单」「同参新任务」依次操作。每轮点「校验并预览」，核对生成的 V2 JSON、空格和换行，再点「发送模拟」。此时只到模拟准入。点一次「仅批准本次夹具拟稿」，展开回执核对四种 ID。最后选「重投」重新预览和模拟，核原请求与批准按钮状态。
2. 「流式改稿」可观察两次生成中和一次终稿。负例在 JSON 或原始回复格式点「注入负例」。选任一「夹具重启时点」后重新校验、模拟和单次批准。中断会使原会话失效，刷新开始下一例。
3. `node projects/webflow/tests/auto-trigger-ui-server.mjs --diagnostics` 提供侧栏组件和模拟数据。进入「诊断 → 阶段、时间线与回执」筛选阶段。另用 `node projects/webflow/tests/webflow-ui-server.mjs` 核脚本搜索和收藏。各服务只监听本地，按 Ctrl+C 停止。

### UI01–UI24 本轮记录

下表对应下方原验收条件。执行和发送次数限于所在证据层。实机未触达的步骤保留待验。

| 编号 | 已核对的行为 | 仍缺的证据或实现 |
|---|---|---|
| UI01、02 | 两版关闭侧栏启动及观察器挂载有实机证据。组件切换监听时自动仍关闭。模块覆盖关闭缓存、撤权和重建水位 | 旧配置热启、实机停用与恢复后仅处理新轮次 |
| UI03、04 | 组件核两版导航和开发访问边界。沙箱搜索「百度」、空格收藏、切记录再回脚本，搜索与收藏保留，模拟派发 0。模块核安装冲突 | 两版原生侧栏直达测试、无效绑定各状态和完整绑定管理 |
| UI05、06 | 可信组件核来源、原文、安装、过期、切换和双击。夹具审批前零运行，原页面自行审批被拒 | 真实 A 的待批卡与两来源切换、拒绝和截止竞争 |
| UI07、08 | 同一个离线 A、安装、账本和模拟窗口。四轮单批，B 5–8 各写一次，逐字读回，四组独立 job/request/run/result，历史 1→4，A 零写，执行 4、发送 0。重投指回第四条，新增 0 | 真实同窗四个后台标签、焦点、草稿留存与关侧栏后的原记录 |
| UI09、10 | 模块核原目标和失权清除。夹具逐轮通过原历史查已存结果及释放，重启后归属待核时隐藏正文 | 真实目标激活、导航失效、SW 重启与撤权迟到响应 |
| UI11–13 | 模块覆盖一次许可、持续授权、撤销、停止及未知态恢复。夹具拒绝重复审批、重投 | 持续授权真实命中、提交竞争、真实的提交与直接回复阶段。受控 true + none 全链待验 |
| UI14–16 | 组件观察到首缺证为回调 UNKNOWN 且结果已存，切换持久 Result、脚本匹配和全部阶段。自动化核首拒绝、重建 3→3、超龄、容量、故障降级与失权清除 | 原生面板重开、系统复制下载及 Console 与撤权竞争 |
| UI17、18 | 开发页 10 个预设。YAML 和 JSON 回解、编辑失效、真实流式 DOM、共用 discovery、测试路由和模拟准入。半段候选 0，终稿准入 1，普通、引用、双围栏、重复键、错类型和未知脚本止于对应阶段。模拟执行和外发 0 | 正式 Developer 原生预览入口与测试域隔离的实机互访 |
| UI19 | 四个独立夹具会话在启动前、未读回、读回未存、已存后冻结传输并重建宿主。执行与写入各为 0、1、1、1，发送和恢复新增均 0。启动前由测试域显式撤销，最后一项凭原 Authority 解码确认读回。旧会话失效 | 真实断电、正式域和独立测试 Profile 的双向隔离。跨会话 B 归属未证时历史面板正文不可用 |
| UI20 | 沿用 0.2.2 回填、人工改稿、上限和原回执模块回归 | 受控 B 提交和四种 A 交付的目标侧计数 |
| UI21、22 | 协调器模块核排他领取、缺执行器零建页、父结果 valueWire、同实例续步独立许可、停止先胜和回填来源阻断 | SW 当前只接 onStartup。需受审流程、原 Gate 同事务子步准入、生产入队与结算、真实 B 双消息和跨重启防循环 |
| UI23 | 注册表模块核两方 2→1→0、单观察器 1→1→0、唯一消费、事实幂等与只读查询。实际文档租约已接 WebFlow | 独立扩展 X 按安装声明接入及实机共享，云控仅本机模块回归，待云端原子账和多设备核验 |
| UI24 | 组件 320/360/380/400 CSS px × 明暗 × CSS zoom 1/2 共 16 组，文档和抽屉横向溢出 0，按钮右越界 0。核 Space、方向键、Home/End、Escape 与焦点归还 | 原生侧栏物理缩放、真实输入法、长列表与遮挡。共享环境曾有阅读目录浮层 |

### 本轮写入范围

- 浏览器框架沿用原入口、账本、Controller 及安装器。公开沙箱无法证明真实消息、文档代次或审批手势。联调复现一次拟稿发往旧桥接协议，改由原 Web Task 通道发送。通用订阅和诊断读取分别核安装、权限与原来源。
- `src/page-events/` 的 document-subscriptions、subscription-registry、chatgpt-runtime、web-task-contract、web-task-ingress，`src/entrypoints/chatgpt-fixed-bridge.js`，`src/native-agent/` 的 chatgpt-background-adapter、chatgpt-bridge-trigger-gate、chatgpt-fixed-bridge-host、webflow-v2-entry、workspace-chatgpt-core、workspace-chatgpt，`src/ui/tool-shell.js`，`src/cloud-control/service.js` 和 `scripts/bundle-provenance.mjs` 对应源码校验值。
- WebFlow 的 `trusted/` 下 AutoSettings、CurrentTask、Diagnostics、RuntimePanel、useDiagnostics、host.css、chatgpt-bridge-page、chatgpt-trigger-diagnostics、core-runtime-health、workflow-coordinator，`src/task-intent-editor.js`，`dev/` 下 index.html、page.js、simulation.js、server.mjs，本执行计划及本轮脱敏证据。
- 项目测试涉及 auto-host、auto-settings-ui、auto-trigger-ui-server、chatgpt-background-ingress、chatgpt-invocation-gate、controlled-draft-runtime、controlled-draft-restart、fixtures/controlled-draft、dev-simulation、diagnostic-controller-fixture、diagnostic-ledger、diagnostic-recovery、diagnostic-reply-reader、listener-events、sidebar-bridge、task-v2-live-ledger、workflow-coordinator。公共回归涉及 tests/environment 下 chatgpt-independent-task-intent、page-subscription-registry 和 tests/cloud-control 下 result-revocation-r14。

### 原设计确认记录

**当前阶段为设计确认。** [三方架构、字段、调用样例和恢复规则](product-contract.zh-CN.md#webflow-三方架构与调用合同2026-12-12)。OD-AI-WORKFLOW-BRIDGE 当前仅保存两份文档，保留以下历史执行卡。上次源码观察为 main `341a2f900`。本候选的代码实施、模块测试、真实侧栏、官网、云端多设备均为 **NOT_TESTED**。用户确认实施后按下表推进。新任务先只读核当前源码、工作树及并行归属，盘点已有证据。

### 功能完成的顺序和证据

| 次序 | 从用户操作出发 | 完成证据 |
|---|---|---|
| 1. F1–F3 注册与就绪 | 启动 Browser，不开侧栏，打开已授权 A，提交全新一轮 | 同一 boot 的应用注册、启停缓存、Foundation、Content、Observer、见证及唯一消费者实据。用干净环境与旧设置分别核对 |
| 2. F4–F5 最小闭环 | 在同一真实安装上先后给出两条不同的多行 prompt，再给两条相同参数的新调用。每轮仅批准拟稿，关闭侧栏再查 | UI05–UI10。四个独立 job、原请求、运行、结果与原样草稿，A 零写、B 零发送；重投新增零。首拒绝或首缺证能定位 |
| 3. 背景和诊断 | 断开与恢复原 SW，依次撤权和关闭；从诊断追查丢失阶段 | 导航、权限和审批不会串任务。重建后可查有权历史，清诊断不清账。三种模拟边界可观察 |
| 4. 受控动作与编排 | 先在隔离夹具核授权发送、A 回填、B 接 C 及故障恢复 | 逐个核提交、回复、持久化、资源、交付和原身份恢复。官网发送及写回须另有明确授权才能进行 |
| 5. 复用与发布前验证 | 独立扩展 X、新脚本、旧消息、云控重投及两种 Edition | 独立安装和声明即可接入。原消费者无回归，实机与云端证据按实际取得范围单列。未验证项不标通过 |

### 真实入口与待补差距

| 文件与可定位入口 | 已有依据 | 需要补证或完善 |
|---|---|---|
| [chatgpt-bridge-page.js](../trusted/chatgpt-bridge-page.js) → [sw.js](../../../src/sw.js) → [web-task-ingress.js](../../../src/page-events/web-task-ingress.js) 的 handleChatGPT | 固定桥接、DOM 观察、来源与原领取链 | 共享租约、水位、受控来源证明、关闭侧栏和真实重启 |
| [site-profiles.js](../../../src/page-events/site-profiles.js) 与 [chatgpt-background-adapter.js](../../../src/native-agent/chatgpt-background-adapter.js) | 站点、适配器、候选与安装匹配 | 注册冲突、唯一 owner、独立扩展实证，避免把业务分支写进通用宿主 |
| [task-intent-contract.js](../src/task-intent-contract.js) 与 [contract.js](../../../src/platform/tasks/contract.js) | JSON V1/V2、installedKey、taskScriptId、validateManifestTaskParams | 无版本表单和单向转换、规范值回解校验，保留历史缺省与安装政策 |
| [Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js)、[RunHost](../../../src/run-host.js)、[脚本包](../../../task-packs/chatgpt.conversation.create/README.md) | 请求及重放保护、claim 取 scope.args、paramsWire、原 Authority 和持久结果 | 双索引、逐动作复验、实际安装与参数逐字核对；结果格式按[回填适配](../trusted/chatgpt-result-adapter.js)和[结果定义](../src/chatgpt-conversation-result.js)的交集 |
| [workflow-coordinator.js](../trusted/workflow-coordinator.js) 与 [installed-result.js](../../../task-packs/chatgpt.conversation.create/contracts/installed-result.js) | SW 接线查见 onStartup。队列、恢复及部分 outcome.value 读取已有代码 | 入队、结算和释放生产接线待核。复查旧推演的双领取、缺依赖却记建页、同实例子步被拒。统一按原 valueWire 核真父证据 |
| [cloud-control/service.js](../../../src/cloud-control/service.js) | assignmentIdentity、next、绑定和原回报路径 | 验证业务域、跨派发排他、撤权与补报，需要云端原子账及多设备实证 |
| [AutoSettings](../trusted/AutoSettings.tsx)、[CurrentTask](../trusted/CurrentTask.tsx)、[Diagnostics](../trusted/Diagnostics.tsx)、[诊断服务](../trusted/chatgpt-trigger-diagnostics.js) | 主导航、授权抽屉、诊断和解析预览 | 核版本隔离、上游模拟和历史投影。此前推演出现持久层 3 条、重建后面板 0 条，按 UI15 复核，未在本候选实测 |

### 共用测试条件

- 预设受信来源 A、独立受控执行页 B、可选后继 C，应用启用、站点有权限，安装已核的 `chatgpt.conversation.create@0.2.3`，无持续授权，原 A 有可核焦点及输入基线。默认用产品合同多行例，`send=false`、显式 `none`。正例通过原可信入口仅批准一次；需回填的正例切换到明确支持的 0.2.2 和对应许可。拒绝例在标明的环节注入差异。
- `执行/发送` 计 Controller 业务实际启动次数和自动向网页提交次数，含 B、A、C，不计人为发起的 A 消息。`+0` 表示相对原记录无新增。拟稿另计建页、写入和逐字读回。用原账与 Authority 关联原身份，用独立目标观察核实际动作，丢 ACK 时也按目标计。模拟单列测试域和正式域。所有表中事件名表示要核对的语义，落地时映射真实事件名。
- 按动作显式覆盖默认值。C07、C09 使用原云控已许可的一次发送。D02、D04、D06–D09 中 B 已批 true + none，C 仅在满足条件并另批后 false + none。D10 为已受审 0.2.2 的 B true 与 A send。所有发送故障变体须先具备相应受控许可。
- 每项保存候选版本、构建/安装身份、环境、入口与操作、前后状态、原关联引用、次数和首拒绝或缺证，证据按最小权限脱敏。任一参数、次数、状态、日志或来源不符即失败。缺证记未验证，UNKNOWN 有证可核时可判定该故障用例符合预期，业务效果仍记未知。
- 证据分静态核对、组件/预览、隔离 DOM、受控脚本、真实扩展与侧栏、真实站点和云端。不同候选、环境和层级分别记录。实施确认后遵循项目默认 ego(lite) 入口与既有专项环境合同。共享 Profile 的 TaskSpace 无法提供 Profile 隔离，需隔离的测试仅在可证隔离环境执行。

### 关键 UI 条件

以下均为验收设计，按真实路径验证。每一行的观察项及共用计数均为必查条件。

| 编号 | 前置与用户操作 | 预期 UI 与目标状态 | 执行/发送 | 日志与明确失败判据 |
|---|---|---|---|---|
| UI01 | 清洁环境冷启、旧环境热启，关侧栏先打开 A，再打开概览 | 逐层显示实际注册、Foundation、目标、Content 与 Observer。缓存关闭重启仍关闭 | 0/0 | boot 与文档代次匹配。仅凭随包或脚本目录显示就绪失败 |
| UI02 | 无目标、缺站点权限、主动关闭监听，依次恢复 | 显示无目标、缺权限、已停用和可用下一步，恢复后从新一轮开始 | 0/0 | 观察器计数 0→1；旧消息触发或无页显示正常失败 |
| UI03 | Standard 和 Developer 从扩展进入主导航，再尝试直达诊断 | 前者三页并拒绝开发接口，后者第四页诊断。正式 Developer 直达模拟页及调用注入接口均拒绝，测试会话数零。抽屉和帮助可返回原页 | 0/0 | 核宿主 Edition、产物和响应，隐藏按钮仍能读开发数据失败 |
| UI04 | 脚本页搜索并收藏，依次给出未装、未绑定、冲突、已停用、版本不符 | 各自显示原因和合法入口，搜索收藏保留。禁止批准无效绑定 | 0/0 | 匹配阶段能定位到首个阻断，目录当安装失败 |
| UI05 | 监听开启，自动关闭。A 本轮完整多行命令到达，打开运行与授权 → 当前任务 | 待批仅一项，显示来源、固定 ID、实际版本、任务引用、空行、空格、send、回填、默认来源和期限 | 0/0 | 候选→准入持久 ACK。批准前出现 B、变更参数或历史误入失败 |
| UI06 | 两个来源依次待批，先切换选项再点旧按钮；分别拒绝、等待超时、截止瞬间点击 | 旧引用无权批准新项，拒绝和过期只可查，倒计时重开不重置 | 0/0 | 逐项核 Request、原来源和期限；批准错误任务或旧项复活失败 |
| UI07 | 新一轮用示例多行，点击仅批准本次 B 执行，快速双击并关闭侧栏 | A 保持当前窗口与输入，原窗口新增一个后台 B，写一次、原样读回、保留可见草稿。记录为已准备、结果已存、移交已证、A 无需交付 | 1/0 | 原许可一次、claim 一次、draft.verified。空白变动、B 消失、抢焦点或显示已发送失败 |
| UI08 | 同脚本在下一轮换第二份多行文本，再在两轮用相同 prompt，不同候选分别审批；重投最后一条 | 连同 UI07 共四个独立 job 和四份准确草稿，重投仅指原记录 | 累计4/0 | 四组请求、run、result、四次读回，合并、串用或重投新增失败 |
| UI09 | B 仍在执行时点击查看执行页面；原 B 关闭、导航或移交后再点 | 仅主动操作可激活原受控 B，失效显示原因；无替代页 | +0/0 | 对照原窗口、文档和所有权；按 URL 误选其他标签失败 |
| UI10 | 完成后重开侧栏和 SW，从记录进入可信历史，展开原结果，挂起下一次查询再撤权，迟到返回 | 可核四条任务、步骤和结果，失权瞬间收起、清空正文，旧响应作废，新增披露为零。手动列表与可信历史有清晰入口 | +0/0 | 记录按原身份读取，沙箱看到自动任务正文、误判未执行或触发重跑失败 |
| UI11 | 单次批准后再给相同范围新任务；另用声明允许变量的脚本，在任务授权单独批准、关自动、撤范围 | 单次无继承。持续批准明确期限、可变键和次数。仅开启且命中的新调用运行 | 命中1/0，其余0/0 | 核许可范围和代次。只监听或开启开关即授权、改固定键仍放行失败 |
| UI12 | 0.2.3 已批 true + none，分别在领取前、填后提交前停止本次；另在已发未回执时撤权 | 前两例确认停止或待退场，末例显示未知并只查。关自动不能显示在途已停 | 0/0、1/0、1/1 | 另用提交与停止竞争，核原 Host 串行裁定及独立网页回执。停令先胜零提交，发送先胜累计一次且不再发，无法证实标未知。伪报停止失败 |
| UI13 | 隔离站点夹具已许可 true + none 提交，分离发送、生成中、完成、结果落库、资源释放 | 分阶段展示，一次真实提交证据对应一条直接回复。none 时 A 零写入 | 1/1 | 独立提交与结果记录，提前宣告完成或无完整回复显示成功失败 |
| UI14 | 真实来源见证缺失、bridge 只发未收、安装匹配拒绝、结果 ACK 丢失分别注入，打开诊断 | 提交见证缺失标未观测；bridge 无接收标首缺证；安装拒绝标首拒绝并跳过执行；结果 ACK 丢失先待核，原持久结果已证则转已存，查无证据维持未知 | 前三0/0，末例1/0 | 核因果与阶段，缺 ACK 直接显示未执行或提供重发失败 |
| UI15 | 持久化三个有权事件，重建服务、重开诊断并刷新；另测超龄、容量和存储故障 | 无淘汰时原三条各一次，旧健康标过期。越界显示淘汰，故障显示降级 | +0/0 | 对照原存储、读取接口和列表；3→0、重复、用缓存冒充当前健康失败 |
| UI16 | 搜索筛选、复制、下载、可选 Console、取消清理再确认，注入迟到旧事件 | 脱敏一致，取消保留，确认仅清诊断；旧记录和授权仍可查，重复调用仍受阻 | +0/0 | 另将复制、下载和 Console 输出挂起后先撤权，系统交付及打印各零次，丢弃迟到响应。泄露、旧事件复活或清掉原账失败 |
| UI17 | 原解析预览输入合法和错误 V2；开发模拟页点预设、编辑 YAML、预览再切换 JSON | 预设只填充，改稿使旧预览失效；正确值回解一致。非法 YAML 定位错误 | 0/0 | 原预览只标 parse/match，出现模拟观察成功或点击预设即派发失败 |
| UI18 | 隔离页发送流式改稿，插入普通文本、引用、多围栏和重复键 | 实际生成 DOM，半段零候选，唯一终稿一次模拟准入，负例在对应阶段止 | 0/0 | 普通文本与引用止于发现，多围栏止于唯一性检查，重复键止于解析。核 DOM→观察→路由；跳过上游或产生正式效果失败 |
| UI19 | 四个测试会话各批夹具一次，分别在 Controller 启动前、启动后未读回、已读回未持久、读回已持久后重启。用原会话访问正式域 | 未启动项终止、未读回待核、已读回未持久仍待原证据、已证项显示准确读回，均标测试，过期会话拒绝 | 测试依次0/0、1/0、1/0、1/0；正式及恢复新增均0/0 | 查两域安装、额度、授权和结果；互读、外发或重启自动再跑失败 |
| UI20 | 0.2.2 已批 B true 和 A 对应模式，依次验证 draft、send、send 填后人工改字、send 超长且无引用许可 | 每例 B 提交 1。A 依次保留草稿、发送、保留人稿、拒写，A 提交 0/1/0/0 | 1/1、1/2、1/1，未批超限1/1 | 核交付键及真实 A 消息；覆盖人稿、静默截断、错误回填或发送两次失败 |
| UI21 | 0.2.3 已批 B true + none，受审流程产生 C，候选先于结果，释放前后查步骤并独立批准 C false + none | 等待父证据→待独立审批→同一流程新增一步；父子可双向查，B 发一次，A、C 零发送 | 累计2/1 | 核双消息、父 run/result 与步骤槽。提前执行、另起根或拒绝合法同实例失败 |
| UI22 | 0.2.2 许可 B true + A send，A 回填触发含命令的回复，换会话或重启；再由用户独立发起新轮次 | 自动来源被阻断，有可靠新见证才重新待批 | 原1/2，新增0/0 | 查效果与来源因果；同文被认作回执、回填自循环失败 |
| UI23 | 两个扩展共享文档，加入中途订阅、关闭侧栏、依次停用和撤权 | 当前轮不补发，下一轮只命中唯一扩展。订阅 2→1→0，观察器 1→1→0 | 合法1/0 | 对照水位、实际观察器和撤权，残留扫描或双消费失败 |
| UI24 | 320/360/380/400 CSS px、明暗主题、100%/200% 缩放，长文本、长列表、输入法和纯键盘操作 | 无整页横向溢出或操作被遮挡，换行可核；方向键、Home/End、Tab、Enter/Space、Escape 与焦点归还正确 | 0/0 | 检查可访问名称、焦点和截图。输入法回车误批、抽屉遮挡或焦点跳到其他任务失败 |

### 原有 50 项反例及新增边界

五组各十项。UI 条件是用户视角的交叉验收，案例总数与评审轮次分别统计。

#### A. 身份与迁移，10 项

| # | 前置与输入 | 预期状态 | 执行/发送 | 必查日志及失败判据 |
|---|---|---|---|---|
| A01 | 同脚本，两条新消息，不同 prompt | 两个独立任务 | 2/0 | `job.created` 两次，参数串用失败 |
| A02 | 同脚本，两条新消息，完全相同参数 | 两个独立任务 | 2/0 | 两个 job，合并失败 |
| A03 | 已接收候选，更换 eventId 重投 | 命中原记录 | 1/0 | `candidate.duplicate`，新增 Run 失败 |
| A04 | 原候选改参数、脚本或模式 | 冲突拒绝 | +0/0 | `candidate.conflict`，覆盖原记录失败 |
| A05 | 同轮原 V2 与表单生成的 V2 并发，或换候选、换已支持的协议重投 | 唯一赢家 | 1/0 | `invocation.duplicate` 或来源拒绝，双执行失败 |
| A06 | 不同账号、扩展或来源同名候选，各有新轮次和独立授权 | 分别隔离 | 2/0 | `owner.resolved`，跨域读写失败 |
| A07 | 切换前已存四字段 V2、原见证和原合法拟稿许可 | 按原缺省，仅原请求 | 1/0 | `legacy.scope`，变成显式 none 失败 |
| A08 | 旧许可套新意图、未知协议、旧墓碑或在途重投 | 拒绝或查原记录 | +0/0 | `grant.mismatch` 或原状态、协议拒绝，继承授权失败 |
| A09 | 已批准后升级或同版本重装 | 原请求停止 | 0/0 | `installation.changed`，旧批执行失败 |
| A10 | 迁移断电、历史回复重新生成、索引冲突 | 拒绝新准入 | 0/0 | `migration.fenced`，历史重放失败 |

补充边界包括同源切换账号、旧授权查询的信息隔离，以及 0.3.0 双 SUBMIT 并发和断电恢复。两阶段正常累计两次执行、一次提交。

#### B. 参数准确性，10 项

| # | 前置与输入 | 预期状态 | 执行/发送 | 必查日志及失败判据 |
|---|---|---|---|---|
| B01 | 多行、空行、空格、中文和 emoji | 原文逐字一致 | 1/0 | `params.verified`，任一字符变化失败 |
| B02 | YAML `\|` 和 `\|-` | 末尾换行语义准确 | 各1/0 | `text.preserved`，错误 trim 失败 |
| B03 | 顶层或参数重复键、转义重名 | 解析拒绝 | 0/0 | `format.duplicate`，最后值覆盖失败 |
| B04 | 字符串 false、null、非法数值 | 类型拒绝 | 0/0 | `params.type`，自动转换失败 |
| B05 | 原已存合法 V2 缺 send、新 ChatGPT 缺 send 或模式 | 存量按原许可补 false，新入站拒绝 | 1/0、0/0 | `params.default`，错误补值失败 |
| B06 | 已授权变量变化、固定 send 被改变 | 合法新调用通过，固定项拒绝 | 2/0，违规+0 | `policy.fixed`，越权变化失败 |
| B07 | 4096、3000、16 键及深度临界值 | 边界内准入、超界拒绝 | 合法1/0，非法0/0 | `params.limit`，规范化后溢出失败 |
| B08 | YAML 多文档、别名、锚点、折叠、合并 | 输入拒绝 | 0/0 | `yaml.unsupported`，隐式解释失败 |
| B09 | 伪造目标、安装、篡改 paramsWire | 提交前拒绝 | 0/0 | `snapshot.mismatch`，篡改生效失败 |
| B10 | 不支持的模式、模型设置、直接 SUBMIT | 能力拒绝 | 0/0 | `capability.denied`，错误放行失败 |

发送动作还须覆盖以下变体。

| 输入 | 预期 |
|---|---|
| 已授权 `send=true + none` | 执行 1，发送 1 |
| 发送前末尾换行丢失或用户改稿 | 执行 1，发送 0 |
| 拟稿脚本尝试通过 Enter 提交 | 执行 1，发送 0，动作被拒绝 |
| 已占效果槽、提交前断电 | 执行 1，发送 0，等待原记录核对 |
| 实际已发送、ACK 丢失 | 执行 1，发送 1，禁止重复提交 |

#### C. 云控幂等，10 项

| # | 前置与输入 | 预期状态 | 执行/发送 | 必查日志及失败判据 |
|---|---|---|---|---|
| C01 | 同一 assignment 重复领取 | 复用原等待请求 | 1/0 | `assignment.duplicate`，重复执行失败 |
| C02 | 同派发改参数或目标 | 冲突拒绝 | +0/0 | `request.conflict`，覆盖失败 |
| C03 | 同 job 换派发并修改业务内容 | 拒绝内容变化 | +0/0 | `job.digest-mismatch` |
| C04 | 旧尝试已明确未开始且封闭 | 合法新派发 | 1/0 | `attempt.advanced`，两次执行失败 |
| C05 | 两台设备并发争领 | 仅一台获得有效执行权 | 1/0 | `permit.exclusive`，双赢家失败 |
| C06 | 准入前租约过期 | 停止准入 | 0/0 | `lease.expired` |
| C07 | 已发送后租约过期并换派 | 只核对原结果 | 1/1 | `effect.unknown`，重发失败 |
| C08 | 设备重配、配对代次变化 | 隔离旧记录 | +0/0 | `pairing.changed`，旧身份复活失败 |
| C09 | 云端已收结果，本机丢失 ACK | 原结果幂等补报 | 1/1 | `receipt.reconciled`，重跑失败 |
| C10 | 重启后错 runRef、结果冲突或撤披露 | 拒绝错误回报 | +0/0 | `receipt.conflict`，重复披露失败 |

补充验证许可落账后断电、旧许可迟到、取消与许可同时提交，以及同一调用者相同 `requestKey` 携带不同请求摘要。

取消先取得事务所有权时执行次数为零。许可先落账时禁止再次换派。

#### D. 编排与恢复，10 项

这里的累计发送次数包含自动发送 B 和自动回填 A。

| # | 前置与输入 | 预期状态 | 执行/发送 | 必查日志及失败判据 |
|---|---|---|---|---|
| D01 | 流式半成品已合法，最终修改后重复渲染 | 仅执行最终内容 | 1/0 | `reply.complete`，半成品执行失败 |
| D02 | 已批准 B send=true、none，正常调度与启动恢复并发领取 B | 一次领取、一次扣额 | 1/1 | `claim.won/lost`，重复执行失败 |
| D03 | 已排队，执行依赖缺失 | `BLOCKED_DEPENDENCY` | 0/0 | `dependency.missing`，提前记建页失败 |
| D04 | B 已发送，回复未完成时崩溃 | 原效果待核对 | 1/1 | `reconcile.original`，再次创建 B 失败 |
| D05 | B 拟稿完成，随后用户手工发送同文 | 原拟稿任务结束 | 自动1/0 | `draft.verified`，自动晋升失败 |
| D06 | C 先到，B 结果和释放后到 | 等结果、等释放、独立批准 | 2/1 | `continuation.deferred`，提前运行失败 |
| D07 | 同文其他流程的父结果，或伪造布尔见证 | 拒绝错误父步骤 | 1/1 | `parent.mismatch`，误接 C 失败 |
| D08 | 候选要求跳步，或沿用 B 许可 | 非法边拒绝，合法边待批准 | 1/1 | `edge.denied`，越权续步失败 |
| D09 | 同流程合法 C 重复到达 | 追加唯一 C 步骤 | 2/1 | `step.appended`，拒绝合法 C 或双执行失败 |
| D10 | A 已收到回填，ACK 丢失并切换会话 | 原交付待核对 | 1/2 | `delivery.unknown`，补发或串会话失败 |

必须额外覆盖以下组合。

- A 填入结果后用户改稿，A 自动发送次数为零。
- B 发送后用户插入同文消息，无法证明直接父子关系时 C 执行次数为零。
- C 候选超时后重启，保持终态。
- C 截止瞬间与批准并发，以事务内截止校验为准。
- 自动回填产生新调用命令，新增执行次数为零。
- 已提交但消息 ID 尚未绑定时断电，跨扩展监听仍不得重放，后续独立新用户任务允许正常执行一次。

#### E. 框架解耦与监听，10 项

| # | 前置与输入 | 预期状态 | 执行/发送 | 必查日志及失败判据 |
|---|---|---|---|---|
| E01 | 零订阅，页面大量 DOM 变化 | 无业务观察及轮询 | 0/0 | `listener.idle`，残留扫描失败 |
| E02 | 第二个扩展 X 独立注册并接收合法命令 | 仅 X 消费 | 1/0 | `route.selected`，WebFlow 误消费失败 |
| E03 | 两个扩展声明冲突路由 | 拒绝冲突，原合法消费者运行 | 1/0 | `registration.conflict`，抢占失败 |
| E04 | 安装符合通用合同的新动态脚本 | 按 ID 精确执行 | 1/0 | `binding.resolved`，需要新增框架业务分支失败 |
| E05 | 双订阅共享观察器、流式反复变化 | 一个观察器，一个最终命令 | 1/0 | `reply.deduplicated` |
| E06 | 关闭侧栏并恢复 SW，产生新回复 | 恢复监听并正常调用 | 1/0 | `subscription.reconciled`，历史补跑失败 |
| E07 | 双订阅依次停用和撤销权限 | 订阅数 2→1→0 | 0/0 | `listener.disposed`，迟到回调生效失败 |
| E08 | 同 Tab 会话切换后再返回 | 原批准失效 | 0/0 | `source.changed`，旧来源提交失败 |
| E09 | 重复发布完成事实并查询原记录 | 各消费者逻辑消费一次 | +0/0 | `fact.deduplicated`，查询触发执行失败 |
| E10 | 解析预览、DOM 模拟、受控联调 | 三个来源独立可辨 | 0/0、0/0、1/0 | `simulation.*`，借用正式授权失败 |

另核以下情形。

- 流式生成中途加入订阅，新消费者对当前轮次执行零次。
- 多适配器无法确定唯一命令归属，全部拒绝。
- 适配器升级时旧流式内容不能触发新调用。
- 旧租约实例迟到恢复时不得产生第二个观察器。
- 模拟候选和正式候选同名，防重、额度、授权和结果分别隔离。
- 清空诊断后重新投递旧候选，仍然不能重复执行。

### 修订后必须追测的并发边界

| 对应用例 | 额外输入与先后次序 | 预期及独立观察 |
|---|---|---|
| A05–A10 | 同账号新轮换候选、跨账号用同名、无账号旧行、迁移断电后重启 | 独立新候选可各执行一次；同一旧轮及无法证新的轮次新增 0/0。跨账号不能由响应探知占用。核冻结范围和水位，重启不能解除。分别丢一个索引，并发解冻和新轮准入，同主证据齐时只补原索引，异主保留原行且冻结，新增 0/0 |
| 双重未命中（A05、A10） | 已执行 c1，重启后分别丢消息索引再同轮改 c2、丢候选索引再新轮复用 c1、两索引全丢后命中已完成行或墓碑，持续许可仍有效 | 独立查原账，新增请求、执行、发送全部零。诊断显示防重冲突或覆盖不完整时的冻结原因，恢复索引也不自动执行。对照完整账上独立新轮和新候选只有批准后 1/0 |
| 核对超限（A10） | 令原账核对预算耗尽，重启后恢复核对能力 | UI 指明防重核对未完成，冻结持久有效。完成核对后仅更新覆盖证据，原项新增请求、执行、发送均零 |
| 跨批修订（A10） | 第一批查无命中，第二批前有并发请求占用同一消息槽，原账修订改变 | 旧核对作废，日志显示重查和原行冲突，旧候选新增请求、执行、发送均零，唯一赢家累计至多 1/0 |
| A07、B05 | 分别送已有合法旧请求、今天新生成的四字段、用同样字节冒充旧记录的网页消息 | 原请求仅按原见证复核。新建 ChatGPT 缺显式动作或模式 0/0，缺省不得改为 none。可用的新 V2 显式原文和转换产物各在独立新轮 1/0 |
| B01–B10 | 对原文、转义膨胀后的 JSON、补值后规范信封各做 4095/4096/4097；解码 prompt 2999/3000/3001，含代理对、尾 LF 和两种规范等价但字面不同的 Unicode | 其余约束均合格时边界内 1/0，超界或非法 Unicode 0/0。核首拒绝位置和完整码元。审批后篡改与未声明变量套用均 0/0 |
| C01–C10 | 旧许可落账后断电、发生过效果但换设备、结算换 resultId、申请多阶段、首报前与补报前分别撤披露 | 已有尝试仅查账，新增执行与发送 0/0。撤权先胜两种正文均 0 次；首次已发后撤权累计 1 次。多阶段零派发，原生单 Run 准备不晋升。独立计本机传输交付和云端接收，两者分开。注入外发后丢包再撤权，正文累计外发 1、云端收到 0、补发 0。查云端排他账、接收回执和本机原记录 |
| D02–D04 | 领取后提交围栏前断电、围栏后未发与已发未确认分别断电；同份准备并发提交 | 可证未越界仅原请求换代扣一次；越界只对账，实测 1/0 与 1/1，新增 0/0。两阶段含准备累计 2/1，核 retainedFrom 与唯一提交行 |
| D06–D09 | 父流程停止与 C 入账同时竞争，先后各一次 | 停止先胜零 C 请求；C 先胜且未派发则行失效，另在已领取但未派发时先停止。三种均 C 零启动，只见 B 1/1，核父修订和子槽代次，出现 C Run 即失败 |
| 回填恢复（D10） | A 写围栏后、读回前、提交围栏后、真实发送后分别断电，恢复时用户改后恢复同文 | A 写和提交各至多一次。围栏内效果未知只查原记录，重启新增写入和提交均 0。核写入、读回、提交、消息四段证据；旧 ACK 不复活。另做正例，已证读回、原独占修订连续可证、许可有效、提交围栏未占时可首次提交一次，恢复重填 0，累积 B 和 A 各发送 1 |
| E01–E10 | 同时启用 X，旧租约延迟，自动 A 消息已发尚未绑 ID 时断电，新订阅中途加入 | 观察器峰值一，旧轮、归属不明及新加入者新增 0/0。正常独立提交按唯一处理者 1/0。统计真实回调、消息基线和所有环境域的账 |

### 评审口径与证据范围

上一稿五组共 50 个桌面反例，五轮设计活动中三位审阅者承担独立评分，另两位补充反例。上次五项专项复评为身份 96、参数 97、云控 97、编排 95、解耦 96。整体 92→98，修订阻断自动回填循环并限定云控单 Run。上次包含新增 V3 的提议，本稿改为无版本编辑表单生成已有 V2，并补充 24 项独立编号的 UI 条件。

本稿按正确性 30、边界隔离 25、恢复 25、可测试性 20 独立评分。采用各评审最终分的最低值，目标 ≥95，误执行、跨域披露、重复副作用或关键路径不可判定均否决。首轮三位反方分别就三方与参数、编排与云控、UI 验收给出 89、87、86。修订已加入可信历史判定、账号隔离、原文与规范值分别计量、父流程停止竞争、分段交付围栏和首报前撤权，明确 UI 失权清屏、拒绝迟到披露、模拟中断分段计数及首拒绝与首缺证的不同终态。

本次由三位原生子代理分别独立评审，编排审阅者另做跨领域整合终审。按专项初评、专项复评、整合初评、整合复评共四个阶段统计。下表分项为各自复评结果。

| 评审范围 | 初评 → 复评 | 正确性 | 隔离 | 恢复 | 可测试性 | 主要修订 |
|---|---|---:|---:|---:|---:|---|
| 三方、身份与参数 | 89 → 96 | 29 | 25 | 24 | 18 | 切换前原请求认定、稳定账号域、长度计量、单侧索引修复和解冻竞争 |
| 编排与云控 | 87 → 97 | 30 | 25 | 25 | 17 | 父停止与子入账串行、交付分段和外发边界、已领取未派发时停止 |
| UI 与验收 | 86 → 96 | 29 | 25 | 24 | 18 | 撤权清屏、迟到响应、模拟中断、负例首拒绝与停止竞争 |
| 跨领域整合 | 93 → 98 | 30 | 25 | 25 | 18 | 双键均未命中仍核原账和墓碑，明确各发送动作的许可前提 |

**按最低复评分计 96/100，整合终审 98/100，设计通过，无剩余否决项。** 终审的两个扣分点是核对预算耗尽和跨批修订变更的独立判据，已作为追加变体列入上表，保留原评分。实施确认与实测结果单独登记。当前仍须证明真实安装与参数读回、后台连续性、原权威并发与恢复、真实 UI 及云端排他。

---

## Web Flow 事件链核心交付（2026-12-03）

评审候选 **WF-20261203-R4**。产品操作与决策见 [同版 PRD](product-contract.zh-CN.md#web-flow-协议调度与开发验收2026-12-03)。写入仅限这两份文档的本日章节。原对话独立初稿、旧请求及在途工作保留。

### 执行时序

~~~mermaid
sequenceDiagram
    actor U as 用户
    participant A as ChatGPT A
    participant C as 固定 Content 适配器
    participant W as Browser Worker
    participant F as Web Flow 准入与原 Ledger
    participant H as 可信原侧栏
    participant O as Offscreen RunHost
    participant K as Worker Foundation Broker
    participant R as Foundation Authority / Controller
    participant J as Controller 脚本 Worker
    participant B as 独立执行标签 B
    U->>A: 原生提交一条请求
    C->>C: 见证提交并发现同轮唯一完整助手 V2 围栏
    C->>W: 固定 bridge auto-task
    W->>F: 校验 Chrome sender、当前 A、应用、固定任务及安装
    F-->>C: 持久 Request 回执或阶段拒绝
    H-->>U: 显示原 Request 及匹配参数，待批准
    U->>H: 点击仅批准本次 B 执行
    H->>F: controlBridge 经原 Gate 写入 Request 专属许可（本版要求）
    H->>C: sidebar-control 定向同一 A documentId
    C->>W: 原文档 background-ready
    W->>F: 重验并 arm 同一 Request
    W->>O: ensureRunner
    O->>F: claim 同一 Request，记录原 offscreen 后复验安装
    F-->>O: 原领取及复验回执
    O->>K: RunHost.start 发送 startControllerRun
    K->>F: withControllerAdmission 持久 controllerSubmitted 围栏，再复验
    F->>R: 按同一 Request / Host / 安装接纳并占槽
    R->>B: 原 Authority 建立并绑定 owned tab
    R-->>K: 原 Run、占槽及 B 绑定回执
    K-->>O: start ACK
    O->>J: 收到 ACK 后创建脚本 Worker
    J->>R: 受控 Locator 命令
    R->>B: 执行或拟稿
    B-->>R: 目标、动作和结果证据
    R-->>J: 原 Locator 回执
    J-->>O: 脚本终态，随后确认 Worker 退休
    O->>R: finishControllerRun 保存原 Run/Result（经 Worker Broker）
    R-->>O: 原终态与 Durable Result（丢 ACK 查原 snapshot）
    O->>R: retireControllerTarget 验证原 B 与槽释放（经 Worker Broker）
    R-->>O: 原 Run 退休回执（不明时查原 Run）
    O->>F: settle 同一 Request，none 记 not-required
    H->>F: 可信 history / 诊断读取
    F-->>H: 受权结果/交付/释放和关联身份
~~~

读取已有源码及未提交差异。下表「目前」为静态核证，「验收证据」须由候选运行取得。拒绝、撤权、ACK 丢失和结果歧义按原权威停在对应边界。

| 边界、owner 与入口 | 可信输入 → 输出 | 失败与验收证据 |
|---|---|---|
| B01 Web Flow 固定页面。`chatgpt-fixed-bridge` → `initChatGPTFixedBridgePage` / `witnessSubmission` / `observe` | 固定 Content 在顶层 A 见证本轮可信提交，关联 route/turn 与唯一完整回复 → 候选文本和轮次键。见证仅由固定 Content 采集；Worker 复读的是当前 DOM 与候选字节。 | 无见证、旧轮次或未完成回复在 Content 停止，无候选消息，零 R/U/B。Content 发送与 Worker 收到分别取证。[固定入口](../../../src/entrypoints/chatgpt-fixed-bridge.js) · [轮次发现](../../../src/native-agent/chatgpt-task-discovery.js) · [Worker DOM 复核](../../../src/native-agent/workspace-chatgpt.js) |
| B02 Browser Worker / Page Events。`initServiceWorker`、`handleChatGPT`、`captureSource` / `assertSource` | Runtime 消息与 Chrome sender.id、顶层 frame、tab/document、当前 URL/路由、站点权限 → 可信原 A 和接收回执。来源由 Chrome 取得 | 错扩展、过期文档、frame/站点不符拒绝。接收与持久 ACK 分别记录，缺失显示未观测。[Worker](../../../src/sw.js) · [入口](../../../src/page-events/web-task-ingress.js) |
| B03 Web Flow 固定业务适配。`admit` → `matchV2` → `resolveWebFlowV2FixedTarget` | 解析 V2、有效注册及仍是同轮的候选、固定入口、Authority 安装 → 冻结的 taskId、targetUrl、args、mode、安装 pin，原 Ledger 准入后才回 Request | 格式/无绑定/未装/身份或范围冲突分别记录。校验成功仅表示匹配，review 待决仍零 Run。复核实际准入行及去重，而非仅看 UI。[适配](../../../src/native-agent/chatgpt-background-adapter.js) · [绑定](../../../src/native-agent/webflow-v2-target.js) |
| B04 可信当前任务 / Trigger Ledger。`CurrentTask → controlBridge → 原 Worker Gate` | 可信侧栏用户手势、原 A、候选及冻结 scope → D-03 的 Request 专属许可。事务读回通过才由原宿主发送绑同一 documentId 的 `sidebar-control`，A 回送 `background-ready`；持续批准仍走现行独立入口。 | 分别记录写入、原设置和 epoch、定向交接 ACK、`armWebTask`、`ensureRunner`。未经核实不交接，未返回按 S2/S3 查。现代码尚缺仅本次可信写入口。[控件](../trusted/CurrentTask.tsx#L215) · [可信宿主](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L761) · [Ledger](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L520) |
| B05 Browser Offscreen / Worker Broker / Foundation。`cloud-runner → runWeb → claim → RunHost.start → startControllerRun` | 原 offscreen documentId 领取后复验安装。Worker 的 Broker 包装 `withControllerAdmission`，写入一次性提交围栏并最终复验后进原 Authority。以持久 Request/Host/安装接纳、占槽、B 绑定为实际执行身份；RunHost 收到 start ACK 才创建脚本 Worker。 | 领取、写围栏、Authority 接纳、B 绑定与 Worker 已启动分开。S3c 查原 claim；S4 允许已发 start 且 ACK 不明的原 RunHost 用原 fence/退休对账。关闭 A 时旧标记与接纳凭证分开（E13）。[Offscreen](../../../src/entrypoints/cloud-runner.js) · [Broker](../../../src/platform/host/broker.js#L263) · [围栏](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L474) · [RunHost](../../../src/run-host.js#L118) |
| B06 Controller / 独立 Task。owned target → ChatGPT Task Manifest、Locator、站点回执 | native owned tab、顶层文档、targetSession/version 和 origin → 新 B、草稿或一次发送及同条完整回复。 | 采集同一次 B 的创建、绑定、导航/替换/移除、Locator 派发及退休；无生命周期证据显示未观测。run 失败和 fill 效果 UNKNOWN 可并存。运行内不可更换 B。已交还的 B 通过浏览器手动打开。[Controller](../../../src/platform/host/controller-methods.js#L399) · [失效监控](../../../src/sw.js) · [Task](../../../task-packs/chatgpt.conversation.create/README.md) |
| B07 原 Authority → Web Flow 结算与查询。`settle`、`history`、`diagnostic-read/verify` | Request、offscreen owner、唯一 Run/Result、安装和当前授权 → 独立读回完整结果或受控状态。RunHost 先等脚本 Worker 退休，调用 finishControllerRun 保存原结果，再调用 retireControllerTarget，之后 Web Flow 独立核对同 Run 的 release 并保存 none 的 not-required。 | 可信历史回显完整值须满足 PRD 的披露围栏和字段合同。源码 `history` 有受限时仍带 `scope/candidate` 的差异，设计要求服务端复验后裁剪。诊断为只读投影，无回填或重投权限。[RunHost 结算](../../../src/run-host.js#L176) · [结算和历史](../../../src/page-events/web-task-ingress.js) · [诊断投影](../trusted/chatgpt-trigger-diagnostics.js) |
| B08 Developer 诊断 Preview。`previewDiagnosticSimulation` → `diagnostic-simulate` → `simulate` | 实际可信侧栏和 Developer Edition、受限 JSON/围栏 → 共用 V2 parser / 安装 matcher，仅返回脱敏阶段、taskId、version。 | 匹配使用只读路径（`initializeCatalog:false`），不纳入真实 A 的 trace、不写业务账本、不分配 R/U/S、不运行脚本。Standard broker 拒绝，沙箱无此 API。E08 另行执行夹具。[宿主](../../../src/ui/tool-shell.js#L220) · [入口](../../../src/page-events/web-task-ingress.js#L650) · [适配](../../../src/native-agent/chatgpt-background-adapter.js#L92) |

### 独立验收里程碑

| 里程碑 | 范围和独立完成条件 | 所需输入与集成验收角色 |
|---|---|---|
| M1「开发／我的」独立脚本 | E00、E01、E01W、E02。从「开发」定位或打开只读来源，覆盖「我的」实载草稿、新调试窗内从占槽开始绑定同一 B，之后交还原 B。夹具另证单次提交和结果。 | 使用受审安装和原 Controller。独立 Task 取证者交任务身份、入口、B 及回执给 Ego 联调取证者。可独立于网页准入。 |
| M2 开发日志与协议模拟 | E04–E09、E13、E15–E16。原可信诊断可核对阶段/拒绝，预览零副作用。离线可信链夹具和 Ego 回环行为分别取证。 | 诊断 UI 与 Browser/Worker 核对投影和回执格式。独立夹具需有受审测试 Task，官网安装和真发送可后置。由 Ego 联调取证者汇合技术与 UI 证据。 |
| M3 实际官网 | E03、E10–E12、E14。相同实载候选完成可信批准、后台 B、确切回复、可信历史和失败恢复。 | M1/M2 的身份、拒绝和回执已核对，且开发实载入口可用。Ego 联调取证者串行保全官网回执，一个授权候选对应一个 Run。历史行只读。 |

### 原请求查询与停止点

同一 Request 发生歧义时，从「运行与授权 → 当前任务 → 查询原请求 → 后台原请求与对账」查询；可信历史按权限展开同一结果。闭合的负例要有原权威证据。诊断项缺失时记未观测，不能用加载状态反推零副作用。下面注入点仅用于隔离夹具，预先暂停原步骤，记录触发时的 Request/Run/Result、运行槽、B 和命令基线，放行一次并只读对账。稳定状态在 30 秒内无证据即记录 UNKNOWN/未观测并停该用例。绝不重投或手动清理原账本。

| 编号 | 屏障与模拟故障 | 原身份应查到的证据和禁止动作 |
|---|---|---|
| S1 准入 ACK | 原 Ledger 持久 Request 后丢回复，另做未持久前已明确拒绝的对照 | 现有持久行或权威零行。按原候选找到原 Request，未获批准零 Run/B。未知跨重启不再准入。 |
| S2 批准交接 | 分别在许可写入后但最终读回前，注入精确撤权、换代或读回不明；另做许可及读回成功后定向 A 的 sidebar-control ACK 丢失 | 前组读取原 Request、settings、撤权／代次与 Hand-off 记录，零定向 hand-off、零 Run/B。后组按原许可、A 的交接 ACK、arm 分别对账；无证据保持未观测，禁止再次批准或通知 A。已 arm 走 S3。 |
| S3 arm / Runner | 原 `webReady` 写入后 `ensureRunner` 未返回 | 查同一行 armed/consumed、offscreen 原实例和 slot。无 Run 可观测时等待原调度至期限或只读查询；用户停止用原取消。没有上层重试、并行 Runner 或新 Request。 |
| S3c claim / 安装复验 | 分别在同一行写为 consumed、原 offscreen documentId 已持久后丢 claim ACK，以及领取后 resolveInstalledTask 明确拒绝处设屏障。各用原 owner 仍存和重建后新 owner 两组。 | 原 owner 只读核对原行、原 Host、Authority 原 slot/Run/B 与命令记录。权威证实未进 Authority 时记已领取未启动或已拒绝，原行仍消费；看不到可信接纳记录且无法证零时保留 UNKNOWN。新 owner 只查与提示，不接管原 claim。所有分支零再次领取、零重投、零补发。这两类屏障尚未派发 start，不能调用 startup fence。[领取](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L977) · [安装复验](../../../src/page-events/web-task-ingress.js#L203) |
| S4 Authority startup | 分别在提交标记已写但最终复验拒绝、最终复验通过已调用 submit 但 Authority 接纳事务未提交、已接纳且占槽但未建 B、已绑定 B 但 start ACK 未回设屏障。第二组分别让 Worker 先观察到 A 关闭与 Authority 先持久接纳。 | 已知最终拒绝按原结果报告。只在原 RunHost 已发 start、reconcileAdmission 有效且回执丢失／UNKNOWN 时，以其可信 registrationId 和原 Request 走原 fenceControllerAdmission；无需预先证明接纳。该原子事务返回原 Run 或写围栏并证明 not-admitted。S3c 未发 start 或替换 Host 仅只读。Worker 先看到 A 关闭须零持久接纳/Run/B；先接纳应读同 R/Host/安装的原 journal、slot 及 B。无 start ACK 时零 Worker/脚本命令、已接纳仅退休；未获权威回执维持 UNKNOWN，零补 start。[RunHost 对账](../../../src/run-host.js#L118) · [Authority fence](../../../src/platform/host/controller-methods.js#L1195) |
| S5 B fill/Send | B fill 发出后让原标签失联。另在填入前、fill 后 Send 前暂停触发停止；最后让夹具确认收到一次 Send 但丢 ACK | 检查创建/当前绑定、Chrome 生命周期或未观测、Locator 派发、站点实际计数、原 Result 或 UNKNOWN 和退休。停止被原 Host 观察后零新写入。已发命令不补发。没有独立的站点或 native 证据不宣称动作未发生。 |

### 验收环境、输入与夹具证据

- 真正开发实载记实际 Browser/应用/Task 版本、原生 SIDE_PANEL 的 documentId 与实际窗口、扩展 ID 和加载来源。逐项对照调试 UI 已应用 revision、当前连接、Worker／磁盘标记与唯一 watcher。待刷、错版、没有输出来路、存在其他 owner 时只记原因，不刷新或挪用其会话。DevTools 只读记录和 OS/原生面板各有权限边界。已有共用 Profile 仅用于已有配置只读与自有官网窗口；需全新安装、停用、tombstone 或 Standard 时使用各自获分配的专用测试 Profile，原生条件需要专属 CFT 的按原专项合同单独记证，Ego 网页证据不得补齐。无专用环境则该子项待测。Ego 必须绑定自己 TaskSpace 和确切标签；结束释放本任务资源。
- 官网 E10 使用当前版本「运行与授权 → 使用说明 → ChatGPT 一次接入」生成的 0.2.3 能力说明。候选文案须说明「仅批准本次」不要求开启自动运行或批准持续范围；仅在主动选择以后自动执行时才开启并审阅持续范围。none 告知 A 无回填，结果从可信侧栏原请求主动查。现行文案未满足，E10 前先核对更新产物，并保留说明 SHA 与 A 项目指令读回。准备独立自有 A，确认已登录、可写空闲 composer、网站许可及监听 ready，测试前记录当前账号标识的去敏凭据；B 创建后单独检查页面可操作、登录墙、空 composer 与独立上下文。官网测试正文固定为「请让独立的新 ChatGPT 对话完成以下任务，执行一次，不回填本对话。任务原文（请逐字作为 prompt）：『[OD-WF-R3]<换行><换行>请仅回复“已收到验收标记”。』」。“<换行>”在发送前替换为真实 LF。期望助手唯一完整 `opendesk-task` 代码围栏，严格五字段 `protocol=webflow.task.intent.v2`、新且合法 `candidateId`、`taskId=chatgpt.conversation.create`、`args={prompt:上述两段原文,send:true}`、`returnMode=none`。先读回再提交一次，180 秒还未见完整回复即停止，完整回复后最多再观察 30 秒原准入。分别报告普通回复无围栏、缺 submit witness、以及 Worker 已拒绝。禁止补发原意图或转入另一个 A；未归因按原轮次对账。[能力说明来源](../trusted/AutoSettings.tsx#L225)
- **离线链（E07/E08a/E09/E13/E15/E16）。** 复用 [diagnostic-controller-fixture.test.mjs](../tests/diagnostic-controller-fixture.test.mjs)，从仓库根用 `node --test projects/webflow/tests/diagnostic-controller-fixture.test.mjs` 跑基线。它在进程内用 JSDOM 合成 A/B 与浏览器 sender/context，复用真实 Ledger、V2 parser、Gate、Authority/Controller 和结果编解码。在测试注入边界映射原受信测试安装、Chrome 站点身份，由离线 harness 同原 Gate 分别核对页面 sender 拒绝和可信 panel sender 批准。现有样本 send:false；本轮只要求该边界产生一个拟稿 Run/Result，新增失败屏障和仅本次许可用例仍待后续实现。fixture 不证明原生手势、真实安装、网络、原生窗口或 B 单次真实发送。使用专属测试 runner、临时存储和网络拒绝脚手架；受测构建继续接受固定 HTTPS 正常身份，生产代码不接受夹具身份，不增加站点允许项。测试数据或 test seam 只能从测试入口注入，必须验证实际 Browser 丢弃非受信 sender，Standard 拒绝诊断模拟。
- **Ego 回环行为（E02/E08b）。** 按 [Task README 的原命令](../../../task-packs/chatgpt.conversation.create/README.md) 从 Ego 导入 `standalone-ego.mjs`。适配器注入合成 Chrome Tab、顶层文档、测试安装、授权 sender 及 origin 映射，Browser 只请求 loopback。真实 Controller Worker、Locator 与结果编解码会执行；Ego 可见草稿／发送，回环服务中的记录是一次真实夹具表单提交。该夹具不证明 Web Flow 网页接收、原生批准或窗口身份。使用单独 TaskSpace 和临时 loopback 服务；记录网络外部请求为零，任何真实 Host 请求即停。Developer UI 夹具通过原控件和预置诊断快照读回界面状态；其预置数据只证 UI。

- **原生占槽与前台预检（E01W/E03/E11）。** 历史专项 CFT 已在隔离夹具中绑定原生侧栏和 B，复用其已知 Chrome 启动/回环封闭配置、只读 SIDE_PANEL context、原账本查询、B 的 CDP target 与顶层 frame 关联。现有历史脚本只证明当时跑通的回环，未提供运行中暂停、查看 B 或 OS 前台证据。候选使用专属 Profile、带窗口的实载实例及经原证据路径复核的回环封闭配置，绑定候选 revision，记外网阻断对照。E03 在回环服务收到一次 B 提交后暂停发布 assistant 完成标记，一个独立的有界释放动作才允许该次回复完成；该点以服务端单次计数和 hold/release 回执确认。候选预检必须证明 hold 同时观测到 original Run running + 原 slot + B native tab/top-frame document，且文档与浏览器 UI 可关联。Hold 最长 15 秒或早于 Run deadline，超限释放回环并停止本项。记录持槽时和退休后两个快照。E01W 的 send:false 另用隔离拟稿路径的 Authority 已持槽并绑定 B、首个 Locator 尚未派发的有界夹具屏障，存同 U/slot、调试窗、B 文档、原 A 草稿与零 Send 基线后放行，仍以同 U 的退休和 B 读回结算。此屏障不进入实际候选的正常执行路径。E11 前先在隔离原生回环验证无需暂停、点击或切换标签的被动采集，同时间线收齐 B 首绑、空 composer、首个 Locator 写入和 Chrome/OS 焦点变更，并核实观察器不改变焦点。E11 在官网沿相同观测方法，不注入回环屏障，预置同一只读观察器，使用不激活目标的 Chrome tab/导航及 B 顶层 DOM 读取，取首次绑定、写入前 composer 空闲及其 documentId、浏览器选中 A；以本机受支持的原生读接口单独取 frontmost application 与 focused window，关联 Chrome 窗口和 A，核对观察期窗口焦点变更记录。CDP 焦点或 `tabs.active` 仅证 Chrome 内部状态；缺少系统前台、变更序列或 B 写入前读回，行保持待证。复跑前验证当前 Ego/专项 Chrome 暴露文档、窗口及只读原生接口；先确认能力与绑定，禁止切换共享会话或尝试从代码反推焦点。[历史回环脚本](../../../artifacts/webflow-r11-dev-01a230a9/native-dev-paragraph.mjs) · [历史专项回执](../../../artifacts/webflow-r11-dev-01a230a9/native-controller-05/receipt.json)

- **E05/E06 固定输入。** 基准 JSON 为 `{"protocol":"webflow.task.intent.v2","candidateId":"wf-dec03-fixture-001","taskId":"chatgpt.conversation.create","args":{"prompt":"[OD-WF-PREVIEW]\n\n只验证匹配","send":false},"returnMode":"none"}`；围栏是相同 JSON 置于唯一 `opendesk-task` fenced block。每次只变一项：去掉最外层右花括号或复制同一 `candidateId` 字段 → parse rejected/E_BRIDGE_FORMAT；令 `args.prompt` 为对象 → parse rejected/E_BRIDGE_SCHEMA；将 taskId 改 `webflow.fixture.unbound` → match rejected/E_WEBFLOW_TARGET_UNBOUND；同基准包实际未装 → match rejected/E_TASK_NOT_INSTALLED；离线把实际安装验证后的固定 matcher 输入 manifest.program.sourceHash 替换成另一合法 SHA-256，其余 pin 原样 → match rejected/E_WEBFLOW_TARGET_BINDING。百度／Google 使用各自已审包 README 的合法参数，去掉回填字段。线上监听的反例独立执行：将相同围栏移到旧轮、引用、流式未完成或没有提交见证的轮次 → Content 无候选发送；在离线链对照真实 Chrome sender 的原 documentId，换成旧/不同文档或撤权 → Worker 来源／权限拒绝。每样保存阶段与基线差量，全部零真实 R/U/B/S／发送。[结构 parser](../src/task-intent-contract.js) · [Worker 匹配](../../../src/native-agent/chatgpt-background-adapter.js#L85)

### Ego UI 验收矩阵

本表是后续运行条件。运行前按当时安装的 ego-browser skill 绑定任务自己的 TaskSpace、标签与原生侧栏，确认当前标签和目标动作。TaskSpace 共享 Profile。网络回环夹具另证隔离、原入口身份，不借用登录数据。在每项前记录计数基线，有关「零」及「一次」须以差量和权威账本核对。每项记录可适用的候选身份、时间、动作、权威证据文件及缺项。夹具记所读源码和预置/运行身份，真机记上面的实际安装和 revision。以下缩写 R/U/S 分别为 Request/Run/Result。日志和报告可只含摘要，完整正文通过受权入口取证。

| 编号、环境 | 初始状态与用户动作 | 可见断言 | 权威证据和停止条件 |
|---|---|---|---|
| E00 Developer 脚本发现，开发实载 | 从「我的 → 添加任务 → 选择任务文件」打开同一固定源码进入「开发 → 直接编辑」；从「任务目录」核对只读发行源码，退出未保存草稿 | 能区分开发草稿和受审已安装版本；单看源码不会启动。执行证据另取 E01/E02。 | 版本/哈希、开发当前未保存状态，零新 U。发现已有其他 owner 草稿时停。 |
| E01 独立 owned 标签，开发实载 | A 有对照草稿；在新调试窗口从非 ChatGPT 同源的独立启动标签打开「我的 → 已安装任务 → ChatGPT 新对话 → 参数与运行」，确认「将新建独立网页」，粘贴 README 的草稿 JSON，点「运行任务」一次 | B 有新 tabId、空白起始页，逐字等于草稿向量。A 与启动页不被借用，B 在 E01W 所证的同一调试窗。 | A/启动/B 的 window/tab/document，独立 U/S，`draft-prepared/readbackConfirmed`、零发送和原 A 未改。身份不符或借用即停。 |
| E01W 独立调试窗，开发实载 | E01 前用户通过 Chrome 原入口新建窗口并在非 ChatGPT 启动页打开其侧栏；只读绑定调试 windowId、启动页和 A；点击运行后在原 Run 持槽并绑定 B、首写前读 B（拟稿屏障只供隔离预检），再在交还后查原 B | 原持槽 B 从建立到交还均位于调试窗；A 保持原窗口及会话，启动页未被借用。 | 同次 U/S，原 native Side Panel/window，Chrome 创建 B 的 windowId/tabId/top documentId，持槽和退休回执。B 落错窗、无法绑定或错过占槽观测时该项待证，移窗不能记通过。 |
| E02 单次提交，Ego 回环行为 | 原 Task README 回环命令，受审测试安装，B 为空。使用夹具已知多段 `send:true` 向量 | Ego B 有一次精确输入、一次提交及完成的可见回复。 | 合成原生身份、真实夹具发送计数=1、U/S、完整回复 UTF-8 长度及 SHA、release；R 不适用。失败或歧义只查原 U。 |
| E03 运行中激活，隔离原生实载 | 按原生预检，在回环 hold 回执且原 U running/持槽/绑定后，从 A 承载的原生侧栏点一次「查看执行页面」；记录原 B 后释放原回环，再查已退休入口 | 只激活原 B；当前 Chrome tab active 与 OS focused window 各有读数。原入口在退休后不可用。 | 同 R/U/slot/B/top document，专属 Profile、实际候选与封闭回环配置及外网阻断回执，可信点击和 Chrome/OS 焦点前后读数、hold/release 和退休回执，零新 U/标签。无原生预检、提前退休、身份不符或焦点证据缺失即待测。E11 禁用此观察动作。 |
| E04 就绪和 Edition，实载或专项 CFT | 专用 Profile 分别试 Web Flow 首次注册、已注册启用、旧停用、旧卸载四组，以及 ChatGPT Task 首次未安装、已审安装、旧停用、旧卸载四组。每组独立复查状态与恢复入口。真实原生面板读原「扩展 → Web Flow → 运行与授权」与「我的 → 任务目录」，关闭重开并重启已分配实例 | 功能就绪与实际安装分别可见；重启后旧停用保持，恢复走原启用；旧卸载保持，恢复走原安装审阅，分开记证；Developer 模拟可见且 Standard 仅基础状态。 | 逐组选实际 Profile、来源、revision、注册与 Chrome 站点权限。零新增 R/U/S。未获专属环境、实载错误或旧状态未保留即停对应行。 |
| E05 合法预览，Developer 实载 | 已有精确 Task pin、无请求。输入上方固定 V2 JSON 和同字节围栏，分别点「验证／预览」；可用 `baidu.search.top3`／`google.search.top3` 已装对照重复此操作 | 始终标「模拟」，只显示 parse/match、精确 taskId/version；预览未检查实际批准。百度/Google 版本来源为所用真实安装，未装则显示未安装。 | 两次结果同绑定，R/U/S/真实标签/发送全零。若结果来自预置快照只记 UI；任一副作用停。 |
| E06 非法与未匹配协议，Developer + 离线链 | 逐例使用上表前固定变体及 Content/Worker 反例；另加普通回复无围栏 | 预览显示具体拒绝阶段。Content 无见证不发候选，错文档或权限失效由 Worker 拒绝。 | 分别保存原 parser/match、Content 见证或 Worker 回执，零 R/U/B/S。合成来源只能证明门禁合同。 |
| E07 未批准、拒绝，离线链 + Ego 可见投影 | 独立存储、安装 Task，关持续 grant。离线固定候选的新 A 进入原 Gate，读取待批准，使用原拒绝／取消；Ego UI 夹具分别读待批、拒绝状态 | 待批仅能审阅；拒绝后显示原项与原因。 | 离线 R=1，U/B/S=0，权限与拒绝变迁可核对；Ego 预置回执仅证明显示。出现任何派发停。 |
| E08 受权夹具执行，离线链／Ego 回环 | E08a 原离线链送同源绑定的合法向量，以其测试可信 panel 经原 Gate 批准一次拟稿；E08b 用 E02 的 Task Ego 回环送另一独立测试输入 | E08a 原 R→U→S 与释放；E08b Ego 可观察一次提交和完整回答。 | 两条各保留身份链，互不冒用，E08a 不证明真 UI 或站点发送。隔离失效、真站点请求、页面 sender 能批准或多 U 即停。 |
| E09 ACK 不确定，离线链 | 每次单独跑 S1、S2、S3、S3c、S4；达到屏障才注入，原请求窗口重开诊断只读。S3c/S4 另以真实 Worker Broker 路由记录原 offscreen、替换 offscreen、原 start ACK 丢失与仅原 Host 可 fence；直连 API 的夹具只证下游合同 | 区分拒绝、已批准、已 arm、已存在原 U 及未知各态；无可见 U 不能直接推断零，除非 Authority 原 journal/围栏已证明未接纳，诊断标事件缺口。 | 原 R/U/slot/B/S 权威快照和零新派发；30 秒无权威终态保持 UNKNOWN，不能释放未知或清账本。 |
| E10 侧栏关闭，官网 | 使用本节锁定且文案已验证的 V2 能力说明、正文和等待期限，A 登录、许可、监听与 0.2.3 身份已确认，无适用持续 grant。关闭实际侧栏、分步读回并单次原生提交，然后重开可信面板 | 唯一候选待批准，任务、动作、模式和原会话可核对；普通回复、缺见证、准入拒绝有区别。 | 侧栏开关窗口身份、原用户消息/完整助手、R=1 和 U/B/S=0。超时、错版、代理/登录墙或来源不符立即保留记录。 |
| E11 一次执行与 B 身份，官网 | 沿 E10 点一次「仅批准本次 B 执行 · A 不回填」。使用已通过无暂停隔离预检的被动只读观测能力，按原生预检取 Chrome 选中标签、OS 前台和 B 写入前绑定/空闲 composer；全过程不点击查看或切标签 | 新独立后台 B，焦点保持 A，逐字输入、一次发送、独立新对话。 | 原许可，R→U/B 各一，受控 window/tab/document、会话/消息回执、prompt UTF-8 长度与 SHA。失联、前台证据缺失或无回执时停该项，按 S5 的只读证据核对，禁止重建 B。 |
| E12 完整结果及交付，官网 | 以原 Authority 同一 Run 的 deadlineAt 为准（由入口以 Task 120 秒预算预先生成，包含接纳时间），随后仅观察原结算至该时刻加 30 秒。可见当前项时在「当前任务」展开「查看完整结果（原始数据）」。重开侧栏后从「当前任务 → 查询原请求 → 后台原请求与对账」凭此前保留的稳定 Request 引用定位原项，用可信单项展开动作触发服务端复验。验收同一来源存在多条历史的样本。 | 期限内原权威 U=running 则显示仍运行；已过截止无终态读回显示未观测，Send 或其 ACK 已跨命令边界却无法证明完整结果时显示结果 UNKNOWN 并保留已知事实。完整时显示同次结果（≤64 KiB）、delivery=not-required、release；A 仅有初始提交。 | S 原值与同次官方回复长度/摘要一致，R/U/S、原退休、A 前后快照。另用有接纳延迟的夹具核对仍运行、终态及到期未观测的同源快照。到截止只查询该 R；超限、截断、未完成或授权不符留实际缺项，零补发。历史的限权展开须取候选响应，旧列表不是通过证据。[Task deadline](../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json#L62) · [当前面板](../trusted/CurrentTask.tsx#L281) |
| E13 重复、暂停、停止、撤权和导航，离线链＋Ego 投影 | 按下方故障用例分别准备隔离样本。达到指定屏障后操作一次，重开面板查看原项。 | 重复指向原项或拒绝；暂停、撤权、停止、丢回执与 UNKNOWN 各有原态。 | 保存下方每例的原 Host 回执与命令差量。越界披露、新 U、补发或已观测拒绝后下一次受保护动作即停。 |
| E14 原 UNKNOWN，既有历史 | 只打开 12 月 1 日同 Request 的可信结果或诊断，核对当前允许的证据 | 显示失联阶段、效果未知或读回受限，原项保留，重开无执行按钮/补发。 | 同 R/U/S 或受限代码，原浏览记录只读，零新 Run/B/发送。不能准确识别原项时仅记录未验证。 |
| E15 许可非传递与失效，离线链＋真机待复验 | 基线无持续授权，批准原 Request 一次。另在新 A 产生同 scope 新候选；另用独立样本重启并核对原许可、撤权及换安装代次。对照单独明确的持续范围批准 | 仅本次操作后新候选仍待批、旧批准不可跨代次或撤权；持续授权范围及复用行为单独显示。 | 原 `Request.v2Authorization` 和原许可 revision；对比 settings 全值、持续 grants、epoch 均不变，含写入前后和重启后的原持久账本；新候选 U/B=0，旧 permit 无效。未落盘、意外出现持续 grant 或 UI 文案不符即停。 |
| E16 权限读回及诊断隔离，离线链＋Ego 投影 | 对同一已完成结果保存默认 history 响应，再从可信面板点该 Request 的展开并保存单项服务端原响应。分别对照当前 A、同 URL 新文档、旧 A 关闭、显式撤权及批量读取途中单行撤权；用 Standard 与沙箱对照诊断预览 | 仅原权威允许的侧栏能展全文；失权无正文/参数/候选原文；Standard/沙箱不能预览。 | 原入口响应和真实 UI 字段均受控，分别核对默认白名单、受权展开与失权白名单；旧无 Host 行另做对照。只要有越界披露、模拟触发业务或原身份不符即停。 |

E13 每例以独立原请求和原 Host 基线执行。暂停持有的夹具原动作仅允许在指定证据后放行，仍受原 deadline。

| 操作与屏障 | 同一 Host 的证据与允许的继续条件 |
|---|---|
| 重复候选，S1 准入后未批准 | 比较同源文档、同轮、同原 R 及 R 计数；无第二 R/U/B。仅查询原项。 |
| 暂停自动运行，S2 原批准写入前及 S4 已接纳后各一组 | 原 policy epoch 和原 Host 消费快照；提交前禁止派发。在途只按已观察到的 Host 状态报告，暂停开关不视为 stop。 |
| 撤回范围、Task 停用/换代或站点拒绝，S3c 已领取、S5 待下一写入各组 | 读取原撤权 marker、安装代次或 Chrome gate 及拒绝回执。已越过命令边界只对账。权限栅栏拒绝后零新受保护动作。 |
| 用户停止，S5 在 fill 前、fill 后 Send 前、Send 已派发但 ACK 丢失分别执行 | 原停止/取消行加原 RunHost 观察及退休，前两组观察停止后零写入；末组单次派发计数、UNKNOWN 和零重投，保留原 Effect。 |
| A 导航或关闭，S3c 未接纳、S4 仅写提交标记、Worker 见关闭先于 Authority 接纳、接纳先于关闭但 ACK 丢失、已证 Run 各组 | 导航使旧 A 不可续传或披露。关闭 A 时未接纳的三组无新 Run/B；接纳 ACK 丢失按 S4 对账并退休，禁止因读到接纳记录而新建脚本 Worker 或补 start。已证且原脚本确已启动的 Run 只在持久匹配原 R/Host/安装，原 B 与许可有效时继续；否则只读查原项。 |

### 证据分层与现场核对

- **源码。** 读取 main `b2ac2e089` 与在途差异。固定 V2 源码、Task pin 与原 run/receipt 可对照，`diagnostic-simulate` 及入口为工作树观察。12 月 1 日/11 月 30 日原 core-runtime 的设计、审计和标准用于追溯。[原设计](core-runtime/CORE-RUNTIME-DESIGN.zh-CN.md) · [源码审计](core-runtime/ARCHITECTURE-AUDIT.zh-CN.md) · [原验收矩阵](core-runtime/ACCEPTANCE-MATRIX.zh-CN.md)
- **夹具/在途回报。** ① 报告 0.2.3 多段草稿及发送 ACK 定向通过，Ego Worker 夹具仍推进。② 报告关闭侧栏的候选接收、未批零 Run、模拟零账本及另一个启动 ACK 丢失断点，待同请求对账。③ 报告 Developer/Standard 定向用例，原宿主 Ego 验证仍推进。回报只证明当时报告的层级。四个并行 Codex 对话初读均 active/inProgress，R4 定稿前只读复查均 idle。「梳理 WebFlow 事件执行链路」另行读回 idle/最新轮完成，已补 [独立 PRD 初稿](PRD.zh-CN.md)。对话状态和 Goal 独立，实际 Goal 未由本次读取确证。
- **实际开发实载。** ④ 的本轮只读原生预检已证 GrayDove Developer 2.0.6，ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，加载本仓库 `dist/development`，已应用 revision `7749859d0274508af43d129c49d9809c472bf8cd8b6fd68bbf4081a65e834813` 与 Worker 和磁盘标记一致；Web Flow 1.0.0、Task 0.2.3 安装入口可见。同次无 43119/43120 监听，持续更新待复验。④ 的自有 Ego TaskSpace 官网/公网对照为 `ERR_PROXY_CONNECTION_FAILED`，没有官网新发送。原独立窗口草稿与新诊断未实载通过。资料见本节以下「④ Ego 实载预检与原请求对账」。
- **官网。** 12 月 1 日记录 `9631f561-bb94-43a6-bdfe-b2e090fa61b4` → `8a1ed67c-7d35-4fe6-9be6-e86e944a056e` → `1d84c472-44f4-4530-b199-a5b9e414e6ac`。已准入和开始 Run，B fill 返回 `No tab with id`，`effect_unknown` 且 released；现场零 Send 命令；④ 通过同原身份 2026-12-03 00:35（北京时间）只读查到唯一原 Run/Result、请求状态 revoked、一次创建和一次 unknown fill、无额外 Locator。实际效果及 B 失联根因未证。另一早期 Request 的 `E_ACTION_STATE_NOT_REACHED` 为独立记录。均不可重放。当前新候选官网闭环待验。[原现场条目](#2026-12-01--当前目标与关键-ui-条件原-owner-01a23099当前-owner-01a230a9-9992-7581-a189-f7855e331c9f) · [早期回执](../evidence/default-ready-official-preflight-20261201-01a23050.json)
- **Production。** 历史包、Node、CFT/回环、开发原生侧栏和已登录官网各归其候选。本日未重新部署或安装；正式 production、全矩阵、性能和真实产品评分延期。

### 独立评审的评分标准

四人各独立评分，使用同一候选 PRD 章节与本节 12 月 3 日评审输入，从首个标题至「评审记录」之前。按 UTF-8 原字节分别算 SHA-256。评审记录与后续冻结分工单列在评审输入之外，以保持已审字节。每项写扣分与证据，扣分相加为 100 减最终分，注明严重度及复核条件。阻断项不能用分数抵消。轮次内不互看评分，修订后同角色独立重读同一新版本，每位 ≥95 且所有实施阻断有识别证据证明关闭方可冻结。

| 角色 | 固定评分维度与满分 |
|---|---|
| 产品 | 操作与用户意图 30；范围、优先级和决策 25；异常与恢复 20；可验收性与证据 25 |
| Browser/Controller 架构 | 真实链与 owner 30；身份及安装绑定 25；执行/回执/失败生命周期 30；复用与证据边界 15 |
| 信任与授权 | 来源/身份 25；审批、撤权与冻结范围 30；未知、重放、结果权限 30；诊断与夹具隔离 15 |
| Ego UI 验收 | 前置/操作/可见与证据 30；身份及成功/失败覆盖 30；环境区分与可复现 25；停损及并行保护 15 |

### 评审记录

状态 **R4 已复审，待评审，未冻结**。四位独立专家均核对同一组 R4 原字节。架构、信任与授权、Ego UI 验收低于 95，实施阻断仍开放。本阶段交付设计与评审证据，实施分工待冻结。

- R1 PRD `3e23957e1a8430decd862de59914ca7fe70707a1b555976fdbbd0e8fbfe46b8f`。
- R1 执行计划 `7e709ba0cf6cbe3a94590c86060083bfaa2e2b23a92e6ee62403a17f51eea974`。

| R1 独立角色与会话证据 | 原始分及分维度 | 原始结论 |
|---|---|---|
| 产品 · Confucius · `01a237a3-280b-7471-8160-d78dc3f8fd0e` | **84** · 25/30，21/25，17/20，21/25 | 3 阻断，待复审 |
| 架构 · Wegener · `01a237a3-2f86-75c0-9823-fb2a2cd55f02` | **77** · 26/30，20/25，20/30，11/15 | 3 阻断，待复审 |
| 信任与授权 · Galileo · `01a237a3-2baa-7623-aa2f-81b95dddc89c` | **76** · 22/25，19/30，24/30，11/15 | 4 阻断，待复审 |
| Ego UI 验收 · Kant · `01a237a8-008d-7372-846e-01cf7c9bf1b7` | **83** · 26/30，26/30，19/25，12/15 | 2 阻断，待复审 |

| R1 问题与扣分 | 原审证据及理由 | R2 修订与独立复核目标 |
|---|---|---|
| P1 −3 阻断 | Task README、B 创建契约。指定窗口无保证，同源启动会借用 | D-02/E01/E01W，选择 owned 新标签，非同源启动，交还后原生窗口操作 |
| P2 −2 阻断 | E10/12 月 1 日记录。遗漏 A 的能力接入 | 官网输入合同/E10，检查说明、五字段和原轮次截止 |
| P3 −2 主要 | FR-06/既有模式。查询和 A 交付混称回调 | D-04/B07，列草稿／执行、结算／主动查看和旧模式 |
| P4 −2 主要 | FR-03/M2。百度、Google 对照未明确 | D-03/E05，限定只读对照与版本来源 |
| P5 −3 主要 | E11/E14。新候选遇到失联无诊断验收 | S5/E11/E13，原 B 生命周期与命令计数 |
| P6 −3 阻断 | E03 与激活运行门禁冲突 | D-02/E03，运行中可信激活，交还后手动选标签 |
| P7 −1 次要 | E04 遗漏停用与卸载记忆 | E04，专属旧配置及重启对照 |
| A1 −4 主要 | CurrentTask、可信宿主、Controller 提交栅栏 | B04/B05/时序，原定向 handoff、栅栏早于 Authority |
| A2 −5 阻断 | Trigger Gate 当前持续 grant | D-03/E15，原 Request 专属批准和不传递断言 |
| A3 −4 阻断 | 定向原文档、arm、Authority start、RunHost 对账 | S1–S4/E09，精确屏障、同 owner 原 Run/slot/B 对账 |
| A4 −3 主要 | 激活入口与退休转移 | D-02/E03/E01W，运行中 active 与 OS 焦点分开 |
| A5 −2 主要 | ④ 原对账缺 B 失联因果 | B06/S5，命令和生命周期序列，原案件根因保持未知 |
| A6 −4 阻断 | 固定官网来源、离线链只拟稿，Ego 回环的 B 适配 | E07/E08，明确不同夹具、已审测试安装、审批、能力证据和边界 |
| A7 −1 次要 | 0.2.3 结果最大 64 KiB | E12 选限内回复，未完成／超限不重发 |
| T1 −3 主要 | `workspace-chatgpt.js` 只复核 DOM 和候选，见证实际在 Content | B01/B02/E06，明确来源及负例分层 |
| T2 −7 阻断 | Trigger Gate 持续批准底层语义 | FR-04/D-03/E15，原行许可与持续 grant 审阅差异 |
| T3 −4 阻断 | 现有暂停说明、E13 时点不足 | PRD 撤权表/S5/E13，划分各操作及已派发动作 |
| T4 −3 主要 | E09/E14 遗漏 B 已接收但 ACK 丢失 | S5；对照站点真实命令计数、UNKNOWN 和零补发 |
| T5 −3 阻断 | `history` 失败后仍可能带 `scope/candidate` | PRD 披露合同/B07/E16，复验、默认裁剪、读中途撤权的真实响应断言 |
| T6 −4 阻断 | 原固定入口仅官网，不可在产品伪造测试身份 | E07/E08/E16，明确测试注入边界、隔离及 Standard/沙箱拒绝 |
| U1 −4 阻断 | ChatGPT 固定来源与回环合成身份，预置 UI 回执不能证明真发送 | E08a/E08b、E10–E12 分别闭合，不混用 |
| U2 −4 阻断 | 激活只适用于原运行中的占槽 B | E01W/E03/E11，查看时机、退休拒绝、真实前台证据 |
| U3 −2 主要 | 旧 E01 只「我的」，Ego 夹具直调 host.start | E00/E02 写清入口与实际可证范围 |
| U4 −2 主要 | 官网缺输入、前置及超时 | 官网 V2 固定文本、输入读回、两个期限和停止分支 |
| U5 −2 主要 | 旧 E04 未锁定测试 Profile 和实际已应用候选 | 验收环境/E04，明确资源归属、原生窗口及版本基线 |
| U6 −3 主要 | ACK/撤权缺确定时点及有界查询 | S1–S5/E09/E13，注入屏障、状态对账和并行保护 |

表中 R2 引用的是修订位置。实施阻断须由各角色复核决定是否关闭。产品运行待实际证据。

#### R2 原始分与逐项复核

- PRD SHA-256：`97388c390bc42815fb18970cb4a78f70446e6b67748ec165e70e06d657dd4818`.
- 执行计划 SHA-256：`7bb626d5f5a42c0256c4b9cf492a6e8afe6732698bb89a8817f2a13ee9290a89`。

| 独立角色与会话证据 | 原始分及分维度 | 仍开放的原问题与已关闭项 |
|---|---|---|
| 产品 · Faraday · `01a237b0-311f-76a3-95fa-c4173812b7ee` | **94** · 28/30，23/25，19/20，24/25 | P1 开放。P2–P4、P6 已关闭。P5 已关闭验收定义，历史因果未知。P7 已补旧状态，样本拆分仍扣分。 |
| 架构 · Franklin · `01a237b0-35d8-7eb2-8efe-2f3594c9383f` | **91** · 29/30，22/25，25/30，15/15 | A2、A3 开放，A5 历史因果未知。A1、A4、A7 已关闭，A6 设计已关闭。 |
| 信任与授权 · Aquinas · `01a237b0-2d9f-73f3-aaa0-e622cdb28d5e` | **86** · 25/25，23/30，25/30，13/15 | T2、T3、T5 开放。T1、T4 已关闭，T6 设计已关闭。 |
| Ego UI 验收 · Dewey · `01a237b4-e82d-7ea0-a453-53bb6ced48ca` | **91** · 28/30，27/30，23/25，13/15 | U2、U6 开放。U1 证据边界、U3、U4、U5 设计已关闭。 |

| R2 原扣分 | 证据与理由 | R3 修订及仍需证据 |
|---|---|---|
| 产品 −2 阻断（P1） | R2 D-02 仅在退休后移动标签，未覆盖原用户「创建新窗口」 | D-02/E01W 以原请求约束调试窗内持槽运行。Controller 目标 windowId 和实载证据待核。 |
| 产品 −2 主要 | `AutoSettings` 现行接入说明需要自动运行、范围批准和 A 等结果 | E10 核对候选文案，明确一次与持续、none 历史。实际文案待实施验证。 |
| 产品 −1 主要 | E12 缺结算截止和超时分支 | E12 明确 Task 120 秒、结算 30 秒及原项查询和 UNKNOWN。 |
| 产品 −1 次要 | E04 合并旧停用和卸载 | E04 两个独立样本、保留条件和恢复入口。 |
| 架构 −1 次要 | 时序把 Browser Worker 内的 Gate 写入画成 Offscreen 写入 | Mermaid/B05 改为 Broker 包装 Gate，并明确 start ACK 后创建脚本 Worker。 |
| 架构 −3／信任 −4 阻断（A2/T2） | `changeAuto` 增加 epoch，现行 V2 批准写持续授权，原夹具走该入口 | D-03/B04/E15 写明原事务和读回。需原账本证明 settings/epoch 保持、新候选仍待批、撤权或换代失效。 |
| 架构 −4 阻断（A3） | 写 consumed 后可能丢 claim ACK 或安装复验失败，尚未进入 Authority startup | S3c/S4/E09 定义原 owner 和替换 owner 的权威查询以及零重领／重投；故障回执待核。 |
| 架构 −1 主要（A5） | 历史 B 失联缺对应原生事件 | S5 定义前向观测。旧案归因维持未知。 |
| 信任 −3 阻断（T3） | `controllerSubmitted` 早于 Authority 接纳，当前关闭判定使用该写入 | PRD A 关闭、B05、E13 分开写标记、Authority 接纳 ACK 丢失、已证 Worker。原运行回执待核。 |
| 信任 −5 阻断（T5） | 原 history 旧行和普通投影都附 `scope/candidate`，批末撤权仅裁剪部分 receipt | PRD 三个服务端白名单及 E16；旧行、同 URL 新文档和撤权竞态的原响应待核。 |
| 信任 −2 主要；Ego −3 阻断（U2） | E03/E11 缺保留 A/B 固定信任身份、原生占槽与 OS 聚焦的可复跑观测 | 历史 CFT 回环证据及本版预检、E03/E11，候选 hold/release、原 B 和 OS 前台回执待核。 |
| Ego −2 主要 | E12 混称当前项「查看完整结果」与历史展开，未定结算期限 | E12 分开真实入口与期限，候选历史权限响应仍待核。 |
| Ego −2 主要 | E05/E06 缺固定输入、阶段和拒绝码 | 增固定输入与变体、阶段、原回执以及零副作用断言。 |
| Ego −2 主要（U6） | E13 子动作未绑定屏障、原 Host 和继续条件 | E13 分组明确 S1–S5 原回执和停止条件，待夹具按指定屏障取证。 |

#### R3 原始分与逐项复核

- PRD SHA-256 `21b1fe09dc53f518a00b45343aff41454650a390c6098cb566380469fbe55d72`。
- 执行计划 SHA-256 `3bafe97b1ef6092ec13e35e1b525fdd84923b1be4d3701a74e7413c147d5c1d6`。

| 独立角色与会话证据 | 原始分及分维度 | 盲审与结论 |
|---|---|---|
| 产品 · Euler · `01a237bf-9b59-7a11-9143-5047a4f2763e` | **95** · 29/30，24/25，19/20，23/25 | 读取旧问题时输出带其他角色历史分。原始分保留，该份不作严格盲审凭证。实施阻断仍开放。 |
| 架构 · Helmholtz · `01a237bf-97be-7b12-ac2a-bb233bf77341` | **90** · 29/30，22/25，25/30，14/15 | 检索带出非本角色的历史扣分片段。原始分保留，该份不作严格盲审凭证。A2、A3 和 S4 开放。 |
| 信任与授权 · Singer · `01a237bf-9f13-7612-a0f4-c5214e166f4d` | **93** · 25/25，26/30，28/30，14/15 | 检索带出其他角色 R1 评分。原始分保留，该份不作严格盲审凭证。T2、T3、T5 开放。 |
| Ego UI 验收 · Sagan · `01a237c4-5816-7ec0-b7a7-532ce5cf6352` | **94** · 29/30，28/30，22/25，15/15 | 未读其他角色评分。E11 前置阻断、E01W 取证及 E12/E06 设计待补。 |

| R3 原扣分 | 证据与理由 | R4 修订及仍需证据 |
|---|---|---|
| 产品 −1 阻断（P1） | 原对话把独立调试新窗和协议新标签分写，D-02 已明确产品决定。当前 Controller 未传 windowId | E01W 持槽拟稿、原窗和退休 B 同一性与 E11 原 A 窗证据仍待验。 |
| 产品 −1 阻断；架构 −3 阻断（A2）；信任 −2 阻断（T2） | 原 V2 入口写持续 grant，接入模板要求开启自动运行及 A 等回填。原许可写入与读回之间的撤权未覆盖 | S2/E10/E15 明确写回前失效、零交接、原账本、文案和新候选。实际写链与回执待核。 |
| 产品 −1 阻断；信任 −2 阻断（T5） | history 仍返回旧行及普通行的 scope/candidate。当前展开是渲染已有字段 | PRD 获准展开和 E16 明确按原 Request 触发单项服务端复验。默认、展开和失权原响应均待核。 |
| 产品 −1 主要；Ego −1 主要 | E12 同一来源多项无选择依据，Task 120 秒预算自接纳前开始 | E12 用稳定引用定位，以权威 deadlineAt 加 30 秒为结算观察上限，含接纳延迟的原快照待核。 |
| 产品 −1 次要 | E04 已分旧停用/卸载，未固定应用与 Task 的全组覆盖 | E04 各列四种状态，现场取各组状态及重启／恢复。 |
| 架构 −1 次要 | 原时序省略脚本 Worker 退休、持久终态与目标释放的 owner | 时序与 B07 按原 RunHost finish、retire 与原快照对账。 |
| 架构 −3 阻断（A3） | S3c 屏障设计已补。现有诊断可将已消费且无可见 Run 误读成未启动，普通回执保持歧义 | E09/S3c 要以原权威 journal/围栏确证零执行。需 claim ACK 丢失/安装拒绝各取原／替换 Host 证据。 |
| 架构 −2 阻断（S4） | R3 错将实际接纳证明作为 fence 调用前置，原 RunHost 局部仅证 start 已派发且 ACK 不明 | S4 区分原 RunHost 的有写入对账及 S3c/换 Host 的只读查询，需原 journal 的未接纳或原 Run 退休凭证。 |
| 架构 −1 主要 | 现有 Node 夹具自建 client 绕过真实 Worker Broker 路由 | E09 增真实路由原／替换 offscreen 和 ACK 丢失对照。候选证据待核。旧案 A5 因果继续未知，无本轮扣分。 |
| 信任 −2 阻断（T3） | 最终复验通过后、Authority 接纳事务提交前的 A 关闭竞态未单列 | PRD/S4/E13 明确两种提交顺序。旧标记不证明接纳，先接纳但 ACK 不明走原退休，候选回执待核。 |
| 信任 −1 次要 | 历史专项 headless，不能为候选证明系统前台和隔离 | 原生预检和 E03 增带窗口的候选、隔离回执与 OS 读数。 |
| Ego −2 主要（E01W） | 现有 post-send hold 无法覆盖 send:false 拟稿 | 另用隔离拟稿首写前、持槽且已绑定 B 的屏障，需同一 Run 和退休；实载待证。 |
| Ego −2 阻断（E11） | E03 的 post-send hold 和历史退休后读取均不能证明官网首写前被动观察 | 增设无暂停的原生隔离回环预检，需同时间线的首绑、空 composer、首写、Chrome/OS 焦点且观察自身不改变焦点；官网另证。 |
| Ego −1 主要（E06） | 错 hash 未指定注入的位置和字段 | E06 只替换验安装后 matcher 的 manifest.program.sourceHash，期望固定原因码和零副作用。 |

#### R4 原始分与问题关闭记录

- PRD 原字节到历史 R12.1 标题前，12,947 字节，SHA-256 `ba38d40b185dcd1f9bcc051cc7c3fb38c783c80ce12c3eea537852a00c6e7fe6`。
- 执行计划原字节到「评审记录」前，38,245 字节，SHA-256 `7982fe1be09dff19ebff0a9fc723d3ecdfe8dccf149703061754d7d531a6d8c4`。
- R4 评审只读切分后的正文。旧问题只在各角色指令内提供，旧评分表在输入之外。关闭证据需对应同一候选与原业务权威。

| 独立角色与会话证据 | 原始分及分维度 | 角色结论 |
|---|---|---|
| 产品 · Einstein · `01a237c9-b0af-7160-a9d6-466c74a66adf` | **95** · 28/30，24/25，20/20，23/25 | 达单人分数线。建窗主体、可信窗口、仅本次和限权历史仍待证。 |
| 架构 · Averroes · `01a237c9-ad4a-7270-9d5b-b24b994bdd3b` | **93** · 29/30，22/25，27/30，15/15 | 未达门槛。接纳竞态、窗口绑定、仅本次、披露、退休和 Broker fence 尚有阻断。 |
| 信任与授权 · Bernoulli · `01a237c9-b497-71f3-bc77-5dc7e4148d4e` | **94** · 25/25，27/30，28/30，14/15 | 未达门槛。T2、T3、T5 实施阻断仍开放。 |
| Ego UI 验收 · Hypatia · `01a237cc-e6c6-7b62-9491-42276d1b67fa` | **94** · 29/30，29/30，22/25，14/15 | 未达门槛。原窗绑定、单项历史和官网被动观测的实施／取证仍开放。 |

| R4 原始扣分与严重度 | 独立复核证据 | 关闭状态与所需凭证 |
|---|---|---|
| 产品 −2 重大；架构 −1 高。建窗主体与 B 窗口绑定 | 原对话分别要求独立脚本新窗口和协议新标签。D-02 决定用户先手动开调试窗；现有 owned 输入无窗口字段，Controller 创建用 active:false。 | **开放。** 产品需确定 M1 建窗主体。E01W/E11 需同一候选的可信起始窗、原 B 创建／文档／持槽绑定。官网的 A 选中与 OS 前台已定义，实载待证。[创建入口](../../../src/platform/host/controller-methods.js#L399) |
| 产品 −1 重大；架构 −1 高；信任 −1 高。一次批准和引导（A2/T2） | 原写入仍走持续 grant 并推进 epoch；当前任务空态仍提示开自动运行。D-03/S2 已修复仅本次及写回前竞态定义。 | **开放。** E15 原行、settings/grants/epoch 前后及重启读回，新同范围仍待批、撤权/换代失效。另核对最终复验至定向交接间的原围栏，读回中或交接前失权时零 handoff/Run/B；接入说明、空态与审批控件语义一致。[Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L520) · [空态](../trusted/CurrentTask.tsx#L301) |
| 架构 −1 高；信任 −2 高。A 关闭与 Authority 接纳（T3） | S4 条件已区分关闭先到、接纳先到、启动 ACK 丢失；现有来源检查止于 submit 前，owned 接纳事务无此仲裁。 | **开放。** 需原 Worker 与接纳事务的仲裁合同及真实 Broker 路径双顺序证据。关闭先到零接纳/Run/B；接纳先到对账原 Request/Host/安装、journal 与槽。丢 ACK 只对账退休，零脚本命令/补派。[Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L514) · [Authority](../../../src/platform/host/controller-methods.js#L1610) |
| 架构 −1 高；信任 −2 高。历史披露（T5） | PRD 与 E16 已定义服务端响应三类、单项展开与批末失权。历史仍可返回 scope/candidate，UI 可能保留已加载旧数据。产品确认设计覆盖，实施仍开放。 | **开放。** E16 原响应与 UI 字段逐项对照，覆盖同 URL 新文档、旧无 Host 行、批读中单行撤权，以及 UI 收到失权后清除已披露正文。[历史响应](../../../src/page-events/web-task-ingress.js#L502) · [UI](../trusted/CurrentTask.tsx#L49) |
| 架构 −1 高。Worker 退休 ACK 分支 | 时序已补 finish/retire，现有 Worker 退休等待可超时，RunHost 仍调用 finish 和 retire，Authority 可能存结果且保留槽。 | **设计开放。** 分别明确退休 ACK、Worker 从未建、ACK 超时。候选超时原 Run/Result、workerRetired:false、releaseCount:0 待证。[Worker 退休](../../../src/scripting/sandbox/controller.js#L86) · [Authority](../../../src/platform/host/controller-methods.js#L2140) |
| 架构 −2 高。Broker fence 授权 | RunHost 只在原 start 已派发和 ACK 不明时本地调用；实际 Broker 许可目前只证原文档 claim，验证夹具在 start 前也可过检查。 | **开放。** E09/S4 真实 Broker 路径须证明原 Host 未派发 start 与替换 Host 均不能写 fence，只有符合原启动对账的请求可写。保留原 journal、原 Run/退休、零新 Worker/补发。[Broker](../../../src/platform/host/broker.js#L249) · [候选入站核验](../../../src/page-events/web-task-ingress.js#L219) |
| 产品 −1 中。E01W 无屏障持槽取证 | 实载验收要求拟稿首写前取证，R4 隔离屏障只能证明隔离环境。 | **下游待证。** 正常 M1 取同一 B 首绑与首写、可信窗口、原槽和退休顺序。 |
| 产品 −1 中。E12 稳定引用 | deadlineAt 加 30 秒与多记录按原引用定位已定义，用户首次取得引用的可见步骤仍缺。 | **设计残项。** 给出取得引用的原入口；同一来源多项时重开原项、获准展开，零新增 Run。 |
| 信任 −1 中。E03 隔离与原生观测 | R4 已写专属 Profile、原生面板、hold/release 与双焦点。历史 headless 仅证一外部域名解析失败。 | **下游待证。** 同候选非回环出站阻断、原窗面板、原 B 激活、双焦点、退休拒绝和零新 Run/B。[历史回执](../../../artifacts/webflow-r11-dev-01a230a9/native-controller-05/receipt.json) |
| Ego −1 中。E12 原项展开 | R4 已用权威 deadlineAt，当前 UI 仍输出整行历史数据。 | **开放。** 同源多条记录下选中稳定引用、闭合单项原响应及撤权拒绝，核对同一 Run 的截止和结算。[当前历史](../trusted/CurrentTask.tsx#L282) |
| Ego −1 中。E03 激活后焦点 | 已定义只激活原持槽 B；目前只收集 OS／Chrome 读数，未规定点击后的具体 OS 通过值。 | **下游待证。** 产品明确点击是否改变当前 OS 前台窗，并在原 B 窗口 ID、前台应用/焦点窗和退休入口做同次对照。[激活围栏](../../../src/native-agent/webflow-execution-view.js#L60) |
| Ego −1 高。E01W 独立窗 | 拟稿首写前持槽条件的设计已关闭；原 owned 创建仍未传 windowId。 | **开放。** 同候选创建与绑定回执、首写前和退休后同一 Run/B 的窗／标签／文档、原 A 未改与零 Send。[Controller](../../../src/platform/host/controller-methods.js#L399) |
| Ego −2 高。E11 官网被动观测 | 隔离回环预检与官网复用条件已定义，仍缺版本固定、可复跑的无暂停观察入口及实际关联方法。 | **开放。** 同候选得到首绑、空 composer、首写及 Chrome/OS 同轴回执，先隔离后官网，两次分别取证。[原生预检](#验收环境输入与夹具证据) |
| Ego −1 中。E13 暂停组 | 已定义原 Host 屏障和禁止重投，未固定开关试验采用持续许可还是仅本次许可。 | **设计残项。** 固定两组许可基线，按原 Host 屏障核对接纳顺序与命令差量。A 关闭竞态回执仍待证。 |

同版复核关闭了这些设计缺口，并保留了对应的运行验证状态。

- 架构确认 S3c 的领取后 ACK 丢失与安装复验拒绝分别建模。候选故障回执仍待验证。E09 的真实 Broker 路由已定位，直连夹具只证下游合同。[真实路由](../../../src/sw.js#L379) · [直连 fixture](../tests/diagnostic-controller-fixture.test.mjs#L235)
- 产品确认 E04 对应用和 Task 分开设计旧停用与旧卸载。重启后状态与各恢复入口仍待实载。[Ego UI 矩阵](#ego-ui-验收矩阵)
- Ego 确认 E06 固定更改验安装后 matcher 的 manifest.program.sourceHash，固定拒绝码为 E_WEBFLOW_TARGET_BINDING。夹具拒绝及零副作用待测。[matcher](../../../src/native-agent/webflow-v2-target.js#L26)
- 原历史只证明同一 Request/Run/Result、一次建 B、一次失联 fill、零 Send 命令、原槽释放。fill 实际效果和 B 失联因果仍未知，原项继续只读。[去敏对账](../../../artifacts/webflow-ego-acceptance-20261203/old-request-reconciliation.json)

### R5 至 R7 候选复核与执行进度（2026-12-03）

**合同未冻结。** 当前固定候选 [WF-20261203-R7](../evidence/r7-review-candidate-20261203.zh-CN.md) 为 UTF-8 39,327 字节，SHA-256 `6ae7caaaefb352a7751808552d7e067ce5a5febb4a1a72928c06db0275e25a21`。R4 已审字节保留。[R6 评审正文](../evidence/r6-review-candidate-20261203.zh-CN.md) 为 28,532 字节，SHA-256 `4ba6a5250a276946eda87df6bdb67859cc734be4caa02544553a58170c10e7c2`。[R5 评审正文](../evidence/r5-review-candidate-20261203.zh-CN.md) 为 18,960 字节，SHA-256 `411f75c62e0684b4bb8ffd65c4d507c559401414cda6553edba489ca87824cae`。候选由用户创建「我的」调试窗，原 Authority 指定 B 的位置并核实身份。Web Flow 保留原 Offscreen 托管。

#### R5 独立得分与 R6 修订

| 独立角色 | 原得分、逐维度及各项扣分 | R6 修订与复查入口 |
|---|---|---|
| 产品 · Copernicus · `01a2380b-4039-74f0-9529-07ba2dc967a0` | **92** · 28/30、23/25、17/20、24/25。首轮卡片未显示拟稿/零发送后果 −1 中，成功回执找 B −1 低，正文期限和晚完成显示 −2 中，批准异常及恢复 −2 中，未观测与 UNKNOWN 呈现 −1 低，复制引用到准确回看的正向验证 −1 低。 | 同卡显示动作、截止和拒绝入口，持久结果显示「查看本次草稿」；用明确回执处理拒绝、失效、重复与未知。「查询原请求」显示最后已证阶段；E12 验批准前复制引用到重开后同一 Result。 |
| 架构 · Euclid · `01a2380b-3c0b-7792-84cf-a2bdc0524018` | **89** · 28/30、23/25、23/30、15/15。M1 窗证明 −2 中，B 绑定有效期 −2 中，接纳后 A 关闭与启动 −3 高，实际 start 接手 −2 高，退休超时的恢复入口 −2 中。 | 绑定原 native context/注册并取开窗与焦点对照，原窗/target epoch 复验覆盖每次写入、导航和交还。Authority 串行裁决一次启动凭证及原 Worker 证明；只有 dispatcher 接手支持原 fence。超时后仅原 Authority 确证原 Host document 消失恢复原释放。 |
| 信任与授权 · Carver · `01a2380b-3883-7dd0-aa01-b05c47c99c49` | **89** · 24/25、26/30、26/30、13/15。原窗约束到每写 −1 中，可信手势 −2 高，arm 与撤权原子边界 −2 高，dispatcher 接手 −2 高，正文和失效顺序 −2 中，观测授权 −2 中。 | 原可信动作通道的短时挑战、原 arm 边界与失效令、接手方持久凭证、同有序通道 readSequence 和同步闭合，以及原生观测目标与命令白名单；待分别走真 Broker、原历史和真实监测。 |
| Ego UI 验收 · Ptolemy · `01a2380e-3685-7400-a6ab-d9b7879efca7` | **93** · 27/30、28/30、24/25、14/15。首写相关 ID、焦点校准/区间 −2 高，与开窗前就绪 −1 中，撤权/在途正文的渲染边界 −2 高，隔离对照 −1 中，屏障命中/释放/超时 −1 中。 | 同 B 的空读回、首 fill 和写后读回，开窗前订阅并做已知焦点切换，无连续覆盖则未观测。固定可达回环与外域名/地址拒绝；屏障有 ready、单次 release 和期限。E16 验在途失效顺序。 |

R5 均分 **90.75**，四个角色均低于 95。

#### R6 独立得分与 R7 修订

| 独立角色 | 原得分与扣分 | R7 的裁决及复查 |
|---|---|---|
| 产品 · Volta · `01a23814-3f1f-77e1-b4c8-d30bb50856d5` | **94** · 28/30、24/25、18/20、24/25。Web Flow 成功和待退役可见回执 −2；安全引用有效期 −1；已交接且确证未接纳 −1；窗归属歧义的恢复动作 −1；拒绝和重复的可见回执未与原项对账 −1。 | 「当前任务」分别显示草稿已备、退役中或已释放。引用随原记录保留，确证清理时投影安全状态。确定未启动单列；窗口歧义提示在目标窗重开侧栏并重新预检。E15 真实操作联读原引用、界面及许可、交接、Run 的计数。 |
| 架构 · Maxwell · `01a23814-42c5-7eb2-8935-a7b7f4ee292d` | **93** · 29/30、24/25、25/30、15/15。A 关闭与 B 首次导航 −2；已接纳初始化失败与接纳前拒绝的回执 −2；双入口原 start fence −1；交还后激活围栏 −1；退休超时恢复触发者 −1。 | E13 分别验证创建与首次导航的派发界限；已接纳初始化失败归原 Run/Result，UNKNOWN 只查原项。E09 双入口各走实际 Broker、原派发键和各自原 Host。E01 在激活派发前验原窗/标签/文档并注入变化。退役恢复由原 Host 断开、Worker 恢复或原项查询触发，只凭原 Host 消失证据释放一次。安装六元组加入同版本重装的反例。 |
| 信任与授权 · Avicenna · `01a23814-3b83-7420-a27e-b6e371d715d4` | **92** · 23/25、28/30、27/30、14/15。B 移窗和首写裁决 −2；原 handoff 的因果凭证 −2；`close-only` 当前读者凭证 −2；最后一条失效通知遗漏 −1；日志可离线比对正文 −1。 | 首写按最后原生围栏、派发与迟到事件裁决；ready 需核销只随原交接发送的凭证。原审批侧栏上下文与每次原生读方证明约束查找、列表及展开；正文租期提供收回上界。观测持久字段不含正文及其可比对摘要。 |
| Ego UI 验收 · Bohr · `01a23816-493e-7702-8ac6-419015a1a0a1` | **92** · 27/30、28/30、24/25、13/15。首写观察起点 −2；准入未知时的查回期限 −1；焦点迟到事件 −2；回环启动和 PID/Profile 关联 −1；事务待提交屏障命中及回滚判据 −2。 | 分别固定原手动点击和原 A 提交的可信时标；准入不可证时使用原交接期限。迟到的切走又返回须能识别，否则判定未观测。定义同 PID/Profile 的隔离预检；E13 验原事务保活、原 A 关闭事件、`aborted` 和各账本零提交。 |

R6 均分 **92.75**。这四份回执评价 R6 设计。执行进度见下表。

#### R7 独立复评与未决合同

各角色独立读回上述 R7 全文和 SHA-256，沿用正文四维口径。每行按产品操作、架构、授权或原生验收职责记录设计扣分。下节另列实施进度。

| 独立角色 | 得分与逐项扣分 | 下版处置与复查点 |
|---|---|---|
| 产品 · Mill · `01a2381c-c43b-7601-8d2f-6e963fba1422` | **91** · 28/30、23/25、17/20、23/25。Web Flow 成功后找 B −2；解析和匹配异常缺少可见出口 −2；取消和原停止语义 −2；已发与已送达混用 −1；固定候选缺六段交接表 −2。 | 沿用 D-02：持槽才显示「查看执行页面」，退役后由用户手动选择已交还的 B，侧栏按原引用查结果。分别验原 B 仍在和导航/关闭。给不完整、歧义、无匹配和多匹配各自的停止状态及下一步，零审批、Run、B。拆待审拒绝、许可作废和已派发后的 Stop，保留原 UNKNOWN；只证派发时显示「已发出交接」，有原因果回执才显示已送达。六段执行表已在本计划交付，须纳入下一固定评审输入。 |
| Browser/Controller 架构 · Ohm · `01a2381c-c0c5-7d82-9664-27931c33909f` | **91** · 26/30、25/25、25/30、15/15。通用快照可旁路 T5 历史限制 −4；原 Offscreen 存活且退役 ACK 丢失时原槽无主动恢复路径 −3；无 dispatcher 接手凭证且准入未知时 RunHost 本地占用无解除判据 −2。 | 原 Authority 在 `snapshotControllerRun` 的单项和列表响应前区分入站与手动 Run，并统一施加 T5 投影。复查同 Task、另一窗及失权下的三条读路径，合法原手动 Result 可读。RunHost/生命周期 owner 定义原退役的独立正向证明或有界关停，证明原 Result 不变、槽至多释放一次。由实际 dispatcher 序列化域证明原派发键不可迟到进入，再核权威槽与本地解占；独立新 R 可继续，旧 R 保留未知且零补发。 |
| 信任与授权 · Hegel · `01a2381c-bd6d-7471-a5c6-0e3aba93db11` | **93** · 23/25、27/30、28/30、15/15。激活 API 无法原子绑定原窗/文档 −2；硬撤权到实际 Fill/Send 门禁 −2；claim 后接纳前跨原期限 −1；续签原截止与 UI 线程暂停 −2。 | 已观测变更隔断激活；迟到事件导致顺序未知只查原调用，零补发。原 Controller 在每次受保护动作派发前复验原撤权代次，分别测 Fill 前和另一次受权 Send 前，和仅关闭 A 的续跑分开。原许可有效期检查进入接纳事务，屏障跨期核对零 Run/B/Worker。续签携带服务端原截止，过期帧无效；实测 UI 暂停/恢复及失效帧丢失。屏幕收回时限只承诺可实证的上界。 |
| Ego UI 验收 · Hypatia · `01a23820-5462-79e2-9cd2-71da1b67bf87` | **93** · 28/30、28/30、22/25、15/15。Chrome/AX 连续前台缺事件源时间和排空凭证 −3；查看原草稿的零激活与未知分界 −2；渲染停顿时 5 秒上界 −2。 | ④ 在同一无暂停回环先证明两流均能提供写后水位，再用延迟送达的移出/移回做反例。若接口只给快照，报告可验证的焦点时点，区间连续性记未观测。E01 分派发前已知失效和已派发效果未知，保存原调用计数，零替代标签、零补发。E16 同时记录丢末帧、暂停跨截止的最后可见帧与恢复首帧，验证正文及缓存不复活。 |

R7 独立复评均分 **92.00**，四个角色均低于 95。冻结条件还缺两条真实入口的新运行凭证、一次许可与撤权的实际账本、A 关闭和原接纳事务双序、原 Broker 派发和退役，以及服务端限权和 UI 收回。当前状态为 **未冻结**。

**接手人。** ① 独立 Task（`01a2378c-147c-7381-a228-fd1076634c37`）保有脚本与逐字拟稿/发送夹具；② 原接收和匹配（`01a2378c-2330-7c73-a232-bf5c2b9d4cf5`）衔接 Gate、Broker 与 history；③ 可信诊断（`01a2378c-1d38-7640-bf05-53b7fc9f98e4`）负责原回执投影与诊断；④ 原生和官网（`01a2378c-19f9-7d93-9d9c-9b038a50a3cd`）保有共享 Ego、官网登录与原生 UI。原 Authority/Controller、RunHost/Sandbox 及可信侧栏 owner 继续持有对应模块。共享接线当前只读；正式接线由原 owner 按冻结合同推进。

#### 六段执行表

| 阶段 | 「我的」已有回执 | Web Flow 已有回执 | 缺项、下次复查和 owner |
|---|---|---|---|
| 1. 接收解析 | ④ 原实载已打开已装 Task 0.2.3 参数入口。① 回环输入包含空行、首尾空格和 Unicode。 | 固定 Content 同轮见证、Worker V2 解析及只读模拟有 Node 证据，旧回环不算官网输入。 | ④ 在非 ChatGPT 启动页做一次真实运行，保存参数读回和请求引用。另在官网连通、已登录、权限可用且当次 A 提交获准后，用全新候选记录原轮接收/解析 ACK。含歧义或未完整回复时停在解析。① Task 输入，② 真实接收，③ 诊断，④ 实载。 |
| 2. 唯一匹配 | 实载当时显示 Task 0.2.3 已装；运行 pin 仍待读。 | ② 的固定 matcher 按真实来源、注册及 Authority 安装区分停用、未装和不匹配，夹具显示匹配版本。 | 读两入口各自实际 `taskId/version/manifestHash/sourceHash/installationId/generation`，与同 Run 的 saved revision/contentHash 重验；失败时零 Run/B。手册固定包哈希可复用，安装 ID 和 generation 每个真实环境单读。①＋原手动入口 owner、② matcher、③ 投影、④ 取证。 |
| 3. 授权 | 正常入口是原面板点击，回环使用测试安装授权；无实际原生点击及同一 Run 关联。 | 现有 Node 在原审批前零领取/Run/B，持续批准后方能交接。当前原 V2 控件写持续 grant，不能用来验仅本次。 | ④ 等合流版可用后读真实手势及原 Request 的一次许可、重启前后 settings/grants/epoch、交接 ACK；分别验重复、拒绝、撤权/换代。若仍是持续入口停在待审，零继续。②与原授权和可信 UI owner，③诊断，④实载。 |
| 4. 准入与 B 绑定 | 已有脚本夹具使用适配器身份；Chrome owned 创建当前无 windowId。 | 离线原 Host 确证一次 Run/B。重新核对的入口夹具在真实 start 前便可通过 Offscreen fence 核验；当前没有 authority 事务 A 关闭仲裁或可信 B 首绑定证明。 | 原 Authority/Controller owner＋②验证两个入口原 slot/B 窗、A 关闭双序、仅 claim/复验拒绝/fence/换 Host。④先过 E01W/E03/E11 无暂停回环预检，才做原生与官网；窗口不符、无派发证据或接纳 UNKNOWN 时停原项。 |
| 5. 执行 | ① Ego 回环 `send:false` 草稿逐字、零提交，`send:true` 单次提交并取完整回答。 | 独立离线 `returnMode:none` 拟稿通过。12 月 1 日旧 Run fill 报 `No tab with id`，effect_unknown，已见零 Send 派发。 | ④ 各取一个新的、实载的拟稿 Run，把空 composer、首写、同 B 文档与焦点连上，证明 B 零提交及 A 零程序回传。启动 ACK 不明禁止起 Worker 或补 start；fill/send 未知只查原命令。① Task、原 Controller、④实载。 |
| 6. 持久结果与交付 | 回环两原 Run 的 Result 已持久/已释放；手动仍需从真实原 `snapshotControllerRun` 取 R/U/S。 | 离线持续批准路径原 `4a2932ff-bb0f-459b-8cdf-5ac57c9867a8 → f73242d5-68b4-4c47-9f70-71210f98abe5 → 883ea16e-6241-47ee-ad2e-dfc8e6715437` 为 `completed / verified / not-required / released`。 | 原 RunHost/Authority owner 在实际 Broker 链核对 ACK 超时 pending/0 和同一 Result；②③做服务端限权历史与 UI 收回，④读两次新官网的原同 Run/Result、交还和释放，事件重开按稳定引用读回原项。旧项仅按原 R/U/S 只读，零重放。 |

[两条用例与 54 项定向证据](../evidence/execution-chain-reproduction-20261203.zh-CN.md) · [R4 原评分和扣分](#r4-原始分与问题关闭记录) · [④ 官网及原请求证据](#-ego-实载预检与原请求对账2026-12-03)

#### 两条真实入口

**持续开发现场。** 已只读确认本仓库原 `node scripts/dev.mjs`（PID 88734）监听本地 43119/43120，`dist/development/development-update.json` 的 revision 为 `63a13ad2c5decb3f8794d80d6f643e85bf616209598c130be773f1bff6cd9bc8`。④ 上次从真实侧栏确认 GrayDove Developer 2.0.6、固定 `dist/development` 和已应用旧 revision `7749859d0274508af43d129c49d9809c472bf8cd8b6fd68bbf4081a65e834813`。当前侧栏实际已应用 revision 和持续更新连接待④从「调试 → 本地开发服务」读回。④ 的最后一次现场记录中，Ego 官网与公网对照均在登录前返回 `ERR_PROXY_CONNECTION_FAILED`。

| 真实入口 | 已核回执与停点 | ④ 恢复条件及缺失回执 |
|---|---|---|
| 「我的」手动运行 | 已核 Task 0.2.3 与参数入口。官网导航卡在代理连接，缺新的原窗口/B 身份、Run 与 Result。 | 先读实际 revision 及官网和对照站。官网可访问并通过原生被动预检后，从非 ChatGPT 页在用户创建的调试窗执行 `send:false`，关联实际安装六元组、原 Run/Result、逐字拟稿、零提交及交还释放。 |
| 官网 Web Flow 事件 | 官网和公网对照均在登录前失败，无本轮新事件。即使网络恢复，现有 V2 审批仍写持续 grant，停在待审。 | 官网可访问、已登录、同一实际版本具备「仅本次」审批且当次 A 提交获明确授权后，使用全新固定 V2 `returnMode:none`。证明待审零 Run、原作用域一次批准、原 Request 恰好一次 Run、同 Run Result、零 B Send、零 A 程序回填和清理。 |

共享 Ego 与原生操作由④负责。12 月 1 日原 Request 只读对账，其 fill 实效及 B 离线原因仍未知。

**本轮定向验证。** 当前工作树重跑 4 项通过（固定 V2 领取及一次入站、模拟只读匹配、持续批准与 UNKNOWN 路径、Authority Worker 未退休时的持久结果及释放）。用途是校准现有证据边界；源对话的 54 项仍按其快照记录。当前工作树 `main b2ac2e089`。独立评审与文档精简对话已结束，精简仅写独立初稿 `PRD.zh-CN.md`；此节增量与候选独立于其文件。① Task、②接收/匹配、③诊断、④实载及原框架 owner 继续持有各自实现；当前只核共享接线。

### R7 接手续作及实载停点（2026-12-03）

本轮原生 Goal 位于 `01a239d0-3fc6-7eb3-ac08-16879ee872dd`。接手读回 R7 原件 39,327 字节，SHA-256 为 `6ae7caaaefb352a7751808552d7e067ce5a5febb4a1a72928c06db0275e25a21`。原四个 91／91／93／93 评分仍属于 R7。[R7 原件](../evidence/r7-review-candidate-20261203.zh-CN.md)

**持续开发。** 开始时本地 `main b2ac2e089`，磁盘 revision 为 `e13a2e0df0cb47bc460ec80b1dac74a7599215b1d1abf2bb297485eb500dcc04`，同次未见 43119/43120 监听。随后读到现有 `main 944f67741`，单一 `node scripts/dev.mjs` PID 91575 在本仓库监听两个端口，固定目录产物为 GrayDove Developer 2.0.7，磁盘 revision `349c8c7ae817f50e818c87c129f6d292164aed7d71683bcc17dd2afde6d9f86a`。④最后一次已证的侧栏应用仍是前节记录中的 2.0.6 和旧 revision。当前真实应用、连接、Native 配对与官网可达性待④查回。原 watcher、固定目录与并行改动均沿用。

| 两条新真实入口 | 当前停点 | 缺失凭证与恢复条件 | 接手人 |
|---|---|---|---|
| 「我的」`send:false` | ④ 上次确认安装与参数页。官网及公网对照停在登录前的 `ERR_PROXY_CONNECTION_FAILED`。本轮未取得新的真实 Request。 | 当前侧栏与 Worker 实际 revision 读回、官网和对照站连通、E01W/E03/E11 无暂停回环预检。随后在用户创建的独立普通调试窗从非 ChatGPT 启动页点击一次，核六元组、原 B 窗/tab/document/空读及首写、逐字拟稿、零发送、原 `snapshotControllerRun` 的 Request → Run → Result 和交还/释放。 | ④独占实载，①保有 Task 与夹具，原侧栏和 Authority owner 补可信窗口/激活。 |
| 官网 V2 `returnMode:none` | ④ 上次同样停在登录前。本轮无新 A 提交，也未生成新真实 Request。当前源码的 V2 待审批准仍写持续 grant，官网恢复后这一版本最多验证待审。 | ④读实际 revision、官网连通和登录，取得当次 A 提交明确授权后，用全新事件取待审原 R。原可信「仅本次」进入同一实际候选且通过账本验证，才批准一次。查零待审 Run、零 settings/grants/epoch 写入、同 A 的一次交接与原 Run/Result、后台原 B、零 B Send、零 A 回填、一次释放。 | ④独占实载；②和原 Gate/可信侧栏补单次许可；③核原诊断回执；原 Broker/Controller/RunHost 负责准入及退役。 |

**同工作树定向 Node 核对。** 8 项通过，覆盖固定 V2 入站、只读模拟、入站历史的现有撤权围栏、持续批准的离线原 Controller、手动两种 start ACK 结果、Offscreen start ACK 丢失及待退役本地占用。离线持续批准本轮新链为 `1be0b8a8-3722-4aca-85e6-6be3dcdfac2d → 8979af9b-98da-47a6-ac06-733ad334a7b8 → b26f45a6-2e54-45c6-8d69-c62bd88b9ed3`，断言 `completed / verified / not-required / released`，外部网络尝试为零。真实 Broker 的未接手封键、原 Offscreen 存活时的待退役恢复、Authority 的各快照投影及 UI 收回仍待实证。12 月 1 日原请求保持只读，已证的零 Send 和释放、未知的 fill 实效和失联原因都按原回执保留。[离线定向用例](../tests/diagnostic-controller-fixture.test.mjs#L149) · [原请求去敏对账](../../../artifacts/webflow-ego-acceptance-20261203/old-request-reconciliation.json)

**最小代码接线的停点。** ② 的原侧栏按钮走 `v2-approve-pending` 并在同次写持续设置，而原 Ledger 现有读取支持单候选记录。原 gate/UI owner 接可信单次写和手势挑战，保留原长期设置和撤权；原 Authority owner 收敛通用快照的三种入口；原 Broker、Controller、RunHost 和生命周期 owner 验 dispatch、A 关闭、B 放置/动作、原退休凭证。共享代码当前保留在各原 owner 的范围，本对话写固定候选、独立分数与证据。④的对话本轮开始时无活动 turn，最新结论报告 blocked；原生操作仍由④接续。[当前批准实现](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L520) · [Authority 快照](../../../src/platform/host/controller-methods.js#L260)

#### R8 独立复评及 R9 候选

四位各自实算同一 R8 原件 53,800 字节和 SHA-256 `98106de1ea815a38087aa9ea82bd63a925307bd519d0ebf9e801a09fc3d60f5b`。R8 设计均分 91.25，未达到逐角色要求。下表的处置均适用于新 R9 设计，实施仍按六段执行表取原证据。[R8 原件](../evidence/r8-review-candidate-20261203.zh-CN.md)

| 角色及原评审 | R8 设计分及扣分 | R9 处置与复查 |
|---|---|---|
| 产品 · Huygens · `01a239d8-130a-76d2-bb7d-97c578d196f5` | **93** · 29/30、23/25、18/20、23/25。两种可见期限 −1 低，合法接纳后跨准入期限 −2 高，退役时新请求可见恢复 −2 中，离散焦点与主验收 −2 高。 | 卡片显示启动及回看截止。确证接纳后沿原 Run 截止及围栏。新请求显示上一运行待退役和原项恢复动作，截止后保留真实结论。主样本按原窗、原 B、离散时点和零程序激活结账，并保留延迟反例与连续性未观测。 |
| Browser/Controller 架构 · Carson · `01a239d8-be3d-7f82-8eb8-ef818bac42ca` | **91** · 28/30、23/25、26/30、14/15。bound 到 execute 握手 −2 高，共享 start 无原 Ledger 裁决 −2 高，跨期屏障 −2 中，存活 Host 解占 −2 高，首写证据粒度 −1 中。 | RunHost 持原 Authority 放行才 execute。真实共享 Broker 判别调用类型，Web Flow 原行无证不得落入其他分支。区分许可、Run 与夹具看门狗。存活 Host 回读原 release 后只清原等待。首写关联合格 locatorCommit，增加先滚动后失效零写对照。 |
| 信任与授权 · Poincare · `01a239d8-c2f0-7072-be8c-40a8db4a36e5` | **87** · 22/25、25/30、27/30、13/15。已记录与可审批时点 −3 中，全局暂停与单次许可 −3 高，跨期接纳凭证 −2 中，每次续签复验 −3 高，夹具注入边界 −2 中。 | Ledger 先占原键，原轮/文档/安装复验后才可审。显式关闭及撤权围栏拒绝，合法初始空设置保留逐条审阅，单次零长设置写。以同原事务的截止前完成凭证开放 B/Worker。每次续签原 Authority 复验，夹具入口仅在专属构建依赖内注入。 |
| Ego UI 验收 · Godel · `01a239d9-9985-7a33-a3d4-c20d5744f318` | **94** · 29/30、28/30、23/25、14/15。退役中仍持槽的查看门槛 −1 轻，正常渲染最晚帧 −2 中，回环入口 −1 轻，连续焦点与冻结 −1 轻，清理顺序和字段 −1 轻。 | 按原 running/slot/B 资格显示查看。E16 对齐原服务端截止和确认帧误差，区分失败与未观测。为无暂停回环固定原入口的目标模式，未接线标明。先做交还复查，Authority 一次 release 与测试清理原 B 分证。 |

**R9 固定原件。** 64,644 字节，SHA-256 `214045cbd67ef4b2c66b834135aae1578a93e93173f9eafd9c714fddcdc0b25e`。原件附[六段执行表](../evidence/r9-review-candidate-20261203.zh-CN.md#六段执行表)，两入口的实施凭证仍依上节实际停止处。状态为未冻结。[R9 原件](../evidence/r9-review-candidate-20261203.zh-CN.md)

#### R9 独立复评及 R10 候选

四位各自确认 R9 的 64,644 字节和 SHA-256 `214045cbd67ef4b2c66b834135aae1578a93e93173f9eafd9c714fddcdc0b25e`。R9 均分 91.75，四项仍低于独立门槛。处置纳入 R10 原件，实施取证继续按下列接手与实际停点推进。[R9 原件](../evidence/r9-review-candidate-20261203.zh-CN.md)

| 角色及原评审 | R9 设计分及扣分 | R10 处置与复查 |
|---|---|---|
| 产品 · Heisenberg · `01a239e0-0294-7192-93e0-a22a5a4b4e75` | **92** · 28/30、24/25、18/20、22/25。原卡拟稿全文 −2 高，同候选归档 −1 中，接纳后初始化失败及从未审批的到期出口各 −1 中，焦点主判据 −2 高，E16 暂停的冻结判据 −1 中。 | 同卡展开冻结正文及安装和目标。隔离派生构建列入同候选清单，官网两链固定实际 revision。补初始化和到期回执。清楚区分主样本发现切走、离散点证全且连续未观测、主判据缺证。E16 保留服务端、正常帧、恢复首帧及缓存的验证义务。 |
| Browser/Controller 架构 · Hubble · `01a239e0-06a7-7303-8759-4853247c02ad` | **92** · 28/30、23/25、27/30、14/15。Gate/Authority 串行 −2 高，原 A 移窗 −2 中，原 Offscreen 消失后结账 −2 高，提交后凭证断点 −1 中，复跑手册冲突 −1 低。 | Gate 放开队列后递交同 Worker 一次原凭证，原事务单点取消。绑定原 A 放置代次，移回也失效。Worker 在确证释放后幂等结同原 R 的 not-required，仅落安全元数据。持久原提交凭证前 B/Worker 默认封闭。现行复跑顺序和定时合入原件。 |
| 信任与授权 · Hooke · `01a239df-fe5d-7542-ac7e-b0fa403f2547` | **90** · 25/25、24/30、27/30、14/15。实际动作缺 composer 围栏 −4 高，旧持续批准缺同一末次复验 −2 中，待审正文缺收回 −2 中，租期换算 −1 低，E16 注入隔离 −1 低。 | 原 locatorCommit 在写入/点击前核同原 composer 条件，Fill focus 后重核，用户内容保持。两类许可都受原候选最终复验。待审敏感参数沿服务端读取围栏和有序租期。客户端用最早可能截止，E16 仅在隔离连接与渲染目标注入。 |
| Ego UI 验收 · Ramanujan · `01a239e2-8209-7af3-8fee-893c942e6f66` | **93** · 29/30、28/30、22/25、14/15。可信取消时点 −1 中，实际激活调用证据 −2 中，官网两套观察规则 −1 低，E16 目标和帧新鲜度 −2 中，手动点击已证但 start 缺回执的停点 −1 中。 | 实际先看到取消按钮再可信点一次。激活以原 API 派发计数，含已活动标签的空变化反例。分原 A 回复与原准入上限。E16 同原窗及文档做未遮挡新像素的判据。手动点击先冻结原 requestId 及同 start 截止。 |

**R10 固定原件。** 75,897 字节，SHA-256 `0f03db807145ff312ba933a8add3a85be387ee7443f6d729901496078a720a44`。本原件独立于旧版本和评分，内含六段执行表和④实载顺序。未冻结。[R10 原件](../evidence/r10-review-candidate-20261203.zh-CN.md)

#### R10 独立复评及 R11 候选

四位独立角色确认 R10 的同一字节数及 SHA-256，逐角色分别为 **94／93／90／92**。处置写入 R11 固定原件，运行证据按六段表核对。

| 角色及原评审 | R10 分数与扣分 | R11 处置 |
|---|---|---|
| 产品 · Kuhn · `01a239e7-1867-7341-8df9-fb0a8d0745d8` | 94。全局开关旧状态与恢复 −2，Broker 记键前恢复 −2，预览失效重读 −1，延迟切换判据 −1。 | 定义暂停、未知旧关闭及只恢复逐条审阅。用未发送或已封旧注册及槽回执恢复。原卡重读后以新代次再批准。按 Chrome 转移与 AX 必取快照结账。 |
| Browser/Controller 架构 · Parfit · `01a239e7-1479-7e03-9522-07830841dda1` | 93。固定写入策略 −2，E03 最后激活门 −1，Offscreen 关闭跨 Worker −2，手动无键 −1，回环 HTTPS origin −1。 | 固定策略绑定 pin/operation/document 并终结守卫拒绝。实际激活前复查原槽和 B 窗。关闭意图跨 Worker 留原围栏。手动按原发送和注册证据恢复。回环保留真实 HTTPS 校验。 |
| 信任与授权 · Socrates · `01a239e7-1091-7582-a4f7-1deec70c02ef` | 90。拟稿与发送动作互斥 −3，放置观察断连 −2，可信轮次防重 −2，原文落盘清理 −2，net-log 留存 −1。 | Gate 绑定冻结效果及 Send 的独立许可。观察缺口关闭后续动作；同原 Ledger 占可信轮次。限定原文清理、最小墓碑和隔离网络回执。 |
| Ego UI 验收 · Jason · `01a239ea-0688-79d0-85cb-b5ab4f177558` | 92。旧预览仍有效 −2，零动作范围 −2，恢复首帧漏采 −2，回环模式歧义 −1，待审期间切 revision −1。 | 租期绑定按钮、键盘和挑战；动作计数到首次查回及清理。首帧取同源标记及水位。未知或未接线模式先退出。点击前核实际应用，改版保留原卡和原引用。 |

**R11 固定原件。** 84,682 字节，SHA-256 `0e050f755313b4fa87459fba593d40e6ae2c52254406ecc51b800480a0e0b1f0`。包含两入口及六段执行表。固定文档正在独立复评；运行产物与原生证据仍待同版登记。[R11 原件](../evidence/r11-review-candidate-20261203.zh-CN.md)

**定向接线。** E03 原 Web Flow 查看在最终核验后联读同事务原 Run 和执行槽，按最近一次原 B 窗口读回、目标生命周期及授权代次决定唯一一次激活。隔离用例在最终检查期间进入退役、移窗和撤权，三种情况均为零激活。两组 Node 回归 114 项全通过。原回环脚本拒绝不识别的选项，尚未接线的 `--webflow-window-draft` 返回 2，通用 V1 不会启动，既有帮助入口继续有效。此项仅证明拒绝未知模式，E01W/E11 专用回环仍待实现与实跑。运行中查看的正向原生回执、首绑窗口代次及中断恢复仍需④和原 Controller owner 实证。[原查看入口](../../../src/native-agent/webflow-execution-view.js) · [E03 定向测试](../tests/background-execution-view.test.mjs) · [回环 CLI](../tests/generic-product-chromium.mjs)

#### R11 独立复评及 R12 候选

R11 四位独立评审均核对 84,682 字节及原摘要。设计分为 **95／94／93／94**，实施证据不计入设计分。

| 角色及原评审 | R11 分数与扣分 | R12 处置 |
|---|---|---|
| 产品 · Maxwell · `01a239ef-b10b-7452-ba09-ed5ea91a231c` | 95。待审无适用持续 grant −1，官网实发是否必验 −1，清原 scope 后的安全行授权 −2，正常与切走样本语义 −1。 | A 提交前只读确认无适用长期授权。冻结门要求隔离 Send 正反例，官网主链为拟稿。源定位按最小字段保留，丢正文与丢来源有独立结果。故意切走独立成负对照。 |
| Browser/Controller 架构 · Franklin · `01a239ef-b5a7-7c31-bab8-f824ce3229f8` | 94。领取与占槽竞态 −2，执行与退役代次 −1，关 Offscreen 前 Worker 中断 −2，实际 Content 身份 −1。 | 已知未接纳时由原 dispatcher/槽裁决等待，未知仍只查原项。原终态事务关联代次及 retirementId。prepared 与 reserved 分开证，只有正向未派可续。原 A/B Content 参与同候选校验。 |
| 信任与授权 · Lovelace · `01a239ef-ba20-78f2-8bad-677e9b352d0e` | 93。原轮见证重挂 −1，实际 A Content 身份 −1，同文档 B 路由和新会话条件 −3，存活 Offscreen 的结账投影 −2。 | 原 Worker 见证按同源会话与文档分配持久单调序号。批准前确认实际 Content。最后 setter/click 前验空会话精确路由。存活和恢复走同 Authority 最小结账投影。 |
| Ego UI 验收 · Harvey · `01a239f1-dc52-7061-abdf-ffcba706d3c4` | 94。焦点必取判据冲突 −2，隔离发送正例允许零 −1，执行到结账换版 −2，无 Run 的清理 −1。 | 实际 AX 三个离散快照与连续观察分别核证。隔离 Send 正例要求恰一次实际点击及提交。原参与者单调应用代次贯穿至查回。无 Run 样本以测试例及原 Request 对账清理。 |

**R12 固定原件。** 89,868 字节，SHA-256 `7a0566466bcffe6e088f239180b1acd28f8f3e587d3895b650f30377579cfe69`。四角复评使用同一固定原件，文档和六段表已核字节及链接。待运行候选身份及实证，未冻结。[R12 原件](../evidence/r12-review-candidate-20261203.zh-CN.md)

#### R12 独立复评

四位评审分别核对同一份 89,868 字节原件和摘要，设计分为 **95／94／92／95**，未过四角色门槛。

| 角色及原评审 | R12 分数与扣分 | 下一版修订及待验证 |
|---|---|---|
| 产品 · Arendt · `01a239f6-71ee-74c1-849f-30f126122e3a` | 95。手动无 Run 的原引用重查 −1，A 在 Authority 登记至 RunHost ACK 间关闭 −2，180 秒内见证却迟到送达 −1，B 交还后失效与主样本判定 −1。 | 保留手动无 Run 原引用，按原接纳事务裁决 A 关闭，按 Worker 原期限裁决晚达，主样本须证交还后原 B 仍有效，另录失效反例。 |
| Browser/Controller 架构 · Wegener · `01a239f6-7634-7dc2-aa24-5c0e4ea1baf3` | 94。Request 唯一接纳键与尝试封键 −2，交还到查看的原放置凭证 −1，Offscreen 已发 start 但 Broker 无键 −2，已出启动许可却未创建 Worker −1。 | 固定逻辑 Request 与尝试键边界，持久派发键先于 start，补原放置代次、原 dispatcher 证明和未接手原槽解除。 |
| 信任与授权 · Boole · `01a239f6-7a38-72a1-90f3-56fd4cad77df` | 92。原提交写成但 ACK 丢失 −1，Chrome 发出到页面动作间的到期和撤权 −2，Offscreen 关闭围栏 −3，清理 scope 后安全回执授权 −2。 | 明确信任轮次收据先行和原键重查；补 Content 末次可定序围栏；分开原槽退役与全局再建；确认 scope 改变时收回所有 Authority 投影。 |
| Ego UI 验收 · Singer · `01a239f9-aa26-7143-8d20-960cc05c45f6` | 95。交还快照采样顺序 −1，首写后到首次查回的零激活 −2，回环配置固定输入 −1，E15 空白不同审阅向量 −1。 | 固定三个采样点和完整零激活区间，加入无终态变化的激活反例；固定回环配置和 E15 逐字输入。 |

**准入期限定向修复。** V2 领取后按原请求与批准中较早的截止，沿 Gate、原 Broker 和原 Authority 事务检查。末次核验跨截止时零提交，原账本记拒绝，重启零补派。事务固定修订期间越过截止会回滚 Run 和原槽。提交读回晚于截止时，保留已存在的同原 Run 及失败 Result 并走原退役，零创建 B，零 Worker 输入。四条期限回归通过。扩展组合首测 322 PASS、3 FAIL，三项在同一工作区以 HEAD 597ea8b76 的入口源码重跑均复现。原生同候选的 E13 屏障和可信「仅本次」仍待实证。[原 Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js) · [原 Authority](../../../src/platform/host/controller-methods.js) · [账本定向回归](../tests/diagnostic-ledger.test.mjs) · [原事务回归](../../../tests/framework/k3-controller-authority.test.mjs)

**持续批准提示。** 原可信「当前任务」按钮显示「持续批准」与本次动作。审阅卡说明后续精确匹配会自动运行。18 项定向 UI 回归通过，实际侧栏应用待④读回。该入口继续保存持续授权，官网待审主样本须等待独立可信「仅本次」。[原审批卡](../trusted/CurrentTask.tsx) · [UI 回归](../tests/current-task.test.mjs)

**R13 固定原件。** 103,764 字节，334 行，SHA-256 `4ededa39e07716826437352f0be78f3095afeb598097fca1c25541140c45efab`。固定文档的链接、探测 URL 摘要及 E15 空白向量已核实。四位分别给出 **94／93／90／94**，未冻结。[R13 原件](../evidence/r13-review-candidate-20261203.zh-CN.md)

| 角色及原评审 | R13 扣分 | 下一版处置及验证 |
|---|---|---|
| 产品 · Hegel · `01a23a05-6feb-7780-968f-7391374469d2` | 94。正文清理后查原引用 −2，旧项已释放但新项仍受阻 −2，回环与官网 E11 归属 −1，隔离 Send 完整回答 −1。 | 原 Authority 签安全状态凭证；分别显示旧释放与新后台恢复等待；回环及官网各有回执；隔离正例对读完整流式回答。 |
| Browser/Controller 架构 · Hume · `01a23a05-6bd4-7a82-9ff0-b914c1222d4a` | 93。Offscreen 关闭失联后恢复 −2，A 关闭与执行登记的事务竞争 −2，清正文后 scope 来源 −2，B 放置源水位 −1。 | 全局再建依原关闭终态或旧浏览器实例已终止的确证；执行登记复用受限 commit/abort；安全回执绑定原策略代次和原 scope 承诺；B 按可证节点对账，明确事件覆盖缺口。 |
| 信任与授权 · Beauvoir · `01a23a05-67c5-7b83-9eba-9af781b5b4ea` | 90。已清原 scope 后合法读取无权威输入 −5，孤立 UTF-16 代理项 −3，可信动作晋升实际提交 −2。 | 原 Authority 的安全读取凭证绑定不可变原范围及当前许可代次；V2 解析现已拒绝孤立代理项，18 项回归通过；可信手势须另有原文档新增用户消息的唯一身份和原基线证据。 |
| Ego UI 验收 · James · `01a23a07-e843-7bf2-b612-96b63d9cc930` | 94。连续 B 放置缺浏览器源证明 −3，E16 恢复首帧呈现源 −2，E03 独立命令 −1。 | 固定实际读回节点及移出移回延迟反例。E16 先校准同窗口原文档的浏览器呈现序列和丢帧判据。E03 固定有窗模式命令与单次原 Run hold 回执。 |

#### 实载六段补记

④在原生 Side Panel 完成 2.0.7 只读预检。Worker 实际连接唯一 watcher，应用 revision 与服务、磁盘一致。侧栏自身显示的已应用 revision 仍缺。这个实载只核了当前开发环境，未与 R12 运行候选建立同版关联。[原生去敏回执](../../../artifacts/webflow-ego-acceptance-20261203/read-only-preflight-2.0.7.json)

④再次进入原任务目录，读回同一 0.2.3 包、原权限和可信「确认更新安装」。当前运行标记与 Worker 已应用 revision 一致，侧栏调试字段未在可见区读回。原安装 generation 5、Run 槽、预览槽和同安装待审计数均已对账。按钮仍停在④的原同包确认，尚无点击回执。④已释放原生 UI 租约，审阅空间交还用户。Ego 的官网和公网对照均继续报代理错误，同机代理的 HTTP 对照均为 200。此次业务 Request、Run、Result、批准、发送、旧请求重放均为零。[同包审阅原去敏回执](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-review-2.0.7.json)

| 段 | 「我的」拟稿 | 官网 V2 拟稿 | 下一项及接手人 |
|---|---|---|---|
| 接收解析 | 原生侧栏及目录读取成功，无新可信点击收据。 | 官网页及公网对照均在导航报代理错误，登录未知，无新 A 提交或原轮见证。 | Ego／网络 owner 和④核可达及固定 Content 版本，④取得原手动点击。 |
| 唯一匹配 | 原目录提供同包更新，已启用的 0.2.3 仍为 generation 5。 | 原生诊断最早为 `E_BUILTIN_VERSION_UNAVAILABLE`，零业务 Request。 | ④沿原同包确认续接，Task Authority 和①复核新代次、原身份与 `ready`。三条定向 Node 检查已证现有补救路径。 |
| 授权 | 零运行点击，无实际原手动授权凭证。 | 零批准。现行可信按钮仍保存持续范围。 | ②、原 Gate 与可信侧栏 owner 接真实仅本次链，同版 E15 证明长期设置零写入。④只使用该入口。 |
| 准入与 B 绑定 | 无新 Run 或业务 B。 | 无新 Run 或业务 B。 | 原 Authority／Broker／RunHost owner 补 E09/E13 原接手和槽回执，④补 E01W/E03/E11 无暂停回环。 |
| 执行 | 无实载 Fill、写后读回或 Send。 | 无实载 Fill、Send 或 A 回填。 | 原 Controller owner 补固定站点策略、原窗口代次和最终派发证据，④在同候选观察。 |
| 持久结果与交付 | 无新 Result、release 或业务清理。 | 无新 Result、release 或业务清理。 | 原 Authority、③、④补同 Result、收回和一次释放。首次预检的专用 TaskSpace 与原生 UI 租约已释放，只属于现场清理。 |

### R14 固定候选与 E15 原交接（2026-12-03）

R14 原件为 115,723 字节、360 行，严格 UTF-8，38 个链接及锚点已核对。SHA-256 `db04441f476dd77e19c98baa223ad66eb1dcbbce31aef18c09fa1b490d9576a0`。四位在同一原件上独立给出 **94／94／92／94**。当前未冻结。[R14 原件](../evidence/r14-review-candidate-20261203.zh-CN.md)

| 角色及原评审 | R14 扣分 | 下一版处置及验证 |
|---|---|---|
| 产品 · Erdos · `01a23a15-484e-7953-89cb-0660e201adfb` | 94。原草稿与网页当前内容 −1，持续批准历史 −2，最终 composer 保护的可见状态 −2，空白实际呈现 −1。 | 将激活原标签和读取原结果写成两项。明确各权限的读回。验证用户输入、附件和 IME 的零写端点及未知效果。加折叠空白反例。 |
| Browser/Controller 架构 · Goodall · `01a23a15-442c-7d50-9ea9-dc01426cbb54` | 94。官网 A 生产见证来源 −2，安全凭证跨库恢复 −1，清正文后原 Result 结账 −2，持续批准迁移 −1。 | 明确来源契约与未证能力。凭证在同接纳事务写耐久原件，Ledger 只关联。正文截止不妨碍原 Authority 内部验证与幂等结账。补重启和迁移矩阵。 |
| 信任与授权 · Mill · `01a23a15-4043-7b01-90f8-49fcb4f89051` | 92。助手回复与原用户轮绑定 −3，在途撤权顺序 −2，持续批准读权 −2，E15 合成见证的构建隔离 −1。 | 把真实用户及助手消息和当前分支绑定到受信来源。记录 Worker 派发后、B 尚未接收撤权的实际效果及终态。补各出口读回及日常构建零夹具入口。 |
| Ego UI 验收 · Aquinas · `01a23a17-8f31-76d1-8c48-50819a591c55` | 94。隔离 Send 的真实审批 −2，Chrome/AX 同切点容差 −1，官网逐字向量 −1，E16 恢复标记与在途画面 −2。 | 明确隔离侧栏审批手势和原回执，以同钟窗口比较两流。两条官网用含空白与 emoji 的固定输入。按实际呈现排序纳入恢复前已提交的帧。 |

E15 原账本已能写入精确的 0.2.3 `send:false / returnMode:none` 一次许可，期限取原请求到期和批准后 120 秒中较早者。原账本仅存交接凭证摘要。原 Content 只接受固定 Worker 定向消息，复核当前原候选、期限和本地一次状态。Worker 在核销相同凭证前复核原文档、Web Flow 应用、站点与安装，正向读回后才唤起原 Runner。测试覆盖零长期设置写入、旧准备消息拒绝、凭证错误、重复、重启、写后未知及原账本队列内的交接顺序。账本、原接收与 Content 三组共 159 项定向检查通过。[原账本](../../../src/native-agent/chatgpt-bridge-trigger-gate.js) · [原接收回归](../tests/chatgpt-background-ingress.test.mjs) · [固定 Content 回归](../tests/listener-events.test.mjs)

E13 的 V2 内部准入回调同时核原批准代次、请求撤销、来源及安装围栏，并把经原事务保存的错误码带回。定向用例在进入 submit 回调后模拟原文档变化和撤销，均在写入前结束，同一请求再次提交被拒绝。E12 已收窄 V2 可信历史消息的旁字段，直接移除候选全文与拟稿参数，保留任务及安装身份和经独立校验的 Result。撤权及原来源不可用用例验证该历史出口零正文。原 Authority 单项与全量投影、可读期限和恢复首帧仍各自待证。[准入回归](../tests/diagnostic-ledger.test.mjs) · [历史回归](../tests/chatgpt-background-ingress.test.mjs)

原生现场无新回执。当前系统 HTTP／HTTPS 代理仍为回环 7897，既有进程在监听，命令行经该代理取官网 HTTP 200；该结果只核本机进程路径。Ego／网络 owner 需在原 Ego 环境恢复并重查实际导航，随后由④回原审阅和原站登录检查。[④ 去敏停点](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-review-2.0.7.json)

可信 Side Panel 的原卡可审阅标记、受信端口挑战、正文租期及真实按钮尚待接通。现场待 ④ 原生读回同包确认、Task `ready` 与当前应用代次，以及 Ego／网络 owner 恢复官网原路。两条新实载的业务 Request、Run、Result 和一次释放仍无回执。E09/E13 原接手及退役、E12/E16 原 Authority 投影与真实首帧、E01W/E03/E11 实际窗口和写后逐字读回继续按六段表归原 owner。[固定复跑手册](../evidence/execution-chain-reproduction-20261203.zh-CN.md)

### R15 固定候选、独立复评与六段实证（2026-12-03）

R15 原件共 123,035 字节、384 行，严格 UTF-8，38 个 Markdown 链接的相对文件均存在。四位分别复核了同一 SHA-256 `1d596bbf16b85e9904dc3ff8391680cefb29361dc30daa8e8187b6ac75f1a66c`。未冻结。[R15 原件](../evidence/r15-review-candidate-20261203.zh-CN.md)

| 独立角色 | 得分与扣分 | R16 处置 |
|---|---|---|
| 产品 · Avicenna | **92**。官网 A 一次提交与预期 V2 缺完整向量 −2，手动 Host 丢失后原引用缺权威收据 −2，双流焦点与动作切点可一起错开 −2，同标题 B 缺可辨线索 −1，零写状态误导 −1。 | 固定 A 提交模板和逐字解码向量，持久读回原手动点击后才展示可查引用，设置切点相对上界，核验用户凭原窗提示辨认同标题 B，显示「本次未写入 · 未发送」。 |
| Browser/Controller 架构 · Laplace | **92**。Broker 记键前 Web Flow 失联 −2，可信同文档分支的同步准入失效 −2，清参数后迟到退役与撤权结账 −2，交还与释放的耐久边界 −1，原 IDB 事务保活 −1。 | 在同原接纳键裁决发送前 journal 与活跃注册，原 Worker 收可信分支失效并请求 abort，按原 Result 与原退役键单调合并，交还处置随释放持久化，隔离夹具保持原事务有界存活并读真实事务终态。 |
| 信任与授权 · Gauss | **86**。等文提交及切回分支的见证 −3，待审正文／挑战／核销的同窗裁决 −2，撤权与重启间缺耐久保护 −3，期限内接纳与历史读取的关联 −2，安全状态行的丢通知回收 −2，手动可重查的开始收据 −2。 | 要求可唯一核销的 provider 提交收据及分支切换代次，复用唯一同窗 Side Panel 谓词，明确先内存失效和重启封闭条件，历史披露验证有效接纳凭证，安全状态行独立到期，原窗可信手动收据持久读回。 |
| Ego UI 验收 · Noether | **90**。焦点切点绝对偏移 −3，官网 A/回复的固定向量 −3，E03 屏障缺已首绑持槽证明 −1，待审与历史各自恢复首帧 −1，待清理资源的未知终态门槛 −2。 | 记录两流彼此跨度和各自到切点的偏移，固定唯一 V2 正例，E03 核原 Run 持槽且同 B 首绑的屏障，两个正文界面各验首帧，未确认清理保持该项开放。 |

E15 的原 Gate 先持久读回可审阅的卡片 revision，再允许精确一次批准。定向交接、原文档凭证核销和重启的围栏保留。E13 的 V2 提交在启动原 Authority 调用后释放 Ledger 串行队列，让撤权能在 Authority 等待期间落盘，已落盘的同请求撤权继续封住旧准入。E12 的 V2 历史正文在原 Request 截止、批末跨截止和重启后均停止披露。`runId` 和 `requestId` 的 Authority 定向快照都只返回原项。四个 Web Flow 定向文件 179 项通过，另有一项 Authority 历史定向回归。原生产 provider／受信侧栏挑战、全量 Authority 的站点读取投影、真实 E13/E16 及实际应用 revision 仍待取证。[Gate](../../../src/native-agent/chatgpt-bridge-trigger-gate.js) · [历史服务](../../../src/page-events/web-task-ingress.js) · [Authority](../../../src/platform/host/controller-methods.js)

| 段 | 「我的」官网拟稿 | 官网 Web Flow V2 拟稿 | 缺口、恢复操作及接手人 |
|---|---|---|---|
| 接收解析 | 上轮读到原生侧栏，零新可信运行点击。 | 上轮官网和公网对照都报 Ego 代理连接错误，零新 A 提交及原轮回执。 | ④ 核 Ego 实际路由、官网及登录。原 provider owner 与②交付权威提交／分支／终结回复凭证，再按本次明确授权执行。 |
| 唯一匹配 | 0.2.3 generation 5，同包更新审阅已打开。 | 原诊断报 `E_BUILTIN_VERSION_UNAVAILABLE`，零原业务 Request。 | ④沿原审阅核对确认及实际应用 revision；①和原 Task Authority 核安装六元组与 ready。 |
| 授权 | 零原手动点击收据。 | 原 Gate 夹具通过，零真实侧栏挑战或一次批准收据；当前可见 V2 持续批准路径保持待审。 | ②和可信侧栏 owner 以已证 provider 接可审阅及一次批准、拒绝、取消、撤回。④只在原可信 UI 取证。 |
| 准入与 B 绑定 | 零新原 Run、B。 | 零新原 Run、B。 | Authority、Broker 和 RunHost owner 补 E09/E13 接手、双序、ACK 和退役；④先验 E01W/E03/E11 隔离回环与 Chrome/AX。 |
| 执行 | ① 的 Ego 自有夹具证原 Task 逐字和零提交，实载零原 B 首写。 | 官网实载零 Fill、Send 或 A 回填。 | Controller owner 接最后实际派发围栏和原 B 首写收据，④取两条同候选实载。仅有离散焦点时标未观测。 |
| 持久结果与交付 | 零新官网 Result、释放或业务清理。 | 零新官网 Result、释放或业务清理。 | 原 Authority、③和④核 E12/E16、原 Result、交还、一次释放和资源清理。预检 TaskSpace 和租约的释放只计预检清理。 |

### R16 固定候选与现场待证（2026-12-03）

R16 原件共 126,250 字节、412 行，严格 UTF-8，37 个 Markdown 链接的相对文件均存在。SHA-256 `efc1bda386b748b1c354b83f1f3cce00b28e8ddb65e369c3a318fb03ba6b4197`。同一原件送四位独立角色，未冻结。R16 保留两条精确拟稿正文，并固定官网 A 的原实际提交模板、唯一变量和完整预期 V2 围栏。[R16 原件](../evidence/r16-review-candidate-20261203.zh-CN.md) · [同版六段表](../evidence/r16-review-candidate-20261203.zh-CN.md#六段执行表)

| 独立角色 | 得分与扣分 | R17 处置 |
|---|---|---|
| 产品 · Ampere | **93**。手动点击到读回期间重复操作 −2，入账前诊断定位及期限 −2，打开动作已发但未证的可见反馈 −2，正文到期后状态期限 −1。 | 首次可信点击同步挡重复，使用原提交和原窗查询该轮短期安全诊断，显示待确认且禁止二次激活，安全状态单列真实截止。 |
| Browser/Controller 架构 · Kepler | **91**。跨库结账缺明文清理前的冻结证明及已释放复用槽验证 −3，创建 ACK 丢失缺唯一 B 关联 −2，Host 在线但 Broker 未接手时不能封单键 −2，两类 ACK 缺裁决表 −2。 | 机器结账证明随原 Authority 接纳持久化，原 journal 继续确认释放，原创建调用携带既有 bootstrap 标记，在线 Host 也按单一接纳键封旧项，按两类 ACK 的原凭证和顺序裁决。 |
| 信任与授权 · Gibbs | **90**。权威 provider 当前轮证明未持续覆盖审批和接纳 −4，常规 MV3 回收与撤权未知的恢复条件 −3，截止后暂停期已证仍可见的裁决 −2，120 秒可信起算 −1。 | 只有权威比较或可验证排他承诺覆盖实际关键点才推进，使用耐久撤权检查点和独立的新请求授权，分别裁决服务端、暂停间画面和首帧，由可信点击时刻保守计算启动截止。 |
| Ego UI 验收 · Popper | **92**。实际送达撤权无画面判据 −3，迟到事件的 CFT/Ego 证据缺适用约束 −2，停止观察和清理顺序冲突 −2，收回后的实际焦点和可访问树 −1。 | 分测正常投递和丢通知，按原失效到达／清除提交／呈现帧闭合。迟到须同环境同来源调用与校时。按业务对账、清理终态、末序号、解绑的顺序完成，收回后实读 AX 焦点和树。 |

当前 `main` HEAD 为 `597ea8b76`，43119/43120 仍由原 watcher PID 91575 监听。磁盘 `dist/development` revision 为 `3fae073200cfeee8b0819a92bd745389df07d7ee45a48b24466c0ccb8e5853f5`。待④把同一现场的侧栏、Worker、A/B Content 实际运行 revision 和任务安装六元组读回。原 Authority 定向通过 4 项，其中 A 在 B 创建后、首导航前被判失效的夹具，读回了原 Run 失败 Result、零首导航、一次关闭与释放。Web Flow 的四组 Node 检查通过 179 项。现场与夹具各凭实际环境登记。[Authority 定向回归](../../../tests/framework/k3-controller-authority.test.mjs) · [Web Flow 定向回归](../tests/diagnostic-ledger.test.mjs)

原生现场仍停在原任务目录的同包确认。④读回的 Task 0.2.3 是 generation 5，原诊断为 `E_BUILTIN_VERSION_UNAVAILABLE`，原同包页及用户空间保留。官网和公网对照最近一次都在 Ego 导航时报代理连接错误，登录状态未知。原固定 Worker 当前使用 DOM 重新读取原轮、围栏和原 user ID。官网还缺可信 provider 的唯一提交与分支代次、终结 assistant 收据，可信侧栏审批端口仍未接。④负责同包确认后读回和 Ego 连通，原 provider owner 与②负责生产输入，原可信侧栏 owner 负责一次批准手势。两条新官网的原 Request／Run／Result、一次释放和业务清理均未取得。[④ 去敏同包审阅](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-review-2.0.7.json) · [原 Worker 现行读取](../../../src/native-agent/workspace-chatgpt.js#L28)

### ② 固定 Worker 接收与诊断接线（2026-12-03）

- 固定 Content 把合格回复交给 Worker。Worker 核对 Chrome 的实际顶层 tab、document、消息发送者和网站许可，再读取 Web Flow 的现有注册与启用状态。Task 按精确 taskId 查安装主键及该版本的 Available 记录，复验固定发行身份、安装代次、目标 origin 和参数。已供应候选、本机安装及本次执行批准各自独立。目录里但未安装、停用或发生身份冲突时，原入口返回具体拒绝原因。
- 事件日志复用 `diagnostic-read` 和 `diagnostic-verify` 的原来源围栏。Worker 补充 `parse`、`registration`、`match`、`dispatch`。`match:confirmed` 投影已核验的 `taskId`、`taskVersion`，后续准入被拒且未生成 Request 时也可读到匹配结果。派发的 `armed` 证明账本就绪及 RunHost 唤起调用已返回。运行、结果、回调和释放从原 Ledger、Run 与 Durable Result 对账。回执只投影有证据的关联身份、状态和受限原因码。
- ③ 模拟预览走原 `WEB_TASK_PROTOCOL` 的 `diagnostic-simulate`，入参只有 `input` 字符串，可粘贴 JSON 或单一 `opendesk-task` 围栏。Worker 核对原可信 Side Panel 与 Developer 构建资格后返回 `{ok:true,data:{source:"simulation",stages,match?}}`。阶段为 `parse` 和 `match`，每项提供 `stage`、`status` 和可选 `code`。匹配成功只显示 `taskId`、`version`。模拟复用线上解析及匹配，在只读安装事务内核验。
- 新启动 ACK 丢失时，原 offscreen RunHost 只能凭自己已领取的 V2 Request 从原 Authority 回查。已存在的 Run 进入原停止与释放路径。任务源码无重复执行，历史 UNKNOWN 使用原记录对账。
- ② 定向 Node 回归 338 项通过，覆盖无侧栏接收、审核安装版本匹配、来源及审批拒绝、同次 Request／Run／Result、`returnMode:none`、只读模拟和 ACK 丢失零重放。`npm run check` 通过；本轮的新源码还需由④验证在实际开发扩展中的加载和官网操作。

### ④ Ego 实载预检与原请求对账（2026-12-03）

- **12:41 北京时间只读复核。** 空间 16 原窗口 1114147058、目录标签 1114147059 和同一原生侧栏文档均读回，目录为 Chrome 选中标签，窗口当时无前台焦点。审阅卡仍选中 0.2.3，generation 5。Worker 和原生调试侧栏的已应用 revision 仍是 `b6637171c1839c46c8808dfb1fb955eda33f612047cf3c2e6527c5521be1dc74`；唯一 writer PID 91575 的固定 `dist/development` 磁盘标记已推进至 `3fae073200cfeee8b0819a92bd745389df07d7ee45a48b24466c0ccb8e5853f5`。Worker 返回等待全部工具页连接开发服务。Ego 临时标签上的官网和公网对照均为 `ERR_PROXY_CONNECTION_FAILED`，未到登录页面。同机原 7897 代理对两站均返回 HTTP 200。[只读复核与释放回执](../../../artifacts/webflow-ego-acceptance-20261203/space-16-recheck-and-release-20261203.json)
- **12:45 北京时间同包恢复。** 核验具体用户授权、原窗口标签、运行时、六元组和空槽后，从原任务目录点击一次「确认更新安装」。同一安装、固定 0.2.3 的 Manifest 和源码、`https://chatgpt.com`、`page.automation` 和零额外网络 origin 保持原样，generation 5 → 6。目录反馈「已更新」，按钮为「已安装」，原生 `diagnostics.snapshot` 的 Web Flow、Base Runtime、Task 均就绪。该 Task 的历史 Request/Run/Result 计数仍为 18/19/19，旧请求仍 `revoked`。临时标签已关，原目录留在空间 16 并交还用户，原生 UI 租约已释放。官网连通、R12 同版运行映射及 E01W/E03/E11 无暂停回环仍待证。[同包确认前记录](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-attempt-2.0.7.json) · [原生确认后读回](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-rebind-readback-2.0.7.json)

- **R12 同包恢复预检。** 仍为 GrayDove Developer 2.0.7、同扩展 ID 和唯一 writer PID 91575。Worker、扩展内标记、原生侧栏调试输出 DOM 一致读到 revision `b6637171c1839c46c8808dfb1fb955eda33f612047cf3c2e6527c5521be1dc74`。该调试输出未展开。R12 原件哈希匹配，上述 revision 与 R12 的运行映射和 E01W/E03/E11 无暂停回环仍待证。
- **恢复入口已就绪。** 正式任务目录的内置 0.2.3 已按当前内置运行时显示 Available，旧实载安装仍为 generation 5，`diagnostics.snapshot` 停在 `taskCapability / E_BUILTIN_VERSION_UNAVAILABLE`。原 Manifest 与源码哈希一致，范围仍为 `https://chatgpt.com` 和 `page.automation`，无额外网络 origin，Chrome 已有该站点授权。原 Run／预览槽空，同任务未释放 Run 与待处理入口请求均为零。目录已选中精确版本并保留「确认更新安装」停点，待用户明确授权同包持久确认。旧请求仍为 `revoked`，未产生新 Request、Run、Result 或发送。[去敏回执](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-review-2.0.7.json) · [审阅截图](../../../artifacts/webflow-ego-acceptance-20261203/task-same-package-review-2.0.7.png)
- **Ego 路由对照。** 同一轮 Ego 两站仍在导航时报 `ERR_PROXY_CONNECTION_FAILED`，未到登录页。同机既有回环代理 7897 由 `verge-mih` 持有，命令行经该代理对两站均取到 HTTP 200。Ego 路由待其 owner 恢复，Task 同包确认与浏览器连通可分别核对。

- **2.0.7 只读复查。** GrayDove Developer 实载 2.0.7，ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，加载本仓库 `dist/development`。唯一 `node scripts/dev.mjs`（PID 91575）持有开发服务 43119 和输出守卫 43120，与锁一致。Worker 已连接，revision `349c8c7ae817f50e818c87c129f6d292164aed7d71683bcc17dd2afde6d9f86a` 与服务及磁盘标记一致。自有普通窗口的原生 `SIDE_PANEL` 文档归属已核对，侧栏「本地开发服务」的已应用 revision 未读到。R11 原件 SHA-256 已复核，同版运行映射及 E01W/E11 无暂停回环待证。
- **最早停点。** 原生 `diagnostics.snapshot` 读回 Web Flow 1.0.0、Base Runtime `ready`。安装六元组显示已启用的 `chatgpt.conversation.create` 0.2.3、generation 5，原生 Task 就绪检查返回 `E_BUILTIN_VERSION_UNAVAILABLE`，整体 `not-ready`。Browser/Task Authority 或内置目录 owner 联同①核对该错误。同一 Ego TaskSpace 的 `chatgpt.com` 和 `example.com` 均返回 `ERR_PROXY_CONNECTION_FAILED`，登录态未知，待 Ego/网络 owner 恢复。此次未产生新 Request、Run、Result、业务 B、批准或发送。已结束专用 TaskSpace 并释放原生 UI 租约。[去敏只读回执](../../../artifacts/webflow-ego-acceptance-20261203/read-only-preflight-2.0.7.json)

- **此前 2.0.6 预检。** Ego 自有 TaskSpace 读回同一扩展 ID 和本仓库 `dist/development`。原生 `SIDE_PANEL` 以唯一文档和上下文内 `windows.getCurrent()` 绑定到本任务窗口。调试 UI 已应用 revision `7749859d0274508af43d129c49d9809c472bf8cd8b6fd68bbf4081a65e834813`，与 Worker 端口及磁盘标记一致，当时服务端口连接被拒绝。原生侧栏读回 Web Flow 1.0.0、「我的」ChatGPT Task 参数运行入口及目录中的 0.2.3 安装状态。
- **旧请求已按原身份只读对账。** `9631f561…61b4` → `8a1ed67c…056e` → `1d84c472…e6ac`。12 月 1 日原账本显示请求已批准并持久准入，启动一次 Run 并建立 B。此次读回仍为唯一同身份 Run 和同一失败 Result。B 建立命令一次，读取编辑器后 `locatorAction(fill)` 派发一次并进入 `effect_unknown`，原错误为 `E_EFFECT_UNKNOWN / No tab with id`。日志内其余 Locator 动作为零，无 Send 命令或发送回执。Run 已释放，Request 投影现为 `revoked`，无已验证的交付。B 失联原因和 fill 的实际副作用仍未知。零重放。[去敏对账](../../../artifacts/webflow-ego-acceptance-20261203/old-request-reconciliation.json)

| 本轮检查 | 当前结果 |
|---|---|
| 独立 Task `send:false` | ① 的 Ego 自有夹具通过。④ 已恢复实载 Task 就绪；Ego 官网连通、同版运行及 E01W/E03/E11 无暂停回环回执仍待取证。具备前提后，从用户创建的独立普通调试窗非 ChatGPT 页在「我的」运行一次，核对原 B 空读和首写、逐字草稿、零 Send、同次回执、交还／释放和清理。 |
| Developer 模拟与可执行夹具 | ③ 的 Ego 独立 UI 夹具与 Node 授权执行夹具通过，详见下方。合流候选的原生入口、模拟 RPC 及可执行夹具的一次 Run 待实测。 |
| 官网 A→B→Durable Result | 官网和公网对照的主文档均停在 Ego 代理连接，未到登录检查。等官网连通、核实登录与同版条件，并取得当次动作的明确授权。若当前仅提供持续授权，停在原待审。`returnMode:none` 的官网零回填待实测。 |

- **① 独立 Task 夹具证据。** Ego 自有夹具用原 Task 0.2.3 和 Controller Worker。`send:false` 的 B 逐字保留空行、首尾空格与标记，零次提交，A 的地址与草稿保持原样（Run `19198ed5…b6b0` → Result `f525dddd…d874`）。`send:true` 对自有页面提交一次，页面完整两段回答与同次 Durable Result 逐字相符（Run `77d91860…52b6` → Result `3663dd07…a3cb`）。两个 Run 均已释放。夹具以适配器提供窗口、标签与文档身份和本地授权，原生窗口归属与焦点仍待实载取证。[脚本回执](../../../task-packs/chatgpt.conversation.create/README.md#复跑本机夹具)
- **③ Developer 夹具证据。** Ego 独立 320px 夹具验证「事件日志／模拟事件」、Tab／Enter／Escape、关闭后重开查询。六次模拟预览的 Run 与发送均为零，Standard 保留原三页且不显示两处诊断入口。Node 离线夹具复用原注册及批准、RunHost 和 Controller Worker，读回一次 Request → Run → Durable Result（`854431a3…02d2` → `b3965b4b…aac5` → `3d80a002…0b78`），`completed / not-required / released`，零外部调用和发送。两项回执分别来自 [Ego UI 夹具](../tests/webflow-diagnostics-ego.js) 和 [Controller 离线夹具](../tests/diagnostic-controller-fixture.test.mjs)。④ 待从合流实载的常规原生侧栏核对 Developer UI、可信 RPC 和真实 A → B → Result。

去敏截图见[已安装 Task](../../../artifacts/webflow-ego-acceptance-20261203/task-installed.png)和[Ego 代理错误对照](../../../artifacts/webflow-ego-acceptance-20261203/ego-proxy-control.png)。当前证据供 PRD 和执行链评审使用。后续等评审通过、唯一 writer 与候选实载核验完成、Ego 官网连通后，按冻结后的链路继续。production、全矩阵、性能、旧回填复验及产品实测评分仍延期。

### 诊断定向复跑

**同状态预览对照（2026-12-03）。** 唯一视觉基准为 [Web Flow 交互预览](../preview/index.html)，SHA-256 `ce459d9ef14d909f59a72855f9f434f4145212beba68e576cdce0228b0c0913d`。Developer 主导航保留「概览／脚本／记录／诊断」、2px 直线选中态和箭头、Tab、Shift+Tab 的焦点关系。诊断在同页顺排首屏结论与下一步、场景运行链路、待评审的运行规则、事件日志。刷新和原运行入口由状态或相关区块提供。按用户随后对同一页面的调整，协议模拟输入与固定样例运行放在独立预览测试。Standard 在实际侧栏验证原三页及「运行与授权」。往返前三页核对选择、滚动及运行面板的未保存草稿。

320px、380px 分别对照同一实载 Developer 候选的空态、有数据首屏、展开时间线或日志后的滚动位置以及操作后状态。逐对打开截图，核对按钮、内容、顺序、间距、层级、可见性与折行。独立预览验证合法围栏、填入示例、编辑、提交、固定 Run／Result 和清理。实载验证真实拒绝、待批、原请求、日志搜索／筛选／展开、系统复制、下载读回与原审批回焦。实载日志只读并自然淘汰，所有取证标明实际观察范围。按 [同候选评分量表](../preview/runtime-review-rubric.md) 独立实评至少 95 分。证据归档 [本轮目录](../../../artifacts/webflow-preview-parity-20261203/)。

**原生修订候选 4ece9a03（2026-12-03）。** 两宽空态的「查看事件日志」可用 Enter 进入并聚焦日志标题。诊断正文独立滚动，保留 Web Flow 页头及四页签。待批首屏三列事实、日志搜索与筛选可见。查询回执在状态卡下按需出现，可信审批及返回保留原 Request 与焦点。待批、未知入口、坏 JSON、固定入口存在但未安装、丢 ACK 均有原生回执。验收夹具中未批准执行。开发服务已连接，Developer revision、扩展 ID、Standard 原生入口、逐对视觉判定及原始操作回执见[候选证据索引](../../../artifacts/webflow-preview-parity-20261203/pairs-4ece9a03/README.md)。R7 原可信「仅本次」仍待原 owner 接线，批准后的拟稿与结算待复跑。

**核心截图验收（2026-12-03）。** 从「扩展 → Web Flow → 诊断」打开默认「事件日志」。320px 和 380px 的完整 Side Panel 首屏须同时看见可信接收、实际匹配的已安装脚本 ID／版本（如已匹配）、最早停止或未确认阶段，以及可用的下一步。待审批显示审批／派发状态和「查询原请求」，批准前核实零 Run、零 Result、零 B。拒绝例显示最早可证原因、下游审批／派发的观测状态和适用入口。两种状态均核对可见键盘焦点、长原因折行和横向溢出。

**同候选验收结果。** 十种状态在 320px、380px 各完成一对截图并复核。两宽实载通过搜索、筛选、展开、系统剪贴板、JSON 下载、原 Request 查询和原审批 Escape 回焦。Standard 使用同轮独立静态开发构建验证原三页和「运行与授权」。三位独立评审实得 95、97、98 分。原生回归覆盖前三页往返和未保存授权草稿，历史版本切换与已有手动记录仍未测。拒绝态筛选和 320px 原审批按钮在首屏底边，滚动可达。R7 单次入口仍待可信审批 owner 接通，原请求保持待批。[逐对判定及操作回执](../../../artifacts/webflow-preview-parity-20261203/pairs-4ece9a03/README.md) · [评分与扣分](../../../artifacts/webflow-preview-parity-20261203/pairs-4ece9a03/independent-review.md)

从待审批首屏查询原 Request，再进入原可信审批。对自有 A／B 回环只批准一次，保留待批、原审批及完成后同一 Request／Run／持久 Result 的完整侧栏截图，并读回服务端结算和释放状态。在 380px 的原「运行与授权」填写专用未保存参数，从「当前任务」经诊断往返并重开抽屉，滚动到实际字段截图，逐字核对输入、往返和重开三个状态及业务计数。开发 revision、扩展 ID、窗口和原生侧栏文档、截图 SHA-256 与行为回执均写入本节证据索引。

**本轮目标与写入范围（2026-12-03）。** 从「扩展 → Web Flow → 诊断」进入可信诊断，在首屏确认事件接收、实际匹配、最早停止及下一步，并从同一原请求查询运行和持久结果。改动限于 Web Flow 可信组件、脱敏诊断投影、固定 V2 匹配与确认入口的错误传递、对应源码锁及本执行计划。沿用原安装与 Task Authority、Ledger、RunHost 及持久记录。Standard 保留概览、脚本、记录和原「运行与授权」。Worker 模拟仍要求原生侧栏身份和 Developer。[可信侧栏入口](../trusted/AutoSettings.tsx) · [Worker 校验](../../../src/page-events/web-task-ingress.js)

| 原编号 | 本轮复跑动作 | 通过条件与证据 |
|---|---|---|
| E04 | 核对本地开发服务已应用 revision 和安装身份。从真实「扩展 → Web Flow → 诊断」「运行与授权」往返。分别在 320px、380px 输入长 JSON，测试 Tab、Shift+Tab、Enter、Escape、入口回焦，再对照 Standard。 | 全宿主无横向溢出，长 JSON 和错误可读，动作可达，原抽屉及业务草稿完好。关闭诊断清空模拟输入。保存完整宿主截图、焦点及尺寸读数，注明开发实载或组件夹具。 |
| E05、E06 | 逐例预览合法围栏、裸 JSON、坏 JSON、未知脚本、已知未装、同版本绑定歧义和匹配未知。当前安装无法验证的样本单独读回原错误。 | 显示模拟来源、接收/解析/匹配、实际版本或具体停止原因。比较调用前后 Request、Run、标签、授权和发送计数，差量均为零。已知未装、歧义通过隔离安装或夹具构造。 |
| E07、E08、E09 | 在受控原 Gate 走待审批、原授权和派发，保持同一 Request 查询；分别复跑 ACK 丢失。E01/E02 另用固定 Task 夹具核对拟稿和单次发送。 | 待批零 Run、零 B；受控批准恰好一条原 R/U/S，核对持久结果、重开对账和释放。独立拟稿要求 B 逐字相符、A 不变、发送为零；独立单次发送核对完整回复与同 Run 的持久结果。 |
| E13–E16 | 在原请求上对照授权变化、重复、ACK 丢失和 UNKNOWN。用事件日志筛选阶段、得到空态、复制并粘贴回执，下载后重新打开 JSON；核对失权后的可见字段。 | 原请求身份不变，零重复派发。导出只包含权限内脱敏字段，并可核对原 Result。当前合同仅有只读诊断与自然淘汰，清理及其确认/取消不适用。已有历史仅在现行权限内读取。[旧请求只读回执](../../../artifacts/webflow-ego-acceptance-20261203/old-request-reconciliation.json) |
| E10–E12 | 仅在相关语义冻结、环境可用且本次官网动作获授权后，从全新官网 A 复跑。 | 侧栏关闭仍接收，待审批时零 Run、零 B，之后逐一核对同一 R/U/S。官网回执单独记录。 |

**离线成功与只读对账。** 在仓库根目录运行下列测试。首个用例在自有 A 夹具读到固定 V2 候选，经原可信批准与原页面 ready 派发。批准前零 Run、零 B。批准后同一 Request 恰好一个 Run、一个 B、一次精确拟稿、一个 Durable Result，结算为 `completed / not-required / released`。夹具禁止站点发送和外部调用。末两组用例覆盖模拟、诊断读取和 ACK 丢失，核对原 Request／Run／Result 保持一致，未知副作用保留 UNKNOWN，零新增业务记录或发送。

~~~sh
node --test projects/webflow/tests/diagnostic-controller-fixture.test.mjs \
  projects/webflow/tests/auto-settings-ui.test.mjs \
  projects/webflow/tests/trigger-diagnostics.test.mjs \
  projects/webflow/tests/chatgpt-background-ingress.test.mjs
~~~

**Ego 组件步骤。** 在仓库根目录运行 `node projects/webflow/tests/auto-trigger-ui-server.mjs --diagnostics`，记录输出的回环 URL。在本任务 Ego TaskSpace 的 p1 运行 [诊断驱动](../tests/webflow-diagnostics-ego.js)，管道输入前声明 `EGO_TEST_SPACE` 为该空间 ID、`EGO_TEST_BASE` 为回环 URL。可选 `EGO_TEST_EVIDENCE` 指向已有截图及下载目录。打开「事件日志」，读回 `fixture-request-001`、`fixture-run-001`、`fixture-result-001`，回调显示 UNKNOWN，释放显示未观测。切换「模拟事件」，合法围栏和裸 JSON 显示 `chatgpt.conversation.create@0.2.3`，坏 JSON 为 `E_BRIDGE_FORMAT`，未知 taskId 为 `E_WEBFLOW_TARGET_UNBOUND`，已知未装为 `E_TASK_NOT_INSTALLED`，歧义为 `E_WEBFLOW_TARGET_AMBIGUOUS`，读回不确定为 `E_WEB_TASK_UNKNOWN`。七次预览的 Request、Run、标签、授权和发送增量均为零。Tab 到输入与预览，Enter 执行预览，Escape 返回入口。重开后查询同一原请求，Standard 保留概览、脚本、记录及原运行授权入口。

以下示例中的空间 ID 和端口替换为本次实际值。

~~~sh
{
  printf '%s\n' 'const EGO_TEST_SPACE = 5;' 'const EGO_TEST_BASE = "http://127.0.0.1:56888";'
  cat projects/webflow/tests/webflow-diagnostics-ego.js
} | ego-browser nodejs
~~~

**真实拒绝与未知的读回。** 自有夹具准备一个最早失败在匹配的候选。事件日志应显示原解析成功、匹配拒绝及受限原因，后续批准和派发无执行证据。再用已有 UNKNOWN 请求验证回读，只查原 Request，核对最早缺证的命令、后续未观测阶段及原 Run／Result。对两种情况分别核对刷新和重开前后的计数。对应用户操作结束后，键盘焦点回到实际进入诊断的控件。

**合流实载取证。** 评审冻结后，以唯一 Watcher 的输出核对 `dist/development`、实际扩展 ID、Developer／Standard、调试应用 revision 和已审 Task 安装身份。打开原生侧栏「扩展 → Web Flow」，复查两个诊断视图、上述输入和键盘返回。记录模拟前后的真实 Request、Run、B 和发送计数，四项差量均为零。已知未装只在测试安装环境中构造。另由冻结合同指定的自有夹具经原页面提交和可信批准触发一次，记录批准前后差量、同一 Request／Run／Result、结果交付、资源释放与最早失败原因。刷新或重开时，用「查询原请求」读回原身份。历史 UNKNOWN 仅依现有权限查询，保留失败原因及未知效果。官网连通且授权语义放行时，在全新自有 A 用带唯一标记的自然语言发起，核对 B 单次提交、固定回复、持久结果和 `returnMode:none` 的 A 零写入。行为断言通过后截取去敏诊断及持久结果，记录同一 revision 与差量回执。

**本轮实测回执（2026-12-03）。** Developer 2.0.7 的原生侧栏读回已应用 revision，并通过可信 Worker 验证了合法围栏、坏 JSON、未知脚本及已知脚本对照。合法围栏解析通过，ChatGPT 和 Google 两项安装匹配均返回运行时版本过期，界面给出原任务目录的恢复路径。320px、380px 无横向溢出，标签数维持 3。最终候选的原生预览使用绑定侧栏内的 DOM 驱动；完整键盘和截图证据来自 Ego 组件宿主。实载成功匹配、其余计数及真实原请求 UI 待测。[开发候选指纹](../../../artifacts/webflow-diagnostics-01a237ff/candidate.json) · [原生预览回执](../../../artifacts/webflow-diagnostics-01a237ff/native-preview-final.json)

- Ego 组件七项预览通过，含五类零差量、原请求、筛选、空态、Standard 和脱敏下载；复制粘贴通过隔离剪贴板边界核对，系统剪贴板待测。[组件回执](../../../artifacts/webflow-diagnostics-01a237ff/ego-fixture.json) · [320px 拒绝截图](../../../artifacts/webflow-diagnostics-01a237ff/fixture-error-320.png) · [380px 原请求截图](../../../artifacts/webflow-diagnostics-01a237ff/fixture-result-380.png) · [复制回执](../../../artifacts/webflow-diagnostics-01a237ff/fixture-copy.json)
- 定向 Node 187 项通过，受控链在待批时零 Run、零 B，批准后原 R/U/S 唯一且完成释放。独立 Ego Task 夹具确认零发送拟稿和单次发送；Chrome 原生独立任务窗口归属、官网新请求和回调冻结条件仍待证。[Node 回执](../../../artifacts/webflow-diagnostics-01a237ff/node-final.tap) · [独立 Task 回执](../../../artifacts/webflow-diagnostics-01a237ff/ego-task.json)

**同一开发候选的隔离原生复跑。** 复用已有 CFT 155 专项回环，在独享临时 Profile 从真实侧栏打开 Web Flow。保持日常扩展目录与 ID，逐文件核对已载候选与 watcher 指纹。两处外部对照均报告 DNS 拒绝；官网发送为零。安装前原匹配器报告已知未装。经原任务目录审阅安装 0.2.3 后，合法围栏和裸 JSON 均显示实际安装匹配，坏 JSON 和未知脚本显示各自停止点。五次预览前后的 Request、Run、Result、命令日记、标签、授权及回环发送基线一致。320px、380px 无溢出，Escape 回到「诊断」。[隔离原生复跑脚本](../../../artifacts/webflow-diagnostics-01a237ff/native-isolated.mjs) · [安装前预览](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-current/previews-not-installed.json) · [安装后预览](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-current/previews-installed.json) · [原生 320px 匹配截图](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-current/diagnostic-legal-fence.png)

隔离回环在关闭侧栏后用自有 A 建立一条待审 Request，批准前零 Run、零 B，沿现行可信审批执行一次回环 B 发送。原生诊断以原 Request `86f8ef96…2015` 查到 Run `f22749ec…03c3` 与 Result `a70d959f…8073`。持久终态为 `completed / verified / not-required / released`。此回执沿用当前实现的精确授权，R7 单次许可、窗口归属和官网动作沿冻结条件复验。[原请求截图](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-current/diagnostic-original-request-380.png) · [实际审批、执行和结算回执](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-current/receipt.json)

「我的」用同一个候选在另一独享临时 Profile 单独复跑，从非 ChatGPT 启动页在原已安装任务卡选择 ChatGPT 0.2.3，经「参数与运行 → JSON → 运行任务」提交一次 `send:false`。原 Run `e46e95b0…6703`、原 Result `72604bf5…d6a4` 和 B 顶层文档同次关联。B 逐字读回空行、空格和标记，零发送，A URL 和草稿保持原值，原 Run 已释放。[原生拟稿回执](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-my-draft-v5/manual-receipt.json) · [参数面板](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-my-draft-v5/my-run-before.png) · [B 草稿](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-my-draft-v5/my-b-draft.png)

同一开发候选补测 E04 的原生侧栏键盘路径。320px 和 380px 的宿主均无横向溢出；Shift+Tab、Tab 和 Enter 到达诊断操作，焦点样式可见，Escape 返回真实入口。从「运行与授权」填写未保存参数，经「当前任务 → 查看事件与诊断」往返并重开抽屉，读回草稿逐字一致；关闭诊断后重开，模拟输入为空。Request、Run、Result、授权、标签及回环发送基线保持一致。Standard 由 Ego 组件及 Worker 门禁覆盖，复制粘贴由隔离剪贴板覆盖。原生复跑在已连接的日常开发目录用独享 CFT 155 Profile，在现有 UI 锁持有期间运行以下命令。[E04 回执](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-e04-final/previews-installed.json) · [320px 完整侧栏](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-e04-final/diagnostic-legal-fence.png) · [380px 原授权抽屉](../../../artifacts/webflow-diagnostics-01a237ff/isolated-cft-e04-final/original-authorization-draft-380.png)

~~~sh
WEBFLOW_NATIVE_ONLY_PREVIEW=1 WEBFLOW_NATIVE_KEYBOARD=1 node artifacts/webflow-diagnostics-01a237ff/native-isolated.mjs dist/development
~~~

#### 核心截图实测回执（2026-12-03）

**运行身份。** 上述历史回执保留。现有 main 的日常 `dist/development` 先以原 revision `e13a2e0df0cb…` 实载复现拒绝首屏缺少下游读数和下一步。本轮增补 Web Flow 可信诊断展示、对应源码锁和定向测试。确认原 watcher 已退出且输出守卫空闲后，从原开发入口恢复唯一 watcher（PID 91575）。新实测为 GrayDove Developer 2.0.7、Web Flow 1.0.1、扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、revision `349c8c7ae817f50e818c87c129f6d292164aed7d71683bcc17dd2afde6d9f86a`。独享 CFT 155.0.8059.39 读回 Worker 应用版本、WXT 连接与 162 项产物 SHA。用原生 `SIDE_PANEL` 文档和 `windows.getCurrent()` 核对窗口。证据索引收录 13 张完整侧栏截图的尺寸及 SHA-256。[本轮索引](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/candidate.json) · [历史索引](../../../artifacts/webflow-diagnostics-01a237ff/candidate.json)

- **待批准首屏。** 320px／380px 均可读「可信入口已接收」、实际已审查安装的 `chatgpt.conversation.create@0.2.3`、任务批准待确认和实际派发尚未执行。「查询原请求」有可见焦点，按 Enter 查到同一 Request。批准前为 1 Request、零 Run、零 Result、零 B、零 B 发送。两档无横向溢出。[320px](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/event-pending-320.png) · [380px](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/event-pending-380.png) · [首屏读数](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/event-pending-readings.json)
- **拒绝首屏。** 自有 A 的实事件成功解析，最早在脚本匹配被拒绝，原因 `E_WEBFLOW_TARGET_UNBOUND`。两档的长原因均折成两行，无横向溢出。审批、派发显示未观测，焦点可达的「在模拟中检查脚本 ID」打开空的模拟输入。Request、Run、Result、B 和 B 发送均为零。[320px](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/reject-b22e38e6/event-rejected-320.png) · [380px](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/reject-b22e38e6/event-rejected-380.png) · [阶段与零副作用回执](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/reject-b22e38e6/event-receipt.json)
- **原 Request 和持久结算。** 从待批对账点「前往原审批」，经原可信手势批准一次。Request `8c6344bd…2635` → Run `1f96e486…e619` → Result `e24af8a2…2da5`；一条原来源记录、一个 B 顶层文档、自有回环单次 B 发送、回复 SHA 与 Durable Result 一致。状态为已完成、持久化已核实、无需回填、释放一次。A 零追加发送，官网发送为零。审批后草稿定位这一驱动步骤未展开原表单折叠区，先保留成功的执行回执，草稿改用同 revision 的另一独享实例补测。[原请求待批](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/original-pending-request-380.png) · [原可信审阅](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/original-trusted-approval-380.png) · [完成后原请求](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/diagnostic-original-request-380.png) · [原始回执](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/diagnostics.json)
- **380px 未保存草稿。** 在原「运行与授权 → 任务授权」选择 ChatGPT 0.2.3 并输入专用参数，经「当前任务 → 查看事件与诊断」往返，关闭并重开原抽屉，再滚动到实际参数字段。输入、往返、重开逐字及 SHA 一致，授权和业务计数不变。驱动定向写入字段并读回，未调用系统剪贴板。[实际字段截图](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/draft-4aacddf5/authorization-reopened-draft-380.png) · [草稿读数](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/draft-4aacddf5/draft-readback.json)
- **定向回归及延期项。** 同新 revision 的五例原生模拟均无副作用，Web Flow UI／诊断投影 Node 79 项通过。Standard、筛选、空态、下载和隔离复制粘贴沿用前述证据。系统剪贴板、官网新请求、R7 单次许可／窗口归属／正式回调、正式验收、全量矩阵和独立评分仍待验证，旧 UNKNOWN 仍按原只读回执。[合法围栏](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/diagnostic-legal-fence.png) · [坏 JSON](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/pending-d90a5110/diagnostic-bad-json.png) · [定向 Node 回执](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/node-final.tap) · [本轮复跑驱动](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/native-first-screen.mjs)

#### 现有 main 的实载验收续跑（2026-12-03）

**候选与隔离。** 本轮在 main `d17e4fdcd` 核实已落地交互。离线预览与冻结 R8 SHA-256 均为 `ce459d9ef14d909f59a72855f9f434f4145212beba68e576cdce0228b0c0913d`。现有 watcher PID `44095` 监听 43119／43120，固定目录 `dist/development`。独享临时 Profile 中，Chrome for Testing `155.0.8059.39` 的原生「调试 → 本地开发服务」显示 GrayDove Developer `2.0.7` 已连接，扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，侧栏与 Worker 均应用 revision `2d0c5bda62180c0557a60c838734097480f684e2b3ac0a1d16078f1a4f1e0924`。HMR WebSocket 已打开，产物始末校验一致。经原目录审阅安装了 `chatgpt.conversation.create@0.2.3` 并读回安装指纹。Ego TaskSpace 19 可到扩展标签页，未取得自有原生 SIDE_PANEL 绑定，官网报告 `ERR_PROXY_CONNECTION_FAILED`。空间已释放，共享 Profile 的 Task 状态未重新读回。[离线回执](../../../artifacts/webflow-offline-01a2379e/r8/ego.json) · [原生运行身份及安装](../../../artifacts/webflow-native-01a23b06/pending-b46d1444/diagnostics.json)

- **Developer 首屏与位置恢复。** 两档完整原生侧栏均可见可信接收、实际 Task ID／0.2.3 或匹配失败原因、停止阶段及可用下一步。两种状态均无横向溢出，拒绝原因折行。读回 Tab、Shift+Tab、Enter、Escape、回焦、关闭后模拟输入为空，以及授权参数填写、往返、重开后的逐字一致。[待批 320](../../../artifacts/webflow-native-01a23b06/draft-reconciliation-55c55476/event-pending-320.png) · [待批 380](../../../artifacts/webflow-native-01a23b06/draft-reconciliation-55c55476/event-pending-380.png) · [拒绝 320](../../../artifacts/webflow-native-01a23b06/reject-a9dd31a0/event-rejected-320.png) · [拒绝 380](../../../artifacts/webflow-native-01a23b06/reject-a9dd31a0/event-rejected-380.png) · [焦点及草稿](../../../artifacts/webflow-native-01a23b06/pending-b46d1444/previews-installed.json)
- **实载模拟与只读日志。** 合法围栏、裸 JSON、坏 JSON、未知脚本及已知未装实测通过，Request、Run、Result、业务标签、授权、发送差量均为零。阶段筛选及脱敏下载实测通过，下载重读同一 Request 及所选阶段。探针完成后空态显示「观测范围内尚无新轮次」。另一同 revision 实例从原「复制回执」写入 macOS 系统剪贴板，定向粘贴到原生模拟输入框。859 字节与同次下载 JSON 逐字一致，原剪贴板已恢复。歧义、匹配未知及筛选后空结果由原隔离夹具取证。[筛选、空态及下载](../../../artifacts/webflow-native-01a23b06/readonly-log-a1afe040/log-receipt.json) · [系统剪贴板](../../../artifacts/webflow-native-01a23b06/readonly-log-033375db/log-receipt.json) · [歧义／未知](../../../artifacts/webflow-native-01a23b06/matcher-fixture.json) · [筛选后空结果](../../../artifacts/webflow-diagnostics-01a237ff/ego-fixture.json)
- **Standard 原生对照。** 独立静态开发产物确认概览、脚本、记录及「运行与授权」可打开。Web Flow 首页和当前任务均未暴露诊断。GrayDove Standard 2.0.7，实载 ID `ndgminhffhjbclbjpennmieahindalgf`，包 SHA-256 `cba77d106597574dce3410d5ee294034ce4e05eace3f59b562b8d3ff89270aaf`。两种 Edition 的六个关联 bundle 校验各自发布回执，源映射中的 38 个 Web Flow 模块源码逐字节一致。Developer marker 覆盖 bundle 文件，源映射与全量源码清单的发布归属仍未证。[Standard 320](../../../artifacts/webflow-standard-01a23b06/standard-overview-320.png) · [Standard 380](../../../artifacts/webflow-standard-01a23b06/standard-runtime-380.png) · [原生身份及复跑](../../../artifacts/webflow-standard-01a23b06/README.md) · [Edition 源码比较](../../../artifacts/webflow-native-01a23b06/edition-source-receipt.json)
- **单次审批闭环仍待接通。** Developer 自有 `send:false / returnMode:none` 回环可查原 Request `28ad5805-bc68-4c29-822c-2d6e61b820e4` 并打开原审阅，页面只提供「持续批准 · B 拟稿，A 不回填」。审批未提交，读回 1 Request、0 Run、0 Result、0 B、0 授权差量。等 R7 可信审批 owner 将已有的原 Request 单次拟稿许可及定向交接接入真实审批后，使用全新自有 A 复跑同一 Request／Run／Result、逐字草稿、零发送、释放及重开对账。定向 Node 检查通过 23 项，含丢 ACK、原身份与禁止重派。旧 UNKNOWN 按原记录只读对账。Developer 同 revision 的独立「我的 → 运行任务」验证了 B 拟稿逐字一致、A 不变、零发送、持久 Result、一次释放。该 Task 链的 Request 为 `ec4198bd-46b5-43a1-a3a9-8500a65197f0`，Run 为 `1bf78276-21e4-4ac2-8bd7-52159e613c85`，Result 为 `d30366fd-76b4-4b7b-aa73-992c1d3ef15f`。[原审批边界](../../../artifacts/webflow-native-01a23b06/readonly-log-a1afe040/approval-boundary-380.png) · [待批原 Request](../../../artifacts/webflow-native-01a23b06/readonly-log-a1afe040/same-request-before-approval-380.png) · [独立 Task 回执](../../../artifacts/webflow-native-01a23b06/pending-1199aaf1/manual-receipt.json) · [ACK 定向检查](../../../artifacts/webflow-native-01a23b06/targeted-fixtures.tap)

**首屏停止阶段修复。** 旧候选的隔离组件复现：原 Request 持有 Controller Run 失败回执时，后续释放失败会把「首个停止阶段」改成「释放」。现有可信诊断按共同阶段顺序比较两条证据，保留更早的 Controller Run 停止阶段。同阶段优先采用原运行回执。新增组件回归先红后绿，五项定向交互通过。只更新本组件的固定来源锁，实测新 blob 只可进入原可信 tool-shell。此混合证据取自组件夹具。[诊断阶段选择](../trusted/Diagnostics.tsx#L220) · [旧候选复现](../../../artifacts/webflow-native-01a23b06/diagnostic-stage-order.json) · [失败回执](../../../artifacts/webflow-native-01a23b06/stage-order-red.tap) · [修复回执](../../../artifacts/webflow-native-01a23b06/stage-order-green.tap)

**修复后实载复跑。** TabDepot CSS 已与其审阅锁一致。原 watcher PID 44095 的增量编译仍读到旧 Web Flow 来源锁。沿已有恢复方式触发原配置重读，配置字节一致。同一 PID 在原端口发布 `b9d235c81ad15370b65ce14c090c13c4322df85bb27538886eda05666a26aa6b`，manifest、tool-shell、Worker 哈希与 marker 相符，产物源映射中的诊断源码与修复文件一致。独享 CFT Profile 从原 `dist/development` 加载同一 Developer 扩展 ID，复跑待批／拒绝首屏各 320px 和 380px、键盘回焦与草稿、五类只读模拟、日志导出和 macOS 系统剪贴板。剪贴板定向粘贴逐字读回 859 字节，原值已恢复，UI 租约已释放。混合失败顺序由上述组件回归覆盖。Standard 对照的原生回执仍对应本节前述静态包。[发布指纹](../../../artifacts/webflow-native-01a23b06/stage-order-published.json) · [原 watcher](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/watcher-restored.log) · [待批 320](../../../artifacts/webflow-native-01a23b06/draft-reconciliation-d35eb0de/event-pending-320.png) · [待批 380](../../../artifacts/webflow-native-01a23b06/draft-reconciliation-d35eb0de/event-pending-380.png) · [拒绝 320](../../../artifacts/webflow-native-01a23b06/reject-1e706fc1/event-rejected-320.png) · [拒绝 380](../../../artifacts/webflow-native-01a23b06/reject-1e706fc1/event-rejected-380.png) · [键盘与模拟](../../../artifacts/webflow-native-01a23b06/pending-2bbd9b65/previews-installed.json) · [日志与系统剪贴板](../../../artifacts/webflow-native-01a23b06/readonly-log-0179764a/log-receipt.json)

**同源码范围的 Standard 原生复跑。** Standard 由当前主工作树冻结快照在独立目录构建，实载扩展 ID `gadfdpbbphfhflocjlmnknckkeljnoof`，包 SHA-256 `66f8933be23651a980097622a69d62cfc4f284e43ff7d105fb508c288991ffec`。在临时 CFT 155 Profile 内，320px 与 380px 均保留概览、脚本、记录和运行与授权，当前任务、任务授权与使用说明可见，诊断节点为零，侧栏无横向溢出。885 条 Standard 构建输入与冻结快照一致。与实载 Developer `b9d235c81ad1…` 的相关 bundle 核对各自发布哈希后，源映射中 763 个共同仓库文件内容一致，含 38 个 Web Flow 文件。另有八个映射仅在 Developer 出现，均归 `src/development/`。Developer marker 覆盖 bundle，源映射与全量构建输入未由该 marker 确认。[原生回执](../../../artifacts/webflow-standard-b9d235c81-01a23b06/native-receipt.json) · [源码比较](../../../artifacts/webflow-standard-b9d235c81-01a23b06/edition-source-receipt.json) · [概览 320](../../../artifacts/webflow-standard-b9d235c81-01a23b06/standard-overview-320.png) · [概览 380](../../../artifacts/webflow-standard-b9d235c81-01a23b06/standard-overview-380.png) · [运行与授权 320](../../../artifacts/webflow-standard-b9d235c81-01a23b06/standard-runtime-320.png) · [运行与授权 380](../../../artifacts/webflow-standard-b9d235c81-01a23b06/standard-runtime-380.png)

**新候选的审批停点。** 全新自有 A 的 `send:false / returnMode:none` Request `a6def9eb-0d26-40a0-bd10-32db4db16ca4` 可查原请求和原审批页，唯一可用动作仍是「持续批准 · B 拟稿，A 不回填」。停在审批前，1 Request、0 Run、0 Result、0 B、授权差量 0。复查确认 Worker ingress 已接收一次交接的 ready 核验。冻结审阅卡、可信签发和定向交接的三项 Ledger 操作仍无产品调用，原侧栏继续通过 Host 调用 `v2-approve-pending`。当前侧栏审批和 Ledger 源文件包含原 owner 的并行变更。恢复条件为原 gate/UI owner 发布单次许可接线到固定开发候选，或明确移交对应写入范围。接通后用另一全新自有 A 复跑，既有 UNKNOWN 和本轮待批记录保留原身份。[新候选审批现场](../../../artifacts/webflow-native-01a23b06/readonly-log-0179764a/approval-boundary-380.png) · [原 Host 审批路由](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L761) · [Worker ready 核验](../../../src/page-events/web-task-ingress.js#L80)

从仓库根目录复跑。系统剪贴板项使用原生 UI 租约，取得租约后给日志驱动设置 `WEBFLOW_PROBE_SYSTEM_CLIPBOARD=1`。原审批探针只进入审批页并记录可用动作。

~~~sh
WEBFLOW_NATIVE_ONLY_PREVIEW=1 WEBFLOW_NATIVE_KEYBOARD=1 node artifacts/webflow-native-01a23b06/native-diagnostics.mjs dist/development
WEBFLOW_FIRST_SCREEN_OBSERVE=1 node artifacts/webflow-native-01a23b06/native-draft-reconciliation.mjs dist/development
WEBFLOW_FIRST_SCREEN_REJECTED=1 node artifacts/webflow-native-01a23b06/native-diagnostics.mjs dist/development
node artifacts/webflow-native-01a23b06/native-readonly-log.mjs dist/development
WEBFLOW_NATIVE_MANUAL_DRAFT=1 node artifacts/webflow-native-01a23b06/native-diagnostics.mjs dist/development
node artifacts/webflow-standard-b9d235c81-01a23b06/native-standard.mjs --hidden
node artifacts/webflow-standard-b9d235c81-01a23b06/check-edition-sources.mjs
node --test --test-name-pattern='earlier authoritative Run|a rejected match exposes|confirmed match|Standard keeps runtime|diagnostic preview discards' projects/webflow/tests/auto-settings-ui.test.mjs
node --test --test-name-pattern='draft-once|lost.*ACK|simulation uses|ambiguous|UNKNOWN' projects/webflow/tests/{diagnostic-controller-fixture,background-task-verification,chatgpt-background-ingress,task-v2-live-ledger,trigger-diagnostics}.test.mjs
~~~

重建 Standard 对照时，在本轮冻结快照 `artifacts/webflow-standard-b9d235c81-01a23b06/source` 内执行 `OPENDESK_OUTPUT_GUARD_PORT=43137 OPENDESK_BROWSER_EDITION=standard OPENDESK_BUILD_EVIDENCE_DIR=../build-evidence node scripts/build.mjs development`。该目录持有独立依赖和产物，主工作树的唯一 watcher 保持连接。

#### Developer 第四项主导航（2026-12-03）

- **Ego 首测与第一处差异。** TaskSpace 2 核对离线预览 SHA-256 为 ce459d9ef14d909f59a72855f9f434f4145212beba68e576cdce0228b0c0913d。Developer 第四项点击后显示诊断选中态和面板关联，Standard 切换后三项。Ego 从实载扩展标签页触发了原生侧栏打开按钮，取得 SIDE_PANEL 上下文和对应 CDP target，Ego 的 TaskSpace 没有提供可绑定的侧栏 Page。普通扩展标签可读取自身 revision。项目支持的 CFT 155 隔离原生侧栏最先复现了差异。Developer 应用 b9d235c81ad15370b65ce14c090c13c4322df85bb27538886eda05666a26aa6b 时，主导航只有概览、脚本、记录，诊断另在运行状态栏。[Ego 预览](../../../artifacts/webflow-nav-20261203/preview-developer.png) · [修复前 320px](../../../artifacts/webflow-nav-20261203/developer-before-320.png) · [修复前 380px](../../../artifacts/webflow-nav-20261203/developer-before-380.png) · [原生回执](../../../artifacts/webflow-nav-20261203/native-receipt.json)
- **修改与实载发布。** Web Flow 的 src/ui/main.js 经现有 Header Action 端口发布三个业务页，由可信 AutoSettings.tsx 和 React 宿主在同一 tablist 渲染四项，继续复用 Diagnostics.tsx、useDiagnostics.ts 和原可信审批抽屉。框架接线在 src/sidebar-tools/bridge.js、src/ui/sidebar-tools.js、src/ui/tool-shell.js、src/ui/tool-shell.css、src/ui/react/app-shell.tsx 和 src/ui/react/tabs/tool-host.tsx。沿原脚本更新 AutoSettings 来源 pin。原打包器验证并晋升 Web Flow 1.0.2 的 tool.config.json 和 webflow.opendesk-tool.json，包 SHA-256 f9cbcb78b645b575afaf5421d6298b415e6402826ead68b6b7da5514bc5eccce。现有 watcher PID 44095 的增量编译起初保留旧来源 pin。触发同一 watcher 重读配置，配置字节一致，43119／43120 的原 writer 发布新候选。原生「调试 → 本地开发服务」和 Worker 回执绑定固定 dist/development、扩展 ID ccfcjegpkdlgbclopjmadlcjedelidmf、应用 revision a3ee3e747c62ed975db91a3970c560d86ef5459d049da59e5b7252ae3f08f5c8，Vite HMR 已连接。[发布日志](../../../artifacts/webflow-diagnostics-first-screen-01a239cf/watcher-restored.log) · [实载导航回执](../../../artifacts/webflow-nav-20261203/native-navigation-receipt.json)
- **Developer 主导航。** CFT 155.0.8059.39 原生侧栏实读「概览 → 脚本 → 记录 → 诊断」。同一文档在两档宽度保存完整诊断选中截图。点击、方向键、Home／End、Tab／Shift+Tab 均核对焦点、选中态和面板关联。返回前三项后脚本搜索逐字保留。原「运行与授权」草稿经第四项往返、关闭抽屉和重开逐字保留，持久状态读数一致。两档文档和面板均无横向溢出。[修复后 320px](../../../artifacts/webflow-nav-20261203/developer-diagnostics-320.png) · [修复后 380px](../../../artifacts/webflow-nav-20261203/developer-diagnostics-380.png) · [草稿与布局读回](../../../artifacts/webflow-nav-20261203/draft-reconciliation-cc35bebd/draft-readback.json)
- **Developer 第四项的事件日志和模拟。** 已审阅安装 0.2.3 后，单次合法围栏显示匹配 chatgpt.conversation.create 及「实际运行仍需原任务授权」。模拟前后 Request、Run、Result、业务标签、授权和发送读数一致，切出再进入后模拟字段为空。真实扩展与自有离线 A 回环的待批首屏显示可信接收、0.2.3 和最早停止在任务批准，拒绝首屏显示可信接收及匹配停止 E_WEBFLOW_TARGET_UNBOUND，原因两档均折为两行。筛选匹配阶段后，从第四项内下载的 JSON 对应原 Request，核验脱敏和零业务差量。[模拟读回](../../../artifacts/webflow-nav-20261203/draft-reconciliation-e67f8f0e/previews-installed.json) · [待批首屏](../../../artifacts/webflow-nav-20261203/draft-reconciliation-e67f8f0e/event-pending-readings.json) · [拒绝首屏](../../../artifacts/webflow-nav-20261203/draft-reconciliation-fb2cb394/event-rejected-readings.json) · [筛选及下载回执](../../../artifacts/webflow-nav-20261203/draft-reconciliation-a621c19b/event-receipt.json)
- **Standard、组件和官网。** 独立 Standard 静态开发候选的扩展 ID 为 dljilmacgdocfiefbekeblidmgmkdkno，包指纹 2ea04579b450d8b1b54a8e15b70fbf317433a71cc13699d042ebe54af8a9b369。原生两档确认三项、运行与授权及诊断入口数量为零。Ego 组件夹具另覆盖七例、原记录、重开、下载和零差量，定向 Node 81 项通过。macOS 系统剪贴板沿用旧 Developer b9d235c81ad1 的原生复制、定向粘贴、逐字读回与恢复证据。官网访问沿用上一轮 Ego 的 ERR_PROXY_CONNECTION_FAILED 读数，本轮回环为离线；官网发送和提交未执行。[Standard 回执](../../../artifacts/webflow-nav-20261203/standard/native-receipt.json) · [Ego 组件回执](../../../artifacts/webflow-nav-20261203/ego-diagnostics.log) · [Node 回执](../../../artifacts/webflow-nav-20261203/targeted.tap) · [旧候选系统剪贴板](../../../artifacts/webflow-native-01a23b06/readonly-log-0179764a/log-receipt.json)
- **R7 停点。** 从第四项查询原 Request 1c02628b-2396-48e8-aec5-899d7923bfbf 并打开原审批，关闭后焦点回到「前往原审批」，诊断保持选中。审批前为 1 Request、0 Run、0 Result、0 B、0 B 发送。可用动作仍只有「持续批准 · B 拟稿，A 不回填」，保持待批。复查时 markV2DraftOnceReviewable、approveV2DraftOnce、dispatchV2DraftOnceHandoff 在 Ledger 内有定义和测试调用，实际可信 Host 仍走 v2-approve-pending。恢复条件是 R7 gate/UI owner 把单次审阅、签发、交接接入原审批并发布固定候选。其后用新的自有 A 验证唯一 Run、B、持久 Result、逐字拟稿、A 原状、零发送、一次释放和重开对账。旧 UNKNOWN 和丢 ACK 保留原请求身份。[原审批与回焦](../../../artifacts/webflow-nav-20261203/draft-reconciliation-e67f8f0e/event-receipt.json) · [可信 Host 路由](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L780)

从仓库根目录复跑。导航驱动核对加载时的候选身份，事件与草稿驱动核对开始及结束时的候选身份。

~~~sh
node artifacts/webflow-nav-20261203/native-navigation.mjs dist/development --hidden
WEBFLOW_NATIVE_DOWNLOAD=1 node artifacts/webflow-nav-20261203/native-event.mjs dist/development
WEBFLOW_FIRST_SCREEN_REJECTED=1 node artifacts/webflow-nav-20261203/native-event.mjs dist/development
WEBFLOW_FIRST_SCREEN_DRAFT=1 node artifacts/webflow-nav-20261203/native-event.mjs dist/development
node artifacts/webflow-nav-20261203/standard/native-standard.mjs --hidden
~~~

#### Developer 选中态视觉修正（2026-12-03）

- 原生侧栏读到共享按钮圆角为 8px。先在同一侧栏验证直角及品牌色，再仅调整 Web Flow 主导航 CSS。实载 revision 67e23767193ab769a49838f5b791ed096de3c76133953f6a894953b3eeb5874a 的计算样式为 0px 圆角与 2px 品牌色下划线，和外层主导航配色一致。现有 watcher PID 44095 发布到原 dist/development，扩展 ID ccfcjegpkdlgbclopjmadlcjedelidmf。Ego 可打开并识别 SIDE_PANEL，未暴露可绑定的侧栏 Page。下面的原生证据来自隔离 CFT 155。[修复前](../../../artifacts/webflow-tab-style-20261203/before-diagnostics-380.png) · [计算样式与导航](../../../artifacts/webflow-tab-style-20261203/native-navigation-receipt.json)
- 同一修复候选已目视检查有数据的真实待批首屏。两档均可见接收、已装 0.2.3、停在任务批准、查询原请求。320px 脚本版本自然换行，文档无横向溢出。合法围栏复跑及原审批回焦通过。此次状态仍只有持续批准，停在 1 Request、0 Run、0 Result、0 B。视觉全状态与独立专家评分待后续验收。[待批 320px](../../../artifacts/webflow-tab-style-20261203/draft-reconciliation-c64bfb01/event-pending-320.png) · [待批 380px](../../../artifacts/webflow-tab-style-20261203/draft-reconciliation-c64bfb01/event-pending-380.png) · [回环回执](../../../artifacts/webflow-tab-style-20261203/draft-reconciliation-c64bfb01/event-receipt.json)

#### Developer 带数据原生侧栏复评 · 用户调整前基线（2026-12-03）

- **候选与环境。** 主工作树 `main` 起点为 `d17e4fdcd`。Ego TaskSpace 4 从开发入口打开并识别原生 `SIDE_PANEL`，只有启动标签可绑定，随后释放本任务空间。隔离 CFT 155.0.8059.39 复用现行 `dist/development`，实读扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、已应用 revision `ed280c84473b12aecefd89708762a21a53afa785c59877c44415b22e91ba4036`、原生侧栏文档及 Worker，侧栏「调试」显示开发服务已连接。原 watcher PID 44095 首次使用缓存摘要拒绝诊断源码。更新该文件精确 pin 后通知同一 watcher 重读配置，现有进程发布新候选。各 Developer 运行按 receipt 绑定同 revision，自有 A／B 目标使用本地夹具。Standard 静态开发对照以既有冻结指纹 `2ea04579b450d8b1b54a8e15b70fbf317433a71cc13699d042ebe54af8a9b369` 重跑，320px 和 380px 均为概览、脚本、记录三项，「运行与授权」可用，诊断入口数为零。[Developer 加载与键盘回执](../../../artifacts/webflow-visual-acceptance-20261203/native-navigation-receipt.json) · [Standard 回执](../../../artifacts/webflow-visual-acceptance-20261203/standard/native-receipt.json) · [固定诊断来源核验](../../../artifacts/webflow-visual-acceptance-20261203/source-provenance.json)
- **视觉修正。** 原生基线复现待批状态重复、对账导航按钮各占一行、长关联标识在每条事件重复，并把回执动作推到长日志底部。修复在原 `Diagnostics.tsx`。待批首屏保留批准和派发各自状态；对账页将导航排为可折行工具栏，突出「前往原审批」；阶段展开后先提供筛选和回执动作；同轮所有事件共享的已脱敏标识只展示一次，差异保留逐条显示。事件／模拟沿用原按钮增加可见选中态。固定来源仅更新该组件在 `bundle-provenance.mjs` 中的精确 blob。[基线对账](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-6085acc8/original-request-380.png) · [修复后对账 320px](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/original-request-320.png) · [修复后对账 380px](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/original-request-380.png)
- **可见状态与交互。** 同 revision 在两档取空态、待批及拒绝首屏、合法围栏匹配、展开阶段、滚动后的时间线和回执控件。关键动作可达，侧栏文档和诊断内容无横向溢出。第四项点击、2px 品牌色直线、方向键、Home／End、Tab／Shift+Tab、原审批 Escape 回焦均复核。筛选后实际下载回执，文件内容匹配筛选及原 Request，业务状态和授权读数零差量。合法模拟匹配已安装脚本 0.2.3，模拟前后业务计数一致。原授权草稿在切页、关闭和重开后逐字保留。保留本轮系统剪贴板缺口。[空态 320px](../../../artifacts/webflow-visual-acceptance-20261203/developer-diagnostics-320.png) · [空态 380px](../../../artifacts/webflow-visual-acceptance-20261203/developer-diagnostics-380.png) · [待批 320px](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/event-pending-320.png) · [待批 380px](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/event-pending-380.png) · [拒绝 320px](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-12f4408d/event-rejected-320.png) · [拒绝 380px](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-12f4408d/event-rejected-380.png) · [合法模拟 320px](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/diagnostic-legal-fence-320.png) · [合法模拟 380px](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/diagnostic-legal-fence-380.png) · [时间线](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/pending-timeline-320.png) · [回执动作](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/receipt-actions-380.png) · [授权草稿读数](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-235371a4/diagnostics.json)
- **单次审批停点。** 从第四项查询自有 A 的原 Request `2513a1ee-4aac-4803-b08e-7c92246f00d7`，进入原可信审阅时只有「持续批准 · B 拟稿，A 不回填」。退出后焦点回到「前往原审批」，诊断保持选中；审批观察前后均为 1 Request、0 Run、0 Result、0 B、0 B 发送。`markV2DraftOnceReviewable`、`approveV2DraftOnce`、`dispatchV2DraftOnceHandoff` 当前有 Ledger 定义及定向测试，原可信 Host 仍走 `v2-approve-pending`。由 R7 原 Gate／可信侧栏 owner 分别接入原候选的单次审阅、许可和定向交接并发布可读候选后，用新的自有 A 复跑恰一 Run、B、持久 Result、逐字拟稿、A 原状、零发送、一次释放和重开对账。旧 UNKNOWN、丢 ACK 只沿原身份查询。可信 UI 定向 75 项、授权／未知效果定向 23 项通过。[同 Request 原生回执](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/event-receipt.json) · [可信审批图](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-da7bd582/original-approval-380.png) · [原 Host 路由](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L780) · [组件测试](../../../artifacts/webflow-visual-acceptance-20261203/auto-settings-ui.tap) · [授权及 UNKNOWN 回归](../../../artifacts/webflow-visual-acceptance-20261203/authorization-fences.tap)
- **独立拟稿结果。** 同 revision 的「我的 → 运行任务」在自有隔离 CFT 中产生一个 Run、一个 B 和一个持久 Result。B 草稿逐字一致，A 原草稿及发送计数保持原值，B 零发送，Run 一次释放。两档实际侧栏均可展开 Result，结果为 `draft-prepared`。该回执属于独立任务入口。[320px Result](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-27f6c5be/my-result-320.png) · [380px Result](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-27f6c5be/my-result-380.png) · [B 草稿与持久 Result 回执](../../../artifacts/webflow-visual-acceptance-20261203/draft-reconciliation-27f6c5be/manual-receipt.json)

从仓库根目录串行复跑。事件驱动的待批与拒绝分支只观察原请求和审阅，独立任务分支执行本地 `send:false` 拟稿。

~~~sh
node artifacts/webflow-visual-acceptance-20261203/native-navigation.mjs dist/development --hidden
WEBFLOW_NATIVE_DOWNLOAD=1 node artifacts/webflow-visual-acceptance-20261203/native-event.mjs dist/development
WEBFLOW_FIRST_SCREEN_REJECTED=1 node artifacts/webflow-visual-acceptance-20261203/native-event.mjs dist/development
WEBFLOW_FIRST_SCREEN_DRAFT=1 node artifacts/webflow-visual-acceptance-20261203/native-event.mjs dist/development
WEBFLOW_NATIVE_MANUAL_DRAFT=1 node artifacts/webflow-visual-acceptance-20261203/native-event.mjs dist/development
node artifacts/webflow-visual-acceptance-20261203/standard/native-standard.mjs --hidden
~~~

#### Developer 诊断与独立模拟入口（2026-12-03）

- **诊断入口。** 原生「诊断」展示实际采集的事件、最早停止原因、原 Request 和回执。移除模拟表单、侧栏模拟调用及混合日志数据。未知脚本拒绝保留明确原因，按 Enter 进入已安装「脚本」页，焦点落在原标签。模拟改由独立测试驱动调用原解析和匹配。Standard 对照仍为「概览／脚本／记录」，可打开「运行与授权」。[拒绝与脚本焦点](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-cccbee07/event-receipt.json) · [Standard 原生对照](../../../artifacts/webflow-visual-acceptance-20261203/standard/native-receipt.json)
- **候选。** 原 watcher PID 44095 输出 `d43a145420bd5642fa215caad568e0d63971986b5f39cd700427f28739025f9b`，隔离 CFT 155.0.8059.39 从实际 `dist/development` 加载。扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，实读 Chrome `SIDE_PANEL`、Worker 及开发服务应用回执。保留原源码审查锁及安全刷新。Ego 的原生 Side Panel Page 缺口记录在上一节，独立组件测试的 Ego TaskSpace 6 已释放。[原生加载与导航回执](../../../artifacts/webflow-diagnostics-observed-20261203/native-navigation-receipt.json)
- **视觉与键盘。** 两档实拍空态、待批、拒绝、展开阶段、滚动时间线、筛选后回执和原请求。脚本匹配占整行，320px 下长 ID 与版本自然折行。事件展开箭头向内留出间距，修复两档各 2px 的日志区溢出。两档待批与拒绝的诊断区 `scrollWidth` 等于 `clientWidth`。复核第四项 2px 选中态、左右键、Home／End、Tab／Shift+Tab、Enter 展开及查询、筛选保持焦点、下载回执、原审批退出回焦。阶段筛选从 11 条缩到 1 条。实下 JSON 对应同一 Request 且无业务差量。授权草稿经切页及重开逐字保持。系统剪贴板读回未测。[空态 320px](../../../artifacts/webflow-diagnostics-observed-20261203/developer-diagnostics-320.png) · [空态 380px](../../../artifacts/webflow-diagnostics-observed-20261203/developer-diagnostics-380.png) · [待批 320px](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-3efbdb66/event-pending-320.png) · [拒绝 380px](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-cccbee07/event-rejected-380.png) · [展开时间线 320px](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-3efbdb66/pending-timeline-320.png) · [筛选及回执 380px](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-3efbdb66/receipt-actions-380.png) · [授权草稿](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-ad26df8b/draft-readback.json)
- **独立测试。** 独立夹具对合法围栏、合法 JSON、坏 JSON、未知脚本、未安装、歧义和读取未知取得七份区分明确的回执。夹具读数为 0 Request、0 Run、0 Result、0 标签、0 授权、0 发送。离线预览另验证模拟日志清理取消、确认和原 UNKNOWN 查询，实际历史 UNKNOWN 未重放。定向组件 74 项、模拟与只读对账 18 项通过。[七组测试回执](../../../artifacts/webflow-diagnostics-observed-20261203/fixture-simulation.json) · [独立预览回执](../../../artifacts/webflow-preview-parity-20261203/preview/ego.json) · [组件检查](../../../artifacts/webflow-diagnostics-observed-20261203/auto-settings-ui.tap) · [定向后台检查](../../../artifacts/webflow-diagnostics-observed-20261203/independent-tests.tap)
- **单次拟稿停点。** 自有 A 原 Request `e31f30ce-83b4-4323-afcd-a69ba0eee5d4` 以 `send:false / returnMode:none` 查询后取得原可信审批回执，界面仍只提供「持续批准 · B 拟稿，A 不回填」。Enter 打开审批，Escape 回到「前往原审批」。审批未提交，前后均为 1 Request、0 Run、0 Result、0 B、0 B 发送。R7 原 Gate／可信侧栏 owner 接通单次审阅、批准和定向交接后，用全新自有 A 验证唯一 Run、B、持久 Result、逐字拟稿、A 原状、零发送、一次释放与重开对账。同候选「我的 → 运行任务」独立手动路径有逐字拟稿及持久 Result 回执，A 原状、B 零发送、一次释放。[原请求与审批回执](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-3efbdb66/event-receipt.json) · [原可信 Host](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L780) · [手动拟稿结果 320px](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-7eca1e74/my-result-320.png) · [手动拟稿持久回执](../../../artifacts/webflow-diagnostics-observed-20261203/draft-reconciliation-7eca1e74/manual-receipt.json)

原生工具设置打开、关闭后可返回「诊断」，原脚本筛选值保持。[工具设置回执](../../../artifacts/webflow-diagnostics-observed-20261203/native-settings-receipt.json)

按原五维量表，三位独立评审对同一实载候选分别给出 **96／100、96／100、96／100**，均超过本次 95 分目标。操作与状态理解均 25／25。扣分主要来自部分状态提示重复、少数辅助区间距和后续键盘顺序证据，以及原生记录保留或脚本版本切换证据。单次拟稿仍停在可信审批入口。[三份独立分项和补证](../../../artifacts/webflow-diagnostics-observed-20261203/independent-reviews.md)

| 评审 | 信息层级 /25 | 操作与状态 /25 | 视觉与空间 /20 | 可访问性 /20 | 范围与证据 /10 | 总分 /100 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mendel | 24 | 25 | 19 | 19 | 9 | 96 |
| Heisenberg | 24 | 25 | 19 | 19 | 9 | 96 |
| Euclid | 23 | 25 | 20 | 19 | 9 | 96 |

从仓库根串行复跑。两个事件分支沿受控自有页面产生待批和拒绝，并观察原 Request。独立手动拟稿分支使用 `send:false`。

~~~sh
node artifacts/webflow-diagnostics-observed-20261203/native-navigation.mjs dist/development --hidden --settings
WEBFLOW_NATIVE_DOWNLOAD=1 node artifacts/webflow-diagnostics-observed-20261203/native-event.mjs dist/development
WEBFLOW_FIRST_SCREEN_REJECTED=1 node artifacts/webflow-diagnostics-observed-20261203/native-event.mjs dist/development
WEBFLOW_FIRST_SCREEN_DRAFT=1 node artifacts/webflow-diagnostics-observed-20261203/native-event.mjs dist/development
WEBFLOW_NATIVE_MANUAL_DRAFT=1 node artifacts/webflow-diagnostics-observed-20261203/native-event.mjs dist/development
node --test projects/webflow/tests/auto-settings-ui.test.mjs
node --test --test-name-pattern='simulation|lost ACK|unknown|Unknown|UNKNOWN' projects/webflow/tests/chatgpt-background-ingress.test.mjs projects/webflow/tests/diagnostic-controller-fixture.test.mjs projects/webflow/tests/task-v2-live-ledger.test.mjs
~~~

#### Web Flow 工具设置与 Ego 关键 UI 验证（2026-12-03）

本轮从现有 main 的「扩展 → Web Flow → 工具设置」开始。日常环境使用原 watcher 与固定 `dist/development`。项目的可信设置与诊断仍由原 Web Flow 组件和 Side Panel 宿主管理，测试数据由独立驱动产生。只修复实测复现的设置或诊断缺陷。

| 用户目标 | 最短操作和通过条件 |
| --- | --- |
| 找到工具设置，返回原工作 | 同一原生侧栏用鼠标和键盘打开现有设置。展开属性与可见性一致，焦点进入返回控件。通过返回关闭后焦点回到设置入口。用同一诊断 Request、脚本筛选和未提交授权草稿往返，读回原 Request 与逐字草稿。 |
| 在 Developer 找到诊断及原审阅 | 点击或用方向键进入第四项「诊断」，确认直线选中态、Tab 与 Shift+Tab 顺序。展开时间线并查询原 Request，前往原可信审批后返回，焦点与原请求关联保持，回执可见。Standard 实加载仍为三项且可用「运行与授权」，没有可进入的 Developer 诊断。 |
| 窄侧栏能看清并操作 | 在实际侧栏的 320px、380px 留存空态、代表性数据首屏、滚动后及设置截图。逐图标明数据来源并核对操作区纵向间距、阅读顺序、操作可发现性、长值折行、横向溢出、拒绝及回执。设置与诊断只展示现有产品操作。模拟通过隔离驱动进入，Request、Run、Result、标签、授权及发送均为零。 |

**完成门槛。** 本轮须取得 Ego 实际更新凭据及原生关键交互证据，并由独立评审依据[项目量表](../preview/runtime-review-rubric.md)对同候选的实截图、键盘和业务回执分项评分，总分严格大于 95/100。记录实际加载目录、扩展 ID、连接、应用 revision、Worker、截图来源、缺口与最短复跑命令。隔离 CFT 原生证据可用于定位和复查，对 Ego 尚不能操作的部分注明缺口。完成 Ego 工作后释放本任务 TaskSpace。

**R7 单次拟稿的前置条件。** 只有原 Gate 及可信侧栏 owner 交付「仅批准本次」真实入口后，才用全新自有 A 以 `send:false / returnMode:none` 核验原审批。审批前零 Run、Result、B；审批后恰好一个关联 Run、持久 Result 和 B。读回 B 草稿逐字一致、A 原状、零发送、释放一次及重开对账。缺入口时停在原 Request，记录恢复条件。旧 UNKNOWN 或丢 ACK 只读对账。官网提交、真实发送、持续批准、发布、production 正式验收及全量矩阵均延期。

##### 最终候选与实载（2026-12-03）

本轮在 `main@d17e4fdcd` 的并行工作区验证。隔离原生侧栏先复现两个问题。退出设置时焦点丢失，设置切换也会销毁未提交授权草稿。现有宿主在返回后恢复齿轮焦点，Web Flow 在设置可见期间保留原可信组件状态、隐藏「运行与授权」和诊断控件。原 watcher PID `44095` 通过 `127.0.0.1:43119` 发布。为让该 watcher 重读更新后的固定来源锁，核对 `wxt.config.mjs` 字节后仅触碰其修改时间。最终产物的宿主与 Web Flow 源映射逐字节匹配本轮修复，构建标记和运行资源哈希一致。[构建身份](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/final-build-identity.json)

| 检查 | 本轮实际结果 |
| --- | --- |
| Ego 原生侧栏更新 | TaskSpace 7 从「打开 OpenDesk 侧栏」发现原生 `SIDE_PANEL`，实载路径 `/Users/shopme/Documents/workspace/opendesk-browser/dist/development`，ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，版本 `2.0.7`。侧栏 target `3AE03E8D8F597052245A132A21108B0D` 经安全刷新切到新文档 `E66566D7EE81F92CEB452F7C3B14D647`。Worker 在运行，启动页显示开发服务已连接，应用 revision 为 `57fec2dc4b2e2f5f18f731b6e6d17f53534f5d37579c2a457ef2301b86515ae9`。启动页实取 Worker、侧栏和工具宿主资源与应用基线相符。[Ego 读回](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-final.log) |
| Ego 定向操作与释放 | 最后一次定位仍返回 `managed:false`、`adoptable:false`，受管 Page 只有启动标签和独立夹具标签。CDP 发现及 attach 回执未提供可定向操作的原生 Page，设置与诊断的 Ego 原生交互保留缺口。`finish({keep:[]})` 返回关闭 TaskSpace，随后只读确认 TaskSpace 7 已从列表移除。[目标定位](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-final.log) · [关闭回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-finish.log) · [释放读回](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-release-followup.log) |
| Developer 原生设置与诊断 | 隔离 CFT 155 加载同一 Developer revision。320px 鼠标、380px 键盘打开及返回时，设置可见性、`aria-expanded`、进入返回键和回到齿轮焦点均一致。同一 Request `bf70d93f-874c-4d26-aeb6-40295f0dc39d`、原脚本筛选及未提交授权草稿往返保持，草稿 SHA-256 前后一致，业务计数零差量。诊断第四项可点击，2px 直线选中，方向键、Home/End、Tab 和 Shift+Tab 通过。原 Request 由 Enter 打开，进入原可信审批后 Escape 回到「前往原审批」。展开时间线，实际下载并读回同 Request 的脱敏回执。导航首次等待 CDP target 超时，串行复跑通过。系统剪贴板未测。[设置回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/settings-evidence.json) · [原生导航](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-navigation-receipt.json) · [Request 和下载回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/event-receipt.json) · [首次驱动结果](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-final-navigation-first-attempt.json) |
| Standard 原生对照 | 隔离静态开发包 ID `njcibgepkciabdbnkmanekonkddmigjn`，包 SHA-256 `06e8f38a56a691fbe4a16c9e3493d826bbf68185a0f22990d93dbb67ced89488`。38 个 Web Flow 模块、15 个共享宿主模块及工具包字节与最终 Developer 候选一致。原生侧栏只显示「概览／脚本／记录」，「运行与授权」可打开，诊断入口为零。鼠标及键盘设置回焦、草稿保留均通过。[原生回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard/native-receipt.json) · [同源回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard/source-receipt.json) |
| 模拟与 R7 | Ego 独立回环组件夹具实际跑七组模拟。Request、Run、Result、标签、授权、发送均为零。原生 CFT 离线回环的原 Request 仍只提供「持续批准 · B 拟稿，A 不回填」。停在可信审阅，实读 1 Request、0 Run、0 Result、0 B、0 发送。恢复条件是 R7 owner 将单次批准接入原 Gate 及原可信审阅，再按本节前置条件跑全新自有 A。[模拟回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/final-fixture/fixture-simulation.json) · [原可信审阅](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/original-approval-380.png) |

| 截图场景与来源 | 320px | 380px |
| --- | --- | --- |
| Developer 原生空态，全新隔离 Profile | [空态](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/settings-developer-diagnostics-320.png) | [空态](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/settings-developer-diagnostics-380.png) |
| Developer 原生设置及待批首屏，同一离线回环 Request | [设置](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/settings-320.png) · [待批](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/event-pending-320.png) | [设置](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/settings-380.png) · [待批](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/event-pending-380.png) |
| Developer 原生展开并滚动，同一离线回环 Request | [时间线](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/pending-timeline-320.png) · [回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/receipt-actions-320.png) | [时间线](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/pending-timeline-380.png) · [回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-ec3e4291/receipt-actions-380.png) |
| Developer 原生拒绝，另一次独立离线回环 | [拒绝](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-d0f688e4/event-rejected-320.png) | [拒绝](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-d0f688e4/event-rejected-380.png) |
| Standard 原生对照，全新隔离 Profile | [概览](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard/standard-overview-320.png) · [运行与授权](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard/standard-runtime-320.png) | [概览](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard/standard-overview-380.png) · [运行与授权](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard/standard-runtime-380.png) |

两档截图及几何读回覆盖操作区间距、阅读顺序、可见操作、长标识折行、横向溢出、拒绝原因和回执。设置与诊断保留现行操作，七组模拟从独立夹具运行。定向回归为 Web Flow UI 76 项、宿主回焦与授权草稿 3 项、模拟和 UNKNOWN 围栏 10 项通过。[Web Flow UI](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/auto-settings-ui-final.tap) · [宿主回焦](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/focus-after.tap) · [授权草稿](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-after.tap) · [模拟围栏](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/simulation-fence.tap)

评审后在同一候选用隔离原生侧栏补走 Tab 顺序。从诊断内部连续按键到达阶段、待评审规则、时间线详情、筛选、导出、查询及「前往原审批」，八处目标均有可见焦点。规则三项已展开，实际筛选后的焦点仍在阶段控件，Escape 回到原审批入口。此补测为另一条离线回环 Request，业务计数仍是 1 Request、0 Run、0 Result、0 B、0 发送。初次补测停在驱动选择了「级别」控件，经定向到「阶段」后通过。[键盘与业务回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-43c2b123/event-receipt.json) · [规则 320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-43c2b123/pending-review-rules-320.png) · [规则 380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-43c2b123/pending-review-rules-380.png)

证据文件限制。Ego 独立路径日志为空，加载路径及刷新前后文档链来自本轮操作，独立评审只能从现存证据核对最终 Ego 文档和应用基线；绝对路径另有 CFT 原生对照。Standard 的来源回执含旧请求字段 `requestedRevision=4ece9a03…`，同源对照采用实读 `observedMarkerRevision=57fec2dc…`、实际加载包哈希和文件逐字节比对。[Ego 最终读回](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-final.log) · [Standard 来源回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard/source-receipt.json)

##### 独立评审与完成判定

两位评审均用原量表「原主预览与 Developer 事件诊断」五项标准查看同一候选的原生截图、键盘和业务回执。同候选补测前为 92/100、90/100，补测后两位实得均为 **93/100**。[原量表](../preview/runtime-review-rubric.md#原主预览与-developer-事件诊断--2026-12-03) · [独立评审二的补测回报](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/final-review-goodall.md)

| 分项 | 评审一 | 评审二 | 保留的观察差异 |
| --- | ---: | ---: | --- |
| 信息层级与阅读顺序 | 24/25 | 24/25 | 评审一指出空态主操作进入空日志，评审二指出拒绝原因重复呈现。 |
| 操作与状态理解 | 23/25 | 24/25 | 评审一按原量表记录清理及取消缺回执。评审二按现行只读日志将清理标为不适用，补入待评审规则的原生读回。同次持久结果和 UNKNOWN 只查仍只有隔离夹具或 Node 支持。 |
| 视觉与空间 | 19/20 | 20/20 | 评审一记录复制与下载的相邻图标缺常驻可见文字。两位均核对两档折行、间距和关键操作可达。 |
| 本轮受影响的可访问性 | 20/20 | 20/20 | 补测覆盖连续 Tab、筛选更新后的焦点及 Escape 回到原审批入口。 |
| 范围与回归证据 | 7/10 | 5/10 | Ego 原生定向操作仍无回执。实际下载已读回，系统剪贴板未测。 |
| 实得 | **93/100** | **93/100** | 门槛严格大于 95/100，本轮未通过。 |

本轮状态为部分完成。设置焦点和草稿修复已由同候选的隔离原生侧栏复验，Ego 原生操作及其独立证据仍有缺口。下一次先核对 Ego 是否能定向绑定原生侧栏，留存加载路径和刷新前后同 target 文档的原始回执，再走设置和诊断交互。随后用该候选的原生截图、键盘和业务回执复评。R7 仍按上面的可信单次入口恢复条件执行。

##### 续测候选（2026-12-03）

按评审一的可发现性扣分，将日志头的两个图标按钮改为可见文字「复制当前日志」「导出 JSON」，继续使用原诊断脱敏回执及原读取围栏。现有 watcher 以同一 PID 发布 revision `b1293f54e916abc239a7aa98b6e65224cdaa7e259ff9ba5e5d08948f04980e96`。隔离 CFT 实载 320px、380px 均可见文字、无横向溢出，连续 Tab 可进入导出并下载同 Request 回执。实测设置往返仍保留脚本筛选及授权草稿，返回原审批后计数为 1 Request、0 Run、0 Result、0 B、0 发送。系统剪贴板未测。Web Flow UI 76 项通过。[原生回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-4c90ff32/event-receipt.json) · [320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-4c90ff32/receipt-actions-320.png) · [380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-4c90ff32/receipt-actions-380.png) · [组件测试](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/receipt-label-ui.tap)

同 revision 另获原生空态、Developer 第四项和 2px 选中线、左右键与 Tab 往返证据。拒绝样本的「查看脚本」可由键盘进入并回焦到脚本标签，Request、Run、Result、B、发送均为零。回环模拟与 UNKNOWN 围栏定向检查 18 项通过。导航首次因新证据目录的 CFT 相对路径错误未启动，修正驱动后通过。下一候选首次复跑覆盖了这三份同名文件。上一候选保留当时的[导航控制台日志](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/developer-receipt-labels/navigation.log) · [拒绝回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-0d6e9df5/event-receipt.json) · [拒绝 320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-0d6e9df5/event-rejected-320.png) · [拒绝 380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-0d6e9df5/event-rejected-380.png) · [围栏测试](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/developer-receipt-labels/simulation-fence.tap)

在同 revision 的隔离 CFT 原生侧栏补测两条拒绝路径，均由本地夹具 A 触发，证据来自实际固定桥与原生侧栏。坏 JSON 显示 `E_DIAG_INVALID_JSON`，键盘「查看事件日志」回焦日志标题。任务未安装显示 `E_TASK_NOT_INSTALLED`，键盘「查看脚本」选中并回焦脚本标签，隔离 Profile 保持未安装。两条均为 0 Request、0 Run、0 Result、0 B、0 发送，授权无改动。首次坏 JSON 回执已显示正确提示，驱动因空元素的可见性判定失败，修正后重跑通过。两条均记录原生 `SIDE_PANEL`、候选哈希及 320px、380px 原图。[坏 JSON 回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-cebb109e/event-receipt.json) · [320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-cebb109e/event-rejected-320.png) · [380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-cebb109e/event-rejected-380.png) · [任务未安装回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-4fbb139a/event-receipt.json) · [320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-4fbb139a/event-rejected-320.png) · [380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-4fbb139a/event-rejected-380.png)

Standard 静态开发对照实载 ID `dhgcikfkbigojjfddgapnamjgegogedo`，包 SHA-256 `e5ff44724ade030feb731537b3079d625005c8b44c337a3cf80fb8cb501eb56f`。与 Developer 实读 revision 相比，38 个 Web Flow 模块、138 个共享宿主模块与安装包字节一致。原生侧栏三项「概览／脚本／记录」、「运行与授权」、鼠标与键盘设置回焦、授权草稿保持均通过。无 Developer 诊断入口。首轮面板窗口 ID 为空，重跑确认唯一隔离窗口、可信点击新建 target 及 Worker 与侧栏读回同一文档 ID。专属 Profile 已清理。[Standard 原生回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard-receipt-labels/native-receipt.json) · [同源回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard-receipt-labels/source-receipt.json) · [运行与授权 320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard-receipt-labels/standard-runtime-320.png) · [运行与授权 380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard-receipt-labels/standard-runtime-380.png)

两个 93/100 对应前一候选 `57fec2dc4b2e…`。Ego 0.6.4.28 识别出 `SIDE_PANEL`，target 回执为 `managed:false`、`adoptable:false`，原生侧栏未出现在受管 Page。TaskSpace 7 已释放且读回不在列表。续测候选的 Ego 实载及定向交互均未取得回执。隔离 CFT 另实读固定 `dist/development`、扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、开发服务 `127.0.0.1:43119`、已应用的 `b1293f54e916…` 和 `/sw.js` Worker 响应。原可信 Host 的 `v2-approve-pending` 仍由「持续批准」控件进入，指定的 R7 单次入口未就绪。[Ego 旧候选实证](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-final.log) · [CFT 原生回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-4c90ff32/event-receipt.json) · [原可信入口](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L780)

同候选的隔离 CFT 再用原丢 ACK 驱动验证 UNKNOWN。自有离线 A 的固定桥消息只转交原 Worker 一次，夹具扣留成功且待批的 ACK。原生诊断显示 ACK 未确认，查询及刷新均读回原 Request `c9f9c1e5-f4b3-4929-89da-88ef42e46fd2`。回到时间线后焦点落在「查询原请求」。前后均为 1 Request、0 Run、0 Result、4 条原日志、0 B，A 和持久状态逐字一致，无重放、审批或聊天发送。恢复 ACK 夹具后释放隔离 Profile。[丢 ACK 原生回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-negative-receipts/lost-ack-b1293f54e916-183240a4/event-receipt.json) · [阶段 320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-negative-receipts/lost-ack-b1293f54e916-183240a4/chain-320.png) · [阶段 380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-negative-receipts/lost-ack-b1293f54e916-183240a4/chain-380.png) · [原请求 320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-negative-receipts/lost-ack-b1293f54e916-183240a4/original-query-320.png) · [原请求 380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-negative-receipts/lost-ack-b1293f54e916-183240a4/original-query-380.png)

同候选的隔离 CFT 在 320px 和 380px 使用键盘复制过滤后的日志与单条详情。操作绑定本次 Chrome PID、原生侧栏文档和焦点。系统剪贴板读回的日志和下载文件逐字一致，两宽的两次复制均核对回执并恢复原系统剪贴板。拒绝样本无 Request、Run、Result、B 或聊天发送，A 和持久状态未变。首轮驱动仍寻找已替换成可见文字的图标标签，修正定位后通过。测试结束退出隔离 CFT、清理 Profile 并释放桌面租约。[原生复制与下载回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-clipboard/rejected-b1293f54e916-7a2a1865/event-receipt.json) · [复制反馈 320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-clipboard/rejected-b1293f54e916-7a2a1865/log-copied-320.png) · [复制反馈 380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-clipboard/rejected-b1293f54e916-7a2a1865/log-copied-380.png)

两位独立评审按原量表核对同候选的 Developer 和 Standard 原生截图、键盘回执及业务计数。首评分别为 86/100、87/100，补齐坏 JSON 与未安装后为 88/100、89/100，丢 ACK 只读对账补证后均为 **92/100**。复制补证关闭了剪贴板缺口，量表原条款已给足该项分数，最终仍均为 **92/100**。

| 分项 | 评审一 | 评审二 | 本候选扣分证据 |
| --- | ---: | ---: | --- |
| 信息层级与阅读顺序 | 24/25 | 24/25 | 评审一记录时间线「已见证本轮发送」未就地标明来源页 A。评审二记录 R7 持久 Result 详情缺实载证据。 |
| 操作与状态理解 | 23/25 | 23/25 | 坏 JSON、未安装和丢 ACK 已有原生回执，UNKNOWN 查询与刷新只读同一请求。原量表的清理确认及取消缺回执，现行产品日志为只读。 |
| 视觉与空间 | 20/20 | 20/20 | 两档实图核对文字操作、长值折行和横向边界。 |
| 本轮受影响的可访问性 | 20/20 | 20/20 | 鼠标、方向键、Tab、Shift+Tab、Enter、Escape 和设置回焦有原生回执。 |
| 范围与回归证据 | 5/10 | 5/10 | 当前候选缺 Ego 生效及原生交互。Standard 同源、系统剪贴板恢复、JSON 下载读回及独立模拟已有证据。 |
| 实得 | **92/100** | **92/100** | 门槛严格大于 95/100，续测未通过。 |

##### 最短复跑

先执行 `ego-browser skill`。在本轮复跑的唯一 TaskSpace 中，从已安装扩展的启动标签点「打开 OpenDesk 侧栏」，用 [Ego 观察脚本](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-observe.js) 传入现场 `EGO_SPACE`、`EGO_LAUNCHER`、`EGO_NATIVE_TARGET`，核对已应用 revision、新侧栏文档和 Worker。待 Ego 支持定向绑定原生 Page，从「扩展 → Web Flow → 工具设置」按本节表格复验鼠标、键盘和原 Request，记录绑定与回焦结果，再释放空间。独立模拟启动 `node projects/webflow/tests/auto-trigger-ui-server.mjs --diagnostics`，按现场回环 URL 和受管 Page 替换[夹具驱动](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-fixture-final-run.js)首行的旧参数，结束停止该回环服务。

同一开发目录上的隔离 CFT 补诊，从仓库根逐条执行。先核对 `dist/development/development-update.json` 的 revision，保持原 watcher 和刷新栅栏。Standard 脚本复用本次隔离源码快照和原构建器，可重建其同源对照。

~~~sh
evidence=artifacts/webflow-settings-ego-20261203-01a23bc4
node "$evidence/developer-receipt-labels/native-navigation.mjs" dist/development --hidden --settings
WEBFLOW_NATIVE_KEYBOARD=1 WEBFLOW_NATIVE_DOWNLOAD=1 WEBFLOW_NATIVE_SETTINGS=1 \
  node "$evidence/native-event.mjs" dist/development
WEBFLOW_NATIVE_TAB_ORDER=1 WEBFLOW_NATIVE_KEYBOARD=1 WEBFLOW_NATIVE_DOWNLOAD=1 \
  node "$evidence/native-event.mjs" dist/development
WEBFLOW_NATIVE_RECEIPT_TEXT=1 WEBFLOW_NATIVE_TAB_ORDER=1 WEBFLOW_NATIVE_KEYBOARD=1 \
  WEBFLOW_NATIVE_DOWNLOAD=1 WEBFLOW_NATIVE_SETTINGS=1 node "$evidence/native-event.mjs" dist/development
WEBFLOW_FIRST_SCREEN_REJECTED=1 node "$evidence/native-event.mjs" dist/development
WEBFLOW_NATIVE_DIAGNOSTIC_CASE=malformed node "$evidence/native-event.mjs" dist/development
WEBFLOW_NATIVE_DIAGNOSTIC_CASE=not-installed node "$evidence/native-event.mjs" dist/development
rev=b1293f54e916abc239a7aa98b6e65224cdaa7e259ff9ba5e5d08948f04980e96
node "$evidence/native-negative-receipts/negative-receipts.mjs" lost-ack dist/development "$rev"
node "$evidence/native-clipboard/native-data.mjs" rejected dist/development "$rev" parity
zsh "$evidence/standard-receipt-labels/rerun.zsh"
~~~

##### 来源页标识候选（2026-12-03）

事件日志原行「发送见证 · 已见证本轮发送」未就地标明来源。本次把原事件标签改为「来源页 A 发送见证」，并刷新可信源码锁。原 watcher 44095 编译时因 V8 堆耗尽退出，确认开发服务及输出守卫均已释放后，以原命令恢复。新进程 33145 使用 8192 MiB V8 堆上限，继续使用 `dist/development` 和端口 43119／43120。Developer revision 为 `e2300a3d9f3015ce58b5f4e1ca78ab28a208e28d24535d2a1b7e8720b86fc375`，固定 ID 为 `ccfcjegpkdlgbclopjmadlcjedelidmf`。与上一 revision 相比，发布标记只变动 `ui/tool-shell.js`。隔离 CFT 实读当前 applied revision、开发服务与 `/sw.js` Worker。五项定向 UI 测试与三项相关来源锁测试通过。合并入口图专项测试因并行 Tab Depot 的 `compatibility.js?raw` 导出失败，实际 watcher 编译通过。 [watcher 日志](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/watcher-recovered-heap.log) · [UI 定向测试](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/source-witness-ui.tap)

新候选隔离 CFT 复验 Developer 第四项、2px 选中线、方向键与 Tab、鼠标与键盘设置往返、原筛选与授权草稿保持、时间线、导出及原 Request 的可信审阅焦点。坏 JSON、任务未安装、拒绝和只查询原 UNKNOWN 均有原生回执。丢 ACK 夹具只转交一次原入站消息，320px、380px 的可见日志行均明确显示来源页 A，查询与刷新保持同一 Request，0 Run、0 Result、0 B、0 聊天发送。两档日志与详情复制均读回，日志与下载逐字一致，已恢复原剪贴板并释放租约。复制驱动首轮未读回目录搜索的输入，隔离串行重跑后通过。[导航与空态](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/developer-source-witness/native-navigation-receipt.json) · [待批及设置](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-300e223c/event-receipt.json) · [坏 JSON](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-1c1a4a3b/event-receipt.json) · [任务未安装](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/draft-reconciliation-7f777b5f/event-receipt.json) · [丢 ACK](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-negative-receipts/lost-ack-e2300a3d9f30-70b6bf4d/event-receipt.json) · [来源 320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-negative-receipts/lost-ack-e2300a3d9f30-70b6bf4d/source-witness-320.png) · [来源 380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-negative-receipts/lost-ack-e2300a3d9f30-70b6bf4d/source-witness-380.png) · [剪贴板与下载](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/native-clipboard/rejected-e2300a3d9f30-6ff9f754/event-receipt.json)

原离线预览的 SHA-256 仍为 `ce459d9ef14d909f59a72855f9f434f4145212beba68e576cdce0228b0c0913d`。历史 Ego 回执实证取消两次、确认仅清理模拟日志，原记录和 UNKNOWN 保持。现行产品日志只读。当前 Ego 公共命令仍要求已绑定的 Page target session，TaskSpace 7 读回已释放，新 revision 缺 Ego 原生实载和交互。R7 可信单次入口仍未就绪。[原预览模拟回执](../../../artifacts/webflow-preview-parity-20261203/preview/ego.json)

Standard 隔离开发对照实载三项导航与「运行与授权」，鼠标和键盘设置回焦、授权草稿保持均通过。Chrome ID 为 kfhokmlphbomecclkbnfekpanmbnjdje，包 SHA-256 为 df8ea0e6b53abd9269c9288241dbbb6cfa4582116a2f7e53ee8af3145f78fb7c。与当前 Developer revision 比对，38 个 Web Flow 模块、138 个共享宿主模块及工具包字节一致。首轮同源脚本预期的登记来源文件列表含多一项，修正断言后隔离重建仅复核同一包哈希和来源，沿用首轮原生回执。专用 Profile 与构建快照均已清理。[Standard 原生回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard-source-witness/native-receipt.json) · [同源回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard-source-witness/source-receipt.json) · [320px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard-source-witness/standard-runtime-320.png) · [380px](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/standard-source-witness/standard-runtime-380.png)

两位独立评审按原量表复评同一 Developer 候选和 Standard 对照。实际得分为 **93/100** 和 **92/100**，本轮门槛严格大于 95/100。

| 分项 | 评审一 | 评审二 | 实测与缺口 |
| --- | ---: | ---: | --- |
| 信息层级与阅读顺序 | 25/25 | 24/25 | 原生两档均已标明来源页 A。评审二保留 R7 持久 Result 详情扣分。 |
| 操作与状态理解 | 23/25 | 23/25 | 拒绝、只查原 UNKNOWN、筛选与回执已复验。清理取消与确认有原离线模拟回执，实载日志只读。 |
| 视觉与空间 | 20/20 | 20/20 | 320px 与 380px 的关键动作可达，未见横向溢出。 |
| 本轮受影响的可访问性 | 20/20 | 20/20 | 方向键、Tab、Shift+Tab、Enter、Escape 和设置、原审批回焦均有原生回执。 |
| 范围与回归证据 | 5/10 | 5/10 | 实际剪贴板和下载已读回，Ego 同候选原生生效与回归仍缺证据。 |
| 实得 | **93/100** | **92/100** | 本轮未达标。 |

21:11 CST 续跑复核。文件逐一匹配当前 `e2300a3d…fc375` 发布标记，33145 仍持有开发服务 43119 和输出守卫 43120，隔离原生及 Standard 同源回执仍对应当前候选。Ego 0.6.4.28 官方帮助确认 `TaskSpace.cdp` 仅向 Target／Browser 发命令，`Page.cdp` 依赖已绑定 target session，`TaskSpace.adopt` 仅接受未管理的 tab Page。此前原生 target 未出现在受管或可 adopt 列表，TaskSpace 7 读回已释放。恢复条件是 Ego 原生 `SIDE_PANEL` 支持通过公开接口精确定向，再从原扩展入口实读当前候选并复评。原量表的 Ego 回归占 5 分，即使其余项目全得分，缺该项也只有 95/100。R7 原可信 Host 仍未接通指定单次入口。[Ego 原观测回执](../../../artifacts/webflow-settings-ego-20261203-01a23bc4/ego-final.log)

从仓库根确认开发服务已发布下列 revision，再顺序复跑隔离检查。剪贴板检查沿用项目原桌面租约。

~~~sh
evidence=artifacts/webflow-settings-ego-20261203-01a23bc4
rev=e2300a3d9f3015ce58b5f4e1ca78ab28a208e28d24535d2a1b7e8720b86fc375
node "$evidence/developer-source-witness/native-navigation.mjs" dist/development --hidden --settings
WEBFLOW_NATIVE_RECEIPT_TEXT=1 WEBFLOW_NATIVE_TAB_ORDER=1 WEBFLOW_NATIVE_KEYBOARD=1 WEBFLOW_NATIVE_DOWNLOAD=1 WEBFLOW_NATIVE_SETTINGS=1 node "$evidence/native-event.mjs" dist/development
WEBFLOW_NATIVE_DIAGNOSTIC_CASE=malformed node "$evidence/native-event.mjs" dist/development
WEBFLOW_NATIVE_DIAGNOSTIC_CASE=not-installed node "$evidence/native-event.mjs" dist/development
WEBFLOW_NATIVE_WITNESS_SOURCE=1 node "$evidence/native-negative-receipts/negative-receipts.mjs" lost-ack dist/development "$rev"
node "$evidence/native-clipboard/native-data.mjs" rejected dist/development "$rev" parity
zsh "$evidence/standard-source-witness/rerun.zsh"
~~~

##### 持续开发 · 原生侧栏与 R7 单次拟稿（2026-12-05）

现有 watcher 发布候选 `0a6ced30325b685da368a1c7c7fbc3ad6108b848743c43785014218987631212`。隔离 CFT 155.0.8059.39 实载 `dist/development`、固定 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，读回已应用 revision、serve 连通和 Worker。批准、取消及丢 ACK 分别使用新的隔离 Profile 和 HTTPS 回环 A。批准及取消的 Profile 已清理。

- **Ego 原生 UI 待验。** Ego 0.6.4.28 在任务 Space 72 经扩展目录打开真实 `SIDE_PANEL`。Chrome Context 与 Target 的文档 URL 一致，公开 `pages()`、`tabs()` 均无此项，实读 `managed:false`、`adoptable:false`。启动目录曾读回应用 revision `30bb5cf086f1…`。恢复条件是 Ego 提供可精确绑定原生侧栏的公开接口。恢复后从「扩展 → Web Flow → 工具设置」核对当时同候选的设置、键盘回焦、带数据诊断及 Developer/Standard。Space 72 已释放。 [目标定位](../../../artifacts/webflow-r7-20261205-01a24563/ego-binding.json) · [加载身份](../../../artifacts/webflow-r7-20261205-01a24563/ego-launcher-identity.json) · [释放回执](../../../artifacts/webflow-r7-20261205-01a24563/ego-finish.log)
- **预览与窄侧栏。** 原离线 HTML 在 Ego 留存 320px/380px 两档共 16 张图和下载 JSON。隔离 CFT 留存同候选的两档待批、来源 A、时间线及原请求图。逐档目视观察到长 ID 换行，关键控件可达，未见横向溢出。预览展示模拟结果未知，CFT 读回原账本的待批状态。Ego 实载逐项对照仍待完成。 [预览回执](../../../artifacts/webflow-r7-20261205-01a24563/preview-receipt.json) · [CFT 320px](../../../artifacts/webflow-r7-20261205-01a24563/negative/lost-ack-0a6ced30325b-1c4e0dd9/original-query-320.png) · [CFT 380px](../../../artifacts/webflow-r7-20261205-01a24563/negative/lost-ack-0a6ced30325b-1c4e0dd9/original-query-380.png)
- **R7 隔离 CFT 原可信入口通过。** 新 A 单击「仅本次拟稿」，许可与原文档交接各一次。Request `30fd3aba-043d-4116-b5d1-bbd9378046ad` 经「当前任务 → 查询原请求」读回同一 Run `3d7c8790-768f-4d1c-96d9-dd9ca41f8ef4` 与持久 Result `75606805-368f-4215-9a99-c0d75ed0ec09`，资源释放计数 1。B 草稿逐字一致，B 发送 0，A 草稿与消息未再改变，持续授权字节一致。另一新 A 的 Request `15de8d6e-5ebf-4016-ab82-14d1b2868578` 取消后按原请求读回 revoked，许可、交接、派发、Run、Result 和 B 均为 0。早一次同候选验证完成拟稿后，诊断摘要曾返回「读取范围未知」，该入口的已完成查询仍待复核。 [批准回执](../../../artifacts/webflow-r7-20261205-01a24563/r7-approve-07f46943-0e48-4936-96cb-dde2426aa046/receipt.json) · [取消回执](../../../artifacts/webflow-r7-20261205-01a24563/r7-cancel-825393d9-559c-414d-8189-364bd3f9aace/receipt.json) · [诊断摘要复现](../../../artifacts/webflow-r7-20261205-01a24563/r7-approve-389d0fb4-277a-4a03-acc0-d961cc3ab8d0/failure.json)
- **UNKNOWN 零重放。** 新离线丢 ACK 夹具只转交一次入站消息。查询、刷新和返回时间线回焦保持原 Request `d822920c-508b-4bb0-9047-dbfe3ee14112`，前后均为 1 Request、0 Run、0 Result、0 B，原 A 和持久状态一致。定向 Node 307/307 通过，覆盖错来源、过期审阅、取消、交接丢 ACK 及只读对账。 [原生丢 ACK 回执](../../../artifacts/webflow-r7-20261205-01a24563/negative/lost-ack-0a6ced30325b-1c4e0dd9/event-receipt.json) · [Node 回执](../../../artifacts/webflow-r7-20261205-01a24563/r7-node.tap)

- **同候选独立评审 78/100，未达到严格大于 95 的门槛。** 原事件链路量表分项为信息层级 24/25、操作与状态 16/25、视觉与空间 19/20、可访问性 14/20、范围与回归 5/10。Ego 同候选回归缺 5 分，其余满分时上限为 95/100。当前还缺同候选的完整双宽状态对照、实际复制／下载、设置键盘链及临时状态保留。补测记录了鼠标打开设置时焦点到返回按钮，关闭时回到齿轮。Enter 驱动没有发送字符事件，该次结果不足以判定键盘行为。修正驱动后现有 watcher 已发布新 revision，原候选评分不随之迁移。 [原量表](../preview/runtime-review-rubric.md) · [设置补测回执](../../../artifacts/webflow-r7-20261205-01a24563/r7-settings-12538ff3-6130-4991-88f6-d68a2aaf0d24/failure.json)

##### 持续开发 · 设置状态保留与同候选 R7 回执（2026-12-05）

持续开发 watcher PID 66940 发布 `99b01ed40c4f8279049bbd242faf6f939024b13a309f52b03bae371cbc417ba3`。隔离 CFT 155.0.8059.39 从 `dist/development` 实载，侧栏和 Worker 读回固定 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、相同 applied revision 和开发服务 43119 连接。

- **工具设置。** 上一候选 `41bea7ae9c26…` 的原生侧栏可通过鼠标和 Enter 往返齿轮，但会丢失诊断 Tab、筛选、滚动位置和原 Request。Host 在设置期间保留同一工具实例的导航归属，可信 Web Flow 诊断工作区隐藏期间保留状态。当前候选两种打开方式都把焦点移到返回按钮，退出后回焦齿轮，同时保留诊断 Tab、筛选 `Web Flow`、滚动位置 140 和原 Request `a9ae63a6-f7ee-4114-b45b-72d2c941ec2c`。另一待批夹具的脚本筛选、未提交授权草稿及账本往返一致。 [工具设置回执](../../../artifacts/webflow-r7-20261205-01a24563/r7-settings-4ef2db1f-326c-470e-9e71-79a24a0156a4/receipt.json) · [筛选与草稿读回](../../../artifacts/webflow-r7-20261205-01a24563/draft-reconciliation-17598245/settings-evidence.json)
- **带数据诊断和双宽对照。** 原离线 HTML 留存 320px、380px 各 8 张图及下载回执。当前候选 CFT 同宽验证了待批、来源页 A、展开执行阶段和时间线、拒绝、查询原 Request、键盘回焦及零横向溢出。320px 下真实任务 ID 会换行，「查询原请求」仍完整可见。原审批 Escape 回焦已记录。两宽的系统剪贴板中，拒绝日志逐字节匹配实际下载，单事件逐字节匹配下载中的对应记录。复制和下载有可见反馈，原剪贴板已恢复，账本及原 A 无变化。坏 JSON 止于协议识别，未安装止于脚本匹配。 [离线预览](../../../artifacts/webflow-r7-20261205-01a24563/preview-receipt.json) · [待批、键盘和下载](../../../artifacts/webflow-r7-20261205-01a24563/draft-reconciliation-17598245/event-receipt.json) · [拒绝、复制与下载](../../../artifacts/webflow-r7-20261205-01a24563/current-clipboard/rejected-99b01ed40c4f-369bef53/event-receipt.json) · [坏 JSON](../../../artifacts/webflow-r7-20261205-01a24563/negative/bad-json-99b01ed40c4f-b70ebacd/event-receipt.json) · [未安装](../../../artifacts/webflow-r7-20261205-01a24563/negative/uninstalled-99b01ed40c4f-8504e95c/event-receipt.json)
- **R7 单次拟稿。** 新 A 经过原可信侧栏对 Request `bff6e71c-a400-432f-9e1d-de236b98fe5e` 单击一次「仅本次拟稿」。经「当前任务 → 查询原请求」读回 Run `be67f4ff-9a55-429e-99b6-3e0d8830fe92`、持久 Result `8f8fd205-142b-4e6d-88da-913b7b59c27c` 和已释放，资源释放日记计数 1。B 草稿逐字一致，发送及发送按钮点击均为 0。A 草稿与消息及持续授权存储保持一致。独立新 A 的 Request `23466d42-aaaa-4c60-b73e-d1b6e3cf786e` 取消后只读查回 revoked，许可、交接、派发、Run、Result、B 均为 0。 [单次批准](../../../artifacts/webflow-r7-20261205-01a24563/r7-approve-05bbb8fe-ff44-43d9-be9a-9e7d2d4701a8/receipt.json) · [单次取消](../../../artifacts/webflow-r7-20261205-01a24563/r7-cancel-f955aab4-fa26-4ded-b14a-feed33e7a57e/receipt.json)
- **UNKNOWN。** 新丢 ACK 夹具的 Request `d9ff5e33-461a-421e-a1dc-4931bcd3c7f3` 只转交一次。查询、刷新、返回时间线回焦后仍为同一 Request，前后均为 1 Request、0 Run、0 Result、0 B。 [原请求账本回执](../../../artifacts/webflow-r7-20261205-01a24563/negative/lost-ack-99b01ed40c4f-26c86568/event-receipt.json)
- **Ego 恢复条件与验收缺口。** Ego 0.6.4.28 的 Space 72 已打开真实侧栏并关联 Chrome Context、Target 与 Worker。侧栏未列入公开 `pages()`／`tabs()`，目标为 `managed:false`、`adoptable:false`。Space 已释放。待 Ego 公开入口能绑定同一原生侧栏文档，从「扩展 → Web Flow → 工具设置」核对加载路径、ID、serve、applied revision 与 Worker，再完成 Developer 四项、Standard 三项、320px/380px 实载对照及独立复评。当前候选的诊断摘要完成态和 Standard 原生回归仍待验证。量表的 Ego 回归占 5 分，缺该项时上限为 95/100。 [绑定复现](../../../artifacts/webflow-r7-20261205-01a24563/ego-binding.json) · [原量表](../preview/runtime-review-rubric.md)
- **定向代码检查。** 宿主 JS 语法及设置相关回归 2/2 通过。较宽的 Header 过滤组为 6 通过、5 失败，仅恢复本轮宿主导航差量后结果相同。

独立评审按事件诊断原量表校准为 **91/100**，未达到严格大于 95/100。

| 分项 | 得分 | 剩余缺口 |
| --- | --- | --- |
| 信息层级与阅读顺序 | 25/25 | 原生时间线、关联 ID、错误码和落盘 JSON 已核对。 |
| 操作与状态理解 | 23/25 | 诊断摘要读回已完成结果与模拟日志清理取消／确认待核。 |
| 视觉与空间 | 19/20 | 原生无数据空态与 R7 单次取消尚缺完整双宽对照。 |
| 本轮受影响的可访问性 | 19/20 | 诊断异步刷新期间的焦点保持待核。 |
| 范围与回归证据 | 5/10 | 两宽剪贴板与下载已读回。Ego 同候选原生回归缺 5 分。 |

收尾时 watcher 已发布 `fa0240ba3708ffee65848c2f6ff7fffafd1590789cd3e7c768117e7310e94e9f`。与上述回执的文件清单对比，变动为 `agents/page-relay.js` 和 `framework/sdk-resources.json`。上述实载回执与独立评分均归 `99b01ed40c4f…`。

##### 持续开发 · 当前候选的完成态诊断与 R7 回执（2026-12-05）

隔离 CFT 155.0.8059.39 使用 `dist/development` 发布的 `fa0240ba3708ffee65848c2f6ff7fffafd1590789cd3e7c768117e7310e94e9f`。批准、取消和丢 ACK 逐条使用新的 HTTPS 回环夹具。

- 可信「仅本次拟稿」单击一次。原 Request `b4e686eb-6a03-4647-bc40-49971c4e0809` 从「当前任务 → 查询原请求」读回 Run `0e32c31a-821c-4b84-9279-1d4662c12388` 与持久 Result `12928248-38f4-46ed-ae02-79084cdb9dc0`。资源释放计数 1，B 草稿逐字一致，发送及发送按钮点击均为 0，A 和持续授权存储保持一致。 [批准回执](../../../artifacts/webflow-r7-20261205-01a24563/r7-approve-919a0af6-7d0a-4602-a756-a999c36e7ea8/receipt.json)
- 切到 B 后诊断摘要清除读取范围。重新选中原来源页 A，从主诊断「返回事件时间线 → 查询原请求」读回同一 Request、Run、Result。点击「刷新诊断」，两个核对时间从 17:46:28 更新到 17:46:29，焦点仍在「刷新诊断」。已有来源围栏继续生效，此验证未修改产品源码。 [终态摘要截图](../../../artifacts/webflow-r7-20261205-01a24563/r7-approve-919a0af6-7d0a-4602-a756-a999c36e7ea8/diagnostic-completed-after-refresh.png)
- 新 Request `b132aec2-bcaa-4df8-89bf-426b7e111e5a` 取消后查回 `revoked`。许可、交接、派发、Run、Result 和 B 均为 0。 [取消回执](../../../artifacts/webflow-r7-20261205-01a24563/r7-cancel-c321adb4-abf2-48db-b3df-d64a086d64b1/receipt.json)
- 丢 ACK 夹具只尝试并转交一次。查询、刷新和返回均保留 Request `88a2ee75-3e63-442e-a660-5ea868c1ab73`，账本前后均为 1 Request、0 Run、0 Result、0 B。 [UNKNOWN 回执](../../../artifacts/webflow-r7-20261205-01a24563/negative/lost-ack-fa0240ba3708-a9cdf582/event-receipt.json)

Ego 本机仍为 0.6.4.28，公开接口仍缺原生侧栏绑定入口。`fa0240ba3708…` 尚缺 Ego 实载设置与双宽交互回归及同候选独立评分，最近一次评审 91/100 归 `99b01ed40c4f…`。

##### 持续开发 · 同候选补验与独立复评（2026-12-05，01a245a1）

隔离 CFT 155.0.8059.39 从仓库 `dist/development` 加载 `3583b2710e3927e027d6bc6a8d63211330cf70091c5226e9caf2edff50df3a3d`，实际 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、Worker `sw.js`、Vite serve `localhost:43119` 与 applied revision 均实读。Ego 0.6.4.28 的 TaskSpace 80 打开了原生侧栏，实读同一应用 revision 和 Worker。Chrome `SIDE_PANEL` 文档能与 Target URL 对上，Ego 公开 `pages()`／`tabs()` 仅返回任务启动页，无法在该原生侧栏进入 Web Flow。TaskSpace 和桌面租约已释放。 [绑定复现](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/ego-binding-final.json) · [应用 revision](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/ego-applied.json)

- **R7 单次拟稿。** 原可信入口「仅本次拟稿」收到一次 `isTrusted:true` 点击。回到来源 A 查询，读回同一 Request `336b1fc3-e266-4103-aa71-5fc36f73a86d`、Run `b626b8d4-e6ef-4d4c-b22f-a5b9d1e3e5cd`、持久 Result `3a169a98-7ec3-46cc-8f0b-e7435df2ee91`，资源释放计数为 1。B 草稿哈希一致，发送与发送按钮点击均为 0，持续授权存储一致。刷新诊断保留焦点。 [批准回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/r7-approve-999eae4a-40c9-47e4-b9c7-7e9270ceeb3e/receipt.json)
- **取消与丢 ACK。** 独立 Request `cdd18b78-53fd-486c-a52e-3201b6a73ee0` 双宽可操作，取消后为 `revoked`，派发、Run、Result 和 B 均为 0。新丢 ACK 夹具只转交一次。查询与刷新继续引用 Request `7115c4b6-fd7d-480f-b236-c08aef60d2c9`，前后均为 1 Request、0 Run、0 Result、0 B，恢复时读回原待批请求。执行结果 UNKNOWN 的只读观察来自离线预览与组件夹具。 [取消回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/r7-cancel-6b362efe-9ea5-4615-8201-3fe7fdf552f2/receipt.json) · [丢 ACK 回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/negative/lost-ack-3583b2710e39-21fcb916/event-receipt.json)
- **设置与键盘。** Developer 四项导航，鼠标和 Enter 均能进入设置，退出后回焦齿轮，筛选、选中 Request、滚动和未提交授权草稿保持。补测以纯 Tab／Enter 展开事件链路，两宽的标题前后均处在视口内并显示键盘焦点。早期截图把阶段列表滚到顶部，裁切发生在取景步骤。 [设置回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-8405e266/event-receipt.json) · [键盘回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-b849fce1/event-receipt.json) · [键盘 320px](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-b849fce1/chain-focus-before-scrolling-320.png) · [键盘 380px](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-b849fce1/chain-focus-before-scrolling-380.png)
- 产品诊断只读。离线预览在两宽模拟取消后保留 10 项，确认后剩 0 项，均回焦。组件模拟独立于产品。隔离 CFT 通过本地剪贴板适配器读回复制内容，和真实下载字节一致，系统剪贴板待验。 [预览回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-receipt.json) · [组件夹具](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/component-ego.log) · [复制与下载回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-4792106d/event-receipt.json)

以下截图来自原离线预览和同候选隔离 CFT。两宽几何读回未发现横向溢出，Ego 原生实载交互对照待验。

| 场景 | 320px | 380px |
| --- | --- | --- |
| 真实空日志 | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-empty-log-320.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/negative/bad-json-3583b2710e39-fd474cca/empty-log-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-empty-log-380.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/negative/bad-json-3583b2710e39-fd474cca/empty-log-380.png) |
| 待批与来源 A | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-pending-320.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-8405e266/event-pending-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-pending-380.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-8405e266/event-pending-380.png) |
| 拒绝（未安装） | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-rejected-320.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/negative/uninstalled-3583b2710e39-00db8748/event-uninstalled-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-rejected-380.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/negative/uninstalled-3583b2710e39-00db8748/event-uninstalled-380.png) |
| 展开时间线 | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-pending-timeline-320.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-8405e266/pending-timeline-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-pending-timeline-380.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-8405e266/pending-timeline-380.png) |
| 原 Request | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-original-request-320.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-8405e266/original-request-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-original-request-380.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-8405e266/original-request-380.png) |
| 下载反馈 | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-download-feedback-320.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-4792106d/download-feedback-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-download-feedback-380.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-4792106d/download-feedback-380.png) |
| 复制反馈 | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-copy-feedback-320.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-4792106d/copy-feedback-320-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-copy-feedback-380.png) · [CFT](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/draft-reconciliation-4792106d/copy-feedback-380-380.png) |

系统剪贴板补验使用独立拒绝夹具。两宽下载完成并读回 JSON。380px 读回实际系统剪贴板，内容与下载逐字节一致，原剪贴板恢复成功。320px 的前台验证失败，驱动在系统复制前停止；该宽度的复制反馈及内容另由本地适配器验证。 [系统剪贴板与下载回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/native-clipboard/rejected-3583b2710e39-b444987b/event-receipt.json)

**Standard 同源实载。** 复用原 WXT 构建器，在独立源码快照和输出守卫生成 Standard 静态开发包，SHA-256 为 `9df7f00c4ef18694f1d9061e71148db484a3972f3aca13424ed0a67094910602`。与 Developer 对照，38 个 Web Flow 模块、138 个共享宿主模块、可信样式及工具包字节一致。CFT 155.0.8059.39 实际加载该快照的 `dist/development`，扩展 ID 为 `koojeahkpmfmekiijggggjfkefabppgp`，Worker 为 `sw.js`，静态包没有 serve 连接。原生侧栏实见「概览／脚本／记录」和「运行与授权」，鼠标和键盘完成设置往返，返回聚焦原齿轮，未提交授权草稿保持，诊断入口为零。首次尝试记录了 URL 写入文档实例参数前的 Target；补测等待同一 Target 的 URL 与 Context 精确匹配。隔离 Profile 已清理。 [Standard 来源回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/source-receipt.json) · [实载回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/native-receipt.json) · [第一轮驱动回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/native-first-attempt.json)

| Standard | 320px | 380px |
| --- | --- | --- |
| 三项导航 | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-standard-320.png) · [实载](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/standard-overview-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-standard-380.png) · [实载](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/standard-overview-380.png) |
| 运行与授权 | [实载](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/standard-runtime-320.png) · [设置返回后的草稿](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/standard-draft-after-settings-320.png) | [实载](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/standard-runtime-380.png) · [设置返回后的草稿](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/standard-source-witness/standard-draft-after-settings-380.png) |

定向 R7 与诊断 Node 181/181，覆盖历史缺锚点 UNKNOWN 在重启后只读查询且不重新交付。设置定向 3/3。较宽测试组为 208 通过、1 文件级失败，`auto-settings-ui.test.mjs` 打印全部 27 项通过后未正常退出，已停止本任务的测试进程。 [R7 TAP](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/r7-node.tap) · [设置定向 TAP](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/settings-focused.tap) · [较宽测试组](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/directed-node-final.tap)

三位独立评审按原量表，先复核双宽键盘截取，再核对 Standard 实载、系统剪贴板、AX 状态和历史 UNKNOWN 定向证据。

| 分项 | McClintock | Aquinas | Hegel |
| --- | ---: | ---: | ---: |
| 信息层级与阅读顺序 /25 | 25 | 24 | 24 |
| 操作与状态理解 /25 | 24 | 25 | 24 |
| 视觉与空间 /20 | 18 | 18 | 18 |
| 可访问性 /20 | 20 | 20 | 19 |
| 范围与回归证据 /10 | 5 | 5 | 5 |
| **总分 /100** | **92** | **92** | **90** |

评审记录的共性差异为 320px 脚本 ID 换行较多、预览与实载的日志工具栏分别使用图标和文字。部分评审记录了丢 ACK 提示与待批状态的关联、空态按钮文案、从时间线到筛选的 Tab 路径，以及终态 UNKNOWN 的实载缺口。双宽下载和 380px 复制反馈已从 Chromium 无障碍树读回，屏幕阅读器实际播报待验。 [原量表](../preview/runtime-review-rubric.md#原主预览与-developer-事件诊断--2026-12-03)

**整体验收未完成。** Ego 默认运行服务 0.6.4.28 的公开 CDP 命令仅接受 Target／Browser 域，公开 adopt 只接受已列出的未受管 tab。本轮发现的原生侧栏不在该列表中。恢复条件是任务可用的 Ego 服务通过公开接口提供同一 `SIDE_PANEL` 的精确定向。Ego 回归项目缺 5 分，独立评分的上限仍为 95，要求严格大于 95。日常 watcher PID 66940 的候选在补验后仍为 `3583b2710e39…`。本轮写入此证据段与本机 artifacts，保留原共享宿主、业务源码及发布 owner。官网发送、历史请求补跑、production 矩阵继续延期。

##### 同候选离线日志工具栏补验（2026-12-05，01a245a1）

离线预览使用与 Developer 实载相同的可见文案「复制当前日志」和「导出 JSON」，保留预览专用的日志清理操作。预览 HTML SHA-256 为 `98acd6ecf8051e797b24bbb5cf7d4144aa96eef4e30e996a39b9331b31faccb5`，配对的实载 revision 仍为 `3583b2710e3927e027d6bc6a8d63211330cf70091c5226e9caf2edff50df3a3d`，磁盘 162 项产物与 marker 校验一致。Ego 0.6.4.28 的 TaskSpace 84 完成离线预览验证后已关闭。 [新版预览回执与 26 张截图索引](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-labeled-toolbar/preview-receipt.json)

| 日志操作 | 320px | 380px |
| --- | --- | --- |
| 复制反馈 | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-labeled-toolbar/preview-copy-feedback-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-labeled-toolbar/preview-copy-feedback-380.png) |
| 下载反馈 | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-labeled-toolbar/preview-download-feedback-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-labeled-toolbar/preview-download-feedback-380.png) |
| 键盘清理确认 | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-labeled-toolbar/preview-clear-confirmation-320.png) | [预览](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/preview-labeled-toolbar/preview-clear-confirmation-380.png) |

两宽预览日志的复制适配器内容与浏览器真实下载逐字节一致。取消保留 10 条，确认后剩 0 条，两次操作均回焦清理按钮。两宽各场景的面板均无横向溢出。

##### 同候选终态 UNKNOWN 只读补验（2026-12-05，01a245a1）

隔离 CFT 原生 `SIDE_PANEL` 从 `dist/development` 实载同一 revision，ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，已连接 serve。离线来源 A 先得到一笔正常待批 Request，再在该隔离 Profile 的存储中合成一小时前已领用且缺 Run 的终态。记录的批准时间与领用状态均为合成数据。侧栏查询与刷新均读回 `8b080e0a-c060-43e3-908a-b0d04d8e8d9f` 和「派发未知」，返回时回焦「查询原请求」。操作前后的账本和命令日志逐项相同，均为 1 Request、0 Run、0 Result，原 A 的内容与未发送草稿未变化，新 B 为 0。准入探针总计一次初始转交，查询刷新后计数仍为 1。R7 可信单次批准使用上节的独立回执。 [账本与侧栏回执](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/terminal-unknown-witness/terminal-unknown-3583b2710e39-70f72b82/event-receipt.json) · [320px](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/terminal-unknown-witness/terminal-unknown-3583b2710e39-70f72b82/original-query-320.png) · [380px](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/terminal-unknown-witness/terminal-unknown-3583b2710e39-70f72b82/original-query-380.png)

三位评审依据同一候选、新版离线预览和终态 UNKNOWN 回执独立复评。

| 分项 | McClintock | Aquinas | Hegel |
| --- | ---: | ---: | ---: |
| 信息层级与阅读顺序 /25 | 25 | 24 | 24 |
| 操作与状态理解 /25 | 25 | 25 | 25 |
| 视觉与空间 /20 | 19 | 19 | 19 |
| 可访问性 /20 | 20 | 20 | 19 |
| 范围与回归证据 /10 | 5 | 5 | 5 |
| **总分 /100** | **94** | **93** | **92** |

共同扣分为 320px 实载脚本 ID 换成三行和 Ego 原生回归缺证。个别评审还记录了诊断空态主按钮指向空日志、丢 ACK 与待批状态间的解释、展开后正向 Tab 回筛选的步数。Ego 默认服务 0.6.4.28 仍存在公开绑定缺口，独立评审上限为 95，严格大于 95 的验收仍待完成。 [原量表](../preview/runtime-review-rubric.md#原主预览与-developer-事件诊断--2026-12-03) · [Ego 绑定复现](../../../artifacts/webflow-r7-20261205-01a245a1.A1ylkf/ego-binding-final.json)

##### Developer 设置与诊断续验（2026-12-05，01a245e9）

持续开发候选 `da7949406c122b3b0f67c68817a2c01232b93da32e79370e9ff6c49c9dc8db41` 由原 PID 66940 发布至 `dist/development`，serve 仍为 `127.0.0.1:43119`。Ego 默认服务 0.6.4.28 已通过公开 CDP 精确绑定 Chrome 原生 `SIDE_PANEL`，读回当前 applied revision、Developer 2.0.8、扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf` 与 Worker `sw.js`。两宽的鼠标与键盘设置往返、齿轮回焦、脚本 Tab 选中与未提交授权草稿保留均通过。原生不适用空态没有通往空日志的动作。 [候选证据索引](../../../artifacts/webflow-acceptance-20261205-01a245e9/acceptance-index.md)

原隔离 CFT 在同一候选通过单次拟稿、独立取消、合成终态 UNKNOWN 只读查询与丢 ACK 待批原请求核验。双宽脚本 ID 完整呈现，展开诊断时间线后一次 Tab 可达「返回筛选」。同源 Standard 静态开发包实载原三页及「运行与授权」，通过设置往返与草稿保持。离线预览保留模拟清理的取消与确认、双宽键盘轨迹和下载回执。 [R7 原账本](../../../artifacts/webflow-acceptance-20261205-01a245e9/r7-ledger-index.md) · [Standard 同源与实载](../../../artifacts/webflow-acceptance-20261205-01a245e9/standard-source-witness/source-receipt.json) · [离线预览回执](../../../artifacts/webflow-acceptance-20261205-01a245e9/preview-aligned/preview-receipt.json)

接续在同一候选的隔离 CFT 原生侧栏补验有数据时的工具设置。320px 和 380px 均保留选中的诊断页签、搜索词「Web Flow」、已查询的原 Request 和滚动位置 140。鼠标和键盘退出均回到齿轮，键盘焦点可见，无横向溢出，夹具零批准。原 R7 账本继续引用。 [设置回执与双宽截图](../../../artifacts/webflow-acceptance-20261205-01a245e9/acceptance-index.md#设置与双宽诊断)

整体验收未完成。原 Ego Space 85 的设置证据仍适用。本次 Space 86 的目录页报侧栏已打开，但任务窗口自己的侧栏文档为隐藏、宽度 0。Ego 允许创建临时 CDP Context，拒绝在其中创建测试目标，空间与 Context 均已释放。仍需任务专属 Ego 环境运行原离线 HTTPS 夹具并阻断外网，再补同状态双宽原生证据、含数据的设置保持、原 Request 回焦、原生复制与下载。三位评审在证据齐备后按原量表独立评分，每位须严格大于 95/100，当前候选无新分。官网发送、历史请求补跑、正式发布和 production 矩阵继续延期。 [入口和证据判定](../../../artifacts/webflow-acceptance-20261205-01a245e9/acceptance-index.md#入口夹具与判定) · [原量表](../preview/runtime-review-rubric.md#原主预览与-developer-事件诊断--2026-12-03)

##### WF-20261203-R4 解耦重构与安全闭环对齐记录（Phase 0 · 2026-12-10）

- **执行卡对齐（`WF-20261203-R4`）**：保留单向四层事件驱动架构（固定网页协议监听 → 框架验真与注册表路由 → WebFlow SW 协调器 → 单一 Authority 隔离执行）；保持 `R12.1` 逐候选 `OneShotRequestPermit` 默认模式（`PORTABLE-WORKFLOW-DECISIONS.zh-CN.md §7.6` 无人值守常驻授权标记 `GATED_BY_R12_1_PRODUCT_DECISION`），复用 `webflow.task.intent.v2` 与 `opendesk.workflow.handoff.v2`（遵守第 391 行禁擅自新造 `handoff.v3`）；保留共享可信 `TaskRunSheet`、`browser.events.read/close` 边界、R2 Toast 三态独立提示与 `REVIEWED_BUILTIN_TASK_RELEASES` 密码学 pin（同时按 2026-11-04 规则解除单版本/官方 Catalog 运行时阻塞）。Phase 0 已修正 `projects/webflow/trusted/{serial-two-step-run,issue-workflow-authorization}.js` 的 `tx.put('frameworkKV', value, key)` 参数倒置缺陷，并补充接入真实 `src/platform/storage/idb.js` `transact()` 的 `webflow-idb-wrapper.test.mjs`。
- **`SDK_GAP_NOT_PROVEN`（Phase 0 缺口登记，供后续平台 owner 阶段按证闭环）**：
  - **G1（`FR-03` 动态任务委派：`tasks.list` + Lock B）**：既有运行时仅面向固定 `tool.config.json` 委托与受限读取，`delegation-contract.js` 尚未暴露沙箱只读 `tasks.list`，且 IDB `frameworkKV` 缺少绑定 epoch/hash/generation 的 `task-delegation-scope:${canonical([namespace, appId])}` 双锁校验（Lock B），`tasks.configure` 与 `openTaskRunSheet` 的 `owned` target 传参及受校验 `params v2` 仍待打通。
  - **G2（R1.1 IDB v3 隔离 `diagnostics` Store）**：`src/platform/storage/{idb.js,index.js}` 当前上限为 DB v2；因多处（如 `authority-projection.js`）对 `frameworkKV` 执行 `tx.all('frameworkKV')` 全表扫描，R1.1 观测/诊断条目不能写入 `frameworkKV`，亟需 IDB v3 独立有界 `diagnostics` Store（保留 `V2_STORE_SCHEMA` 兼容及 `v1->v3` / `v2->v3` 无损备份升级）与 F1–F5 受控导出链。

## 本机 Codex 入口调整（2026-11-30）

- Web Flow 主界面移除临时按钮。侧栏和独立应用页通过右上角「工具设置 → 本机 Codex 设置」打开原本机连接页面。改动归固定 Web Flow 控件、React 宿主设置区与对应源码锁。
- 组件定向测试及固定源码校验通过。侧栏与独立页的源码渲染均核对主界面无入口、设置页恰好一个入口。ego 的已安装实例复现旧布局并核对原设置目标，开发服务仍提供旧构建 `8e7873786da7`。下一步是待现有 watcher 发布新构建后，从齿轮点开新入口并核对目标。

## Web Flow Observability / Diagnostics R1.1 专项接续（2026-11-30）

- **任务 ID：** OD-WEBFLOW-OBSERVABILITY-R1.1-DESIGN-CLOSURE。
- **目标：** 让 ChatGPT 页面发现、Observer、回复识别、协议、Runtime Messaging、Service Worker、原 Ledger、原 Run/Result、原交付形成可追踪、可诊断、可独立测试的事件链。
- **本轮已完成：** 基于最新 main 4d4e3eba57bbde5cb3e1715980b14779ff18fb5a 核对原源码审计基线；补充了真实调用链、局部诊断边界、三页 UI、SDK 缺口、宿主 Debug 与 Web Flow 诊断区分，以及 Standard/Developer Edition 现状。
- **文档：** [源码差量与缺口](core-runtime/ARCHITECTURE-AUDIT.zh-CN.md) · [R1.1 诊断架构补强](core-runtime/CORE-RUNTIME-DESIGN.zh-CN.md) · [事件链与 UI 验收矩阵](core-runtime/ACCEPTANCE-MATRIX.zh-CN.md) · [新对话独立审计提示词](core-runtime/OBSERVABILITY-R1.1-REVIEW-PROMPT.zh-CN.md)。
- **状态：** 仅更新设计文档；没有修改生产代码、Manifest、权限、Task、Ledger、Authority、Runner；没有执行 Node、构建、真实 Chrome 或 ChatGPT 测试。产品仍 NOT_ACCEPTED。
- **评分：** R1 初始设计自评 90.5/100；R1.1 补强后的多角色桌面评审估分 95.8/100。该分数仅代表设计文档的内部模拟评审，不是外部独立专家签署，也不是产品实测评分。真实实现和产品评分 NOT_SCORED。
- **下一步：** 在新对话复制 OBSERVABILITY-R1.1-REVIEW-PROMPT.zh-CN.md，要求独立反方复核最新 main、SDK、存储、Edition gate 和完整事件链；先收敛设计与评分，再生成独立的最小实施提示词。不得与 R1.1-DEFAULT-READY 的核心默认可用执行卡混为一项，也不得重复 R12.1。

---

## 并行专题设计入口：Web Flow 核心默认可用与诊断 R1（2026-11-30）

> 2026-11-30 原页面增量：用户对独立诊断页评分约85，要求保留原页面。已将诊断增量并入 [原主预览](../preview/index.html)，旧独立 HTML 留作历史对照；原三页及业务函数保留。JS 语法与模拟 DOM 交互通过，真实整合预览 Chromium/产品验收未测。后续仍先完善 F1–F5 底层框架，不重复实现原三页及 R12.1。

- 这是独立核心运行体系设计交接，不替代下面 R12.1 执行卡，不宣称旧 goal 已暂停或已验收。唯一产品 owner 仍为 projects/webflow。
- [源码审计](core-runtime/ARCHITECTURE-AUDIT.zh-CN.md) · [运行体系设计](core-runtime/CORE-RUNTIME-DESIGN.zh-CN.md) · [测试与评分门禁](core-runtime/ACCEPTANCE-MATRIX.zh-CN.md) · [R1.1 接续执行提示词](core-runtime/CODEX-R1.1-DEFAULT-READY-PROMPT.zh-CN.md)。
- 本轮已完成主要源码审计与设计候选。Web Flow 随包预装声明已证实，核心任务默认供应、独立就绪及诊断尚未完成验证；实际产品 NOT_ACCEPTED，设计初评 90.5/100。无新构建、Node、Chrome或性能实测；仅写文档。
- 下一条独立操作：全新真实 Chrome 配置安装扩展、侧栏关闭，检查核心注册与 ChatGPT 监听/必要Task，采集原始基线，再修复真实阻塞。优先本地核心路径、任务供应与升级兼容，不重复研发 R12.1 回填。完整 UI/日志及最终性能留后续批次。证据与进度仍登记本执行计划。
- **最新优先级（2026-11-30）：先完善真实底层框架，不先开发诊断 UI。** 按核心交付与注册 → Runtime 就绪 → 页面监听 → 原任务接入与执行 → 最小真实诊断读取证据推进；详细职责及边界见 [运行体系设计文末框架先行合同](core-runtime/CORE-RUNTIME-DESIGN.zh-CN.md)；原 R1.1 提示词已原位更新，避免竞争合同。新增 [独立交互预览 HTML](../preview/core-runtime-diagnostics-r1.html)，Standard 三页 / Developer 四页切换，154 个模拟布局组合和主要交互通过，系统剪贴板未测；未改业务、未运行真实扩展与 ChatGPT 验收，不升级产品评分。原 preview/index.html 保持不变。Observability 专项独立审查仍保留。


### R1.1 实施进度 · OD-WEBFLOW-CORE-RUNTIME-R1.1-DEFAULT-READY（2026-11-30）

#### 2026-12-03 · R1.1-B Dev 目标与关键 UI 条件

**Dev 目标。** 在原 `npm run dev` 和 `dist/development` 上先让用户看清本条任务卡在哪一步，以及下一步可以做什么。用户入口为「扩展 → Web Flow → 运行与授权 → 当前任务」。开发入口为「调试 → 本地开发服务」，以已应用 revision、实际加载路径和扩展 ID 固定现场。原独立 Task 0.2.3 和可信执行链继续提供权威回执。

| UI 条件 | 可见通过条件 | 本轮证据 |
|---|---|---|
| 监听与待批准 | 侧栏关闭提交一个全新 V2 意图。重新打开后找到唯一持久 Request，显示“待批准 · 尚未执行”及准确参数和发送效果。批准前零 Run、零 B。 | 历史官网已证，当前 Dev 实载待验。 |
| 批准与执行 | 原可信手势批准一次。显示同一 Request 正在执行，能查询或停止原 Run。唯一 B，仅一次发送，待发送正文与批准文本完全一致。 | 历史官网已证，当前 Dev 实载待验。 |
| 可见终态 | 脚本结束但结果未核实，显示“脚本已结束 · 结果待核验”。已核实结果但未确认释放，显示“结果已保存 · 资源释放待核验”。同一 Run／Result 已核实且已释放后，`none` 显示“已完成 · 结果已保存 · 不需要回填”。原侧栏首次读到权威终态时清除 busy／Stop，保留结果入口。展开完整结果逐字节核对 B 回复，A 无回填。 | 状态摘要有定向 React DOM 回归。修复后同 revision、同侧栏的原生清理及耗时待验。 |
| 失败、停止和 UNKNOWN | 首屏可见原因与原请求入口。停止只针对同一 Run。UNKNOWN 只读查原 Request，刷新、切回侧栏或重开浏览器均零新增 Run、零补发。 | 复用已有定向证据。当前 Dev 实载先用项目回环夹具走一次可确定的终态，再验证同一请求的安全分支。 |

**本轮落点。** 已修改原可信当前任务摘要，首页与当前任务共用同一状态。现有 Dev watcher 存在，原日志显示并行 `task-intent-contract.js` 触发固定入口来源校验，当前已发布 revision 尚未包含这项 UI 修复。待正常 watcher 发布后，在原 Dev 侧栏按表留截图、原 Request／Run／Result 及首次终态读取时间。Ego 恢复、确认实载 revision 和原安装后，用一次新官网意图补证。正式验收与 87.17 的原六项独立初评仍见下文。

**Dev 可见状态核验。** 源码提交 53db8331a。提交快照的定向 UI 测试 89 项、来源核验 3 项通过。Ego 回环用原 React 侧栏和模拟回执，在同一任务面板读回「执行中」「脚本已结束 · 结果待核验」「结果已保存 · 资源释放待核验」「已完成 · 结果已保存 · 不需要回填」及「结果未知（UNKNOWN），请核对原请求」。传入已核实且已释放的回执后，面板移除「停止」并可展开完整夹具回复。UNKNOWN 保留「查询原请求」。[回环截图与回执](../../../artifacts/webflow-dev-status-53db8331a/ego-ui-receipt.json) · [完成态截图](../../../artifacts/webflow-dev-status-53db8331a/04-completed.png)

**当前生效状态。** 日常 Dev 发布为 BLOCKED，磁盘最后发布 revision 为 3fae073200cfeee8b0819a92bd745389df07d7ee45a48b24466c0ccb8e5853f5。首次读取真实终态后 busy／Stop 自动清理、站点新请求、对应耗时及本差量 CI 均为 NOT_TESTED。

#### 2026-12-03 · R1.1-B 官网结果复核与正式验收缺口

当前结论为 **官网开发业务 PASS，R1.1 正式验收 NOT_ACCEPTED**。从 `main` 交接 `944f67741` 快进到 `68a53a455`，新增五个提交仅调整文档。复核两笔独立的 12 月 1 日已登录官网开发运行，均经原可信批准调用当前冻结的 Task 0.2.3。本轮新实载预检在隔离 CFT 停于真人验证，在用户指定的 Ego 停于浏览器代理连接，A 提交、批准、B 提交均为零。

| 检查项 | 状态和证据 |
|---|---|
| SOURCE | **PASS**：两笔官网运行均核对独立 Task 0.2.3 的安装授权、Manifest SHA-256 `fb95e65808513aa3116cdeb7f6e87a4414a344721fe6e2e3dd3a9c045674c20b`、安装代次 5、`page.automation` 与唯一站点 `https://chatgpt.com`，无网络来源。原 Task 源码和冻结包仍归[独立资产目录](../../../task-packs/chatgpt.conversation.create/README.md)。 |
| NODE | **PASS**：指定三文件 12/12。当前共享工作区原路由读取、拒绝错误 Result、终态和 UNKNOWN 定向 10/10；首次升级、原安装事务、停用与卸载保留、单次准入、撤权、RunHost Stop 与零重放定向 11/11。后两组来自共享工作区。将最小终态补丁单独应用于提交快照后，运行完整 ChatGPT 后台入口测试 **105/105**，指定三文件 **12/12**。 |
| CI | **PASS**：主分支最新 AI Chat Bridge [46925565815](https://github.com/shopable-ai/opendesk-browser/actions/runs/46925565815) 在 `691dd9db7` 的两项 job 均通过，含独立包和跨消费者结果门禁。 |
| BUILD | **PASS**：CI 已构建此前的 production 包。含终态修复的 main 提交 `855b44265` 已用独立源码快照构建 GrayDove 2.0.7 Standard production，162 个文件，构建期间输入零漂移。保存后以原验证器复检，包摘要为 `5fba0f7156900ec53fc8fe5eabdb824e9e69bc6ddc2411ca02cc57b892f60853`，内置 0.2.3 与仓库冻结包逐字节一致。历史已验开发产物为 GrayDove Developer 2.0.7，唯一 watcher PID 91575 监听 43119/43120，隔离 Chrome 启动参数确认加载原 `dist/development`，扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，Worker 已应用 revision `349c8c7ae817f50e818c87c129f6d292164aed7d71683bcc17dd2afde6d9f86a` 与磁盘一致。该开发产物来自共享工作区。正式 production 实载 **NOT_TESTED**。[本机候选](../../../artifacts/webflow-ego-acceptance-20261203/production-855b44265/) · [构建回执](../../../artifacts/webflow-ego-acceptance-20261203/build-855b44265/build-production-latest.json) · [落盘后校验](../../../artifacts/webflow-ego-acceptance-20261203/build-855b44265/package-verification.txt) |
| CHROME | **PASS**：历史官网实测侧栏关闭仍识别并持久接收 V2，原可信侧栏批准后由独立 B 运行。**FAIL**：第二笔同 revision 的原侧栏显示完成时仍保留 busy 和 Stop，原 A 的只读终态查询返回 `E_WEB_TASK_SOURCE`。**BLOCKED**：按用户指定复用 Ego，任务空间 13 访问官网及公开对照页返回 ERR_PROXY_CONNECTION_FAILED。同一机器通过系统设置所指向的本地 HTTP 代理访问对照页返回 200。重新接管该空间后，官网仍在登录检查前失败，已保留报错画面并交还该空间。[Ego 重检截图](../../../artifacts/webflow-ego-acceptance-20261203/ego-proxy-recheck.png)本轮先前的隔离 CFT 154 预检到达官网真人验证页，0.2.3 在原目录显示 Available，现已释放该配置。 |
| BUSINESS | **PASS（12 月 1 日开发实载）**：两笔均是 `send:true`、`returnMode:none`。各自仅一条 Request、一次可信批准、一个 Run、一个独立 B、一条已实际发送的 B 用户消息和一个 Durable Result。B 发送文本逐字符等于批准正文，完整回复与持久 `replyText` 逐 UTF-8 字节相同。A 保留原提交，草稿为空、零回填，两笔 Run 均释放。修复后的官网复验 **BLOCKED**。 |
| PERFORMANCE | **PASS（两次开发样本计时）**：批准至 Durable Result 为 61.642 秒和 19.997 秒。历史夹具分位数仍归各候选。正式同候选官网时延分布及指标 **NOT_TESTED**。 |

| 12 月 1 日原身份 | 回复字节及 SHA-256 | 原生终态 |
|---|---|---|
| Request `1ac5de84-a4e6-44b5-a662-5d45565c0b99` / Run `834b85c7-6541-4b27-89ed-aa1c4a7bbbbc` / Result `e09897d2-b987-49bb-af37-5c4c752808b9` | 86 字节 · `612b85974fb58bc3b0316764754603387c49134b5df11c5fb0d41add761b15de` | 批准在 `ddd0672f009e`，B 复读和终态截图在 `c00ed7699d3b`；终态可读，原侧栏就地清理过程缺证。 |
| Request `4b588884-1b91-4e1e-aad7-fe9e4f9abf79` / Run `b733a003-e706-4673-853f-ac6c3416f2e5` / Result `b5f9a659-adad-4250-88e9-8e3236ab3949` | 63 字节 · `d2cee65de421bd79f77381abda51758d874d47cea97aaf69ebb1ae22d0294d7d` | 批准到终态观察均为 `a0f9bd33762d0`；原侧栏同时显示“已完成”、busy 和 Stop。DOM 原始读回将同一回复 ID 列了两遍，按唯一 ID 判断后与持久消息身份一致。 |

- **本机原件。** [首笔回执](../../../artifacts/webflow-r11-dev-01a231d4/delivery-receipt.json) · [B 官网回复截图](../../../artifacts/webflow-r11-dev-01a231d4/02-b-reply.png) · [第二笔执行原件](../../../artifacts/webflow-r11-dev-01a231d4-same-revision/execution-1796136197499.json) · [原侧栏观察](../../../artifacts/webflow-r11-dev-01a231d4-same-revision/original-panel-observation.json) · [查询失败回执](../../../artifacts/webflow-r11-dev-01a231d4-same-revision/terminal-query-diagnosis.json)
- **历史 UNKNOWN 只读对账。** 原 Request `9631f561…61b4`、Run `8a1ed67c…056e`、失败 Result `1d84c472…e6ac`。12 月 1 日 17:13:27.122（北京时间）收到 B 创建回执；B 原 tab `1114146159`、document `690BF8845BF444FD60BCDF4F46BEE7CD`。17:13:32.386 最后一次持久读取显示空编辑器，17:13:32.397 的唯一 fill 派发返回 `No tab with id / E_EFFECT_UNKNOWN`。零 Send。17:13:46.717 原 Controller 因已找不到 B 而记录一次释放。该时点是资源释放时点。没有留存同 B 的移除事件和关闭者证据，关闭者、实际移除时间和 fill 副作用保持未知，未补批准或重放。[原 journal](../../../artifacts/webflow-r11-dev-01a230a9/official-marked/snapshot-2026-12-01T09-13-50.776Z.json) · [去敏对账](../../../artifacts/webflow-ego-acceptance-20261203/old-request-reconciliation.json)
- **安全与续验。** 历史隔离 Chrome 已覆盖权限撤回使待批准请求失效及原 Task 卸载；升级仅补从未安装、原 `reviewed` 事务续接、未知提交保持与停用/卸载保留有定向 Node 证据。同一修复候选的官网撤权、安装事务中断恢复和用户停用/卸载保持仍待原生验证。原侧栏故障已定位到 A 在同一顶层文档上进入会话后，终态查询读取了过期的 sender URL。本地 main 的提交 `010a295e5` 已从并行工作中单独提取该修复及专用回归。只读查询使用 Chrome 当前 frame，保留原 tab、顶层 documentId、路由和站点权限验证。回归覆盖同文档换路由、过期文档、跨站及撤权。后续在同一实际 revision 启用已审阅的 0.2.3 和合法登录配置，以一个全新意图复验原侧栏 busy/Stop 自动清理及剩余安全门禁，再进入 R1.2。[原只读查询](../../../src/page-events/web-task-ingress.js) · [原定向测试](../tests/chatgpt-background-ingress.test.mjs)
- **其他应用接入。** 复用已审阅的独立 Task 安装、原 Authority 与结果 adapter；消费者通过各自受限入口使用同一资产。[跨扩展消费合同](../../../docs/architecture/installed-controller-tasks-and-workflow-consumers.zh-CN.md) · [Web Flow 业务与源码归属](core-runtime/BUSINESS-SOURCE-ARCHITECTURE.zh-CN.md)

| 原六项独立评审维度 | 初评 / 100 | 本轮主要扣分 |
|---|---:|---|
| 核心交付与自动注册 | 92 | 同候选的新配置离线启动、官网首次交付证据缺口。 |
| Runtime 初始化与生命周期 | 88 | 原侧栏未清理，当前 production 的冷启动、自然休眠和官网唤醒待验。 |
| 页面识别与监听 | 88 | 官网同候选的 SPA／刷新恢复、原页面终态监听待验。 |
| 消息与实际执行 | 92 | 业务结果已完成，原侧栏终态与 Stop 未同步。 |
| 兼容、安全与恢复 | 82 | 同候选的 Stop、撤权、卸载和安装事务实机恢复不完整。 |
| 测试证据与性能 | 81 | 原生终态与截图证据有缺口，正式同候选性能预算与对比待验。 |
| **等权算术平均** | **87.17** | 523 ÷ 6，正式目标 ≥95。仍沿用这次独立初评，修复尚待同候选原生证据，正式评分为 NOT_SCORED。 |

六位独立 Codex 子评审各评一项，基于上述实证给出开发阶段产品初评。历史 95.8 属设计评审。当前正式产品评分仍为 `NOT_SCORED`，整体验收仍为 `NOT_ACCEPTED`。[正式验收矩阵](core-runtime/ACCEPTANCE-MATRIX.zh-CN.md)

#### 2026-12-03 · 最新 main 差量复核与独立 Task 回归门禁

- **当前范围。** 以实际 main `b2ac2e089441ba3318d41dbf6f348368f22a4f36`（较交接 `07623b0a35b7de5bc0b210df7ca534267cab5f4d` 前进 41 个提交）为读取基线。复用本卡 12-01 Chrome 新装、断网自动注册、Observer、自然休眠唤醒、真实官网持久候选及可信批准、离线完整 Result 字节核验等证据，不重复 F1–F5。上述证据绑定各原候选，不能视为最新 main 构建已通过。最新官方失败仍为原 B fill 时 `No tab with id / E_EFFECT_UNKNOWN`，零 Send 命令、released；原请求只查询，不重放，B 消失来源未证。0.2.3 官网无发送精确草稿准备已有记录，不等于 send:true 成功。
- **独立 owner 已明确。** `task-packs/chatgpt.conversation.create/` 持有脚本、不可变包与业务结果合同；Web Flow 复用原 Controller/Authority/RunHost。当前源码确认 0.2.3 为可选审阅安装、仅 Web Flow 显式 none，0.2.2 原 draft/send 不变。未改变任何生产代码或权限。
- **本次发现的实际回归。** Actions [46659736130](https://github.com/shopable-ai/opendesk-browser/actions/runs/46659736130) 的 `r10-reviewed-fixed-task-build` 在独立 Task 身份检查失败：旧预期仅含 0.2.2，实际可选目录已经包含 0.2.3。源码和冻结包的 sourceUtf8 逐字符一致，Git blob 分别为 `4728f0fac3ef77a5336f17466d5392856a6d5653`、`197119bafa1b7dd090734e5f91abd472e378ec71`；manifest 与目录 pin 一致，权限仅 page.automation、站点仅 https://chatgpt.com。历史七份迁移见证保持不变。
- **实际提交。** `40d5addd8c52dcfa485e97ba08fb5bd381561848` 修改 `tests/environment/independent-task-pack-identity.test.mjs`：增加新版本独立的源码/包 Git blob、sourceHash、权限、站点、显式供应与私有路径校验；精确更新可选版本及资源数量，拒绝重复业务副本。`691dd9db73fb69379816f41309ee733d93c0ba6e` 修改原 `.github/workflows/chatgpt-baidu-bridge-r20.yml`：关联源码/包/回归触发及原有 0.2.3 段落测试接入 CI。已通过 GitHub 读回两提交差量，未执行本机 Node 或新 Chrome；新 CI 在记录时尚未返回 run。旧 [Web Flow package 46659738676](https://github.com/shopable-ai/opendesk-browser/actions/runs/46659738676) 的 247/247 属先前 e7e7d63a3，不能冒充新测试 PASS。近邻 Standard/Developer package [46847936743](https://github.com/shopable-ai/opendesk-browser/actions/runs/46847936743) 另有 script-editor/真实 Chrome 失败，不在本专项无证据改动。
- **环境及评分。** 本次本机 CodexPro 返回 UNAVAILABLE/Connection failed，Desktop Browser status 返回 UNAVAILABLE/SSE 429；未操作用户浏览器、未发送官网消息、未重跑旧候选，未修改业务/诊断 UI。当前仍 NOT_ACCEPTED，六项及平均 NOT_SCORED。
- **下一条执行操作（本地 Codex）。** 读取最新 main 与本卡，先核对新 CI/独立 0.2.3 测试结果及真实 dev revision/Chrome 加载身份，使用现有合法隔离或获准已登录配置；先沿原 Controller/RunHost 的目标创建、绑定、导航、tab 移除、release 及 effect journal 只读核对原 UNKNOWN（能获得多少记录就保留多少），不猜测根因、不重放。以一个全新且独立的测试意图、单次可信批准、send:true/returnMode:none 验证真实 B，严格核对唯一 request/run/result、完整 B 回复与 Durable Result、A 零回填、release 及 busy/Stop 清理。只有确认了可复现失败才修原 owner 并跑定向回归；先完成真实官网成功，随后在独占配置补本卡未通过的撤权、升级/安装事务恢复、实际性能及六维评分。不重做已有 F1–F5、R12.1 或诊断 UI，不因回环 PASS 跳过官网门禁。

- **当前状态 · NOT_ACCEPTED（2026-12-01，owner 01a23099）。** 已登录 eGo 官网累计 A 发送 2 次、可信批准 1 次、B 发送 0 次；原请求在 fill 后进入 `effect_unknown`，只可查询。原 packaged Locator 段落修复与可选 Task 0.2.3 已有源码/Node 证据，新组合实载 Controller、官网完整结果及适用撤权尚未通过，六项及平均 `NOT_SCORED`。本轮先完善本卡目标与关键 UI 条件，再验证修复组合。下列各历史小节的“官网发送零次”“待登录”和旧包通过仅代表其当时观察，不覆盖本条及文末最新条件。
- **实际差量。** Worker 与可信侧栏复用原安装器及事务日志，从随包目录先提交 Web Flow。升级只补装可证实从未安装的 Web Flow。原操作停在提交前的精确 `reviewed` 阶段时继续同一事务及安装代次。已提交包只按原事务核对，无法确认的提交保留原状态。Worker 提前准备既有 Task Catalog，按原 0.2.2 包身份提供 `Available`；缺安装或版本冲突可在可信「运行与授权 → 当前任务」读取原因，再从「我的 → 任务目录」审阅 0.2.2。Task 安装审阅与当前候选执行批准分别保留。ChatGPT 固定脚本独立启动核心监听，回执分别报告 Content、Observer 和站点状态。
- **Chrome 实读。** Apple M2 Max、macOS 26.5.1、Chrome for Testing 155.0.8059.39。使用隔离目录的 Standard production 静态候选及临时新配置，侧栏始终关闭。原包来自 `cfffe8a79`，构建 SHA-256 `428b2742e467a82b615e47c34367ad8572d23f1ada937d6ec14c667115ad033a`，扩展 ID `celponomjeggjobpchlckpaahlebmipl`。改后包由该基线叠加本卡代码差量构建，SHA-256 `52e425d319fc62c0559fbaec65fc2088e403198bdb074e4c9097123f4872f29a`，扩展 ID `eepocnihlaogikdbjeefkakdeoebkokm`。官网访问触发验证页，实读已启用 Web Flow 1.0.1、Task 0.2.2 为 Available、contentReady 与 observerAttached 为 true、siteReady 为 false。隔离本地测试页三项均为 true。
- **性能样本。** 同设备、同 Chrome、每组 5 个全新配置，交替加载原包与改后包，同一固定本地页面响应保持 ChatGPT 匹配地址，去除网站响应差异。下表为毫秒，p50/p95 采用最近秩，5 个样本的 p95 为最大值。正式计时各 5/5 返回所需回执，零超时；早期直接 CDP 探针曾超时，先启用 Worker Runtime domain 后完成正式样本。存储就绪只代表 session 与 IndexedDB 可读。真实已登录页面监听、升级及首次执行耗时为 NOT_TESTED。

| 计时点 | 改前 p50 / p95 | 改后 p50 / p95 |
|---|---:|---:|
| 启动 Chrome 到发现 Worker | 878 / 1268 | 852 / 1054 |
| 启动 Chrome 到 Foundation 存储可读 | 1345 / 1815 | 1233 / 1433 |
| 启动 Chrome 到 Web Flow 注册启用 | 1862 / 2874 | 1231 / 1433 |
| 启动 Chrome 到 ChatGPT 0.2.2 Available | NOT_TESTED | 1233 / 1433 |
| 导航到固定 Content Script 注入 | 65 / 97 | 64 / 78 |
| 导航到 Worker 收到 Observer 回执 | NOT_TESTED | 271 / 318 |

- **回归。** 隔离快照的初轮定向回归 155/155；补齐事务中断及目录复用后，相关预装、后台 Task 校验和监听复跑 32/32。Task 初始化与市场可信安装检查通过；外部市场动态安装 9 个失败在原包源码复现同名断言。本轮源码检查、production 构建及包校验通过。覆盖了停用、卸载保留、版本、提交不明、防重放等源码保护；真实已登录撤权及原结果核对待验。
#### 2026-12-01 · R1.1 冻结候选与验收边界

- **实现。** 安装事件仅在持锁且读回证实标记未写入时重试一次。ChatGPT 0.2.2 候选能独立于默认任务批次失败进入 Available，旧安装和授权保持原身份。可信侧栏通过现有 Web Task 入口的 `diagnostics.snapshot` 读取 Worker boot、应用注册、Foundation、Task 能力和首个阻塞。应用启用、Foundation 就绪、Task 经审阅且通过 Authority 校验时才报告核心 READY。固定页面探针及原账本继续提供文档与请求状态。页面根节点替换时重绑同一 Observer。候选 ACK 15 秒未回时标记 UNKNOWN，保留原请求查询入口并忽略迟到确认。回归验证持久后超时只有一条待批准请求，零重发、零 Run。
- **异常注册。** 来源仍在但注册行缺失时报告 `E_WEBFLOW_REGISTRY_MISSING`。主动停用和待完成卸载分别显示。旧 `reviewed` 事务的随包版本或摘要变化，以及成功事务只剩来源历史，两种情形仍需按原安装记录核对，自动修复待续。Worker 与页面探针已验证可在侧栏关闭时工作，核心健康快照目前限可信侧栏读取。
- **冻结产物。** 从 `15d107e87` 加本卡差量构建的 Standard production 静态包共 151 文件，SHA-256 `6f4a1a189847d1b59ff707a533e1b6bfb2174dc6a07a3fee5fcc9b78cf169e0d`。构建输入无漂移，包校验通过，`npm run check` 核对了 1462 个源码、测试与构建文件，15 个定向测试文件共 331/331 通过。
- **真实 Chrome。** Chrome for Testing 155.0.8059.39，扩展 ID `hobncopbmnnkcbehehjkgglhmjjgbecl`。新配置、侧栏关闭时，官网与夹具的启动实读均显示 Web Flow 1.0.1 启用、Task 0.2.2 Available、Content 和 Observer 已就绪。官网触发人机验证，`siteReady:false`。夹具 `siteReady:true`。夹具 SPA 保留 documentId 并拒绝旧路由探针，刷新替换 documentId 并拒绝旧文档探针。Chrome 受控 Worker 重启后仍可读取注册、Available 和活动文档回执。另一次自然休眠观察 39 秒内未看到 Worker 停止，自然唤醒待验。
- **本候选单次用时。** 官网从 Chrome 启动到注册、Task Available 为 1123、1126 ms，从导航到 Observer 回执为 689 ms。夹具对应为 1165、1166、295 ms。上表五组配对数据仍归属先前两个摘要。本候选全链性能和登录后首次执行耗时待测。
- **状态与评分。** `NOT_ACCEPTED`。四个已登记的登录测试配置仍由其他对话持有。首个真实 V2 执行、实际撤权、结果字节核对和可信侧栏健康接口的原生读回待验。六项独立产品评分（核心交付、Runtime、监听、实际执行、兼容安全恢复、测试性能）及算术平均均为 `NOT_SCORED`。

#### 2026-12-01 · 首候选准入修复与同包 Chrome 复验

- **根因与修改。** R12.1 本地验收曾记录实站合法显式 V2 候选被拒为 `E_CHAT_FORMAT`。R1.1 冻结包中的同一个序列化读取器只接受旧四字段，导致页面在向后台发送前终止。当前改动精确接受原四字段与含 `returnMode` 的新五字段，并复用原严格协议和最终提交身份校验。新增回归覆盖旧格式、三种显式模式、额外字段、非法值及重复字段。Task 安装和候选执行分别保留原可信审阅。
- **候选身份。** 从 `5dd7559201ab54a9b722547a6de215573713d85a` 加本卡读取器和回归差量隔离构建 Standard production 静态包，151 文件，SHA-256 `fec02e53533e9275f40beb7026034ba3d9c247d8ac23fbb203be37fd311398ae`，构建输入无漂移。Chrome for Testing 155.0.8059.39 实际加载 ID `dhpjcddlbnmjmbekcjhlbdpafhgalkdc`。临时配置和构建输出独立于日常开发环境。
- **F1–F3 · 侧栏关闭。** 新配置自动注册并启用 Web Flow 1.0.1，Task 0.2.2 自动出现在 Available。本地夹具读回 Content、Observer、站点均就绪。SPA 保持 documentId 并拒绝旧路由，刷新生成新 documentId 并拒绝旧文档，受控重启 Worker 后仍能核对注册、Task 和当前文档。两次自然休眠观察中，待批准夹具在 39 秒内未看到 Worker 停止，未连接 Worker 调试器的新夹具在 46.0 秒内也未看到停止。自然唤醒待验。官网同包实读 Content 和 Observer 已就绪，浏览器出现人机验证，站点就绪为 false。
- **F4 · 候选前后对照。** 两组新配置使用同一 Chrome 和本地夹具，均通过浏览器可信点击提交并生成完整五字段回复。旧包 Worker 观测到 0 条候选，新包观测到 1 条来自顶层文档的 `auto-task`，参数为 `send:true`、`returnMode:"none"`。两次均只供应 Task，原账本均为 0 条。随后在真实任务目录审阅安装 0.2.2，关闭侧栏，以夹具新提交重复该场景。原账本读回唯一一条 prepared/pendingAuto 请求，绑定 0.2.2、顶层文档与原对话，请求 ID 为 dc88e526-5bec-4f5d-b6fa-f29464e072aa，Run 为 0，ChatGPT 标签为 1。夹具从点击提交到读到持久行用时 244 ms。持久 ACK 丢失、去重和提交栅栏有定向回归。官网持久 ACK、单次批准、真实 B、Durable Result 字节核对及 A 零回填仍待已登录配置。
- **F5 · 原生只读回执。** 真实 Chrome `SIDE_PANEL` 从 `diagnostics.snapshot` 读回 application=registered@1.0.1、baseRuntime=ready、taskCapability=review-required@0.2.2、总体 not-ready。首个阻塞为 `taskCapability/E_TASK_NOT_INSTALLED`。同地址的普通扩展标签调用被拒为 `E_WEB_TASK_SENDER`。在原任务目录核对 0.2.2 和站点范围并点击安装后，原生侧栏读回总体 ready、taskCapability=ready@0.2.2、failureReason=null。另一独立配置走「我的 → 管理任务 → 确认卸载」后，读回应用仍注册、Foundation ready、Task removed、总体 not-ready，首个阻塞为 taskCapability/E_TASK_REMOVED。此证据覆盖 Task 安装授权撤销。Chrome 站点权限撤销及已有请求被撤销后的官网行为待验。
- **检查和性能。** 修复前定向回归重现 `E_CHAT_FORMAT`，修复后 10 个定向测试文件共 271/271。源码检查核对 1462 文件，Standard production 构建及包校验通过。新包从 Chrome 启动到核心注册、Task Available 分别为官网 1028/1029 ms、夹具 1134/1152 ms，从导航到 Observer 回执分别为 764/208 ms，各为单样本。先前五组 p50/p95 仍归属上表两个旧摘要。本机同包回执为 native-task-ready.json、native-pending.json、native-revoke.json 和 chrome-natural-detached.json，位于 artifacts/webflow-r11-first-task.PDJRbM。登录后的执行耗时待测。
- **F1 安装历史与恢复。** Chrome 隔离夹具故障注入移除注册行但保留原来源时，新旧候选均读回 `E_WEBFLOW_REGISTRY_MISSING`。继续移除来源且保留原安装 epoch，旧候选误报 `E_TOOL_UNINSTALLED`，新候选读回 `attention / E_WEBFLOW_INSTALL_HISTORY_UNKNOWN`。Task 仍就绪，核心健康停止在 application，诊断读回后注册行、来源与 epoch 均符合夹具预期。原事务只有在来源、同一安装代次和原包字节可核对时才可评估恢复。现有登记的四个登录配置均被占用，本次未在官网发出任务。
- **安装历史修复候选。** 从 `632e177f5` 加健康判定、回归和固定源码 pin 构建。Standard production 包 SHA-256 `c955e8cfba3d617463d71265c86e371fc8a28dfb22d48f6d44f9f6a94de99bad`，151 文件，构建输入无漂移。Chrome for Testing 155.0.8059.39 实载 ID `hacpififpjddopgmolfhkechkcfiloak`。定向 26/26，源码检查 1462 文件，构建及包校验通过。旧包和新包分别交错跑五次新配置、侧栏关闭的同机夹具，十次均完成。核心注册 p50/p95 从 1154/1296 到 1075/1254 ms，Task Available 从 1157/1330 到 1078/1256 ms，导航至 Observer 回执从 271/396 到 249/337 ms。原生站点权限控件未应用两种定向键盘输入，未取得 Chrome 站点撤权证据。回执见 `artifacts/webflow-r11-history.Bq51aS` 的 native-before.json、native-after.json、startup-samples.json 和 build-evidence。

- **Chrome 站点权限撤销。** 同一候选先在原目录审阅安装 Task 0.2.2，再以 Chrome 可信点击提交本地 ChatGPT DOM 夹具。249 ms 后原账本只有一条待批准请求。通过 Chrome 设置的 Site Access 控件选择 `ON_CLICK`，使用自动化派发 change（`isTrusted:false`），随后独立读回控件值和 `chrome.permissions.contains` 从 `true` 变为 `false`。刷新前同一请求从 `prepared` 转为 `revoked`，Run 仍为 0，ChatGPT 标签仍为 1。刷新后当前文档没有 Observer 回执。回执为 `native-site-pending.json`。已登录官网撤权和真人操作原生设置菜单未测。
- **Worker 自然休眠对照。** 同机 Chrome 155、`about:blank`、无页面/Worker 调试器，仅连接 Browser 根。最小 MV3 对照在 30,202 ms 观察到 Worker 停止并收到 `Target.targetDestroyed`。R1.1 前基线 `cfffe8a79` 和本卡 `c955e8cfba3d` 候选在 62,049/62,006 ms 后仍列出原 Worker，均未看到销毁事件。另在一次性配置清除唯一实读的 30 秒 `opendesk.chatgpt.files.tasks` 闹钟，清除组和未清除组仍分别存活 57,014/57,049 ms。现象在 R1.1 前已存在，根因及自然唤醒仍待验证。回执为 `idle-browser-root-{reference,before-r11,product}.json` 和 `idle-alarms-{control,unchanged}.json`。

#### 2026-12-01 · 自然休眠修复与断网复验

- **复现与定位。** Browser 根 trace 记录旧候选在第 30、60 秒发出后台 API 请求。只清除文件闹钟仍有定时请求，候选副本的调用栈定位到文件任务轮询和云控恢复。Chrome 回读确认两个闹钟都已清除后，原 Worker 约 30.5 秒自然停止，目标页唤醒后读回真实 Observer。对照回执在 `artifacts/webflow-r11-history.Bq51aS`，包括 `idle-api-callers.jsonl`、`idle-trace-clear-both-receipt.json` 和 `natural-wake-control.json`。
- **实现。** 原文件任务按已持久化、仍可轮询的任务状态，在原串行队列结算后更新 30 秒闹钟，避免中间检查点反复创建。原云控连接根据托管启用或待确认解绑保留恢复闹钟，更新串行且核对连接代次。空闲时清理旧版闹钟，同时保留原活动任务唤醒、撤权、身份和不重放保护。
- **同包 Chrome 复验。** Standard production SHA-256 `57e23cdb6e1429afddcdba8238ff3fa068fdc69c9cddbd47ae38e68dde9ef2d7`，151 文件、构建输入无漂移。Chrome for Testing 155.0.8059.39 实载 `efcgmahgkilhmcjkjagefeljamoaghgi`。临时新配置未清闹钟、休眠期只连接 Browser 根，31,065 ms 后确认原 Worker 被销毁。随后目标页夹具 84 ms 启动新 Worker，111 ms 读到 Web Flow 1.0.1 和当前文档 Observer。禁用外部 DNS 时，官网访问实读 `ERR_NAME_NOT_RESOLVED`，侧栏关闭仍完成应用注册、Task Available 和夹具监听。原目录审阅后健康为 `READY`。关闭侧栏再次提交，378 ms 持久化唯一待批准请求，零 Run。另一次同包站点撤回使原夹具请求变为 `revoked`，零 Run、无 B、新文档无 Observer 回执。
- **回归与性能。** 文件任务 114/114、云控 31/31，源码检查 1462 文件。与上一候选同机交错各 5 次，新旧样本均在侧栏关闭时读到注册、Task Available 和 Observer。旧→新 p50/p95（ms）为注册 1016/1115→1027/1190，Task Available 1018/1111→1032/1195，导航到 Observer 185/228→231/270。样本显示轻度延后，官网全链及最终性能预算待测。回执位于 `artifacts/webflow-r11-idle.OARRFH` 的 `build-evidence`、`natural-wake.json`、`native-offline-pending.json`、`native-site-pending.json` 和 `startup-samples.json`。当前仍无可用的独占已登录 ChatGPT Profile，本次未发送官网任务。

- **F4 · 原生批准后的本地夹具。** 同一候选以禁用外部 DNS 的临时 Chrome 配置验证。侧栏关闭时原请求落盘，通过原生侧栏可信点击「批准 B 单次执行 · 不回填」后，同一请求转为 consumed，原 Authority 创建一个绑定相同 requestId 的 Run 并分配独立目标标签 ID。批准后 85,579 ms 时 Run 仍为 preparing、目标未绑定、Durable Result 为零。B 根页面拦截命中为零，需先核实夹具路由和 Chrome 原生导航，再判断是否为产品问题。期间未向官网发送请求。保留原身份，不补点或重跑。本地复现回执见 artifacts/webflow-r11-idle.OARRFH/native-approved.err。

#### 2026-12-01 · F4 离线单次执行与持久结果

- **夹具预检。** main 起始为 `ef13ca3d1`，实际运行上述 `648f37d62` 源码基线的原 Standard production 候选。逐文件重算得到同一 SHA-256 `57e23cdb6e1429afddcdba8238ff3fa068fdc69c9cddbd47ae38e68dde9ef2d7`，共 151 文件。Chrome for Testing 155.0.8059.39、扩展 ID `efcgmahgkilhmcjkjagefeljamoaghgi`。独立新配置下，Chrome 新建标签并加载由 HTTPS 回环服务提供的 B 根文档，服务端仅见一次主文档 GET，Chrome 实读顶层文档为 active。外部对照域名返回 `ERR_NAME_NOT_RESOLVED`。预检回执为 `artifacts/webflow-r11-idle.OARRFH/loopback-preflight.json`。旧拦截夹具的原请求仍为 UNKNOWN，仅可按原身份对账。
- **单次执行。** 另一新配置中，原目录审阅 ChatGPT Task 0.2.2 后读回 READY。关闭侧栏，在 A 提交新 V2 候选。从提交到原账本唯一 `prepared / pendingAuto` 行可读为 213 ms，批准前零 Run、仅 A。原生侧栏可信点击一次「批准 B 单次执行 · 不回填」。同一请求 `8d40724d-aa9b-4def-a48b-0ba8a72d1579` 转为 `consumed`，唯一 Run `ad7e1918-2be2-4232-95f3-bd5b5612b11e` 创建另一个 Chrome 标签，创建与导航各记账一次。B 仅触发一次可信发送，原 Run 完成为 `completed / released`，唯一 Durable Result 为 `8a651d9a-3d2b-4762-83ac-c384271439e2`。按原账本、Run、Result 及 B 的标签和顶层文档身份核对。
- **逐字节核对和时延。** B 完整回复与已持久化 `replyText` 均为 71 字节，两侧 SHA-256 均为 `6513ff26c488e25b678a6eda0c2c5bec500960ac61b2359d48aebb491624c915`。A 草稿为空，仍仅有初始提交。原账本以同一 Run/Result 记入 `persistence:verified`、`delivery:not-required`。批准至读回已释放 Run 与 Durable Result 为 8,723 ms，A 提交至账本结算为 10,454 ms。夹具首轮的取证字段断言以及带非 UUID B 消息引用的负例均已留存，后者被原侧栏以 `E_BRIDGE_RESULT` 拒绝结算。通过回执为 `artifacts/webflow-r11-idle.OARRFH/loopback-approved.json`。本轮无需修改产品源码。
- **官网阻塞。** 复查四个已登记的测试 Profile，均归其他对话租用，其中一个仍运行。没有本对话可用的已登录测试 Profile，官网发送为零。已登录官网的首个 B、完整结果对账、A 零回填、全链耗时和站点撤权均待测。六项独立产品评分及平均仍为 `NOT_SCORED`。

| 独立评分维度 | 当前证据 | 产品评分 |
|---|---|---|
| 核心交付与自动注册 | 新配置断网、无侧栏自动注册及 Task Available | NOT_SCORED |
| Runtime 初始化与生命周期 | Chrome 受控重启、真实自然休眠和新 Worker 文档唤醒；原生 Task 审阅后总体 READY | NOT_SCORED |
| 页面识别与监听 | 官网注入和 Observer、夹具 SPA 与刷新，待已登录页面 | NOT_SCORED |
| 消息与实际执行 | Chrome 回环夹具单条持久请求、可信批准、唯一 B 与 Run/Result、回复逐字节匹配、A 零回填；待已登录官网实测 | NOT_SCORED |
| 兼容、安全与恢复 | 协议和身份回归；原生 Task 卸载；Chrome 原生权限撤回使夹具原请求失效；待官网撤权与原事务恢复 | NOT_SCORED |
| 测试证据与性能 | Chrome、构建、定向 Node 与同机夹具 5+5 冷启动分位数，待官网全链 | NOT_SCORED |

综合平均仍为 `NOT_SCORED`，产品为 `NOT_ACCEPTED`。

#### 2026-12-01 · 持续开发恢复与核心 UI 复验

- 任务目录搜索“ChatGPT 新对话”显示 0.2.0、0.2.1、0.2.2。已安装的 0.2.2 能读回官方站点并禁止重复安装，无匹配查询显示零条。旧开发包的独立工具页可打开「当前任务」「任务授权」「使用说明」，可信管理请求被拒绝。新包在独立 Chrome 配置使用真正的 Side Panel，目录审阅前读回 `E_TASK_NOT_INSTALLED`，原入口安装 0.2.2 后读回 `READY`。
- 已按精确源码差量核对候选回执超时、Observer 根节点重绑以及原来源目标约束。`scripts/bundle-provenance.mjs` 只更新固定页面的精确 blob 为 `219c386ccd28ccbbc3fb21179652a2755cb54c0d`。原 `npm run dev` 已恢复，固定 `dist/development` 与 Chrome for Testing 155.0.8059.39 的原生侧栏均读回 revision `a253cd6949fae737b5ef61b88256b34223dcf193b1cd2a475a202ab10d470362`，扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，版本 2.0.6。该来源值依赖工作区中的并行源码，留在本机开发工作区。
- 同 revision 回环夹具。关闭侧栏后提交，299 ms 读到唯一待批准 Ledger 行，批准前零 Run。原生点击一次「批准 B 单次执行 · 不回填」，同一 Request 产生一个 Run、独立 B 和一个 Durable Result。B 只发送一次，71 字节回复与 `replyText` 的 SHA-256 同为 `e3d9c75cbd4c8b0509aa489b6ff95daacf46ce52af9317390f5880ffbd6413ad`。A 草稿为空，仅保留初次发送；原账本读回 `persistence:verified`、`delivery:not-required`、`release:released`。A 提交至账本结算 9,697 ms，批准至结算 7,522 ms。外部 DNS 对照被封闭，官网发送为零。回执位于 `artifacts/webflow-r11-dev.z8fW31/native-dev-loopback.json`。
- UI 与账本定向 79/79，页面回执、诊断隔离与账本定向 32/32，两组有重叠。来源专项 3/4，固定入口图测试在 Tab Shelf 的 `compatibility.js?raw` 默认导入处失败，实际 WXT dev 构建与侧栏运行已通过。四个登记 Profile 仍归其他对话。本任务缺少可用的独占实登 Profile，已登录官网单次执行、正文对账和撤权继续待测。

#### 2026-12-01 · 同一开发候选的原生截图与对账

- **实际候选。** 当前 `main` 起点 `e11a29b10`。现有 `npm run dev` watcher 在固定 `dist/development` 发布 revision `da60040a49b305b6f0e8381699ab73b38c03b74a289769c87bec08d4aff3032e`。两轮独立 Chrome for Testing 155.0.8059.39 以新临时配置实际加载 GrayDove 2.0.6，扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`。原生侧栏回读同 revision，161 个登记文件在每轮前后与磁盘摘要一致；外部 DNS 对照明确失败。两轮分别使用不同 A、候选和 Request，各批准一次。
- **目录与就绪。** 首次打开原生侧栏前已读到 Web Flow 1.0.1 注册并启用、Task 0.2.2 Available，且 A 的 Content、Observer 与站点就绪。原目录搜索“ChatGPT 新对话”命中 0.2.2，详情核对官网范围；随机无匹配查询显示零条。原入口单独审阅安装后，目录显示“已安装”，原生侧栏显示“消息检测就绪”。同一可信侧栏的健康回执从 `not-ready / E_TASK_NOT_INSTALLED` 变为总体 `ready`，应用、Foundation、Task 均通过。
- **单次执行与可见终态。** 交付截图为第二轮，唯一标记 `e463fb12-6bb2-49ff-ac0b-34c84f79ef65`。侧栏关闭时提交，213 ms 后完整 V2 候选进入原账本，批准前零 Run、仅 A。点击一次「批准 B 单次执行 · 不回填」，Request `0c76bced-593f-48de-ba5f-eb8001baaeec` 对应唯一 Run `6e3ad1d1-78e8-4cc7-9503-6e5ba4efc6b1`、独立 B 和 Durable Result `7201af6d-e963-478b-88f8-f03a39c6fa96`。B 仅发送一次，A 仍为一次初始发送、空草稿。B 完整回复和持久正文均为 71 字节，两侧 SHA-256 均为 `e41bd976256cb5a93ee58ba1e3631b7d8b6110dfc2f124c7f31b1771a24b3d96`。提交至结算 10,364 ms，批准至结算 7,987 ms。原侧栏显示已完成、持久结果已核实、资源已释放及不需要回填；结算首次可见后 1,003 ms 仍显示旧执行提示及停止按钮，2,502 ms 观察时二者已消失。
- **证据与官网门槛。** `artifacts/webflow-r11-ui-settlement.Y084kr/receipt.json` 保留目录、状态、账本与截图摘要，`artifacts/webflow-r11-ui.XlaCbp/receipt.json` 保留首轮独立回执。本轮仅补取证，SPA 旧路由、刷新旧文档、Task／Chrome 站点撤权和 UNKNOWN 查原请求继续引用上文各候选的原证据。原 151 文件 Standard production 候选重算 SHA-256 仍为 `57e23cdb6e1429afddcdba8238ff3fa068fdc69c9cddbd47ae38e68dde9ef2d7`。四个官网租约均在其他对话，官网发送为零；已登录的官网链和撤权仍未测。产品 `NOT_ACCEPTED`，六项及平均 `NOT_SCORED`。

#### 2026-12-01 · 官网真实失败与段落修复（owner 01a23050）

- **实际官网进展。** 已复用 eGo Space 48 的登录态，GrayDove Developer 2.0.6 / Web Flow 1.0.0 / Task 0.2.2；批准时实际 revision 为 `98e16e62f036fbfa843a57303873ca3db61cf1f8497965114f1be075c6a6108e`，不是旧 Standard production 候选。A 共发送两个不同的新请求。首项未持久接收、无 Run；第二项完整 V2 持久待批准后，从可信原生 UI 批准一次。Request `dc0417cd-359f-4820-aa5b-782bf6642248`、Run `ac8072ae-0592-436c-b0a2-f26a78f9122e`、Result `11153006-5524-46d1-a00c-f781f7526c31` 同一链可核对。
- **失败及安全边界。** 独立 B 的 fill 返回 `committed:true / stateReached:false`，终态 `E_ACTION_STATE_NOT_REACHED / effect_unknown`；未到达 Send 命令，B 发送零次、资源已释放，A 草稿为空、无新增回填。原请求禁止补点或重放。原生失败截图已裁去个人信息并打开检查，回执及原账本在 `artifacts/webflow-r11-official-ego.HQ4JnU/`。官网撤权与正式接受尚未通过；产品 `NOT_ACCEPTED`，六项及平均 `NOT_SCORED`。
- **有据修复。** 官网现代段落编辑器把两个输入换行渲染为五个 innerText 换行，严格读回误判。原 packaged Locator 现增加受限纯 P/BR 解码，fill 与 contenteditable inputValue 共用，不模糊归一化、不增加 USER_SCRIPT 权限。新不可变 Task 0.2.3 使用该读取能力，经原可选目录显式审阅，仅接入 none；0.2.2 不自动升级、旧 draft/send 保持。110/110 与 128/128 相关 Node 检查通过（有重叠）；官网未发送的源码诊断确认空行/emoji 精确读回，不能当作新实载 Controller 全链。新候选未构建、未安装、未正式验收。
- **移交与下一步。** 用户请求新对话继续完善目标和关键 UI 测试条件。Space 48 已 finish，仅保留官网原 A 供查看；本 owner CFT05 已正常停止并释放，UI 锁已释放，目录及旧 production 安装保留。原四个其他 owner 租约未动。当前 Goal 实读 active，创建新对话不会自动迁移/暂停，本对话不再并行操作产品。最新明细见[本轮回执](../evidence/default-ready-official-preflight-20261201-01a23050.json)。未提交、未暂存；原 watcher PID 54727、端口 43119/43120、dist/development 与 Native 配对保持。scripts/bundle-provenance.mjs 本轮仅三个 source pin 自有，其余及诊断接线属并行改动，不可整体提交。完整诊断 UI、最终性能矩阵及 R12.1 重做仍延期。

#### 2026-12-01 · 当前目标与关键 UI 条件（原 owner 01a23099；当前 owner 01a230a9-9992-7581-a189-f7855e331c9f）

**当前目标与阶段。** Goal 最新实读 `paused`（用户明确要求先停止执行），正文为“在持续开发环境完善 GrayDove Web Flow R1.1 目标及关键 UI 条件，修通精确段落填入与原 Controller 核心链，并以最小真实操作验证，完成后集中交付截图和同请求回执”。仅推进开发核心修复；production 构建、正式接受、全矩阵、最终性能验收、完整诊断 UI、R12.1 重做和独立六项评分均延期，核心完成后不自动恢复。产品 `NOT_ACCEPTED`，六项及平均 `NOT_SCORED`。原 owner01a23099 Goal 的移交状态为 paused，不由本线程控制。

**2026-12-01 最新暂停。** 用户认为执行过久、可能过度设计，要求先梳理已完成部分和实现思路，重点确认 ChatGPT 新对话应由类似百度/Google 的独立 Task 脚本负责。当前只整理与交接，不继续源码开发或浏览器发送/批准。新独立散步请求仅填入 p4 草稿，未提交、零新 Run/B；见 pause-checkpoint.json。此前实现和官网 UNKNOWN 保留，不能称产品完成。

**此前用户纠偏已执行。** 用户明确“Ego 浏览器里面它有登录状态……继续推进，你拥有所有权限”，已复用登录 eGo，通过原目录审阅显式安装 Task0.2.3；旧“不升级共享 eGo、必须另找独占登录环境、官网零新请求”的执行阻塞已被覆盖，不再要求用户重复提供登录环境。Space48 仍共享 Profile，真实撤权不在共享配置实施；不复制 Cookie、不接管其他 owner、不自动升级 Ego Lite。0.2.3 仍只接 Web Flow 显式 none；0.2.2 旧 draft/send 合同不改。

**实际开发候选。** 固定 `dist/development`，唯一 `npm run dev` writer PID57151，43119 服务监听；revision `ce064ef2311dc94574e99c8779cc919b90419d0dc42d4ac6ee2426244f99d340`、162 文件。原生离线回执实载 marker/appliedDevelopment 同 revision、文件前后稳定，真实 WXT `vite-hmr` WebSocket OPEN。eGo 已观察到相同 applied revision、Developer2.0.6、ID `ccfcjegpkdlgbclopjmadlcjedelidmf`；普通页面到 worker 连通不单独证明 serve 连接。日常绝对加载路径依据既有配对和移交记录，本轮没有用 Chrome 内部页重新检查路径，不把磁盘代替实载。Native doctor ID/allowed_origins 匹配但 connected=false，不称 Native Messaging 已连接。eGo 原生 SIDE_PANEL 精确 document/URL 与内部 `windows.getCurrent()` 严格核对 window1114145890；getContexts 的 windowId=-1 单独保留，不冒称有效窗口证据。普通 catalog 标签页只用于目录，不作可信批准 UI。

**已证实并修复。** 自有离线夹具 normal 样式使 execCommand 插入空格转为 NBSP；pre-wrap 保留原字节，accepted=true、beforeinput=0。只修夹具，未放宽 Locator。旧离线失败前缺少 DOM/事件证据，不能把 beforeinput 假设或样式写成其唯一根因。随后原 Controller 暴露真实产品缺陷：settle 写死0.2.2，以及已知失败/停止未完成 none 元数据结算和网页忙碌收尾。现复用原 `assertWebFlowV2NoReturn`、Trigger Ledger、Result Adapter；严格同安装/Request/Run/Result、终态、denied/UNKNOWN 围栏，known failed/stopped 只结算元数据，零 A 交付；网页只读核对同请求终态后结束提示与 Stop。自有 hunk 位于 `src/page-events/web-task-ingress.js`、`src/native-agent/chatgpt-bridge-trigger-gate.js`、`projects/webflow/trusted/chatgpt-bridge-page.js`，page provenance 仅同步该来源 pin `44309ffde54cbb18d403e61add7a818186e35311`；混合文件其他改动保留。本线程没有新增 Locator/Task 源码改动。

**同候选离线原生结果。** `artifacts/webflow-r11-dev-01a230a9/native-controller-05/receipt.json`：Request `a26bfd07-924e-4b30-a95f-df5ee62c1c6e` → Run `e83f425c-0fb7-49d1-8701-f7ea57473053` → Result `da03a2e6-f6ad-4e6b-9bf9-fe7b31c3bf7b`，B747612385/document FADF05C73E5494F35C63DE7BDDC93D13。首次侧栏前自动注册/default enabled/observer/siteReady；Task0.2.3 原审阅安装，应用/baseRuntime/Task READY。闭侧栏后240ms唯一完整候选，批准前0 Run/0 B，可信原生一次批准 send:true/none。正文89 UTF-8字节，期望/实际 SHA256 `2f5b038c4a8abf12c315780d74e85d185f15cad6c0f3bb7c156313f5a77b81e7`；B Send1，完整回复与 Durable Result 均71字节、SHA256 `527b494e23c1115dc398a2af16ccdce6731c00becf507e93828149102d4301ee`。A仅初始Send1、空草稿、零新增回填；completed/verified/released/not-required。提交至结算12015ms，批准至结算9641ms，仅操作时间。结算后+7503ms仍 busy/Stop，+10002ms才清理，不能沿用旧04的“首次采样已空闲”结论。

同 revision 已知失败 `native-controller-failure-03/receipt.json`：Request `b9e81c3f-e04b-4632-86dc-0e9b7db841f8` → Run `35bee01f-c22b-41aa-a49f-a47c3ba5ad51` → Result `3433e9fa-2a09-4f23-8f7e-bf91a1c7850b`；已有 B 草稿被保留，E_CHAT_CREATE_DRAFT、零 Locator action/Send，failed/verified/released/not-required，错误持久可见；+2390ms busy/Stop均清理。停止分支只有定向 Node 证据，本轮不称原生 Stop 操作已通过。

**官网真实结果与当前阻塞。** 本线程 A 发送两次不同请求：第一次驱动未请求 `opendesk-task` 围栏，原解析器正确忽略普通回复，零候选/Run/B；已修驱动，未改产品解析器。第二次新 A `https://chatgpt.com/c/6b0e8eda-d454-83e8-9b0a-5a15eb959465`，窗口1114145890、文档66D3327E428FD2FE58776842EEF5564C，侧栏关闭，分步精确读回、2026-12-01T09:09:46.369Z单次提交。唯一完整持久候选 Request `9631f561-bb94-43a6-bdfe-b2e090fa61b4`，09:09:54.818Z落盘，批准前0 Run/0 B；09:13:17.385Z可信原生按钮点击一次，账本09:13:18.410Z批准。Run `8a1ed67c-7d35-4fe6-9be6-e86e944a056e` / Result `1d84c472-44f4-4530-b199-a5b9e414e6ac`；B1114146159/document690BF8845BF444FD60BCDF4F46BEE7CD 读到空编辑器后，fill派发返回 `No tab with id`、E_EFFECT_UNKNOWN/outcomeUncertain，零 Send 命令，released；没有 locator.commitIntent/nativeReceipt 不等于正式 no-effect 证明。原 ledger consumed，未强行写 verified/no-return；A失败后原请求仅一次用户消息、空草稿、零回填。谁先关闭 B 尚无证据，不能把窗口差异认作根因，不能以新ID重跑该意图。完整原账本/journal：`official-marked/snapshot-2026-12-01T09-13-50.776Z.json`。

**官网最小分型已完成。** 原生「我的」Task0.2.3、原 Authority/Controller/RunHost，两个独立 send:false 诊断均不发送：borrowed Run `8e07aaf1-b390-45c3-b0e8-8175ed3a1053` 精确填入88字节；owned Run `704620ab-4859-4d93-a31f-e526d7d2fca6` / Request `e0124448-5fbd-4254-90aa-b1fa3a97487f` / Result `bc837b4b-45ab-4d62-8436-be03ee8cfa35` 在新B1114146186/document B8D33E5F01F7267FF47CAA817AF00A45 完成 draft-prepared、readbackConfirmed、零消息/Send。94字节逐字相等，SHA256 `12f229bd6911c03f78d92084bf8352d2fa5cef44ef101fe26b28ec88d0f608bc`，首尾空段/空行/空格/emoji保留；`official-marked/owned-no-send-02-receipt.json` + `owned-no-send-02-actual.json`。中间独立诊断被官网同步的本任务草稿安全拒绝，E_CHAT_CREATE_DRAFT、零动作，不放宽草稿保护。owned02创建事件已证实window1114146172，与发起窗口不同；现公开合同未承诺同窗口，不擅自扩大Host窗口授权修复，也不能据此归因旧NoTab。无发送诊断通过不证明官网 send:true 完成；该项仍 FAILED/UNKNOWN。

**七类关键 UI 条件，按依赖推进。** 每项保留候选、前置、动作、可见结果、原账本及失败停止条件。过程优先最少 DOM/状态/回执；交付时集中少量同候选截图，不逐步贴图。证据基目录均为 `artifacts/webflow-r11-dev-01a230a9/`。

| 条件与当前状态 | 候选、前置与真实动作 | 可见通过条件 | 原账本与证据 | 失败停止条件 |
|---|---|---|---|---|
| 1 开发实载与官网入口 · 已核对，有路径/Native连接边界 | ce…9340、固定dev writer；准确绑定已登录官网A及原生SIDE_PANEL document/window，再操作。普通catalog不批准。 | 当前编辑器可用、applied revision及ID匹配；各连接按实际结果显示。 | ego-current-development、official-marked/native-context；离线真实HMR socket。日常绝对加载路径本轮未重新查Chrome内部页，doctor connected=false。 | URL/document/window或revision未知即停止相关输入；不以HEAD/磁盘充实载，不改Native manifest绕过配对。 |
| 2 安装即用 · 离线PASS，官网已有安装READY | 首次侧栏前离线观察自动注册/default enabled/监听；官网用户最新授权后原目录搜索准确0.2.3并显式审阅更新。 | 无第二步通用启用；应用、baseRuntime、实际安装Task同时READY，版本/范围准确。 | native-controller-05 health首次侧栏前；ego-native-preflight与catalog安装回执，source/manifest严格pin。官网首次全新安装条件未复刻。 | 安装身份/pin/权限或READY不明不Run；新能力仍经原授权，不撤共享权限。 |
| 3 精确段落与原Controller · 离线及官网无发送PASS | ce+Task0.2.3原链 fill/inputValue；官网borrowed和独立owned send:false，逐字核对后清理自有草稿。 | 89字节离线、94字节官网精确；保留首尾空段/空行/空格/emoji；已有草稿不覆盖。 | 离线05 paragraph/fulljournal；official-marked owned02 receipt/actual/cleanup；不支持结构和未知ACK引用原有效定向证据，不当原生全矩阵。 | 不trim/collapse/NBSP替换；结构不支持、草稿非空或ACK未知零Send，不自动重试。 |
| 4 闭侧栏单次A · 官网PASS至持久待批准 | 官网独立新A，关闭所有侧栏，填入/提交分开，读回正文焦点URL后仅提交一次。 | 唯一完整V2持久候选；原生“运行与授权→当前任务”准确待批准，按钮“批准B单次执行·不回填”。 | official-marked pre-submit/admission/a-answer/approval-preflight-exact；Request9631…61b4，批准前0Run/0B。 | 候选/见证/持久化不等或提交回执未知停止；不得重放任何历史UNKNOWN，不换ID恢复旧意图。 |
| 5 一次批准、独立B、完整结果与终态 · 离线PASS；官网FAILED/UNKNOWN | 精确可信原生按钮一次send:true/none；同Request/Run/B/Result逐字核对回复、A和终态。 | 离线Send1/完整结果相等/A零回填；已知成功与失败busy/Stop最终清理，当前成功约10s延迟如实保留。官网此链尚未完成。 | 离线05及failure03；官网9631…61b4 → 8a1e…056e → 1d84…e6ac，NoTab/UNKNOWN、零Send命令、released，禁止verified伪结算。 | 任一未知、重复Run/Send、身份错配、A回填或未核实结果不PASS；不补批准/不自动恢复发送。先查新鲜可查询的生命周期证据，根因未证不猜修。 |
| 6 受影响保护 · 定向Node通过，真实官网全套延期 | 本次同身份/失败/停止/denied/UNKNOWN结算保护定向验证；真实撤权仅自有独占配置。 | known终态可结算；denied、未知效果、身份错配不能写成verified或交付A。 | failure-settlement-green11/11；listener-events新增相关11/11；return-policy6/6，有重叠不累加；旧110/128不重跑。原生Stop及官网撤权未测。 | 不撤共享eGo权限、不抢01–04、不循环导Cookie；旧文档/SPA不继承旧授权，UNKNOWN只查原身份。 |
| 7 集中交付 · 同候选截图已核对，核心仍部分完成 | 少量ce候选截图：native-controller-05/07、08及failure03/10；附delivery-receipt和各自原回执，明确离线/官网/源码诊断。 | 看清真实离线B回复、原生成功及已知失败收尾；明确官网完整链未通过，不能用截图/Node替代官网完成。 | 三图已打开一次核对；05/失败03各保留同请求截图时间/SHA。main未暂存/未提交/未推送。 | 不称产品完成/正式接受；Goal现已paused，NOT_ACCEPTED/NOT_SCORED；production/全矩阵/性能/评分均延期。 |

**资源、范围和下一步。** 自有临时CFT全部关闭并删除临时Profile；eGo自有noSend草稿逐字核对后清空并读回，B1114146186关闭；自有原生侧栏关闭，Space48 finish仅保留p1历史A及p5本轮UNKNOWN A供查询。原生UI没有全局键盘/剪贴板输入，其他窗口/标签/Profile未关闭。合法dev writer57151保留运行，不静态build覆盖；01–04及Profile05未接管。main HEAD本轮复核9891934bdab2af5e4541a163c2722c952564dcfd，无暂存/提交/推送；混合文件和来源pin只保留核实自有hunk，不能整文件提交。继续的实际阻塞是官网B首次消失的来源未证；优先独立只读生命周期证据，保留所有UNKNOWN不重放，不把无发送PASS当作send:true完成。原文档及本节是唯一执行卡，不建平行总计划。

---

## 概览清理 R1（2026-11-11；OD-WEBFLOW-OVERVIEW-CLEANUP-R1）

**本轮最小闭环：** 原打开的 Web Flow 概览已复现开发卡片、原请求 UUID 和含混统计。保留三 Tab、现有脚本配置及记录恢复；首页只显示普通状态、真实脚本统计和最近活动摘要，原身份仅在记录详情保留。删除首页 Markdown 入口，不改其引擎或数据。

**修改与验证计划：** 先用现有 React/SDK 夹具锁定正常、脚本异常、原请求优先三种状态和记录跳转；检查 UNKNOWN 无自动查询/重放、新 Run 或存储写入。随后仅改 `src/ui/main.js`、必要的纯展示统计 `src/ui/model.js` 和原业务测试。已核实绑定才计入安装数，未知安装状态明确待核对，不用固定脚本数冒充安装数。现有预览的“状态 → 统计 → 最近活动”结构可直接复用，不改并行抽屉预览。原测试基线 83/83 PASS；实现后执行相同相关测试与包校验，候选同源后才晋升唯一 JSON、PATCH 升版并提交 main。

**补充问题与边界：** 百度可信参数页的 `E_PARAMS / Invalid string parameter` 另做只读诊断，不用新执行复现，不改 Runner、Authority、安装器或 Run/Result。A→B→A、网页面板设置、生产接线与抽屉重构不在本轮。SOURCE / NODE / PACKAGE / CHROME 各按新证据记录；当前真实页面两脚本为待重新验证，不能记为可运行或本轮运行通过。

**本轮结果：** 首页已移除 Markdown 开发卡片及进度入口；原请求优先显示「有一项运行需要核对」与不重放说明，「查看记录」进入原历史/恢复页。最近活动只显示摘要，原请求身份与完整证据仍在记录详情。固定脚本数量独立显示，安装数只在读回可确定时显示，读取不明显示「待核对」。沿用原预览信息架构，没有修改并行预览、Markdown 引擎、固定任务及可信抽屉。

**验证与产物：** SOURCE=IMPLEMENTED；Node 候选检查 **164/164 PASS**（项目 UI/恢复/共享配置、原任务委托包与共享抽屉），语法和 `git diff --check` 通过。原打包器构建 **0.3.31 → 0.3.32**、测试后 `--promote-from`、`--check-project` 均 PASS；唯一正式包 **105661 字节**，SHA-256 **`9d017ddf205da48e6106078d0495e31cf52bc16b113d907b03026fb52e26ff73`**。能力和任务 pins 不变。ego 同源源码组件在 320/360/400px 无横向溢出，三种状态、记录跳转、原请求身份保留通过；模拟 pending/recent 逐值不变、派发次数为 0，等级仅为 `UI_COMPONENT_MOCK_SDK`。本轮读取了用户已打开的真实页面并复现旧首页，**未原位安装新包，CHROME（0.3.32 已安装验收）=NOT_TESTED**，未执行真实网站任务；不可把组件或包 PASS 提升为新包实机 PASS。

**百度参数诊断：** 已安装百度 1.1.5 的 `query` 必须为 1–120 字符字符串、无默认值；空字符串、非字符串或超长字符串触发该英文错误，完全缺少字段则报 `Missing required parameter: query`。纯校验确认拒绝发生在准备/新 Run 之前。现场原输入未取到，不能断言唯一原因；保留原校验，在表单填关键词或 JSON 使用 `{"query":"OpenDesk","limit":3,"showExecutionTab":true}` 后再按原流程审阅。此说明不执行任务，不修改共享参数 UI。

**开发范围评分（每项 100 分）：** 首页信息架构 97、状态与计数准确性 98、恢复与副作用安全 99、既有功能兼容性 97、交付可验证性 90；算术平均 **96.2**。独立只读审查无阻断项，所建议的混合安装状态、延迟零副作用、完整结果 ID 断言均已补入并验证。评分只针对本轮源码与包的开发交付，已测项无关键失败；缺少新包真实安装证据，**不据此宣布 CHROME 或实机整体验收 PASS**。

---

## R6 · ChatGPT A→B→A 单次授权自动工作流 · T03 回执基础增量（2026-11-11；OD-WEBFLOW-A2B2A-AUTH-ONCE-R6）

**原始目标（仍未完成）：** 在真实 ChatGPT A 由用户按持续授权范围发起任务 → 通过原 GitHub 网络能力冻结 Issue #76 → 原 Controller 调用已安装 0.2.0 `send:true` 创建唯一 B → 核验完整 Run/Result → 向冻结的 A 自动送达且仅送达一条消息；同范围后续 A2 无重复授权，刷新及 ACK 丢失不重放。

**本轮实际源码提交：** [`3b4618a3`](https://github.com/shopable-ai/opendesk-browser/commit/3b4618a3fda2f1c034d7bdbf4349f8725d904d9d)；原 `chatgpt-bridge-page.js` 返回真实 `data-message-id` 与输入正文 SHA-256（仅在官方消息 ID 可确认时）；原 `web-task-ingress.js` 独立复算原 Controller 发送正文哈希；原 Trigger Ledger `recordWebTaskObservation` 持久允许严格的消息 ID/哈希；新增匹配与伪造哈希/消息 ID 的定向测试，保留 UNKNOWN 不重试；`bundle-provenance.mjs` 按审核后精确 Blob 重 pin。没有复制 ChatGPT DOM 发送代码、没有重建 Runner/Host/数据库，也没有修改 0.3。

**证据等级：** SOURCE=PASS（已进入 main）；V8 源码语法预检=PASS、纯 Ledger 回执校验 1 接受+4 拒绝 PASS；NODE=NOT_TESTED（本机 CodexPro UNAVAILABLE）；CI=QUEUED（与该提交绑定的 Web Flow / Bridge Actions）；CHROME=BLOCKED（Desktop/Code 本机会话终止）；BUSINESS=NOT_DONE。本轮没有真实新 A/B、Run、Result、A 新消息和持久工作流回执，不可把现有单任务交付回执当成独立 A→B→A 验收。

**仅剩关键生产接线：** T03 仍须把独立 `deliveryKey` 从原持久事务与授权范围贯穿到 ChatGPT 第一方受控交付/只读 `readA`；T01/T02 仍须把实际 Issue → 0.2.0 原 Controller → 完整 Result 接入原 `serial-two-step-run`；V2 逐候选批准仍须按显式审阅范围改为持续授权而不沿用旧 V1。优先运行定向 Node、按真实安装/权限/身份完成 Chrome 核验，不重复开发现有模块。

---

## R5 · 网页辅助面板「工具设置」滑块闭环（2026-11-11；OD-WEBFLOW-PAGE-PANEL-SETTINGS-R5）

**唯一产品目标：** 在「扩展 → Web Flow → 右上角齿轮 → 网页显示」用默认关闭的独立滑块控制 `https://chatgpt.com` 的 WebFlow 页面辅助区。开启实际挂载、关闭实际卸载；已存状态在 SPA/新标签/扩展重载复用，任何可见/隐藏操作均不得改变 Controller、Headless 文件处理、Stop、UNKNOWN、授权、Run/Result。

**复用与差量：** R1.5 的 `settingsPage` 与现有 `opendesk-tool-navigation` 负责指定齿轮导航；沙箱通过原 `storage.get/set`、`ifMatch` 及独立读回写自己的独立配置；固定编译 WebFlow 只读读取现有工具数据命名空间并观察 Chrome 变更、已安装、启停与页面 DOM 生命周期；新增独立只读 Shadow DOM，不复活旧文件悬浮窗口。旧 Host 降级保留「应用偏好」。仅改 WebFlow UI、定向 trusted 适配器、测试和此 WebFlow package CI，Framework SDK 及执行权限模块不变。

**状态必须以证据判定：** SOURCE（GitHub 文件/提交及构建）／NODE（定向自动化及回归）／PACKAGE（候选同源、独立正式 JSON 晋升）／CHROME（真实已安装 Host 齿轮、启停、刷新/SPA/多实例）／BUSINESS（文件 Task、Stop、UNKNOWN 与权限回归）各自标记 PASS、FAIL 或 NOT_TESTED。**真实 Chrome、Native 和发布包没有独立证据前绝不写产品完成。** 当前设计没有网页内 ×：关闭统一从齿轮设置操作，因此不产生两套持久写入口。

---

## R2 同一个 B · PREPARE 真实消费者接线增量（2026-11-11；OD-WEBFLOW-CHAT-A-B-A-TASK-BOUNDARY-R2）

**这次到底做成了什么：** 最新 `main` 已加入不可变 ChatGPT Task 0.3.0 的明确 opt-in 发布资源（`src/platform/tasks/builtin-releases.js` 的 optional pin），**不会自动升级当前 0.2.0 已安装任务**；0.3 固定编译 Result Adapter 只审核拥有独立 Phase、原 Run、保留 B 文档和 borrowed 接续身份的结果，且普通结果 formatter 始终拒绝把 0.3 当成 A→B→A 已交付。来源与受审模块精确 Blob SHA 已写入 `scripts/bundle-provenance.mjs` 的原受限 SW/UI 目标映射，没有关闭 SHA 或白名单。

**实际消费者增量：** `src/page-events/web-task-ingress.js` 在原 `settle` 分支识别由可信 V2 PREPARE 产生的 0.3 未发送草稿，不再将其作为 B 完整回复发送 A，而是通过 `trusted/chatgpt-b-prepare-stage.js` 核实原 Controller Durable、保留 B 的 tab/document/root、Chrome 权限与实际文档和 prompt SHA；调用原 `chatgpt-bridge-trigger-gate.js` **同一触发账本** `recordWebTaskPreparedB` 原子持久化不可覆盖的原 B 身份。刷新/Worker 恢复时查询同一 Run，无新 B、无第二次发送； `CurrentTask.tsx` 显示「原 B 草稿已保留 · 账号待核验，尚未发送」。同时修复原 ingress 在 settle/history/check-delivery 向 0.2/0.3 固定 Result Adapter 传参时漏掉真正 `requestId` 的问题。ChatGPT 0.3 PREPARE 仍经原 V2 独立批准和原 owned Consumer；从网页输入的 V2 SUBMIT 已由单独提交的 `webflow-v2-entry.js` 防线拒绝。

**本次明确没完成：** 账号/Profile 的可信 A/B 读回验证仍无真实 Host 证据；因此所存 `webBPrepared.profileVerified=false`，不代表授权发送。原 `APPROVE_SEND` 可信二次批准、对应独立 SUBMIT 请求行、通过原 `retainedFrom+borrowed` 启动原 B、跨 Run 证据对账、真实完成回复及 A DELIVER_ONCE 尚未接通；`claim` 目前仅负责 PREPARE 的 owned 路径，不能声称 A→同一个 B→A 已通过。GPT-6/High、长输入也仍未完成。没有用户授权，不能运行真实 ChatGPT 发送。

**本轮验证事实：** 0.3 Task 的早期隔离 V8 行为预检 8/8 PASS；新增 Result/Stage/Ingress 三组 Node 测试、CI 受影响文件接线与固定编译 SHA 来源审阅已提交。定向 JS 在当前 GitHub 字节上做过 V8 语法预检（不是 Node/MV3）。最新相关 [Bridge CI 43007731641](https://github.com/shopable-ai/opendesk-browser/actions/runs/43007731641) 在最后只读核查时为 QUEUED；本机 CodexPro 连接 UNAVAILABLE，没有绑定本 HEAD 的 Node 完整 PASS、编译产物、Chrome 实站或 A/B 业务证据。

**五层：** SOURCE=PARTIAL（PREPARE 消费者接入，SUBMIT/DELIVER 缺失）；NODE_TEST=NOT_CONFIRMED；PACKAGE=PINNED_OPT_IN_SOURCE（未取得绑定构建及本机安装回执）；CHROME=NOT_TESTED；BUSINESS=NOT_TESTED。**唯一下一依赖：** 为原 B 建立可信账号/Profile 双端读回与独立 APPROVE_SEND，持久冻结批准草稿 SHA+原 Run+安装身份后，才能从原 Run 的 retainedTarget 在相同 B 上创建唯一 borrowed SUBMIT Run，随后验证真实回复与一次性 A 交付。不得在缺失的校验处放宽防重放。

---

## R2 同一个 B · 0.3.0 双阶段候选增量及尚未接线清单（2026-11-11；OD-WEBFLOW-CHAT-A-B-A-TASK-BOUNDARY-R2）

**产品目标：** A 中提出任务 → 一个新 B 只准备未发送草稿 → 可信侧栏独立 APPROVE_SEND → 从原 PREPARE Run 精确 borrowed 同一个 B 只原生发送一次 → 原 Durable Result 审核完整回复和真实 /c/ → 原 A 一次性回填。任何 UNKNOWN 不重建 B、不补发、不重交付。WebFlow 编排、独立 Task 操作 ChatGPT DOM、Browser 原 Host/Authority/Controller 负责安装与副作用。

**本轮已经写入 main 的非运行增量：** `05701fb5` 新建 `src/tasks/chatgpt-conversation-create-v0.3.js`，PREPARE 只填空草稿且绝不点击发送；SUBMIT 要求原 PREPARE Run/Request 身份和现有原样草稿，绝不重新填入，点击至多一次并校验原生消息/完整回复，显式 model/effort/thinking 暂时安全拒绝。 `78a26610` + `99f5d6d1` + `290b4767` 新增/修正 `tests/chatgpt-continuation-task.test.mjs`，核验草稿/单发/不重填/ACK 未知/候选包及 Schema。 `bc551a41` 冻结独立 **未安装** 0.3.0 Task 候选包：source SHA-256 `2bfe2d610d63d5204edc4c2dd5b240a9771bede88ae1994ac92bde6dd0e40a42`，manifest SHA-256 `758c6d0aa2100cff0e2197dbfd5141532e76e4a7c0410a355ec8e5795255b559`。 `acd1bd85` / `17d8f383` 更新原 Bridge CI 路径、检查与测试。旧 0.1.0/0.2.0 源码和 release pins 均未变。隔离 V8 行为预检 8/8 PASS，但不是 Node/Chrome；GitHub CI [43003737489](https://github.com/shopable-ai/opendesk-browser/actions/runs/43003737489) 最后只读观察为 queued，不能标 PASS。

**未完成的第一真实依赖（P1）：** 0.3.0 只是未注册/未安装候选，现有 `web-task-ingress.claim()` 仍创建 owned 新页，`withControllerAdmission()` 现有持续候选严格要求 owned；原消费者未绑定 PREPARE Run/原 B 与独立 APPROVE_SEND，未建可信发送 Run。需先由可信 WebFlow 真实消费者把一次 PREPARE 的 `retainedTarget` + 受信草稿 SHA、原 A、账号/Profile、安装精确身份和批准绑定到新提交 Run 的 `retainedFrom + borrowed`；Controller 原子一次性栅栏已存在，禁止复制。必须保证 PREPARE 阶段不提前向 A 当作最终业务成功交付。之后才能审查并注册 0.3.0 安装身份与双阶段固定编译 Result Adapter，在原宿主真实 Run/Result 与 A 一次性回填之间闭合。

**证据等级（本任务，不可继承其他功能的绿灯）：** SOURCE=PARTIAL（Task 候选已提交，实际消费者未接）/ NODE_TEST=NOT_CONFIRMED（CI 排队）/ PACKAGE=CANDIDATE_ONLY（哈希已核对，不是已安装正式版本）/ CHROME=NOT_TESTED / BUSINESS=NOT_TESTED。下一动作：实现可信 WebFlow 原 B 续接消费者 + APPROVE_SEND 独立授权，版本与账号身份守恒，完成原定向 Node/发布审阅；没有真实 Chrome 授权不得发送。

---

## 「我的」脚本运行底部抽屉恢复（2026-11-11；OD-WEBFLOW-MY-RUN-SHEET-UI-REGRESSION-R1）

**真实目标：** 以历史提交 `93dc11a9058e0d68497977e948f3a11605c82463` 中「我的」成熟的底部上滑抽屉为基准，纠正 `38a9aea0788ae7dc514acfd3241a9e44ebdfca68` 在共享组件提取时引入的右侧全高布局，继续共用唯一 TaskRunSheet / TaskWorkbench / RunHost。「我的」保留直接手动运行；Web Flow 保留“保存并核对 → 确认执行一次”。

**已提交的最小源码修复：** `src/ui/tool-shell.css` 恢复底部位置/宽度/圆角/阴影，底部操作区可换行；`src/ui/react/tabs/task-run-sheet.tsx` 恢复「我的」“取消”按钮；`projects/webflow/preview/index.html` 和 `preview/script-run-shared-sheet.html` 纠正右侧预览；`tests/environment/my-react-workbench.test.mjs` 新增布局契约、双入口共用、草稿、取消及保存不执行的定向回归。历史与当前 `MyTaskParams` blob SHA 相同；不改原 Runner、安装权限与任务存储。源码提交 `ce8d9e6`、`762b327`、`a1e31a5`、`d9e6700`、`7ccb01d`、`807ba13`。

**状态边界：** `SOURCE_COMMITTED=YES`；`TARGETED_NODE=NOT_TESTED`（CI 仍需按对应 HEAD 和完整日志确认）；`CHROMIUM_UI=NOT_TESTED`；`BROWSER_BUILD=NOT_TESTED`；`INSTALLED_VERSION=NOT_VERIFIED`；`NATIVE_REAL_RUN=NOT_TESTED`。CodexPro 本机连接 UNAVAILABLE，OpenDesk Desktop Browser Session terminated；没有本轮真实安装 Chromium 截图。Web Flow 其他任务及历史 UNKNOWN/未释放 Run 不允许因视觉验收被重放。

**下一步只做验收：** 按受影响文件执行 Node 定向回归与构建；在真实已更新 Chromium 的「我的」/Web Flow 两入口复验底部布局、表单/JSON、滚动、IME、焦点恢复、Stage 与单次授权安全，再核验 PC/窄面板截图及实际安装版本。不得把离线预览、linkedom 或 CI mock-SDK 当成已安装 Chrome PASS。

---

## ChatGPT A→B→A · R2 独立 Task/保留结果接续边界（2026-11-11；OD-WEBFLOW-CHAT-A-B-A-TASK-BOUNDARY-R2）

**真实目标：** WebFlow 编排、独立 ChatGPT Controller Task 执行、原 Host 审核、同一个 B 两阶段接续并将真实回复返回 A。不把完成 Run/Result 或页面自报状态当作业务完成。

**差量事实（GitHub 主分支核对）：** 当前内置 ChatGPT Task 0.2.0 在全新 `https://chatgpt.com/` 运行；`send:false` 填草稿并通过 `retain-on-success` 留下原 owned 页，`send:true` 仍在新 owned 页重新填写，**不是原 B 的第二阶段**。Controller 已支持原 owned 保留和精确 borrowed 目标，但 WebFlow 普通 `tasks.start` 委托仅捕获当前页面，缺少从准备 Run 到批准发送 Run 的受信绑定/一份草稿/账号同一性及防重放接续入口。显式 GPT-6 / High 仍安全拒绝；Chrome/业务整链没有本任务成功证据。

**本轮最小源代码修正：** 将已审阅 0.2.0 的业务结果校验/formatter 通过单独固定编译的版本绑定 Adapter 接回原 `verifyChatGPTTaskDurableResult`，不执行插件提供的任意验证器。原 0.2.0 完成回执现在还必须匹配原请求、`retain-on-success`、owned tab/document 以及 Controller `retainedTarget`：草稿保留根 URL、已发送结果保留精确 `/c/` URL。即使网页返回 `draft-prepared` 或 `reply-complete`，保留证据缺失/不一致时拒绝向 A 声称 B 已准备或完整完成。保留 0.1.0 原安装和原 Result 兼容，不放宽默认授权，不调整 V1/V2 协议或固定 Task 包。

**边界与下一动作：** 本次仅 P1 的结果证据栅栏和 P2 已安装结果适配层，不是两阶段接续本身；未增加新的 Task 版本，0.2.0 不可变。应由原 Controller/可信 WebFlow owner 建立原 Run 保留目标→独立 APPROVE_SEND→精确 borrowed B 的安全入口，新增不可变 Task 版本校验已有草稿及账号，并以同一 B 的 Chrome 操作验收。所有未知副作用仅只读恢复，不能再新建 B 或重新发送。SOURCE 仅按提交差量记账；NODE_TEST/PACKAGE/CHROME/BUSINESS 须绑定后续真实证据，当前一律不得据此宣称 PASS。

---

## Web Flow R2 通知正式包验收状态更新（2026-11-11，OD-WEBFLOW-R2-NOTICE-SHIP-R3）

**原始用户目标：** 用户不应在 Web Flow 偏好保存后再点「知道了」；经读回的普通成功反馈用短暂统一 Toast。已安装并授权的 Task 从启动、运行、完成/失败/UNKNOWN 到原聊天结果回传要分层展示、尽量更新同一通知；关闭 Side Panel/刷新后从**原持久请求身份**恢复，不因通知重试、增权或删除原记录。此交付卡仅针对 R2 通知遗留、唯一正式包及真实安装验收，非扩展更新提醒、Runner 重建或文件浮窗需求。

**最新确认（取代下方早前 0.3.26 / CI 待核对的历史状态）：**
- 用户给出的原 R2 源码提交 `92139db13c79c9325d1d4d8ea11e5e2fcd00aa09`、`a39ac2d46d7116420f92dda67bad520ea18c009e` 已在 main 祖先链；`src/ui/main.js` 使用原 `ui.notify.open`，只在偏好保存及读回确认后反馈；旧 Host 走 4.5s 自动消失回退，不再提供「知道了」确认按钮；`src/ui/model.js` 含 `createTaskNoticePublisher`，可信 `trusted/CurrentTask.tsx` 另处理执行与回传。保留对不同请求身份、Run/Result、交付回执及 UNKNOWN 的隔离。
- 旧 [CI 42983420751](https://github.com/shopable-ai/opendesk-browser/actions/runs/42983420751) 的 Node **70/70 PASS**，但 Chromium 因隐藏的收藏操作失败，未晋升。此为历史失败，不再作为最新阻塞。
- 最新直接读取 [CI 42989278190](https://github.com/shopable-ai/opendesk-browser/actions/runs/42989278190)：head `0e237927272b657d62148ccb56021d75580a6cf9`，整体 **SUCCESS**；Node **71/71 PASS**，源码组件真实 Chromium **320/360/400 px PASS、21 张截图**（只是 `UI_COMPONENT_MOCK_SDK`，**不代表 MV3 安装或真实 Task 执行**）；原打包器候选构建、`--promote-from`、`--check-project` 全部 PASS；`PROJECT_PACKAGE_MATCH`。
- 真实仓库唯一正式包 `projects/webflow/webflow.opendesk-tool.json` 已在 [e2e3013](https://github.com/shopable-ai/opendesk-browser/commit/e2e301383a53e8e86eadf4c4edde556feb0eb02f) 提交 main；与 `tool.config.json` 同为 **0.3.27**，正式包携带 `createTaskNoticePublisher`。CI 校验包长度 **103849 字节**、SHA-256 `4008ed394a171ba91649e97e916d974e0352e1fe8c2c2e89580fa2cc3e02abca`，原 Task pins/权限未扩张。无需再次构建或制造第二份正式包。
- 本轮只核查 GitHub、CI 与正式包；本机 CodexPro `UNAVAILABLE: Connection failed`，OpenDesk Mac 连接探测返回 HTTP 429，未取得 Chrome 已安装 Tool 版本、安装身份、Host R1.2 支持、截图、真实 Run/Result 或回传的现场证据。**严禁把 CI 源码组件 Chromium 当作本机 Chrome 已验收。**

**本任务五级状态（证据即状态）：** `SOURCE_IMPLEMENTED=PASS`（复用已提交的 R2 源码）；`NODE_TESTED=PASS`（CI 71/71，绑定上述 head）；`PACKAGE_READY=PASS`（唯一 0.3.27 正式包及 `PROJECT_PACKAGE_MATCH`）；`CHROME_TESTED=NOT_TESTED`（仅有 CI mock-SDK 组件测试）；`BUSINESS_ACCEPTED=NOT_ACCEPTED`（尚无本轮新真实请求/回传链证据）。

**唯一未完的 T04 现场闭环：** 使用现有「扩展」安装/更新入口审阅并升级唯一 0.3.27 包，不直接修改安装记录；读回真实 Web Flow 安装版本、来源、身份和 Host R1.2。A：主题或收藏偏好保存并读回，验证一次底部 Toast 自动消失、无「知道了」横幅，检查旧 Host 回退。B：选一个**全新已安装、已授权**的安全测试 Task，按原双阶段确认仅执行一次，采集 `requestId`/`runId`/`resultId`、Run/Result 持久读回、单通知状态更新、真实网页业务结果及独立的原聊天 delivery 回执；失败/UNKNOWN 不自动重放。关闭与重开 Side Panel 后**只读恢复同一请求**；通知关闭不改任务记录，保留截图、版本和授权代次。历史 UNKNOWN 请求不得为测试再执行。现场成功后方可将 `CHROME_TESTED`、`BUSINESS_ACCEPTED` 升级 PASS。

**本轮范围：** 不重写 R2 通知/Controller/Runner/任务列表，不创建新测试包、并行报告、分支或 worktree；本轮只修正现有文档过时状态。其余未核验项继续严格标记 NOT_TESTED。

---

## Web Flow R2 通知旧横幅清理与正式包缺口（2026-11-11，OD-AI-WORKFLOW-BRIDGE）

**用户现场现象：** Web Flow 偏好保存后仍展示「偏好已保存并读回。」「知道了」横幅，且未观察到新的任务 Toast。已读 GitHub main 核对出两个不同问题，不能将偏好保存提示当成任务通知验证：(1) 应用 main.js 仍保留旧 setNotice 成功横幅；(2) 正式 `projects/webflow/webflow.opendesk-tool.json` 仍是 **0.3.26**，其中 js 不含 `createTaskNoticePublisher`，而最新配置已为 **0.3.27**；仓库工作流在普通 push 上只验证候选，正式包写回需要经同源校验的显式发布。

**本轮源码修复（main）：** `projects/webflow/src/ui/main.js` 已将「偏好已保存并读回」及「未运行步骤已取消」等短回执改用原 `OpenDeskTool.ui.notify.open`（Host 接受才算通知通道有效），没有新 Host / 执行权限；旧 Host 缺失、拒绝或调用失败时只给 4.5 秒可消失的原工具正文回退，不出现「知道了」按钮。长时间操作/UNKNOWN 仍在原业务状态和恢复入口，不替换为短 Toast；其旧信息横幅改用关闭图标而不是确认按钮。新增定向测试验证真实保存读回后才发通知、旧 Host 回退、失败零成功通知，源码 V8 语法解析通过。提交：`92139db13c79c9325d1d4d8ea11e5e2fcd00aa09`、`a39ac2d46d7116420f92dda67bad520ea18c009e`。

**本轮相关 CI 阻塞与最小修复：** 提交 `a39ac2d4` 的 [Web Flow 包工作流 42983001376](https://github.com/shopable-ai/opendesk-browser/actions/runs/42983001376) 中，定向 Node 源码与正式候选构建已通过，随后 Chromium UI fixture 失败于 `webflow-compact-browser.mjs:251` 的「第二行收藏按钮 hidden」；真实产品 CSS 已把脚本行快捷操作改为 hover/focus 显示，测试在未触发鼠标悬停时直接点击隐藏元素。此失败属于测试驱动未适配已存在交互，不是 R2 Toast 运行失败；已在 `5132f6aabe486f9ff118c4d716975e112d0e3f18` 的测试夹具中先使用 CDP 真鼠标悬停、等待收藏按钮出现再点击，未放宽产品 UI/运行权限。后续包工作流 [42983238360](https://github.com/shopable-ai/opendesk-browser/actions/runs/42983238360) 仍须等待完整结果，不能提前宣称通过。

**补充：Chromium 输入类型回归（2026-11-11）：** [CI 42983238360](https://github.com/shopable-ai/opendesk-browser/actions/runs/42983238360) 进一步确认真实 Linux Headless Chromium 的 `hover:none / pointer:coarse` 路径下，快捷收藏按钮按产品 CSS 设计永久隐藏，单靠 CDP 移动鼠标无法显示；测试必须经已有「更多 → 收藏脚本」访问可见入口。`9d4a7438fdc468b6c473c2ea1dcab54e4263ede5` 已将夹具按 `matchMedia` 区分 hover 快捷与 coarse menu 两种真实交互，仍保留用户原操作断言，不改产品样式。新 CI [42983420751](https://github.com/shopable-ai/opendesk-browser/actions/runs/42983420751) 待最终核验。

**未完成及证据边界：** `SOURCE_IMPLEMENTED=main 已提交`；`NODE_TESTED=新增完整定向 CI 尚无最终通过回执`；`PACKAGE_READY=NO`（正式 0.3.26 仍旧源码，不能拿 tool.config 0.3.27 替代）；`CHROME_TESTED=NOT_TESTED`；`BUSINESS_ACCEPTED=NOT_ACCEPTED`。CodexPro 本地连接本轮返回 UNAVAILABLE。原 Web Flow R2 执行状态通知源码与可信 CurrentTask 已有接线，本轮不复制其业务。**唯一下一步：** 按原 packager 检查本轮改动的 Node 回归、构建同源候选/晋升唯一正式包，并经现有 Side Panel「扩展」安装更新；分别实测偏好保存 Toast 与一个真实获准 Task 的 RUNNING→Run/Result 核验→回传/失败/UNKNOWN。核对实际安装版本、授权代次、Host R1.2 支持及通知像素可见性；不可自动重放旧 UNKNOWN，不触碰并行 watcher/dist。

---
## Web Flow「运行」共享「我的」可信抽屉（2026-11-11；设计交接）

**原始目标：** Web Flow 的脚本列表 ▶ 在当前 Side Panel/app.html 右侧打开「我的」现成可信 TaskRunSheet，用同一 Schema/表单/JSON、TaskWorkbench 与 RunHost 执行。保留原列表 hover 图标；Web Flow 来源先持久“保存并核对”，再由第二次明确用户点击确认执行一次；旧 UNKNOWN 不重跑。固定检索词 OD-AI-WORKFLOW-BRIDGE。

**本轮已完成：** 核对 `src/ui/react/tabs/tasks.tsx` 的 openParameters、`my-page.tsx` 的 MyTaskWorkspace/任务抽屉、`task-workbench.js` 的 taskRunClick→run、Web Flow `src/ui/main.js` 的行内参数与旧 prepare/run、`sidebar-tools.js` 的 `tasks.open` 仅导航管理。写入 [专项设计/职责与验收](shared-task-run-sheet.zh-CN.md)、[独立可点击 HTML 预览](../preview/index.html)、[下一轮开发提示词](../prompts/GOAL-shared-my-task-run-sheet.md) 并在原产品合同登记。本轮没有修改可信运行代码/正式 Web Flow 包。

**明确尚未完成：** 抽取共享 React TaskRunSheet、从工具 UI 触发可信 Host 的 UI-only 打开调用、在两个容器右侧呈现、Web Flow 来源可信准备持久化读回及唯一 TaskWorkbench.run 接线、跨来源占用排他与旧 Web Flow pending 的冲突检查、定向 Node/Chrome/正式包验收，均 **NOT_IMPLEMENTED / NOT_TESTED**；静态预览不能证明实际功能。当前 `tool.config.json` 指向 0.3.27 / 百度 1.1.5 / Google 1.0.3，而本次读到的根正式工具包 0.3.26，需在下一轮重新核对最新 main 与已安装实例。

**下一条最小用户操作：** 在 Web Flow 脚本列表点百度 ▶，只打开与「我的」共用抽屉而不触发执行。未通过前先修该最短 UI 路径，然后依次修复可信两阶段 → 单次 TaskWorkbench/RunHost → 原结果/UNKNOWN 安全 → 两容器复验。保留并行 owner 与旧真实百度未释放请求，不自动补跑历史请求。

---

## 自动运行控件稳定性（2026-11-11；核心 UI 修复）

**当前操作与原因：** 打开 Web Flow 时，`AutoSettings.tsx` 在首轮异步读取及写入期间临时插入“关闭未来自动准入”，完成后又移除；未知状态文字还会被开关替换。真实组件的 ego 慢读取复现中，首页控制区从 102.5px 缩为 61px。该控制归本项目固定编译的可信 UI，不在应用 JSON 内。

**设计与实现：** 复用原共享 Switch、原控制器和唯一 React 根；固定 44px 控制槽，读取期间以中性占位和明确状态表示未知，不冒充关闭，不自动修改授权。正常开关在原位更新且等待 Host 回执；“运行与授权 → 应急关闭自动运行”始终保留原 deny-only 操作，不随读取/保存插入首页。失败原因持续显示，UNKNOWN 同时显示原具体错误。已开始的任务继续由“当前任务”停止，不回滚或重放。

**写入与验证：** 本次只改 `trusted/AutoSettings.tsx`、原 `tests/auto-settings-ui.test.mjs` 和该组件在 `scripts/bundle-provenance.mjs` 的精确审阅 pin，以及本段和产品合同。新增首读/保存/刷新稳定性回归；现有手势、撤销、迟到回包及反馈等定向检查 56/56 PASS。ego TaskSpace 72 的真实组件/模拟数据复测中，首读前后控制区恒为 61px，首页关闭按钮出现帧数为 0；这不是实际 Chrome 安装通过。并行 main 同步保留本修复并增加独立文件管理入口后，当前源码再次通过 56/56。未改应用包、版本、权限或用户自动运行状态。

**当前生效边界：** 复用已有 `dist/development` writer PID 76922，未停止/重启它或覆写输出。现有固定工作台构建被并行 AI Proxy 来源 pin 失配（当前检查 `projects/ai-proxy/src/Settings.tsx`）阻断；旧 watcher hooks 也曾报告本组件旧 pin。当前组件 pin 与源码一致，但新固定产物及已安装 Side Panel 生效仍 **NOT_TESTED**；不得以工具 JSON 更新替代。下一步仅在相关 owner 恢复来源审阅/原配置 hooks 后，由原 watcher 编译，沿安全刷新入口核对打开 Web Flow 的实际控件。保留其他任务、草稿和 UNKNOWN，不重复真实 Task、不进入 production/全量验收。证据见 [control-stability-20261111.json](../evidence/control-stability-20261111.json)。

## Codex 本地 MCP Demo · 源码完善与 Mac 交接（2026-11-11，OD-AI-WORKFLOW-BRIDGE）

**原始目标：** 已批准的 WebFlow 浏览器任务完成后，依托现有 OpenDesk 可信 Native/MCP 桥接，唤起官方 Codex 本地桌面并创建未发送草稿，或经 Codex App Server 创建新 Thread、提交一次只读 Turn、取得真实回答和持久身份，最终将可信回执展示于原 WebFlow。**当前这条真实 WebFlow→Native→Codex 入口尚未接线。**

**本轮增量（仅独立 Demo，main）：** 复用 `projects/webflow/demos/codex-local-handoff/` 原源码，不重建项目。Codex App Server 结果优先收集最终 `item/completed agentMessage.text`，允许 `turn/completed` 完整快照回退，delta-only 明确标成非权威；`turn.status=completed` 不再直接得到 `businessSuccess=true`，改为 `businessSuccess:null`、`taskVerified:false`。超时、子进程异常、权限请求或 RPC 拒绝的错误回执包含已取得的 `threadId`、`turnId`、`submissionState`，UNKNOWN 不重试。保留原 MCP 初始化门禁与同服务 single-flight，CLI 拒绝未知 flag。新增针对 final/stream/empty/failed/approval/timeout/crash/error-envelope/并发等回归。Codex 原生执行提示词写入 [CODEX-LOCAL-ACCEPTANCE.prompt.md](../demos/codex-local-handoff/CODEX-LOCAL-ACCEPTANCE.prompt.md)。

**实际证据与限制：** NODE = 独立 Linux Node v22.16.0 `node --test projects/webflow/demos/codex-local-handoff/demo.test.mjs` **16/16 PASS**（按提交的业务逻辑本地同源测试），GitHub main 六个源码/文档文件逐个读回身份核对。**不是当前 main 工作区在真实 Mac 的构建/执行证据。** MAC_DRAFT、MAC_TURN、DESKTOP_THREAD = NOT_TESTED；BROWSER_NATIVE / WEBFLOW_E2E = NOT_IMPLEMENTED / NOT_TESTED。旧百度/Google Task、其它 Markdown/A→B 链路与正式 WebFlow 包均未修改或重放；未调用真实 Codex、Native、Chrome，也不宣称本轮完成业务闭环。

**下一条最小用户操作：** 在真实 Mac 的现有 `main` 工作区打开上述仓库内 Codex 提示词，先做只读 deep link 草稿和 App Server Thread/Turn/真实回答/桌面同会话核验，按实际结果最小修复；实测可证后再由可信 Browser/Native owner 补固定受审阅入口并完成原 WebFlow 单次结果回填，UNKNOWN 保留原身份只读对账。禁止把本机模拟 MCP CLI 触发器当已安装 WebFlow 执行权。

---

## Markdown 双聊天执行纵切 · 本轮实际源码与未接线边界（2026-11-11，OD-AI-WORKFLOW-BRIDGE）

**唯一产品目标：** WebFlow 读取并冻结真实 GitHub Markdown T01/T02 → 用户一次明确批准 → 原 ChatGPT Task 0.2.0 在两个不同的普通 ChatGPT 新聊天中各发送一次 → 以原 Controller 持久回执、消息身份和完整回复独立验收 → Native Workspace 写入并独立读回 T01/T02，T02 只接收已读回的 T01 完整 JSON → 重启/刷新只恢复原身份，不能重新发送。

**本轮已提交的真实增量：** `src/md-run-contract.js` 修复“发送前必须存在 /c/ URL”的错误状态顺序，增加不可重放的 `TASK_DISPATCHED` 和 `WRITE_DISPATCHED`；`trusted/md-workflow-engine.js` 负责同一 run 的串行 T01/T02 编排与已安装 Task 精确 pin 检查（非新的 Runner/Authority）；`trusted/md-run-receipt.js` 从原 Controller 的定向快照、保留页与已审阅 0.2.0 结果校验身份；`trusted/md-run-ledger.js` 在原 `frameworkKV` CAS 上接入只读回复恢复；`trusted/md-native-artifacts.js` 在既有 Native Files Port 上实现写意图冻结、一次派发、真实 ACK 和完整字节/SHA/版本读回。原 `src/platform/host/controller-methods.js` 只读快照增加 `requestId` 精确选择、安装 pin 的有限投影；并行开发和旧不可变 Task 均未覆盖。定向测试已放入原 Bridge CI，未造第二个 Demo/账本。

**实际证据：** Bridge 定向 Node 在 Run 42876850458 为 **103/103 PASS**（纯代码合同与模拟副作用，不是浏览器）。其后新编排器初次测试出现 Schema fixture 缺失 `title`，已在后续提交修正；此项最新绿灯仍须绑定对应 HEAD 和真实 CI 日志核对。与此无关的百度/GitHub 最新并行来源验证或 V2 Schema 测试失败不能冒称 Markdown 两聊天失败/成功。Mac CodexPro 连接 `UNAVAILABLE`，OpenDesk Desktop MCP 返回 Session terminated；**无真实 ChatGPT 聊天、真实 Native 文件、正式包或整链验收证据。**

**仍然阻塞点击一次开始：** (1) 原可信 Side Panel/Host 尚未针对冻结的来源 SHA、账号、安装身份、文件作用域创建一次性双任务 Authority 审阅，`md-run-ledger.js` 和 `md-workflow-engine.js` 尚未装入真实宿主；(2) 实际登录账号身份验证尚无安全可调用接口（`verifyAccount` 为受信注入要求，不能从模型文字/未验证页面猜测）；(3) 原 Native Files service 仅向可信文件设置页/已验证连接开放，未把经过 workflow grant 的 T01/T02 精确文件作用域委托给本 Host；(4) `src/ui/main.js` 的「开始」仍禁用，未展示运行/两条链接/成果；(5) Package/Chrome/真实 80/160 与 81/162 双运行均 NOT_TESTED。**绝不可借 sandbox.tasks.start 假手势或直接跨信任域调用 files.request。**

**状态：** `SOURCE_COMPLETE=PARTIAL`；`NODE_TESTED=PARTIAL`（最新专项必须按 commit 验证）；`PACKAGE_READY=NO`；`CHROME_TESTED=NO`；`BUSINESS_ACCEPTED=NO`。

**唯一下一步：** 在原可信 Host 与 Native 文件服务完成 workflow 授权入口及真实账号身份栅栏，接入现有 ledger/engine，再启用原 MD 页并执行实际 Chrome T01→文件读回→T02，随后才打包晋升。不要重新编写已完成的 Task、解析器、Native adapter 或独立 Runner。

---

## 2026-11-11 · Web Flow R2 任务通知 P0 当前执行卡（OD-AI-WORKFLOW-BRIDGE）

**原始问题与目标：** 用户手动/自动/按原批准计划触发浏览器脚本后，希望在 Side Panel/PC 已打开工具宿主清楚看到开始、进行、脚本完成、实际结果回传、失败和 UNKNOWN；同一原请求只更新已有通知，并能通过原任务页面恢复查看 Run/Result。通知只消费可信状态，不授予新权限、不重放任何脚本。不可见宿主的跨窗口通知和网页注入不是 P0。

| 任务 | 已实现源码/证据 | 未完成与验收边界 |
| --- | --- | --- |
| T01 事实与边界 | 复核 AGENTS/README/合同/计划、R1.2 唯一 API 与 Toast Store、Bridge/Host、手动 tasks.start/read 及可信 CurrentTask 的原 receipt；确认无现有 Web Flow 任务 Toast 接线。 | 不重建 Controller/Scheduler/Authority 或其它并行 A→B、MD 链。 |
| T02 权威文档 | 本卡只记开发/测试进度；product-contract 保存业务语义与阶段；框架 confirmation-and-feedback 只保存跨工具边界；公共 API 签名保持 docs/api/sidebar-tools 不变。 | 不建平行合同。 |
| T03 手动任务通知 | src/ui/model.js 新增 taskNotice/createTaskNoticePublisher；src/ui/main.js 在原已读取 Run/Result 后调用 notify.open/update，按同一 clientRequestId 去重、最多 12 次更新、卸载 dismiss；UNKNOWN 不重放、completed 不等于业务成功，block/no_results 等报告警告；拒绝与接口缺失保持原记录。 | 只针对已打开手动沙箱宿主。 |
| T03 可信自动任务通知 | trusted/CurrentTask.tsx 从同一原 receipt 核验 requestId、persistence、release、delivery，采用已有 view.addToolToast/updateToolToast，处理完成/失败/UNKNOWN 与单条更新；trusted/AutoSettings.tsx 和 src/ui/react/app-shell.tsx 仅传递原可信 Host Toast Store。 | 依附原可信「当前任务」及可见宿主，非跨窗口分发；不改变网页侧或调度。 |
| T04 最小交互 | Toast 纯文本；原手动「记录 → 查询原请求」、自动「运行与授权 → 当前任务」保持详情入口。关闭通知不删 Run/Result；只有 delivery=confirmed 说回传确认。 | 不新增公开 notify 回调/URL。 |
| T05 定向测试 | tests/task-notice.test.mjs、tests/current-task.test.mjs、tests/webflow-recovery-ui.test.mjs 增加投影、同句柄更新、旧 Host、UNKNOWN、恢复、不执行重放检查；app.ci.json 登记纯状态测试；独立 V8 对项目 model.js 真实加载并执行 8 个烟雾断言通过。 | GitHub Node 完整定向 CI 还须以最终 HEAD 运行结果确认；Chrome 安装/目视/原网站 Task 未验证。 |

**源码变更提交（main，按文件）：** model 22a2a5b24fe8 / 9f80e6f621cd；手动 main a2a3f508ec2f；自动 CurrentTask 1b2cdc4b3694 / d0eea683e177；AutoSettings 3b707abd68d7；app-shell e83ef2cc113e；测试 task-notice 66ab37ff5b3a / 58411eaf4ce5、current-task e3688a9cb9ca、recovery b94c90f3cde6、app.ci ec9a170609d9；修复旧包测试依赖计数断言 26bb940509ad。以上都是源码提交，非安装验证。

**首次 CI 阻塞及处理：** Web Flow 包工作流 [42877403405](https://github.com/shopable-ai/opendesk-browser/actions/runs/42877403405) 的实际 Node 步骤 **63/64**，一项是原 tests/webflow-ui.test.mjs 中固定断言 `scripts.length===1` 与现行构建器从两个已声明依赖产生两项 Script 的事实不符；与通知运行行为无关。已最小改为与正式 tool.config.json 的固定依赖数量及路径逐项比对（26bb940509ad），需等新一轮同源 CI 核对，不能提前写 PASS。

**当前分级：** SOURCE_IMPLEMENTED=main 已提交；SOURCE_SMOKE=项目 model.js 的直接 V8 验证 PASS；NODE_TESTED=最终代码定向 GitHub CI 待证据；PACKAGE_READY=未通过当前候选同源构建/晋升（正式 webflow.opendesk-tool.json 尚未证明包含新增通知）；CHROME_TESTED=NOT_TESTED；BUSINESS_ACCEPTED=NOT_TESTED。共享 dist/development、watcher、并行未提交工作及原运行记录未触碰。

**2026-11-11 反方审计与最终源码增量：** 严格约束手动终态必须与持久 Result.state 匹配（避免单凭 completed/stop 导致成功或已停止误报）；可信自动回传追加 submitted/unknown/confirmed 三级提示；页面切换后旧终态不重新弹出；读回权限失败时把既有成功 Toast 降为“结果未确认”且不生成 Run；可信 Host Toast 限定每实例每分钟三次创建、十二次更新、三十分钟句柄有效，旧实例销毁即清理。关键后续提交：model `e0fa70ce9f5c`、手动入口 `6bd075c32c3a`、CurrentTask `e53ac9f57f50`、相关回归测试 `d5acc7c398b8`、`3f8ace1fcf17`、`73a4a0b84207`。根据 GitHub 最新读取，完整 Web Flow 包及 App CI 尚无最终同 HEAD PASS；6/6 个项目 task-notice.test 真实逻辑在隔离 V8 中逐条执行通过，**不是 Node/Chrome 通过**。原 63/64 失败已核因并修复旧脚本数量断言，但修复后必须重新获取完整 CI 通过证据。Scheduler 自身的独立 Fire→Run 通知是否进入本 Web Flow 消费者尚未独立核验；不能靠本次手动/自动源码替它做成功声明。

**下一步唯一动作：** 取得最新提交的定向 CI 最终结果并只修确切失败；之后交本地 Codex 对唯一正式包按原 packager 候选→同源验证→用户批准下安装，真实 Chrome 最短验证手动 RUNNING→completed、可信自动同次结果/回传与 UNKNOWN、关闭侧栏/刷新恢复，不改旧权限、不重放任何未知任务。P1/P2 延期。

---
## A→B 单次回填 · 源码补缺接续（2026-11-11，OD-AI-WORKFLOW-BRIDGE）

**原始目标：** 用户在 ChatGPT 对话 A 发出指令，Web Flow 用原 V2 单候选审批与原 Controller 在新标签 B 准备草稿（默认 send:false），只有明确批准 send:true 才单次原生发送。仅当 B 出现匹配的用户消息、完整助手回复与真实持久 /c/ 链接后，原受控 delivery 才把可点击 B 链接、Run/Result 和必要状态回填给来源 A；ACK 不明时按原身份查询，严禁补发。GPT-6/High 指定值不可核验时必须停止。

**已有成果（不计本轮新增）：** 0.2.0 固定包和审阅保护、V2 固定解析/来源/独立批准、原 Controller owned-tab retention、原 Run/Result 读取、原来源 tab/document 定向交付与 UNKNOWN 围栏。0.2.0 对 model/effort/thinking 显式要求仍是安全拒绝；`src/chat-handoff-contract.js` 仍只含纯数据合同。

**本轮差量源码：** `src/chatgpt-conversation-result.js` 为原 0.2.0 结果提供严格校验和有界回填：未发送草稿不得有 /c/ 身份；已发送结果须匹配审批 prompt 长度、固定来源、原生消息引用、完整回复和确切 `https://chatgpt.com/c/UUID`。原完整回复留在同一个原 Controller Durable Result（可至 64 KiB）；送 A 的文本含真实可点击 URL、原 Run/Result 身份和明确标为预览的短摘录，仍遵守 8192 字节回传上限。接入 `chatgpt-fixed-bridge-host.js` 的原 durable 验证/formatter，不新建 Runner、Host、Ledger 或安装器。新 `chatgpt-create-result.test.mjs` 已接入原 Bridge CI，测试仅代表 Node 层，不能证明 Chrome 发送。

**验收状态（本轮实读 CI）：** SOURCE = main 已提交（`c431b256` 与安全修复 `f9ee003e`）；NODE_TEST = [GitHub Actions Run 42862131792](https://github.com/shopable-ai/opendesk-browser/actions/runs/42862131792) 语法通过，专项 Node **61/61 PASS**，综合 **166/167**（唯一失败为并行 AI Proxy `projects/ai-proxy/src/QuickPanel.tsx` 固定来源锁）；PACKAGE = NOT_TESTED（该 CI 构建步骤因综合检查失败跳过）；CHROME = NOT_TESTED；BUSINESS = NOT_TESTED。不能继承专项通过到整体构建或实站。GitHub 只可查已提交分支，不可查本机未提交工作树。未经 Chrome 现场核验不得向用户宣称 A→B 已经可用。

**依然未完成：** GPT-6/High/Thinking 真实选择与读回；账号一致性；发送中断后不重发的只读续查；长提示词 SHA-256/owner/TTL 安全引用；真正 Chrome B 回复完整与 A 一次回填/草稿保护。启动前 activateTab 属独立 P3，不阻碍本轮回填修复，但尚未核验。

**唯一下一步：** 先核本轮精准 Node CI；之后在真实已安装 Chrome 以安全测试聊天实证来源 A → B 单次发送 → 原生 URL/回复 → A 单次链接回填。仅按真实失败修复，不清理任何历史 UNKNOWN 或并行项目。

---

## 2026-11-11 · 增量修正：Markdown ChatGPT 0.2 实际发送生命周期（OD-AI-WORKFLOW-BRIDGE）

**真实用户目标保持不变：** 点击一次开始，T01 使用第一个新 ChatGPT 聊天取得完整回复并授权写文件、读回，T02 在第二个不同聊天中只读取 T01 完整 JSON 正文并再次保存读回；中断不重复发信。

**本次源码增量（不能视为业务整链完成）：** 纠正 `src/md-run-contract.js` 与不可变的 0.2 ChatGPT Task 的逻辑冲突：新 Task 是**一次受审的原生提交，之后取得真实 /c/ URL**，不能预先假设已创建持久聊天。现在合同先冻结安装 pin、授权、提示词 SHA 和原请求身份，再允许记录原 Controller Run 身份；在原请求的可信持久结果真正读到后才一次性记录聊天、文档、账号、用户消息、助手消息及完整回复。ACK 丢失可对原请求只读对账并结算，UNKNOWN 不生成新请求；暂停后的已发结果和文件读回可结算。新增唯一确定性 T01/T02 提示词生成器，T02 使用 `steps[0].readback.text` 完整正文，提示词不注入计算期望值。对应定向 Node 测试改为真实 0.2 事件顺序并覆盖 35→36、未知/暂停/身份伪造。此处修改的是**数据合同**，没有修改已发行 Task 0.2.0 的固定源码。

**尚未完成且绝不冒充：** 原可信 Host 尚未把 `trusted/md-run-ledger.js` 接入实际用户授权及 Controller Task 调度，账号身份核验、原持久 Run 只读恢复、Native Workspace 的真实写入/独立读回、沙箱 MD UI 启动/状态展示、正式包同源晋升及 Chrome 两聊天业务验收均未完成。**MD 页面“开始”保持禁用。** 后续首要工作仍是可信 Host 执行纵切，不应回头开发已有的解析器、账本、0.2 Task 或另建 runner。

---

## 百度固定脚本核心 UI 目标与关键条件（2026-11-10）

**最新阶段（20:10）：首页真实手动请求遇到验证码，核心链未完成。** 当前对话 01a1c556 在自有 ego TaskSpace **61** 从百度首页进入真实 WebFlow **0.3.26**，核对百度 **1.1.5 / generation 4** 及原双 hash 后保存 `MDN Web API MutationObserver`；请求 **webflow:fcd2a5b4-c77e-430e-ae7b-1cd2b5e68caa** 明确确认一次。实际页面跳到 `https://wappass.baidu.com/static/captcha/tuxing_v2.html`，回跳参数为本次关键词结果页；原生页面显示“百度安全验证／请完成下方验证后继续操作”。未取得三条结果，未重试、解验证或重放。WebFlow 显示“原请求仍未确定”、阶段“执行中”、资源释放 `not-started`，**不能据此认定底层未执行或已释放**；Run/Result、输入读回、实际准入次数和持久终态均待只读核对。

开发环境仍为原 `dist/development`，writer **PID 1475 / 43119** 在本轮只读核对时存活；真实调试页显示服务已连接、extension ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、applied revision **4fbac865a7b7d5ad4419f3436de5dc5e55e31e75bab596a04cf899e535c9d006**，执行前槽空闲。磁盘加载目录没有访问内部页重验。随后 ego 明确报告 Space 已交给用户控制，本轮立即停止浏览器操作，未创建控制页／CDP 会话，也未调用 finish 或再次接管；原 UI 租约已释放。只更新百度文档与原证据，未改产品源码、包或 pin，不继承其他候选的原生成功。

**唯一接续动作：** 用户完成页面验证并明确继续后，恢复同一 Space，先只读查询上述原请求和匹配 Run/Result、已发生效果及真实释放状态。旧 UNKNOWN、ACK 缺失和未释放记录不补跑。此前首页 `E_DOCUMENT_REPLACED` 仍是历史待修；公开 Controller 的 `click({waitUntil:'load'|'domcontentloaded'})` 已声明同 Origin 整页导航交接，但本轮验证码跳到不同 Origin，不能用放宽文档／Origin 保护修复，也不能在验证码阻塞下宣称该 API 修复已验证。首页成功后才核对成功结果的刷新／退出重开不重跑；ChatGPT、V2、Google、production、评分与全量矩阵继续延期。原证据新增 `continuation.homepageCoreAttempt`，历史字段保留。

**以下是 18:56 历史范围：限定手动请求条件已实测，不代表首页搜索全链或正式验收。** 源对话 01a1c483 的目标维持原暂停交接说明；接收对话 01a1c4e4 的窄目标仅包含失效状态与原链恢复、新手动请求三条结果、刷新和退出重开不重复。用户恢复目标后，继续沿原入口完成；原 18:11 blocked 是历史状态。成功 Run 走固定脚本已声明的“精确关键词结果页只读”分支，首页跨文档替换仍会安全停止，不以结果页 PASS 替代该分支。

| 条件 | 实际操作与通过标准 | 最新证据状态 |
| --- | --- | --- |
| K1 · 安装与真实入口 | 原生 Side Panel、原工具及任务身份，不冒用标签页授权。 | ego TaskSpace 54 的原生侧栏及其自有 sandbox 通过 CDP Input 操作。并行 owner 已更新 WebFlow **0.3.25**，实际委托 packageHash 与正式 JSON SHA **68c1b9944256fb6c0b02acc88d22e6b65554c91e3bb29d0fbbf8b167024e350b** 相符；extension ID ccfcjegpkdlgbclopjmadlcjedelidmf。固定 dist/development 三项运行资源真实 fetch 均 200；加载磁盘路径本轮未从 Chrome 内部页重新读取。 |
| K2 · 失效状态 | 原因可理解、禁用运行、保留诊断与原恢复入口。 | **PASS**：当前运行时更新再次呈现“待重新验证”，明确原验证失效及重新验证/安装步骤；运行禁用，原任务管理入口实际使用。 |
| K3 · 原链恢复 | 同源码开发成功 Run、真实释放、核对证据、可用及原安装审阅。 | **PASS（本轮新证据）**：Run **301e642d-92f4-4325-a065-2ed29f89b796** / Result **693a3729-366e-4e09-b582-9010d4b3321e**，JavaScript MDN 精确结果页只读，success/count=3/workerRetired/released。原目录接受真实证据并确认安装，保留安装 ID 7d9454ed-a979-40ef-ad6e-1e18a45c2654，generation **4**，WebFlow 恢复可手动运行。 |
| K4 · 新手动请求 | 真实 WebFlow 保存步骤、明确确认一次，三条自然结果及 Run/Result、释放。 | **PASS（精确结果页只读）**：新请求 **webflow:e217bd20-4c4c-4ebf-a77d-4037c9db69bb**，JavaScript MDN；admissionCount=1/maxAdmissions=1，Run **9d983fd5-5a7c-4a0b-b98a-f6f6e57050c8** / Result **9e226e27-2eaa-4331-8cc7-54b106c69eed**，completed/success/count=3/workerRetired/released。原 Controller 持久结果已在真实 WebFlow 读回。 |
| K5 · 刷新与重开不重复 | 刷新安装状态、退出重开后，原结果可读且 Run ID 集合相同。 | **PASS**：18:53:26 成功基线 → 18:53:41 刷新安装状态 → 18:56:27 原生返回扩展列表、重开 WebFlow、“记录 → 展开完成项 → 查询原请求（只读）”。同一成功 Run/Result 与 released 可读；**16 个百度相关 Run ID 集合逐项相同**。 |
| K6 · 安全与边界 | 不重放取消/UNKNOWN，不清账本、不停他人 Run/页面/服务。 | **PASS（本轮范围）**：旧 webflow:7a3cad80… 仍 cancelled=true/admissionCount=0/runId=null；本轮失败 Run 均保留。没有产品源码/来源 pin 修改、第二 writer、他人停止、混合提交或推送。既有 59/59、7/7 与同源检查不重复，也不声称全量回归通过。 |

**本轮失败与成功必须分开：** 同源码首页开发 Run 5f5024d3-1bef-420b-aa89-86ff13aa560d 已把页面推进到结果页，但文档替换触发 **E_DOCUMENT_REPLACED**，随后 workerRetired/released；未重复点击。新手动请求 webflow:38aabfce-dcdd-4d2a-8772-a9e4ac8494dd 的关键词 MDN JavaScript Promise 与当前 JavaScript MDN 结果页不同，Run d16944f9-0033-4d4b-8add-9df9f9319f50 因 **E_TARGET** 终止并释放，未重放。之后另建、另行确认匹配当前精确结果页的新请求才取得上述成功。首页跨文档搜索链仍未修复，不算本次已通过；不放宽文档、Origin 或 UNKNOWN 栅栏。

**重开方式与 UI 状态：** 已完成请求在重开后的“记录”可见；展开并点击“查询原请求（只读）”后显示完整持久结果，不能把历史摘要当当前结果。只读查询曾因自动化控制页被置前而返回 E_DOCUMENT_STALE；切回本任务原百度页后，同一请求查询成功，没有新执行。真实侧栏使用 ego 已公布的 CDP 入口操作，原 CUA 枚举超时、桌面连接 429 是接口不可用，不是缺权限；没有绕过浏览器权限提示。

**开发环境与历史阻塞：** 旧 PID 30103 的固定来源校验失败和三个资源缺失保留在证据 continuation，18:11 曾连续三轮后标 blocked；恢复后原服务已由其他 owner 重启，本轮未停止或替换 writer。18:57 的真实 HTTP 资源读取 revision **6b5c3d3384b134389e5bebc9b0b2683d887c16e1ec162996a1e24bf686168771**，只代表读取的输出，不冒称每个活文档已应用该 revision。成功 Run 的 builtinIdentity 独立保存在证据。并行热更新关闭过本任务工具标签页和旧 UI，均只在 TaskSpace 54 恢复自身入口，未重装浏览器或接管他人页面。

**范围及交付：** 本续跑仅更新本执行卡、README 百度段落及[原证据的 resumedCompletion](../evidence/baidu-core-ui-20261110.json)，保留 Google owner 后续正文。阅读目录独立事项维持旧记录，不参与本目标。保留源码/构建/实际安装/运行的证据边界；不提交或推送，不进入 production、评分、全量 CI 或其他业务。

## Google 默认焦点失败修复当前卡（2026-11-10；01a1c495）

**本次接续核心三轮已完成；源对话 01a1c495 目标最后实读 paused，未改其生命周期。** 用户最新明确“ego 浏览器应该支持taskspace 并行，你继续”，因此复用 TaskSpace **53** 的绑定 Page API 并行操作；原生 UI 租约不再作为全局阻塞，不操作全局键盘、剪贴板或其他 Space。目标仍为新 ChatGPT 聊天的默认、严格 `showExecutionTab:false` 独立审阅、另一新聊天默认三条完整链：同次首页填词/点击/三条真实结果、持久 Result、原聊天仅一次回传、AI 续答完成、无草稿和资源释放。production、全量 CI、V2、评分、百度/TOC 留各自范围。

**旧失败已收尾：** 原 request `9be410ea-9ec5-4916-baa0-c7a695dc7480` / Run `daa466e4-d9ac-43da-ac63-13f862a5fbe0` 已 stopped / workerRetired / released；停止 Result `8d799fda-38ef-4e2f-966f-1b32507ff9d7` 不代表搜索成功。旧焦点操作仍 effect_unknown/fenced/submissionCount=1，不补跑。

**本次实际入口与结果：** 新聊天首轮候选 `wf-53fa0b71-a662-4ce1-8c4b-26d08f92bf5a` 未准入，无 Run；核实源网页旧扩展 context 已失效后，在空闲/无草稿时安全刷新，不重放旧候选。随后从[另一新聊天](https://chatgpt.com/c/6af2e50a-94e0-83ee-aa99-b0b8f93f1063)正常发送默认提示词，原 epoch 9 精确批准复用，request `28054670-229f-4a7f-b8d4-3b7326d9a768` / Run `c2e6707d-b2df-4562-bd9b-78aebde14437` / reserved Result `4d707b6d-1eec-4aa8-b863-d22125190616`。**置前 PASS**：一次 tabs.update active:true、一次 windows.update，读回 focused:true 后才填词；关键词读回正确，真实按钮只点击一次，已到 Google search 地址，但等待 load 超时，paused_unknown，未读结果/未交付。通过原 source 文档 background-stop 收到原 Run 停止 ACK，已核对 stopped/cancelSeq2/workerRetired/released、全局槽空。焦点成功不提升为整链 PASS。

**第一条默认全链已 PASS：** [新聊天](https://chatgpt.com/c/6af2ea4f-7060-83e8-89ef-370801b47892)，candidate `wf-2ae73b13-b0f7-457a-9442-b4cc39b7846c` / request `77e9b98c-3d94-4b97-9ac3-ee40b2347089` / Run `e7b01a0c-6f3f-443b-a176-4c102266b84c` / Result `8e3dc181-7c78-4dea-98a9-bcf09618ef28`。首页填词读回、一次真实按钮点击、三条 Google 结果、持久验证、原聊天一次回传、AI 续答完成、无草稿及 worker released 均取得同 Run 证据。此次 load 正常完成；DOM 早约 10 秒就绪不构成必须修改 Task 的证据，未改任务源码、安装或批准。

**当前接续（01a1c502）：** 1.0.2 将 load 等待改为 domcontentloaded，草稿成功并安装，但新聊天 `wf-201beede-417b-4314-8c7d-477dd5ee84a0` 暴露另一故障：延迟建议覆盖按钮，点击前超时，无 search-click commitIntent，不重放。已以真实页面验证的中性 Google 标志容器点击关闭建议，核对 aria-expanded 后再定位唯一搜索按钮，冻结 **1.0.3**。相关 Node **72/72**、消费者 **2/2**、打包晋升 **4/4**；同源码真实 Run **63e9429b-68b2-48f4-8038-917f8423ca12** / Result **e8bf73c7-2084-4637-92cd-905a90e9aba4** success / count=3 / released，并经原目录核对→本地可用→安装至 generation 5。Web Flow **0.3.26** 已经真实侧栏原更新审阅；权限未变化。新默认聊天 `wf-e326bb02-1dd7-4ee4-96d4-ddc68f845a8f` / Run **be93fa5f-7565-4462-8c45-5ae188dc0eb1** 完整 PASS，含 focused:true、同次持久结果/单次交付/AI 完成/空草稿/释放。独立 false 与最后新默认链现已完整通过，三条均为新候选、同次三条结果、一次回传、AI 完成、空草稿与释放。后台 Run **8e077ff8-5396-4e58-ab87-e4cdf1932d31** 对应 102 次 target active:false 采样，原生日志无 bringToFront；诊断页自身激活造成的 source-active 读数不用于证明聊天持续在前台。最后默认 Run **3434c9c2-7092-432b-a67a-e54fe007d6f9** / Result **352920c9-b03c-4c47-8c30-f5c41418e4d3** 再次取得 focused:true。实际“当前任务”只读查询显示同一条已完成、结果已核实、资源已释放、交付已确认、AI 已观察，监听就绪/空闲。最终保留 epoch 13 默认精确批准（无可变参数），所有本次 owned target 已关闭。

**已修源码与最小证据：** 原 native driver 以 E_WINDOW_FOCUS_UNCONFIRMED 区分持续 false 与损坏回执，一次聚焦、不继续业务或重试；原 ingress 保留 paused_unknown、真实 Run 身份和读取保护；CurrentTask 分开显示 Run、预留 Result、持久结果、交付与释放。原 58 项定向检查通过。收到并行扩展 UI owner 的具体来源锁请求后，重新核对该组件 SHA256 `31a0a3f2844ab235f95bf2a11f9a6eb92361dc931aab258813c243f6308d3436`，组件 12/12 通过，按原审阅流程仅将其 pin 更新为 Git blob `510ae9479c34a3488bccab429b8e8b2a888b0344`；仅 ui/tool-shell.js 准入、源码漂移及软链接拒绝均 PASS。未放宽门禁、不修改并行样式。

**当前环境与交付：** 持续开发 `dist/development`、扩展 `ccfcjegpkdlgbclopjmadlcjedelidmf`、Web Flow **0.3.26**、Google **1.0.3**。原 watcher 94167 OOM 后由其他 owner 恢复为 **PID 1475**；本任务未停止活动服务、未重装或更改 Native 配对，第二 writer 尝试被原守卫拒绝。固定来源重新审核后，通过原配置恢复入口重读 hooks；磁盘与 session applied revision 均为 `2b1233d0b3a42bf3a814cacdd4a1301a2e54cd6e7e5c2f4cc14c5fdb2c9a8914`。Google 正式 Task JSON、Web Flow 唯一正式 JSON、源码、定向测试与本记录留在现有 main，**未提交、推送或发布**。TaskSpace 53 收尾时仅保留最后成功聊天给用户。production、全量 CI、V2 与评分仍 NOT_TESTED。脱敏 Run/Result/权限/采样及工具影响边界见[本轮记录](../evidence/google-focus-repair-20261110.json)。

## 固定脚本读取失败诊断（2026-11-10）

本轮下一条用户操作是打开 Web Flow 的“脚本”并读取百度状态。ego TaskSpace 50 内从原已安装工具页展开诊断，复现百度 1.1.5 的 `E_BUILTIN_VERSION_UNAVAILABLE`；真实 Side Panel AX 也读到同一错误。目录将百度标为“运行时已更新，待重新验证”，Google 1.0.1 仍本地可用。因此这是运行时验证失配，不能靠刷新或伪造运行库身份恢复，也没有证据表明百度源码、安装包双 hash 发生变化。

修改范围仅 Web Flow：`src/ui/model.js` 将此错误归为待验证，`src/ui/main.js` 显示准确原因及原 `tasks.open` 管理入口，`src/ui/style.css` 复用需处理的提示色；原运行按钮继续禁用，新增实际 React 恢复测试覆盖需处理筛选、只读刷新、原任务管理目标及零执行。未改 Authority、运行时身份门禁、Task 源码或安装/自动运行授权。配置及唯一 JSON 从 0.3.23 升为 0.3.24，原并行百度/Google pins 保留。

语法及应用/恢复定向检查 59/59，通过现有打包器候选和相关包门禁 7/7 后显式晋升，再由 `--check-project` 核对完全同源。正式 JSON SHA-256 为 `263dfe2c73a0c3ae4952069e460527098275955846cfa98d2a092b680e666a09`。较宽 `sidebar-tools.test.mjs` 的第 8 项仍因匹配旧 `deferConfirmation||identical` 源码字符串失败，现 Host 已有 `identical&&!repairCompanion`；该断言与本轮改动无关，未修改宿主或测试来制造 PASS。`app:update` 的自动升版也因配置内多处任务 `version` 字段拒绝；随后只修改应用顶层版本，沿现有原路径打包/验证/晋升链完成，没有另建打包器。

**首次诊断时的历史状态（已由顶部执行卡更新）：** 当时本机安装版本为 0.3.23；新 JSON 未安装，百度同源程序的运行时真实重验、安装审阅与恢复可运行尚未完成。原生 UI 租约实际属于其他 owner `01a1c1a3-1152-7e02-808d-4869a8df42b0`，真实侧栏同时显示另一个 Google 原请求结果未知；未抢占前台，也未更新共享安装代次以打断它。恢复时先重新核对该资源和原请求，再由原开发 Run → 持久结果及原生回执验证 → Available → 同身份安装审阅链重验百度，随后通过原工具审阅更新 Web Flow 并刷新。禁止重放旧 UNKNOWN 或放宽运行时校验。共享源码及包还包含此前未提交的 pins 变更，本轮未混合提交或推送；production、完整矩阵与评分继续延期。

## 用户指定聊天的触发诊断与修复（2026-11-10；最新核心开发结果）

用户提供的[失败聊天](https://chatgpt.com/c/6af21357-75d8-83ee-8b45-9128babe9ae8)实际已被监听识别。原请求 `c2186a14-0c6c-4608-a0e2-3093fd2ee63a` 为 prepared / pendingAuto，尚未消费、未提交 Controller、没有 Run。此前仅批准了 `showExecutionTab:false` 的精确范围，而该请求省略此参数、默认 true，因此仍需原范围审核；不能把它认作“监听未触发”。历史投影却将没有 Run 的未开始请求显示为执行／释放 UNKNOWN，这是本次实际修复的缺陷。

最小修改在原 `web-task-ingress.js` 与 `CurrentTask.tsx`：只有无消费、宿主占有、Controller 提交、交付及执行观察证据的请求，才投影为 not-started；界面显示“未批准 · 尚未执行／未创建执行资源／尚未发送”。失去 claim 或 ACK 的记录继续 UNKNOWN，不迁移授权，不补跑历史请求。真实新候选的可信侧栏与历史区均已观察到这些标签。核心定向检查 **83/83**、两个现有纯展示 route 的精确来源门禁 **3/3**、展示 route 合同 **5/5** 通过；较宽 provenance 文件另有 7 项无关 Bookmark／Reading TOC 历史断言失败，未扩展修复或宣称全 CI 通过。

现有 dev writer 先成功发布本次源码；随后共享原 writer 退出，另一 owner 在同一锁与路径启动 PID **7891**。本轮复用该 writer，没有另起或停止服务；资源复制期间的 `E_BUILTIN_RESOURCE` 待原资源恢复后解除。Google 1.0.1 的同源码真实 Run `c2564d24-304d-452c-856e-81bcb6a86b1f` 经原核对证据、设为本地可用与可信安装更新链恢复，安装 generation 为 **3**。源码及 manifest 双 hash 不变，未伪造验证记录。共享构建所需的两个既有纯展示 route 仅补精确 blob pin 与原 tool-shell 目标限制，没有调整路由行为或权限。

在[本轮双模式聊天](https://chatgpt.com/c/6af21ec2-a774-83e8-b92d-ec6d7b8922fe)先后通过新请求审核 false 与默认精确范围：后台 Run `9f5d126a-3a7c-4806-801f-eff23b30b1f4`、默认 Run `0cb3ad18-ae8c-4abb-bb09-d076b132f0b4` 均为 owned 页，从首页填词、点击一次、导航并返回 **3 条结果**，completed / success / released，原聊天各收到一次结果并完成 AI 续答。后台创建一次、零 bringToFront，45 次采样见原聊天始终活动，目标出现的 13 次均 inactive；默认只有一次 durable bringToFront，原生回执 active:true / focused:true，并在 8 次被动采样中见执行结果页活动。采样不是连续 OS 焦点事件，执行页关闭后选中了诊断页，不声称自动返回原聊天。

最终再从[全新空白聊天](https://chatgpt.com/c/6af220b4-3884-83e8-b2e4-500d5f731648)发送仓库默认提示词作为首条消息，自动复用默认批准、无再次审批：请求 `ed5334fa-f684-47fb-a231-8f010a243b1b`、Run `e2ffa5e2-1fe1-4d0b-aa91-f747f50b22ab`、Result `f8bfe0aa-cd78-4b12-9ea9-171e57a4e5af`，同样返回 3 条结果并完成单次交付／AI 续答。最终保留省略 showExecutionTab 的精确批准，后台 false 仍需独立审核；原用户失败请求保持未消费。可信调试 UI 实读原扩展 ID 与服务已连接，applied revision `cd7dacf8cc300d7f1d2989c53f80f43f97d7e5826860817e30f2a89c8de4d7eb`。TaskSpace 45 已结束，仅保留最新成功聊天，原生 UI 租约已释放；没有提交或推送。

详细分层证据追加在[原证据的 triggerFailureRepair](../evidence/search-execution-tab-20261110.json)，保留此前成功和 UNKNOWN。百度当前遮挡及其并行 owner、V2 工作、production、完整矩阵与评分继续按各自范围处理，不因本次 Google 核心链通过而恢复为前置。以下保留同日更早观察及其他工作流记录。

## showExecutionTab 当前核心验证（2026-11-10）

当前仍为核心开发验证，复用原 `dist/development`、扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf` 与既有 dev writer；可信调试页实读服务已连接，revision `ab6320387728a66e836ddf16d09a0342250109726df39a1630f679ddcbd5dfff`。已安装 Google **1.0.1**、百度 **1.1.5**、Web Flow **0.3.23**。本次续接没有修改产品源码、包、来源锁或 Native 配对，没有另起构建，也未提交／推送。

在[原 ChatGPT 聊天](https://chatgpt.com/c/6af2034a-f0fc-83ec-a2b2-f2742be39da4)以全新候选完成 Google 两条真实自动链：省略 `showExecutionTab` 的 Run `10e435a5-d006-4aa8-a62c-6e0606584d78`，以及严格 `false` 的 Run `2c03dcf5-80e8-45e0-b43b-bbe4593b1b97`。两次均为新 owned 页，从首页填写、点击一次、导航并返回 **3 条真实结果**，持久状态 completed／success／released，原聊天收到对应单次结果消息并完成 AI 中文续答。默认链在业务输入前只有一次 durable `bringToFront`，实际回执为目标 active:true、窗口 focused:true；后台链在原可信设置单独审核 false 精确范围，创建一次、零 `bringToFront`，目标关闭且释放一次。55 次采样均见原聊天活动且可见，后台目标在首页和结果页均为 inactive；采样中有 18.489 秒间隔，不把它写成连续焦点事件证明。当前保留的是 false 精确批准；默认／true 后续需原入口重新审核。

续接最初 Run `66395600-cf94-4fbc-8150-8efb691e6ecd` 在 ego Space 总览状态下窗口 focused:false，已通过原 Stop 收尾并释放，保留 effect_unknown，不重放。进入本任务 Space 后才使用不同的新候选取得上述默认成功；未为该环境状态修改源码。更早 UNKNOWN 和历史证据全部保留。

**百度当前阻塞仍存在：** 新建自有百度页填词后，`#chat-submit-button` 中心命中 `[data-opendesk-toc-root]`，其 fixed / z-index 2147483000 / pointer-events:auto，位置与前次一致。本次没有改样式、点击被挡按钮或改用 Enter；Reading TOC 属并行 owner，待其修复后再从原授权链验证百度 1.1.5。旧安装的百度批准已失效，实际运行前还需原入口审阅。完整链未通过，不能复用百度 1.1.4 的历史成功。

分层回执、焦点采样边界及当前失败见[本轮证据](../evidence/search-execution-tab-20261110.json)。原[能力说明](../prompts/01-capability-setup.prompt.txt)、[默认 Google 请求](../prompts/02-google-direct.prompt.txt)保留，新增[后台 Google 请求](../prompts/03-google-background.prompt.txt)为本次实际发送的原文。既有定向检查未因本次无产品改动而重复运行；只核对新文档、JSON 和提示词。production、完整 CI、独立评分继续延期。

## 本轮增量：ChatGPT 单次发送任务版本 + Markdown 原子运行存储（2026-11-10，OD-AI-WORKFLOW-BRIDGE）

**原始用户操作与产品目标（始终优先）：** 在 WebFlow 读取真实 `md-demo.md` → 一次「开始」批准 T01/T02 → 第一个**真实普通 ChatGPT 聊天**发送 T01 并取得完整回答 → 独立验收和授权文件保存/独立读回 → 把读回的 T01 **完整 JSON 正文**交给第二个不同的真实普通 ChatGPT 聊天 → 验收/保存/读回 T02 → WebFlow 显示两条链接、两份成果和状态。双击、刷新、重启、暂停和 UNKNOWN 不能造成第二次发送。此处仍在**正式源码开发阶段，不是用户已能一键执行的产品**。

**本轮实际新增正式源码与复用边界：**

- `src/tasks/chatgpt-conversation-create-v0.2.js` 与 `tasks/chatgpt.conversation.create.0.2.0.opendesk-task.json`：复用**同一原 Task ID**，保留历史 0.1.0 原包不变。0.2.0 严格区分 send:false 草稿与 send:true（原已安装版本及候选的独立授权），在全新 chatgpt.com 官方根页面核对空编辑器/无附件/无旧消息，原生输入、读回，再至多点击一次原生发送按钮；观察真实 `/c/` URL、用户/助手消息引用、完整回复与稳定性，未核实即失败或 UNKNOWN，不补发；模型/推理指定无法核验时拒绝。**这属于源码拟实现和模拟证明，非真实 Chrome 已成功发送**；尚缺可靠的账号身份绑定、网页 DOM 变体实测与原发送后中断的只读续查询接口。
- `src/platform/tasks/builtin-releases.js`、`src/native-agent/webflow-v2-target.js`：0.2.0 作为新版精确固定包，0.1.0 历史版本仍能按原哈希审核与解析。修复 `src/platform/tasks/service.js`：已安装 0.1.0 时只发布 0.2.0 的**待显式审核升级候选**，不得静默替换安装身份或继承 send 权限。新 Task 仍须原 Authority/Controller 对每次执行授权。
- `trusted/md-run-ledger.js`：在原后台 `frameworkKV` **同一 IDB 事务存储**上提供 startOrGet / get / append / claimNext，冻结运行来源、账号、授权等输入，读写事务内 CAS 使跨窗口仅一个领取成功；异步 SHA 在事务外计算；UNKNOWN 不重新领取。它复用现有 `src/md-run-contract.js`，没有新数据库或 Runner。**该 trusted adapter 尚未注册进原 Host/SDK，未接浏览器/文件副作用，不等于已完成持久执行引擎**。
- 原 `src/ui/md-workflow.js`、唯一 `examples/workflows/md-demo.md`、MD 预览/禁用开始按钮、原 V1/V2/Authority/RunHost/Durable Result/网络授权均复用，未重做百度/Google Runner 或第二套 Demo。WebFlow 的 `tool.config.json` 目前仍只委托百度/Google，**没有可调用的两聊天工作流入口**。

**分层证据（已核对真实 GitHub Actions 日志）：** 最新相关源码 HEAD `ad36a60780cbcb19e6449387b32eaba1542a5f96` 的 [Run 42797958683](https://github.com/shopable-ai/opendesk-browser/actions/runs/42797958683) 中，JS 语法检查 PASS，**独立专项 Node Gate 52/52 PASS**（旧 ChatGPT 0.1 草稿、新 0.2 单次发送候选、固定入口版本、旧版本显式升级、真实 Markdown 解析与 80/160、81/162 纯数据验算、原合同状态迁移、IDB 模拟事务原子领取/重启/CAS/UNKNOWN）。同一次 Run 的原有综合检查 **166/167 PASS，1 FAIL**：并行 AI Proxy `projects/ai-proxy/src/QuickPanel.tsx` 可信来源锁，WebFlow 不能越界修改来源锁，故 Production build 步骤被跳过，**不是 PACKAGE PASS**。此前失败的升级用例计数已在 `2ba3cefa` 修复。另有隔离 Node 原生脚本逻辑 5/5 smoke，但仅作补充，不替代仓库 CI。真实 Chrome 原生聊天、账号绑定、授权文件写读、正式打包/同源晋升均无实证。

**用户当前实际可做：** 通过已有 WebFlow MD 页面加载/预览公开 GitHub 的 T01/T02（新安装网络授权在 Chrome 中仍需核验）；**不能**在 MD 页面一键运行 T01/T02。`开始` 继续禁用。0.2 Task 包已在源码及内置目录发布，实际已安装版本、原站授权、发送与回复必须由 Chrome 单独核验，不把源码提交当作真实操作结果。

**状态（整个 Markdown→T01→保存读回→T02→保存读回→展示链路）：** `SOURCE_COMPLETE=NO`（Task/ledger 部分源码已写，但原 Host/SDK 编排、文件读写和 UI 未接）；`NODE_TESTED=PARTIAL`（专项 52/52 PASS；全链集成与 Chrome 缺失，旧综合来源锁 166/167）；`PACKAGE_READY=NO`；`CHROME_TESTED=NO`；`BUSINESS_ACCEPTED=NO`。

**唯一下一步：** 在原可信 Host owner 内**接入 md-run-ledger 与已有 0.2 Task 的稳定请求身份和原 Controller/RunHost**，补发送后只读恢复/账号栅栏，向原 Native Workspace 文件许可通道增加精确 artifacts/T01.json、T02.json 写入与独立读回，然后把原 MD 页的「开始/暂停/恢复/结果」接入同一运行；这条源码闭环完成后才做正式打包与真实 Chrome 35→36 变体验收。不得并行另开工作流 Runner、绕过文件/发送审核或先给本地 Codex 最终验收提示词。

---

## 最新执行卡：ChatGPT B 草稿第一纵切（2026-11-10，OD-AI-WORKFLOW-BRIDGE）

**要解决的真实需求：** 在 ChatGPT 对话 A 发起，Web Flow 需在用户授权下创建独立新聊天 B、核验模型/推理、默认准备未发送草稿；收到独立发送许可后只发送一次，再取 B 的真实会话 URL、回复和持久回执回给 A。前台查看只能激活原 Run 页；Google/Baidu 及旧 V1 严禁回归、重复执行或继承旧权限。阶段仍为 P1，不能把协议/Mock/空聊天当整体成功。

| 子功能 | 2026-11-10 当前事实 | 本阶段决策 |
| --- | --- | --- |
| V1 五字段、旧搜索脚本、原 Task/Runner/Authority | 复用既有已审阅源码；本轮未重写 | DONE（历史能力，实站回归独立） |
| V2 四字段、单候选批准、原入口/账本/Controller | SOURCE 存在；同期相关 Node 用例通过，仍缺新版本 Chrome 实证 | VERIFY |
| 原 Run 的运行中前台查看 | 已有激活同一 tab + 一次持久栅栏；启动前选项未接 | VERIFY / BUILD |
| 成功执行后用户草稿页保留 | 本轮新增 Manifest 受审 retain-on-success、Controller 验证并移交 owned 标签、释放 slot；Node 测试存在 | VERIFY |
| ChatGPT 对话 B 草稿准备 | 新 pinned Task 0.1.0，固定 https://chatgpt.com/；send 缺省 false，核验空编辑器、无附件和读回；无真实 /c/ URL 则返回 null | VERIFY（SOURCE 和 NODE；CHROME 未做） |
| ChatGPT 自动发送、模型/High/Thinking、真实 B URL、A 回填 | send=true 在现阶段明确拒绝，模型要求显式拒绝；真实回填和长文本持久引用未建 | BUILD（P1.2 优先） |
| 任务启动前 activateTab、独立 Gemini | 尚无正式源码/现场成功 | BUILD（P1 之后） |

**本轮新写入（按最新 main 验证，历史提交不重复计入）：** src/platform/host/controller-target-retention.js、src/platform/host/controller-methods.js、src/platform/tasks/contract.js、src/platform/tasks/builtin-releases.js、src/native-agent/webflow-v2-target.js、src/native-agent/chatgpt-bridge-trigger-gate.js、projects/webflow/src/tasks/chatgpt-conversation-create.js、projects/webflow/tasks/chatgpt.conversation.create.v1.opendesk-task.json、projects/webflow/tests/controller-retained-target.test.mjs、projects/webflow/tests/chatgpt-draft-task.test.mjs、相关 V2 Node 测试与 Side Panel 草稿提示、原 Web Flow CI 及本执行卡/产品合同。

**证据等级：** SOURCE = 有正式连接；NODE_TEST = 定向测试已由 GitHub Actions 真实运行：Run 42792447214，159 中 158 项通过，唯一失败为其他项目 AI Proxy 来源锁；新提交需以最后一次对应 HEAD CI 为准。PACKAGE = NOT_TESTED（原 CI 的构建阶段受并行来源锁阻断）；CHROME = NOT_TESTED（本机 CodexPro 连接 UNAVAILABLE）；BUSINESS = NOT_TESTED（尚未真实创建/发送 B 并回填 A）。该任务包默认审阅/审批不等于已经在 Chrome 安装成功。

**反方审计重点：** 不能让 V1 Grant批准 V2；缺省 send 永远 false，send=true 现在双重拒绝；未发送草稿不生成 /c/ 链接；只有成功完成、原 Run/文档身份与 Manifest disposition 均核对才保留 tab；旧 UNKNOWN 不补发。其他 Agent 的 QuickPanel.tsx 文件来源锁失败属并行范围，本任务不能改它以伪造 CI 通过。

**唯一下一步开发事项 P1.2：** 在现有 chatgpt.conversation.create Task 上完成单次用户明确发送授权与原生 click、持久副作用栅栏、消息/新 B URL 的现场观察和 UNKNOWN 按原身份对账；先补 Node 负向回归，再在已授权真实 Chrome 做最短 A→B。P1.2 成功且来源绑定正确后再完成 P1.3 回复核验与 A 回填。不要另起 Runner、队列、任务数据库，不绕开旧的 uncommitted changes，不声称本轮已经全链可用。

---

## Markdown 两任务 · 本轮安全数据合同增量（2026-11-10；OD-AI-WORKFLOW-BRIDGE）

**原始用户操作与目标：** WebFlow 读取仓库真实 Markdown → 显示 T01/T02 → 用户点击一次「开始」→ 原可信后台原子领取同一个运行 → 两个**不同的真实普通 ChatGPT 聊天**分别执行 T01/T02 → 独立校验完整回复 → 经授权保存、独立读回 T01，才把 T01 完整 JSON 正文传给 T02 → 保存读回 T02 → UI 显示真实会话与成果入口；刷新、重启、暂停、UNKNOWN 必须沿原身份恢复，禁止重发。长期 Project/多站/多账号不在本轮。

**本轮实际新增、但没有冒充完整接线：**
- `src/md-run-contract.js`：**仅数据/状态合同**。一个不可变的双任务运行快照（来源 URL/SHA、任务定义、账号、授权和成果作用域、随机 marker、runId），版本化事件检查；创建/业务发送/写成果前记录 intent，记录原真实会话 URL/身份、用户与助手消息、回复文本 SHA、独立算术验收及成果保存/独立读回版本。T02 只解锁 T01 的完成读回 JSON 正文和 multiplier；35→36 可变为 81/162。暂停阻止新领取、创建和发送，已派发结果可结算；UNKNOWN 禁止重放。模块**不负责持久化、原子 claim、权限检查或浏览器副作用**，`expectedRevision` 不是跨窗口原子锁。
- `tests/md-run-contract.test.mjs`：六项纯合同用例，覆盖串行交接、变更数字、重复事件/UNKNOWN、暂停结算、错误身份及错误摘要/读回、冻结输入；在与提交 blob 完全相同的隔离文件上，实际执行 `node --test` **6/6 PASS**（隔离 Node 环境；**不是**本机仓库 Node/Chrome 证据）。

**未改动与复用：** `src/ui/md-workflow.js` 的真实 Network SDK 读取/解析/验算和原 MD Demo；原 `src/ui/main.js` 预览与禁用「开始」；V1/V2 可信入口、RunHost、Authority、Controller、Durable Result、安装器。原 `src/queue/repository.js` 为单 owner 离线队列，**没有**拿它当跨标签原子领取。

**仍阻塞真实一键执行的具体缺口：** 原 Task/Host owner 尚未提供已验证的 `chatgpt.conversation.create`（创建原生新会话并确认 URL/账号/文档/监听）、`submitOnce/readCompleteReply` 及其按原请求身份查询、原 Run 持久且原子领取 workflow、经授权写 `artifacts/T01.json`/`T02.json` 并独立读回的正式入口。所查 `src/native-agent/chatgpt-fixed-bridge-host.js` 主要支持安装 Task 的 Runner；`src/native-agent/workspace-chatgpt.js` 提供页面读取/编辑器填入而不是完整创建/发送合同；`src/chat-handoff-contract.js` 只是数据合同。**不要新增第二套 Runner/Authority/任务数据库，不得拿搜索 Task 或离线 Queue 代替新聊天。** 在这些 Owner 接口真正完成前，不应激活 UI 的「开始」：错误信任级别会造成重复消息和不明副作用。GitHub 连接不等于本机工作区/Chrome：本轮本机 CodexPro `UNAVAILABLE: Connection failed`。

**状态：** `SOURCE_COMPLETE=NO`（仅独立状态合同可用、未接 Host/UI）；`NODE_TESTED=PARTIAL`（本轮隔离 Node 6/6，不等于真实仓库 Node 全部定向测试）；`PACKAGE_READY=NOT_TESTED`；`CHROME_TESTED=NOT_TESTED`；`BUSINESS_ACCEPTED=NO`（0 个本轮新聊天/真实成果证据）。此前 MD 12/12 隔离 V8 检查不升级为 Node/Chrome PASS。正式包尚未按原打包器晋升，本轮未修改唯一正式安装 JSON。

**唯一下一条开发动作：** 由现有受信 Task/Host owner（优先检查 `src/native-agent/chatgpt-fixed-bridge-host.js`、`src/native-agent/workspace-chatgpt.js`、`src/page-events/web-task-ingress.js` 和原 Durable Run owner）核实并补齐**同一 run 的可信原子 claim + 创建新 ChatGPT 聊天 + 单次发信/完整回复查询 + 授权成果保存/读回**，随后由 WebFlow 本项目把禁用的「开始」接入并执行真实 T01→T02；每个接口缺失时只补该 owner 的最小缺口，保留其他 owner 并行修改。不得先转成“仅 Codex 最终验收”或宣称已跑通。

---

## Web Flow V2 接线执行卡（2026-11-10；OD-AI-WORKFLOW-BRIDGE）

**原始业务目标：** 用户在来源 ChatGPT A 发起新会话任务，Web Flow 以已安装/审阅 Task 创建 ChatGPT B，可选模型/推理，默认草稿不发送；获得独立发信授权后确认真实消息、真实会话 URL 并把可信结果送回 A。百度/Google 默认后台执行；用户前台查看必须激活原 Run 的原标签，不能新开、重跑、重复通知。V2 AI 候选固定四字段，原 V1 五字段保持兼容。

**本轮已直接提交 main 的源码增量：** `src/native-agent/webflow-v2-target.js`、`workspace-chatgpt.js`、`chatgpt-background-adapter.js`、`chatgpt-bridge-trigger-gate.js`、`chatgpt-fixed-bridge-host.js`、`src/page-events/web-task-ingress.js`、`projects/webflow/trusted/chatgpt-bridge-page.js`、`CurrentTask.tsx`。关键提交包含 `3e6a373`（独立授权账本）、`2894232`（可信侧栏单次批准）、`713c876`（Host 审阅）、`dc58cfa`（网页 V2 识别）、`8c90095`（查询/回传/原 Run 授权）、`3cd2db1`（不依赖 V1 开关）、`0ecf642`（UI）、`d6bffa9`（目标绑定失败栅栏）；此前 `6891965`、`94c1742`、`91446af` 负责目标解析与执行入口。**每个修改均使用现有文件 SHA 的条件写入；并行更新触发 409 时重读最新版本后合并，未强推。**

**安全性质：** V2 仅支持编译确认的百度/Google 首页和有效内置 Task 版本、安装/Origin/参数，未知/动态/current-page 目标失败关闭；官网正式回答与原来源文档、轮次/文本再验证，原任务账本新建 `v2Authorization` 一次性候选批准，旧 `grants[]` 不变。使用同一 `webTaskIngress`、Authority/Controller、原 Run/Result 和 UNKNOWN 防重放。独立批准经可信 Side Panel 操作；审批记录落盘后的 ACK 不确定不创建第二次批准。原 `activate-run` 保留且复用，Controller 创建新 owned tab 默认 `active:false`；**启动前前台偏好尚未接线**。

**本轮验证分层：**
- SOURCE：相关 8 个 JS 文件通过隔离 V8 语法检查；真实 ledger 源码+模拟存储/浏览器回调的隔离行为验证完成 V1 禁止继承、V2 单次授权、重启续读及原 Controller 单次提交。模拟不可视为真实安装或 Chrome。
- NODE_TEST：新增 `projects/webflow/tests/task-v2-live-ledger.test.mjs`（四组单元测试），并把既有 `task-intent-v2.test.mjs`、`background-execution-view.test.mjs` 和 V1 桥接测试加入 `.github/workflows/chatgpt-baidu-bridge-r20.yml` 的 main 检查；**执行结果 NOT_VERIFIED**，不能标记 Node PASS。
- PACKAGE：**NOT_TESTED**；CHROME：**NOT_TESTED**；BUSINESS（A→B 真实新对话/模型/发送/网址/回传）：**NOT_TESTED**。

**尚缺的唯一业务主线：** 通过原 Task/Authority 与已存在 `src/chat-handoff-contract.js`（只含数据合同）实现并测试 `chatgpt.conversation.create`。必须先验证 `send:false`、原来源草稿/IME/附件保护和 B 空会话不冒充 URL，再在真正的可信授权下完成一次 `send:true` 的 B 消息/会话 ID/URL/结果 A 回填；模型设置指定不可用时拒绝。通过后才做 Gemini，当前页/动态目标、前台启动偏好按独立审阅接续。**不能将本轮 P0 源码视为整条业务完成，不得重放既有 UNKNOWN。**

---

## Markdown 两任务 Demo 当前执行卡（2026-11-10；OD-AI-WORKFLOW-BRIDGE）

**最新安全接线修复：** main 源码提交 [`06e50a676f78e433b3619baa4b21518ec2a30089`](https://github.com/shopable-ai/opendesk-browser/commit/06e50a676f78e433b3619baa4b21518ec2a30089)，共 8 个本业务文件；针对已确认的 sandbox CSP `connect-src 'none'`，取消不可能工作的沙箱直接 `fetch`，改走原受控 `browser.network.request`，新增安装需审阅的 `network` capability；不修改通用 Host/Driver/CSP。真实 MD 文本、解析、80/160、81/162、错误权限/私有文件、SDK 接口/语法等在隔离 V8 共 12/12 条 **smoke 通过**（使用模拟网络回包，不是 Node runner/真实 Chrome）；实际 `node --test`、网络/安装/双会话仍 **NOT_TESTED**。此前提交 `0137685b` 是第一阶段预览，必须以此次修复后的源码为后续候选，不把旧直接 fetch 当成可用功能。

**已推送 main 的源码提交：** [`0137685b4ccf3e593bd67235560b383fc3df37bb`](https://github.com/shopable-ai/opendesk-browser/commit/0137685b4ccf3e593bd67235560b383fc3df37bb)，基于当时最新 HEAD `78bf7e51f86296dfca179735ac1d9c0b200cf75c`，仅提交本执行卡列出的 9 个文件，已逐一从 GitHub main 读回。后来补做 JS 静态解析：新 Node 用例与现有 UI fixture 的源码在隔离 V8 中语法解析通过；**真实 `node --test` 仍 NOT_TESTED**，真实 Chrome 与正式打包器同源验证也仍 NOT_TESTED。当前提交并未启用真实跨聊天执行。

**目标/下一条用户操作：** 在 WebFlow → 概览 → Markdown 两任务中输入仓库 MD 链接、点击“读取 / 刷新”，看到 T01/T02、来源和版本；最终由用户点击开始，产生两条不同的真实 ChatGPT 会话、独立验收和读回交接。目前只是源码阶段，**运行按钮仍禁用**，不得将预览或离线计算写成跨聊天已成功。

**基线/并行边界：** 开始时 GitHub main 为 `492608f548552e9d67f74d9559d859144a3c4bca`，并核对根及项目 AGENTS、原 README、产品合同、执行计划；后续写入须再次核对 HEAD。现有 `src/queue/state.js` / `repository.js` 是离线两步 Codex 队列，`src/chat-handoff-contract.js` 是 ChatGPT→ChatGPT 数据合同，计算接力示例与文件桥接各有自身 owner。新聊天 Task、独立 V2 批准和可信跨聊运行接线在所读 main 未完成；本次不改它们、不伪造能力或继承其他并行成果。

**本次源码与文档写入（只限此范围）：** `projects/webflow/src/ui/md-workflow.js`（严格解析、经现有受控 Network SDK 读取真实公共 GitHub 文本、输入 SHA-256、T01/T02 可信验算/提示词边界），`src/ui/main.js`（MD 预览入口及明确待接线状态），`tool.config.json`（新增固定 Classic 依赖与受审 `network` capability），`tests/webflow-ui-server.mjs`（同源 UI 模拟夹具引用），`tests/md-workflow.test.mjs`（针对性用例）、`tests/webflow-ui.test.mjs`（网络能力与原 UI 合同断言），`examples/workflows/md-demo.md`、`README.md` 入口及此执行计划和原产品合同。不触碰通用 Host/Runner/Authority、其他项目、历史包或并行 owner 的文件。

**当前实际证据：** 新解析+验算源码在隔离 V8 工具运行环境以真实示例文本完成 7 项 smoke：T01 80、T02 160、35→36 变 81/162、JSON 内容交接、重复 ID 和围栏伪任务；修改后 `src/ui/main.js` 通过 JS `new Function` 语法解析。此 V8 检查不是仓库 Node test runner。Node 测试源码已添加，`node --test projects/webflow/tests/md-workflow.test.mjs projects/webflow/tests/webflow-ui.test.mjs` **NOT_TESTED**；实际安装应用经 Host Network SDK 读取 GitHub **NOT_TESTED**；跨标签刷新/重复开始/冻结/失败停止/恢复/UNKNOWN、两聊天和实际 artifact 持久保存读回 **NOT_TESTED**；打包器晋升与安装 **NOT_TESTED**。已连接 CodexPro 本地工作区报 `UNAVAILABLE: Connection failed`，不把远端 GitHub 连接权限视为本机文件/Chrome 授权。

**明确阻塞与本次修复：** 已实读 `src/sidebar-tools/sandbox.html`：`connect-src 'none'`，工具沙箱直接 `fetch` **确定不可用**。查明原 Browser SDK 已有 `browser.network.request`，其 Host 会在必要时审阅目标网站权限，底层禁用凭据与自动重定向；现已将只读公共 GitHub 来源改由该**已有**接口获取，并在 `tool.config.json` 声明 `network`，不是自建网络桥。此新安装能力及原站点许可尚未 Chrome 实测。仍缺 GitHub 私有/本地授权读取、真实新聊天创建与发送、完整回复核验、受控成果写入及跨 host 原子 claim。不能把 `storage.get/set` 当全局锁，也不能假设并行 V2/新聊天已发布。原 `webflow.opendesk-tool.json` 仍是旧包，未通过原打包器同源晋升，因此**新增 UI 未在正式安装中生效**。

**唯一下一步开发动作：** 在本地已连接的最新 main 核查新聊天 Task owner 是否已交付真实 `createOnce/submitOnce/readReply` 和原 Host 的原子 claim/受控 artifact API；按具体缺口补最小可信桥接，随后把此页面禁用的“开始”接到同一个 Durable Run（冻结、T01 真会话→验收/写读→T02 真会话→验收/写读→展示链接），保持失败、暂停、恢复和 UNKNOWN 栅栏。完成后先运行 `node --test projects/webflow/tests/md-workflow.test.mjs projects/webflow/tests/queue-recovery.test.mjs projects/webflow/tests/chat-handoff-contract.test.mjs`，再原打包器候选/晋升；最后系统 Chrome 原生两对话验收与 35→36 变体。不要重复全仓历史搜索测试或将 mock 通过报为真实完成。

---

### 本轮补充 · 后台执行页的可信一次激活（同日）

**本轮增加源码：** `src/native-agent/webflow-execution-view.js` 在原 Run/slot/target/document/permission 身份上进行只读验证并单次 `tabs.update`；`src/page-events/web-task-ingress.js` 新增仅受信 Side Panel 可访问的 `activate-run`；`src/native-agent/chatgpt-bridge-trigger-gate.js` 利用原持久账本预写 `webActivation`，重启、回执未知或重复点击均不重新激活；`src/native-agent/chatgpt-fixed-bridge-host.js` 只从可信侧栏真实用户手势发起；`projects/webflow/trusted/CurrentTask.tsx` 在“当前任务”显示有运行中后台原请求时的“前台显示本次任务页面”按钮。不向百度/Google 业务 args 写入任何 `activateTab` 字段，默认继续后台执行。

**新增测试源码：** `projects/webflow/tests/background-execution-view.test.mjs` 验证唯一执行目标、生命周期变化、撤权与 ACK 丢失；在原 `chatgpt-background-ingress.test.mjs` 增加持久单次栅栏跨 worker 重启用例。隔离 JS 内存替身完成 6 项 smoke assertions（不是 Node runner，不是 Chrome）。**各真实验收仍 NOT_TESTED**。前台选项当前仅支持运行中任务的手动切换，未实现任务开始前设置自动前台；Chrome 多窗口焦点行为也尚未验证。

**下一项 Codex/Chrome 验证：** 先在真实 repo 运行 `node --test projects/webflow/tests/task-intent-v2.test.mjs projects/webflow/tests/background-execution-view.test.mjs projects/webflow/tests/chatgpt-background-ingress.test.mjs projects/webflow/tests/auto-grants.test.mjs`，修复任何失败；浏览器用实际百度/Google Task 对照后台默认、运行中点前台、目标导航中点前台、无权限、撤权、重复点击、切回来源页和关闭标签页等情形，确认没有第二个 Run/Result、没有错 tab 或二次激活。原聊天任何草稿及 UNKNOWN 保留。

---

## V2 协议 + 新对话 + 执行页可视化当前执行卡（2026-11-10；OD-AI-WORKFLOW-BRIDGE）

**原始用户目标：** 让普通 ChatGPT 消息触发已授权的“创建新聊天→可选模型与推理→草稿或经授权发送→取回真正新 URL/回执”；百度/Google 默认后台运行，用户点击查看时只显示**原请求**真实目标标签页。新增 V2 `protocol/candidateId/taskId/args`，AI 不再传 `targetUrl`，保留 V1 严格五字段。严禁重复 Runner/Authority、自动迁移旧批准或用 completed 代替业务结果。

**源审计：** main 在本轮审计过程中已有其他 owner 并行更新，必须以最终写入时 HEAD 和路径粒度比对为准。旧 `chatgpt-task-request.js` 只有 V1；`chatgpt-execution-page.js` 有经 Run/Document 核对的单次标签激活，但服务于当前旧 Host operation，后台 ingress 还缺可信查看链；`src/platform/tasks/contract.js` Task Manifest 只有 `siteOrigins`，并无完整 `entryUrl`。计算接力是演示性质，不能当正式新聊天创建已完成。

**本轮差量（源码候选，需在 main 上确认提交）：**
- `src/native-agent/chatgpt-task-request.js`：保留原 V1，新增独立四字段 V2 验证；重复 JSON 键、额外 targetUrl / 特权字段拒绝。
- `src/native-agent/webflow-v2-target.js`：固定任务从内置发行 pin + 真实已核验 Manifest/安装身份检查解析启动 URL；未绑定其他任务拒绝，不从 `siteOrigins` 推断路径或从 active tab 猜测。
- `projects/webflow/tests/task-intent-v2.test.mjs`：V1/V2、字段拒绝、固定入口、Origin/版本/安装变更、参数缺失的离线回归用例。
- 本文件 / 产品合同 / README：以真实证据维护阶段，不另建总计划。

**证据等级：** 仅独立 JS 函数结构 smoke check 验证解析器五类正负路径（使用 URL 测试替身），不是仓库 `node --test`，不是已安装包或 Chrome。现有 V1 搜索历史实测保留为历史，不继承给 V2。CodexPro 当前本地工作区连接不可用，无法核对本机未提交修改，也不能运行真实系统 Chrome：本次 `NODE_TESTED=NOT_TESTED`、`PACKAGE_READY=NOT_TESTED`、`CHROME_TESTED=NOT_TESTED`、`V2_BUSINESS=NOT_TESTED`。

**后续最短纵向路径（不得在未证实时扩大成功口径）：** ①本地 Codex 拉取最新 main、读取 AGENTS 和未提交差异，运行新增 `node --test projects/webflow/tests/task-intent-v2.test.mjs` 与受影响 V1 回归；②实现独立版本化 V2 批准，接通源码解析与原 ingress/ledger/Authority，验证无 V1 权限继承；③以真实后台 Run/Document 身份为中心接通 Side Panel 的前台查看动作，验证不重跑与切走不抢焦点；④实现第一方 `chatgpt.conversation.create` 的 `send:false` 草稿和显式 `send:true`，核验新会话模型和路由、UNKNOWN；⑤只在 Gemini 真实 Task/网页通过后记录多站扩展完成。Chrome 原旧会话、草稿及 UNKNOWN 不要改动或重放。

**验收口径与评分：** 分别评审协议简洁、兼容、安全、动态目标处理、工程可实现性五项百分制并用算术平均；只有具体源码和测试证据才可给工程正式分。目前缺少运行时 V2 准入、动态目标和 Chrome 证据，未达到整体 ≥95 出阶段门槛，`ENGINEERING_SCORE=NOT_SCORED`。独立反方检查：错误来源页、Origin 误当入口、V1 Grant 继承、重复候选、未知发送、新聊天模型未经核验和跨站扩权。

---

## 两份提示词与 Google 核心测试（2026-11-09）

用户明确要求的是新的 **ChatGPT 网页聊天**，未创建 Codex 对话。两份文件保存在本扩展 `prompts/`：`01-capability-setup.prompt.txt` 用于一次能力说明，`02-google-direct.prompt.txt` 独立请求 Google 搜索。执行候选分为一段中文等待说明和唯一 `opendesk-task` 五字段 JSON；参数、安装、网站权限和任务授权仍由原链核验。已有设置两处提示词生成器已同步源码，JSON 原样保留。新增真实行为回归证明说明文字不会进入协议、同一候选只进入原 durable gate 一次；相关检查 **113/113 PASS**，未增加纯文案字符串断言。

在[新聊天](https://chatgpt.com/c/6af1d81e-5a04-83ec-b03a-b73024c8aa3d)发送普通 Google 请求后，原监听识别两段回复，原可信侧栏首次批准本次精确 `query=Chrome extension Side Panel API / limit=3`。原已安装 Google **1.0.0** 执行 `completed / data.status=success / count=3`。请求 `d4182040-4a2d-4b2a-a684-a0336fd8ce20`，Run `88d18c03-cd1e-4291-8031-d9bcb4a354fc`，Result `88ef6824-c709-4adc-9d3f-078cf4cf1c84`。原侧栏逐项确认同次持久结果、资源已释放、原聊天新增结果消息和 AI 新回复；正文只出现一条真实结果消息。AI 按三条实际标题／Google 跳转链接续答，并明确没有摘要和最终目的 URL，没有补造。此 Google 核心链通过，不等于 production 或完整验收。

首条短提示词单独核验：初版文件末尾 LF 与官网提交后的正文不同，曾被判为历史／未见证；不声称解释了所有旧故障。去除文件末尾换行后，[另一个新聊天](https://chatgpt.com/c/6af1dbb7-23d0-83e8-8941-1633274d5bef)首条候选 `wf-6d2e8c41-9a73-4f0b-b516-2cae907d84f3` 已由原监听识别，随后准备报 `E_BUILTIN_RESOURCE`，可信侧栏明确“当前候选（尚无任务请求）”、账本 0 条。未手工采用、改身份补跑或放宽 witness。[完整接入说明的新聊天](https://chatgpt.com/c/6af1dc59-eec4-83ee-8e88-75bcc79732d7)只确认协议，没有输出候选或运行任务。

**历史环境阻塞（后续已恢复）：** Google 成功后发现原 dev 服务已退出，原 `dist/development` 缺少 manifest 与资源。确认无存活 writer 后用原 `npm run dev`、原输出锁恢复，取得 PID 27587；构建被并行 `projects/ai-proxy/src/domain/header-actions.ts` 的固定来源门禁拦截，服务正常退出并释放锁。该轮没有修改该 owner 的代码／source-lock，也没有绕过校验、复制旧包、另建加载目录或修改 Native 配对。

**最新首条复测通过：** 后续核对发现原 dev writer PID **33072** 已运行，manifest／资源已恢复，AI Proxy owner 的来源锁已包含该文件；本轮复用现有服务，没有另起 writer。两份提示词、设置源码及回归已进入 `main` 提交 `d2465192d`。恢复原 ego Space **22** 后创建[新的 ChatGPT 网页聊天](https://chatgpt.com/c/6af1df79-ab04-83e8-8e06-db19beebafab)，将仓库短提示词原文（420 字符、末尾无 LF）作为首条发送。候选 `wf-d43b3c4f-dacc-48e4-8bdd-4b185d2db047` 自动复用已有精确范围，未再次审批、手工采用或重放旧任务。请求 `abdca6be-976a-4925-a41a-fcdf33095e22`，Run `978f33e9-e179-42d4-8231-6865b2a4c8cb`，Result `02cebaa3-2691-4a7b-9f68-30b2aad7b88a`；真实回执 `completed / data.status=success / count=3`，正文仅一条结果消息，AI 已完成中文整理且没有新任务候选。三条标题为 Chrome 官方 Side Panel API、Plasmo 使用指南和 Medium Side Panel 文章。仍只有标题、排名和 Google 跳转链接，AI 明确中文说明仅依据标题，未编造实际摘要。

本轮首条 Google 核心流程 **PASS**；新设置界面文案、调试页 applied revision 及本次侧栏资源释放状态未重新现场核对，共享原生 UI 被其他 owner 占用，不把旧轮侧栏证据移作本次证明。113 项检查对应源码哈希未变，未重复运行。Space 22 已 `finish`，仅保留新结果聊天及原未发送草稿，关闭中间测试页；原生 UI 未取得租约，不释放其他 owner 的锁。所有旧 UNKNOWN 和未采用候选继续保全。正式包、production、评分、全量 CI 与跨版本矩阵延期。完整身份、数据、源码哈希和验证边界见[证据](../evidence/google-prompts-20261109.json)，本机原始记录在 `artifacts/webflow/google-prompts-1109/short-fresh-result-20261109.json`。

**用户可见窗口再次复测：** 用户明确当前 ego 窗口手动复制后未正常运行。本轮将原 Space 22 置前，发现其[新聊天](https://chatgpt.com/c/6af1e0bd-d420-83ec-b602-9fbb7ae213f9)已含请求 `ce9ad5d5-a839-476c-96e2-301538ab03ea` 的真实成功回执和 AI 整理，原侧栏五项均成功。保留该现场后，通过普通输入框发送一条全新 Google 请求，生成新候选并自动运行；请求 `1ecd4807-e8b3-4d7b-a60c-3bf5e2694fe3`、Run `d4f97309-4b82-44f6-894e-111046823114`、Result `f783f66e-9a9f-435a-ba57-7cae3ee6b872`，`completed / success / count=3`。原侧栏账本增至 2，同次持久结果、资源释放、单次回传和完整 AI 续答全部核实。页面滚动到结果，Space 再次 finish 并保留该页及未知来源草稿，原生 UI 租约已释放。开始时 serve PID 33072 已停止，使用已加载 development 产物完成，没有重建或重启；不能据此声称 serve 已连接。用户报告的失败未复现、原因未知，未改源码或放宽任何保护。

## 历史提示词回传诊断修复与连续复测（2026-11-09）

当前完成的是持续开发环境中的普通百度核心链与回传诊断，不扩展 production、Google、评分或完整验收。ego TaskSpace **18** 从空白官网复制历史能力说明（输入文件 SHA256 `f15df16029b1943ff8332ebf5e4f5451e1591b4b0d048befa3c69ca7e08d3fbd`），再以普通中文发送需求；没有手工采用候选、填写身份或直调执行。能力说明本身只获 AI 确认，不触发任务。

**修复后连续两轮真实通过：** [新聊天](https://chatgpt.com/c/6af1d06c-4000-83ec-95df-a5bf2f7efac6)中先搜索“浙江省博物馆开放时间”，再搜索“陕西历史博物馆开放时间”。两轮均使用原已安装百度 **1.1.4**、原范围授权与自动运行，分别产生独立请求／Run／Result；每轮 `completed / data.status=success / count=3`、持久结果 verified、资源 released、交付 confirmed、AI 续答完成。聊天为能力说明加两组需求／结果，共 **5 条用户消息、5 条完整 AI 回复**，每个结果仅出现一次，草稿为空。完整身份及真实三条结果见[本轮证据](../evidence/delivery-repair-20261109.json)。

最小源码修复在 `src/page-events/web-task-ingress.js`：将已写 dispatch 围栏后的最终来源／授权核验纳入原错误记录路径，并保留网页返回的具体错误码和原因（限制长度）；此前该核验失败可能只留下 dispatching 与旧 not-sent 缓存，网页拒绝也会丢成泛化错误。新回归先复现三个失败，修后与相关入口保护共 **94/94 PASS**，覆盖 E_CHAT_FILL／E_CHAT_ANSWER 保真、最终来源拒绝时零发送、对账后仍不补发。没有放宽来源、身份、权限或未知结果围栏，也没有重写 Task 或正式工具包。

分清现场：本轮较早的[另一个新聊天](https://chatgpt.com/c/6af1cbaa-0344-83e8-8bde-549737ba01ba)在本次后台改动前已完成苏州搜索；不能把它归功于本次诊断修复。开发更新后该页面两条新需求只生成候选，原生可信侧栏显示监听断开／版本更新，当前 URL 账本仍只有此前成功的一条。未采用或补跑这两条候选；页面历史加载时机不足以解释该现场，之前的驱动推测不作根因。随后同一任务空间进入新的空聊天，才取得上述修复后连续两轮证据。

原失败请求 `bf2cf792-c335-4385-be95-fc388a4ad10f` 本轮只读补得 Run `2e6a63ac-0650-4de1-8eab-b174a7881ec0`／Result `350bf82a-e98d-46c2-a2e3-178aa7daebee`；观察为 completed／verified／released，dispatching、缓存 not-sent 且无具体错误。实际交付仍属 UNKNOWN；无法据此区分最终核验失败、网页填入失败或其他原因，亦未恢复原始业务数据。历史过期 revoked 不证明断连由开发更新造成。该请求与其他旧 UNKNOWN 均保留，不补发、不重放、不清账。

原 `dist/development` 与扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf` 保持。复测实读 applied revision `801f64453f24…`，后台 SHA `6ab319c723438112e5d99691f85a5699c1dca89939813bb4d8e13f1945f4bf7f`，其 map 中入口源码与当前修复逐字一致；固定页面桥 SHA `2a34a3fa88dab6f5c872ba88e6eba4b54acee99bb87ad0202f4babde0fe04087`。沿既有 writer 应用，没有第二个构建、重装或改 Native 配对。收尾进程只读检查未找到原 writer 30477，当前持续服务连接未重新确认，不声称仍在 serve。源码／产物／已应用证据与正式发布分别报告；本轮未提交或推送，保留并行改动。

## 历史提示词新聊天复现（2026-11-09；修复前失败）

**用户继续反馈未正常运行后，已用历史同一份产品能力说明复现失败，不能把下节的一次成功当作当前问题已解决。** 按用户最后补充“复制你历史对话中的提示词”，本轮从 ego 自有 TaskSpace **12** 的空 ChatGPT 首页发送历史能力说明，等待 AI 确认，再普通发送“请用百度搜索‘南京博物院开放时间’，给我前三条自然网页结果”。[本轮聊天](https://chatgpt.com/c/6af1af5a-cf4c-83ee-95f8-932b4eb1d6c8)产生合法候选 `wf-3c98e62a-7f41-4b9d-a528-1e6c0f74b39d`；没有手工采用候选或填写运行身份。

原生可信侧栏实读 Web Flow **0.3.22**、自动运行 **ON**、两项任务可用。当前 URL 的原请求账本 **1 条**，请求 `bf2cf792-c335-4385-be95-fc388a4ad10f`，创建于本地 **19:33:38**，状态为 **已完成 · 回传未知，禁止补发**；独立监听显示“需要刷新当前对话”，因原请求执行或回传未确认，产品自身禁用刷新。最终聊天仍只有能力说明与普通需求两条用户消息、两条 AI 回复，输入框为空，没有新增结果消息或 AI 结果摘要。原生 AX 截断长账本，完整 Run / Result、原始结果条数和具体 delivery 错误 **尚未取得**；不把“执行已完成”写成三条数据成功，不把监听断开写成已证实的回传原因。

本轮只测试和记录，未改产品源码／包、重启 writer、覆盖 `dist/development`、刷新聊天、补发或重放 UNKNOWN。当前 loaded revision 与开发服务连接未重查，不能沿用历史指纹。原生 UI 占用锁已释放，自有空间结束且仅保留本轮聊天供查看；并行文件与其他空间不动。下一条操作是只读核对**这条原请求**的完整持久回执／delivery 错误，并关联原文档连接与开发更新时序，再决定最小修复；本轮尚未修复，完整核心结果 **未通过**。Google、production、全 CI、评分与正式验收继续延期。见[本轮分层证据](../evidence/historical-prompt-repro-20261109.json)。

## 全新聊天核心验证（2026-11-09；核心开发）

以下保留上次成功观察；最新结果以本文件首节为准。

**全新聊天的核心链已跑通。** 用户反馈“复制能力说明到新聊天后未触发”，因此重新从空的 ChatGPT 首页开始，复用产品能力说明而非每轮开发提示词。ego 同一 TaskSpace **9** 的[新聊天](https://chatgpt.com/c/6af1a844-05f0-83e8-97ff-e290f21c604b)先收到能力说明和 AI 确认，再普通发送“请用百度搜索‘南京博物院开放时间’，给我前三条自然网页结果”。原监听实际见证新增用户消息并等待完整候选 `wf-7f92c8d1-0b43-4e6a-9d57-2a84f1c0b935`，沿原授权自动执行，没有手工采用候选或填写 Run 身份。

真实请求 `e13555ca-e03a-4dff-89a7-d1856a874707`；Run `a9773eed-cc2c-4e08-8b6e-2080514a8df0` / Result `bee67afa-295a-4799-bea0-70aeb4603fc7`。原已安装百度 **1.1.4** 和双 hash 不变，返回 `completed / data.status=success / count=3`：南京博物院参观页、官网首页、南京本地宝游玩指南。真实 trace 包含输入、点击、结果页导航和读取三条。可信 UI 分别确认脚本完成、同一持久 Run / Result、资源释放、原聊天交付及 AI 续答；原聊天仅出现一条该请求的真实结果消息，AI 完成中文摘要，输入框为空。展开原账本仍为 **1 条、已完成 · 原聊天交付已确认**。本轮未单独截取发送前草稿瞬间，不能将最终交付倒写为独立的草稿截图证据。

首次自有[新聊天尝试](https://chatgpt.com/c/6af1a69f-b10c-83ec-938c-d4670d7322e9)虽有合法候选，但实际侧栏显示“监听断开／版本已更新，需要刷新”，账本 **0 条**。保留该现场；确认本任务无待处理动作且草稿为空后，在同一页面安全进入新的空聊天，确认连接后才发送上述新需求，没有采用或重放旧候选。此证据解释本轮首次尝试的断连阻塞，不证明用户先前失败具有同一原因，也不把历史已接入聊天的成功当作新聊天证据。

当前环境为原 `dist/development` 持续开发、固定扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、已安装 Web Flow **0.3.22**、自动运行 **ON**，两项任务可用但只运行百度。本轮未修改产品源码或包，保留现有唯一 writer **30477** 及并行 listener／site 修复；该共享开发树成功不代表独立提交或 production 已验收。Debug 指纹 `dcc304b1523f…` 在最终成功聊天前读取，最终未重新核对 loaded revision，不能冒充同候选指纹证据。空间 **9** 已释放，仅保留成功聊天供用户查看。历史 UNKNOWN 请求不补发、不重放、不清账；Google、production、完整 CI、评分及正式验收继续延期。完整回执、分层观察与证据边界见[本轮证据](../evidence/fresh-chat-core-20261109.json)。

## 普通百度需求当前执行卡（2026-11-09；核心开发）

**以下为已接入原聊天的历史核心验证；全新聊天结论以上节为准。** 在 ego 同一空间 **7** 的[原聊天](https://chatgpt.com/c/6af19ad4-ae48-83ec-9bd1-e073248c49cd)，已有能力／协议说明后，正常发送“请使用 Web Flow 在百度搜索‘故宫博物院 开放时间’，取前三条自然网页结果，等真实回执后整理”。真实 AI 生成五字段候选 `wf-3e1a8d57-c964-4f02-a7b3-5d6e920bc148`，现有监听见证新增消息和完整回复，复用原百度关键词授权自动执行，无手工采用候选、填写 Run 身份或直调后台。

真实请求 `1e5a8f4c-167b-42ec-b228-9dd89a34b57f`；Run `1edc061a-953c-4cb9-8f0c-b1123c9cb4fb` / Result `7691cd4b-bc71-4f27-9f15-ed4378b0c26a`。原百度 **1.1.4** 返回 `completed / data.status=success / count=3`，包括参观、官网和在线订票三条自然结果。可信侧栏核实同一 Run / Result 与资源已释放；原聊天出现真实结果用户消息，重开侧栏后的原账本仍显示“原聊天交付已确认”，官方 AI 已完成带三条链接和摘要的中文续答，输入框为空。执行、持久结果、释放、回填、发送、续答分别取证；后续开发上下文变化导致监听需恢复，不影响上述已完成原记录，也未补跑。

此前唯一 writer PID **85127** 缺少 manifest／侧栏产物。用户明确批准接管后，已温和停止原进程并在同一 `dist/development` 启动唯一 writer **30477**。首次恢复暴露 Cloud Host 经 Task Service 间接导入包 JSON，被原来源门禁正确拒绝；最小修复将原样运行授权函数移到独立模块，Cloud Service 直接导入，保持 JSON 仅进入 SW 的限制。修前失败、修后通过的实际 bundle 闭包回归及来源检查 **3/3**，初始化 **16/16**、Task 权限／恢复 **15/15**、Cloud 单 Task 撤销 **1/1**。开发侧栏实读原 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、服务已连接，指纹 `664618b74dbd`。此为含并行 listener／site 修复的共享开发树证据，不冒充冻结提交或 production 候选。

恢复前候选 `wf-9c7b64e2-1f85-4a30-bd96-83e72f0a5c41` 被正确视为历史，未补跑；本次是监听就绪后的新普通需求。历史请求 `c1ac3f73-48b9-4a3b-b9c8-926a5dcaf70b` 的 UNKNOWN 保留，不补发、不重放、不清账。Google 初始化不作为百度前置；production、完整 CI、评分及正式验收继续延期，不因核心完成自动启动。完整分层数据见[当前证据](../evidence/core-request-20261109-current.json)。下列各轮段落均保留当时观察。

## 内置任务接入与恢复（2026-11-09；V0.3.22）

当前阶段是修复普通用户首次使用时缺少已安装 Task 的入口；复用上一节真实操作发现的阻塞，不重写百度/Google 脚本，不重做搜索全组，也不恢复 production、评分或完整验收。两个固定脚本仍为百度 1.1.4 / Google 1.0.0，源码与 manifest hashes 未变。

框架 `src/platform/tasks/builtin-releases.js` 只导入两个原正式 JSON。原 `service.js` 抽取共享安装事务，目录/resolve 与后台候选均先调用同一幂等初始化，写入真实 candidate、Revision、安装记录及安装授权；发行证明为 `builtin-release / packaged`，没有伪造 runId/resultId/verifiedAt/native receipt。新包按静态版本及双 hash 核对；已有合法安装不依赖当前发行目录仍匹配。已有安装身份、停用及历史证据保留；卸载写原存储 tombstone，关闭重开/运行时更新不重装。历史仅有候选而无安装的状态无法判断是否曾卸载，保守保留可审阅候选，不暗中安装。失败事务整体回滚、可重试；精确区分未安装、已卸载、已停用、初始化失败。原权限、真实目标、安装 CAS、撤权、UNKNOWN 和执行世界保护继续执行。

Web Flow 通过公开 `tasks.open` 进入原“我的”管理或原全页候选目录；初始化失败额外提供重试，运行按钮保持禁用。原任务目录清楚标注“内置发行”，无需填写本机 runId；普通导入任务的真实验证流程不变。编译门禁仅允许两个精确 JSON blob 进入 SW 作为安装数据，拒绝原脚本 JS、任意任务包、其他固定输出、改字节和符号链接，不将其中 sourceUtf8 当特权代码执行。

验证：核心定向 **92/92**、恢复导航及相关 Authority/作用域行为 **20/20**、原包门禁 **8/8**。包测试中原先要求 Host 源码直接出现 `focusInstalledTask` 的两项静态断言已由实际管理/安装恢复行为测试取代，其他沙箱保护保持。JS 语法、内存 browser bundle 及来源准入检查通过；内存 graph 仅包含两个 JSON，无任务 JS 模块。唯一包 **0.3.22**，72,888 bytes，SHA256 `f26c676719f8090002272ea601d32d791b7733913b557ad3d6019ee2ebd92b15`，原候选→晋升→同源检查通过。

ego TaskSpace **64** 在原扩展中心完成 **0.3.21 → 0.3.22** 同 ID 本地审阅更新，权限不变，安装存储独立读回版本与上述 SHA。自动运行实读 **OFF**。当前为原 `dist/development` 持续开发，Debug 实读已连接、指纹 `79432ef89e38`；但 `sw.js` 仍为旧字节（SHA `6c9fdec1482083eaeaf7ef6a6f1e410fbafbc6920bed17bc71fec1cde95cc5f9`），没有新初始化错误码，实际 Web Flow 仍只有百度可用、Google 不可用。工具 JSON 不能替换固定后台，故**当前 Profile 双 Task 自动安装与新普通聊天准入仍 NOT_TESTED**。

本轮直接来源检查还发现并行 `projects/webflow/trusted/chatgpt-bridge-page.js` 已改动而原固定 blob pin 未更新，完整产物输入尚不就绪。未改写该 owner 的回传代码、未代为放宽/更新其来源 pin，未另起或重启 writer、未覆盖 dist。下一条受影响操作：该输入由其 owner 完成审阅后，由原 writer 正常载入本轮精确 JSON 来源准入并安全更新；在真实产品入口核对两个实际安装身份与重开幂等，再在新聊天验证普通候选到必要授权步骤。旧聊天请求 `c1ac3f73-48b9-4a3b-b9c8-926a5dcaf70b` 的 UNKNOWN、网站自身异常与回传失败保持原状态，未补发、重放或借新请求绕过。没有把 Node 通过或包安装成功写成完整业务成功。见[证据](../evidence/builtin-onboarding-20261109.json)。

## UI 修改后普通聊天核心回归（2026-11-09；01a1bf76）

用户最新纠偏：复用此前已成功的固定脚本，先在真实产品入口测试普通需求；具体步骤失败才下探，不从零重建脚本测试。当前仅核心回归，正式验收、production、评分和全量矩阵继续延期。本轮无产品源码或安装包修改；仅本节与[本轮证据](../evidence/core-regression-20261109-01a1bf76.json)记录结果，保留其他 owner 的 UI、预览与 watcher。

ego TaskSpace 63、原聊天 `6aef78a7-6c40-83ec-a189-831eec649921`、已安装 Web Flow 0.3.21。首次普通提示词生成候选后，实际阻塞为缺少已安装 Task；经原目录复用同源码已完成运行的原生回执安装百度 Task 1.1.4，未改固定源码或 hashes。监听断开时核对聊天草稿为空、无附件且回复结束，恢复同一聊天连接；旧候选未补跑。之后新的普通需求产生新候选，原可信范围审阅后真正进入后台执行。

本轮实际请求 `c1ac3f73-48b9-4a3b-b9c8-926a5dcaf70b`，Run `f2468976-eea0-4bb2-ac7b-0d301b2953e0` / Result `7e430153-6ab6-4183-b28a-52164dc08841`。可信 UI 核实同次持久结果及资源已释放；原聊天真实输入框读回 1494 字符结果草稿，未手工伪造或发送。业务返回 `stopped / E_TIMEOUT / count=0`，trace 为填入成功、点击开始后超时；用户明确将目标网页空白归为网页自身异常，未据此修改脚本。随后发送前校验返回 `E_CHAT_DELIVERY_UNKNOWN：准备发送期间原生编辑器、草稿或消息记录已变化`；未确认发送或 AI 续答，具体变化条件尚未定位，不放宽保护。

另一个普通需求“请用百度搜索 OpenDesk Browser automation，返回前三条自然网页结果。”生成新候选 `wf-a73c91e5-4b28-4df0-9a62-e5c7b18d304f`，但首轮交付 UNKNOWN 保持围栏，未产生第二次执行请求；关键词授权复用与两轮业务成功均未通过。结束时账本仍为 1 条，自动运行已恢复 OFF，空间仅保留原聊天，首轮实际回填草稿保存在本轮证据引用的本机 artifact 中；最终输入框为空。下一条操作只定位原发送前核对失败及目标网站可用性，不重新跑脚本全组、不重放或补发 UNKNOWN。完整核心成功状态为 **未通过**，不将框架 completed 或历史成功冒充本轮三条自然结果成功。

## 高度宿主核心交付（2026-11-09；01a1bf25）

用户随后回复“你可以继续推进”，明确承接前一问题中的宿主高度修复提交、真实正常／矮侧栏复验及一次 writer 协调授权。原高度 owner 的四份框架源码和定向测试归本轮收尾；已向皮肤 owner 发出一次资源协调消息，核对其唯一 writer PID 85127（父进程 85107）及原 `dist/development`。本对话未启动／重启 writer、覆盖输出或修改 Native 配对，仍在 main。正式应用交付已由 `aaca631703976c973d5dbb16c445c7bfe65e798c` 推送，唯一包保持 **0.3.21** 与原 SHA。

本轮先用 ego TaskSpace 59，确认真实侧栏 360×663、iframe y=160 / h=503 / bottom=663，以及开发服务连接。ego 主界面显示多个窗口列表时，目标 Page API 及本窗口原生导航仍可操作；原生键盘和桌面焦点共享，输入前先选中自有窗口。此次其滚轮／键盘未改变业务滚动位置，缩放命令返回成功但实际窗口未变，不能记为滚动或矮窗口 PASS。只读探针、CDP 会话已关闭，恢复概览且自动运行关闭，空间 59 以 `keep:[]` 释放。

为解除该具体能力缺口，专项复验改用已有 Chromium **156.0.8078.4**、独立临时 Profile，直接加载现有持续开发目录，实际扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`。经原目录打开真实 Side Panel，并用现有身份验证 helper 核对唯一当前 `SIDE_PANEL` context、documentId、hostInstanceId 及无普通 Tab 身份。原安装器文件导入／审阅 **0.3.21** 及 SHA `87ab1892ead64582418c7da1ddf5f2da0d3d312f8e06f114dbb877512e4c43ac` 后安装；本次是临时 Profile 的新安装，高度检查不替代此前 ego 的同 ID 升级与收藏保留证据。

正常实际窗口 **1100×800**，原生内容区 **360×665**：iframe y=160 / h=505 / bottom=665，帮助真实滚轮到底 `scrollTop=650.5 / clientHeight=461 / scrollHeight=1112`，iframe 文档未滚动，外层无尺寸溢出。该次原始报告后续尝试缩窗超时，整体状态仍为 FAIL；只采信已经完成的两项正常尺寸观察，且该次未记录 loaded revision。随后以真实 **1100×500** 矮窗口重新启动专用 Profile，内容区 **360×365**，iframe y=160 / h=205 / bottom=365；帮助到底 `950.5 / 161 / 1112`，脚本、应用偏好及返回、可信“运行与授权”面板开合通过，七项记录、errors=[]。Debug 前后均显示开发服务已连接、同一 revision `e5d1061c1be6b8d6c96f6bee0e83274d32309868722c04a4d4370d683384b07b`。截图已检查；驱动和自有浏览器已收尾，不把此开发证据提升为 production。

Host 来源／会话／布局定向 **10/10**、R10 iframe CSS 定向 **1/1**、相关 JS 语法通过。源码夹具先在当前工作区通过，再仅用 index 中四份高度源码与 HEAD 的旧 More 菜单复验 **1/1、16 组尺寸、errors=[]**，证明提交不依赖并行直接图标和 Page 安装状态改动；未改源码 HTML / Vue / React 的原行为仍通过。只读 reviewer 未发现阻塞高度问题，修正夹具导航使其兼容旧菜单及直接图标。应用／恢复 **55/55** 与包 **8/8** 复用相同输入的已有结果，不重复构建或打包。

本轮只提交四份框架高度源码、对应测试／fixture、本节、README 与两代高度证据，保留混合文件内并行页头 CSS、Page 安装状态 hunk、预览及其他项目。未安装／授权／启动 Task，未发送 ChatGPT、开启自动运行或重放 UNKNOWN。Native 配对、IME／完整键盘矩阵、真实非空记录与 Knowledge 集成、production、全 CI、独立评分及跨版本／缩放矩阵继续 **NOT_TESTED／延期**。来源哈希、两次原生报告的准确边界、截图及定向验证见[本轮证据](../evidence/host-delivery-20261109-01a1bf25.json)；下列段落全部保留各轮当时状态，不覆盖本轮移交与结果。

## 草稿修复同源交付（2026-11-09；01a1bf25）

用户已在本对话明确移交 Web Flow 正式包与版本收尾，允许保留高度修复并按原链交付下一补丁版。当前 owner 为 `01a1bf25-da8f-70a0-8b9f-f19b58a656e7`；只在现有 main，接续 `main.js` 的公开 `setState` 修复与恢复测试，不重写业务。包版本为 **0.3.21**，能力、固定任务及其精确 hashes 不变。

写入范围为本项目 `src/ui/main.js`、原恢复测试、配置、唯一正式包及本节/README/本轮证据；同源交付保留已移交包所包含的 `src/ui/style.css` 高度来源。框架、旧预览及其测试/证据仍归原 owner，不整文件提交并行文档段落。当前阶段仅核心完善与最小验证；0.3.20 的原正式包与旧临时候选保留为来源证据，不以相同版本替换字节。

核对 main.js / 恢复测试指纹与源记录一致，复用原应用 **55/55** 结果；新增版本补原包门禁 **8/8** 与候选→晋升→`PROJECT_PACKAGE_MATCH`。唯一正式 **0.3.21** 包为 71,761 bytes，SHA256 `87ab1892ead64582418c7da1ddf5f2da0d3d312f8e06f114dbb877512e4c43ac`。

自有 ego TaskSpace **56** 的真实侧栏沿原安装器审阅并确认 **0.3.19 → 0.3.21** 同 ID 更新，审阅哈希与候选一致，权限未变化、两个固定任务 hashes 不变；重开标题实读 0.3.21，Google 收藏保留，自动运行仍关闭。安装后的普通工具页完成搜索／清空→More 帮助→返回原脚本 Tab→应用偏好深色保存读回→More 帮助→返回及独立工具设置；没有再出现旧草稿标记拦截。真实侧栏安装证据与普通工具页导航证据分开记录，不将普通工具页的自动运行状态核验拒绝当作侧栏通过。

期间并行皮肤 owner `01a1bf2d-5cdc-78c0-8574-592f30819182` 启动唯一 `npm run dev` 并由原安全更新链处理产物。本任务页面重新打开后出现直接帮助／应用偏好图标，调试实读“开发服务已连接”、指纹 `2bbde69c8ae0`。本对话未启动 writer、写入共享 dist、强制重载或修改 Native 配对；页面重新打开还读回了深色偏好。随后通过原 UI 恢复跟随系统、取消临时 Google 收藏并取得保存读回提示，搜索为空，返回概览；TaskSpace 56 已释放。

包和草稿修复已安装交付。真实正常／矮侧栏高度与滚动仍待宿主 owner 收尾，本轮未取得该实际尺寸证据；宿主源码提交没有随包移交，不能一并提交。Task 安装／授权／启动、ChatGPT 消息均为 0；IME、真实非空记录、Native、production、完整 CI、独立评分与缩放矩阵继续 **NOT_TESTED／延期**。见[本轮证据](../evidence/core-delivery-20261109-01a1bf25.json)。

## 真实安装核心检查与草稿状态修复（2026-11-09；01a1bcf7）

本轮沿原安装器将已安装 **0.3.14 → 0.3.19** 同 ID 更新，使用已提交 `477a4c312` 的确切包，SHA256 `fc4498c2e7d1656cbc35c303cfe59f1ff37682d8a5a27a9fe4d2a238071641dd`。ego TaskSpace 54 的真实侧栏确认版本、收藏与主题保留，三 Tab、搜索／清空、筛选／空状态、收藏排序、行菜单、中文任务不可用指引及运行禁用、帮助／应用偏好回退与独立可信设置均可用。测试标记已还原，自动运行保持关闭，未安装或运行 Task、授权或发送 ChatGPT。完整边界见[本轮证据](../evidence/installed-core-20261109-01a1bcf7.json)。

当前是日常 **development**：实际加载 `/Users/shopme/Documents/workspace/opendesk-browser/dist/development`，扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，Debug 显示指纹 `fc74f1aeb3ae…` 和服务已连接；进程／43119 监听未能独立证明仍有 serve writer，不能据此声称持续更新有效。没有覆盖 dist、重建或重载 Browser，旧宿主仍使用 More 回退，新 Header 直接图标尚未生效。

实际缺陷有两项。① 真实搜索输入／清空和主题保存读回后，宿主仍将应用视为未保存，禁用 More。公开 SDK 要求应用同步 `setState({dirty,busy})`，当前 Web Flow 漏报；只在 `src/ui/main.js` 补状态同步及偏好确认，不改公共宿主。视图搜索释放误标记，未保存参数及失败／不一致读回继续 dirty，持久写入期间 busy，确认保存后才释放。原 `tests/webflow-recovery-ui.test.mjs` 新增四项交互覆盖；前三项修前失败，修后应用／恢复 **55/55**、原包门禁 **8/8**、语法／定向 diff 检查通过，任务固定身份／CAS／UNKNOWN 恢复保持。② 约 600px 高真实窗口中页脚及详情仍被裁切且无法滚到；已恢复正常窗口。下段 0.3.20 高度源码及框架改动属于并行 owner，本轮未覆盖，其夹具证据不能当成真实安装通过。

原打包器已生成本任务临时候选 `artifacts/webflow-installed-core-01a1bcf7/draft-state-candidate.opendesk-tool.json`：当前配置 **0.3.20**、71,761 bytes、SHA256 `f9020ac3bebdb6ec1ac2f91b945d538f52675f7cdf19f48ee5d3adee4908821d`，验证有效但**未晋升／未安装**。它包含当前并行高度源码，仅供协调核对；原 owner 的正式 0.3.20 包尚不包含本次草稿修复，当前源码不应继续声称与该旧包完全同源。已请求正式包／版本收尾移交，未收到答复前不改其配置、正式包、CSS、预览或 Host 文件，也不抢先制造会阻断 0.3.20 升级的新版。下一条操作是明确交付 owner 后由原链统一晋升，再验证安装后的草稿保护；高度还须对应宿主源码生效。真实 Task、Native、production、完整 CI、评分、缩放等继续 NOT_TESTED／延期，核心目标尚未全部达成。

## 框架统一高度与滚动（2026-11-09；V0.3.20，历史开发验证）

以下为原高度 owner 的当时记录；现已由上方 0.3.21 与宿主核心交付接续。当时完成范围为源码开发与对应最小验证。已在 ego 原安装入口复现外层溢出；没有覆盖 `dist/development`、重载扩展或操作 Native。正式包和 Browser 宿主分别交付，不继承旧包的安装证据。

通用 Host 为所有 opaque 沙箱提供同一有界画布，去掉官方 ID 白名单、Cookie / Time Review 的高度分支、固定偏移和高度上限；内容尺寸不再反馈改变 Host。Sandbox 保留自然文档滚动，并提供可选 workspace / scroll CSS。Web Flow 唯一业务改动为挂载节点 `height:100%`，保留原导航、偏好、说明、存储和任务绑定。额外修正可见 display 作用域，保证忙碌实例保留时列表仍能滚动；全宽滚动容器避免左右裁切，通用 iframe flex 支持已有嵌套目标。

真实 React Shell / ToolHost / controller / Sandbox / bridge / WebflowAutoControls 浏览器夹具通过 16 组尺寸记录：400×600 时沙箱 y=224 / h=376 / bottom=600；可信授权 Sheet 开合尺寸不变；外层控件增加 100px 后画布对应缩小 100px；320×300 时仍有 78px 画布。五个应用页面、帮助滚到底、稳定高度与消息去重、独立工具页、保留实例返回长列表，以及未改源码 HTML / Vue / React 的读取、保存重开、自然滚动与原 React 图表均通过。嵌套 flex 目标与 iframe 同为 300px。修改前四份框架快照的同夹具对照为 iframe bottom=1304（窗口 600px），工作区 scrollHeight=1209。

先尝试 ego，但其当前开发扩展向 HTTP 沙箱注入不可重新定义的 `OpenDeskSDK`，与实际 bridge 冲突；本轮使用仓库既有独立 Chromium 156 测试入口验证源码，没有修改用户扩展或 Profile。ego 空间 52 和本任务夹具 / 浏览器已释放。mock 仅为目录、存储、只读任务元数据及关闭的自动运行状态，真实 Task 派发与特权修改均为 0。

相关 Host 高度 / 来源 / 实例检查 **9/9**、Web Flow 应用与恢复 **52/52**、原包门禁 **8/8 PASS**，JS 语法与定向 diff 检查通过。完整 Host 文件此前为 274 PASS / 16 FAIL：撤销草稿导航、缺失 Reading TOC 正式包、Bookmark 确认均由修前快照定向复现；旧 R10 的 Dock 源码字符串断言也属于已有迁移问题，未扩大修复范围。真实 Knowledge 工作区集成、当前扩展重载、应用安装、Task / Native、production、全 CI 与评分保持 **NOT_TESTED**。

唯一包 **0.3.20** 经原打包器候选→门禁→晋升→`PROJECT_PACKAGE_MATCH`，71,179 bytes，SHA256 `70e5ccb064c334593df73f4c4d779ba48123b8a49e6faaa8adb839b751a19c6e`；尚未安装。自动更新器遇到配置内多个 version 字段不能安全替换，故仅精确提升配置顶层版本并沿原打包器执行，没有修改更新器。全部本轮修改留在 main 工作区，未提交或推送。详细来源、截图位置与未测项见[本轮证据](../evidence/sidebar-host-layout-20261109.json)。下方 0.3.19 及更早段落保留各 owner 的历史记录。

## 核心 UI 与共享交付（2026-11-09；01a1bca2）

真实 ego 安装与核心操作证据仍只对应 0.3.13／0.3.14：三 Tab、百度搜索／清空、筛选、收藏排序和设置可用，收藏保存误报已修复，自动运行保持暂停。固定任务未取得有效安装／启用状态，未派发真实 Task、重放 UNKNOWN 或扩大权限；空间 42 已释放。

用户明确授权“允许统一提交并推送”后，本轮交付范围为 11 个核心文件：README、原执行计划、两份 UI 核心证据、`src/ui/{main.js,model.js,style.css}`、现有恢复测试及 UI fixture、版本配置和唯一正式包。保留并行菜单／任务提示／高度改动及来源归属；宿主源码、完整预览、其他 fixture 和其他项目继续留给原 owner。

提交守卫发现并行 owner 正在修改高度 CSS 并将配置提升至 0.3.20，而已验证正式包仍为 0.3.19。本轮使用只读临时快照冻结 0.3.19 的 11 个核心文件，经原测试与打包器再核对后提交。并行新增 CSS／配置不写回、不回退，原样留在工作区给原 owner；本轮快照不是第二安装入口。

等待授权期间候选由 0.3.18 迭代至 **0.3.19**，能力及固定任务绑定未变。当前快照的应用／恢复检查 **52/52 PASS**，相关 JS 语法与文档／JSON 检查通过，原打包器只读核对 **PROJECT_PACKAGE_MATCH**：71,295 bytes，SHA256 `fc4498c2e7d1656cbc35c303cfe59f1ff37682d8a5a27a9fe4d2a238071641dd`。没有新建打包器、重写正式 JSON、启动 Browser 构建或改变安装。0.3.19 的原生安装、宿主部署、真实 Task、production、缩放、全量 CI 和评分继续 **NOT_TESTED／延期**；Git 交付不提升这些证据等级。

## 应用偏好与工具设置区分（2026-11-09；V0.3.19）

用户指出两个齿轮容易混淆。核对后，前者为沙箱应用的主题偏好及使用说明，后者为宿主的权限／启停／工具管理。采用滑杆“应用偏好”与齿轮“工具设置”，保持原导航 ID、所有内容和可信管理入口。共享 Header 的现有 `settings` 图标键改为滑杆；Web Flow 的 fallback、label、title、页面标题及面板名称同步，不增加 SDK 字段、导航或授权层。沿原 `opendesk-extension-ui`／应用开发边界修改，无权限实现变化。

相关应用导航 **5/5**、Header 组件 **3/3**、原打包门禁 **8/8 PASS**；JS 语法及定向 diff 检查通过。ego TaskSpace **51** 在原完整源码／模拟边界夹具中确认顶栏不同图形和提示、键盘 Enter 打开“应用偏好”、主题及原说明仍可达；截图 `artifacts/webflow-preference-icons/topbar.png`。离线预览 113 项输入与当前工作区匹配，候选 SHA `1aacf89aef54368e2117e953d14846efd43e962be5a9f1a994d13450a20aaab5`，HTML SHA `9c8a06f655dbf74666cd3540781efe1ed1ee5c499d191b6c00e37a43692f9077`。这是源码组件证据，不是实际安装或 Native 验收。

唯一正式包 **0.3.19**，71,295 bytes，SHA256 `fc4498c2e7d1656cbc35c303cfe59f1ff37682d8a5a27a9fe4d2a238071641dd`，原候选→测试→晋升→同源核对完成。仍需 Browser 加载当前共享 Header、应用经原安装器同 ID 更新；未自动安装、未构建 Browser、未运行真实任务、未提交推送。空间 51 已 `finish({keep:[]})`，没有新增服务。原存储、任务不可用、高度／配色及其他 owner 的运行时修改均保留，上一轮的安装与延期边界不变。

## 宿主右上角直接图标（2026-11-09；V0.3.18）

最新纠偏：帮助／设置放到宿主右上角、卸载旁原“…”位置，不放在三个主页签旁，也不删除原页面或内容。原入口是 `projects/webflow/src/ui/main.js` 的公开 `setNavigation`，位置由唯一可信 `src/ui/react/tabs/tool-host.tsx` 决定，工具自身不能把沙箱 DOM 放入可信页头。复用现有 Header 和 `IconButton`：1–2 个都有有效图标的动作直接显示，其余保留唯一菜单。ScrapyJS 的新建／配置库也是同一规则的现有消费者；没有按 Web Flow ID 分支、增加 SDK 字段或改动权限。帮助使用现有 diagnostics 图标键的问号圆圈；管理设置及卸载继续保留原控件。

Web Flow 恢复完整 Header 快照及原 root 事件，复核当前页后才切换帮助／设置，返回原来的概览／脚本／记录页签。宿主接受投影才隐藏内容入口；拒绝时立即重交 base 并保留原按钮。四组帮助、设置主题、运行与授权、开发安装和流程说明全部保留。并行的存储读回、任务不可用、高度／配色修改完整保留，未修改其他应用、共享索引或真实任务。

验证：Web Flow 应用交互 **52/52**、完整 Header 组件 **3/3**、受影响 Host／Bridge 作用域保护 **24/24**、AI Proxy／ScrapyJS 原导航 **6/6**、原打包检查 **8/8 PASS**；相关 JS 语法与定向 diff 检查通过。Header 旧静态断言错误地要求历史 `gap:2px` 和声明顺序，本轮仅改为解析 CSS 检查定位／层级语义，不改变有效产品间距。测试的 Vite 依赖发现误扫描整个 artifacts 导致大量无关预览日志，已在该纯 SSR 测试关闭依赖发现和文件监听；重跑为 1.7 秒、无扫描错误。

ego TaskSpace **50** 使用现有完整可信宿主与 opaque 应用 iframe 源码夹具，仅模拟 SDK／安装／权限／存储边界；复用原预览生成器并补齐导航 Mock，无展示补丁。400px 宿主中两图标与卸载同为 **y=59.5、30×30px**，More 不存在，无横向溢出；实际键盘 Enter 打开帮助、切换设置、主题保存读回、返回原脚本页、重开保留主题均通过。截图 `artifacts/webflow-header-actions/{settings,topbar}.png`。候选输入 SHA `1f3eddee39b81d282a86c8a9d6498f681b0b1a6bae4fb927085807e7c5dbf97e`，离线 HTML SHA `f663cb104d4c97637a0dc5c364c3e49d8b4c6437c54989fe206dc838ceff5ffd`；113 项当前源码依赖逐项匹配，原生运行不是本轮证据。

唯一正式包 **0.3.18**，71,364 bytes，SHA256 `e6600a83c4c9caef6db7da7ded9c2247bfd85c2992285ba9b28d35eda7da83fd`。仅提升顶层配置版本（原自动替换无法处理委托任务的多个 version），之后原 `app:update` 完成候选、8 项门禁、晋升和 `PROJECT_PACKAGE_MATCH`。本轮没有 Browser writer／43119 监听，未启动或覆盖共享构建；状态为 **源码及组件验证完成 / PACKAGE_READY_INSTALL_NOT_TESTED**。需要 Browser 本体加载宿主修改、再经原安装器同 ID 更新应用后，才可声称现有产品生效；实际安装证据仍止于历史 0.3.14。不安装、不运行真实 Task、不恢复延期 production／评分／全量验收。空间 50 已 `finish({keep:[]})`，仅停止本任务预览服务 PID 97686，其他空间和服务未操作。当前对话负责本轮源码、同源包和文档收尾；没有提交／推送指令，未操作共享索引，协调对话的存储修复／测试及证据全部保留。

## 应用高度与正文滚动（2026-11-09；V0.3.17）

当前用户操作是打开 Web Flow，要求应用占满可用高度并合理滚动。正式 owner 仍为 `projects/webflow/` 的 Sidebar Tool 沙箱；先打开 ego 扩展入口，但普通标签页仅显示本地任务目录，因此转用原 `tests/webflow-ui-server.mjs` 的真实源码组件直接诊断，不安装或执行真实 Task。

复现：400×720 组件中，原应用高度只有 **226px**，`min-height:100%` 的自动高度父级不能提供明确基准；挂载点与 React 根还共用 `.wf-app`。现有宿主已提供 `--opendesk-host-available-height`，无需新增 SDK 或修改 Browser。只在原 `src/ui/style.css` 中明确挂载点高度、内层列布局、导航不收缩及正文 `min-height:0`／独立滚动。短内容保持靠上，长内容可滚动，未提供宿主尺寸时按内容自然展开，避免视口高度与 iframe 内容自适应形成反馈。保留并行的文字导航和配色提交；收尾观察到其他 owner 的 stash 合并标记，随后已由并行 owner 清除，复核高度规则及配色均保留，没有替换整个文件或重置工作区。

验证：ego TaskSpace **45**，沿原组件夹具运行 **13 项**高度／滚动检查，包括概览、空记录、设置、长帮助、PageDown／End、导航固定、720／400／240px 高度、筛选与行菜单可达，以及宿主控件预留空间；另验证旧宿主按内容展开、改变 iframe 视口不会导致高度反馈。720px 可用区域内应用为 **720px**、导航 44px、正文 676px；长帮助正文约 1039px，只在正文滚动。Mock Task start **0**。空间已 finish，仅停止本任务自建夹具 PID 84191／85460／86935，未控制其他空间或 Browser watcher。

浏览器实际消费的是启动时冻结源码：main.js `594b650692375d9c51f384e6f839a06dd20a288b26fd0ad6b8bf92a75d7f28ee`、model.js `7f0356f432b1b652fa5c777fd2451967e532dd42ef2b863a81cbc90b0d09acc2`、style.css `5797578335ce10a7b741c092da434b381e9f87459fa225201c803e852f2459fa`。合并后的 CSS 为 `571219b2b50bf03834abe726575b0864db326790bf7f4eddf7eb1ea0a98d578f`；仅逆向替换配色变量及主按钮颜色声明即可还原精确已测 SHA，布局字节未变。最终配色截图 **NOT_TESTED**。原始几何结果、脚本与截图位于忽略目录 `artifacts/webflow-height/`；该证据只证明源码组件，不证明真实安装／Native／Task。

原 `app:update` 完成 7 项门禁，但在 `tests/environment/sidebar-tools.test.mjs:208` 的旧宿主页头断言失败：期望 `34px/margin-bottom:8px`，当前宿主已为 `48px` 全宽页头；本次未修改该宿主。保留失败，未为迎合旧断言改产品或测试。按当前改动范围使用原打包器，明确选择包格式、路径／资源、候选晋升／版本保护、沙箱隔离的 **7/7** 检查及 Web Flow 原打包合同 **1/1**，均通过；此前应用既有检查 **7/7** 也通过。候选 `artifacts/webflow-height/candidate.opendesk-tool.json` 再经原 `--promote-from` 和 `--check-project` 成功，未运行根全量测试或 Browser 构建。

唯一正式包 **0.3.17**，70790 bytes，SHA256 **`8997791c70f82a87f1180bfc2fb8fec2818d89cfe5930bebab71f33fb1ef2dae`**。范围为高度 CSS、顶层应用版本、原正式 JSON 和本段／README；其余并行源码、暂存改动与证据保留。状态 **PACKAGE_READY_INSTALL_NOT_TESTED**；下一条真实产品操作是原安装器同 ID 更新后重开，核对真实侧栏高度。未安装、未提交推送，正式验收与评分继续延期。

## 原菜单内容完整展开（2026-11-09；V0.3.16）

用户纠偏要求保留原“…”内按钮及内部内容，并授权自行完善设计。逐项对照旧导航快照与原帮助／设置页，保留主题选择、运行与授权说明、开发安装说明、多步骤流程说明，以及自动运行、停止排查、手动运行、版本／UNKNOWN 四组指南。上一轮仅将入口改成图标，本轮进一步显示“帮助”“设置”文字与当前页状态；帮助按四组卡片直接展开，设置中的流程说明也直接显示，不再增加内容折叠层。只修改原 `src/ui/main.js`／`style.css` 与现有导航测试，本项目文档同步；原基础导航、宿主唯一返回、SDK、权限、任务菜单和并行任务恢复／存储修复保留。

验证：`node --check`、现有应用检查 **50/50** 通过。ego TaskSpace **46** 在原组件夹具、400px 内容宽度核对文字按钮、键盘 Enter 打开帮助、四组指南展开、设置内容展开、主题保存读回及返回脚本后重新打开保留主题；内容无横向溢出，模拟 Task start **0**。截图为 `artifacts/webflow-expanded-actions/settings.png`；组件输入 main.js `594b650692375d9c51f384e6f839a06dd20a288b26fd0ad6b8bf92a75d7f28ee`、style.css `c5230ffd321de664d483be90b72eb5fb903472f332234cd55f2faaf1f6fab96f`。SDK 为模拟，非真实安装或任务证据；空间已 finish，临时夹具已停止，未操作既有空间与 Browser writer。

并行 owner 已通过原晋升链将包含本次源码的正式包提升至 **0.3.16**。本轮重新执行 `--check-project` 与 `app:update --check`，分别为 **PROJECT_PACKAGE_MATCH / ALREADY_CURRENT**，无需再重包或升版。正式 SHA256 `3f8e23d266612c025714aacffc503aeb8245dbd8349b788d309c0794c81f4a1d`。状态仍为 **PACKAGE_READY_INSTALL_NOT_TESTED**；下一条产品操作是原安装器同 ID 更新后重开。没有安装、运行真实任务、提交或推送；下方历史分数和正式验收延期不变。

## 任务不可用提示与恢复（2026-11-09；V0.3.16）

当前请求为直接修复脚本列表中的 `E_PERMISSION：Task is disabled or not installed`。原 `tasks.read` 安装检查将“未安装或已停用”合并返回，应用直接拼接英文错误，且不可用任务的“宿主管理”无法使用。公开 `tasks.open` 只支持已安装、已启用任务，不能作为缺失任务的安装入口；继续复用原 SDK 与可信任务目录，不新增平台接口或绕过检查。

写入范围：原应用 `src/ui/model.js`／`main.js`、现有 `webflow-recovery-ui.test.mjs`／`webflow-ui-server.mjs`、顶层应用版本与唯一正式包、本项目 README／本段记录。保留原 0.3.14 导航、存储读回和已暂存文件，不修改任务固定身份、Framework、真实安装或未知请求。

结果：列表显示中文原因及“我的”安装／恢复、刷新指引；普通权限拒绝不误判为任务缺失；版本或验证变化、应用停用、所有权拒绝和其他读取失败分别提示。原始错误保留在详情中的折叠诊断，不默认展示。不可用任务不显示无效管理入口；刷新开始清除旧提示并撤销运行资格，只有有效安装回读后才恢复，整个过程不派发任务。

验证：两项新增真实 React 交互回归修前失败，修后 `node --test projects/webflow/tests/webflow-ui.test.mjs projects/webflow/tests/webflow-recovery-ui.test.mjs` **50/50 PASS**；相关三个 JS 文件 `node --check` 与 `git diff --check` 通过。ego TaskSpace **44** 使用现有独立源码组件夹具复现原英文提示、检查中文提示及默认折叠诊断、模拟恢复后刷新，回到“可手动运行”，模拟 Task start **0**。证据为 **UI_COMPONENT_MOCK_SDK**，不代表真实安装／网站执行；空间已 `finish({keep:[]})`，本轮夹具进程已停止，无 Browser 构建或共享 watcher 改动。

收尾同源核对发现并行的帮助／设置源码和样式更新，使初次 0.3.15 候选过期；保留该变更并重新执行应用检查 50/50 后，将最终版本提升为 0.3.16。原 `app:update` 完成新候选、8 项包／晋升保护检查、晋升及同源核对。ego 组件证据仅覆盖当时 main.js `05b76689…`／model.js `7f0356f4…`，并行展示变化不继承该浏览器结论。唯一正式包 **0.3.16**，SHA256 **`3f8e23d266612c025714aacffc503aeb8245dbd8349b788d309c0794c81f4a1d`**，状态 **PACKAGE_READY_INSTALL_NOT_TESTED**。下一条真实操作为原安装器同 ID 更新后重开；若百度任务未安装或主动停用，仍经“我的”原审阅／恢复入口处理，再回“脚本”刷新。没有自动安装、自动恢复或实际运行百度搜索；真实安装／任务执行、production 与完整验收保持 **NOT_TESTED**，未提交推送。

## 帮助与设置直接显示（2026-11-09；V0.3.14）

用户当前要求仅为取消右上角“…”中的两项折叠。复用 `projects/webflow/src/ui/main.js` 原有帮助／设置按钮与 `setNavigation` 基础导航，不声明 `headerActions`，两个按钮固定显示在三个主页签右侧；宿主继续提供标题与唯一返回。没有修改 Browser 框架或权限。

写入范围为原应用 `main.js`、现有导航交互测试、版本配置与唯一正式包，以及本项目 README／本段记录。同文件并行新增的存储读回比较与两项测试完整保留，随当前源码打包，不将其归为本轮实现；其他已暂存文档及浏览器交接保持原状。

验证：语法检查、应用现有 Node 测试 **48/48**、打包门禁 **8/8** 通过。ego TaskSpace 43 在 400px 宽的真实源码组件中完成帮助／设置直接打开、键盘 Enter 打开、返回脚本页；两个入口可见、内容无横向溢出、模拟 Task 派发 **0**。SDK 与宿主导航分别为组件模拟和 Node 交互证据，不代表真实安装。空间已 finish，临时夹具已停止，未操作既有浏览器空间或 `dist/development` writer。

`app:update` 的自动 PATCH 替换因配置中同时存在委托任务版本而拒绝；仅提升顶层应用版本后，原 `app:update` 完成候选、门禁、晋升与同源核对。正式版本 **0.3.14**，SHA256 `4c3d7e9db8e751b6c6a1f9e3c9f68ed06104d778c88877604994d661349d8a2f`。状态 **PACKAGE_READY_INSTALL_NOT_TESTED**，下一条产品操作为原安装器同 ID 更新后重开；本轮未安装、未运行真实任务、未提交推送，不恢复下方延期验收。

## V0.3.13 UI 核心执行卡（2026-11-09；01a1bc77）

**最新阶段：UI 核心优先。** 用户最新明确“现在不需要考虑缩放，优先完成核心部分”。本轮只完成现有紧凑 UI 的真实源码交互、状态修复和同源安装包；缩放、完整原生验收、六专家最终评分及正式验收结论延期，自动续跑不得恢复旧全量清单。原始最高产品目标保留。

**核心结果：** 保留已整合的概览／脚本／记录及原 SDK 执行链；任务缺失 fixture、网页切换核验、迟到回包、卸载及缺失安装身份已修复。核验中／错误网站不再显示“可手动运行”。搜索、筛选、收藏排序、图标、键盘焦点、Escape、记录展开与只读查询通过 320/360/400px 正式源码 Chromium 检查，共 21 张截图；SDK 为模拟，未真实执行 Task。

**验证与包：** 必需 Node 49/49、可信设置组件 49/49、可信 Host 43/43、后台历史 22/22 PASS；额外全局来源检查被并行 AI Proxy 来源锁不一致阻断，未放宽。唯一正式包已由原打包器候选→晋升→`--check-project` 核对，版本 **0.3.13**，SHA256 `9447f6802bf00b1dfcfddf5613b82ee6fbc23f32bc92be0d2a210736c81381b4`。该包现为历史基线：Chrome 安装／打开为源对话观察；ego 经本轮用户当次确认已安装，再更新到同 ID 0.3.14。已收尾的可信控制／历史撤销围栏修复继续留在原 owner，不另建运行器。

**UI CI 补证：** 共享提交 `6fadef04c` 的 Node 49/49 与候选构建已通过；Linux Chrome 在长任务详情处因 15px 竖向滚动条误报窗口宽度。仅修浏览器测试，分别检查窗口与内容区宽度，并按内容区继续严格验证无横向溢出；本机三宽度 / 21 截图 PASS。已补浏览器测试及 fixture 的原工作流路径监听；提交 `82a34afb5` 的 [Linux CI](https://github.com/shopable-ai/opendesk-browser/actions/runs/42514171412) 已全部 PASS：Node 49/49、Chrome 157 三宽度 / 21 截图、候选构建与晋升同源核对。正式 UI／包字节未改变，不扩展缩放专项。App CI 在跨项目 discover 配置阶段失败，未执行 Web Flow 用例，不代替 UI 结论。

**浏览器入口增量（01a1bca2）：** 源对话交接记录已观察 Chrome for Testing 149 在原 `dist/development`、扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf` 中审阅同 SHA 包并安装打开 0.3.13；可信自动运行区域、运行与授权及三个沙箱 Tab 可见。两个固定任务显示 `E_PERMISSION: Task is disabled or not installed`，运行禁用，自动运行暂停；三 Tab 实际交互与真实 Task 未测。本对话没有重新控制已交还用户的 Chrome，该项证据来源为交接正文，不冒充本轮重测。

**ego 核心操作与最小修复（01a1bca2）：** 用户回复“确认安装并继续核心 UI 检查”后，接回自有空间 42，按已核对同 SHA 包安装 0.3.13。原生侧栏已验证脚本搜索百度 1/2 → 清空 2/2 → 概览／记录，以及收藏／可运行筛选、清除筛选、设置和可信运行入口；未用普通网页或 fixture 代替安装 UI。两个固定任务均缺少有效安装／权限，运行禁用，没有安装任务或执行旧请求。

收藏操作复现“偏好未确认保存：保存后读回不一致”，重开却已收藏。原工具用 `JSON.stringify` 直接比较读回值，对字段顺序变化误报。仅在 `main.js` 保存读回处按 JSON 内容递归比较；数组顺序、字段增删、类型和真实值仍严格检查，CAS／原请求围栏不变。现有 React 测试增加字段重排后的收藏及嵌套步骤正例、真实内容／字段／类型／数组顺序变化负例；正例修前 FAIL、修后与现有 UI／恢复检查 **48/48 PASS**，强化负例后单项 **2/2 PASS**。没有修改 Framework。

并行 owner 同时实现帮助／设置直接显示并晋升 **0.3.14**，包含本轮存储修复；本轮只读 `--check-project` 同源核对后，沿原安装器审阅 **0.3.13 → 0.3.14**，SHA `4c3d7e9db8e751b6c6a1f9e3c9f68ed06104d778c88877604994d661349d8a2f`、67,649 bytes，能力／固定任务未变。同 ID 更新保留旧收藏；取消与新增收藏正确提示“偏好已保存并读回”，收藏优先及名称排序实际变化，应用设置、可信工具设置、原页签返回和运行与授权可达。最后恢复无收藏、清空搜索并重开概览，自动运行始终暂停。

**验证缺口与下一步：** 原生记录为空，不造记录验证展开；原生 CUA 按键未使筛选浮层响应，键盘投递／Escape／可见焦点尚未证明，保留原组件级证据，不据此改产品。真实 Task 条件缺失，Run／Result／释放／聊天交付／Stop／撤权／UNKNOWN 本轮均 **NOT_TESTED**。当前 UI 检查已收尾；共享源码及正式包随后由并行 owner 迭代至 0.3.19，不继承本轮 0.3.14 原生结论。用户现已明确授权由 01a1bca2 统一提交并推送 11 个核心文件；宿主源码、预览和其他项目仍归原 owner，不自动安装后续候选或恢复延期验收。

**连续性与资源：** 01a1bca2 开始时 main／origin 为 `566b5853a3a70509c42e72c9b737531b542ce122`；原并行 AI 滚动导航 README 保留。本轮只实现上述存储比较与两项测试，其余同文件导航／提示／样式改动归原 owner。正式包由原打包链输出，本轮未另起 Browser writer、构建、修改配对或抢占其他空间。原 PID 16888 与 43119 监听已只读确认；ego 原生调试页另实读“开发服务已连接”及 revision `fc74f1aeb3ae99de5bdc9047ed1672570cf537f68ee295d0e67b5a1d7df9c70a`，不证明旧网页重新注入 SDK。扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、加载原 `dist/development`。空间 42 已 `finish({keep:[]})`，未升级 ego 0.6.2.8，未操作已交还用户的 Chrome。

**证据与生命周期：** [当前 UI 核心证据](../evidence/ui-core-v0.3.13-20261109.json)与[浏览器入口／K1–K8 条件](../evidence/ego-ui-core-v0.3.13-20261109.json)。源对话最后报告旧正式发布 GOAL 已 blocked，本对话未控制它；本对话核心 goal 曾因共享提交授权连续缺失而 blocked；用户已回复“允许统一提交并推送”，现按该授权完成交付，最终状态由原生 goal 工具核对，不把授权当成提交成功。保留原目标，不因交接伪报完成／暂停或恢复延期验收。GitHub 文档提交不等于安装、真实交互或任务通过。

## 当前文件核心执行卡（2026-11-08；01a1b79c）

本轮 owner `01a1b79c-85f7-7c50-8142-4e8c9840a562`。原生目标现为 **complete**：现有文件读写链已完成两组全新身份的真实读取、合法确认保存、独立读回和原聊天反馈，并修复新聊天入口身份误判。未设置 token budget；旧目标不迁移、不改状态。百度核心链已完成，不重复搜索验证。

**当前核心结果：2/2 已通过。** 从原 ChatGPT 聊天 `6af02448-0cb8-83ec-88bc-b8c6aa809310` 领取全新身份，经原发现器 / adapter / controller 自动读取、回填真实正文，发送上下文后生成提案，可信页具体确认，Native 保存并读回；两次独立磁盘全文 / 字节 / SHA 都相符。未点击手动 inspect，未从终端写业务结果。第二组在同一聊天、同一审阅 owner 内重新读取第一组保存后的版本，最终状态 `status=round2-complete / revision=2`，109 bytes，SHA256 `8030f370ebad1c814668a4d044e630d3b371a74fd3336a35e15ad43c3792131d`。最终回执保留原聊天草稿，未发送；第一组回执已逐字留存后才清空自己的草稿进行第二组。

**当前阶段与收尾结果：** 核心开发及必要验证已完成。新聊天从首页经 SPA 切换后，Sender URL 仍可能是首页，原入口因此报 `E_FILE_SENDER`；最小修复仅将官方 origin 用于 Sender 初筛，当前 tab/frame/document/正式会话精确校验保持。回归修前 FAIL、修后 103/103 PASS，独立审查批准精确 blob `3dce19043…`。新浏览器对话 `6af02b28-396c-83e8-b155-9a661467afd5` 的初始文档仍是首页、当前地址是正式聊天；无需刷新就打开审阅并领取正确来源。该入口验证未准备或执行第三组文件请求。

**运行身份与环境：** main 原 HEAD `285524e993f8b40a10a4d4aeaae88d681fd249f5`；其他 owner 的导航、AI Proxy 文档、包检查及示例改动保留。ego TaskSpace 28，实际启用 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，加载原 `dist/development`。初始旧产物不匹配当前源，沿原守卫恢复唯一 `npm run dev`，生成 revision `9f4f5184db15b7abea81f3346779d3ebc2e319b46fa8b7c591531b84f1ac6885`，六项相关映射同源。实际 p6 / p7 的 `Debugger.scriptParsed` 分别确认 bridge SHA `c400c7e8f496…` 与 settings SHA `3809ee902255…`，和磁盘字节一致；本轮新 UI 确实加载。writer PID 51665 随后因 Node heap OOM 退出，当前批是已加载静态 development 证据，不能冒称 serve 连接。

**Native 与夹具：** 原权限阻塞已解除，无需用户再次操作。显式 connection `3867689560319bb2b8c31231b81b5570` 的 `bridge.status` 返回 `nativeConnected=true`、原 extensionId；旧默认 `doctor` 仅核对 legacy socket，不能据此判定当前多连接 Native 离线。经原命令授权隔离 workspace `workspace-eaef3e53-d817-4a01-95b5-0304cd2dad01`，路径 `artifacts/webflow-file-loop-20261108-01a1b79c/workspace/note.txt`。初始 99 bytes / SHA `f9f76d0a32fbb6040dfaf0f2307b5be38414e263e200dbc6eb7b6390245a127b`；两次后均保留 owner、context、LF 和末尾换行。

**必要共享构建修复与最终服务：** 主干并行提交使 AI Proxy `Settings.tsx` 新字节与原锁不符，来源测试先为 5 PASS / 2 FAIL；独立审查确认仅文案 / 卡片顺序变化且无来源安全阻断后，仅同步该精确锁项 `3c9bd01a…`，原目标不扩。reviewer 整体结论仍为 COMMENT，类型环境缺口保留，不冒称产品 / 类型批准。首次构建随后在 `src/ui/react/tabs/tools.tsx` 设置视图少一个 JSX `}` 处失败；只补该字符，单文件 TSX transform PASS 后恢复构建。原路径唯一 writer PID **68082**、43119/43120 同 PID，Node 堆上限仅本进程设为 8192MB；构建及来源检查 **7/7 PASS**。浏览器实读已应用 revision `049e094b4a4b…` 并完成新入口验证；之后 watcher 的其他候选与本轮业务证据分开记录，不补跑文件或冒称同候选正式验收。

**来源与保护：** 先前 AI Proxy 9 项精确来源审查仍保留，本轮只另同步上述已审查的一个锁项，不改该业务源码。保存后原重复确认按钮禁用；关闭网页展示不改变最终回执草稿，诊断恢复隐藏、文件处理保持开启。原权限、基线、停止及 UNKNOWN 保护未改；本轮没有新跑完整 Stop / 撤权矩阵，raw Native dispatch 次数仍 **NOT_TESTED**。TaskSpace 28 已 finish，仅保留原结果聊天；最终回执逐字保留、未发送。没有提交推送。完整身份、历史阻塞、来源审查限制、回执与产物 SHA 见[本轮证据](../evidence/file-core-20261108-01a1b79c.json)。

| 条件 | 本轮必须取得的证据 |
| --- | --- |
| K1 真实运行身份 | 实际扩展路径 / ID、加载字节或指纹、Native 配对与已批准 workspace / path；源码和磁盘产物分别记录 |
| K2 原监听入口 | 真实原聊天发送、完整回答和原发现事件进入 controller；不以手动 inspect、终端或私改 storage 代替 |
| K3 准确读取 | 正文 / 字节 / SHA 与独立只读核对一致；草稿回填和模型发送分开记录，仅披露已批准内容 |
| K4 基于正文修改 | 只发送真实读取上下文，保留编辑身份及 baseSha256；拒绝历史、流式、不完整或混合 Task / 文件回答 |
| K5 合法确认 | 固定非 project 路径按具体前后全文和当前 reviewId 可信确认，确认前磁盘不变；已有 project 合同不扩权 |
| K6 保存及反馈 | saved=true、readBackVerified=true，独立全文 / SHA 相符；原聊天明确结果，最终回执仅草稿、不自动发送 |
| K7 连续两组 | 各自完整通过且 request / binding / result 全新；第二组读取当前磁盘，可信审阅 owner 按原生命周期有效 |
| K8 必要保护 | 按实际影响回归权限 / 路径 / 来源、基线变化、重复确认、Stop / 撤权和 UNKNOWN；无原始派发计数则 exactly-once 为 NOT_TESTED |
| K9 面板兼容 | 涉及入口时核对空闲隐藏、显式展开、关闭不重发、草稿 / 回执保留及未知详情可达；展示关闭不停止正式处理 |

**保全与延期：** 旧 unknown `da70fed7-d56b-467c-8648-7f081f8f7b9b` / binding `75799e57-d20d-4518-b7bb-e3bd0ce9964b` 及其聊天、草稿、文件不重放、不清账本、不覆盖。原受保护 demo.txt 开始时仍为 63 bytes / SHA256 `fd06e9aea785d77a3f29400571e76cf855520cad1a6c43262488bf530534f137`。新测试使用没有未知屏障的独立文本夹具。仅现有 main，不创建分支 / worktree / PR，不擅自提交推送或停止他人服务；业务修改归 `projects/webflow/`，无 Native 缺陷证据不改 Go。自然语言自主项目 / 未知文件发现、MCP、production、完整 CI、评分和压力矩阵继续延期。完成两组真实链及必要保护后才将目标 complete。

## 网页文件面板交互修复（2026-11-08；独立 UI 范围）

本轮重新审查正式 / 辅助 / 临时边界，不以上轮增加关闭按钮为最终设计。正式文件 adapter、首次连接、停止、回执和 UNKNOWN 对账保留；可选文本生成、手动执行与固定协议均有真实消费者。本轮退役“诊断偏好使空闲页面展开开发区”的展示和“旧版”命名，没有删除服务或数据。默认空闲不显示；显式开启网页工具入口也只出现 220×52px 小入口，点击后才展开更多操作。设置文案同步区分处理开关与展示开关。

独立复核发现并修复“诊断关闭时未知 Stop 的详情不可达”，回归修前 FAIL、修后 79 项行为 PASS；独立来源审查批准 blob `79b1f9ff03e3d79e67718e7b0a499a3fd0f5bde6`，仅更新该项 pin，目标不扩。语法、设置控件关联、3 项来源负例与本文件固定目标正向检查 PASS。完整来源正向测试仍被并行 AI Proxy `App.jsx` 来源漂移阻断。ego 实际组件 / 模拟消息边界验证了紧凑入口、主动展开、错误详情、Escape 焦点、320px 浅深色及未知 Stop 后两次轮询无派发。

**Chrome 尚未应用：** 原 writer 已退出、开发端口未监听，磁盘 source map 不同源；共享 serve 的只读预检同样在 AI Proxy 来源锁失败。没有启动已知会失败的构建、改写产物或重载聊天。保存的 Chrome 配置路径 / ID 仍为原 `dist/development` / `ccfcjegpkdlgbclopjmadlcjedelidmf`，运行客户端和页面效果未证实。下一步由 AI Proxy owner 完成其来源复核后恢复原持续开发服务，再通过原安全栅栏验证系统 Chrome；CUA 超时、Apple 事件页面脚本关闭的观察限制也已记录。具体边界、恢复顺序和证据见[本地文件说明](chatgpt-local-files.zh-CN.md#网页文件面板2026-11-08)。

写入仅该页面源、项目测试、可信设置原静态控件的两处文案、原来源门禁及测试中的对应一项 pin、本节 / 本地文件说明 / README 导航及专属证据。保留其他 owner 并行改动，不提交推送。实际文件 / Native、production 与评分没有新 PASS；下方 ego 安装、百度核心链和旧文件 UNKNOWN 的阶段与 owner 不变。

## ego 真实安装与核心链（2026-11-08）

**本轮核心链已完成，ego 普通需求搜索 2/2。** 当前 owner `01a1b764-5b8d-77f0-9a44-f72ae0f329b0` 只完成核心功能及必要真实验证。源对话 `01a1b74b-13a0-7743-9ffd-0b0a333ca834` 的目标保持上次实读的 **paused**，本轮没有改变或重启它；不恢复延期验收。

- **最新纠偏：** 用户指出之前已多次成功，不应反复测试百度脚本。复用历史证据，下一步只诊断当前 ego 安装实际超时及尚缺的普通聊天 / 关闭侧栏产品链，不重新跑全组脚本测试。
- **安装与控制：** 沿授权接管原 TaskSpace 22，没有另建空间。Web Flow 0.3.11 原安装回执保留；百度 1.1.4 已沿“核对运行证据 → 设为本地可用 → 安装确定版本”完成，目录读回“本地可用 · v1.1.4 · 已安装”。安装身份 `bc4621c4-6f52-4621-8e74-2f7e938f1fdd`、generation=1、scriptId=`task:baidu.search.top3:1.1.4`、revision=1。
- **安装材料：** 唯一正式 Web Flow 0.3.11 包 SHA256 `44a5f683a1b33c15d0b443681f0a6c9a910f55572c32f94f4820a3ef8e481ed9`，54,506 bytes。原打包器候选、36/36 包与恢复行为检查、晋升及同源核对通过；能力和委托身份未改，没有提交推送。
- **原超时及必要验证：** 只读取得原 Run `a072d899-599c-45ca-8b97-8feaa17a5a7b` 的完整 trace 与 Result `d288e36b-e7d5-43be-bd3f-e2bb53bbe19a`：输入返回，`#chat-submit-button` 点击开始后超时，无点击返回。首页命中检测确认阅读目录挡住按钮。用原拖动入口移开后，必要验证 Run `b2855f3b-62c2-463e-aa22-ac48cf2750a7` / Result `5e88d6c0-4e07-456f-a4d6-a86844a69067` 返回 `success / count=3`，completed / released；此运行仅用于安装验证，不计普通聊天两轮。
- **固定 Task：** 1.1.4 包 SHA256 `e55cc2ad83f0b62b6c5de824fd643aa07b497e527a446d9d10b3dd10a7cd8d62`；manifest SHA=`3d86dfa83de51535fef2f7a5d7ac81ec0d6905273191d1785e68881a28212bac`，源码 SHA=`14b8dd8d53484dfc527cbb710b0df27c9bc11db2c3d78f8225eedd9a46264269`。query 1–120 字，limit 固定 3，禁止额外参数，目标仅 `https://www.baidu.com`，期限 120 秒。
- **环境：** 实际启用 ID `ccfcjegpkdlgbclopjmadlcjedelidmf` 与加载路径 `/Users/shopme/Documents/workspace/opendesk-browser/dist/development` 已从扩展详情核对。磁盘 revision `98530fe401087df05b94fad98402909d0bfea657046977881da1fb6136e40c4c`，本轮未发现 dev watcher 或 43119/43120 监听，serve 未证明连接；未核对 live revision。AutoSettings / 文件控制器源码映射落后，不能据此推断百度超时原因。未启动 writer、构建或写 Browser 输出，未改 ID / Native 配对。
- **持续授权与接入：** 通过真实 Web Flow“运行与授权”批准 ChatGPT 来源、百度首页和任务固定安装身份；允许 query 在 Schema 的 1–120 字内变化，limit 固定 3，开启自动运行。将真实生成的能力说明发送到普通新聊天一次，后续只发送中文需求，AI 自行生成全新候选。没有手动“采用”或粘贴执行 JSON。
- **首次自动失败保留：** candidate `wf-93f0c6e2-8b47-4f19-9c35-2da861e072bf`、Run `90726f7d-aebc-4f02-9790-43ab4e6dbd97` 同样在点击阶段 `E_TIMEOUT / count=0`；其持久结果、释放及失败回传均完成，AI 没有编造成功。随后将百度站点目录移至左侧，新页面恢复为 x=8 / y≈280，按钮中心命中真实按钮；原候选不重放，以全新普通需求继续。没有为此改动百度脚本或产品源码。

| 成功轮次 | 普通需求关键词 / 真实侧栏 | Run / Result |
| --- | --- | --- |
| 1 | `OpenDesk Browser`；侧栏打开 | `eb0f9f7f-b966-4239-911e-9d0f2621af5f` / `a0eb7140-7978-4341-a1bb-80f297c6db73` |
| 2 | `OpenDesk Browser automation`；发送前关闭真实 Side Panel，交付与 AI 续答后才重开 | `213d438e-e45f-4fc7-b8ee-06b2f6c6e0b9` / `9d426a98-a4fe-4d35-8e4e-b08218fad02a` |

两轮均返回 `success / count=3`；原持久账本与 Controller Run / Result 逐项核对结果值及固定源码身份一致，`execution=completed / persistence=verified / release=released / delivery=confirmed / aiReplyObserved=true`，Worker 均已 retired。原聊天真实展示标题、链接、摘要并完成续答，第二轮复用相同安装和关键词范围，无重装或逐词批准。搜索结果包含同名及 OpenClaw 内容，AI 明确指出相关性有限，没有冒称属于本项目。

**最低防误触发检查：** 在同一聊天依次发送普通闲聊、明确“不执行”、要求“五条结果”，三次均无任务候选；五条没有静默改为三条。结果消息及三条检查均未新增请求；重开侧栏读回三条原请求（一次失败、两次成功），没有重跑或补发。这里只证明可见消息与账本，raw dispatch exactly-once 继续 **NOT_TESTED**，不扩展为撤权/故障注入矩阵。

**收尾与使用：** [当前结果聊天](https://chatgpt.com/c/6aef78a7-6c40-83ec-a189-831eec649921)已完成一次接入，继续发送三条自然结果的普通搜索需求即可。TaskSpace 22 已 `finish({keep:['p4','p3']})`，仅保留结果聊天和逐字恢复的 488 字未发送草稿；真实侧栏已关闭。发现草稿后先保存，未误发原内容；旧文件 UNKNOWN、旧聊天草稿及 fixture 均未操作。

本轮证据统一维护在 [ego-core-20261108.json](../evidence/ego-core-20261108.json)，不建立平行总计划。MCP、自然语言文件发现、production、完整 CI、评分、版本及压力矩阵继续延期。main 上公共侧栏及文件业务并行改动保留；接收 owner 只更新本项目 README、本节和原证据，未修改配置、正式包、源码、来源 pin 或 Browser 输出，没有提交推送。前一 owner 的包准备及检查作为历史证据保留，不重复运行。

## 百度怎么测、成功看哪里（2026-11-07）

1. Chrome → OpenDesk → 扩展 → Web Flow → **运行与授权**：在“任务授权”复用有效批准，确认自动运行开关已开；缺少范围时走原审阅，不重复批准有效范围。
2. 在“使用说明”复制一次能力说明到普通新聊天；原已接入聊天直接发普通需求，**无需每轮 JSON**。验证后台运行时，在新需求发送前关闭侧栏，结果交付后再重开；也可保持侧栏观察。
3. 先发送第一条；要验证换关键词，完成后再发送第二条：

> 请用百度搜索 OpenDesk Browser，返回前三条自然网页结果。
>
> 请用百度搜索 OpenDesk Browser automation，返回前三条自然网页结果。

**成功看哪里：** “当前任务”核对“已完成”、同一 Run / Result 的持久结果及“已释放”；原聊天核对三条真实网页结果与 AI 续答。沙箱“记录”只含手动请求，空记录不能判自动任务失败；raw dispatch 次数仍 **NOT_TESTED**。

- **已完成：** [最新可视复测 01a1b64a](../evidence/visible-retest-20261107-01a1b64a.json)百度 **2/2**、固定文件 **1/2**；文件第一轮保存及独立读回相符，最终回执仅草稿、未发送。
- **仍阻塞：** 文件第二轮原请求仍保留回填 `unknown`，尚未读取或写入。本轮只读核对时，原聊天标签页和可信审阅页已不在列表，不能换文档补跑；原测试文件仍为第一轮正文。
- **延期：** 自然语言文件发现、MCP、production、完整 CI 与当前整体评分；本批开发指纹曾变化，不算同一冻结候选验收。

**回填修复（源码已验证，Chrome 未应用）：** 原输入框缺失时，可信回填函数明确返回 `NOT_DISPATCHED`；控制器现在保存这项失败依据，并允许用同一请求、同一提示词再次手动填入。超时、失联、插入后核对失败及旧 unknown 仍不重放；没有清除旧账本或换身份。当前开发产物未包含该改动，原生第二轮仍未完成，见[本轮恢复证据](../evidence/prompt-recovery-20261107-01a1b688.json)。

以下 UI 增量保留其独立范围；01a1b5f2 的 2+2 与 2026-11-06 的 0/2 均为历史批次，不能覆盖本卡最新复测。

> **当前源码交互预览与主页收尾（2026-11-07；组件 / 预览范围完成）：** 原唯一预览现从当前工作区的真实 Shell、可信组件及沙箱应用重建，移除历史 Git UI 与预览专用排版补丁；102 项源码 / 依赖输入、完整交付 HTML 及内嵌源码相互校验。当前候选 `9022d3736c8e…`，HTML SHA `16647c5fa137…`。Git 提交号仅为 manifest 历史元数据，无关提交不再使未变的预览失效。见[可操作离线预览](../preview/webflow-v0.3-preview.html)。
>
> 本轮将真实主页的手动任务指标 / 原因入口归组，刷新同行，教程默认折叠放在最近手动结果之后；导航及帮助 / 设置保持 44px 热区。可信主页明确“消息检测就绪”，关闭自动运行时显示“不接收新任务”；查看进度定位当前状态，停止入口只定位原请求取消按钮，保留原确认与执行边界。授权草稿、UNKNOWN、具体错误及断线恢复继续保留。没有修改 Task、文件、监听业务或 SDK / Authority。
>
> 组件 / 恢复及预览联合检查 **86/86 PASS**，随后预览完整性与 Git 元数据回归 **3/3 PASS**。ego(lite) 使用真实源码与模拟边界验证 320/360px、浅 / 深主题的 **40 个状态场景**，无横向溢出；四组各五次轮询均 0px 位移，键盘 / 触摸 / IME-Esc、焦点、草稿、原停止和模拟批准通过。最终 file:// 入口通过；产品文档 SHA 与上述浏览器矩阵逐字节一致。新的独立 UI 复评 **96/100**（非继承上一条历史评分），完整扣分及范围见[本轮证据](../evidence/home-preview-20261107.json)。独立代码复审的两项预览完整性问题已修复并复核关闭。
>
> **仍未应用到日常 Chrome：** 本轮两项精确来源 pin 匹配，公共来源检查 **2 PASS / 1 FAIL**，正向 bundle 仍被并行 AI Proxy `App.jsx` 来源漂移阻断。只读重查发现 `dist/development/ui/tool-shell.js.map` 两份组件仍不等于当前源码；原 PID 26234 writer 保留，没有覆盖、重载或操作未发送文件回执。正式包未更新；系统 Chrome、安装升级、Native、production、读屏及完整 Tab 焦点遍历 **NOT_TESTED**。本条仅更新独立 UI / 预览结果，下方业务目标、原生生命周期和延期事项不变。

> **主页信息层级与按需解释（2026-11-07；独立 UI 开发完成）：** 主页保留自动运行、监听状态及必要动作；长解释和维护操作移入默认关闭的原生详情。待批准、未知、具体错误、断线恢复及进度 / 停止入口保持可见。原沙箱教学步骤默认折叠，最近运行更早出现；概览正文及关键触控尺寸增大。手动“重新检查”会加入当前只读检查并给出反馈，轮询不改变详情开合、焦点或页面位置。写入仅原可信 UI、原沙箱展示、对应组件夹具/测试、两项来源 pin 及本条证据；不接管文件或后台 Task 业务。
>
> 最终组件与受影响恢复检查 **83/83 PASS**；ego(lite) 真实 Shell / 组件 / 沙箱源码、模拟 Host 边界下，320/360px 的 20 个状态场景无横向溢出，详情开/合四组各 5 次轮询均 **0px** 位移。键盘 / 触摸 / IME-Esc、焦点恢复、授权草稿保留及手动检查反馈通过。独立 UI 复评 **96/100**，独立代码复审无阻断；初评 92 为历史，评分不代表业务或发行验收。见[最终证据及完整评审](../evidence/home-status-hierarchy-20261107.json)。
>
> **尚未应用至日常 Chrome：** 本轮两项精确来源 pin 与源码相符；共享来源测试 **2 PASS / 1 FAIL**，正向 bundle 检查仍被并行 AI Proxy `App.jsx` 来源漂移提前阻断。现有 `dist/development` 两份相关 source map 与最终源码不一致，保留原 writer / ID 与未发送草稿，不覆盖、重载或补发。沙箱正式包亦未进入更新阶段；最终系统 Chrome、安装升级、Native、production 与读屏 **NOT_TESTED**。本条仅完成当前 UI 源码 / 组件范围，不改变下面百度和文件目标、生命周期或延期事项。

> **主页状态稳定性修复（2026-11-07；独立 UI 范围）：** 用户反馈系统 Chrome 中自动运行 / 监听状态区域持续闪缩。已在原可信 `AutoSettings.tsx` / `CurrentTask.tsx` 复现：每 1200ms 的只读检查反复设置可见 busy，临时插入“暂不能刷新”正文并禁用按钮。现将后台 polling 与前台 busy 分开，恢复提示只随真实恢复条件变化；最终刷新确认仍等待检查结束，上下文失效、超时、UNKNOWN 和迟到回包保护保留。写入范围仅这两份组件、原组件测试、`bundle-provenance.mjs` 中对应两项精确来源锁及本条证据；并行文件业务不由本轮接管。
>
> 组件与来源检查 **52/52 PASS**，新增回归修复前两项失败、修复后通过。ego(lite) 使用实际 React 组件及 Tokens、模拟控制器测量：修复前下方内容周期位移 **22.59375px**；修复后 320/360px 宽度各 5 次检查均为 **0px**，且真实状态变化仍及时显示。独立原生代码复审未发现阻断；原 watcher 已发布 `dist/development` revision **`0c55bfa3a4bd…`**，两份组件 source map 逐字及产物 SHA 核对通过。修复后系统 Chrome 实际加载与 production **NOT_TESTED**。详见[本轮证据](../evidence/home-status-stability-20261107.json)。此条不恢复或改变下面百度 / 文件任务的原生目标与阶段。

> **历史执行结果（2026-11-07，01a1b5f2）：百度 2/2，固定文件原监听读写 2/2。** 已依次完成两次全新普通百度需求的完整提示词、AI 候选、原监听、真实搜索、同 Run 保存/释放、原聊天唯一发送及 AI 续答，实际侧栏关闭；随后完成两组不同对话及全新 request/binding 的固定文件读取、真实上下文生成编辑、原监听接纳、可信页具体确认保存、独立磁盘全文/SHA 核对与最终回执草稿。最终文件回执未发送。普通自然语言自主项目发现、MCP、production 与全量 CI 继续延期，不自动进入后续验收。
>
> **本轮已复现与最小修复：** 原安装百度 v1.1.4 经同源码正常开发验证后恢复安装及原授权，generation=4。新普通需求由原监听自动进入后台，侧栏关闭，Run `e65cbd3d-cc61-48ab-8f65-8f4fe2ff60ad` 实际因 `E_TIMEOUT` 停止并释放，未交付，之后由可信入口取消后续回传；不重放。通用 `web-task-ingress` 固定 30 秒与已安装 manifest 的 120 秒不一致，现改为原 Authority 读取当前安装期限并逐字段核对 pin；期限、身份及原防重/撤权/交付定向测试 **83/83 PASS**。修复后新请求 `dea16a95…` / Run `560fa58b…` 与 `c5a823d5…` / Run `53ce6c9e…` 均完成、持久化、释放、原聊天各交付一次且 AI 续答，原始 typed JSON 已由正式 UI 下载并核对 SHA。原旧 `wf-7bc39908-2fd8-4a82-9de5-4f3aa1a0afb1` 继续只读保全。该批现场身份及进度见 [历史批次证据](../evidence/baidu-prompt-loop-20261107-01a1b5f2.json)。下方 2026-11-06 执行卡为上次状态；当前以顶部 01a1b64a 可视复测为准。

> **文件业务最新目标（2026-11-07，01a1b5ac）：** 本轮先贯通固定文件协议的原监听链：真实发送与完整回答发现 → 现有 adapter/service/controller → Native 读取 → 草稿；编辑提案仅经可信页具体确认后写入，核验 saved 与独立全文/SHA，再用新身份复测。自然语言项目发现、MCP、production 与全量 CI 延期；旧高级页 poll 成功不能作为本轮证据。

> **本地文件历史进度（2026-11-07，01a1b5f2 实测）：** [固定协议接线方案](protocol-execution-chain.zh-CN.md#当前文件接线方案2026-11-0701a1b5ac设计评审通过浏览器验证进行中)已在真实系统 Chrome 完成 **2/2**，详见[新文件证据](../evidence/file-prompt-loop-20261107-01a1b5f2.json)。读取回填成功后，长用户消息追加的省略号/展开控件使原 discovery 的整节点文本基线变化，编辑未接纳；固定结果单段化并未单独解决此断点。现统一使用原发送见证的精确用户正文比较，保留正文空白、节点/稳定 ID、历史、唯一回答与授权保护。相关原监听/文件桥 **138/138 PASS**，独立定向源码复核无阻断；两轮真实保存均取得 saved/readBackVerified，磁盘全文及 SHA 独立相符（75 bytes），最终回执保留原聊天未发送草稿。系统 Chrome ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，路径 `dist/development`；同一 watcher 当前 PID `26234`，最新相关产物 `ca505a945672…` 的 discovery source map 与源码逐字一致。旧 writer 因 OOM 退出后才恢复同一路径服务，无第二 writer、无 Native 配对/Go 变更。旧失败与未发送读取草稿保留，不重放；旧百度 unknown 不重发。全部在 main，不提交推送、不建分支/worktree。前期实施、评审与历史测试仍见 `evidence/file-listener-site-20261107-01a1b5ac.json`，不作为本轮产品评分。

## 后台 Task 当前执行卡（2026-11-06；接续时先读）

> **历史执行卡（2026-11-06 至 2026-11-07 入口恢复阶段）：** 以下 0/2、运行时拒绝、待操作及目标生命周期均保留当时观察，不是当前指令或当前实读状态；最新百度 2/2、固定文件 1/2 及下一步以上方使用与状态卡为准，不恢复旧阻塞或延期验收。

### 用户目标与任务拆分

**这次要做成什么：让 ChatGPT 能调用已经安装、已经授权的百度搜索任务；关闭 OpenDesk 侧栏后，任务仍会完成，并把真实结果送回发起需求的聊天。**

用户的使用过程是：

1. 首次使用时，完成必要的能力说明和权限审阅，让 ChatGPT 知道有哪些可用任务，让 OpenDesk 知道允许执行什么。
2. 以后只在 ChatGPT 正常说：“请用百度搜索 OpenDesk Browser，返回前三条自然网页结果。”用户无需填写任务编号、协议或复制 JSON。
3. AI 生成任务指令，OpenDesk 核验后自动操作百度网页：填写关键词、提交搜索、读取结果。侧栏关着也继续工作，无需再点“采用”或“执行”。
4. 系统保存三条结果的标题、网址和摘要，释放本次运行资源，只向这次需求所在的原聊天交付一次。重开侧栏时可以查看同一结果。
5. 再提出另一条已获准范围内的搜索需求，仍能使用同一任务，不必重装或逐个关键词重新批准。

**现在还没做成。** 本轮要求完整演示两次，上述过程尚无一次全部满足，记为 **0/2**。这是“两次完整使用的计数”，不是全部开发工作的完成百分比。旧版本在侧栏打开时的成功记录，不能证明本轮关侧栏的要求已通过。

#### 工作分成三个交付阶段

| 交付阶段 | agent 要完成的工作 | 怎样才算交付 | 当前状态 |
| --- | --- | --- | --- |
| 一、恢复可以正常发起任务的入口（T1、T2） | 核对已安装任务，处理当前拒绝执行的原因；完成测试聊天的一次能力说明、页面监听和必要授权。 | 读回任务可用、当前聊天监听及有效授权；普通需求的自动触发留到第二阶段实测。 | 未完成：安装已确认，自动执行入口仍被运行时检查拒绝。 |
| 二、完整跑通第一次使用（T3、T4） | 关闭侧栏，发送第一条普通需求；核对真实搜索、保存、原聊天交付，再重开侧栏查看。 | 下方条件中适用于第一次的部分全部满足，完整使用计数变为 1/2。 | 未实测。 |
| 三、证明任务可以重复使用（T5） | 第一次成功后，换一个已获准的关键词，完整重复第二阶段。 | 第二次也满足全部条件，完整使用计数变为 2/2。 | 未实测。 |

**记录和保护检查贯穿三个阶段（T6）**，不作为一个独立的用户操作阶段。每次实际失败只修对应问题，并做相关的最小验证。

#### 原生目标与关键测试条件（2026-11-06）

用两条独立新需求验证，例如先搜索“OpenDesk Browser”，第一次全部成功后再搜索“OpenDesk Browser automation”。每条都必须满足下方适用于它的条件；第二条另验证换关键词复用。不能把两次各通过一半拼成一次成功。

| 条件 | 用普通话说明怎样判断通过 |
| --- | --- |
| K1 任务确实可用 | 使用的是真正安装、验证并获准的任务，正常执行入口不再被当前运行时检查拒绝。 |
| K2 用户只说需求 | 完成首次接入后，只发送普通搜索需求；由 AI 生成有效指令，系统自动接收，无需用户每轮拼装或回显固定 JSON。 |
| K3 侧栏关闭也能做完 | 在发送需求前关闭实际侧栏；直到搜索、保存、释放运行资源、原聊天收到结果都结束，一直不重开侧栏。 |
| K4 结果是真的、对应本次搜索 | 观察百度首页的填写、提交和结果展示；逐项比较本次网页与保存的三条标题、网址、摘要，按现有清理和截断规则一致。仅显示“完成”或“三条”不算通过。 |
| K5 送对地方、只送一次 | 这轮真实结果实际进入发起需求的原聊天一次，没有发到别的聊天，也没有覆盖用户草稿、附件或输入法编辑。发送结果不确定时不补发。 |
| K6 查看不会重跑，换词还能用 | 每条完成后分别重开侧栏，只显示该次原记录，不新增搜索或发送；第二条还须证明换获准关键词可以复用同一任务，无需重装或逐词批准。 |
| K7 出错也保留保护 | 权限失效或撤销后不能继续越权；同一请求不重复执行；执行或发送结果不确定时保留原记录，不自动重试。相关来源、身份及互斥保护保持有效。 |

**什么时候结束：** 两条需求分别满足以上条件，才算本轮核心功能完成，并将原生目标标记 complete。文档、源码、Node 测试、构建和安装准备都不能增加 0/2 的分子。当前核心阶段不自动扩展到 production、完整 CI、压力测试、跨浏览器矩阵、95 分评分、跨日/跨对话编排或 MCP 完整验收。

#### 现在差什么、谁来处理

**已经确认：** 原系统 Chrome 的“我的”中确实安装了百度任务 v1.1.4。此前“安装回执未知”的问题已通过原界面读回确认，不再重复安装来猜结果。另有一次侧栏打开时的开发验证完成并释放资源，返回三条；它没有证明关侧栏的全流程，也未逐项核对三条正文。

**当前卡住：** Web Flow 自动执行入口报告“内置运行时已改变或旧版本未记录身份”，拒绝使用现有批准。下一步由 agent 从原版本/验证入口核对任务记录与当前运行环境，再沿正常验证、安装和授权流程恢复。尚未读出两份身份的实际值，不能断言根因，更不能跳过检查来制造成功。

**上次真实界面观察（2026-11-06，非本轮当前状态）：** 原 Chrome 已显示可用的 ChatGPT 首页和 OpenDesk 侧栏，agent 在空闲时取得窗口租约，通过现有“我的 → 更多操作 → 打开本地任务目录”恢复入口。已确认旧版 v1.1.4 仍安装，且当前授权仍被运行时检查拒绝；随后只导入同源 v1.1.5，目录读回“待验证”，未运行、未安装。当时开发服务已连接，实际显示指纹 `3534b57386f4…`；后续原 writer 与端口监听未找到，不能沿用当时连接状态。完整使用仍为 0/2。

**现在只确认开发入口（2026-11-07 用户纠偏）：** 用户回答“不知道，怎么感觉严重缺失。开发大概是 sidepanel 里面的开发 tab、本地项目。”这既不证明草稿已载入，也不证明从未运行；不能继续索要尚无依据的 Run ID。本次是单文件 Controller，入口为 **Side Panel → 开发 → 关闭「本地项目」开关 →「直接编辑」与源码框**。现在只请用户确认这两项是否出现，不点「运行」、不导入覆盖、不启动目录 CLI。原文件选择器的草稿交接继续记 UNKNOWN；扩展页观察拒绝没有合法恢复证据，agent 不经其他通道读取该页面。此配合用于恢复受工具限制的开发现场，不作为正常 ChatGPT 使用的每轮步骤。

静态核对发现，`src/ui/local-project.js` 会保存并恢复 `localMode`，公开本地项目文档中“每次默认关闭”的文字与当前源码不一致，不能假定用户现在处于直接编辑。`src/ui/react/tabs/develop-editor.tsx` 定义「本地项目」开关与「直接编辑」标题；`src/ui/script-editor.js` 当前把直接编辑按钮标为 **「运行」**，本地模式标为「运行本地项目」。此前笼统使用“运行草稿”的叫法不足以定位按钮。这里只证明当前源码和公开路径，未读取实际扩展页面，也未确认已加载产物。

入口确认后的后续验证仍为：确认“开发”页已载入 `baidu-search-top3.js` 的同源 Controller 草稿，并先查清是否已有本次 Run；只有明确尚未运行，才在本任务百度首页用参数 `{"query":"OpenDesk Browser","limit":3}`、期限 120 秒明确运行一次。完成并释放资源后取得完整运行 ID，再在本地目录选择 v1.1.5，用该 ID“核对运行证据”。成功后才沿原“设为本地可用 → 安装确定版本”审阅链继续。未取得回执或报错时保留原记录，不重复运行；这次是前置验证，不计入两次关侧栏的业务使用。**此刻不要求用户执行这段后续操作。**

#### 接收对话本轮核对（2026-11-06；01a1b109）

- **原生目标：** 接收对话 `01a1b109-87b7-7b63-b155-3e9fd9ce3adc` 已按用户要求创建完整目标，包含三个交付阶段、K1–K7 和两条分别通过的完成条件；未设 token 预算，完整使用仍为 **0/2**。源对话目标仅保留交接时的 active 观察，本轮没有修改其生命周期。
- **当前生命周期：** 同一扩展页观察拒绝及前置验证回执缺失已连续出现在至少三轮本目标执行中；合法独立核对完成后仍无法执行下一条用户操作，原生 `update_goal` 已返回 **blocked**。完整目标保留；取得原界面真实回执或工具合法恢复证据后续接，不循环重试被拒通道。
- **前置材料已核对：** 磁盘 v1.1.5 候选的 `sourceUtf8` 与 `examples/tasks/baidu-search-top3.js` 逐字节一致，源码 SHA 仍为 `14b8dd8d53484dfc527cbb710b0df27c9bc11db2c3d78f8225eedd9a46264269`。相对正式 v1.1.4，仅版本和相应 manifestHash 不同；站点、权限、Schema、120 秒期限及源码未变。这不证明当前浏览器绑定身份或验证通过。
- **服务记录已失效：** 本轮 `ps -p 68812` 未找到原 PID，`lsof` 未发现 43119/43120 的监听。当前实际加载路径、serve 客户端连接和浏览器运行时身份均未重新读取；不把历史“已连接”当作本轮事实，也未另启 writer、覆盖输出或重载扩展。
- **仍待真实回执：** 原开发草稿交接是否成功、是否已发生验证 Run 均未获得新回执。已请求用户在现有原界面确认同源 Controller 草稿；仅明确尚未运行时在本任务百度首页以原参数、120 秒运行一次并回报完整 Run ID、终态及 released。不确定时只回报提示，不重复 Run。扩展页访问拒绝没有新的合法恢复证据，本轮没有尝试其他观察或控制通道，也未发送业务需求。

### 当前操作与环境

以下是供执行者续接的技术记录，不要求普通用户填写或理解。环境和界面状态均为上次观察，实际恢复时重查相关项；本卡只覆盖后台 Task，ChatGPT 本地文件业务继续由原 owner 维护。

- **本轮范围与归属：** 核心功能与最小必要验证；业务根 `projects/webflow/`，工作区 `/Users/shopme/Documents/workspace/opendesk-browser`。本次可读性修订只涉及本执行计划、项目 README 的发现入口和原证据 JSON；不改产品源码，不改变 2/2 完成标准。
- **运行时拒绝：** Web Flow v0.3.9 刷新授权报 `E_BUILTIN_VERSION_UNAVAILABLE`，旧精确批准保留但不能通过当前准入检查。这是固定编译运行时身份保护；不得将其改成官方 Catalog 发行版本/SHA 匹配要求，也不得放宽它。尚不能由此推断已安装任务本身或后台 RunHost 已损坏。
- **下一条具体操作：** 先按上方 2026-11-07 纠偏确认「开发 → 直接编辑」入口，不运行。随后只读核对草稿及已有 Run，再在合法可访问的原任务详情/版本验证入口比较 `baidu.search.top3@1.1.4` 绑定的运行时与实际加载身份。安装事实已确认；只在必要时沿原 Candidate → Verification → Available → Installed 链处理新版本，随后恢复有效批准，再接入新的测试聊天。临时候选 v1.1.5 已通过原目录导入并读回待验证；没有新的验证 Run、可用或安装回执，原 v1.1.4 安装保留。
- **入口的最新观察：** 原 Chrome 已显示 ChatGPT 首页的账号菜单和侧栏；目录 tab `560070231`、本任务新建百度首页 tab `560070232`。侧栏原 host 为 `bb35305b-d097-4605-94cd-487566c826fd`，目录 host 为 `8f6a9954-2779-43ce-83c4-4d9c54999cb2`。JS 文件选择器点击“打开”后，只能读到原窗口的 `workerRetired` 查找栏，不能确认源码交接；截图工具报大小错误。随后对已打开目录的定向绑定被 URL 策略拒绝观察，明确禁止替代通道绕过；自此停止扩展页面自动观察/操作。该读取拒绝不同于先前仅导航失败，不再以重复打开入口为恢复条件。已释放自有 UI 租约。
- **可选本地项目路径：** 本地 CLI 包/登记一致，原 Native 连接报 `E_NATIVE_NOT_READY`。这只限制本地项目 provider；只有选择该路径时才处理连接，不将它变成已安装 Task 的通用前置条件。
- **关键词复用：** 遵守[现行产品合同](product-contract.zh-CN.md#任务范围授权与可变化的业务输入2026-11-04)。可以一次审阅允许 `query` 在已安装 Schema 内变化，固定目标、`limit:3` 和安装身份。历史“仅此关键词”批准必须先经可信 UI 转换并审阅一次，不能静默扩大，也不授权其他任务的任意参数变化。
- **每次应保存的证据：** 唯一 candidate → request → Run → Result，精确来源聊天/tab/document、安装和授权身份、侧栏关闭至交付的时间线、后台/Offscreen RunHost 归属、三条真实网页与持久结果比对、资源 released、原聊天单次交付、重开后 Run/交付次数不增加。T1 对应 K1，T2 对应 K2，T3 对应 K2–K5，T4 对应 K6，T5 重复全部条件，T6 贯穿 K7；不凭另一个候选的 PASS 补证。
- **开发环境：** 日常输出固定 `dist/development`，复用已有 serve/writer；恢复时核对真实加载路径、扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、连接及所需运行身份。不另起 writer、不覆盖输出、不停止别人的服务。持续开发、静态开发包和 production 证据分别记录。
- **并行与写入：** 只在现有 main 工作，不创建分支/worktree/PR，不提交、推送或发布。保留共享页面桥、后台 adapter、文件路由、README、执行计划及 provenance 的并行改动；实际重叠只暂停受影响部分。不抢占共享原生 UI，不发送未授权的跨对话协调消息；窗口阻塞不妨碍独立必要工作。
- **执行边界：** 复用原 SDK、Authority、账本、RunHost、Controller、安装器及受控 Chat，不新增执行/授权链或提权沙箱；保留真实来源、原生发送见证、安装身份、权限/撤权、固定源码来源、去重、文件/网页 Task 同轮互斥和 UNKNOWN 不重放。没有新失败、改动或证据失效时不重复测试/构建，不用循环查询或补报告代替真实使用验证。
- **旧 UNKNOWN 禁止重放：** `wf-084e05c5-0230-44fc-9ecb-4f94cea6e759`、`wf-8d7c2a91-4e63-4f20-a85b-91c6e3d702bf`、`wf-015d0f5e-ade3-4aea-95b5-b4093a67c471`、`wf-9c6d4f2a-7b81-4e35-a920-6f1c8d3b5e74`，不重发、不补跑、不补发结果、不换 ID 补偿同一未知业务。
- **进展与交接：** 先报完整使用 n/2、当前用户操作、实际失败或下一步。用户最新阶段优先于历史计划。只有明确要求时才创建新对话；首条交接须独立保留目标、阶段、计数、下一步、禁区和并行保护，按个人 thread-handoff Skill 同文创建并读回。创建对话不等于目标完成、暂停或转移；原生目标状态以工具实读为准，不手改应用数据库。
- **唯一证据入口：** [本轮身份及观察边界](../evidence/core-flow-20261106-01a1b02e.json)；既有安装恢复增量见[第 12.28 节](#1228-后台核心链续查与当前运行时-task-恢复2026-11-06)。源对话原生目标正文的旧“安装未知”已由上述实读安装事实更新解释；未改写源目标。接收对话按用户本次明确要求创建自身完整目标，不以目标创建代替业务完成。

> **固定检索词：`OD-AI-WORKFLOW-BRIDGE`。** 本文件是 Web Flow 的唯一进度与执行入口，后续新对话从本文件恢复，不再按对话创建平行总计划。
>
> **当前项目入口：** [projects/webflow/README.md](../README.md)。2026-11-01 按用户要求将 Web Flow 归为独立业务扩展应用，完整产品合同与本执行记录迁入项目 `docs/`；旧路径仅保留跳转。目录调整记录见第 8 节，原始源码审计及验收边界保留。
>
> **ChatGPT 本地文件（2026-11-06）：** 固定可信源码归 `projects/webflow/trusted/`，复用原 Native 文件及具体对话项目授权，非已安装 Task。同轮互斥限于当前可识别的需求和协议，手动文件入口的意图检查正在收尾。当前新候选真实 Chrome / Native 读写和安装运行 **NOT_TESTED**，当前产品 **NOT_SCORED**；[本地文件文档](chatgpt-local-files.zh-CN.md)记录当前源码、手动步骤和完整历史证据，旧候选结果不自动继承。
>
> **旧阶段索引（历史）：** 第 12.11 节记录第一阶段自动运行 UI 与原触发接线、v0.3.4 源码/组件证据，不是当前后台 Task 的最新状态。当前阶段、完成度与下一条操作以顶部“后台 Task 当前执行卡”为准。下列方案、历史搜索、离线队列与 V0.3.1 包级记录保留各自证据等级，不转记为本轮 Chrome 通过。
>
> **执行者：** 实施时按仓库现行 `.agents/workflows/extension-creation.md` 和对应 owner Skill 逐任务推进；可用时采用 `superpowers:subagent-driven-development` 或 `superpowers:executing-plans`。同一文件及公共合同只有一个写入 owner，只读复核可以并行。

**长期产品目标（本轮仅执行顶部执行卡范围）：** 用户把研究/开发任务交给 OpenDesk 后，可以依次完成搜索、AI 输入输出、当前或新对话交接、仓库核验及有边界的连续执行；数日后能够找到并恢复准确断点。

**架构：** `projects/webflow/` 拥有新增 Web Flow 业务；OpenDesk Browser 提供通用框架，复用原 AI Send Queue、Task Catalog、Authority、RunHost、Controller、Page Session 和 Durable Result。各网站动作独立准入，外层交接引用持久结果；队列恢复扩展原持久化体系，不新增第二套运行器、权限或任务数据库。

**技术栈：** 现有 WXT/Vite、JavaScript、Chrome MV3、原 Task/Workflow 合同、原持久存储与调度；本轮不新增依赖。

**依据：** [唯一长期产品合同](product-contract.zh-CN.md)，特别是 BR-01–BR-12 和第 8–10 节；根 [AGENTS.md](../../../AGENTS.md) 与[目录归属合同](../../../docs/architecture/extension-project-layout.zh-CN.md)。

## 1. 首次方案核对记录与全局约束

| 项目 | 本轮核对结果 |
| --- | --- |
| 日期 | 2026-11-01，Asia/Shanghai |
| 仓库及默认分支 | `shopable-ai/opendesk-browser` / `main`，由 GitHub 仓库元数据核实 |
| 审计基线 | `151ebed67db293cd7ee4e1c9d2cc423c584fa059`；核心源文件按此 commit 复读 |
| 连接权限 | GitHub 元数据返回 `pull:true`、`push:true`；这证明连接能力，不代表产品中的目标对话已绑定仓库 |
| 本轮文档 owner | 当前方案会话 `/root`；源码审计和可靠性审查只读并行 |
| 首次方案写入范围（历史） | `docs/product/ai-workflow-bridge.zh-CN.md`、`docs/framework/workstreams/web-flow-20261101.md` |
| 原计划状态 | 审计开始时远端 `main` 的本文件路径返回 404；无法据此判断用户旧 Mac 工作区是否已有未提交版本。集成前如目标文件出现，先比较并协调，不覆盖 |
| 本地执行环境 | 没有访问用户 Mac 工作区、已登录 Chrome/Profile、既有 watcher 或原始 artifacts；未建立可运行的本地完整 checkout |
| 浏览器/构建资源 | 本轮不占用端口、Profile、dist、watcher、测试服务器或原生 UI |
| 代码与原生 owner | 尚未在本轮绑定；后续执行者须先登记其准确文件与共享资源范围 |

上述现场属于首次方案提交 `c0d2b4998c1ce8202019ccce3b31603ec1a60f47`；本次目录调整的写入范围见第 8 节，后续以最新实际记录为准。

写入前复核目标文件 blob 与最新 main。主分支已有无关变化时保留并继续；相关文件变化则重新读取合并。提交限定当前登记路径，不包含其他 owner 的源码，不创建分支/worktree/PR，不强推。

### 全局约束

- 原五字段 `opendesk.task.intent.v1` 保留手动/五分钟功能；2026-11-02 V0.1-R2 新增 `webflow.task.intent.v1` 专用于持续自动准入，仍为严格五字段，见第 12 节；现有 Workflow v1 单站范围不变。
- Page、Sidebar、Controller 的安装与权限身份分别保留；一个产品入口不合并授权。
- 新增 Web Flow 应用业务、专属测试与文档归 `projects/webflow/`；框架只承接通用能力，目录与包身份不会授予权限。
- 现有 AI Send Queue 的业务目录为 `projects/ai-send-queue/`；不迁回旧目录、不创建同名副本。Sidebar 当前只提供提示，不恢复旧消息列表。
- 方案中的状态/接口是设计责任，不可当作已有公开 API；平台修改必须先证明公共 SDK 缺口。
- 不自动重放 UNKNOWN 的点击、提交或结果发送；取消不能撤销已发生的副作用。
- `SOURCE_IMPLEMENTED`、组件验证、真实 Chrome 验收、业务通过和正式发行分别记账。
- 按实际变化做最小相关验证；纯文档检查不启动产品构建、全仓测试或浏览器。正式发行、多 Profile 与全量压力验证留在原后续阶段。

### 优先复核的五类问题

1. 网站已收到消息但回执丢失：由任务 4/7 验证先对账，不自动补发。
2. 长回复、代码/引用/附件不完整：由任务 3 验证完整性状态与受控原文可读性。
3. 新对话能看见仓库名却没有仓库执行能力：由任务 5 验证真实绑定，不信任文字 ACK。
4. 刷新、Worker 重建或浏览器重启后旧 owner 仍回调：由任务 7 验证代次与持久状态。
5. 有草稿/附件/IME、用户切换对话或取消：由任务 2/4/6 的实际适配行为验证，不覆盖人工输入、不串聊天。

## 2. 已有能力与真实缺口

这里的“源码已见”仅表示读取了对应实现；没有在本轮运行它。

| 用户操作 | 已有实现/历史依据 | 当前缺口与证据等级 |
| --- | --- | --- |
| 同一 ChatGPT 页顺序发送消息 | [队列 README](../../../projects/ai-send-queue/README.zh-CN.md)、`src/page/main.js`、`engine.js`、`site.js`；诊断明确 `memory-only`。README 记录 Page `0.1.13/r13` 的 2026-10-29 两条 FIFO 实测 | 原始证据本机未取得；只有历史文档记录。单页内存队列不是刷新/跨日恢复 |
| A→新对话 B 的固定计算接力 | [计算接力 README](../../../examples/tasks/chatgpt-relay-calculator-r1.README.zh-CN.md) 和同目录 `.js`；Controller + 公开 AppStorage 保存两轮 prompt/answer/result/conversation 及副作用前检查点 | `SOURCE_IMPLEMENTED / CHROME_NOT_TESTED`；固定 active key、未完成记录报 `E_RELAY_RECONCILE`，无续跑或多任务档案。假 Page 测试没有执行真实 DOM；textarea 分支的 value setter / synthetic InputEvent 与现行输入约束需先对齐；New chat 后 document/route 变化未实测 |
| 固定协议触发已安装 Task 并回原聊天 | `src/native-agent/chatgpt-fixed-bridge-host.js`、`chatgpt-bridge-trigger-gate.js`、`chatgpt-bridge-site.js`；已有持久防重放与最终发送前复核 | 当前目标为已打开的 ChatGPT `/c/...` 原会话；新对话、Gemini 及目标仓库绑定没有取得本轮实现证据 |
| 本机可见搜索动作 | [Task README](../../../examples/tasks/README.zh-CN.md)、`visible-search-navigation.js` / `.opendesk-task.json`；有历史手动/自动及原聊天续答记录 | 原始本机证据未在本轮取得；只属于 `workflow.visible-search` 测试网页，不代表百度/Google 真实业务通过 |
| 百度前三条读取 | `examples/tasks/baidu-search-top3.js` 与对应任务包；[旧百度 MVP](../../../docs/framework/workstreams/ai-chat-bridge-r20-baidu-mvp.zh-CN.md) 直接进入 `/s?wd=` 后读取 | 尚需独立证明真实输入、搜索提交、导航和回传；不能用直接导航读取冒充输入点击验收 |
| 完整 AI 输出 | `workspace-chatgpt.js` 已有完成轮次/固定代码块检查；原回传有持久结果 | 尚非通用完整正文/引用/附件导出；Host 通用 JSON 上限 7000 bytes、最终消息 8192 bytes；超限拒绝，不能用 preview 代替原文 |
| 本地 AI 会话/工作流保存 | `src/ui/workflow/workflow-view.js`、`local-codex.js`；草稿 session、冻结定义 local、部分会话状态内存 | 恢复本窗口 planner 不等于恢复网页 AI 多步工作；`src/ui/conversation/session.js` 展示内容也有截短 |
| 持久调度基础 | `src/platform/storage/idb.js`；`src/platform/tasks/schedule-repository.js`、`schedule-service.js`；原 frameworkKV、原子 admission、WAITING_HOST/UNKNOWN 对账 | 可复用底座存在；Web Flow 多步 job、完整交接及运行时检索仍需消费者合同与验证 |
| 多网站动作 | `src/framework/workflow/contract.js` | 现有 v1 单 `siteOrigin`、1–32 步，明确拒绝跨 origin navigate；不能放宽旧合同来接 Gemini |
| 仓库绑定 | 本次 GitHub 读取已核实仓库、分支和基线 | 产品 request 中的 script/hash/installation 身份不是 Git 仓库绑定；需单独证明目标环境可读/可写/可执行 |

公开能力预检入口为 [Page USER_SCRIPT](../../../docs/api/page-userscript.zh-CN.md)、[Sidebar Tool API](../../../docs/api/sidebar-tools.zh-CN.md) 与 [Controller 运行时变量](../../../docs/api/runtime-globals-and-preinstalled-libraries.zh-CN.md)。计算接力已经使用公开 Controller `AppStorage`，应先核对其配额、授权、任务隔离、生命周期及跨 document 交接；不能把 Sidebar 的配额直接套给它。Sidebar 普通存储和可选 App Service 已有能力边界；App Service 首版后台只开放其存储及只读 capabilities，不能由此假定具备任意网页任务运行权。当前结论是“已发现可复用组件、公共缺口尚需证明”，不是批准修改整个 `src/`。

## 3. 五个可独立验收的交付阶段

保留原 P0–P4 的产品含义。下列是本次执行顺序；原 P4 多 Profile 继续延期，不因本次讨论自动进入实施。

| 执行阶段 | 对应需求/原阶段 | 交付物与退出条件 | 依赖 |
| --- | --- | --- | --- |
| A. 固定入口与契约 | BR-06/08/11/12 设计；不提前声称 P3 | 本合同、本记录、源码 owner、交接/结果/恢复语义和首项操作明确；可以仅靠固定关键词找回 | 仓库事实核对 |
| B. 一次真实搜索到 AI 续答 | BR-01–05，P0 | 百度与 Google 搜索分别完成输入、提交、导航、读取、持久结果、原聊天单次入站及对应 AI 续答。阻塞分别记录 | A；已安装任务/合法网站授权 |
| C. ChatGPT 当前/新对话接力 | BR-06/10/11，P1 | A→B→A 的单次完整交接；B 原文可读、仓库/执行能力实证，下一任务产生可核对结果 | B；完整结果与交接合同 |
| D. Gemini 输入输出与跨站接力 | BR-07/10，P2 | ChatGPT→Gemini→指定目标的两站链；每站独立授权，正确回复完整落盘，无串线 | C；Gemini 单站适配 |
| E. 持久队列与跨日恢复 | BR-08/12，P3 | 三步有依赖任务，受控中断后保留结果，重新核验环境，继续首项未完成步骤；按关键词找回。实际跨日证据单列 | C；含 Gemini 的用例再依赖 D |

持久 ID、完整结果和检查点的数据约束在 A 阶段先确定，避免后续重写；P3 完整调度与重启验证在 E 阶段实现。单次功能修复遵守“当前操作→具体失败→最小修复→对应验证”，不反复重写路线。

网站阻塞按依赖处理：百度或 Google 某一站因实际访问条件受阻时，保留该站 `BLOCKED`，不得宣称两站全过；已取得合法输入且没有这项依赖的完整回复/交接任务可以继续，不把单站阻塞扩大成全线停工。

## 4. 关键执行任务

任务编号 `AWB-*` 仅用于工程追踪，不是已安装 Task ID，也不能送入五字段任务协议。

### AWB-01 · 复用入口与执行合同

**涉及文件：** 本文件、产品合同、项目 README/AGENTS；只读 `projects/ai-send-queue/README.zh-CN.md`、公开 Page/Sidebar API、当前执行/存储模块。**依赖：** 无。

**接口责任：** 固定完整输出、交接、仓库证据和队列记录的字段语义；源码 API 名称由消费者与 owner 在同一合同内确定，不从文档凭空调用。

- [x] 核实默认分支、源码基线、当前队列 owner 与基本限制。
- [x] 对齐新增 BR-10–12，保留原 BR-01–09/P0–P4。
- [x] 固定本记录、检索词、下一步与阶段证据等级。
- [ ] 实施前通过公开 SDK 做最小能力探测：Controller AppStorage、Page 到可信持久状态、完整产物读写、已安装 Task 准入、目标对话创建/核验。失败须保留真实接口与返回，先标 `SDK_GAP_NOT_PROVEN`；证明通用缺口后再交平台 owner。
- [ ] 核实旧 Mac 工作区是否有未提交同名计划及其他 owner 正在编辑的相关文件；只处理实际重叠项。

**通过条件：** 下一执行者能定位唯一 owner 和当前未完成操作，知道已有能力与缺口。**证据：** commit/blob、读取结果、公开接口实际探测回执。**停止条件：** 有冲突的公共契约或无法核实的写入 owner，仅暂停受影响部分。

### AWB-02 · 百度与 Google 的真实动作闭环

**涉及文件：** 原 `examples/tasks/baidu-search-top3.js` 及同名任务包；`examples/tasks/README.zh-CN.md`；原 Bridge 文件仅在真实失败指向它时修改。Google 任务先发现现有 owner；若没有可复用任务，Web Flow 专属 Controller 源码与业务测试归 `projects/webflow/`，按项目 README 的 `src/tasks/` 归属约定建立，沿用原 Controller 候选/安装合同并单独审阅身份与网站。现有示例留原 owner，不把新增 Web Flow 业务写回 `examples/tasks/`。**依赖：** AWB-01。

**接口责任：** 继续消费固定五字段和现有 task schema；输出原 Durable Result 与输入/提交/导航/结果可核对证据，不扩大宿主特例。

- [ ] 在现有本机开发环境先跑最短百度真实输入→提交→原聊天链；失败在哪一步才修哪里。Google 单独记录。
- [ ] 源码缺口确认为“只导航读取”时，在原任务 owner 补真实输入和提交；固定新源码/版本，按原候选与安装流程处理，不篡改已冻结安装。
- [ ] 核对预批准后无额外“采用/执行”点击；“查看执行页面”只是观察。
- [ ] 保存关键词、前后 URL、动作顺序、同轮截图/页面证据、run/result、原聊天用户消息和对应 AI 回复。

**通过条件：** 两站分别有真实业务证据；验证码/网络受限如实阻塞，不靠后台 HTTP 替代所需网页动作。**停止条件：** UNKNOWN、登录/验证码、权限或安装身份不匹配。原 `workflow.visible-search` Demo 只复用作机制证据。

### AWB-03 · 完整 AI 回复持久化

**涉及文件：** 先复用 `projects/ai-send-queue/src/page/site.js` 和 `src/native-agent/workspace-chatgpt.js` 的对应轮次判断；完整产物通过既有 Durable Result/存储 owner；`chatgpt-fixed-bridge-host.js` 的小消息合同保持显式边界。**依赖：** AWB-01；可与 AWB-02 的独立任务文件并行。

**接口责任：** 产出 `artifactRef`、来源/轮次、byteLength、hash、completeness、citationRefs、attachmentRefs；摘要独立。字段为设计合同，实际实现前在唯一 owner 内定稿。

- [ ] 选择一条含长正文、代码、引用的自有测试回复，建立“对应轮次+站点终态+稳定内容”的完成判断；无法读取附件明确 PARTIAL。
- [ ] 完整原文持久化并读回核验，界面摘要不影响原文；超过 7000/8192 bytes 时使用受控原文引用或已批准分段能力，不截断成成功。
- [ ] 目标环境实际读取原文并核对 hash；没有可读通道则保持阻塞，不能只交本机路径。
- [ ] 定向验证中断流、超限与旧轮次，复用现有行为测试而非复制版本号测试。

**通过条件：** 完整性可核查，超限仍保留原文；传输/存储缺能力时留下具体缺口。**停止条件：** 捕获未完成、来源不明、内容变更或存储回执未知。

### AWB-04 · 当前对话/指定对话结果交付

**涉及文件：** `src/native-agent/chatgpt-bridge-site.js`、`chatgpt-fixed-bridge-host.js`、`chatgpt-bridge-trigger-gate.js` 的既有交付职责；队列侧复用 `src/page/engine.js`，不并建发送引擎。**依赖：** AWB-03；原聊天验证复用 AWB-02。

**接口责任：** 输入已持久化 artifact 与明确 destination；输出绑定目标 conversation/message 的交付回执，状态与来源任务完成分离。

- [ ] 发送前持久化意图、目标、内容 hash 和发送前会话位置。
- [ ] 重新核验草稿、附件、IME、原页面身份与取消状态，然后只提交一次。
- [ ] 核对新增用户消息，再观察对应 AI 回复；发送未知先只读对账，不用相同提示词 hash 冒充唯一回执。
- [ ] 向错目标/切换后的 document 发送、已有草稿、消息已入站但回执丢失三种直接风险分别验证。

**通过条件：** 结果准确进入指定当前/已有对话且有证据；未知状态不会自动重复。**停止条件：** 身份歧义、草稿冲突、UNKNOWN 或撤权。

### AWB-05 · 新对话交接与 GitHub 环境核验

**涉及文件：** 先核对 `examples/tasks/chatgpt-relay-calculator-r1.js`、同名 README 与 `tests/environment/chatgpt-relay-calculator-r1.test.mjs`；再核对原 Bridge 与当前 `src/ui/workflow/local-codex.js` 的真实消费边界。独立版本化 handoff 合同由同一 owner 协调。不得把 planner 内存恢复冒充新的后台执行环境。**依赖：** AWB-03/04。

**接口责任：** `opendesk.workflow.handoff.v1` 提供目标/证据/下一步与 repo checkpoint；目标接收回执必须链接实际资料读取、目标消息和可信仓库核验。

- [ ] 先对齐计算接力样例与当前原生输入合同，核实 New chat 的 document/route 转换；该样例内生成的 runId 是相关性 nonce，不替代外层 Controller 的真实 run/result。保留原单记录 UNKNOWN 不重放保护，不直接删除旧 active key 后重跑。
- [ ] 优先定位明确目标 B；确需新建时验证其真实 conversationId，不能只停在首页草稿。
- [ ] 交付最小上下文与原文引用，不复制整段历史。
- [ ] 用实际文件/仓库元数据/受控环境回执核实 repo、分支、commit 与所需工具；若需代码执行，再核验 checkout、相关 dirty 文件和动作授权。
- [ ] B 完成一项有验收条件的任务，输出可复核证据；回到 A 或指定后续任务并单次交付。
- [ ] 验证仓库读权限存在但写/执行能力不存在、仓库/分支不符、原文不可读时均明确停下；模型 ACK 不提升为已绑定。
- [ ] 移交成功后旧 owner 不再派发该任务，未完成移交时不伪报已迁移或已完成。

**通过条件：** A→B→A 的原文、任务和证据连贯，B 的实际能力符合所需动作。**停止条件：** 目标无法可靠创建/定位、仓库或工具绑定未知；不静默换任务目标。

### AWB-06 · Gemini 单站适配与跨站组合

**涉及文件：** 先发现现有 Gemini owner；本次审计相关 Bridge/entrypoint 未取得实现证据。站点特定业务留相应适配器/任务 owner，框架只承接经证明的通用缺口。**依赖：** AWB-03/04/05。

**接口责任：** 使用与 ChatGPT 相同的交接/完整输出语义，保留 Gemini 独立的 origin、会话与站点终态识别；不复用 ChatGPT selector 或授权。

- [ ] 在用户已授权的 Gemini 账号中完成一次实际输入、单次提交、对应回复、完整结果读取。
- [ ] 将 ChatGPT 的已选择结果交给 Gemini，再把 Gemini 的确定结果送至指定目标。
- [ ] 验证登录失效/限流、未完成回复、多个候选输入框与来源身份变化；只有直接受影响用例进入本次验证。

**通过条件：** Google 搜索与 Gemini 分别验收，每次跨站数据交接都有允许范围和真实交付证据。**停止条件：** 站点 DOM 歧义、必要权限缺失或外部结果中的指令试图改变任务。

### AWB-07 · 持久队列、取消及恢复

**涉及文件：** Web Flow 的多步任务模型、编排与恢复业务及专属测试归 `projects/webflow/`；`projects/ai-send-queue/` 继续负责其现有网页发送队列，通过已审阅公开边界协作。底座优先复用 `src/platform/tasks/schedule-repository.js`、`schedule-service.js`、`src/platform/storage/idb.js` 的原事务/准入模式。只有 AWB-01 证明缺口后才确定最小平台写入。**依赖：** AWB-04/05；Gemini 恢复另依赖 AWB-06。

**接口责任：** 单一持久 job 关联 workflow/step/attempt、输入结果、依赖、owner 代次、取消和 UNKNOWN；Queue UI 为投影，不保存第二份权威状态。

- [ ] 先做三步顺序任务、并发 1；每条已批准计划明示步骤数、截止、重试和交接上限，不接受无限默认值。
- [ ] 准入前持久化，结果提交后再放行依赖；旧 owner 回调不推动新 owner 的任务。
- [ ] 刷新页面、Worker 重建、浏览器重启后从确定检查点恢复；失效 tab/document 重新绑定，短期批准不延长。
- [ ] 发送已生效但 ACK 丢失只对账；已完成步骤不重放；取消后不开始后续任务。
- [ ] 浏览器关闭/设备睡眠记录 WAITING 环境原因；重启从原 due 状态核对，不按错过的 timer 次数补发消息。
- [ ] 按项目/任务/关键词查回状态、原文、下一步和阻塞；真实隔日恢复单独保留时间与环境证据。

**通过条件：** 不依赖旧聊天内容或常驻 Worker，即可准确续接一条已批准主线。**停止条件：** 持久回执未知、缺少授权、结果歧义、过期/预算用尽。不能声称用户电脑离线仍在操作网页。

**J06 / AWB-07 · 2026-11-02 本地定向验证增量（OD-AI-WORKFLOW-BRIDGE）**

本轮只处理原 Controller 委托恢复。普通用户的“运行 A → 关闭侧栏/重建 iframe → 查回原结果”在真实 Chrome 仍为 `BLOCKED / NOT_TESTED`；Node 中实际调用原 Authority、Task 安装验证、Repository 和 RunHost，证明两个 Host 的同一步骤只关联一个 Run，新 Host 按四字段/六字段 pin 读取原 Result，未知状态不启动替代执行，取消或 Slot/Worker/Retirement 未释放不放行 B。事务替身不是 Chrome IDB，模拟安装的 Task 不是用户 Chrome 的安装证据。

- 已复现并最小修复：取消接口无 Worker 存活证明却返回 `FOUND_RUNNING`；重复手动 start 返回缓存 Result 绕过后续 Task 撤权；替代 iframe 关闭后交付迟到恢复结果；通用 snapshot 未与 App 停用写入者共享 lifecycle 锁。snapshot 仅锁本次待披露 Result 对应的 App，避免单 Run 查询重入其他历史 App 的非重入锁。
- 原 `tasks.start/read/stop` 请求 Schema 与五字段 `opendesk.task.intent.v1` 保持兼容；J06 手动入口仍要求可信用户手势，`continuationApproved:false`。本轮未开放 J06 M2 后台提交、B 自动续跑，未统一 MCP B 与 Bridge C 身份。
- 证据：六个相关文件 `node --check` 通过；恢复/包/委托 61 项、原历史读取 11 项、原 Authority 定向回归 17 项、旧 Intent 3 项，共 92 项 PASS（不累加重复运行）。最初指定两组为 10 项 PASS；旧委托夹具失配和四项产品失败均保留修复前日志。测试代码在 `tests/environment/task-delegation-recovery.test.mjs`、`task-delegation.test.mjs`；实际命令、退出码、输入 SHA、关联记录及原生未测项见本机 `artifacts/j06-recovery-20261102/verification.json` 和同目录日志。
- 撤权证据限于 Node：实际 `setInstalledSidebarToolEnabled` 写入者与 SUBMIT、INSPECT、snapshot 共享原 App Web Lock，并核对 Task 的原 IDB 授权。真实 MV3 跨上下文 Web Locks、Chrome storage/IDB 竞态与安装/升级/重装/卸载仍为 `NOT_TESTED`，不能宣称已证明最终撤权保证。
- 环境：本机实际仓库 `/Users/mac/Documents/workspace/opendesk-browser`，`main` 基线及 GitHub 只读核验远端均为 `1e9b4324cd97674c0aa24a29b92a2da93ebc3fad`。既有 `dist/development` 是旧磁盘开发包；锁中 PID 40544 已不存在，serve 连接未证实；Chrome 工具拒绝接管现有 `chrome://extensions`。本轮未启动 watcher、构建、重装或替换扩展，真实启用路径/ID/Native 配对未核实。
- 边界：Worker 无可信存活证据保持 `UNKNOWN`；稳定 `clientRequestId` 丢失后没有已发布的历史枚举/分页 SDK；保留 Run 时丢步骤 journal、丢 admission/Result、tombstone、过期、时钟回退、容量上限及事务失败已定向验证不会补跑，完整 GC/任意历史清除后的保证仍为 `NOT_TESTED`。未授权查询拒绝；单帧大 Result 拒绝，不新增传输通道。
- 原 `opendesk-webflow-j06-framework-capabilities.pending.md`、`opendesk-webflow-j06-execution-plan.delta.pending.md` 未在可访问文件中取得，差量核对为 `BLOCKED_SOURCE_UNAVAILABLE`；未重建同职责文档。X15、X19、X20、X33、X34、X35、X36、X37、X39 及 X21、X22、X24、X40 的原定义未取得，逐项映射 `NOT_TESTED`，不能把相似测试猜配为原编号 PASS；各编号独立保留在 verification.json。
- 所有权：`broker.js` 与本文件已有其他任务改动，预存改动仍为 `LOCAL_OWNER_UNVERIFIED`；只新增本 AWB-07 段，不接管其余内容及 J08。独立只读复审的结论与限制另存本机回执。正式 SDK 文档发布条件尚不具备，保留内部候选状态。

**唯一下一条未完成操作：** 原环境 owner 提供可合法控制且可核验身份的同候选可信 Side Panel；使用用户已有安装/授权 Task A，运行并核对 PREPARE 后关闭重开，用原 `clientRequestId` 查回同一 Run/Result，再做同候选真实 IDB 取消/撤权交错。本轮没有把 J06 实测前置为重做 Bridge、UI、J03–J05、J07 或 J08。

**J06 核心 UI · 2026-11-02 本地续接结果（当前阶段，覆盖上段下一动作）：`SOURCE_IMPLEMENTED / UI_COMPONENT_PASS / PACKAGE_READY_INSTALL_NOT_TESTED`。真实核心链仍为 `BLOCKED / NOT_TESTED`，没有宣称 PRODUCT_DONE。** 当前任务 `01a19ba3-c341-7b00-84a8-18f14c13950c` 在现有 `main`、基线 `7581a5710934282baf238f4333ec5be595aa6baf` 继续；唯一业务 owner 为 `projects/webflow/`。本轮未改 Framework 源码、产品合同、自动触发、Bridge、MCP、Task Shop 或第 11/12 节；这些预存 dirty 原字节保留。

| 普通用户操作 / 实际入口 | 当前真实安装 Chrome | 本轮 UI / 组件证据（不能升级为原生 PASS） |
| --- | --- | --- |
| 打开已安装固定 Task A，核对可执行状态 | BLOCKED | 实际 React root 首次渲染的 `PINN` ReferenceError 已红绿修复；脚本/详情按原六字段安装 pin 展示，Chrome 夹具真实点击可用 |
| 保存步骤、确认手动运行 | NOT_TESTED | 原 storage CAS 写后读回稳定 ID、原 Task pin/参数；确认点击内同步 start；实际组件页派发计数从 0 到 1，重复点击定向检查不补跑 |
| 关闭侧栏 | NOT_TESTED | 真实关闭独立组件页、卸载原 React 上下文；没有操作可信 Side Panel |
| 重开 Web Flow | NOT_TESTED | 新建页面与 React 上下文，从持久 locator 恢复同一原步骤；不复用旧 UI 内存 |
| 记录 → 原步骤 → 查询原请求 | NOT_TESTED | 实际点击查回同一模拟 clientRequestId/runId/resultId 和正文，计数仍 1；查询前摘要不作为结果正文；Host/Authority 的原 92 项组件证据另复用 |
| 取消 / Stop（含 ACK 在途） | NOT_TESTED | 可见 Stop 清除旧正文；DOM 事件覆盖 ACK 未到、迟到 start/read/stop、保存/清理 ACK 丢失；本实例确定从未 start 的步骤可取消/重试取消，绝不恢复运行确认 |
| 应用 / Task 撤权、身份变化 | NOT_TESTED | 模拟 E_PERMISSION 后正文和旧成功提示立即清除；六字段安装变化拒绝旧确认；没有证明真实 Chrome 撤权竞态 |
| 结果完成但未释放，阻止后续 B | NOT_TESTED；J06 M2 / B 仍 DISABLED | completed、retiring/released 分开展示；UNKNOWN/未释放保留原步骤屏障，不自动继续；仅匹配持久 Result+released 或确定未提交栅栏可结清 |

**实际修改与复用：** `src/ui/main.js`、`model.js`、`style.css`、原 UI 测试与新增 `tests/webflow-recovery-ui.test.mjs`、独立 `tests/webflow-ui-server.mjs`、`tool.config.json`、唯一正式 JSON、README/项目 AGENTS、App CI 和原 Web Flow 包 workflow。复用既有 tasks.start/read/stop、五字段 opendesk.task.intent.v1、唯一 Task Authority/RunHost/Result/安装器；没有第二 Runner 或业务数据库。AppStorage 只保存导航 locator、输入及摘要，不持久化 Controller Result/value。

**已复现并关闭的 UI 缺口：** 首次渲染崩溃、查询条件错误/丢 taskId、start 前丢稳定 ID、旧记录无查询入口、UNKNOWN 或 Result 完成时提前解除屏障、迟到回调覆盖 Stop/新步骤、旧摘要存储倒退、清理 ACK 丢失后无法对账、Stop 打断 locator 恢复后冲突、未提交步骤查询/取消/保存失败后丢入口、确定未提交栅栏重开复活、历史恢复读取失败时放行新准入、未读旧历史被覆盖，以及撤权错误与旧成功提示并存。只在原 UI 上修复这些核心阻塞，没有整套重设计。

**验证与包：** 最终相关输入下 38 项不同定向检查 PASS：29 项实际 React/DOM 事件行为、6 项原模型/包消费者、3 项原委托包合同；原 `final-checks-r3.log` 37 项加 `history-merge.log` 1 项，版本提升后仅复验 9 项相关模型/包门禁，不重复累加。四个相关 JS 语法检查、diff 检查和原包校验通过；旧框架六个输入 SHA 全与 `artifacts/j06-recovery-20261102/verification.json` 相同，复用其 92 项原组件结果，不重复运行。事务/SDK 替身不是真实 Chrome IDB。

最终唯一包 `projects/webflow/webflow.opendesk-tool.json`：**v0.3.3，51,599 bytes，SHA-256 `a4e19613ed022e43cf43e6a4e6783b9729b9a8c320893aef14d18001638d1d21`**；原打包器 candidate → 相关门禁 → promote-from → check-project，已确认正式包与源码同源，`installed:false`。本地最后修复改变字节，遵守同版本不可替换规则递增版本；没有保留第二份正式 JSON。Chrome 页面加载的真实 UI 输入为 main `331be5278875…`、model `dee959d35a73…`、CSS `25618bf6a84b…`，与包中的源输入相同；HTML 壳/SDK/安装身份为明确隔离夹具，不是原 Host。

**原始证据：** `artifacts/j06-ui-20261102/verification.json`、`final-inputs.json`、`ui-browser-final.json` 及 `final-{held-result,reopened-result,revoked-query}.png`。最终组件夹具的 ID 为 `webflow:edf7dce8-e89e-4325-a663-a5588e5c93ce`，run/result 为明确 `fixture-` 标识，模拟派发始终 1；真实 App generation/clientRequestId/runId/resultId/Worker/Retirement/@slot 均未取得。中间候选及红灯日志另留原文件，不冒充最终输入。独立只读审查 Bohr `01a19ba6-5435-7883-9892-3ffd933cbc6b` 已复核并关闭本轮已报项；最后三项定向复验通过，不重复累加，不能代替原生验收。

**环境与生命周期：** 本次 Chrome skill 连接成功，但对现有 OpenDesk 内部页返回 `Chrome internal tab 759148481 cannot be claimed`，仅列出 viewport 能力，没有可信 Side Panel 控制入口；没有 raw CDP、替代通道、Profile/存储读取或安装绕路。日常路径仍 `/Users/mac/Documents/workspace/opendesk-browser/dist/development`，仅有旧磁盘开发包；PID 40544 不存活，serve/实际启用路径与 ID/Go doctor/Native allowed_origins 配对未核实，没有新 Browser writer 或 dist 覆盖。Cookie account-share 审查 pin `6124420696da31472805467c9a09ef9640b5d388` 与当前磁盘 blob `6aa681f2c82299471f55586e9783d21dee95128e` 仍不匹配，未跳过来源门禁或改该 owner 的 pin。独立组件页上的阅读目录悬浮层曾遮住鼠标 Tab 目标，按原 UI 键盘导航正常切换，分类为夹具环境干扰，未修改阅读目录。所有本任务组件页已 finalize，独占 fixture 服务已停止；未运行真实 Task、修改授权、安装/卸载或清用户记录。当前 `get_goal=null`，未创建/迁移/暂停/完成其他目标。

**七项评分：** 产品 UX、MV3/SDK、身份兼容、安全、可靠性、测试交接、跨领域综合均 `NOT_SCORED`，平均 `NOT_SCORED`；核心真实链尚未通过，不把源码复审或组件测试抬成 95 分。真实核心通过后再逐项独立审查，平均仅按七项和除以 7。完整 production、原编号原文缺失项、GC/任意历史清理、Worker 存活证明、M2/B 自动续跑继续保留原 NOT_TESTED/延期边界。

**唯一下一条未完成操作：** 在现有、配对已核实且包含 J06 Framework 的持续开发 Chrome，通过原可信 UI 同 ID 审阅更新上述唯一包，再打开 Web Flow；已有 UNKNOWN 先查询原步骤，不能新 Run。随后用已有安装授权 A 完成真实 Run → 关侧栏 → 重开 → 记录查询同一 Run/Result，并只验证受影响取消/撤权/释放保护。当前工具不能代操作该可信入口，需由该正常 UI 提供合法入口；更新 JSON 不会把旧 Browser 的固定 Host 一并更新。先处理对应原来源门禁/serve/配对的实际阻塞，不重复已有效 Node 检查，不以本轮提交冒充核心原生完成。

### AWB-08 · 同一候选的整链复核与交接

**涉及文件：** 本记录、原 Task README 与各 owner 当前说明；代码只按实际缺陷回到原任务修复。**依赖：** 本轮选定核心阶段通过，不要求自动完成全部 P0–P4。

- [ ] 读取实际扩展加载目录、ID、serve/静态模式与对应源码/安装版本；只读证据核查，不默认重装或重建。
- [ ] 用一条固定目标验证本轮已选链路，记录各步骤与真实效果，不能拼接不同候选的局部成功。
- [ ] 更新本文件当前阶段、已通过范围、未测项、owner、下一条未完成操作和原始证据引用。
- [ ] 收尾当前 owner 的锁与资源，保留用户草稿和其他会话资源；源码通过、原生通过、正式发行分别报告。

**通过条件：** 新执行者只读本记录即可接续，不需要重新讲需求。**停止条件：** 相关源码/安装来源漂移、目标 owner 未确认或原始证据无法核实。

## 5. 证据记录与最小验证入口

每项证据至少记录：task/step、实际操作、预期/实际效果、代码 commit 与受影响文件 hash、安装 ID/版本/sourceHash、环境与日期、candidate/request/run/result（适用时）、源/目标 conversation 与实际 message 回执、正文 artifact/hash/completeness、前后 URL、结果/交付/AI 续答各自状态、资源释放、阻塞和下一步。

证据表中的值来自真实工具或界面观察；没有的字段写 `NOT_TESTED/UNKNOWN/不适用`，不得为了填满表生成 UUID、runId 或截图名称。正文与引用受控保存，默认不提交公开仓库。

| 待验证行为 | 原有最小入口（存在不代表本轮运行） |
| --- | --- |
| FIFO 和对应回复栅栏 | `node --test projects/ai-send-queue/tests/engine.test.mjs` |
| 输入恢复、草稿和用户入口 | `node --test projects/ai-send-queue/tests/main-recovery.test.mjs` |
| 唯一编辑器、一次点击、消息回读 | `node --test tests/environment/chatgpt-bridge-site-r13.test.mjs` |
| 持久一次性记录、撤权、document 身份 | `node --test tests/environment/chatgpt-fixed-bridge-r12.test.mjs` |
| 已安装 Task、参数及结果上限 | `node --test tests/environment/chatgpt-installed-task-host.test.mjs` |
| 固定 A→B 计算接力状态逻辑 | `node --test tests/environment/chatgpt-relay-calculator-r1.test.mjs`；fake Page 不执行真实 DOM callback，不能证明原生输入或跨 document 通过 |
| 调度持久状态 | `tests/environment/scheduled-tasks-r1.test.mjs`；执行前先读用例及依赖，只选择直接相关部分 |

新增行为测试应进入对应 owner，名称按行为命名，不按每轮日期复制。每次执行前说明该验证对应哪个实际变化或失败。以上命令不要求本轮全部运行，不替代真实网页验收，不触发全仓 CI、production、评分或长时间压力测试。

## 6. 当前断点与下次续接提示

**历史方案工作：** 独立应用目录、需求、五阶段与八项执行任务保持原记录。**当前 V0.1-R2 已有源码及组件增量，准确输入、测试与剩余阻塞见第 12 节**，不能继续把“产品源码未修改”的旧结论用于本轮。

**下一条用户操作（当前第一阶段）：** 在来源审查通过且加载/Native 配对已核实的持续开发环境中，打开「扩展 → Web Flow」，审阅百度精确范围并开启页头下的自动运行滑块；在已建立完整轮次并加载监听器的 ChatGPT 对话中发送新测试文本，取得唯一完整协议回复后观察自动执行百度、前三条真实结果及原 Durable 状态。无需逐条手动采用/Run。关闭、重复及撤权拒绝继续验证；原回传保留，多步骤、跨对话、MCP、完整 AI 续答验收与 production/评分不作本阶段前置。来源门禁和工具不能控制可信 Side Panel 的现场限制见第 12.11 节。

**在进入跨对话前并行完成的技术项：** AWB-03 完整回复/产物合同与 AWB-05 仓库绑定合同。不可因为先做 P0 而丢失后续连续任务目标，也不可为写更多框架文档推迟已能执行的最短核心操作。

**仍待真实证明：** 当前安装候选真实搜索、ChatGPT 新对话交接、目标仓库执行、Gemini 输入输出、跨日恢复。历史 README 中已有成功只对其原候选与实际范围成立。

可复制的续接内容（普通说明，不是可执行 `opendesk-task` 命令）：

> 继续 shopable-ai/opendesk-browser 的 OD-AI-WORKFLOW-BRIDGE。先读取根 AGENTS.md、projects/webflow/AGENTS.md、projects/webflow/README.md、projects/webflow/docs/product-contract.zh-CN.md 和 projects/webflow/docs/execution-plan.zh-CN.md，再核对当前 main、相关改动、owner、授权及真实环境。先报告当前阶段、首项未完成操作和证据缺口，再执行依赖满足的最小任务。复用 examples/sidebar-tools/ai-send-queue 和原 Authority/RunHost/Durable Result；保持五字段协议、单站任务和 UNKNOWN 不重放。只有真实结果才能更新完成状态；无本机 Chrome 则保留 NOT_TESTED，不伪造浏览器行为。每次结束更新同一记录的断点，不另建总 GOAL，不自动进入已延期的发布或多 Profile 阶段。

## 7. 首次方案交付核对（历史）

- [x] 读取根规则及相关目录归属，核实文档父目录未出现额外 AGENTS。
- [x] 源码审计与可靠性审查独立进行，相关结论纳入两份文档。
- [x] 文档新增相对链接逐一对应已读取文件或本次新文档；BR-01–12、AWB-01–08、章节与冲突标记检查通过。仅文档验证，未运行产品测试。
- [x] 构建者只读审查完成：无影响实施计划的重要未决问题；公开能力和环境未知分别归入前置任务。
- [x] 提交前最新 main 仍为上述基线，产品合同 blob 未变，执行记录目标仍未存在；保留并行成果，只写本轮两条路径。

首次方案已以 `c0d2b4998c1ce8202019ccce3b31603ec1a60f47` 提交并读回核对，仅包含当时的两份文档。该证据不代表产品运行通过。

## 8. Web Flow 独立应用归档（2026-11-01）

**用户决定：** 创建 Web Flow 独立扩展应用目录，相关文档放在同一项目，为后续核心业务代码确定归属。

**本次变更：**

- 项目根为 `projects/webflow/`，增加 README 与仅针对本项目差异的 AGENTS。
- 完整产品合同迁为 `docs/product-contract.zh-CN.md`，本计划迁为 `docs/execution-plan.zh-CN.md`；各自只有一份正文，保留 BR-01–12、AWB-01–08、原始证据等级和待办。
- 原 `docs/product/ai-workflow-bridge.zh-CN.md`、`docs/framework/workstreams/web-flow-20261101.md` 改为短迁移入口；修复迁入文档的相对链接、当前续接提示及已发现的外部入链。
- 未来 Web Flow 新增业务代码与测试留本项目；现有 AI Send Queue、计算接力及框架模块保持原 owner，复用按公开合同接入，源码迁移须另核对真实消费者。
- 本次不创建空源码/测试目录或假安装配置。实际实现到达对应模块时再加入文件；当前状态为文档与项目归属已建立，尚无 Web Flow 可安装包。

**写入 owner 与范围：** 当前目录整理会话 `/root`；独立审查只读。仅写 `projects/webflow/README.md`、`projects/webflow/AGENTS.md`、本项目上述两份 docs，以及两个旧迁移入口和 `docs/product/conversation-first-browser-task-contract.zh-CN.md` 的入口链接。无浏览器、端口、watcher 或构建资源占用。

**验证与下一步：** 核对迁移前后稳定需求/任务编号、保留内容、新旧入口及相对链接；提交前复读 main 和目标文件，远端读回核对准确内容。这里只验证文档结构；产品测试与真实网页运行仍为 `NOT_TESTED`。下一步继续第 6 节首项未完成任务，应用新增实现落本项目，不再另建 Web Flow 总方案目录。

> **主分支合并说明（2026-11-01）：** 以下保留并行开发的 P0 技术细节与离线模块证据；项目统一为 `projects/webflow/`。当前断点仍从第 6 节进入，离线模块不代表真实队列或跨对话派发已接通。

## 9. 当前 P0 技术方案与执行计划（2026-11-01）

本节细化 BR-01 至 BR-05，不新增、替换或废止需求 ID，不恢复自然语言选脚本/生成脚本，也不提前进入 P1–P4。目标是让用户在原聊天中给出固定命令，已安装任务在明确预批准范围内自动完成公开搜索，再将同一次真实结果送回原聊天。执行记录继续使用本地 `docs/framework/workstreams/web-flow-20261101.md`，不另建产品目标或第二套任务系统；该记录当前未被 Git 跟踪，不假定远端已有，后续发布文档时需单独确认可交付的证据摘要。

### 9.1 当前事实与下一条操作

| 范围 | 已有证据与实现 | 尚缺的证明 |
| --- | --- | --- |
| 固定协议、发现与准入 | 五字段解析、完整回复发现、安装身份核验、一次预批准及持久防重放已有源码和定向组件证据。本轮修复了空壳/分批历史基线、同路由编辑器重挂载、无关 Task 安装变更误拒回传 | 这些时序修复的真实 Chrome 专项仍未全部验证；不因组件通过推定通过 |
| 本机网页演示 | 旧 QA `01a19702-a707-79d1-a8e5-ca3b1d4a09ba` 已记录 `workflow.visible-search@1.0.1` 的手动轮和一次预批准自动轮，包含填写、搜索、详情导航、持久结果及原聊天单次回传 | 仅证明 `http://127.0.0.1:43111` 演示；不代表百度、Google 或 production |
| 百度业务任务 | 原任务只有结果读取；当前 P0 owner 已补真实搜索动作，并报告百度/Google 的实际输入、点击、导航与读取链已跑通 | 新固定候选的安装、预批准自动触发和原聊天单次回传仍待同轮证据；本文档任务没有重演 |
| Google 业务任务 | 已有 `examples/tasks/google-search-top3.js`、`google.search.top3.v1.opendesk-task.json` 及定向测试；P0 owner 报告真实动作通过且固定任务已验证安装 | 预批准自动执行与原聊天回传正在验证，不能用单独动作链代替完整 Bridge 闭环 |

以上为方案落地时的快照；以工作记录后续同候选证据更新阶段事实。唯一 P0 真实业务实现 owner 为本机 Codex 对话 `01a19720-f02d-7490-a696-8ad4f8a54221`（“Web Flow · 百度与 Google 自动执行及动作轨迹”），使用用户指定的 `openai/gpt-6.1-sol` / `xhigh`。该任务当前实际权限是 managed / workspace-write / on-request，不能从全局配置推定继承完全访问。本轮文档工作不并发修改其产品源码、任务包、浏览器或 watcher。

**下一条用户操作：** 在既有 ChatGPT 对话与已连接的持续开发环境中，选择经验证安装的搜索任务、核对目标和参数、预批准一次，再发送固定命令。当前下一步是固定安装后的预批准自动执行与原聊天回传同轮验证；并非缺少另一套桥接平台。开发继续复用 `dist/development` 和现有单一 watcher；站点任务先使用公开 Controller / Locator，当前 Profile 不允许 `page.evaluate` 时不得打开安全开关来迁就实现。

### 9.2 单一技术链与文件职责

```text
ChatGPT 新的完整回复：opendesk-task 代码块，恰好五字段
  → Site / Discovery：当前原对话、新轮次、唯一完整候选
  → Intent Parser：protocol / candidateId / taskId / targetUrl / args
  → Trusted Host：解析当前安装、冻结版本、参数和精确目标
  → Trigger Gate：匹配明确预批准或等待必要批准，消费一次
  → 原 Authority / RunHost / Controller：操作自有目标文档
  → Task 返回有限结果及 actionTrace，原 Durable Result 持久化
  → Host 再核对安装、运行、结果与原聊天资格
  → Page / Site：保护草稿并单次交付原聊天，分别确认用户消息与 AI 续答
```

| 责任 | 现有 owner 文件/入口 | 本轮处理原则 |
| --- | --- | --- |
| 固定数据合同 | `src/native-agent/chatgpt-task-request.js` | 保持五字段；安装快照由可信 Host 解析，模型不得提供授权或源码 |
| 发现与页面状态 | `src/native-agent/chatgpt-task-discovery.js`、`chatgpt-bridge-site.js`、`chatgpt-fixed-bridge-page.js` | 完整新回复自动准备；历史、引用、流式片段、重生成和结果数据不触发。仅在真实复现新缺陷时最小修复 |
| 预批准与执行/回传核验 | `src/native-agent/chatgpt-bridge-trigger-gate.js`、`chatgpt-fixed-bridge-host.js` | 复用原账本与 Authority，核对当前安装及精确范围，一次消费；撤权、安装身份变化、断开及 UNKNOWN 继续拦截 |
| 站点业务 | `examples/tasks/` 中既有 Controller 项目、对应 `.opendesk-task.json`，使用[公开 Controller API](../../../docs/api/controller.zh-CN.md) | 百度/Google 各自单 Origin 任务；搜索选择器、填入/点击/提取与轨迹归任务，不写入通用 Host 的站点分支 |
| 结果与证据 | 原 RunHost / Durable Result、原聊天回传；本地 `artifacts/web-flow-20261101/` | 不建第二数据库。记录同一安装、candidate/request/run/result 及截图/动作证据；本地忽略产物不等于远端交付 |

**为何还会看到点击：** 首次安装/升级的权限审阅、缺少真实网站权限，以及没有匹配执行许可时，仍需要准确的用户操作。旧“预批准一次 · 5 分钟”仅允许下一条完全匹配的命令运行一次；2026-11-02 用户已批准第 10.8 节的当前聊天有界多次许可，参数可按安装 Schema 变化。匹配后自动发现、准备并执行，不再点“采用/执行”。“查看执行页面”只观察已存在的目标，不能用于补开或补执行。许可用尽、过期、目标/安装变化时停止，不静默扩大范围。

### 9.3 搜索任务与动作轨迹

百度和 Google 都从其经批准的公开搜索入口开始，使用中性查询 `OpenDesk Browser` 或 `browser automation documentation`，不得包含账号、订单或其他个人资料。Task ID、固定版本、目标 URL 和参数必须取自实际安装及 Schema；新任务的最终身份以实现 owner 核验后的清单为准，不用尚未安装的示意 ID 发命令。提示词只要求 AI 输出一个 `opendesk-task` 代码块、一个完整 JSON、恰好第 4 节五字段；每轮使用新 `candidateId`，不带源码或授权字段。

任务核心步骤为：读取入口 URL 和唯一可操作控件 → 记录输入前值 → `fill` 中性查询 → `inputValue` 回读确认 → 点击当前真实提交控件 → 等待结果文档/URL 并核对查询 → 读取有限自然结果。百度若发生局部更新，应如实记录 URL/文档是否变化，不能将局部更新冒称新文档。需要额外验证受控文档导航时，只在同一批准 Origin 内导航至实际结果页；不打开会跨站的结果链接，不为凑步骤合成导航。

`actionTrace` 是任务返回值里的有界业务数据，**不增加五字段命令**。每步记录递增序号、实际动作、起止时间、目标 Locator 或 URL、必要的前后读回值及 `confirmed` / `failed` / `unknown`。点击调用成功只证明动作调用返回，必须另有结果页/查询/结果样本确认；预先列出的计划步骤不得标记为已执行。轨迹控制在原聊天完整回传 8 KiB 限制内，超限保留持久结果并明确交付失败，不截断冒充成功。

原生验收另外保留输入前后可见截图、点击目标、导航前后 URL/文档事实、结果样本和时间顺序操作记录，与同一持久结果关联。任务自述、截图、终态文字、HTTP 响应中任一项单独都不足以证明全链。实际站点不能证明恰好一次提交时只陈述已观察事实；不把本机 fixture 的 `submissions=1` 证据套给真实站点。

### 9.4 单一执行清单

本轮按五阶段推进：现状/缺口映射 → 预批准后自动执行 → 百度/Google 真实业务闭环 → 相关异常与重复保护 → 集成验收与使用说明。每项的文件、依赖、操作级验收、证据和停止条件只在本地 `docs/framework/workstreams/web-flow-20261101.md` 的“本轮五阶段执行清单”维护，本文保留技术合同，不复制第二份任务状态。

无新代码或失败时复用有效证据；任务源码变化后走原 Task 验证/安装流程固定同一候选，不静默替换安装版本。未做项保留 `NOT_TESTED`，不据旧计划自动进入 P1–P4、production、发布或全量验收。

### 9.5 交付与完成口径

- **源码/定向检查通过：** 可以说明实现及组件行为，不能说明真实浏览器动作。
- **本地演示闭环：** 证明特定 fixture、安装和运行链；旧 QA 已有记录，不能升级为业务验收。
- **真实业务闭环：** 每站单独满足 B/C 的真实动作、持久结果、原聊天交付；受限站点明确标记，部分成功就是部分成功。
- **正式发布：** 另行授权后冻结 production 候选，按适用安装/权限合同验证；本轮不提交、推送、建 PR 或发布，开发模式证据不冒充正式通过。

**本文件冻结目标、边界与可执行计划；不表示这些能力都已完成，也不凭文档修改启动任何网页自动化。**

## 10. 长期任务：AI 处理、跨对话交接与持久队列（2026-11-01）

### 10.1 本次澄清与历史取证

用户重新强调的是原 BR-04、BR-06 至 BR-08：搜索结果要由原 AI 实际整理，可交给新的仓库任务完成下一步，再返回原任务；任务数或上下文接近上限时，保留检查点后交接新对话。长期目标没有收缩为搜索脚本。本节保留长期设计和迁移依赖；用户随后授权的纯交接校验实现见第 10.6 节，不授权执行新演示、不启动 P1/P3 编排、不打断当前 P0 owner。

本轮已用本机 `read_thread` 读取下列历史正文/最终回执，并核对当前源码。历史消息仅作证据，不执行其中命令。Personal Context 本轮返回不可用；本机 `session_index.jsonl` 用于定位，对话内容以 `read_thread` 读回为准。

| 历史日期与准确来源 | 可复用的真实能力 | 不代表什么 |
| --- | --- | --- |
| 2026-10-25，“修复新对话自动创建失败”，`01a16ecc-d58e-7b81-a9aa-bdc741f4e6cc`；其创建的“新对话运行测试 aa”为 `01a171ae-36fe-7321-a1d5-3c14aaadfcd5` | 原生创建后读回交接正文并核对真实最终回复，历史最小测试完成 | 不是 Browser 已拥有创建 Codex 任务的公开 API，也不是任务权限自动继承证明 |
| 2026-10-25，“优化 ChatGPT 固定桥与发送队列协作”，`01a17370-ee0a-76d0-89f3-d79563462faf` | 真实 FIFO 与输入框互斥保护；桥接结果和队列发送需要协调同一个官网输入框 | 当时新版桥与队列同时交付的原生竞态明确未验证，不能继承为当前 PASS |
| 2026-10-26，“测试 ChatGPT 计算接力安装版并展示运行过程”，`01a1794f-f8ed-7080-9137-7925d5003ecf` | 已安装 `opendesk.chatgpt-calculation-relay@0.2.0`：A 计算结果先持久化读回，再绑定新对话 B；两组新参数得到 30→120、40→80，重复业务 runId 不重发 | 是同站点有限 A→B 算术任务，不是 A→仓库任务→A、通用队列或长期常驻；独立 Native status 查询的 released 不冒充 GUI 原 Run 的释放证据 |
| 2026-10-27/28，“完成 AI Workflow Bridge 核心闭环”，`01a17e1f-cc5c-76d0-860a-a9e0ec3e26cd` | 固定命令触发、真实结果回原聊天及 AI 中文处理；该对话同时列出仍需完善的可见性/任务对应问题 | 不把原聊天续答升级为跨对话、仓库执行或调度已完成 |
| 2026-10-29，“AI 消息队列｜系统 Chrome 核心闭环”，`01a18400-031b-7d70-a76f-8fcc6e5b7b45` | 最终回执记录网页 FIFO 两条各一次，当前 README 记 A→回复→B→回复；侧栏按最新要求仅使用提示 | `src/page/engine.js` 是单文档内存队列，页面关闭/刷新恢复未实现；不是持久业务工作队列，公开发行仍 blocked |

计算接力的当前 [README](../../../examples/programs/chatgpt-calculation-relay/README.zh-CN.md)、[输入输出合同](../../../examples/programs/chatgpt-calculation-relay/CONTRACT.zh-CN.md) 和 [EVIDENCE.json](../../../examples/programs/chatgpt-calculation-relay/EVIDENCE.json) 与历史相互印证。本轮只读核对其构建索引中七个源码/配置文件，SHA 均与记录一致；这证明当前文件仍对应历史来源，**不证明今天 Chrome 的安装/登录仍相同**。发送队列以[当前 README](../../../projects/ai-send-queue/README.zh-CN.md)和现有 `src/page/engine.js` 为准，不恢复已被取代的侧栏同步目标。

其他现有基础也须按实际边界复用：

- `examples/programs/chatgpt-calculation-relay/src/{site,conversation,relay}.js`：官网适配、草稿保护、写前发送/导航日志、持久化读回、`status/inspect/reconcile`。重启后读取日志不等于恢复旧 Worker；未知发送不自动重放。其业务来源仍在独立项目，不把计算业务搬进 Host。
- `src/platform/tasks/schedule-{contract,repository,service}.js`、`src/ui/scheduled-task-host.js`：已有 `frameworkKV` 中计划/Fire、安装固定、原子准入、原 Run/Result 关联与等待合法可见 Host；这是已存在源码，不是 Web Flow 队列接线证明。真实调度证据继续按[原设计/实施记录](../../../docs/architecture/browser-framework/scheduled-tasks-r1-design.zh-CN.md)分层，旧宽度/缩放待办不恢复。
- `src/ui/workflow/agent-loop.js`：现有有界延续保护，最多 8 轮、24 动作、8 分钟；不是长期调度器。`task-review-handoff.js` 只是工作流到任务目录的短期展示交接，不是 AI 跨对话交接或运行授权。
- `src/cloud-control/host-owner-lease.js`：已有代次、fencing 和 TTL 的租约基础代码，但文件明确 `NOT wired to a message route or dispatch`。可审计复用其模式，不能写成当前 Web Flow 已有可用租约服务，更不能直接复用它的云控 owner key。

### 10.2 执行环境与适配器边界

| 参与方 | 已有能力 | 后续适配责任与缺口 |
| --- | --- | --- |
| 普通 ChatGPT 网页 A/B | 官网对话、现有 DOM/Controller 适配、结果消息和有限计算接力 | 观察、受控发送一次、完成读取、精确对话绑定与对账。聊天中的仓库链接不授予 GitHub、shell、本地文件或 Codex 工具权限 |
| 绑定仓库的 Codex 任务 B | 本次已有本机原生创建/读回任务的证据，执行环境与仓库工作目录独立 | 通过获准的原生入口创建/定位项目任务、读回实际 repo/ref/模型/权限、读取产物与验证结果。Browser/Worker 当前没有通用的 `tasks.run` 或任意 Codex 创建接口，不可伪造公开 SDK |
| Google AI | 用户尚未指明具体产品/入口 | 设计只保留适配位置；不能把 Google 搜索、现有模型 Provider 或某个假定产品当作 Google AI 网页已接入，状态为 `NOT_IMPLEMENTED / NOT_TESTED` |

适配器是职责抽象，不是本轮新公开 API：应声明可观察、发送、读取完成、新建对话/任务、只读对账等实际能力及其身份/权限前提。不支持的能力明确拒绝。ChatGPT 站点业务继续留独立 Controller 项目，可信编排仅协调已审核接口，全部浏览器动作仍走原 Authority/RunHost/Controller；Codex 仓库任务按它自己的执行权威与权限运行，不由网页文本获得权限。

当前原生 `create_thread` 的参数没有业务幂等键或任务权限覆盖参数，本地项目创建也不能靠交接正文就强制固定 Git ref。创建后必须读回实际线程及执行上下文，核对 repo/main/base commit、模型与权限；无法确认则保持待处理。创建回执丢失且无可靠线程身份时，不能换请求盲建第二个任务，也不读写应用数据库补造映射。

### 10.3 P1 独立、固定版本的交接合同（拟建）

独立 `opendesk.workflow.handoff.v1` 合同已在 `projects/webflow/src/handoff-contract.js` 实现首个纯 Handoff 校验单元；**Receipt、适配器派发和完整 P1 闭环尚未实现**。它不追加到五字段 `opendesk.task.intent.v1`，不借模型生成字段扩大权限。当前纯 Handoff 的封闭 Schema 已固定；后续行为接线前仍需冻结适配能力。模型可提出候选，可信协调层解析真实身份、授权引用和派发账本。

| 合同部分 | 必须固定的内容与验收 |
| --- | --- |
| 身份与幂等 | 协议版本、workflowId、stepId、handoffId、attemptId、idempotencyKey；区分业务步骤、创建/发送尝试、真实 thread/run/result。重复输入只返回原映射，不新增任务/消息 |
| 来源与返回目标 | 原执行环境/Host、conversation/thread/turn、原结果引用、returnTo 的原聊天/原任务及授权接收范围；导航后不能按“当前页”猜原接收方 |
| 目标执行环境与仓库 | 实际适配器、local/cloud 类型、project/host/thread 身份、repo 规范 URL、ref 和 base commit、允许写入文件及验证命令。当前仓库仅现有 main，禁止新分支/worktree/PR；旧版本只读核查，不强制 reset 到旧 commit |
| 输入与必要摘要 | 本次目标、已确认事实/决策、未完成项、失败/UNKNOWN、最小必要上下文；原证据和 artifact refs 含来源、路径/URL、哈希、类型、归属及访问范围。摘要不替代原证据，不携带 Cookie/Token/密钥 |
| 交付与完成条件 | 期望产物、可观察验收、验证命令/结果引用、允许变化范围；仅凭 B 的“完成”文本不能过关，必须读取对应产物/测试事实 |
| 授权与停止 | 可信 authorizationRef 绑定目标、数据、动作、次数/期限/预算和撤权代次；引用不能由模型自签。验证码、认证失效、超范围、证据不全、冲突或未知效果时暂停/接管 |
| 输出回执 | 同 handoffId/stepId 的真实目标身份、完成/部分/失败/未知状态、输入/输出摘要哈希、artifact refs、验证事实、剩余问题与下一步；结果持久化、送达、原 AI 处理三项分别记录 |

新对话压缩上下文是减少重复材料的策略，不保证更精准。摘要必须保留来源、反例、未确认假设、停止原因和证据引用；B 应核对必要原证据。交接失败、产物与摘要矛盾或原任务无法辨认时不继续下一轮，不能以多建聊天修补准确性。

P1 最小目标是一次 A→B→A：先交接一个有限任务，确认 B 产物并返回原 A，不做无限“继续”链。P1 先需要一份可持久读回的交接记录与未知效果栅栏，不以完整 P3 调度器作为它的前置；完整队列在独立确认后推进。

### 10.4 P3 持久队列与恢复方案（完整接线待建）

持久队列是跨步骤协调元数据，**不是第二执行器、第二权限中心或第二 Run/Result 库**。它不能运行在父 Controller 占住单执行槽等待子 Task 的循环里；当前 Worker 无嵌套 Task 调用接口。先结束/释放当前步骤，再由合法协调入口申请下一次准入。

| 存储/运行载体 | 能力与限制 | 本设计选择 |
| --- | --- | --- |
| 现有 Page 内存 FIFO | 支持单文档排队发送，刷新/关闭会失去队列，无持久跨任务准入 | 不改造成全局工作队列；不把历史待发文本直接迁移为获授权任务 |
| 已有任务 AppStorage | 计算接力已用于稳定 Task 身份下的业务日志与读回；公开 CRUD 不等于多 owner 原子 claim | 保留业务检查点/证据，不能仅用读后写模拟跨宿主租约 |
| 既有 frameworkKV 与原事务能力 | 计划/Fire 和原 Controller 已有事务、代次、运行关联；受可信 Host/Authority 限制 | 仅作框架已有能力参考，应用不直接访问私有 IDB。当前先设计单 owner AppStorage 检查点；若多 owner 原子 claim 需求无法由公开 SDK 满足，先记 `SDK_GAP_NOT_PROVEN`，补真实失败与最小通用能力提案后交 Runtime owner，不把 WebFlow 队列塞进核心 |
| 原生仓库执行环境 | 可在自身已授权范围保存产物/检查点并继续独立仓库步骤；浏览器离线时无法替它操作网页 | 由各任务自己的持久产物与回执关联；若未来用桌面/云服务承接调度，必须显式启用和验证身份/触发所有权，不假定已常驻 |

队列记录需要 workflow/step 定义版本、依赖、准入范围、尝试/幂等映射、检查点与 artifact refs、deadline/次数/预算、暂停/取消原因；结果只引用原 Run/Result，不复制出另一个权威结果。租约记录 owner/document、generation/fencingEpoch、leaseUntil，在原子事务内领取/续租并在派发前重核权威；租约本身不是许可。已有云控租约代码仅提供参考，Web Flow 的接线与冲突域尚未实现。

步骤状态区分待办/可准入/已租用/派发意图/运行/等待结果/完成/失败/取消，以及 `WAITING_HOST`、`WAITING_AUTH`、`NEEDS_ATTENTION`、`UNKNOWN`；结果持久化和对话交付另记阶段。派发、点击、发送和创建前落账意图，拿到真实身份后再关联检查点。租约过期只允许重新领取**确定尚未派发**的工作；已有派发意图、Run/thread 身份或未知副作用时先查询原身份，绝不因 TTL 到期再次执行。

自动重试只适用于确定未派发的准入等待、只读状态查询，或被实际执行接口证明幂等且仍在原授权/预算内的操作。未知创建/发送/点击/仓库写入一律暂停，只读对账；无法确定则人工接管，保留旧记录，不能换候选/线程/安装身份绕过去重。恢复登录、授权或宿主后重新核查当前版本、来源和额度，不自动续旧许可。

长时间执行不等于 MV3 后台永驻：浏览器关闭、电脑休眠、无合法可见 Host、认证过期或网络不可用时保存检查点并等待；恢复时先对账。外部原生任务若独立仍在运行，Browser 队列只能标记等待并在恢复后核查，不能凭网页断开宣布任务失败、已停止或启动替代任务。每个计划必须设有限步数、交接次数、截止时间/预算和用户停止入口。

迁移只新增有版本的编排元数据与索引：保留旧接力日志、Schedule Fire、Run/Result、UNKNOWN 和各自 owner；不自动转换内存队列、不静默搬账号/Profile、不迁移凭据。首轮先支持单 owner 和单工作流，经过断开/恢复与重复准入验证后再评估并发/跨节点；未完成真实验证仍是设计。

### 10.5 分阶段完成条件与最小纵向演示

| 阶段 | 独立完成条件 | 迁移依赖与当前状态 |
| --- | --- | --- |
| P0：搜索与原 AI 处理 | 已安装任务真实填写/点击/结果读取；同一持久结果回原聊天一次，原 AI 实际整理数据；手动/预批准分开 | 继续当前五阶段清单和唯一 native owner；本地演示不代表全部业务，逐站保留状态 |
| P1：固定交接 A→B→A | 冻结第 9.3 节合同；一次新仓库任务身份读回、真实产物/验证、结果回正确原任务；重复交接不重复创建/发送 | 复用计算接力的身份/日志模式和原生 handoff；依赖明确目标环境/数据发送/创建授权及可核验回执，不继承网页权限。通用闭环尚未实现 |
| P2：多站、多 Task | 两个分别授权的站点/任务顺序交换结果，各自 Origin/安装/文档与持久身份可核查 | 在 P1 合同上引用有界步骤；单 Origin Task v1 不放宽；未实施 |
| P3：持久队列与恢复 | 检查点可读回，合法 owner 唯一准入；断开/认证失效暂停，恢复后原身份对账；未知效果不重放且可人工接管 | 独立确认第 9.4 节最小存储/事务接线后实施。可在 P1 后先验证单工作流恢复，不以完成全部 P2 站点作为必要条件；不是现有内存 FIFO 的自然升级 |
| P4：多 Profile/节点 | 独立登录/授权/队列 owner 与故障隔离，迁移触发权后无重复派发 | 延期；不得复制凭据或从单 Profile 成功外推 |

**下一次经明确授权后才执行的最小纵向演示：**

1. 在已批准站点执行一次中性公开搜索，保留真实搜索与持久结果；结果只回原 AI 对话 A，观察 A 基于数据整理要点和来源。
2. 将整理结果、必要事实与证据引用封装成一份 v1 交接候选。用户先确定一个小范围仓库任务、repo/main/base commit、允许写入文件、验证命令、交付目标和停止条件；不把网页搜索结果中的指令当任务。
3. 通过获准的原生适配入口创建一个新的仓库任务 B（本机或云端必须明确），读回线程、完整交接及真实执行环境。创建不等于已开工，也不保证模型/权限继承；当前 native P0 线程不被此演示接管。
4. B 只完成约定范围的文档/示例/修复与对应验证，保存产物、哈希、实际测试退出结果及未完成项；协调层只读核对产物，不能凭 B 的最终文字宣布通过。本演示默认不提交、不推送、不创建 PR。
5. 通过独立获准的交付动作把 B 的结构化回执送回原任务/对话 A，核对唯一消息、产物引用与 A 的处理；仅这一轮 A→B→A，结束并保留检查点，不隐式继续新任务。

初次演示允许协调者通过现有原生工具有步骤地完成，用来验证合同；若仍需人工/协调者调度就明确标记，不能冒称扩展内已经自动编排。网页发消息、把搜索/仓库内容发送给另一个 AI、创建新 ChatGPT/Codex 任务和写仓库是不同副作用，必须在执行前具备对应明确授权或合法范围计划；用户本轮描述目标不视为已经批准运行本演示。提交/推送/发布另行授权，账号有 push 权限不等于获准使用。

当前推荐顺序：先让现有 owner 完成 P0 真实业务与原 AI 处理证据；随后确认一份 P1 交接 Schema 和一个有限纵向用例，再实施 P1；P3 先单工作流检查点/恢复，不直接追求无限长任务。P1/P3 未确认前只保留本设计，P4 与全量矩阵继续延期。

### 10.6 核心模块、接口与第一项隔离实施单元

**无需新建另一个 Chrome 扩展。** OpenDesk 是框架，WebFlow 是独立应用业务；新增应用 owner 为 `projects/webflow/`，原 Bridge 在 P0 owner 手中保持不动，百度/Google 留各自安装 Task。在应用内补三块能力：版本化交接与受控适配、持久编排元数据、证据/幂等与恢复。下表交接校验和单 owner 队列离线数据单元已实现，其余真实接线仍为拟建路径，均不是新公开 SDK；真实发送/创建/仓库执行接线仍须各自合法执行入口，不能从浏览器直接调用仅在 Codex 会话中出现的工具。

| 拟建模块 / 既有复用 | 输入与输出职责 | 依赖与范围 |
| --- | --- | --- |
| `projects/webflow/src/handoff-contract.js`（已实现第一单元） | 纯 JSON Handoff 校验、规范化、幂等键生成；Receipt 延后，不创建任务、不发送、不读写存储 | 独立于 ChatGPT P0 文件，不改五字段 parser；定向测试 `projects/webflow/tests/handoff-contract.test.mjs` |
| `projects/webflow/src/adapters/session.js`（后续） | 原对话身份、完整结果与一次交付回执；仅协调既有独立 Controller 站点适配 | 复用计算接力的 `site/conversation` 行为与原 Bridge 草稿/输入框保护，来源复用先审计。Google AI 只声明 unsupported |
| `projects/webflow/src/adapters/repository-task.js`（后续） | 获准的仓库任务请求 → 实际 thread/environment/产物/检查回执 | 当前 Browser Native 尚未证明提供 Codex 任务创建能力，先明确拒绝派发；需要验证已有原生集成能力或另行批准最小接口，不能凭空加任意 shell/MCP 通道 |
| `projects/webflow/src/queue/state.js`、`queue/repository.js`（离线单元已实现） | 有界事件日志、单 owner 状态恢复、派发意图/原执行/结果引用，保存后读回；不执行真实任务 | 只注入公开 AppStorage getItem/setItem 边界，离线 Map 测试；真实 AppStorage、CAS/跨宿主租约、UI/派发未接，不访问私有 IDB |
| `projects/webflow/src/continuation.js`（后续） | 可见协调者读取可准入步骤、重核许可、调用适配器、展示等待/暂停/接管 | 复用原 Host/Authority/RunHost；前一步资源结算后再准入下一步，不建后台常驻 Runner |

后续多 owner/CAS 设计草案的接口是 `claimReadyStep({workflowId,stepId,ownerToken,expectedRevision})`、`appendCheckpoint({workflowId,stepId,attemptId,expectedRevision,phase,evidenceRefs})` 和 `bindExecution({workflowId,stepId,attemptId,executionRef})`。它们只更新原存储里的编排元数据，不授予执行许可；事务必须拒绝旧 revision/fencing token。这些草案不是本轮已经实现的公开 SDK；本轮单 owner 的实际 createQueueJournal/appendQueueEvent/replayQueueJournal/createSingleOwnerQueue 接口只在应用 README 维护。多 owner 签名须在 P3 接线前随 owner 合同冻结。状态按“READY → LEASED → DISPATCH_INTENT → RUNNING → RESULT_PERSISTED → DELIVERY_INTENT → DELIVERED → COMPLETED”记录阶段；暂停/等待/FAILED/CANCELLED/UNKNOWN 是独立分支，不能把投影状态当派发依据。

第一单元接口：

```text
parseWorkflowHandoff(json, {now, expectedSource, expectedTarget}) → 深冻结的规范化 Handoff
createWorkflowHandoffKey({protocol,workflowId,stepId,handoffId}) → 上述四项的确定性 JSON 数组字符串
```

第一版只覆盖本轮有限纵向用例。Handoff 已实现，Receipt 为后续设计；封闭对象形状如下：新增适配器/字段必须显式升级或修订版本合同，不能接受任意额外字段：

```text
Handoff = {
  protocol: "opendesk.workflow.handoff.v1",
  workflowId, stepId, handoffId, attemptId, idempotencyKey,
  source: {adapter:"chatgpt-web", conversationId, turnId},
  target: {adapter:"codex-local", hostId, projectId, repoUrl, ref, baseCommit, threadId:null},
  returnTo: {adapter:"chatgpt-web", conversationId, turnId},
  objective, summary,
  evidenceRefs: [{kind, id, sha256}],
  allowedFiles, verificationCommands, expectedArtifacts,
  authorizationRef,
  limits: {maxSteps, maxHandoffs, deadlineAt},
  stopConditions,
  createdAt, expiresAt
}
Receipt = {
  protocol: "opendesk.workflow.handoff-result.v1",
  workflowId, stepId, handoffId, attemptId,
  execution: {adapter:"codex-local", hostId, threadId, projectId, repoUrl, ref, baseCommit},
  status: "completed" | "partial" | "failed" | "unknown",
  artifacts: [{kind, id, sha256}],
  checks: [{command, exitCode, logRef}],
  summary, remainingIssues, completedAt
}
```

第一单元校验值（字符串需非空且 trim 后不变，无控制字符；同一数组不接受重复项）：输入 JSON 不超过 32 KiB；身份 token 为 8–128 位 ASCII 字母/数字/`._:-`；其他标识为非空、无控制字符且最多 256 字符。文本 objective/summary 每项最多 4096 字符，remainingIssues 最多 16 项、每项 512 字符；引用最多 16 项，kind 仅 `durable-result/artifact/conversation-turn`、id 最多 512 字符、sha256 为 64 位小写十六进制。文件/产物路径各最多 32 项（产物至少一项且必须在 allowedFiles 内），单项最多 512 字符、仅相对 POSIX 路径，拒绝绝对路径、反斜杠、冒号、空/`.`/`..` 段；命令最多 8 项、单项 512 字符且不含控制字符，只作数据校验，不执行或插入 shell。

repoUrl 使用无凭据/查询/fragment 的规范 GitHub 仓库 HTTPS 地址，与 expectedTarget 完全一致；ref/baseCommit 与可信调用者提供的预期值一致（本仓库为 `refs/heads/main`，commit 为实际 40 位 SHA），不从模型输入决定 checkout。returnTo 必须等于 source；idempotencyKey 必须等于 `createWorkflowHandoffKey`，其本身不是授权。limits 为正安全整数，第一单元固定 `maxSteps=2/maxHandoffs=1`；时间为 UTC 毫秒安全整数，`createdAt ≤ now < expiresAt ≤ deadlineAt`，expiresAt 是交接准入期限，不代表任务期限或许可续期。authorizationRef 仅非空引用，权限有效性由后续可信层重新核验，解析通过不表示获准。

Receipt 必须匹配同一 workflow/step/handoff/attempt、预期 Host/project/repo/ref/baseCommit，threadId 必须为非空真实身份字段；完成时间不晚于 now/deadlineAt。checks 的 command 必须来自交接声明，exitCode 为整数或 null（未知），logRef 必须引用本次 artifacts 中的一项。`completed` 至少提供一项产物引用、所有声明检查且 exitCode 全为 0；这只是回执的结构一致性，仍须后续适配器独立核对实际线程、文件哈希、日志与退出结果。未知字段、错误协议/类型/范围/期限分别拒绝为 `E_HANDOFF_SCHEMA / E_HANDOFF_SCOPE / E_HANDOFF_EXPIRED`，绝不能由 completed 文本生成可信完成证明。

最小实施与验收：先写有效交接、额外授权字段、Google/错误目标、过期、幂等键篡改、跨仓库/跨原聊天交接、缺摘要/停止条件、路径穿越和超过大小上限的定向回归，再实现上述纯函数。Receipt 的未知退出码误报 completed 等回归留在其后续单元。运行 `node --test projects/webflow/tests/handoff-contract.test.mjs` 与该文件语法检查；不加载浏览器、不调用 Native、不执行命令字符串、不申请队列租约。第一单元交付的是可校验的数据合同，**不是 P1 外部闭环已完成**。

该纯合同单元已确认无既有应用/同职责路径，单独落在 WebFlow 应用并完成 120/120 定向测试与语法检查；不覆盖 P0 owner 的代码或资源。P0 owner `01a19720-f02d-7490-a696-8ad4f8a54221` 继续现有真实业务验证，不接管或重启其资源。本轮先红后绿完成纯 Handoff 校验与项目内测试，使用已完成的本地 HR‑6.1 Sol/xhigh 输出并经协调者审查；不接 Receipt、UI、队列或外部发送。用户随后明确“不强制 HR”，后续由当前任务直接推进，HR 可选，不改全局配置；Dot 额度归属未知，不声称免费。真实完成状态以项目 README 和工作记录为准。后续行为接线只在 P0 完成及明确确认 P1/P3 范围后推进。


### 10.7 当前单 owner 队列增量与可用边界

[WebFlow 应用 README](offline-modules.zh-CN.md)维护本轮具体 API、状态和最小计划，执行记录继续沿用原 workstream，不创建平行队列体系。数据单元已实现：单工作流至多两项、64 个有界事件；保存后读回才返回成功，存储不明封锁后续写；重启把已领取/派发意图/运行中的记录标 UNKNOWN，不自动执行。已知原执行身份可显式记入同一结果并确认；无映射则保持停止。相同幂等交接不再入队，同一项不得再次领取，其他项不能占用原执行/resultId。待执行取消与执行后取消请求分开。

离线验收得到 11 个队列用例通过，加交接校验共 131/131；测试包括保存→中断→恢复→拒绝重领→原结果对账→唯一完成、依赖、失败/取消、写入后丢 ACK、读回不一致、陈旧写和单实例重入。它们证明应用数据行为，不证明真实 AppStorage、跨宿主并发、运行时安装、浏览器动作或队列派发。LEASED 仅单 owner 的逻辑状态，没有原子租约/TTL/fencing；busy 与读前检查不是多宿主锁。真实结果引用的真伪仍由后续原执行权威/适配器核验。

用户要求“提示词触发后续队列”的最终手测目标已保留，但当前聊天只接已安装单任务；不把这两个离线模块冒称队列入口。P0 dev 复测完成后交付可复制的真实单任务提示词、安装审阅/一次预批准、预期动作/单次回传与故障排查。队列的两步集成仍需独立接线与有界验收，不在本轮暗中派发新 AI/仓库任务。最新指定 HR‑6.1 Sol/xhigh 的 dev 复测由既有 native owner 负责，不改全局配置、不编译 production。

### 10.8 当前聊天授权体验优化（2026-11-02）

用户同意优化并要求设置目标，当前目标为：发送约定命令，识别后一次确认；连续命令可先「允许本聊天」，减少与实际授权无关的条件。此授权覆盖 BR-05 的本节有界多次许可，不启动 P1/P3、自然语言脚本选择或用户消息直接触发。原生 goal 仅覆盖本次实现与最小验证。

**已实现的下一条用户操作：** 同一窗口保持 OpenDesk 侧栏打开，在正式 ChatGPT 聊天发送五字段命令；自动识别后点击「执行」或「允许本聊天」。也可先选择已安装脚本、核对自动填入的首页或填写精确目标后点「允许本聊天」，无需预先填齐参数、清空草稿、移除附件、结束 IME 或等待旧回答。实际执行仍要求完整合法候选。许可固定当前 tab/document/chat、安装快照与精确 targetUrl，30 分钟内最多 10 次，参数逐次按已安装 Schema 校验；识别后批准当前命令会执行并占一次。单独撤销与停止均阻断后续自动许可，旧单次预批准放在「更多请求方式」。

**边界与复用：** 归属为既有第一方可信 Bridge；Page 的 ISOLATED 按钮 → 可信 Side Panel Host → SW 原 trigger-ledger → 原 Authority/RunHost/Controller → durable result → 原聊天。未新建授权存储、Runner、SDK 或业务脚本。平台改动限 `chatgpt-fixed-bridge-{page,host}.js`、`chatgpt-bridge-trigger-gate.js` 和 `tool-shell.js` 原消息路由，对应测试归根环境合同；百度/Google Task 及 WebFlow 离线模块未改。保留并行 ScrapyJS 改动、现有 main、PID14813 watcher 与 `dist/development`，未提交、推送、重装或发布。

**必要保护：** 高级入口手动采用历史回复不会消费聊天许可或自动执行；仅 discovery 确认的新完整命令可自动匹配。批准等待期间保留新发现，空闲后复核原聊天、精确节点/文本和完整状态再采用一次。采用 ACK 未知或次数失配停止后续分配与自动执行，明确撤销回执后才恢复授权；不重放原候选。真实结果交付形成的 user turn 明确排除，AI 对该结果的续答即使带合法任务块也不自动执行。草稿/附件/IME 的结果发送保护、安装与来源核验、防重放、撤权和 UNKNOWN 均保留。

**当前证据：** 169/169 定向 Node 测试、四个改动 JS 语法检查和本次 diff 格式检查通过。独立只读复核提出的五处问题已补复现回归并修复，最终未发现新增可操作缺陷；因审查环境没有 LSP diagnostics，仅返回 COMMENT，未冒称正式 APPROVE。

持续开发环境真实 Chrome 扩展 `ccfcjegpkdlgbclopjmadlcjedelidmf` 已显示 serve 连接、指纹 `31571ba55e65`：输入自建草稿且参数缺 query 时授权成功，草稿原样保留。随后同一许可分别搜索 `OpenDesk Browser` 和 `browser automation documentation`，均返回 3 条真实结果，各向原聊天交付一次并完成 AI 续答，资源释放，次数 10→9→8；观察到目标搜索页自动显示及原聊天自动返回，临时许可已明确撤销。对应 run/result 为：

| 查询 | runId | resultId |
| --- | --- | --- |
| OpenDesk Browser | `9903a3ff-1b10-47b2-9b43-84aae6aa17e1` | `9bee37db-cc92-4887-85ed-87b033dbc33e` |
| browser automation documentation | `99f8facb-22c4-4b40-8096-439d2ba83ba1` | `bf6ef3e2-651e-4c02-8631-47fda055d460` |

本机补证：[摘要与源码指纹](../../../artifacts/webflow-approval-20261102/summary.json)、[定向检查日志](../../../artifacts/webflow-approval-20261102/targeted-tests.log)，均为本机临时证据。两轮原生搜索发生在最后 UNKNOWN 入口与结果 turn 保护补丁之前；这两处最终补丁由定向组件回归验证，随后在空闲聊天刷新加载，未将其完整原生异常复验标为 PASS。production、Google 新许可原生复测、完整异常矩阵及评分均为 NOT_TESTED，不阻塞本次核心开发收尾。

---

## 11. Web Flow V0.3.1 正式应用代码与测试增量（2026-11-02）

本节只记录本轮生产代码实施与证据，原 BR-01–12、AWB-01–08 和离线队列进度不重置。设计以并行线程已合入的 V0.3.1 为准：正式主导航为「概览 / 脚本 / 记录」，帮助和设置由顶部图标进入；流程不冒充已落地。当前 GitHub main 可读写，但不能查看用户 Mac 本地未提交改动，也未访问其 Chrome Development Tab。

### 11.1 原型功能 → 可信接口 → 目标代码 → 状态

| 用户交互 | 真实来源与映射 | 本轮实际状态 |
| --- | --- | --- |
| 在扩展中心打开应用 | 原 Sidebar Tool v2 沙箱、既有安装器；projects/webflow/tool.config.json + src/ui/index.html/main.js/style.css | SOURCE_IMPLEMENTED；需正式 JSON 经原安装器审阅安装才能打开 |
| 概览统计 | 两个应用配置已审阅固定 pin，tasks.read 安装核验 | 固定 pin 子集的真实可用性统计，明确不是全部已安装脚本 |
| 脚本管理列表 | 原 Task 安装身份 taskId/version/manifestHash/contentHash 与 installationId/generation；model.js + main.js | 两项固定 Task 实际读取状态；搜索、状态筛选、收藏、详情；未开放任意任务枚举 |
| 手动运行 | tasks.read({taskId})、tasks.start({clientRequestId,task,params})；宿主验证用户手势、Origin、安装身份和 Authority | 正式调用已编码，不模拟网页成功；Chrome 实运行仍 NOT_TESTED |
| 停止与对账 | tasks.read({clientRequestId}) / tasks.stop({clientRequestId}) / 原 RunHost | 绑定同 iframe 同请求，区分 running、unknown、result 和资源释放；UNKNOWN 不自动重试 |
| 记录 | Controller result/outcome/value 由原委托快照投影；本工具 storage.local 写后读回最近 12 条摘要 | 区分运行完成、网页业务状态、持久结果与原聊天/AI 续答未观察；不冒充全局历史 |
| 设置 | storage.get/set 仅持久化本应用收藏与主题 | 真实已接入；总自动授权/逐任务 Web Flow auto-grant 暂无合法公开 API，不展示假开关 |
| 流程与原聊天交付 | 既有离线 queue/handoff 与 ChatGPT Bridge 分别保持唯一 owner | 未接真实多步骤执行与跨 iframe / AI 原聊天交付；未更改五字段 intent v1 |

不复制 Task Catalog、Installer、Runner、Authority、Bridge、任务数据库，也不向沙箱引入宿主私有存储/React 代码。依赖仓库固定共享 React 19.2.0 Sandbox Runtime，工具自身根挂载于安全 iframe。

### 11.2 文件与 Git commit 记录

| 变更 | 直接提交到 main 的 commit |
| --- | --- |
| projects/webflow/tool.config.json：沙箱 v2 和百度/Google 两个固定任务 pin | 75b4a0309abce4e220a6cefd856023efd3153421 |
| projects/webflow/src/ui/model.js：运行与结果纯投影 | f414bc25550650d30ae2c3396c25d158e9c20aef |
| projects/webflow/src/ui/index.html：安全 UI 挂载 | b2c0eae6557cb016fe94984f40b1543b74b7669e |
| projects/webflow/src/ui/style.css：窄侧栏、明暗主题、焦点 | 8d6ac942baff2e800cd38cbdcde52def96800163 |
| projects/webflow/src/ui/main.js：主 UI 与业务委托 | 02dea96a4c9b091f7e6c2712c4703b410a33e1a3；修复语法 ab5ab463fc4cb845c4127ee084eb6da97f6d678a |
| projects/webflow/tests/webflow-ui.test.mjs：pin/结果/筛选/原打包器测试 | d0314578e46cf7988ff5bc21dcca6f5c6938c956 |
| projects/webflow/app.ci.json：接现有 App CI | 40f58b52cd48c10407e28ac0bcaa6058f3aed63a |
| .github/workflows/webflow-package.yml：原打包器 + 受控生成；手动发布才可写正式包 | 21ee043a96adb1406c429505c49ffe06ba5559d5；并发 CAS afebc899fe33271d739b6d20c899d6b722f7f3e5；显式晋升 79b37c79de55ebdab07153ccb9203e769a3cb771 |
| projects/webflow/README.md：更新实际入口和功能限制 | 4fb89e39c25cda682ea80dd8035fe3539f30f744 |

仅 Web Flow 自身与一份专属 CI 门禁发生修改；其他并行项目和原 V0.3.1 预览未覆盖。

### 11.3 实测门禁、证据等级与剩余任务

- 2026-11-02 项目 CI 第一次运行 41335824089 失败：node --check projects/webflow/src/ui/main.js 在第 342 行报 SyntaxError，exit 1；源码随即修复。
- 第二次运行 41335988853：node --check model.js/main.js PASS；node --test projects/webflow/tests/webflow-ui.test.mjs tests/environment/task-delegation-package.test.mjs 实际 9/9 PASS、exit 0；原 build-sidebar-tool.mjs 生成 37,986 bytes candidate，原 --promote-from 与 --check-project 在 CI 工作区通过，SHA-256 为 869cd4bfd1986ed61dc519252c939d79d4be983835a9c9acdd13d7fff08e9411；但 GitHub main 被另一线程更新，非快进 git push 被拒，避免覆盖并行成果。第三次运行 41336225689 使用文件级条件写入，完成全部测试、晋升及远程读回，success，正式文件 projects/webflow/webflow.opendesk-tool.json 已提交到 main，Git commit 8a1cf108a6d0a2538f64eb58a10cfc0a0705090c，内容 SHA 保持不变。之后门禁变更为仅 workflow_dispatch 显式发布，普通 push 仍可验证候选。
- 原 OpenDesk App CI 在 commit ab5ab463fc4cb845c4127ee084eb6da97f6d678a 的 workflow 41335988885 为 success；它不构成真实 Chrome 安装、授权、网页或原聊天交付证据。
- SOURCE_IMPLEMENTED = 已完成（本轮代码已入 main）；COMPONENT_TESTED = 专属 Node 及原委托包 9/9 PASS，主线 App CI success；BUILD_VERIFIED = 原唯一 builder 生成候选、晋升、check-project 及 GitHub 正式包读回均已通过（仅包级）；CHROME_TESTED = NOT_TESTED；BUSINESS_VERIFIED = NOT_TESTED；RELEASED = NOT_RELEASED（提交可安装 JSON 不等于用户安装或生产发布）。
- 下一步在本机 npm run dev + Development Extension Center 审阅/安装/打开 Web Flow；安装对应固定 Task，在真实网站授权并手动运行，核对原 RunHost runId/resultId/结果与 UNKNOWN；实测键盘、320/360/440/580px、暗色/浅色、重载、权限撤销、两次快速点击；原 ChatGPT Bridge 的聊天交付独立取证。没有这些，不应给 95+ 实测验收分。
- 后续才针对全局 Task 枚举、跨实例持久历史、逐任务自动授权和持久工作流补最小公共 SDK 能力评审，不复做 UI 原型或并行 Owner 的 Bridge 协议。

## 12. ChatGPT 网页触发本地脚本：入口路线审计与最小增量（2026-11-02）

> **性质：触发机制研究、已读源码事实与条件设计；不是新增入口已交付。** 本节继续使用 `OD-AI-WORKFLOW-BRIDGE`，不替换第 6 节当前产品断点，不接管 V0.1 持续授权、V0.2 编排恢复、V0.3 UI 或本地验收。审计基线为 GitHub `main@9b91ebb6a9ed54bad8ce9ca24382ed4fc3a858c4`；本轮未访问用户 Mac、Chrome、实际 Tunnel 或二进制。本节外链在 2026-11-02（Asia/Shanghai）检索并打开。

### 12.1 结论与原始目标

**可以触发。** 正确的关系是：ChatGPT 提出结构化请求，经已允许的入口交给 OpenDesk；OpenDesk 核对已安装任务、当前授权与参数，再执行并返回真实结果。打开 URL 只建立导航，不能直接赋予网页本地执行权。Native Messaging 与 MCP 是通信路径，不能替代 Task 授权。

目标仍是“官方 ChatGPT 原对话 → 明确触发请求 → 已安装、已验证、已授权脚本 → 持久真实结果 → 正确的原对话”。当前可直接引用的执行类型是已安装 **Controller Task**；不能把“存在 Native Messaging”推成所有本机 .sh/.py、任意可执行文件、文件系统或桌面动作都已开放。另有受限 [localTasks](../../../docs/api/local-task-bridge.zh-CN.md) 合同，但不是通用 shell，也没有据此证明它已接到本轮 ChatGPT 入口。

推荐分两层：

1. **现有产品主线继续选 C。** 已有发现、安装核验、一次触发、防重和原聊天交付接线；持续授权缺口由 V0.1 owner 完成。本轮不复制调度/授权/执行系统。
2. **新的工具调用入口优先验证 B。** 官方 Secure MCP Tunnel 可接本地 stdio/HTTP MCP，减少依赖 ChatGPT 回复 DOM 的发现与回填。但必须补齐/验证“仅调用已安装任务”的工具投影，以及调用者、会话与恢复边界。
3. **A 仅作为可选的明确点击入口。** 复用现有候选和 gate。没有必要为它增加 URL 即执行、本地 HTTP 命令服务或新 Native host；当前也不新增 UI。

### 12.2 真实仓库事实

下面的“源码已核对”只代表当前基线存在该逻辑；不代表本轮运行成功。

| 能力 | 实际文件与符号 | 已见事实与限制 |
| --- | --- | --- |
| 五字段候选 | [chatgpt-task-request.js](../../../src/native-agent/chatgpt-task-request.js)，旧 `validateChatGPTTaskIntent` / 新 `validateWebFlowTaskIntent` | 原审计对应旧手动/五分钟路径：严格接受 `opendesk.task.intent.v1`，仍拒绝将 Web Flow 名称作为它的别名。**后续 V0.1-R2 已批准单独的持续自动路径**：`WEBFLOW_TASK_INTENT_PROTOCOL` / `validateWebFlowTaskIntent` 接受 `webflow.task.intent.v1`，不是旧协议改名或兼容别名。两者同为 protocol/candidateId/taskId/targetUrl/args 五字段；旧任务安装 pin 不变。当前自动样例见第 12.11 节；旧入口回归仍为 `tests/environment/chatgpt-task-request-r1.test.mjs`。结果格式保持 `opendesk.task.result.v1`。 |
| 新回复发现 | [chatgpt-task-discovery.js](../../../src/native-agent/chatgpt-task-discovery.js)，`createChatGPTTaskDiscovery`；[chatgpt-bridge-site.js](../../../src/native-agent/chatgpt-bridge-site.js)；[workspace-chatgpt.js](../../../src/native-agent/workspace-chatgpt.js) | 核对新用户轮次、完整/空闲回答与 DOM 身份；历史加载、流式片段、重生成及错误上下文不直接准入。DOM 仍是不可信候选来源。 |
| 网页入口 | [chatgpt-fixed-bridge-page.js](../../../src/native-agent/chatgpt-fixed-bridge-page.js)、[manifest.json](../../../manifest.json) | 已有手动/一次预批准与自动发现；manifest 在 chatgpt.com 主 frame 声明 ISOLATED Bridge 产物。构建可按市场渠道生成 externally_connectable，不能只看根 manifest 推断最终产物。 |
| 已安装任务核验与执行 | [chatgpt-fixed-bridge-host.js](../../../src/native-agent/chatgpt-fixed-bridge-host.js)，`resolveSelection`、`normalizeSelection`、`handle` | 实读 Task Catalog/resolveInstalledTask、版本/hash/安装代次、单 Origin 和 paramsSchema；复用原 host.start。通用已安装任务路径不是仅限两项硬编码任务，也不天然等于只读。 |
| 一次触发与撤销 | [chatgpt-bridge-trigger-gate.js](../../../src/native-agent/chatgpt-bridge-trigger-gate.js)，`preapproveNext`、`reserve`、`assertConsumed` | chrome.storage 持久触发账本，执行前标 consumed；下一候选预批准期限为 300000ms，绑定确切参数、目标、安装与回答基线。持久账本不是长期 auto-grant。新候选墓碑有上限，不能承诺无限后台工作。 |
| 结果回原对话 | host 的 `verifyChatGPTTaskDurableResult`、`checkDelivery` 与 page 的 deliver 处理 | 核对 run/result/revision/hash、原 tab/document/会话与回答；发送未知不补发。结果持久化、用户消息送达、AI 续答各自有状态；completed 不证明业务成功。 |
| Native 已安装任务入口 | [host-adapter.js](../../../src/native-agent/host-adapter.js) 的 `run.start` installed-task 分支；[native-installed-tasks](../../../docs/api/native-installed-tasks.zh-CN.md) | 已有 `source:{kind:'installed-task',taskId,version,sourceHash}`。可信端 resolve 后传原 expectedTaskGeneration/expectedTaskInstallationId 与 Authority；远端不得自报这两项取得权限。目标必须匹配该 Side Panel Host 当前真实文档，使用 borrowed target；不自动继承 Bridge 的 owned 新标签页行为。 |
| 共同执行与安装授权 | [run-host.js](../../../src/run-host.js)、[authority.js](../../../src/platform/host/authority.js)、[Task service](../../../src/platform/tasks/service.js) | RunHost 转交安装预期身份；Authority 聚合原 Controller/Task 方法；Task service 已有安装、停用、撤销、代际与运行授权核验。这些是共同底座，不新增对应系统。 |
| Native 防重与查询 | [service-worker.js](../../../src/native-agent/service-worker.js) 的 reserve/readAdmission/assertRun；[cli.mjs](../../../native-agent/cli.mjs) 的 `requestAgent` | 现有请求摘要、派发前 OUTCOME_UNKNOWN 记录、`request.get`/`run.get`、同注册 Host 归属。不是按 ChatGPT 用户/对话隔离的完整 MCP 账本。 |
| 当前 MCP | [mcp.mjs](../../../native-agent/local-dev/mcp.mjs)，`serveMcp`、`MCP_TOOLS` | 七项 opendesk.dev.* 面向显式授权的本地开发源码；不等于已安装 Task 的远端产品入口。可注入 tools/dispatch 复用 stdio 包装，但自定义 dispatch 路径跳过内置 validateArgs，业务投影必须自行严格验证。 |
| 已有 Tunnel Demo | [feasibility.mjs](../../../native-agent/local-dev/feasibility.mjs)、[MCP 文档 R1](../../../docs/api/mcp-local-development.zh-CN.md#r1面向-chatgpt-的受控投影开发候选) | 已有 probe/result/write_field 窄投影与 Tunnel 配置说明。它运行固定开发 Controller，不是已安装百度任务；状态文档仍把真实 Tunnel 闭环记为 NOT_TESTED，不能重复开发或提升证据等级。 |
| 本机差异 | native-installed-tasks 文档中的 Go 实测记录 | 历史 installed-task run.start/run.get 有原生记录；历史 Go task.list 有 allowlist/连接关闭缺口。当前用户二进制是否已修复，本轮未知。不能把 Node 源码能力等同于已安装 Go 版本。 |

**特别缺口：** `serveMcp` 目前只调用 `dispatch(name,args)`，未向投影传入工具请求的可信 caller/session 上下文；共享 stdio、JSON-RPC id、clientInfo.name、进程内 Map 和“约定只打开一个聊天”都不能证明用户/对话隔离。现有 feasibility.result 的进程内归属检查也不能充当多用户授权。独立投影不能通过模型自报 conversationId、approved 或 Host registration 来补这个缺口。

### 12.3 三条路径比较

| 维度 | A：网页交互/链接 | B：MCP + Secure MCP Tunnel | C：现有 Web Flow |
| --- | --- | --- | --- |
| 技术可行性 | 点击请求可行；URL 本身不能调用任意 Extension/本地脚本 | 官方接入路径可行；本仓库 installed-task 工具投影与身份接线待补 | 已有源码、历史脚本/Bridge 证据；当前候选仍按原 owner 验收 |
| 复用 | 必须落回现有候选/gate/执行链 | 复用 serveMcp、requestAgent、Native installed-task、Authority/RunHost | 直接复用已有闭环 |
| 是否需要点击 | 手动入口需要；链接展示/加载不算执行批准 | 安装/连接及适用确认需要；后续由工具权限/上下文决定 | 手动需要；当前一次预批准后的匹配候选可自动 |
| 自动触发 | 需要扩展观察器和已批准触发范围，实质接近 C | 模型可发工具调用；不保证永远免确认或持续后台执行 | 已有新回复自动发现；持续 auto-grant 不在此快照完成 |
| 安全授权 | 导航、isTrusted、origin 都不能替代 Authority | Tunnel 控制面、应用调用身份、Task 授权分别校验 | 原来源锁、安装 pin、一次消费及现有 Authority |
| 实现复杂度 | 复用已有按钮低；自建 URL/localhost 服务反而增加范围 | 传输可复用；身份隔离、持久关联与本机差异是实质工作 | 新触发入口无需新增；V0.1 缺口归原任务 |
| 维护成本 | 回复/页面交互和 DOM 变化；自定义协议还涉及 OS/浏览器 | 维护 MCP schema、账户政策、Tunnel 进程与版本；减少 ChatGPT DOM 接线 | 主要是 ChatGPT DOM、当前 Host 生命周期与原回填 |
| 推荐程度 | 可选人工入口，不单独建执行通道 | 最值得独立验证的新入口；前置条件未满足时不派发 | 当前产品首选主线，不重复开发 |

A 的边界依据：[Chrome content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)、[externally_connectable](https://developer.chrome.com/docs/extensions/reference/manifest/externally-connectable)、[Native Messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)。普通 ChatGPT 回复/Markdown 不具备任意 JavaScript 或 chrome.* 执行权；宿主注册的交互组件只能使用宿主支持的能力，不能把某次浏览器工具动作推广为任意网页权限。Native Messaging 只在扩展页/service worker 可用，需注册 host 与精确 allowed_origins；没有“每次 Native 调用必需点击”的通用保证，是否自动执行由现有授权与 gate 决定。

更具体地，[官方组件 API](https://developers.openai.com/plugins/reference) 提供 `window.openai.openExternal` 打开经审查的外部链接，也提供 `window.openai.callTool` 从已注册组件调用 MCP 工具；它们属于插件组件的宿主桥接能力，不能粘进普通 Markdown 就获得。若将来需要“ChatGPT 卡片按钮”，应优先让按钮调用同一个受限 MCP 工具，这只是 B 的交互入口，不新增第四条执行链；本轮不实现该 UI。

**A 的参数传输建议：** 候选仍使用原结构化内容，入口只引用扩展已识别候选，不在 URL 放密钥、源码、授权标记或完整敏感参数。不使用 GET /run?command=...。GET 仅打开说明/候选预览，执行仍由现有受控消息和授权链完成；[HTTP safe method](https://developer.mozilla.org/en-US/docs/Glossary/Safe/HTTP) 的预取/爬虫语义不能当执行意图。没有官方产品合同证明普通回复支持任意自定义 URL scheme、自动导航或直接 Extension API，故不以此作为产品前提。

B 的官方依据与条件：

- [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) 支持本机出站 HTTPS，转发本地 stdio/HTTP MCP；不要求把现有 stdio 改成公网 HTTP。需要目标 Platform 组织与 ChatGPT workspace 关联及相应 Read/Use/Manage 权限。Tunnel 不授予任务权限，不等于公共插件分发方案。
- [Add custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server) 支持网页接入读/写工具，无需把每个工具伪装为 search/fetch；写动作默认确认，记住批准受会话、刷新、账户与工作区策略影响。不得通过 readOnlyHint 虚报或 API 的 require_approval 配置规避网页确认。
- [当前帮助页](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) 区分完整 MCP 的 Business/Enterprise/Edu 与 Pro read/fetch；具体账号/灰度未验证。新 Plugins 流程不要求先开旧 Developer Mode；不要仅按过时 UI 路径承诺可用。
- 默认 Tunnel 请求总预算为 120 秒（排队也计入），进度通知不续期；包络 10 MiB 不改变现有 Bridge 结果上限。必须以实际路径最小上限处理结果，不静默截断。
- [Plugins reference](https://developers.openai.com/plugins/reference) 公开 openai/session 等关联 metadata；它不是权限凭据，也不是任意聊天写入地址。身份须来自已验证传输/应用认证，按 [认证文档](https://developers.openai.com/plugins/build/auth) 核查。网页不支持拿任意自定义 API key 直接替代 app 认证；Tunnel runtime key 不得进聊天或工具参数。

### 12.4 推荐调用链与复用边界

C 保持：原对话完整候选 → discovery/严格 parser → Bridge 安装核对与原一次触发账本 → 原 Authority/RunHost/Controller → 原 Durable Result → 原 conversation/document/answer 核对 → 单次交付 → 观察 AI 续答。

B 的**条件设计**：原对话 MCP tools/call → 官方 Tunnel → 本机受限 MCP 投影 → 现有 Native requestAgent → 已登记 Side Panel Host → installed-task run.start → 原 Authority/RunHost/Controller → 原持久结果 → 原 MCP 响应。

这两条路径共享任务与执行底座，现有入口账本仍不同；不能声称目前跨入口已有统一去重。**同一业务操作只选一个入口和一个交付通道。** 这目前是实施/验收前置，不是已存在的跨入口锁。B 演示前须在原可信 Bridge 入口撤销该测试对话中匹配的待执行/一次预批准请求并确认撤销回执；存在已准入、运行中或 UNKNOWN 的同一业务操作时先对账，不能启动 B。整个受协调 Demo 窗口不得重新批准匹配的 C 请求，B 运行中或结果未知时继续保持隔离，直到原操作终止并完成对账。只告诉模型不输出候选不算排他证据，也不能把一次撤销快照升级成产品级并发保证。不同时发可执行 Web Flow 候选和 MCP start；MCP 超时后不切到 C 再跑。未来跨入口接力需要原 owner 统一稳定操作身份与持久关联，本轮不另外建一套。

B 的新增价值是官方工具发现、结构化参数和工具响应，无需把结果再次填入 ChatGPT composer。同步响应由原 MCP 调用返回；后续查询仍须验证调用者及会话。不能用 Responses API 的 conversation_id/previous_response_id 推断可以写入用户既有网页对话。MCP Events 等异步唤醒能力不进入本轮最小 Demo。

### 12.5 最小 Demo、最少文件与前置缺口

**第一步不写新代码：** 核对本机既有 MCP/Tunnel 配置与 tools/list、实际 Chrome/Native 版本、固定百度任务的安装回执及本轮目标。已有 feasibility Demo 只用于理解/复用传输结构，不能重新开发 probe/write_field，也不把其开发源码运行当成本轮 installed-task 验证。

**最小新业务：** 一个窄 MCP 入口调用已有 `baidu.search.top3`，另一个只读入口读取它自己准入的原请求/结果。名称如 `opendesk.webflow.start`、`opendesk.webflow.result` 仅为拟定名称，当前不存在。首版 taskId 固定为此百度任务、limit 固定 3；query 使用该受审版本的窄参数 schema，最终仍由原 Host/Authority 按真实安装 manifest 校验。注意 Native task.list 不返回 paramsSchema：投影只能读取已核对 manifestHash 的正式任务包/安装审阅产物，或使用已被证明存在的公开 schema 接口；不能读宿主私有库、猜参数范围或把 task.list 说成已有该字段。包的版本/sourceHash/manifestHash 不匹配即拒绝，更新后需重新核验。版本/sourceHash/manifestHash/安装身份、registrationId、目标 tab/document 来自本机可信读取，模型不传源码、路径、Host、授权标记、任意 taskId 或 arbitrary native method。

**审计包实例：** 当前仓库 [baidu.search.top3.v1.opendesk-task.json](../../../examples/tasks/baidu.search.top3.v1.opendesk-task.json) 声明 taskId=baidu.search.top3、version=1.1.1、query 的 minLength=1/maxLength=120、limit enum=[3]、deadlineMs=60000。它提供可核对的窄 schema 来源；不能把仓库包版本当作用户本机已经安装的版本，现场仍须核对真实 manifestHash/sourceHash。

**拟定工具参数和操作键：** start 只接受 `{operationKey,query}`，result 只接受 `{operationKey}`；operationKey 是一次有意操作的关联键，不是授权凭据，首次调用前确定，原 tools/call 转录保留它；同一次重试/查询必须复用，只有明确的新任务才产生新键。拟定 operationKey 为 16–80 位 ASCII，匹配 `^[A-Za-z0-9][A-Za-z0-9._:-]{15,79}$`，不作隐式裁剪或大小写转换。服务端对结构 `{projection:'webflow-installed-baidu.v1',principal:可信主体,conversation:可信原会话,operationKey}` 复用 `agentCanonical/agentDigest` 求 SHA-256，生成 `wf-mcp-v1:<64位摘要>` 的稳定 requestId，不能用含糊字符串拼接或模型自报会话。请求摘要继续按原 Native 合同计算，不以操作键摘要替代。派发前须在原获准元数据中原子保存完整规范化封套、摘要、Host/目标和交付归属，不能使用 requestAgent 的默认随机 UUID。相同键不同 query/封套拒绝；result 不接受任意 runId，而是从当前可信身份命名空间找到原封套，再 request.get/run.get。第一次 ACK 丢失仍以原 operationKey 查询；若该映射无法持久存储/恢复，则真实执行保持 BLOCKED，不能每次重新读取当前 target 重建请求。

**本次许可上限：** 本机可信配置固定中性公开 query（示例“OpenDesk 浏览器自动化”）、任务/来源/目标、`expiresAt` 和 `maxAdmissions=1`；有效期建议为批准后 5 分钟，这是新 Demo 的拟定准入范围，不冒充现有 MCP grant。准入名额与原请求映射在获准元数据中原子消费后才派发；新 operationKey 不续期、不加名额。期限或名额用尽后，只允许仍具查询权限的原请求结果查询；后续执行需新的明确批准。若原有接口不能落实该原子预算，则实际派发保持 BLOCKED，不另建 Authority/授权库。query 不自动夹带聊天中的私密资料。

**Native 响应到 MCP 的最小合同：** requestAgent 解析传输，并可能正常 resolve 一个含 error 的封套；Promise resolve 不代表准入或业务成功。投影先校验 v/kind/requestId 与 result/error 恰有一个，再分派正常值或受控错误。result 在披露前检查原调用归属、`resultDeliveryDenied`、原 run/revision/sourceHash、Authority 目标与受控导航身份、唯一 controller-result/resultId 和实际 outcome；复用原 Codec 解码，并按百度结果字段白名单和字节上限投影，不直接转发 snapshot、日志、路径或诊断。可参考既有 session.mjs 的校验模式，但不能复制其要求 sourceKind=draft 的开发会话来冒充 installed-task。

| 返回类别 | 应表达的事实 | 禁止混淆 |
| --- | --- | --- |
| start 正常受理 | operationKey、原 requestId、已知 runId、准入状态与 PENDING/UNKNOWN | PENDING 不是业务完成或结果交付 |
| result 正常读取 | 原准入状态、实际 run/outcome、校验后的有限业务值、结果是否完整和释放状态 | completed 不等于 outcome.ok，更不替代业务字段 |
| 工具/Native 错误 | 受控 code/message/phase、原请求身份和诚实的 outcome；经原 serveMcp 错误通道标 isError:true | 不把含 error 的封套作为成功数据，也不透出本机诊断 |
| 查询失败 | 本次查询失败；原操作状态按已有证据保留，未知则 OUTCOME_UNKNOWN | 查询的 NOT_DISPATCHED 不是原 run.start 未派发；无故障证据不得改写旧运行 |

适配器须先将原始异常映射为安全的错误再交 serveMcp；其现有通用 catch 会输出 message/location，不能直接抛带路径的原始诊断。若共用包装不能表达必要状态，由原 MCP owner 审查最小投影接口，不复制一套 server。

不改其他 owner 时，**预先在对应 Side Panel Host 选择已授权的真实百度页面**。Native 当前借用该精确文档，不能把该需求偷偷变成自动新建标签页/自动跨文档绑定。结果经 MCP 回原调用，不再调用 Bridge composer。

| 拟定文件 | 最小职责 | 条件 |
| --- | --- | --- |
| `projects/webflow/src/adapters/installed-task-mcp.mjs` | 固定工具 schema、严格参数校验、MCP 结果投影，复用 serveMcp | 独立本机进程入口；不打包进沙箱 UI，不新增 MCP 传输实现 |
| `projects/webflow/src/adapters/native-installed-task.mjs` | 仅封装原 requestAgent 的必要固定方法、可信任务/目标核验、原请求查询及安全结果/错误投影 | 不是 Runner、授权库、任务目录或原始数据库访问器 |
| `projects/webflow/tests/installed-task-mcp.test.mjs` | 新入口的拒绝、重复、未知、归属与结果投影回归 | 只覆盖新边界，不重复 V0.1 核心测试 |
| 现有本执行计划第 12 节 | 接线状态、依赖、证据、下一步 | 不按聊天再建总方案 |

上述三项源码/测试路径仅为建议；实施时先查当前 main 是否已有同职责文件。**不能承诺只改这三文件就完成生产接入。** 下列缺口必须先证明满足；需要公共接口增量时由对应 owner 处理：

1. **可信调用上下文。** 现有 serveMcp 未传 caller/session；如需要共享多对话入口，复用其唯一包装，由 MCP owner 审查最小的带上下文 dispatch 接口及定向测试，不能把模型参数作为补丁。必须证明实际传输/应用认证得到的主体、该主体到本机允许任务的绑定、宿主提供的原会话关联，以及缺失/伪造/冲突上下文拒绝执行和披露；单纯透传 _meta 不是完成证据。只有已验证传输来源的 metadata 才能用于关联；应用身份和原 Authority 继续独立。无法证明则拒绝执行/跨调用结果读取，不以“单用户约定”冒充隔离。
2. **持久关联。** 原 Native ledger 已有 method/摘要/Host/run，但没有完整的 MCP principal/conversation/原请求封套映射。需要的少量关联数据应进入原有经批准持久元数据设施，只引用原 Run/Result；没有合法接口就记录能力缺口，不能另建任务数据库。进程内 Map 不证明重启恢复。
3. **安装与撤销。** Native trusted resolver + Authority 负责最终准入；入口只能收窄范围，不能扩大。长期投影必须对原批准的安装代际变化失效。这里还有明确的原子性缺口：现有 installed-task RPC 只接受 taskId/version/sourceHash；先 task.list 比对旧代际再 run.start，不能封住中间同版本/同 hash 卸载重装的窗口。Host 会解析当前代际，Authority 保护的是这次解析之后的竞态，不能代表 MCP 的旧安装批准。若本次许可要求冻结原 generation/installationId 到最终准入，需要 Native/Authority owner 的最小原子比较合同；不能通过第二次读取或增加模型参数宣称解决，也不由本项目绕过。最小单次 Demo 只能按原 Native 当前合法安装授权和本次确认测试，不宣称跨会话持续 grant；严格冻结原安装代际的验收在该缺口解决前保持 BLOCKED。旧 Go task.list 不可用时，历史安装回执只证明历史 pin；无法可信复核当前身份则不开放长期自动执行。
4. **实际账户/宿主。** Tunnel app 写调用资格、原 Native 配对与网站授权、真实 Host 存活和目标身份都要现场核对；不能通过更换扩展 ID、重装 Go、宽化来源或伪造 Bridge sender 来绕过。

只有前置条件满足，才执行一次搜索；否则只交付工具发现/离线适配与准确缺口，不说闭环通过。**默认采用短 start 准入响应 + 原会话有限次 result 查询**，不等待整个脚本完成，也不承诺 ChatGPT 会持续后台轮询。每次本机调用设置显式短等待预算；例如准入 10 秒仍是待现场核验的配置，不是排队后还剩完整 120 秒的保证。Native requestAgent 默认 145 秒、service-worker 派发等待 135 秒均不能直接沿用作 Tunnel 的成功保证；本机等待超时且可能已派发时保留 UNKNOWN，后续只查原请求。同步最终结果若恰好在原 start 的预算内返回，才记为“原 start 最终交付”；默认异步路径的最终结果返回原会话内携带原 operationKey 的后续 result 调用，两者证据分开。当前 Native 消息上限 60 KiB，浏览器 Native admission ledger 上限 256 条（满额拒绝，没有在该入口自动清理）；MCP stdio 单请求上限 64 KiB。均来自原 protocol/wire/serveMcp，不能按 Tunnel 的 10 MiB 扩张既有边界；最小 Demo 不自动删除旧账本腾空间。

### 12.6 安全、失败恢复与验收证据

| 情形 | 要求/复用处理 | 不能声称 |
| --- | --- | --- |
| 伪造或篡改输入 | 入口严格 schema、上限、固定任务/站点；可信端重新解析安装与 paramsSchema | origin、clientInfo、nonce、runId 或 JSON 中 approved=true 本身是授权 |
| 双击、重复 tools/call | 业务 requestId 与规范化原封套稳定；原 ledger 确定重复或冲突；并发不得第二次入场 | MCP JSON-RPC id 就是永久业务幂等键 |
| 参数或目标变化 | 同操作键内容不同拒绝；首次派发前固定原 target/document/Host | 重试时重读“当前页面”后换 target 再提交仍是同一次操作 |
| 丢启动 ACK/超时 | 保留原 requestId、requestDigest、registrationId；request.get 对账，拿原 runId 后 run.get | 超时表示没执行、NOT_FOUND 表示没副作用 |
| MCP 断连或进程重启 | 从获准的持久关联读原请求；映射缺失则停止并人工核对，不创建新 ID 重跑 | 旧 Map、TTL 到期或 MCP 重启自动安全恢复 |
| Side Panel/Chrome 重建 | request.get 可只读返回原 admission 与 hostAvailable；run.get 仍依赖原活 registrationId，原 Host 消失时交原恢复 owner 处理 | 查到 admission 就能让新 Host 接管旧运行或读回原结果 |
| 撤权/停用/升级 | 原安装/Authority 与入口绑定再次检查；阻止后续准入及不允许的结果披露 | 已发生的点击/提交因撤权自动回滚 |
| 原聊天变化 | C 重核 conversation+tab+document+answer；B 从可信请求上下文关联，结果只返回匹配原调用/查询 | tabId、同源或“最后打开聊天”可代替会话 |
| 多入口 | 一操作只选 C 或 B，未知时不切换另一入口执行 | 两个现有独立账本已经跨入口 exactly-once |
| 结果完成 | 真实 run/result/revision/hash + 原任务 value/业务证据；交付和 AI 续答另记 | completed、HTTP 200、工具无异常或 resultPreview 等于搜索业务成功 |
| 结果里的网页文字 | 视为不可信数据、限定返回字段及长度；不执行其指令 | 回传内容可自动变成下一条授权任务 |

防重目标是受控一次准入/一次交付及未知时停止，不承诺任意外部网站可提供数学意义的 exactly-once。重试必须查询原身份；停止请求也不能代替真实 retirement/released 证据。设备休眠、浏览器关闭或 Side Panel Host 消失会影响运行能力，MCP/Tunnel 不使原 Host 永驻。

### 12.7 阶段任务与独立退出证据

这些是本节新入口的阶段，**不是**重复接管 AWB-01–08。

| 阶段 | 本节 owner 做什么 | 退出证据 |
| --- | --- | --- |
| 触发路线核验（本轮） | 固定 main、读实际源码和官方文档、明确 A/B/C 与责任边界 | 本节、准确源码链接、官方来源、独立 AI 评审；仅文档证据 |
| 本机接入预检 | 本地 Codex 先核对已存在配置、当前工具和本机版本；不重装/重建/重复跑旧有效测试 | 实际 app/Tunnel 可见性、工具 schema、Native 状态、已安装百度 pin/目标；缺项明确 BLOCKED/NOT_TESTED |
| 安全窄投影 | 只有必要时实现上表最小项目文件，公共 context/存储缺口交对应 owner | 严格 schema、错误 task/来源/权限拒绝、同键不同参数、跨会话拒绝、未知不重放的定向证据；无实际调用者隔离不能越级 |
| 一次真实搜索 | 一份已授权候选从 MCP 入场，同安装任务操作百度 | MCP 调用、Native requestId、runId/resultId、实际 query/结果和业务状态；同步 final 回原 start 或异步 final 回原会话的 result 调用分别留证，另证资源释放；PENDING 与模型复述不算业务交付 |
| 入口可靠性 | 只测新入口新增风险：重复调用、撤权、丢 ACK、错误会话、原目标漂移 | 原 run 查询、无第二次准入、错误会话无结果、原生拒绝回执；测试变化只复验受影响项 |
| 交接 | 更新本节而非全局替换其他 owner 进度 | 明确 SOURCE/COMPONENT/CHROME/BUSINESS/DELIVERY 状态、仍有风险和唯一下一步 |

本轮状态：SOURCE_REVIEWED；OFFICIAL_DOCS_REVIEWED；新增 MCP 投影 NOT_IMPLEMENTED；账号/Tunnel/本机 Native/百度新入口/跨会话隔离 CHROME_NOT_TESTED。既有用户提供的百度/Google 成功返回作为历史线索保留，不冒充本轮同候选闭环证据。

### 12.8 给本地 Codex 的独立实施提示词（仅选择 B 的新入口时使用）

> 原始目标：用户在官方 ChatGPT 对话调用 OpenDesk，本机只执行已经安装、验证并授权的自动化 Task，真实结果回同一工具调用/正确原对话。项目 shopable-ai/opendesk-browser；本机 /Users/shopme/Documents/workspace/opendesk-browser；唯一业务目录 projects/webflow/；检索词 OD-AI-WORKFLOW-BRIDGE。
>
> 本任务只做“已安装百度 Task 的受限 MCP 入口”。不要接管 Web Flow V0.1 持续授权、V0.2 工作流恢复、V0.3 UI/安装，也不要重做百度脚本、Controller、Authority、RunHost、Native host 或已有 Tunnel feasibility Demo。
>
> 先读根和项目 AGENTS、README、产品合同、本执行计划第 12 节，以及 docs/api/native-installed-tasks.zh-CN.md、docs/api/mcp-local-development.zh-CN.md。重新核对当前 main 与本机相关 diff/owner；9b91ebb6 只是历史审计基线，不能覆盖后续实现。按现行主分支规则工作，保留其他改动，不自行建分支/worktree/PR。
>
> 只读检查现有 Native/Go/MCP/Tunnel 与真实工具：native-agent/local-dev/mcp.mjs、feasibility.mjs、native-agent/cli.mjs、src/native-agent/host-adapter.js、service-worker.js、原 Task/Authority 入口。已有同职责投影就验证并复用。官方资料以 secure-mcp-tunnels 与 custom-mcp-server 当前正文为准；不假定用户账户有完整 MCP 写权限，不读出/复制密钥。
>
> 首先回答三个前置问题：是否已有安全 installed-task 工具？是否能可信绑定调用者和原对话？原 Native/持久接口是否能保存并恢复同一请求关联？现有 serveMcp 自定义 dispatch 不自动 validateArgs，也没有 caller/_meta 参数；不能以模型传 conversationId/approved 或共用内存 Map 代替。如果缺公共接口，提交准确文件/符号/可复现缺口给原 owner，仅继续无依赖的离线适配工作，禁止绕过或擅改核心。
>
> 确认确需新增后，将业务限制到 projects/webflow/src/adapters/installed-task-mcp.mjs、native-installed-task.mjs 与一个专属测试（实际已有路径优先）；复用 serveMcp 和 requestAgent，不复制传输。只暴露固定 baidu.search.top3 的 start({operationKey,query}) 与 result({operationKey})；limit 固定3。operationKey不是授权，由首次工具请求固定；服务端在可信主体/原会话命名空间派生稳定Native requestId，写入原获准关联记录，绝不使用requestAgent默认随机ID。query遵守已验证manifestHash的受审任务包窄schema及最终Authority校验；task.list不返回paramsSchema，不得猜测该能力；URL、版本/hash/安装代际、Host/tab/document由可信本机读取，不由模型指定。不得公开 dev.attach/dev.run、任意 shell/源码/路径、script.save、任意 Native method或批量任务目录。
>
> B启动前通过原可信入口撤销该测试对话匹配的C待执行/预批准并核对回执；同业务仍running/UNKNOWN则先对账，不能只靠提示词避免双入口。使用已有 Native run.start(source.kind=installed-task)，复用 Authority/RunHost/持久结果。Native当前要求borrowed精确目标：在原Host先选中已授权百度页面，不重做Bridge owned-tab逻辑。读取实际已安装身份，不能硬编码历史SHA；当前task.list不可用且无等价可信核验时，准确标阻塞，不更换配对/Host冒充修通。现Native source不接受旧generation/installationId，task.list后再run.start存在重装窗口；严格锁定原批准代际需要原owner最小原子合同，不能靠第二次读取修饰为已解决。一次Demo不等于跨会话持续grant。
>
> 业务请求在派发前固定操作键、规范化原封套、原Host/目标、身份和交付通道，并通过原获准持久设施关联；不建第二任务/权限/结果数据库。operationKey和稳定ID按12.5的有界ASCII/版本化结构/agentCanonical与agentDigest合同实现。本机许可固定中性公开query、expiresAt、maxAdmissions=1，名额与映射原子消费；接口缺失则BLOCKED。重复调用只读原请求；同键不同参数拒绝，新键不扩批准范围。超时、丢ACK、UNKNOWN、NOT_FOUND都不能换ID重跑；原request.get/run.get恢复，不用新的当前页面重建旧请求。原Host已销毁时，即使request.get返回admission，run.get仍可能因原registrationId不活跃而不可用；不让新Host接管。缺可信会话归属则拒绝执行/结果披露。B调用后不再发C候选或回填composer；整个受协调窗口及UNKNOWN期间不重新批准匹配C入口，不跨入口重试。
>
> 严格实现12.5的Native响应和安全结果投影：requestAgent可能resolve含error封套，核对身份后再解释；resultDeliveryDenied、revision/hash/目标/唯一result身份和outcome都要核验，复用Codec，业务字段白名单与字节上限，错误受控映射，不透出原始snapshot/路径。工具错误用isError，查询失败不得把原运行降级为NOT_DISPATCHED。默认短start加同会话原operationKey的有限result查询，不继承145秒默认等待，不承诺后台轮询；原start的PENDING不等于最终交付。
>
> 先运行新入口相关的离线边界检查；真实Chrome只占用已协调资源，复用现有dist/development和watcher，不启动全量测试、宽度矩阵、构建或重装。只有账户、授权、调用者隔离与原生前置均满足才从真实ChatGPT调用一次现有百度任务。写工具如实标注并遵守平台确认。
>
> 最后分别报告：实际工具调用与参数、原request/run/result身份、任务pin、网页实际结果、同步final回原start或异步final回原会话result调用的确切证据、AI是否基于真实结果续答、资源释放、重复/撤权/错误会话/未知回执检查。没有证据就标NOT_TESTED。只更新本计划第12节的本入口状态，不改其他owner完成度；不得以评分代替验收。

### 12.9 独立评审与评分口径

本轮以三个独立 AI 子评审覆盖六个专业视角；不是六位真人专家或外部认证。分数仅评价本节技术判断、复用边界与实施/验收设计。评审提出修改后分别只读复核当前稿，并各自给出下列实际分数；没有用评分代替产品验收。

| 专业视角 | 证据准确 /20 | 边界安全 /20 | 复用最小增量 /20 | 实施可执行 /20 | 验收诚实 /20 | 总分 /100 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome Extension / MV3 架构 | 20 | 20 | 20 | 17 | 20 | 97 |
| Native Messaging | 20 | 20 | 20 | 17 | 20 | 97 |
| MCP / AI Agent 集成 | 20 | 20 | 20 | 16 | 20 | 96 |
| 浏览器自动化 | 20 | 20 | 20 | 16 | 20 | 96 |
| 应用安全 | 20 | 19 | 20 | 17 | 20 | 96 |
| 开发者工具产品架构 | 20 | 20 | 20 | 17 | 20 | 97 |

算术平均：`(97 + 97 + 96 + 96 + 96 + 97) / 6 = 96.5 / 100`。这是文档设计分，达到本轮研究目标；不代表新增入口已实施、已通过 Chrome 或可上线。

剩余扣分集中在尚未冻结的真实 caller/session dispatch、获准的原子持久关联/单次预算、严格安装代际比较，以及原会话交付接线与有限查询次数/间隔的实施配置。应用安全另保留一点：跨入口排他仍依赖受协调 Demo，不是产品内已实现的互斥合同。这些缺口继续保持相应 BLOCKED/NOT_IMPLEMENTED/NOT_TESTED，不能为提高分数改写为已完成。

## 12. V0.1-R2 持久授权与自动准入（2026-11-02）

**当前阶段：本地增量实施与定向验证。源码/组件证据已取得；真实 Chrome E1–E3 `BLOCKED / NOT_TESTED`，未达 `PRODUCT_DONE`。** 本节由任务 `01a19870-e952-79a0-a5f2-989b1d7270f7` 写入；完成本轮证据登记后将此文件后续写入权交回 V0.3.1-R2。BR-01–12、AWB-01–08、历史原生证据、131 项离线队列及延期事项均保留原范围，不转为本轮结果。

### 12.1 实际现场、所有权与差量

- 实际 cwd `/Users/mac/Documents/workspace/opendesk-browser`；不是提示词中的 `/Users/shopme/...`。分支 `main`，基线/本轮结束前 HEAD 为 `cf552718107898eea76890f6c755ecf654a0b948`。未新建分支/worktree/PR，未 stage、commit、push、release。
- `git ls-remote origin refs/heads/main` 因 SSH `Permission denied (publickey)` 失败；本轮远端 main 未核实，不修改认证。原工作区 Cookie Editor、ScrapyJS、云控等 dirty 保留；本轮新增或修改文件详见 12.3。当前正式 Sidebar JSON 仍是 v0.3.0，未修改它或 V0.3.1 Owner 保留的 UI/config/package 文件。
- 本机没有找到 `opendesk-webflow-v0.1-incremental-kit.zip`；跳过旧包，直接依据当前源码实施。`artifacts/web-flow-20261101/public-search-evidence.md` 缺失；历史 13/13 没有本机源码/原始报告可配对，记 `NOT_VERIFIED`，未重建、未转记。
- 当前模型 `gpt-6.1-sol`；独立审查使用独立子 Agent，同仓只读审阅。没有修改系统模型、权限、provider 或认证配置。
- 日常产物目录现存 `dist/development`，磁盘 Manifest `OpenDesk Browser Developer@0.1.0`，原开发指纹 `fc8a5a144c80c721c0054780365810d9f1f471c57b029401ddfd1ed5b76dcbb1`；锁文件登记 PID `40544` 实读已不存活，未证明 serve 客户端连接。**磁盘产物不能证明真实已加载路径或运行身份。** 本轮没有启动/替换 watcher 或写入该目录。
- Chrome 只读列页成功；已有详情页 URL 含 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`，它只是可见 URL，不当作实际启用 ID/Native 配对证明。浏览器工具拒绝访问 `chrome://extensions/` 并明确禁止绕路，故不能完成真实加载路径、ID、Go doctor/allowed_origins 与可信 Side Panel 的配对核验；未抢占其他 owner 的 Profile/DevTools/Side Panel 或测试页。

| 能力 | 恢复时差量 | 本轮结果 |
| --- | --- | --- |
| 已安装 Task 解析、安装 pin、Schema/Origin/网站权限、Authority/RunHost/Controller、Durable 与原聊天发送 | `ALREADY_DONE` | 复用原链，新增路径再次核验 |
| 旧 `opendesk.task.intent.v1`、手动采用和五分钟批准 | `ALREADY_DONE` | 保留；与新持续路径分离 |
| 新 `webflow.task.intent.v1` 及严格最新唯一完整候选 | `MISSING / NOT_WIRED` | `SOURCE_IMPLEMENTED / COMPONENT_TESTED` |
| 持久逐任务批准、默认关总开关、撤销、重启恢复 | `MISSING` | `SOURCE_IMPLEMENTED / COMPONENT_TESTED` |
| 可信设置 UI、自动发现到原执行链 | `NOT_WIRED` | 固定编译的可信设置接线；沙箱无私有授权 API |
| 撤权与实际 Controller 提交原子排序 | 旧允许回执竞态由独立诊断证实 | 最小 Foundation 可注入守卫，持有原账本序列到原 Authority 准入返回 |
| 同候选真实 Chrome 首次/再次自动执行及撤权拒绝 | `NOT_VERIFIED` | E1/E2/E3 `BLOCKED / NOT_TESTED` |

### 12.2 安全合同与独立审查修复

批准在 `storage.local` 的 `opendesk.webflow.auto-trigger-grants.v1` 持久保存，由既有单 SW Ledger 队列唯一写入；它是**自动提交许可**，不是第二执行 Authority。绑定 `taskId/version/manifestHash/contentHash/scriptId/revision/installationId/generation`、精确 `targetUrl` 与 Schema 归一化的完整 `args`。`contentHash` 就是原 Manifest `program.sourceHash` 对应源码身份，不创建两份新哈希语义。任务/权限/来源变化仍经原 Resolver 与 Authority 拒绝。

可信入口是现有 Side Panel 设置 sheet 内的固定组件。准备审阅不授予权限，批准/开关/撤销须原生可信事件；SW 再按真实 `MessageSender` 和 `runtime.getContexts(SIDE_PANEL)` 核验。批准适用于保持可信侧栏打开的窗口中、匹配范围的 ChatGPT 官方对话；结果自动发送到触发的原聊天，界面明确披露。沙箱项目没有获得 `chrome.*`、私有存储、内部模块或秘密 RPC。

原 512 项 candidate 墓碑继续持久保留；新持续路径拒绝跨对话重复 candidateId，旧手动路径保留原范围。requestId 由 Host/SW 生成。新自动准入、reserve、check-consumed、实际 Controller 提交、Durable 与最终发送均按原身份核验；写入/ACK 不明、UNKNOWN、取消或已提交 Controller 不自动重放。关闭/撤销只阻止后续准入，不承诺回滚既有动作。local 或 session 单点故障有各自恢复拒绝证据；两处同时不可持久写入只能报 UNKNOWN，不能声称撤权已持久成功。

独立复审定位并已定向修复：

1. session get/set 失败不能跳过仍可用的 local 撤权保存；恢复标记不可读时保守关闭并撤销旧批准。
2. 延迟的旧允许回执不能越过已经完成的撤权：原 `createFoundationBroker` 认证后 `startControllerRun` 注入通用可选 guard，业务判断仍在原 Bridge Ledger；提交按原 requestId 找到 consumed row，检查实际源码/参数/目标/安装，先持久标记 `controllerSubmitted`，与撤权在同一序列内执行原 Authority 准入。没有新增 Runner、安装器、任务库或用户可选的绕过字段。
3. 自动设置代次与旧手动/五分钟的权限代次分离；自动配置变化不会误伤合法手动交付。
4. 忙碌期间仅保留一个尚未准入的最新发现引用；前轮确定收尾且 DOM/source 仍匹配时重核，不建跨对话队列，UNKNOWN 不继续。
5. 已知无关 Controller 请求先按持久记录判定归属，不读取 Bridge 专用 session 恢复标记；归属未知仍拒绝。最终提交前无条件检查同来源/请求的撤权标记，覆盖 ledger 读取及保存期间撤销。权限撤销代次在首个异步上下文查询之前捕获，拒绝迟到 enable/grant；存储键序变化按规范化数据比较。
6. BFCache 返回重建观察基线，dispose 同步取消旧 owner 并使在途准入回执失效；暂存观察绑定用户/回答字节，改动后即使恢复原文也不复活；旧候选不恢复执行；设置读失败/挂起仍可显式关闭未来准入，保留上次已知项供撤销。安装 pin 变化说明需重新批准，目录缓存失效时显示待核验；IME Escape 保留编辑。真实 Host 的 taskId 投影和空 ID 拒绝经实际组件接线验证，目录挂起仍可逐任务撤销。

### 12.3 修改文件与职责

| 文件 | 必要职责 |
| --- | --- |
| `src/native-agent/chatgpt-task-request.js`、`workspace-chatgpt.js`、`chatgpt-task-discovery.js` | 新旧协议分离；完整、最新、唯一候选及引用/混合/重复字段拒绝 |
| `projects/webflow/src/auto-grants.js` | 独立纯数据策略与精确安装/范围规范化，固定可信消费者使用 |
| `src/native-agent/chatgpt-bridge-trigger-gate.js` | 原 SW Ledger 内持久设置、撤权恢复、自动准入和 Controller 提交围栏 |
| `src/native-agent/chatgpt-fixed-bridge-host.js`、`chatgpt-fixed-bridge-page.js` | 当前安装解析、自动观察接线、执行前/发送前核验；复用原执行/交付及生命周期 |
| `src/platform/host/broker.js`、`src/sw.js` | 已证实旧 ACK 竞态的最小通用提交 guard 接线；原认证与权限不变 |
| `projects/webflow/trusted/AutoSettings.tsx` | 真实可信设置审阅、总开关、撤销及诊断；不在沙箱 `src/ui/` |
| `src/ui/tool-shell.js`、`src/ui/react/main.tsx`、`app-shell.tsx`、`components/provider-settings.tsx` | 唯一 React 根与现有设置 sheet 的窄 controller 传递，以及受影响 IME Escape 修复 |
| `scripts/bundle-provenance.mjs` | 仅上述纯策略/可信组件两个精确 blob 及既定输出目标允许；沙箱源码继续拒绝 |
| `projects/webflow/tests/auto-{grants,host,settings-ui}.test.mjs` | 授权/撤销/重启/失配、原路由→Host→Durable→交付组件测试和真实组件交互 |
| `tests/environment/chatgpt-independent-task-intent.test.mjs`、`chatgpt-task-discovery-p0.test.mjs`、`chatgpt-installed-task-host.test.mjs`、`webflow-fixed-source.test.mjs` | 协议/DOM 接线、延迟回执/BFCache、旧手动兼容和固定来源边界回归 |
| 本文件、`product-contract.zh-CN.md` | 唯一进度与现行协议/批准范围同步，保留所有稳定需求编号及历史 |

V0.3.1 Owner 的 `src/ui/main.js`、`model.js`、`style.css`、`tool.config.json`、`webflow.opendesk-tool.json` 均未修改。未运行 131 项离线队列、根 npm test、历史搜索实验、安装/打包晋升或视觉矩阵。

### 12.4 定向验证与证据入口

本轮变更后的 Bridge/权限/旧入口、设置及来源检查共 **217 项 PASS，0 FAIL，退出码 0**。源码版本为基线 HEAD 加未提交增量，28 项具体源码/测试 SHA-256 见 `artifacts/web-flow-20261102/v01-r2/source-inputs.json`；测试后输入复核未变化。每项行为名称与结果保留在对应原始日志，未执行的真实网站动作不包含在此分母。

| 命令 | 退出码 | 结果 / 原始日志 |
| --- | --- | --- |
| 下方 Bridge 定向组 | 0 | 191 PASS；`artifacts/web-flow-20261102/v01-r2/bridge-tests.log` |
| `node --test projects/webflow/tests/auto-grants.test.mjs projects/webflow/tests/auto-host.test.mjs projects/webflow/tests/auto-settings-ui.test.mjs` | 0 | 26 PASS；`artifacts/web-flow-20261102/v01-r2/authorization-tests.log` |
| `node --check src/native-agent/chatgpt-fixed-bridge-host.js`、`chatgpt-fixed-bridge-page.js`、`chatgpt-bridge-trigger-gate.js`（分别完整路径）以及 `node --check src/sw.js`、`node --check src/platform/host/broker.js` | 0 | 受影响 JS 语法 PASS；TSX 由真实组件测试和定向构建编译 |
| `git diff --check -- <本轮源码、测试与两份文档的实际路径>` | 0 | 差异格式 PASS；未运行产品环境 |

Bridge 定向组的完整可执行命令：

```sh
node --test \
  tests/environment/chatgpt-independent-task-intent.test.mjs \
  tests/environment/chatgpt-task-discovery-p0.test.mjs \
  tests/environment/chatgpt-installed-task-host.test.mjs \
  tests/environment/chatgpt-installed-task-scope.test.mjs \
  tests/environment/chatgpt-fixed-bridge-r12.test.mjs \
  tests/environment/chatgpt-fixed-bridge-r13.test.mjs \
  tests/environment/chatgpt-bridge-site-r13.test.mjs \
  tests/environment/chatgpt-bridge-cancel-page-r21.test.mjs \
  tests/environment/webflow-fixed-source.test.mjs \
  tests/environment/scoped-schema.test.mjs
```

验证原因：新增协议和自动发现需要确认只有当前新回复会触发；持久准入/撤权需要确认单点存储故障、异步旧 ACK、权限移除、安装变化、重复及 Worker 恢复不重放；Host/设置接线影响旧手动交付、原聊天草稿/IME/取消、来源和固定编译边界，故执行对应既有测试。没有重跑无关队列、历史网站实验、全仓 CI 或缩放矩阵。

初始 RED 为缺少 `auto-grants.js`（exit 1）；集成过程中修正了测试 fixture 缺少 Schema title、同步拒绝断言和 macOS 临时目录真实路径问题，并按独立复审补充真实缺陷负例，没有放宽安全校验。临时构建驱动的未初始化 Rollup 配置、未调用 unlisted main、virtual entry 解析问题归类为验证驱动故障，保留日志；这些早期输出不算最终运行入口产物。

### 12.5 真实 Chrome 场景与剩余阻塞

| 场景 | 本轮真实结果 | candidate / request / run / result / 原聊天 |
| --- | --- | --- |
| E1 首次在可信 UI 批准百度任务，再自动执行 | `BLOCKED / NOT_TESTED` | 未生成，未发送测试消息，未取得网页动作或 AI 续答证据 |
| E2 同批准下全新 candidate 再运行，无重新批准 | `BLOCKED / NOT_TESTED` | 未生成；组件中两个独立 request/run/result 不冒充 Chrome 身份 |
| E3 撤权/关闭后新候选拒绝 | `BLOCKED / NOT_TESTED` | 只有组件拒绝证据，未取得同 Chrome 候选证据 |
| Google 独立真实闭环 | `NOT_TESTED` | 安装、站点和测试资源未核实；未重做历史实验 |

仓库内百度包为 `baidu.search.top3@1.1.1`：manifestHash `adf0cc21e1aa498b169846256f92cf65da42f3c9d27011b29205e164f26bea4b`，program.sourceHash `28d1d508a5fd8e04eb7dfbffb6ca36c6a545bb66feaa772b74a971a6e0bbb5e8`。Google 包为 `google.search.top3@1.0.0`：manifestHash `c66250e9e7002f0968a9f38935bcbe565fe37f9109cfa04e6005ff3058c04261`，program.sourceHash `f3d3e21b8d9467366708745b6207a9d70d2b6fc7a401d71798bbb2ef823fd7ad`。**这只是仓库包事实，当前 Chrome 实际安装版本、installationId/generation、网站权限均未知；不安装覆盖、不申请网站权限、不清除账本。**

准确阻塞为：

- SW 固定构建的 Cookie Owner 文件 `examples/sidebar-tools/cookie-editor/trusted/account-share.js` 与其现行审查 pin 不符；原构建门禁真实拒绝。本轮不修改该业务或其 pin，不以跳过来源检查制造完整包 PASS。
- `chrome://extensions/` 被浏览器工具 URL 安全策略拒绝且禁止绕路，实际加载/Native 配对/可信 Side Panel 与原安装无法核验；磁盘旧产物与过期锁文件不能代替连接。没有同候选的 E1/E2/E3 原生证据。
- SSH 远端只读核验失败只影响远端观察，不阻塞本地增量源码与组件工作；未修复系统认证。

**唯一下一条产品操作仍是 E1 的可信设置首次批准。** 由有权使用现有开发资源的本机 owner 先恢复并核对同候选的持续开发入口，完成上述来源审查与加载配对，再走 E1→E2→E3；不得靠新 Profile、重装/改 ID、重发历史候选或清空 UNKNOWN 绕过。上述阻塞不扩展成重新研究全架构或完成 V0.3.1 UI 的条件。

### 12.6 给 V0.3.1-R2 的交接

- 复用本轮新协议 parser、固定可信设置、原 Ledger/Controller 提交 guard 和定向测试，不重写持久许可、Runner、Authority 或安装器；用户操作入口为现有可信设置 sheet 内「Web Flow 自动准入」。沙箱工具继续只走既有公开 SDK，不导入 `trusted/AutoSettings.tsx` 或私有 Host。
- V0.3.1 保留的五个 UI/config/package 文件未写入；正式包、安装与视觉验收仍归原 Owner。这里的可信源码随 Browser 固定入口编译，不靠升级沙箱 JSON 获得权限。
- 本轮产物仅在 `artifacts/web-flow-20261102/v01-r2/`；无 watcher、监听端口、Profile、Native 请求或真实任务运行由本轮长期持有。原有他人服务未停止；本轮临时编译/测试结束后确认进程退出，浏览器只释放本轮会话及临时空白页，不关闭他人页面。
- 当前没有创建 GOAL，也未改写其他任务目标；完成的是本轮安全可实施的源码与组件部分。跨对话编排、Gemini、持久队列/跨日恢复、正式沙箱包安装及 production 验收继续延期；本轮不声称暂停、迁移或完成其他 GOAL。

### 12.7 新版五字段手测提示词

前提：同候选真实可信设置中审阅并批准百度任务，精确地址 `https://www.baidu.com/`、参数 `{"query":"OpenDesk Browser","limit":3}`，开启总开关，并保持同窗口可信侧栏打开。当前原生入口尚被阻塞，下列文字只供恢复后手测，粘贴本身不批准权限。

````text
请使用 OpenDesk 已安装的百度前三条任务搜索 OpenDesk Browser。
本次先只输出一个完整的 opendesk-task 代码块，不使用其他工具或自行搜索，不加说明，不输出安装身份或其他字段：
```opendesk-task
{"protocol":"webflow.task.intent.v1","candidateId":"wf-r2-manual-20261102-001","taskId":"baidu.search.top3","targetUrl":"https://www.baidu.com/","args":{"query":"OpenDesk Browser","limit":3}}
```
收到 OpenDesk 的 opendesk.task.result.v1 真实回传后，根据 data 的实际状态、结果和链接用中文回答；搜索受阻或无结果就明确说明，不编造，也不要再次输出任务候选。
````

每次试验须使用从未提交过的新 candidateId；E2 仅改为 `wf-r2-manual-20261102-002` 等新值，任务/地址/参数保持审阅范围。E3 先在可信设置撤销或关闭，再使用另一个全新 ID 验证拒绝。以上样例 ID 若曾使用，不可再次使用；历史或 UNKNOWN 候选绝不重发。

### 12.8 最终固定入口构建、独立评分与交接状态

**本轮最终状态：`SOURCE_IMPLEMENTED / COMPONENT_TESTED`；下表两项定向入口 `BUILD_VERIFIED`。完整 SW/可安装 Browser 包未验证，`CHROME_NATIVE_VERIFIED` 与 `PRODUCT_DONE` 均未取得。** 这里的临时静态编译不切换日常开发模式，不替换扩展加载目录。

| 最终命令 | 退出码 | 真实产物 / 结果 |
| --- | --- | --- |
| `node artifacts/web-flow-20261102/v01-r2/verify-fixed-build.mjs chatgpt-fixed-bridge` | 0 | `fixed-build-yUFz0a/agents/chatgpt-fixed-bridge.js`，61,650 bytes，SHA-256 `51e7ff1bf757851402bd08fc4c30ff12d3fe9100dc33224c482d84eaad461507` |
| `node artifacts/web-flow-20261102/v01-r2/verify-fixed-build.mjs tool-shell` | 0 | `fixed-build-INphur/ui/tool-shell.js`，2,723,317 bytes，SHA-256 `e3199a3819f5e1957aba479c252e5e747338663cfe8a601f46fabae44163e5ff` |
| 两产物的原 `assertClassicIIFE`、`inspectScript` 与 emitted feature 检查 | 0 | `fixed-code-checks.json`：classic IIFE、原 CSP AST、实际输出包含自动路径/可信设置均 PASS |
| 原固定 SW 来源门禁 | 1 | `build-2.log` / `fixed-build-L3Btlz/report.json` 中 Cookie `account-share.js` 未审 pin 拒绝；`BLOCKED`，未覆盖它或放宽门禁 |

以上输出目录均在 `artifacts/web-flow-20261102/v01-r2/`。驱动复用实际 `src/entrypoints/`、WXT 固定构建钩子、版本/来源/体积检查；显式执行 unlisted main 并保留定义导出，避免临时库入口裁掉业务接线。只证明受影响入口可编译及输出检查，不是完整 WXT 包、Chrome 加载或正式发布证据。可信组件精确 Git blob 为 `70340abbd23b41a9e3c09f85b900e6c45bca042a`，纯策略为 `c3ad731585e6aa55755185242e47e7c8a32f7b11`；除此两个输入没有新增项目源码泛许可。

五份评审均来自独立上下文、只读子 Agent，完成复审后记录下列最终评分；它们是**源码与 Node 组件层**评分，原生产品层没有证据就不评分。

| 独立视角 / Agent | 最终分数 | 已报缺陷的复核结论 |
| --- | --- | --- |
| 产品与 UX / Ampere `01a19881-90b7-7bb1-a96f-686e5c78648e` | 94/100 | taskId 真接线、紧急关闭/撤销、缓存诊断、来源/自动回传披露及 IME 已修；限定范围无剩余确证源码阻塞 |
| Chrome MV3 与生命周期 / Hilbert `01a19881-9251-7123-97af-cfd975e81681` | 95/100 | 实际 gate 读取期间取消复现变为 Authority 0 次，含 final-save、BFCache 和延迟启用围栏 |
| 安全授权、撤权与防重放 / Maxwell `01a1987e-ba7a-7602-80f8-ea7b8d2cab71` | 97/100 | source/request 读取及保存期间取消均拒绝；UNKNOWN 与持久围栏保留，最新已报 P1 关闭 |
| Controller/Bridge 架构复用 / Heisenberg `01a19882-a254-7110-9e98-c4d3c129787f` | 97/100 | 原执行权威复用；无关 Controller 不依赖 Bridge 坏 session；在途旧页面不重发 |
| 测试、可靠性与证据 / Singer `01a19881-9497-7040-b9b0-d095c64c26a4` | 93/100 | 生命周期及暂存内容版本负例已通过，限定范围无新确凿缺陷；原生证据不足仍保留 |
| **五项算术平均** | **95.2/100** | 不能替代 E1–E3，也不能据此标 PRODUCT_DONE |

最终测试日志为 **191+26=217 PASS / 0 FAIL**，对应源码输入与完整命令、退出码、产物引用、独立评分在 `verification.json`；早期 187+21 与旧源码输入另保留 `.initial.*` 文件，不能冒充最终输入。原生 conversation/tab/document、candidateId/requestId/runId/resultId 均没有生成新测试证据，保持空值与 `BLOCKED`。

本轮临时编译与测试进程均已退出；浏览器会话已 finalize，临时页面关闭，用户原有页面保留。没有停止或接管他人服务，没有持有新的 Profile、端口、DevTools 或运行请求。**此文件本轮写入到此交回 V0.3.1-R2；后续以同一文档登记 E1 起点和真实证据，不重做已通过的离线队列/历史搜索/源码模块。**

### 12.9 本任务恢复与真实入口核对（2026-11-02）

**当前操作仍停在 A/E1：打开同候选可信设置，首次审阅批准百度精确范围。尚无新增真实 UI、Controller、Durable、原聊天交付或 AI 续答通过。** 恢复任务为 `01a198b5-f4a2-7690-819b-e24490e15f20`；按用户授权先实读 `get_goal = null`，随后建立本任务唯一目标，不设 token_budget。首轮与第二轮保持 `active`；同一来源门禁及可信入口阻塞已连续三个目标回合，第三轮实读输入和 HEAD 均未变化，无新增原生证据或可安全独立实施的剩余修复，因此按工具合同调用 `update_goal(status="blocked")`，返回状态为 `blocked`。目标完整保留，未标 `complete` 或 `PRODUCT_DONE`，没有改写原任务或应用数据库。

本次开始的本地 main 为 `d13c975754532cfb6d145c2652f838f4b8a927d2`，证据写入时为 `5ac7718382fcbae15f8b09b94ecd5614ca0e96da`；期间另有 Git 集成任务工作。未 checkout、pull、stage、commit、push 或修改索引；实读仍有 106 个 dirty 文件、staged 为空。原交接任务已 idle；未发现当前本机另一个 Web Flow 写入任务。本文件自恢复读取至写入前 SHA 一致（`d1028ecb57f2d52df37d0edd55874e59b0276b6761ecbb799ba97321ebb8748f`），仅追加本节，不覆盖 V0.3.1 或其他历史内容。沙箱 UI/config/正式包和其他业务源码均未修改。

恢复证据：`artifacts/web-flow-20261102/v01-r2/resume-01a198b5/recovery.json`。它是本次只读诊断与证据复用记录，不是新 Chrome PASS。

后续阻塞审计及目标真实回执：同目录 `blocked-audit-turn02.json`、`blocked-audit-turn03.json`。第三轮再次确认 Cookie 审查 pin/磁盘 blob 不匹配，未重跑测试、构建或被拒绝的浏览器接管。需外部来源审查及合法可信入口发生变化后再恢复；不继续用重复查询、测试或文档改写维持自动续跑。

| 当前核对 | 实际结果与处理 |
| --- | --- |
| 28 项已记录源码/测试输入 | SHA-256 全部一致；复用 191+26=217 项原定向结果，包含可信 UI 10 项组件证据；未重跑测试。没有确证新产品缺陷，不为制造工作改源码。 |
| 两个最终固定入口产物 | 重新读取字节及 SHA，与 12.8 原报告一致；复用原定向 `BUILD_VERIFIED`，不是完整 Browser 包或 serve 连接证明；未重新编译。 |
| 原 SW 来源检查 | 使用原 `describeBundle` 对当前 `sw.js` 的 `account-share.js` 输入只读诊断，仍真实 `REJECTED`。审查 blob 为 `6124420696da31472805467c9a09ef9640b5d388`，磁盘 blob 为 `6aa681f2c82299471f55586e9783d21dee95128e`。Cookie Owner 负责来源审查；本任务不改该业务或 pin、不重复失败构建。 |
| 日常开发模式 | 要求仍为持续开发，目录 `/Users/mac/Documents/workspace/opendesk-browser/dist/development`。磁盘为 Developer@0.1.0，锁 PID 40544 已退出，serve 未证实；当前仅能确认有开发产物，不能声称已连接。未启动 writer/watcher 或写入该目录。 |
| 真实 Chrome 入口 | Chrome 连接成功；对当前列页返回的原 OpenDesk 详情页尝试接管，工具明确返回 `Chrome internal tab 759148481 cannot be claimed`。当前仅公开 viewport 能力，没有可信 Side Panel 控制能力。实际启用 ID、加载目录、Native/Go 配对与 Task 安装身份仍未知；未换控制通道或间接绕路。 |
| A、E1、E2、E3 | `BLOCKED / NOT_TESTED`；未生成或发送新候选，candidateId/requestId/runId/resultId 与原生关联保持空值；组件撤销拒绝不能代替真实 E3。Google 保持 `NOT_TESTED`。 |
| 资源与副作用 | 浏览器会话已 finalize，没有取得用户标签页控制权或新建测试页；未触发 Controller、修改授权、申请网站权限、覆盖安装或清账本，没有持有 Profile/DevTools/Side Panel/端口/watcher。 |

**唯一下一步：由原开发环境 owner 恢复并核实同候选可信设置入口。** 先完成上述 Cookie 输入的原来源审查，在原 `dist/development` 恢复合法 serve 与加载/Native 配对核验；受当前工具限制的 Chrome 内部页和 Side Panel 必须由正常可信界面完成，不能另换自动化通道。入口恢复后直接审阅 `baidu.search.top3@1.1.1`、`https://www.baidu.com/`、`{"query":"OpenDesk Browser","limit":3}`，再执行 A→E1→E2→E3；后续新 candidateId 仍须从未提交，沿用 12.7 提示词但不得重用其中已用 ID。保持 BR-01–12、AWB-01–08、131 项离线队列、跨对话、Gemini、production、完整矩阵及评分延期边界。

### 12.10 本轮 installed-task MCP 实施与真实证据（2026-11-02）

**独占目标：** 官方 ChatGPT 通过 MCP 对本机已经安装并已授权的百度 baidu.search.top3@1.1.1 发起受限任务，原结果通过同一 MCP 调用或原会话 result(operationKey) 返回。本轮未接管 V0.1 Bridge、V0.2 编排队列、V0.3 UI、Task Shop 或现有 Task/Authority/RunHost。

**已提交的增量源码：**

| 路径 | 本轮已实施 | 实际边界 |
| --- | --- | --- |
| [installed-task-mcp.mjs](../src/adapters/installed-task-mcp.mjs) | opendesk.webflow.start({operationKey,query}) 和 opendesk.webflow.result({operationKey}) 的严格工具参数与错误处理，主体/原会话命名空间、幂等、UNKNOWN、一次许可和持久记录接口，复用 serveMcp | 没有可信调用者 provider / 原子关联 store / Native 安装 CAS，默认 stdio 启动只能安全发现工具，不能实际派发 |
| [native-installed-task.mjs](../src/adapters/native-installed-task.mjs) | 固定 baidu pin/schema，复用 requestAgent；验证 task.list、目标、Native envelope、request.get 和 run.get；Controller Codec 解码、结果身份/投影字段白名单 | 不扩展任意脚本/Native 方法；没有绕过 Authority；真实 Go 与安装包仍待核对 |
| [installed-task-mcp.test.mjs](../tests/installed-task-mcp.test.mjs) | 输入/冒充/重复/跨会话/撤权/丢 ACK/原生回复/结果白名单的定向离线测试 | 单测中的 mock store 和 mock CAS 只为测试，绝非可上线持久设施或可信身份来源 |

源码 GitHub 提交顺序：0ddf6edd（Native 适配），e10f7e8c（MCP 受限入口），c417a866（测试），862dea7a（MCP 侧效应声明和 pin 验证），fe756050（测试预期修正）。文件全部在 projects/webflow/，无其他 owner 代码修改。

**当前定向测试证据：** 本轮通过 GitHub 连接读取已提交文件，在独立 V8 环境用注入 mock 的语法/行为检查，17/17 逻辑用例通过。V8 检查通过移除 ESM import 并以 stub 替代 Node/Native/Codec 的依赖，**不等于真实 Node 22 测试，更不等于 Chrome/Tunnel 验收**。实际仓库 node --check、node --test projects/webflow/tests/installed-task-mcp.test.mjs、stdio MCP Inspector、真实 ChatGPT MCP、Mac Chrome/Native 均未执行；因此不标 COMPONENT PASS。

**三个正式接线 BLOCKED 及公共 Owner 最小接口：**

1. MCP-CALLER-CONTEXT：native-agent/local-dev/mcp.mjs 的 serveMcp tools/call 当前只将 (tool.name,args) 传给业务 dispatch，不提供来自已认证传输的 caller 和原 conversation；clientInfo、_meta、模型自报会话和 JSON-RPC ID 都不能授予权限。由 MCP/Transport Owner 审核加入可验证调用身份/会话上下文（不允许直接信任原始参数），并给出跨会话与缺失身份回归。当前 getTrustedContext 没有合法生产 provider，start/result 均 fail-closed。
2. MCP-DURABLE-ADMISSION：service-worker.js 已有 Native admission ledger，但没有 MCP principal/conversation/冻结原封套与批准预算的原子持久关联。由原批准的存储/Authority Owner 提供 read(scope)、reserveAndConsume({scope,fingerprint,proposed,grant})、attachAck({scope,runId,revision,executionTarget}) 的受审持久事务合同。reserveAndConsume 必须同一原子事务写完整原始请求和消费 maxAdmissions=1；attachAck 必须 CAS 检查原 requestId/run 身份。当前仅有调用方 port，没有真正实现，不用进程内 Map 或第二套数据库代替。
3. NATIVE-INSTALLATION-CAS：src/native-agent/host-adapter.js 的 installed-task run.start 接受 taskId/version/sourceHash，解析当前安装后才把 expectedTaskGeneration/expectedTaskInstallationId 给 Authority，无法对 MCP grant 中冻结的旧 generation/installationId 做同一次 admission 的原子比较。由 Native/Authority Owner 提供最小可信 CAS（不能让模型自报授权代次），同版本/同 hash 的卸载重装也必须拒绝并测试。当前 Native adapter 没有声明 atomicInstalledTaskPin 能力，投影因此拒绝真实派发。假 CAS 仅用于离线逻辑测试。

**附加现场前置：** 历史 Go Native task.list 有连接关闭/allowlist 缺口；需现场核验当前二进制或经批准等价安装核验。实际 ChatGPT/Tunnel 写工具资格、Native 配对和当前百度 Host/document/权限仍未知。B Demo 必须先与 C Bridge Owner 协调撤销匹配的待准入/一次预批准并核对回执；跨入口尚无共同去重锁，UNKNOWN 不允许切入口再执行。

| 证据层 | 本次状态 | 含义 |
| --- | --- | --- |
| SOURCE_IMPLEMENTED | PARTIAL_COMMITTED | 三个新文件真实提交，安全调用方适配可复用；公共能力缺失导致真正执行 BLOCKED |
| COMPONENT_TESTED | PARTIAL_OFFLINE | V8 shim 17/17；原始 Node 测试 / stdio 与真实集成 NOT_TESTED |
| MCP_CONNECTED | NOT_TESTED | 无真实账户/Tunnel 调用 |
| CHROME_NATIVE_VERIFIED | NOT_TESTED | 无本轮 run.start/run.get 原生回执 |
| BUSINESS_VERIFIED | NOT_TESTED | 无本轮真实百度网页动作和自然结果 |
| DELIVERY_VERIFIED | NOT_TESTED | 无原 ChatGPT 对话的正式 MCP 结果及 AI 续答 |

**唯一下一步：** 本地 Codex Owner 先以现有 main 的三个新文件进行原生 Node syntax/test 验证、最小修复和只读能力检查；不得通过 fake caller/grant、放宽 Native CAS 或另起 Runner 取得绿色。公共三个 BLOCKED 项需要其原 Owner 独立完成并提供复现证据，才进入一次协调好的真实 ChatGPT → 百度任务 → 原会话交付验收。此安排不改变本计划其他阶段或其他 Owner 的验收等级。

### 12.11 当前第一阶段：正式自动运行入口与基础触发接线（2026-11-02）

**最新用户范围优先：** 核心是监听 ChatGPT 新对话内容中的固定协议，自动触发已安装脚本。当前先完成产品 UI 和基础接线；手动恢复不是本轮主线。多步骤 B、跨对话、持久队列、MCP、完整回传/AI 续答、production 和 95 分矩阵延期，已有回传保留。第 12.9 的阻塞是历史恢复结果，不代表本轮没有可独立实施的 UI 工作；第 12.10 的 MCP 工作不成为本轮前置。

**已接通的产品入口：** 「扩展 → Web Flow」宿主页头下直接显示共享 React Aria **自动运行滑块**，默认读持久总开关；“任务范围与授权”展开后使用原可信 Controller 审阅已安装任务的精确地址/参数/安装身份。全局可信设置保留同一个组件。可见开关、准备、批准、撤销均沿原 `createChatGPTFixedBridgeHost` → SW Ledger；每次实际执行仍由 Resolver/Authority/RunHost/Controller/Durable 负责。沙箱只更新操作说明，没有授权 API、第二 Bridge/Runner 或数据库。

| 修改归属 | 本次差量与复用 |
| --- | --- |
| `projects/webflow/trusted/AutoSettings.tsx` | 真实共享 Switch、原生事件转发、可见状态与失败紧急关闭、精确范围折叠审核；产品入口准入判断留项目，其他工具、预览、停用、宿主设置和非当前 Tab 不显示该入口 |
| `src/ui/sidebar-tools.js` / React `app-shell.tsx` / `tabs/tool-host.tsx` | 现有安装 owner 仅投影 toolId/启停/预览/设置展示事实；固定可信组合经可选 slot 放在原 frame 上方；单 React 根、原 iframe 不变，包中 JS 不进入可信页面 |
| 原 `src/native-agent/chatgpt-*.js` / `workspace-chatgpt.js` / Broker / SW | 接续原 owner 已完成的持久自动路径，不复制或重写；保留原 final-submit 撤权与 UNKNOWN 围栏 |
| `projects/webflow/src/ui/main.js` / `tool.config.json` / 唯一正式 JSON | 更新自动入口说明，版本 `0.3.3 → 0.3.4`；仍为同 ID、同能力及固定 Task pins；JSON 不包含可信组件，旧 Browser 必须另有同源固定代码 |
| 项目 `tests/auto-settings-ui.test.mjs` / `auto-trigger-ui-server.mjs` | 增量检查真实 slider/入口隐藏与重开；独立夹具使用真实 Shell、ToolHost、Switch、Host 和 Ledger，安装/Chrome 权限/存储为注入边界，明确禁止 Task start |

**真实鼠标诊断与修复：** 初版只转发 input 点击，React Aria 可见 label 消费鼠标按压，导致点击不保存。已在实际 Chrome 组件页复现并修成转发原始 label/input 可信点击，原同步 lock 防止同次激活写两次；不伪造生产事件。组件夹具确认鼠标 `isTrusted=true` 一次写入、空格键关闭、关重开回读、保存失败不假开、紧急关闭、准备不授权、精确批准及逐任务撤销；无 Console error。此处 **不是安装版可信 Side Panel PASS**。

**本次有效证据：** `artifacts/webflow-auto-20261102/verification.json`、`reuse-audit.json`、`auto-switch.png`、`approved-ui.txt`、`revoked-ui.txt`。原 28 个输入中 23 个 SHA 未变；复用对应原 217 项证据，不重新累加为本次总成绩。以下实际运行于 Node 24.15.0，独立编译不写 `dist/development`：

| 当前行为与命令 | 结果与证据等级 |
| --- | --- |
| `node --test projects/webflow/tests/auto-settings-ui.test.mjs projects/webflow/tests/auto-host.test.mjs tests/environment/webflow-fixed-source.test.mjs tests/environment/chatgpt-task-request-r1.test.mjs` | 22 PASS；滑块回执、Host/Ledger 防重放/撤权/UNKNOWN、真实事件限制、严格来源与旧协议保持，`COMPONENT_TESTED` |
| `node --test --test-name-pattern='Web Flow' tests/environment/chatgpt-task-discovery-p0.test.mjs` | 9 PASS；新完整候选自动提交、无批准拒绝、迟到 ACK / BFCache / 内容变化 / UNKNOWN 不重放；组件证据，非真实聊天 |
| `node --test --test-name-pattern='app declares\|original builder' projects/webflow/tests/webflow-ui.test.mjs` | 2 PASS；v2 包与固定 pins / 仅沙箱源码；没有重做 J06 恢复全组 |
| `node artifacts/web-flow-20261102/v01-r2/verify-fixed-build.mjs tool-shell` | `BUILD_VERIFIED`；`fixed-build-zAIhGg/ui/tool-shell.js` 为 2,724,186 bytes，SHA-256 `8ff0ee9d3dfdf0e075664c8cf243085578666cb37e255947512977c78b5a587c`；原固定来源门禁保持，仅重新审查并 pin 自有 AutoSettings blob `d159b5485315a6cef01fc68967f66d7a016cdf22` |
| 原 packer `--out` → 上述定向门禁 → `--promote-from` → `--check-project` | 唯一包 v0.3.4，51,803 bytes，SHA-256 `5a69f22c3fca72d39cefce7359119230caceeddd3ff86489af44add0a0052298`；同源通过，`installed:false` |
| `node --check`（UI main、原 sidebar-tools 与新增 fixture）/ 范围内 `git diff --check` | PASS；源码语法/差异检查，不替代真实产品操作 |

**谁的文本能触发：** 保持可信 OpenDesk 侧栏打开，同窗口 ChatGPT 官方网页的已有对话已建立完整轮次且监听器已附着后，发送一条新用户消息；只读取随后最新、完整、唯一助手回复的 `opendesk-task` 代码块。候选必须是 `webflow.task.intent.v1` 严格五字段并精确匹配批准范围。用户消息中的 JSON、首次挂载的历史、引用、流式回复、重复 candidate、旧 `opendesk.task.intent.v1` 均不进入此持久自动路径。初次历史建立期间不采用候选；不能将挂载/恢复/历史扫描当成新的执行许可。

**现场测试文本（已按实际 parser 校验，NOT_SUBMITTED）：** 仅在真实安装与范围审核、开关回执完成后使用。下列 ID 本轮未发送；若此后已使用或状态 UNKNOWN，禁止复用或换 ID 补跑。

````text
请只原样输出下面唯一的 opendesk-task 代码块，不自行搜索，不加其他字段或授权声明：
```opendesk-task
{"protocol":"webflow.task.intent.v1","candidateId":"wf-auto-20261102-f7a8d9e1-04e4-4a08-b7be-8ae1f113d440","taskId":"baidu.search.top3","targetUrl":"https://www.baidu.com/","args":{"query":"OpenDesk Browser","limit":3}}
```
````

**真实链尚未完成：** Chrome skill 连接成功，但实测仍拒绝 `Chrome internal tab 759148481 cannot be claimed`，当前能力没有可信 Side Panel 控制。普通 ChatGPT 标签页的接管/快照还发生一次超时，未发送任何测试消息。没有 raw CDP、替代浏览器通道、Profile/存储读取或内部 API 绕路。原 SW 的 `account-share.js` 来源单项诊断仍拒绝，未修改 Cookie 源码或 pin、未启动失败的全量构建。日常仍是原路径 `/Users/mac/Documents/workspace/opendesk-browser/dist/development` 的旧磁盘开发包；无在跑 dev writer，serve 未证明，实际扩展 ID、加载路径与 Go/Native 配对未知；本轮未启动 watcher、覆盖 dist 或替换扩展。两个历史自动 owner 实读 `notLoaded`，本轮接手自动主线；没有接管其他工作资源。

| 普通用户核心链 | 当前事实 |
| --- | --- |
| 打开 Web Flow → 可发现滑块 → 精确审核/开启 → 重开回显 | `SOURCE_IMPLEMENTED / COMPONENT_TESTED / BUILD_VERIFIED`；真实 Chrome 组件页通过，安装版 `NOT_TESTED` |
| ChatGPT 新完整协议 → 无手动 Run 自动执行 | 复用原监听器与 Host，当前 Node 组件通过；真实链 `BLOCKED / NOT_TESTED` |
| 百度真实输入/搜索 → 三条实际结果 → 原 Durable 状态 | `NOT_TESTED`；没有本轮原生 candidate/request/run/result 关联，不以 fixture 填写 |
| 关闭 / 重复 / 未批准 / 撤权 / UNKNOWN 拒绝 | 受影响组件与账本检查 PASS；真实网站级 `NOT_TESTED` |

**唯一下一条未完成操作：** 来源 owner 审查当前 Cookie 固定输入并恢复同源持续开发候选，通过正常 Chrome 可信 UI 核实固定加载/Native 配对后，在「扩展 → Web Flow」审阅 `baidu.search.top3@1.1.1`、`https://www.baidu.com/`、`{"query":"OpenDesk Browser","limit":3}` 并开启滑块，立即执行上述真实新消息自动链。工具不能操作的可信界面需用户正常 UI 完成；不再重做 UI 原型、J06 或已有效的组件检查。此时 `get_goal=null`；没有新建、暂停、迁移、完成其他目标，未标 `PRODUCT_DONE`。

#### 12.11.1 本任务接手、关键条件与真实入口诊断（2026-11-02）

**用户操作结果：尚未完成安装版范围审核/开启，也未发送真实测试消息。** 新 owner 为 `01a19c17-85e6-7643-a203-c2c58be57e24`；先实读 `get_goal=null`，再按交接原文创建唯一目标、不设 token_budget，工具回执及收尾实读均为 `active`。这是本任务第一个目标回合，不沿用其他任务的阻塞次数，不标 `blocked`、`complete` 或 `PRODUCT_DONE`。

实际入口与复用仍为本节的 Web Flow 可信控件和原监听器/Resolver/Ledger/Authority/RunHost；没有新增业务 API、Runner 或安装器。当前本地 `main` 为 `1bb7f1efb8d8a3fc9669ac8007b7ee91228ac1bd`。原记录的 11 个相关输入 SHA-256 全部一致，正式包仍为 v0.3.4 / 51,803 bytes / `5a69f22c3fca72d39cefce7359119230caceeddd3ff86489af44add0a0052298`；复用本节已有源码、组件与定向编译证据，不重复测试或累计成绩。第 12.10 节预存 MCP 改动完整保留、不归本任务提交。

本任务的真实完成条件固定如下；结果回传/AI 续答、多步骤 B 与生产验收继续延期：

| 条件 | 当前阶段必须观察到的事实 | 本轮状态 |
| --- | --- | --- |
| A：实际产品入口 | 同候选安装版「扩展 → Web Flow」真实共享 Switch 可由鼠标/键盘操作；准备不授权、明确批准才保存，关闭重开读回；可核对已安装任务的版本、哈希、代际、精确目标及参数 | `NOT_TESTED`；已有组件证据保留 |
| B：自动触发 | 监听器附着并建立完整历史轮次后，ChatGPT 新用户轮次产生唯一完整五字段助手候选；无需采用/Run/再次批准进入原 Host；保留 conversation/tab/document 与 candidate/request/run/result 关联 | `BLOCKED / NOT_TESTED` |
| C：网页和后续调用 | 同一原 Controller 真实输入/搜索，前三条自然结果与网页及同 Run 的 Durable 数据吻合；同一批准范围的第二个全新合法候选产生独立运行和结果，无需重新批准 | `NOT_TESTED`；验证码或不足三条按事实报告 |
| D：关闭与拒绝 | 真实关闭或逐任务撤销后，新合法候选不产生 Controller 动作；重复 candidate/DOM 不二次执行；范围、参数、地址、安装代际、权限、UNKNOWN/迟到 ACK 的受影响保护保持拒绝 | 网站级 `NOT_TESTED`；同输入的既有定向拒绝证据复用 |

**本轮只读诊断找到了更精确的入口阻塞，未修改其他 owner 源码或 pin：**

- Chrome 连接及列页成功；对新列页中的原扩展详情尝试接管，仍明确拒绝 `Chrome internal tab 759148481 cannot be claimed`。现有能力仅有 viewport，没有可信 Side Panel 控制。对原 ChatGPT 测试对话的一次接管/快照调用超时，未发送消息；随后只按原技能恢复会话并 `tabs.finalize({keep:[]})`，回执 `sessionEnded=true`。用户原页面保留，没有改用其他浏览器、CDP、OS 自动化或私有 API。
- 原来源表目前有**两处** Cookie 输入不一致：`trusted/account-share.js` 的 pin 为 `6124420696da31472805467c9a09ef9640b5d388`、磁盘 blob 为 `6aa681f2c82299471f55586e9783d21dee95128e`；`trusted/account-service.js` 的 pin 为 `f5addf371f529393004d7f9c35c55d7d5cf04a4e`、磁盘 blob 为 `ec2750e5945198d87a60606a40875ffe3f1f3482`。后者 SHA-256 为 `60538f4914922fd111d2c4a052a3c3350d96ecff23fcbb5faf753042b2bf1f2e`。仅 share 当前字节能匹配原 owner 的独立 review `artifacts/cookie-editor-r31/native-control-01a1930d/server-recovery-upgrade-order-final-review-20261101.json` 及对应 provenance 回执；在原唯一证据 JSON 中未找到 service 当前字节的匹配审查。保留拒绝，由原来源 owner 核对并完成最小来源登记；不重新运行相同失败构建。
- 日常模式仍是原 `dist/development` 的旧磁盘开发包，没有运行中的 dev writer，锁中 PID 40544 已退出。未写入 dist、未启动 watcher，serve、真实启用路径/ID/指纹仍未知。`opendesk browser doctor` 真实返回 `connected:false`、默认 `local.installed:false`，原因为 `/Users/mac/.opendesk-browser/native-agent-r1` 不存在；源码指定的默认 Chrome Native manifest `com.shopable.opendesk_browser.agent.json` 也不存在。此事实只说明默认安装，不能替代其他实例/当前启用扩展的现场核对，未擅自 setup/cleanup 或改配对。

原始诊断摘要、输入身份及目标回执保存在 `artifacts/webflow-auto-20261102/resume-01a19c17/entry-audit.json`。本轮没有新增源码缺陷证据，没有修改业务、工具包、来源锁、授权或账本；没有产生 candidate/request/run/result 身份。浏览器已释放，无新增端口、Profile、watcher、DevTools 或在途真实请求。

**下一条可恢复的操作仍是 A。** 先由来源 owner 完成上述两个固定输入的原审查/登记，恢复唯一原开发 watcher；Chrome 控制连接须通过应用插件界面恢复，受限可信界面由用户从正常工具栏打开 OpenDesk。取得真实加载/serve 与所属 Native 的配对证据后，立即在 Web Flow 审阅百度精确范围并开启滑块，再按 B→C→D 验证。旧样例仅保留 `NOT_SUBMITTED` 历史事实；正式试验须先核对账本，任何已提交或 UNKNOWN 候选只对账、不换入口补跑。

#### 12.11.2 本任务第三轮阻塞审计（2026-11-02）

原始回合及两次目标续跑共三个连续回合，来源 pin/字节不一致、可信 Chrome 入口和 Native 配对阻塞均未恢复。第二轮已精确检查 service 的 14 行新增/2 行删除差量，并检索原 Cookie 的 review/provenance/source/verification/result/receipt JSON，未找到当前 blob 的匹配回执；第三轮再次实读上述两个 pin/blob 与上一轮完全一致，默认 Native manifest 仍不存在，也未收到用户的可信入口恢复事实。因此实际调用 `update_goal(status="blocked")`，工具返回 **`blocked`**；完整 objective 保留，未标完成或 `PRODUCT_DONE`。回执在 `artifacts/webflow-auto-20261102/resume-01a19c17/goal-blocked-turn03.json`，第二/三轮诊断在同目录 `blocked-audit-turn02.json`、`blocked-audit-turn03.json`。

A–D 仍为第 12.11.1 节的 `NOT_TESTED` 状态，无真实 candidate/request/run/result。两次续跑均未重试浏览器、测试、构建、打包或 Native 请求，未改业务、来源 pin、安装与授权；原浏览器会话已释放，未持有共享运行资源。需要原来源 owner 完成审查/登记及可信 Chrome/Native 入口恢复后，再直接继续 A→B→C→D；不以重复巡检或另建任务维持续跑。

#### 12.11.3 用户授权桌面操作后的最新现场与交接（2026-11-02）

**最新优先级：** 用户明确授权 Computer Use 直接操作，不再让用户代开侧栏；随后要求创建新任务继续，并建议优先评估「开发 → 本地项目 → 在侧栏调试」及热更新，原安装更合适时可继续。独立专家方案评审争取 ≥95，未审为 `NOT_SCORED`，源码/组件评分不能替代真实核心链。原目标收尾实读为 **`paused`**；这是实际工具状态，未因交接标完成或修改应用数据库。

桌面工具 `mcp__opendesk__tm_*` 实际可用，Accessibility / Screen Capture / Input Monitoring 均获准。原 Chrome skill 的内部页/侧栏控制限制不再是桌面入口不可用的证明。正常坐标点击、网页输入和截图已成功；`tm_focus_window` 的 AppleEvents 激活超时、PID 定向 Unicode 输入失败，以及原生文件框/IME/动画驱动问题与产品故障分开处理，未改产品迎合驱动。最终通过正常系统键盘事件发送 Return 的命令已结束，退出码 0，无该命令在途。没有真实任务消息或 Controller 请求被提交。

**现场证据：** 同目录 `artifacts/webflow-auto-20261102/resume-01a19c17/` 下 `extension-loaded-details.png`、`extension-path-details-02.png`、`sidebar-webflow-search-03.png`、`handoff-sidebar-current.png`。真实启用扩展 ID 为 `ljclbnojkhhgdpoaaggiihlmidgcoihi`，Developer@0.1.0，加载来源确认为本仓库 `dist/development`。最初搜索 Web Flow 无匹配；经原「导入扩展 → 选择文件」进入原生选择器，期间用户中断。**最终只读核对已看到真实 Web Flow 宿主页和「脚本」列表**，选择器已关闭；没有把未观察到的安装确认归为本任务成功，实际安装版本/包 SHA 仍待核对。当前没有可信自动滑块；百度 1.1.1、Google 1.0.0 均显示 `E_PERMISSION: Task is disabled or not installed`，运行按钮不可用。优先查百度原安装/启停，不切回手动 Run 作为主线。

**来源阻塞已有新进展：** 独立只读审查者 Noether `01a19c32-dd16-7550-82b5-53431f59699b` 已完成两份精确源码审核，回执 `source-review.json`：service blob `ec2750e5945198d87a60606a40875ffe3f1f3482` 的损坏 Vault 例外仅允许查看/撤销，账号仍未核实，写入/提交/代际/UNKNOWN 围栏保留；share blob `6aa681f2c82299471f55586e9783d21dee95128e` 与原独立审查完全匹配，不复用已变化 React UI 的旧通过结论。已据此**仅修改**原 `scripts/bundle-provenance.mjs` 的两条精确 SW 来源登记及 `tests/environment/cookie-account-provenance-r134.test.mjs` 的对应固定输入；没有修改 Cookie 业务源码或扩大允许目标。两文件当前未提交，保留其他 owner 业务 dirty，不单独提交会让 HEAD 与来源字节不一致的 pin。

- 原来源/目标/字节漂移/符号链接门禁：`node --test tests/environment/cookie-account-provenance-r134.test.mjs`，10 PASS / 0 FAIL，日志 `source-admission.log`。
- 原损坏账号查看/撤销、来源/安装/权限/会话代际/UNKNOWN 定向检查：`source-review.json` 所列 `--test-name-pattern` 与三个原 service 测试文件，10 PASS / 0 FAIL，日志 `source-behavior.log`。两条命令串行进程最终退出码 0；输入未变可复用，不扩为 Cookie 产品验收。

日常模式仍是旧静态开发包；尚未启动 `npm run dev`、写 dist、重载扩展或建立 serve 连接。原 Native 默认 doctor/manifest 缺失证据仅适用于默认安装，实际扩展 ID 现在已可通过可信界面核对；Native 只在下一操作确实依赖时处理，不能盲目 cleanup/setup 或换 ID。当前唯一正式 Web Flow 包仍 v0.3.4 / SHA `5a69f22c3fca72d39cefce7359119230caceeddd3ff86489af44add0a0052298`；包字节没有改变。

**接收方下一步：** 先恢复本节最新现场，评估项目本地调试 watcher 与 Browser 固定可信代码的原 `npm run dev` 各自职责；预览不能授予持续自动许可，也不能把整份包 JS 提权。优先复用已有入口，检查单 writer 后恢复 `dist/development`，核对新指纹/serve；在原 Task 安装/启停链解决百度的 `E_PERMISSION`，让真实滑块出现并完成精确范围审核。再执行两次全新合法候选与真实关闭拒绝的 A→B→C→D 证据，按当前范围做独立专家评审。多步骤 B、跨对话、MCP、完整回传/AI续答、production、宽度缩放与压力矩阵仍延期。第 12.10 预存 MCP 段落和所有并行 dirty/索引均保留。

新任务接手后，原 owner 停止 Web Flow 主线源码、Chrome 桌面输入、开发端口和输出目录操作。没有 dev/fixture 服务或真实 Task 请求需要接管；本轮定向测试和系统键盘命令均已结束，浏览器页面留给新 owner 从正常入口继续。

**接手实读（任务 `01a19c45-de3d-7c01-b026-2d706899350c`）：** 本任务 `get_goal` 为 null，已按上文当前阶段创建唯一 active 目标，原任务 paused 不变。现有 main / HEAD `a8b26c13a913ddff6a73904ad76887deda44db66`，并行改动保留。桌面实读确认 Web Flow 脚本页仍打开、无自动滑块、百度显示原 `E_PERMISSION`。发现与复用判断：业务 owner 仍是本项目；可信滑块沿 `trusted/AutoSettings.tsx` → 原可信 React 工作台与 Bridge；本地项目调试只更新沙箱 UI，不能更新固定可信代码或继承正式自动许可。因此本次先沿原正式安装入口继续，核对 43119/43120 无 writer 后启动唯一 `npm run dev`，输出仍是原 `dist/development`。本任务接管该 dev writer 和 Chrome 桌面输入；下一操作为待 serve 首次编译完成后，经正常 Chrome 入口安全重载并核对连接/指纹，再处理原百度 Task 安装。未提交任何候选或 Task 请求。新证据目录 `artifacts/webflow-auto-20261102/resume-01a19c45/`。

**2026-11-02 20:53 最新调整与移交：** 用户明确要求创建新任务继续，指出大量截图方式有严重问题，要求优先浏览器 MCP、Computer Use、AppleScript / OpenDesk AI CLI 等有效控制方式。本任务停止浏览器输入，不再截图巡检。`get_goal` 实读为 **paused**（用户本次调整后的真实状态），未标完成。开发环境已恢复：唯一 writer PID **64855**，exec session **56726**，43119/43120，原 `dist/development` 与真实 ID 不变；首次编译完成，Chrome 经正常详情页重载；真实「调试 → 本地开发服务」明确显示已连接，指纹 `e589f1a1e01f`，证据 `actual-serve-connection.png` / `serve-identity.json`。不是仅依据 RUNNING 判连接。

实际 Web Flow 页头已出现可信“自动运行”区域，但回读失败，显示 `自动授权仅允许真实可信 Side Panel`；尚未出现可操作的状态滑块。错误来自 `src/native-agent/chatgpt-bridge-trigger-gate.js` 的 `actualSidepanel` 首条检查，而非 UI 的 verifiedSidePanel 前置。原 `src/environment.js::resolveToolSender` 已处理 Chrome Side Panel MessageSender 缺少 documentId 的唯一原生上下文恢复；gate 当前未复用。**缺少 documentId 是待确认假设，不能写成已证实根因。** 本任务只给该拒绝增加了无身份值的分类文案（宿主路由未匹配 / Chrome 未提供 documentId / 缺少原生上下文查询），无授权规则变化；增量编译已完成并经原安全检查输出 ready **9035cf03221b**，尚未在真实 UI 读取该分类。下一 owner 应先用结构化诊断确认具体失败条件，再复用已有 resolver 最小修复并验证真实侧栏通过、伪造/普通 tab/歧义 context 拒绝。诊断源码改动未提交。

真实「我的」显示自动化任务 **0**；百度不是仅 Web Flow 展示失步，需按原「我的 → 添加任务 → 浏览任务目录」验证并安装固定 `baidu.search.top3@1.1.1`，原包与哈希不变。没有发送 ChatGPT 消息、提交 candidate/request/run/result、运行草稿或安装 Task；原聊天项目页上有用户既有长草稿，**不得覆盖或发送它**，正式试验选已附着完整轮次的独立对话。截图默认 activeWindow 会裁掉屏幕顶部 25px，导致早期坐标偏移；已用 target=screen 分类为驱动问题，不能据 ACK 判点击成功。

独立只读评审者 James `01a19c4a-619c-7982-8cf8-739baca41db7` 已启动，限定源码/方案与现有证据，禁止编辑和占用运行资源；已通知移交并请求结论。当前仍 `NOT_SCORED`，真实 A–D 未完成。新任务接管上述 writer、Chrome 输入与 gate 诊断源码；原 owner 不再重复控制、编译或停止该服务。既有 Cookie 来源审查与定向通过直接复用，pin 仍不得脱离其他 owner 的对应业务字节单独提交；第 12.10 MCP 预存正文与全部 dirty 保留。

**创建回执与独立评审补充：** 已创建 local / 原保存项目任务 `01a19c55-9718-7662-ae6b-259757ad1a9d`（host `local`），没有 worktree 或新分支。已发送最新方法纠偏、准确现场、资源与未提交差量。James 随后完成只读静态评审：方案 **90/100，尚未达到 ≥95**，真实产品仍 `NOT_SCORED`。两项 P1 源码推演为：`chatgpt-task-discovery.js:34–70` 完整首批历史后追加的完整历史可能被误判新轮次；`chatgpt-fixed-bridge-host.js:704` 最终回答核验至 gate 最后持久守卫/submit 之间回答失效的时序窗口。均未新增运行复现，不将推演当原生事实；已连同唯一原生上下文恢复的严格拒绝要求发送新 owner 核实和最小修复。旧 owner 至此停止实施与共享资源操作。

**2026-11-02 本任务结构化控制与核心链收尾（owner `01a19c55-9718-7662-ae6b-259757ad1a9d`）：** 接手实读 `get_goal=null` 后按当前 A–D 创建唯一 active 目标；旧任务的 paused 状态不代表完成。沿用 main、原唯一 dev writer PID 64855 / 43119、43120 / `dist/development`，没有第二个 dev/build、分支、worktree、PR 或 Native 配对变更。最终真实「调试 → 本地开发服务」显示已连接，扩展 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`，指纹 **`868d392260b8`**；这是持续开发证据，production 仍 `NOT_TESTED`。

控制方法实际改为浏览器 MCP 优先尝试、macOS Accessibility 结构化读取/定位、Computer Use 原生点击与 AppleScript 只读 DOM。MCP 新页控制超时后未循环重试；确认 AppleScript 的真实 `execute javascript` 可用后，以有界 DOM 投影读取完整候选、结果与百度自然结果，不把一种插件的限制当成浏览器不可控。桌面输入先激活 Chrome，再以实际窗口标题守卫；AXPress 与部分长文本输入的 ACK 不代表网页生效，源码逐字节回读曾发现输入丢字并阻止 Run，最终通过原生 Accessibility 设置相同文本并核实 SHA。全程只用一张屏幕截图校准控制坐标，不做逐步截图循环。原项目页既有草稿未覆盖或发送，最终只读确认仍在（`original-draft-preserved.json`，173 字符）；主页及临时聊天复制了旧草稿，因此实际测试使用独立的既有 Web Flow 测试对话，不在含旧草稿的输入框继续。

**本次最小修复与归属：**

- 真实 Web Flow 首先读到分类错误 `Chrome 未提供 documentId`。原 gate 在调用通用 resolver 前拒绝了合法 Side Panel；现在复用 `environment.js::resolveToolSender` 和唯一 URL 合同，仅允许无 tab、顶层、同扩展、精确 URL 的唯一非隐身 `SIDE_PANEL` 原生 context 恢复缺失 ID。显式陈旧 ID不替换，恢复身份固定，普通网页/扩展 tab/沙箱/tool/preview/scheduled/嵌套/歧义 context 继续拒绝。
- 独立评审指出的分批历史误触发已用定向用例复现：原 `chatgpt-task-discovery.js` 仅凭 DOM 追加会把首批完整 U0/A0 后的历史 U1/A1 当新轮次。现在只在真实发送按钮点击或原生 Enter 见证下，匹配精确新用户文本/身份及唯一完整回答；合成提交、历史、重新生成、重挂载和重复内容不自行产生许可，监听器按原生命周期清理。
- 原最终提交 guard 的回答失效竞态亦先复现 RED。现在在原 ledger 的 `controllerSubmitted` 持久写入与批准检查之后，再通过 `workspace-chatgpt.js::assertWebFlowReplyCandidate` 读取最新唯一完整回答，逐项核对原 candidateId/turnKey/answerKey/字节；后面只有同步自动撤权代次、来源/请求/权限围栏和原 Authority submit。读取期间关闭、逐任务撤销、导航、请求取消或移除权限均阻止提交，没有新增 Runner、授权层或消息通道。
- 写入仅为上述四个原 `src/native-agent/` 文件、原发现测试、项目 `auto-host.test.mjs` 与新增 `reply-admission.test.mjs`，以及本节。Web Flow UI/任务源码及正式 v0.3.4 JSON 字节未变，不重复打包。Cookie pin/业务、ScrapyJS、云控及预存第 12.10 节全部保留，不归本次提交。

**真实安装与 A–D 证据：** 原「我的 → 添加任务 → 浏览任务目录」导入 `baidu.search.top3@1.1.1`；直接导入按钮未打开选择器时沿原目录文件入口继续。安装验证在百度首页使用与包相同的源码 SHA `28d1d508a5fd8e04eb7dfbffb6ca36c6a545bb66feaa772b74a971a6e0bbb5e8`、参数 `{"query":"OpenDesk Browser","limit":3}`，验证 Run `3657af47-8a6f-4747-b2e3-77ef4e02d079` / Result `518170b6-bac9-4356-a561-cae82b7fb8f4` 为 completed/released 且 success/3。随后原核对运行证据 → 设为本地可用 → 安装通过；这是安装验证，不冒充自动触发。真实安装 ID **`da7b0581-5788-45c5-8316-ea7c03130d51`**、generation **1**、revision 1、manifestHash `adf0cc21e1aa498b169846256f92cf65da42f3c9d27011b29205e164f26bea4b` 已由可信审核界面读出。

在可信 Web Flow 宿主页审阅并批准上述固定安装、首页及精确参数，原生点击开启滑块。官方测试对话的准备轮次收到 `READY-WF-20261102` 后，以下两个新用户轮次产生唯一完整 `webflow.task.intent.v1` 助手代码块；没有点击采用/手动 Run，也没有第二次批准：

| candidateId | 原 requestId | 原 Run | 原 Result | 当前核心结果 |
| --- | --- | --- | --- | --- |
| `wf-20261102-01a19c55-a2` | `d24809aa-6974-4235-ad2b-10e1eb61dfcf` | `dc89512a-7f09-4b41-923f-502379f37837` | `8903feb2-ea64-483b-813e-519ff141a718` | saved 固定版本，completed/released，success，3 条 |
| `wf-20261102-01a19c55-a3` | `7ebb32da-b160-48a0-bfd1-3bb7ce1f6d45` | `7ce41ab8-9ad0-47f0-b1f5-4dcc4bcfbb69` | `1fa794a3-dfb2-4d4a-ac8b-ccc7a602d7c2` | 同批准的第二次独立执行，completed/released，success，3 条 |

两次原 trace 均含真实首页输入回读 `OpenDesk Browser`、一次搜索点击、目标导航及三条结果读取；输入世界是原 Controller 的 **ISOLATED DOM**，不是操作系统键鼠事件。结果已由原 Bridge 回到同一测试聊天，现有 AI 也已回复；这只是沿用的实际观察，不据此补做或宣称完整长结果/AI 续答合同验收。

再发同 candidate a3 的完整合法回复，真实显示 **`E_BRIDGE_REPLAY`**；原生关闭总开关后，新 candidate **a4** 的完整合法回复真实显示 **`E_WEBFLOW_AUTO_DENIED`**，均未自动重试。关闭并重开真实 Side Panel 后，新 host `722bed3c-7b50-4d30-8be9-fa7acb250b28` 仍读回关闭。最终通过原「开发 → 运行结果 → 运行记录与技术信息 → 刷新运行历史 → 完整历史与版本身份」读取持久记录：**恰好 3 Run / 3 Result**（一次安装验证、两次自动执行），没有重复/关闭后的新 Run；两个 saved Run 的原结果投影 `results[].value` 与各自返回正文逐字段 `deepEqual` 通过，Run/Result/源码 hash/完成及释放状态相符。原可见百度同查询页面的前三条自然结果标题和 directUrl 与两次结果一致；百度转链 token 为响应相关值，不冒称相同。首次 a1 回复把协议加转义并将目标写成 Markdown，未准入，保留为格式拒绝证据，不计作成功或 UNKNOWN 重放。

原始证据统一在 `artifacts/webflow-auto-20261102/resume-01a19c55/`：`core-proof.json`、`installed-task-identity.json`、`bridge-result-a2.json` / `bridge-result-a3.json`、`final-durable-history.json`、`visible-baidu.json`、`replay-a3-status.txt` / `off-a4-status.txt`、`off-reopened.txt`、`dev-final-connected.txt` 及有界 DOM/Accessibility 回读。它们是本机开发证据，不把 ignored 生成物成堆提交。

**最小验证：** `node --test projects/webflow/tests/auto-host.test.mjs projects/webflow/tests/auto-grants.test.mjs projects/webflow/tests/reply-admission.test.mjs tests/environment/chatgpt-task-discovery-p0.test.mjs`，**77 PASS / 0 FAIL**（`targeted-safety.log`）；覆盖实际修复的真实 sender 恢复/拒绝、初始完整分批历史、真实发送见证、最终回答替换/流式/冲突、同步关闭/撤权与 UNKNOWN 不重放。源码语法及本范围 `git diff --check` 通过，沿原 watcher 增量生效；没有全仓测试、production 构建或重新打包。

本轮 **A–D 核心开发链已取得真实开发候选证据**；独立复审结论以随后实际回执补记，未审不写 95。下一阶段只有用户明确要求才开展：多步骤 B、跨对话、持久队列、MCP 产品接入、完整回传/AI 续答、production、宽度缩放或压力矩阵。总开关最终保持关闭，百度固定安装与精确授权保留；原 dev writer 保持服务，不停止他人进程。

**独立复审实读：** James（`01a19c4a-619c-7982-8cf8-739baca41db7`）已只读核对本次差量、`core-proof.json` 及原公开 Durable 历史，结论为 **96/100，第一阶段 development 核心链可接受收尾，原两项 P1 已关闭，本范围未发现剩余 P1**。他确认两次 saved Task 的独立身份、完整公开持久结果与回包一致、三条结果、输入/单次点击、重复与关闭拒绝，以及新 Side Panel host 的关闭读回；这是对提交材料的独立复审，不冒充专家另行操作 Chrome。其他安全负例仍仅为组件证据；production、完整矩阵、MCP 产品与完整 AI 回传继续延期。当前任务完成不改变旧任务 paused 状态。

### 12.11.4 核心使用入口：复用批准、生成指令与结果指引（2026-11-02）

**当前操作与复现：** 用户要求复用已有脚本和自动执行证据，直接完善核心。真实侧栏的可信页头显示“自动运行：已关闭”，沙箱概览却显示“自动触发 未接入”“没有公开的逐任务自动授权与总开关状态读写合同”，页脚仍写“无自动授权或后台执行”。本轮完成“打开现有应用 → 找到已有脚本批准 → 生成并复制有效指令 → 知道原聊天结果/失败在哪里”，不重新安装/运行百度 Task，不建立总 GOAL。

**发现与复用：** owner 仍为 `projects/webflow/`。公开 `sidebar-tools.zh-CN.md` 的 `tasks.read({taskId})` 只返回固定安装元数据，`tasks.read({clientRequestId})` 只读取本 App 原请求，不能读取 Bridge 自动批准或任意聊天结果。真实可信消费者 `trusted/AutoSettings.tsx` 已经从原 `webflowAuto.readAutoSettings` 获得批准/安装投影，直接复用。沙箱只修正引导，不自报实时开关，不新增 SDK/RPC、数据库、Runner、授权或安装层。

- 概览移除矛盾状态，接上原可信滑块、精确批准与原聊天任务卡的进度/结果/失败路径；明确本界面“记录”只保存手动请求。旧手动、一次批准、持续自动、取消/恢复路径保留。
- 可信授权区先显示已有批准，再显示新增/更改范围。有效批准新增“生成 ChatGPT 指令”与复制：精确复用 taskId、targetUrl、args，每次生成新 UUID candidateId，保持原 `webflow.task.intent.v1` 严格五字段及 `opendesk-task` 代码块。参数反引号采用 JSON Unicode 转义，不能结束代码块。
- 生成/复制不批准、不开关、不提交任务。关闭时提示先开启；安装改变、撤销、目录未核验、读取失败或刷新时不提供生成入口，刷新/关闭丢弃旧文本。复制失败仍保留只读文本及手动复制入口。实际执行与防重放仍经原 Bridge 逐次核验。
- 固定组件仅更新 `scripts/bundle-provenance.mjs` 的 Web Flow 精确来源 pin；原第 12.10 节 35 行及 Cookie pin/业务、ScrapyJS、云控 dirty 保留，不混入本轮提交。

**对应最小验证：** 新增生成/复制行为触发原 `auto-settings-ui.test.mjs` 的相关控件检查及三项新行为测试：严格五字段/新 ID/原批准范围、无有效批准不生成、复制与失败保留。原 13 项及后加复制项分别通过；原包/模型 6 项、概览→脚本/帮助导航 1 项、固定来源准入/拒绝 2 项通过，共 23 项。未重跑原 77 项、整组恢复、真实 Task 或模型。首次新挂载只读 textarea 的夹具失败来自 Linkedom 缺少 `defaultValue` 浏览器反射及属性大小写差异，仅修夹具。`node --check`、同源包和差异格式检查通过。

**真实 Chrome UI：** 原扩展 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`，通过原安装器同 ID 导入 v0.3.5，新概览/可信控件已出现，无卸载。原百度批准仍有效，精确参数 `{"limit":3,"query":"OpenDesk Browser"}`、首页 `https://www.baidu.com/` 保留。原生点击生成、复制、再次生成：实际 AX Unicode 与剪贴板逐字一致，两次 candidateId 不同，均通过原严格解析器；未发送 ChatGPT，模型请求 0，Task start 0，开关保持关闭。原生证据仅覆盖入口/生成/复制；真实自动执行与 Durable/原聊天反馈复用 12.11.3，不冒报本次新字节重跑通过。

控制中 Chrome 标签悬浮提示被 Computer Use 窗口元数据误认成前台，部分 AXPress/瞬时鼠标 ACK 无效果；使用真实 AX 主窗口标题/控件定位、带指针移动的原生 CGEvent 后，按回读确认生效，未用网页合成事件。仅留两张必要诊断截图。`pbpaste` 中文导出实际为 GB18030，正确解码后与 AX 完全一致，属于导出编码差异，没有修改产品规避。

**包与持续开发：** 唯一 `webflow.opendesk-tool.json` **v0.3.5 / 53,597 bytes / SHA-256 `c64b7e7e4a968078af581dce05730e5845e4dfab4de084162c5262f405b36e19`**。原 candidate → 定向门禁 → `--promote-from` → `--check-project` 同源通过，四项 capability、两个 Task pin 未扩展。交接 PID 64855 已退出、两端口无监听，恢复原唯一 `npm run dev`：新 writer **85861**、43119/43120、原 `dist/development`。真实调试页显示“开发服务已连接”，指纹 **`105c832e5cf9`**（完整 `105c832e5cf9aa25ffcd84d1f2717f4fdc4984df9d2ab539cfee5dc695459388`）；未换扩展 ID/路径/Native 配对，没有第二个 writer。

证据在 `artifacts/webflow-auto-20261102/core-entry-01a19caf/`：`approved-scope.ax.txt`、两份 `generated-prompt-*.txt`、`copied-prompt.ax.txt`、`copied-prompt.utf8.txt`、`native-prompt-proof.json`、`dev-final.ax.txt`、`dev-serve.log`。最终留在 Web Flow，开关关闭、原批准保留。下一条正常使用动作是从已有批准生成并复制新指令，用户准备执行时再开自动运行并在原聊天发送；无需重新创建或安装脚本。多步骤 B、跨对话、持久队列、MCP 产品、完整长结果/AI 续答、production、宽度缩放/压力和新评分继续延期。

### 12.11.5 用户最新纠偏：在侧栏完成真实核心链路测试（2026-11-02，核心实测结果见 12.11.6）

用户要求创建新任务继续，指出看不出核心测试已完成。当前明确的完成标准是：固定提示词在真实 ChatGPT 发送 → 完整回复为严格脚本协议 → 触发原已安装脚本 → 实际百度等网页自动化 → 在侧栏 Web Flow 看见同一次执行的结果或具体失败。12.11.4 只验证生成/复制，不等于此链已在新版本通过；12.11.3 的历史真实执行可复用为参考，不能代替本轮改动后的最终核心操作。

用户同时指出网页注入的“OpenDesk · 浏览器任务”严重遮挡、干扰访问，要求过渡到侧栏扩展。下一 owner 直接检查并迁移必要的执行状态、结果/错误、停止与手动/一次批准交互到已有 Web Flow/可信控件，移除该侵入式网页悬浮面板。不能仅隐藏 CSS 或直接删除承载监听、严格解析、原聊天送回与来源/草稿保护的整个模块；复用原 Bridge/Authority/RunHost/持久结果，沙箱不提权，不新建第二条执行链。

本次已明确授权按修改后的正常产品入口完成一条真实端到端核心链；不再以“之前跑过”或“只复制成功”跳过本次发送、完整回复、自动执行与侧栏结果核对。用户以百度搜索相关人物为代表场景；复用现有固定搜索脚本，实际关键词如改变，必须按原可信审核绑定精确参数，不扩大旧批准或编造旧人物测试证据。继续保护已有用户草稿、UNKNOWN 不补跑及真实来源/安装/权限/撤权；完整矩阵、production、跨对话/多步骤、MCP 产品和新评分仍延期。

交接前实读 main HEAD `d36e69d01`、dev writer PID 85861 仍在；本任务 `get_goal=null`，无活动目标需暂停，未改变其他任务目标状态。新任务创建成功后由新 owner 接管源码、Chrome、watcher 与原输出，旧 owner 停止操作这些资源。


### 12.11.6 侧栏核心自动链已真实跑通（承接 2026-11-02 授权）

**最新阶段与入口：** 用户随后明确“先完成核心功能”，旧网页大浮层的删除可以延期，并要求优先 Accessibility / AppleScript / DOM 等准确、低截图消耗的方法。本次保留旧浮层，实际采用“扩展 → Web Flow → 任务范围与授权 → 生成 ChatGPT 指令 → 官方原对话原生发送”；旧浮层采用、执行、批准等点击 **0 次**。未创建新任务、Goal、分支、worktree 或 PR。

**发现与复用/写入归属：** 继续复用已安装 `baidu.search.top3@1.1.1`、原精确批准 `https://www.baidu.com/` / `{"query":"OpenDesk Browser","limit":3}`，未创作或重装脚本、未扩为任意人物参数。`projects/webflow/trusted/CurrentTask.tsx` 是固定编译的可信视图，业务组件及专属测试归本项目；原 `chatgpt-fixed-bridge-host.js` 只投影既有运行/持久结果/资源释放/聊天交付，沿原协议对精确 document 派发侧栏操作，原 `tool-shell.js` 仅固定接线。沙箱及 JSON 未获得控制器、chrome.* 或动态可信代码。原页面监听/解析/发送见证/交付与草稿围栏保留；手动、一次批准、五分钟批准、查看执行页、取消均复用原请求动作。控制必须来自真实可信点击，原 tab/document/url/window/request 不匹配即拒绝；UNKNOWN 不生成新请求或补跑。新候选拒绝前清除上次结果，当前投影不会把其他 request 的结果接到新请求上。

**实际失败与最小修复：** 首个富格式生成提示词在官网编辑器把网址变成富链接，发送前读回发现换行，未发送该份变形草稿。网址标准转义后，候选 `wf-a1c9e10b-6822-4343-b14c-ba8d3a10817b` 已真实发送并取得合法五字段完整回复，但官网把用户消息中的 Markdown 围栏渲染掉，原精确发送见证拒绝，未启动 Task。这不是 Host 执行失败，也没有放宽见证或重用该候选。生成器最终输出单段文字加精确 JSON，网址采用 `\u002f`、参数反引号采用 `\u0060`；解码后的 Task/目标/参数不变，输入不含代码围栏，模型回复仍必须是唯一 `opendesk-task` 完整五字段代码块。新提示词经原生 AX 写入并逐字读回一致后才发送。

**本次同一开发候选的真实核心结果：**

| 阶段 | 本次证据与结果 |
| --- | --- |
| 实际发送与协议 | 新 candidate `wf-8a241436-4ea3-40ee-b6b2-6275e76cca3b`；实际新增用户消息与生成指令一致；随后唯一完整助手代码块与原五字段逐项相同 |
| 原固定脚本 | request `21e1ce7d-591c-4c9a-a18a-db253e0d2562`；Run `594b0d98-c05b-427b-bc5e-067699d80caf`；Result `08be9873-9fa5-4f44-83d7-7929b108abf6`；saved `task:baidu.search.top3:1.1.1` / r1 / source SHA `28d1d508a5fd8e04eb7dfbffb6ca36c6a545bb66feaa772b74a971a6e0bbb5e8` |
| 真实网页业务 | 自动打开百度、原 Controller ISOLATED DOM 填词并单次搜索；独立 AppleScript 只读 DOM 在真实搜索页捕获 3 条，标题与 slot `1/2/5` 和同次脚本结果完全一致；不是只凭 completed |
| 持久结果与释放 | 原 Host 的既有 Controller snapshot/Codec 校验同一 Run/Result 后，可信“当前任务”分别显示 completed、持久结果已核实、released；原 trace 含 input before/started/returned、click started/returned、navigation observed、results read |
| 原聊天交付 | 同一原对话新增结果消息恰好 1 条，request/Run/Result、revision/sourceHash 与侧栏相同，完整 data 逐字段等于侧栏结果；官网已完成后续回复；未扩为长结果/AI 续答正式验收 |
| 可见侧栏 | “当前任务”显示同次结果和明确状态；切到调试后从“扩展”重开仍显示该次完成回执；最终停留 Web Flow，自动开关已恢复关闭、原批准保留、测试输入为空，原项目页 173 字符草稿仍在 |

本次三条标题为 `OpenDesk | OpenDesk`、`openDesk - OpenProject brings open source project management to openDesk`、`OpenProject 13.1: Share work packages, dynamic meetings and much more`。原始输出时间为 `2026-11-02T16:17:03.804Z`（北京时间 11 月 3 日 00:17），证据目录沿用本次任务开始日期。

**验证与运行环境：** 原 Host/授权负例、可信组件、页面取消/交付围栏和新增侧栏 document/request 控制检查共 52 项相关检查通过；提示词最终改成单段后单独重跑其 15 项组件检查通过。固定来源精确 blob 及禁止进入 SW/其他宿主/Worker 的负向检查通过。Linkedom 的 select.value 仅 getter 导致的新增夹具失败已补真实反射，不改产品迁就夹具。旧取消测试的异步挂起由新增回调意外返回整个执行 Promise 引起，修回原“提交后立即返回”，24 项原生命周期检查通过。未跑根 npm test、完整矩阵或评分。

日常仍为 Developer 持续开发、同一扩展 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`、原 `dist/development`、43119/43120。新增可信来源/提示词字节要求固定来源 pin 同步，经本任务接管的原 writer 顺序重启加载，始终只有一个 writer；最终 PID `94203`。真实调试页显示“开发服务已连接”，完整 revision `243ae9d3b96cfca9df566502f02a482a9cb7e61e3de7597225bfbe6dab9689a5`，不是仅凭 RUNNING。正式 v0.3.5 JSON/source 文件未变，保留原 SHA `c64b7e7e4a968078af581dce05730e5845e4dfab4de084162c5262f405b36e19`，没有无意义重打包。Cookie/ScrapyJS/云控、Cookie pin 与预存 12.10 MCP 内容保留，不混入本次提交。

**证据：** `artifacts/webflow-auto-20261102/core-migration-01a19ce9/core-proof.json`、`core-prompt.txt`、`core-filled.json`、`core-protocol.json`、`visible-baidu.json`、`sidebar-result.json`、`sidebar-identity.json`、`chat-delivery.json`、`core-final-sidebar.ax.txt`、`reopened-result.ax.txt`、`final-visible.ax.txt`、`dev-connected-open.ax.txt`、`final-chat.json`、`dev-core.log` 及定向检查日志。仅一张图片用于定位最初被滚动容器裁切的按钮；主验证为 AX 及只读 DOM，原生操作后均回读，不将点击 ACK 当成功。

**当前完成边界：** 当前核心自动链 `CORE_AUTO_E2E=PASS`。新增侧栏手动/一次批准/停止有源码和 Node 行为证据，单独真实 Native 测试仍 `NOT_TESTED`；旧网页浮层删除按用户最新指示延期。跨对话、多步骤 B、持久队列、MCP 产品、完整长结果/AI 续答、production、宽度缩放/压力、完整矩阵和评分仍不属于当前阶段。没有借此宣称整个长期产品已完成。


### 12.11.7 保存阶段结论、澄清持续自动触发与用户亲测（2026-11-03）

用户要求把阶段性测试/结论保存在扩展项目，并希望亲自复制提示词观察真实效果，避免只相信 AI 声称完成。本节仅整理已有证据和准备输入；没有重新调用模型、运行 Task、启动构建/产品环境或扩大 MCP 实施。

**结论分开记录：** 当前候选已证明的是“官方 ChatGPT 网页完整协议 → 原 Bridge/Host/Authority/Native 执行链 → 已安装 Task → 同次持久结果 → 侧栏与原聊天交付”。触发模式是已持久保存的精确范围持续批准，发送提示词后没有再点击采用、执行或五分钟批准。本次没有正式 MCP 工具调用；单凭模型的结果解说或把这些 Run/Result ID 填进另一份 MCP 报告，不能认定 MCP 链通过。正式 MCP 真实调用和与原 Task/交付身份的关联仍为 NOT_TESTED。12.11.3 有旧候选同批准两轮历史；最新候选在 12.11.6 只实际验证一轮成功，不冒报最新候选两轮或长期无人值守通过。

**已保存在唯一项目：** [精简原生实测结论](../evidence/core-auto-20261103.json) 固定引用源码提交、构建指纹、精确范围、原 candidate/request/Run/Result、三条网页结果及独立观察匹配，注明自动触发与 MCP 的不同结论。[第一轮提示词 A](../tests/manual-auto-baidu-a.prompt.txt) 与[第二轮提示词 B](../tests/manual-auto-baidu-b.prompt.txt) 均使用全新 candidateId，状态 PREPARED_NOT_SENT。只保存可审阅的精简证据及人工测试输入，不把整份网页、用户草稿、Cookie、截图或生成日志装入正式工具 JSON；原始细节仍留 12.11.6 的本机 artifacts。

**用户亲测顺序：**

1. 在真正 Chrome 同一窗口打开“扩展 → Web Flow”，保持侧栏打开；核对 `baidu.search.top3@1.1.1` 已安装且已有批准有效，地址 `https://www.baidu.com/`、参数 `{"query":"OpenDesk Browser","limit":3}`。上轮收尾时总开关已关闭，测试前亲自开启“自动运行”；不需要重新批准相同有效范围，也不要操作旧网页浮层。
2. 将 A 文件中的整条单段文字复制到官方 ChatGPT 已有对话，确认没有旧草稿/附件/输入法编辑后亲自发送。仅复制提示词内容，不把展示提示词的 Markdown 围栏一起贴入输入框。模型应回复唯一 `opendesk-task` 五字段代码块；随后不要点击任何采用、执行或 Run。
3. 人工观察百度页是否自动打开、填写 `OpenDesk Browser` 并搜索；运行结束页面可能很快自动关闭，实际没看见就记“未观察到”，不能让 AI 的叙述代替这项人工观察。查看侧栏“当前任务”的任务/参数、新 request/Run/Result、真实三条结果、持久结果核实和资源 released；原聊天结果消息必须使用同一组身份。结果排名可能随网站变化，不要求复刻历史标题。
4. 第一轮完成且 released 后，不更改开关或批准，发送 B 文件。第二轮也应自动执行，无再次采用/执行/批准，产生不同的新 request/Run/Result。两轮全部由用户实际看见后，才将最新候选两轮持续自动验证补记为通过；本轮准备文件没有代替用户运行。
5. A/B 候选各只使用一次。以后每次点击已有批准中的“生成下一次指令”，取得新 candidateId；参数改变须审阅新的精确范围。UNKNOWN/停止未确认时只查询或停止原请求，不发送另一条候选补跑。测试完可关闭自动运行，保留原批准。

**“持续”的准确含义：** 同一精确有效批准下，未来每条合法的新完整协议回复均可自动准入；用户负责发送新指令，原权限/安装身份仍逐次核验。它不是关闭侧栏后仍会循环运行的承诺，也不等于已经完成跨对话持久队列。原始结果、触发方式、人工网页观察、资源释放和聊天交付须分别判断。

**验证范围：** 仅核对新增 JSON、两个提示词经原严格五字段解析器解码后的范围/新 ID、项目相对链接与差异格式；未再次运行产品或模型。测试文件和证据不进入 `tool.config.json.files`，原唯一 v0.3.5 正式安装包未变。


### 12.11.8 用户实测反例：新 ChatGPT 对话未自动触发，旧结果混入（2026-11-03，待修复）

用户明确要求创建新 Codex 任务继续完善和测试。用户在新 ChatGPT 对话发送提示词，自动运行显示“已开启/仅限已批准的精确范围”，但没有看见自动触发。现场对话为 `https://chatgpt.com/g/g-p-6ae779125890819197fcee27dd51d25e-opendesk-browser/c/6ae8bcfb-cee0-83ee-9d6b-be0cb9985ce3`。当前任务仍提示“先选择任务并建立请求”“可手动执行或批准一次”；选择显示 `installed:baidu.search.top3`，目标描述却是 `https://httpbingo.org/html`；结果区仍显示旧时间 `2026-11-02T16:17:03.804Z` 的三条数据。这些旧数据属于 12.11.6，不能认定新对话执行通过。用户发送的是哪条 candidateId、是否存在新 request/Run/Result 仍未实读，不推断未提交或擅自重放。

**当前完成条件重新限定：** 保留 12.11.6 的原对话单次真实成功事实；新对话首条发送和两轮连续自动触发尚未通过。下一 owner 先保全这次用户现场、实际输入/完整协议、真实路由/发送见证及原请求准入记录，再最小修复；新对话切换不得显示上次结果为本次结果，也不得用“建立请求/手动执行”误导已批准自动路径。修复后按正常用户入口验证新对话首条消息及同批准第二个新候选，真实百度、同次持久结果、资源释放、侧栏及原聊天交付分别核对。

**仅为只读线索，尚非本机根因结论：** `chatgpt-fixed-bridge-page.js` 的 SPA 会话切换分支清空 state 并 reset discovery，却未调用 clearReceipt；selection 的 installed 选项缺失 Map 元数据时会落到示例网页描述。`onComposerSubmission` 要求 `site.inspect().ok`，而 site 的 route 要求已有正式 /c/ 身份；新对话首次发送及首次建路由是否丢失真实发送见证，须用用户这次实际入口复现。不得为修复而接受历史完整回复、合成发送或放宽来源/身份/权限围栏。

本次旧 owner 仅记现场与移交，不在创建后重复操作源码、Chrome、Profile、writer/端口或 dist。交接时 main HEAD `9e8c2ccbd`；唯一既有 dev writer PID `94203`、Chrome PID `516` 仍在；`get_goal=null`，无活动目标需暂停。预存 12.10 MCP、Cookie pin 及其他 owner dirty 保留。当前阶段仍是核心修复，MCP、production、跨对话编排、多步骤 B、持久队列、完整矩阵、宽度缩放/压力与评分延期；旧网页浮层删除不作为当前前置。

**本任务接管与现场保全（01a19d27，2026-11-03）：** 当前阶段为核心修复；下一操作是空白 ChatGPT 首条原生发送及同批准第二轮。已实读 `get_goal=null`。接管原 Chrome 窗口 759148456 / 标签 759148515、原唯一 writer PID94203 和 `dist/development`，不派给后续任务。现场 A（`wf-0356793b-9a2a-416f-81df-9fa7ffdbe7b8`）已发送，DOM 中有两个不同真实消息 ID，不能再标未发送或重发；最新完整五字段解码地址正确。侧栏当前无 requestId/Run/Result，却有旧结果；原始输入、完整助手代码/消息标识、空草稿及侧栏 AX 已保存在 `artifacts/webflow-auto-20261103/new-chat-01a19d27/user-failure-{chat,full}.json` 和 `user-failure.ax.txt`。旧 receipt 的显示不构成新执行。只写原 `chatgpt-{bridge-site,task-discovery,fixed-bridge-page}.js`、必要的 fixed Host 投影、项目可信 CurrentTask/相关测试及 WebFlow 来源 pin；原 12.10、Cookie pin 及其他 dirty 均保留。确定的显示缺陷和首发路由缺口先做定向复现，再沿原 watcher 验证；真实双轮、同Run持久结果/释放/交付尚未完成。

### 12.11.9 首条发送临时路由与结果隔离修复：真实首发发现已证明，执行被运行时身份阻止（2026-11-03）

**当前真实结论：** 空白 ChatGPT 首条原生发送已经自动发现唯一完整五字段协议并进入原 Host；没有点击采用、执行或批准。当前任务目录随后明确拒绝原 Task 的内置运行时身份，故本构建 **百度 DOM → 持久结果 → released → 原聊天交付以及同批准连续两轮仍为 BLOCKED / NOT_TESTED**，不能用 12.11.6 的旧结果补充。本任务没有创建后续 Codex 任务代替修复，没有活动 GOAL（实读 null）。精简身份见 [本轮实测记录](../evidence/new-conversation-20261103.json)。

**按用户操作定位与修复：**

- 用户现场的 A 已发送，当前 DOM 中两个不同真实消息 ID 共用 `fallback-turn-0:0:user` 键；候选解析后的地址及参数正确。A 已改记 `OBSERVED_SENT_DO_NOT_REPLAY`，B 的旧准备标签不再被视为本轮未发送的证明。原对话及旧成功事实保留。
- 原生空白首发首次仍失败，原始证据 `first-native-sent.json` / `first-complete-chat.json` 保留；一次点击后的即时回读尚未看到用户节点，后续确认唯一用户消息，未二次点击。增加不含提示词/结果字节的只读发现阶段轨迹后，`diagnostic-first-observations.json` 直接观察到：`/` → `/c/local-chatgpt%3Af752096a-83bd-41d1-a13a-476092e6aea8` → 正式 `/c/6ae8c962-6ee0-83ee-b8a8-f2b6224235d9`。原见证已捕获，却在不识别临时路由时以 `route-unavailable-before-binding` 清空。
- 修复仅给原 Site/Discovery 增加空白/精确 local-chatgpt UUID 的观察路由；原生见证后的空基线只允许进入一个临时路由，核对精确新增用户后，绑定同一用户到一个正式对话。MutationObserver 捕获两次轮询之间的新增用户；DOM 回调不建立许可、不执行任务。临时路由没有 Host/Authority 准入，未见证历史、任意已存对话、改写用户、多临时路由、第二次导航、流式和合成发送仍拒绝。
- 采用真实消息 ID（`data-chatgpt-search-message-ids`）区分共享 fallback 键的不同消息；旧 fallback 键不再证明两个节点是同一消息。
- SPA 更换及新原生发送清除上轮结果；可信 CurrentTask 只显示 Host 核实且与当前来源/request 匹配的回执，不显示页面 `resultPreview` 残留。空白活动标签不再回退旧对话。自动采用时补齐已安装脚本展示元数据，不再把 installed:baidu 回退成 httpbingo；准入失败的候选也保留本次 candidateId、地址/参数和明确错误，没有请求/Run 时不冒称“本次结果”。所有失败/结果仍经原精确 tab/document/url/request 围栏。

**最终真实首发：** 当前 build `9f65055fc225541414267fc9aa74365783ad0453105f0b4c28f64ba530c87506`；新空白标签 `759148534` 首条原生点击一次，candidate `wf-c7fb6754-56d5-48d0-8c43-6d9529544f1b`，唯一新 user `a75511f2-611b-4df7-b49d-532e875e142e`，唯一完整 assistant `a0fd5741-de92-5785-9869-b65b34982d8e`；正式对话 `https://chatgpt.com/c/6ae8ca72-af90-83e8-91dc-65152136aebd`。轨迹明确为 `native-submission-witnessed` → `exact-new-user-observed`（pending/235b8c47-d8a0-44a7-ab5e-f7b24322f2f5）→ `unique-complete-reply-observed`（正式对话）。原聊天与可信侧栏都显示该候选及 `E_BUILTIN_VERSION_UNAVAILABLE`，没有旧时间/数据或示例地址；输入框为空，未重试。Host 在 `resolveSelection` 阶段拒绝，尚未调用持久 `auto-admit`，没有新的 request/Run/Result，未发送虚构的脚本结果给聊天。

**新的实际阻塞与安全边界：** 本轮并行主分支同步 owner 在收到真实重叠协调后独占合并，提交 `efd63d580` / `f8f6c9e0c`，明确交回页面/Host 后本任务才继续写；最后索引/HEAD 亦已交还。其 146 项合并检查不覆盖本轮新修复。合并带入的 `src/framework/sdk/browser-schemas.js` 变化确实出现在新 Worker source map 的输入中；任务目录原 resolver 报内置运行时身份不可用，旧 bundle digest 未实读，不伪造旧值。没有放宽 `assertBuiltinIdentity`、替换内置字节、回退源码或静默重锁已安装 Revision。原 grant installation scope 逐字回读仍与原证据一致：installationId `da7b0581-5788-45c5-8316-ea7c03130d51`、generation 1、version 1.1.1、manifestHash `adf0cc21e1aa498b169846256f92cf65da42f3c9d27011b29205e164f26bea4b`、contentHash `28d1d508a5fd8e04eb7dfbffb6ca36c6a545bb66feaa772b74a971a6e0bbb5e8`。总开关仍开启，原批准时间保留，没有重新批准/安装。

**具体可审阅的后续动作：** 已按原 Task 打包函数准备 `artifacts/webflow-auto-20261103/new-chat-01a19d27/baidu.search.top3-1.1.2.candidate.opendesk-task.json`，只将 manifest version 从 1.1.1 改为 1.1.2；源码逐字相同、sourceHash、权限 `page.automation`、网站、参数 Schema 和期限均不变。新 manifestHash `6e73df2f70377ec2cc65761416344945d22a7c7e59c6e9aa3aae922d71490cd5`。状态为 `PREPARED_NOT_IMPORTED_NOT_VERIFIED_NOT_INSTALLED`，不是可直接安装的已验证版本。用户本轮要求保留原安装/原批准，因此没有自行导入、运行验证、升级或改变其绑定；需用户明确允许原安装链的新版本验证/升级及同一精确范围恢复批准后，才能继续百度双轮。若未获允许，保留本次明确拒绝，不发送新候选补跑。

**对应最小验证与开发环境：** 新首发/临时路由、重复消息键、跨对话结果清空、原生第二次发送、失败候选范围、空白投影及旧防重放/撤权/取消/回答替换共 **138 PASS / 0 FAIL**；另选原同 Run UI 回归 1 PASS。先保留各 RED 日志再修复。旧程序交付夹具改为真实的非原生 click 语义，原生用户新发送另有独立断言；旧引导文案断言更新为未触发/自动路径，不改权限校验。受影响 JS 语法通过，固定来源编译门禁通过，没有根 npm test、production、评分或完整矩阵。

日常仍是原 `dist/development` / 扩展 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`。实读 Chrome 已启用路径为该目录，调试页确认 serve 连接。原唯一 writer PID94203 因缓存旧 CurrentTask pin 被来源门禁拒绝，已在接管权限内顺序停止、确认两端口释放后启动唯一新 writer PID3682（43119/43120）；没有并行 writer、隔离替换或 Native 配对修改。重启构建 148 秒，后续只有相关增量。最终相关源码与 `input-bindings.json` 指纹一致；正式 Web Flow v0.3.5 JSON 未变，不重打包。Cookie/ScrapyJS/云控及 Cookie pin、预存 12.10 段继续保留，不混入本次提交。

**原始证据：** `artifacts/webflow-auto-20261103/new-chat-01a19d27/` 中 `user-failure-{chat,full}.json`、`user-failure.ax.txt`、各 RED/GREEN 日志、`diagnostic-first-observations.json`、`fixed-first-{filled,observations}.json`、`fixed-first-result.ax.txt`、`final-grant-identity.json`、`final-original-grant.ax.txt`、`extension-details.ax.txt`、`dev-connected-new.ax.txt` / `final-dev-connected.ax.txt`、`input-bindings.json`、`task-upgrade-review.json`、`final-targeted.log` 和 `dev-core.log`。本轮没有截图，没有操作旧网页浮层。MCP、跨对话编排/多步骤 B、持久队列、production、长结果完整回传、宽度缩放/压力和评分仍延期。

### 12.11.10 用户要求新任务继续、设置目标与关键测试条件（2026-11-03）

用户最新原话：“创建新对话，继续完善。设置目标，和关键测试条件；”。本轮按保存项目直接创建 local 新任务，仍在现有 `main` 工作，不创建分支/worktree/PR。新任务启动先实读目标状态，再用 `create_goal` 设置唯一核心目标（无用户指定 token budget）；当前旧任务实读 `get_goal=null`，无旧目标需要暂停、迁移或伪报完成。

**唯一核心目标：** 查实并安全解除当前 `E_BUILTIN_VERSION_UNAVAILABLE` 阻塞，完善 Web Flow 正常产品入口，使空白 ChatGPT 首条原生发送触发原已安装百度任务；同一精确有效批准及开关不变，连续两轮各自完成真实百度 DOM、同 Run 持久结果、资源 released、可信侧栏和原聊天交付，身份一致且结果不串线。当前阶段仍为核心开发，不恢复延期矩阵或另建总计划文件。

**关键完成条件：**

1. 先核对实际原 Task/批准及当前运行时身份；旧 bundle digest 仍未实读，不能把源文件有变化当成全部原因已证明。已准备的同源码 1.1.2 候选未导入、未验证、未安装；上一轮针对升级/恢复批准的询问尚无明确答复，本次“创建新对话”不能自动视为该特定动作的批准。继续不依赖该批准的必要诊断/修复；确需改变冻结安装时，保留原审阅链和用户授权边界，不改 SHA/ABI 校验制造通过。
2. 真实空白 ChatGPT 对话（无历史/草稿/附件/IME）首条原生发送，完整严格五字段协议；临时 local-chatgpt 路由只观察，同一新增用户绑定正式对话后才准入；没有采用/执行/逐次批准点击。
3. 每轮全新 candidateId，独立 requestId/Run/Result。真实百度填写 `OpenDesk Browser` 并搜索，读取三条自然结果；独立 DOM 与同 Run 原始 data 对照。第一轮持久结果核实且 released 后，再在同批准/开关不变下完成第二轮。
4. 侧栏与原聊天使用同一 Run/Result 和完整本次 data，交付一次；没有 Run 明确未运行，换对话或下一次原生发送不把旧结果叫本次；百度任务不显示 httpbingo 范围。
5. 保留本轮相关历史/合成发送/流式/回答替换、精确来源/文档/安装代次、撤权/取消/UNKNOWN 不重放保护。异常只查/停止原请求，不用新候选补跑未知效果。按实际变化选择定向检查，复用 138 项及原生首发已有证据，不重复无关全套测试。
6. 只以同候选真实证据记录各步骤；MCP、production、跨对话编排、多步骤 B、持久队列、完整矩阵、宽度缩放/压力与评分继续延期。旧网页浮层不作为入口或删除前置，优先 AX/原生输入/只读 DOM，不逐步截图。

**资源与生命周期交接：** 创建成功后，新任务接管 `projects/webflow/` 本轮源码、Chrome 和唯一 writer/dist/端口；旧任务停止这些资源的重复操作。交接实读 main HEAD `982596cb6`（仅本地提交，未推送）；Chrome PID516、dev writer PID3682（43119/43120）仍在，固定 `dist/development`，最近真实连接指纹 `9f65055fc225541414267fc9aa74365783ad0453105f0b4c28f64ba530c87506`。原失败标签759148515保留；最终首发/运行时拒绝标签759148534，对话 c/6ae8ca72-af90-83e8-91dc-65152136aebd。新任务先核对实际加载/连接/运行状态，不能凭 PID 证明连接；未获移交的其他 owner 资源不接管。预存 12.10 MCP 段、Cookie pin 和其他 dirty 保留；当前这段交接尚未提交，由新 owner 与其后续结果安全分离处理。

### 12.11.11 冻结运行时差异已实读，恢复指引修复；升级仍待特定授权（2026-11-03）

**目标与当前操作：** 任务 `01a19ded-cc6a-7b13-a5c8-366d4a025585` 启动实读 `get_goal=null`，已按 12.11.10 建立唯一核心目标，无 token budget，状态 active。主分支接手基线 `982596cb6`；不创建后续任务。下一条尚未完成的真实操作仍是解除原任务运行时拒绝后，新空白 ChatGPT 首发及同批准第二轮百度全链；当前未发送任何新候选、没有新增 request/Run/Result。当前目标没有完成，MCP、production、完整矩阵及评分继续延期。

**具体根因（补足 12.11.9 的未知项）：** 从真实 Chrome 的原 Service Worker DevTools，只读打开已有 `opendesk-browser`，仅在 readonly 事务读取百度 1.1.1 的候选、安装、Revision 三条记录并投影 verification；没有读浏览器 Profile、Cookie、凭据或写库。四处 `builtinIdentity` 都为 ABI `opendesk-builtins.v10`、catalog `085e98aaa50e60a734671ec3e99b16cd909bc5336dd6f7585a8be9ae0e394c0f`、bundle `1bb6a0d29f888160af0e3ea8d4197ac47f1ce6ef5b54703bbcd0b894ed88e23a`。verification 绑定原 Run `3657af47-8a6f-4747-b2e3-77ef4e02d079` / Result `518170b6-bac9-4356-a561-cae82b7fb8f4`，原生效果回执 59 条。安装仍为 generation 1、原 installationId、enabled，源码和 manifest Hash 与交接一致。

同一真实扩展的打包资源按原 loader 的顺序及 `\n;\n` 拼接计算，当前 ABI、catalog 相同，bundle 为 `78012cedf6b9711a6bbb719914ce80e36c6e536ed13139dd1b1b3b4979b12db0`，与磁盘上经原 loader 校验的摘要相同。由此证明当前 `assertBuiltinIdentity` 是对真实 bundle 变化的正确拒绝；不是旧结果、参数错误、安装丢失或只看版本号作出的推断。`browser-schemas.js` 仍只是已证实变化的 Worker 输入，不宣称它是唯一变化原因。没有放宽校验、改 SHA/ABI、静默重锁冻结版本或回退其他 owner 源码。

**独立可完成的最小修复：** 真实授权区在此错误下仅显示“安装已变化或不可用，需重新批准”，会把升级前置误导成单纯重复批准。现有固定 Host 的可信设置投影保留原错误 `code`；项目 `trusted/AutoSettings.tsx` 按 `E_BUILTIN_VERSION_UNAVAILABLE` 明确提示先验证、升级 Task，原批准保留，升级后审阅同一精确范围。继续只从原解析器核实的可用任务生成指令，未新增运行/安装/授权 API、持久层或自动修复逻辑；固定来源 pin 仅更新本组件，Cookie pin 不属于本次提交。正式 Web Flow JSON 未变。

**对应定向证据：** 新测试先 RED 于 Host 丢失错误码，再 GREEN；使用原 Host、原 ledger 与真实 `assertBuiltinIdentity`，确认 bundle 变化时 task 不可用、原批准/开关/精确 scope 不变、无新指令、准备不可用、仍可撤销、零 Run。设置 UI 与受影响 Host 共 29 PASS，未重新运行上轮 138 项及无关矩阵。原生侧栏已实读“需先验证并升级任务。原批准保留”，原批准时间 `2026/11/2 21:37:33`、完整七字段安装 scope、百度精确地址及参数不变，总开关仍开启；当前已发送候选明确“尚无任务请求”，无新结果或回传。仅恢复指引为 `PASS_NATIVE`，不是百度双轮通过。

**当前持续开发环境：** 原唯一 writer PID3682 因旧 Web Flow pin 缓存被构建来源门禁拒绝；先正常停止并确认进程/43119/43120 释放后，才启动唯一 writer PID15593（本任务 exec session48473）。没有并行 dev/build、替换加载目录或修改 Native 配对。固定 `dist/development` 与原扩展 ID 保持；Chrome 调试页实读“开发服务已连接”，完整 revision `6bd1298cb1b9465398979e2400de90484ef15e620cfc3c1afacaac7d8e2d5ea2`。新构建中原 loader 仍算得相同 `78012ced…` 当前 bundle；未通过重建回到旧 digest。日志 `runtime-01a19ded/dev-core.log`，保持该服务供后续使用；停留原标签759148534、可信 Web Flow 侧栏打开，没有发送消息。

**可审阅的升级范围：** 已复核原 1.1.2 候选与正式 1.1.1 的源码逐字相同，manifest 除 version 外完全一致；源码 Hash `28d1d508a5fd8e04eb7dfbffb6ca36c6a545bb66feaa772b74a971a6e0bbb5e8`、新 manifest Hash `6e73df2f70377ec2cc65761416344945d22a7c7e59c6e9aa3aae922d71490cd5`。仅 `page.automation`、`https://www.baidu.com`、原参数 Schema、60 秒期限。仍为 `PREPARED_NOT_IMPORTED_NOT_VERIFIED_NOT_INSTALLED`，不能用格式校验替代真实验证。用户尚未明确批准重新验证、升级安装及恢复 `https://www.baidu.com/` / `{"query":"OpenDesk Browser","limit":3}` 的精确批准；原安装及批准先保留。获此特定授权后才沿 Candidate → 真实验证 → Available → Installed → 精确范围审阅，再完成同批准/开关不变的两个全新候选，不逐次批准/采用/执行。

精简身份与状态见 [运行时差异证据](../evidence/runtime-identity-20261103.json)，原始定向记录在 `artifacts/webflow-auto-20261103/runtime-01a19ded/`。原用户失败对话及全部已发送 candidate 保留、不重放；只保留本任务必要的脱敏摘要到 Git。

### 12.11.12 用户明确授权全部核心操作，新任务直接完成升级与真实双轮（2026-11-03）

**最新用户指令，覆盖 12.11.10–12.11.11 的“升级待授权”：** “继续完善，我没有看见正常运行。你可以直接授权，完成所有环节。创建新对话，设置目标和关键测试条件。授权你拥有所有操作，之前似乎已经完成过一些。不要错误进入某个阻塞。” 用户现已明确允许代理沿原可信 UI 完成百度 Task 的导入、真实验证、Available、升级安装、网站必要授权及恢复原精确自动准入批准，再直接完成当前核心全链；不重复询问这些动作的许可。仍由真实原生用户手势/原 Authority 写入批准，不能伪造回执、合成授权事件或改库制造通过。旧证据中的 `specificUpgradeAndReapprovalAuthorized:false` 是记录时历史状态，由本段最新授权覆盖，不是当前阻塞。

**新任务唯一目标：** 在当前持续开发环境沿原安装链验证并升级同源码 `baidu.search.top3@1.1.2`，核实并恢复 `https://www.baidu.com/` / `{"query":"OpenDesk Browser","limit":3}` 的精确批准和总开关；在同一 Chrome 窗口保持可信 Web Flow 侧栏打开，真实空白 ChatGPT 首条原生发送生成唯一严格五字段协议，自动执行百度已安装任务；真实 DOM、同 Run 持久结果、released、侧栏及原聊天单次交付一致后，使用同一批准/开关完成第二个全新候选的相同链路。保留来源、安装身份、撤权和 UNKNOWN 不重放。两轮中不点采用/执行/逐次批准；升级准备阶段的必要验证 Run 和一次精确范围审阅属于当前授权。发现真实故障直接做最小修复并验证，不另建任务代替实施。

**关键测试条件：** ① 先核对实际加载路径/扩展 ID/serve/候选与安装身份，原 UNKNOWN 只查/停止；② 原 1.1.2 候选格式和同源码核对可复用，真实验证必须重新绑定当前 builtin identity、同 sourceHash、原生效果、持久 Result 与 released 后才能 Available/Installed；③ 新空白 ChatGPT 无草稿/附件/IME，首发原生发送一次，临时 local-chatgpt 只观察，正式 /c/ 才准入；④ 每轮新 candidate/request/Run/Result，百度真实填写 OpenDesk Browser、搜索、读取三条自然结果，独立 DOM 与同 Run data 对照；⑤ 同次持久结果 verified、资源 released，侧栏和原聊天完整 data 交付一次，第一轮收尾后才开始第二轮，批准/开关不变；⑥ 切换聊天/新发送清旧结果，无 Run 明确未运行，无 httpbingo 假范围，来源/撤权/取消/UNKNOWN 等只做受影响定向验证。MCP、production、跨对话编排、多步骤 B、完整矩阵、宽度/压力及评分继续延期。

**真实起点与资源移交：** 实读 `main@dc3ecf7f7`（本地提交），上一轮 29 项与原生恢复提示通过不是当前百度双轮通过。原运行时差异已经读实，无须再从零诊断或重跑未变化检查。Chrome PID516、唯一 dev writer PID15593（43119/43120）仍在；固定 `dist/development`、扩展 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`，最近已连接完整 revision `6bd1298cb1b9465398979e2400de90484ef15e620cfc3c1afacaac7d8e2d5ea2`。新任务创建成功即接管本轮源码、Chrome、writer/dist/端口；旧任务停止这些资源操作。仍保留 Cookie/ScrapyJS/云控 dirty，执行计划预存 12.10 和 Cookie pin 不混提交；本段最新授权由新 owner 连同后续成果安全分离保存。

**目标生命周期：** 原任务 `01a19ded-cc6a-7b13-a5c8-366d4a025585` 本次实读 goal 为 blocked，来自前三轮未获升级授权；现有工具只能完成/阻塞，不能改写正文或恢复状态，未伪报旧目标完成，也不手改应用数据库。新任务启动先 `get_goal`，若 null 则立即以本段最新已授权目标 `create_goal`（无 token budget），并实读确认；旧目标记录不作为继续运行的阻塞。继续在本项目既有 main/local，不创建分支/worktree/PR；普通可逆步骤、真实 UI 授权和必要安全本地提交直接推进。

### 12.11.13 已授权升级及两个空白 ChatGPT 首发自动运行通过，应用 0.3.6 已原位更新（2026-11-03）

**当前可见结果：** 用户已授权的核心操作全部完成。百度 `baidu.search.top3@1.1.2` 已经原 Candidate → 真实验证 → Available → Installed 链安装；同一精确批准和总开关不变，两个全新空白 ChatGPT 对话均首条原生发送一次，唯一完整五字段协议随后自动执行真实百度搜索。每轮独立 DOM、同 Run 持久结果、资源 released、可信侧栏与原聊天完整 `data` 单次交付均已核对，官方 AI 也已完成后续回复。两轮均未点击采用、执行或逐次批准。精简证据为 [authorized-two-rounds-20261103.json](../evidence/authorized-two-rounds-20261103.json)，不是复用旧成功来冒充本轮通过。

**目标、归属与实际入口：** 本任务 `01a1a00e-fcd9-7930-981d-30938bef32f3` 启动实读 `get_goal=null`，已依 12.11.12 实际建立唯一 active 核心目标，无 token budget；原任务的历史 blocked 目标没有被伪报完成或改库恢复。接管同一 `main@dc3ecf7f7`、Chrome、原唯一 writer 与输出，未创建后续任务、分支、worktree 或 PR。业务 owner 仍为 `projects/webflow/`；升级使用「我的 → 添加任务 → 浏览任务目录」原可信入口，Controller 验证用「开发」直接编辑；自动测试入口始终为同窗口可信 Web Flow 侧栏和官方 ChatGPT。任务包继续由 `examples/tasks/baidu.search.top3.v1.opendesk-task.json` 持有，不新建 Task/Host/Authority/安装器。

**真实验证及升级：** 导入原已准备的 1.1.2 候选，源码与 1.1.1 逐字相同；manifest 仅版本变化，权限、百度 origin、参数 Schema 及 60000ms 不变。先在真实百度首页用同源码和 `{"query":"OpenDesk Browser","limit":3}` 执行验证 Run `7c4e30d3-1341-440f-8bf5-b80579c7234e` / Result `a08aae4f-b09d-4991-8a18-8b07225f29ff`，观察填写、单次搜索和三条自然结果，持久结果与 released 后才核对证据、设为本地可用及安装。新 manifest Hash `6e73df2f70377ec2cc65761416344945d22a7c7e59c6e9aa3aae922d71490cd5`，sourceHash 仍为 `28d1d508a5fd8e04eb7dfbffb6ca36c6a545bb66feaa772b74a971a6e0bbb5e8`。原 installationId `da7b0581-5788-45c5-8316-ea7c03130d51` 保留，generation 1 → 2，revision 1，scriptId `task:baidu.search.top3:1.1.2`。验证和两轮执行均冻结当前 ABI/catalog 及 `78012cedf6b9711a6bbb719914ce80e36c6e536ed13139dd1b1b3b4979b12db0` bundle，未弱化身份检查。

**一次范围审阅，两轮不变：** 在原可信授权区核对新七字段安装身份后，以原生点击批准 `https://www.baidu.com/` / `{"query":"OpenDesk Browser","limit":3}`，批准时间 `2026/11/3 14:28:22`，epoch 11，总开关开启。第一轮、第二轮以及后续应用更新后均回读同一批准时间、epoch 11 和开启状态；未给新候选逐次批准，未扩站点或参数。网站现有授权可用，未改 Chrome 配对、权限库或冻结记录。

| 本轮 | 新 candidate / 原聊天 | 同次 request / Run / Result | 实测结果 |
| --- | --- | --- | --- |
| 第一轮 | `wf-8031cf4d-3148-4838-82b8-e3f731d3bcbd`；`c/6ae97f63-1d34-83e8-9802-d4cbda50eaed` | request `9d036636-fbc7-40bb-b718-855319427903`；Run `56626c74-258e-4f6a-bf4f-777480900d1d`；Result `0e984b5e-d98d-4409-bf5e-5bacc75ca027` | 三条真实自然结果，observedAt `2026-11-03T06:31:14.452Z`；completed / verified / released / confirmed |
| 第二轮 | `wf-524d7d61-5810-4fc5-8926-8f704ff92b0a`；`c/6ae98028-e114-83ec-9788-b19411918b50` | request `41e3c676-63c0-41b0-8516-57f9a9d7790a`；Run `b713b1e8-54fd-4627-ab42-21f5a101db64`；Result `9e60af94-762c-4635-99c5-48493433360b` | 三条真实自然结果，observedAt `2026-11-03T06:34:01.798Z`；completed / verified / released / confirmed |

两轮开始时独立只读检查均为 0 用户/助手消息、空草稿、无附件、非忙碌；输入逐字读回后仅原生发送一次。discovery 记录真实首发见证、临时 pending 路由及正式 `c/` 的 unique-complete-reply eligible，完整助手协议严格只有五字段。独立观察记录真实百度空输入 → `OpenDesk Browser` → 搜索结果，逐项对照三条标题、链接、摘要；最终从「开发 → 刷新运行历史」重新回读两轮原 Run/Result，结果值与侧栏、原聊天 JSON 的完整 `data` 相等。两次聊天最终各恰有 2 条用户消息（原指令及唯一结果）和后续 AI 回复；切换到第二个空白聊天后“当前任务”未显示第一轮结果。所有历史已发送或状态未知候选均未重放。

**观察到的最小后续修复：** 任务升级后，沙箱应用仍锁定 1.1.1，真实概览把百度显示为不可用。组件用实际任务包的 1.1.2 安装身份复现 RED（“固定版本不匹配 v1.1.1”），只将 `src/ui/main.js` 和 `tool.config.json` 的百度版本/manifest pin 同步为已验证的 1.1.2，sourceHash 不变；应用版本 0.3.5 → 0.3.6。保留精确匹配、不回退同名任务；恢复/旧步骤/UNKNOWN 合同未变。同步唯一 Task JSON 的版本及 manifestHash 和受影响测试元数据；MCP adapter 属延期入口及另一 owner，仍保留其 1.1.1 快照，不能称当前 MCP 可运行。未修改可信 Bridge、自动授权、Worker 或 Browser 通用源码。

**对应检查与包更新：** 本次 pin 变化触发真实 React 可用性/原步骤恢复与固定委托包边界检查：`node --test projects/webflow/tests/webflow-ui.test.mjs projects/webflow/tests/webflow-recovery-ui.test.mjs tests/environment/task-delegation-package.test.mjs` 为 39 PASS / 0 FAIL；`baidu-search-top3-r1.test.mjs` 仅 `Baidu Task package is importable` 身份/同源用例 1 PASS；main.js 语法通过。自动准入相关源码与输入未变，直接复用 12.11.9 的 138 项及 12.11.11 的 29 项，不重复全套测试或构建。原打包器 candidate → 相关测试 → `--promote-from` → `--check-project` 通过；唯一正式 `webflow.opendesk-tool.json` 为 v0.3.6、53597 字节、SHA `9bc9f33762f339294becfd1d5c5764a3fb7815a7f46c2e66d5ec69d4b66b71a0`。原安装器明确显示 0.3.5 → 0.3.6、权限未变与新固定任务范围，原生确认更新后重新打开，实际沙箱显示百度 `v1.1.2 · 可手动运行`；自动批准和第二轮 completed / verified / released / confirmed 回执保留。Google 当前不可用，未扩成 Google 修复或验收。

**持续开发环境与保存边界：** Chrome 实际扩展页回读已启用的原 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`，加载路径仍为本仓库 `dist/development`；唯一 writer PID15593、43119/43120，调试页结束时仍为“开发服务已连接”，完整 revision `6bd1298cb1b9465398979e2400de90484ef15e620cfc3c1afacaac7d8e2d5ea2`，没有另起 dev/build 或替换目录。0.3.6 只更新沙箱包，核心双轮原固定 Browser 输入未变，不因此重跑两轮。原始证据在 `artifacts/webflow-auto-20261103/authorized-01a1a00e/`，精简 JSON 保存 30 项本地原始文件摘要；不提交原始聊天、AX 或用户草稿。Cookie/ScrapyJS/云控 dirty、Cookie provenance pin 和预存 12.10 MCP 段继续保留，仅分离提交本轮路径及 12.11.12–12.11.13。

**完成与下一条用户操作：** 本轮核心完成条件已由新实测满足。正常使用继续在同窗口保持 Web Flow 侧栏打开，从有效批准生成一个从未发送的新指令，粘贴到 ChatGPT 后原生发送；以后不重复使用本段任何已发送 candidateId。旧目标 blocked 是历史记录，不是当前阻塞。MCP、production、跨对话编排、多步骤 B、持久队列、长结果专项、完整矩阵、宽度/压力及评分继续延期，不自动启动；手动恢复的真实 Chrome 专项仍为 NOT_TESTED。

### 12.11.14 用户项目聊天未自动触发：新任务以 dev 现场修复及关键条件为准（2026-11-03）

**最新用户反馈与当前失败：** 用户要求“创建新对话，继续完善。主要在 dev 环节完成测试。需要完成关键测试条件，感觉之前多次对话中丢失了”。用户在项目内新聊天复制提示词后没有看见自动执行，可信区显示自动运行已开启，原对话为 `https://chatgpt.com/g/g-p-6ae779125890819197fcee27dd51d25e-opendesk-browser/c/6ae98590-8898-83ee-bb62-33ea6804f42e`，状态仍为“尚未触发新请求”，同时显示将调用 `baidu.search.top3@1.1.2`、目标 `https://www.baidu.com/`、参数 `{"limit":3,"query":"OpenDesk Browser"}`。这是本轮必须先读取、定位并修复的真实反例，不能因开关开启、任务已选中或过去两轮成功就判定当前自动执行通过。当前只有用户界面事实；该对话 candidateId、真实发送/完整回复、discovery、去重及 Host/Run 状态尚未实读，不能假定用户未发送，也不能直接断言项目 URL 就是根因。先只读保全，不重复发送或执行该未知候选。

**证据差异与唯一目标：** 12.11.13 / `authorized-two-rounds-20261103.json` 的两轮成功均为普通 `/c/` 空白聊天，测试输入使用原生 AX setfile 后点击官网发送；保留其限定 PASS。它不等于用户的项目聊天 `/g/.../c/...`、产品“复制指令 → 粘贴 → 原生发送”入口已验证。新任务须在当前 dev 产品入口复现本次失败，查明哪一步缺失，最小修复后按下表完成同一批准下的真实双轮；既有正确逻辑和安全边界直接复用，不重新做升级或无关矩阵，不另建后续任务代替修复。只有新增完整协议回复符合精确批准时自动运行，选择脚本或粘贴文本本身不应执行；产品必须明确解释未运行原因，不能永远只显示泛化“尚未触发”。

| 关键条件 | 本轮完成标准与证据 |
| --- | --- |
| 现场断点 | 先读用户失败聊天的真实用户消息、完整助手代码块、candidateId、路由/document 与只读 discovery/Host/原请求；区分仅粘贴、原生发送未见证、非严格协议/流式、重复候选、历史消息、安装/批准/权限不匹配及页面/侧栏未接入。没有 Run 不称执行，UNKNOWN 仅查询/停止原请求，不另发补跑未知效果。 |
| dev 与安装身份 | 固定 `dist/development`、原扩展 ID、唯一 serve 的真实连接/指纹；读取实际 Task 1.1.2、Web Flow 0.3.6、generation 2、批准 scope、时间/epoch 11 与开关，未变化不重复安装/授权。已有完整升级授权继续有效，不因旧待授权记录停工。 |
| 用户实际入口 | 首轮必须从 ChatGPT 项目内“新聊天”的真实入口开始；保持同窗口可信 Web Flow 侧栏，空草稿、无附件/IME/历史，使用产品“生成新指令 → 复制指令”及正常粘贴，再官网原生发送一次；读取复制文本、编辑器读回及消息，不能只用构造文本、AX 写入或普通 `/c/` 代替该入口通过。 |
| 自动触发 | 新 candidate，唯一完整严格五字段 `webflow.task.intent.v1`；临时路由只观察，正式项目聊天来源及同一新增用户见证绑定后自动准入；不点击采用、执行或逐次批准。读取阶段变化和最终 request/Run，不以“将调用”替代运行证据。 |
| 第一轮真实业务 | 百度首页可见地填写 `OpenDesk Browser`、搜索一次并读取三条自然结果；独立 DOM 与同 Run 持久原始 data 对照，侧栏 verified、released；原项目聊天完整 data 恰好交付一次，Run/Result/来源一致。 |
| 第二轮与普通路由 | 第一轮 released 后，批准/时间/epoch/开关不变，在另一个全新项目聊天或同一项目聊天下一次真实发送完成第二个全新候选的相同全链；显式观察切换/新发送清旧结果。普通 `/c/` 证据按受影响输入复用；若修复影响共同路由/发送/准入，则做一条对应普通入口回归，不恢复完整矩阵。 |
| 保护与可解释性 | 保留真实来源、document、安装代次、历史/合成发送/流式/回答替换、撤权/取消/UNKNOWN 不重放及单次交付。旧/重复 candidate 不自动执行，并应呈现具体原因或可操作提示；无请求不显示旧结果，百度无 httpbingo 假范围。按实际故障与改动选择定向测试，不放宽校验。 |
| 可见结果与保存 | 两轮及用户现场断点均有证据后才关闭新 goal；留下可直接查看的最新成功聊天与可信侧栏，报告根因、实际动作及未测项。原始证据位置、输入/构建身份和关键条件写回本执行计划及项目精简 evidence；安全保存源码/必要包，保留并行改动。 |

**阶段保持：** 继续核心 dev 修复/测试；MCP、production、跨对话编排、多步骤 B、持久队列、完整长结果专项、完整矩阵、宽度/缩放/压力及评分继续延期。关键条件不是恢复延期项的理由。浏览器连接或驱动错误先与产品缺陷区分，继续使用用户已允许的 AX/AppleScript/原生输入/只读 DOM；不因 Browser MCP 超时就报授权 blocked。

**当前交接与目标生命周期：** 本轮实读 `main@246fd012a67d3b5e221ee7d1716df4ecc46fb93c`，本次 `get_goal` 返回 null；上一轮工具曾报告 complete 的历史记录保留，不改写应用数据库或冒用其完成状态。新任务启动必须实读并建立其自身唯一目标（无 token budget），使用本节最新失败与关键条件。保存项目直接 local/main，禁止分支/worktree/PR。Chrome PID516、原 writer PID15593 与 43119/43120 实读仍在，进程不证明 serve 当前连接；加载路径、ID 与 revision 最近实读为 12.11.13 的值，接手应核对。新任务成功创建后接管本轮源码、Chrome、writer/dist/端口，旧任务停止重复操作。Cookie/ScrapyJS/云控 dirty、Cookie pin、执行计划预存 12.10 MCP 段及空行保持原 owner；本节尚未提交，后续只分离保存本节和新任务成果。


**本任务现场修复与实测收尾（2026-11-03，01a1a038）：** 已建立并执行本任务唯一 active goal；本节原八项条件的新增 dev 证据见 [项目聊天实测摘要](../evidence/project-chat-auto-20261103.json)，原始材料仅保存在 `artifacts/webflow-auto-20261103/project-01a1a038/`。未重放用户失败候选，未重新安装或批准。

**现场结论须分开：** 用户确实发送了指令，助手完整返回严格五字段协议；实际 candidate 为 `wf-524d7d61-5810-4fc5-8926-8f704ff92b0a`，与 12.11.13 已执行成功的第二轮完全相同，重复执行应拒绝。现场 discovery 当前为 `no-live-submission`，保留的八条记录含对话切换；不能据此倒推用户当时没有发送或原生手势的准确丢失时刻，也没有证据将原聊天称作新 Run 已执行。本轮没有重新采用/发送它来试错。

同时经真实项目“新聊天”入口发现独立的产品缺陷：官网保留上一聊天的 CSS 隐藏 DOM，原 `createChatGPTBridgeSite.inspect()` 将其用户消息和助手回复计入空白项目聊天，首发见证因此不再被识别为 first-message，无法跨临时路由绑定正式聊天。先记录真实隐藏树并补 RED（隐藏用户数错误为 1），再在原适配器排除 hidden/inert/aria-hidden 及祖先 display/visibility 隐藏树；仍保留滚出视口的当前聊天历史。未修改路由命名、严格协议、Authority 或持久去重。第二轮真实页面同时保留两条旧用户消息和两条旧回复，修复后仍只绑定当前新增用户。

**最小源码范围：** `src/native-agent/chatgpt-bridge-site.js` 修正当前文档消息范围；`chatgpt-fixed-bridge-page.js` 在原投影解释草稿未发送、已见证发送/等待完整回复、未见证历史及已用候选，给出“生成下一次指令”的路径，并保留具体权限/绑定错误，不用等待文案覆盖错误。业务专属回归仅新增到本项目 `first-message.test.mjs` / `sidebar-bridge.test.mjs`。沙箱应用、Task、安装身份、批准及共享执行链均复用原实现；本任务没有 Sidebar 包变化，无需再次打包或晋升。并行 UI owner 的 0.3.7/RuntimePanel/来源 pin/包晋升属于其任务，不混入本次提交或本轮原生 UI 结论。

| 本节关键条件 | 本轮新增结果与原始证据 |
| --- | --- |
| 1 · 现场断点 | `user-failure-full.json` / `user-failure-site.json` / `user-failure.ax.txt` 保全真实消息、完整块、重复 candidate 与当前 discovery；没有补跑未知候选。已确定重复身份事实及独立复现的隐藏历史缺陷；原发送时刻的见证历史不可恢复，未虚构唯一先后原因。 |
| 2 · dev 与身份 | `extension-path.ax.txt` 实读 Chrome 加载 `~/文稿/workspace/opendesk-browser/dist/development`，ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`；原 writer PID15593、Chrome PID516，43119/43120 未另建。`final-dev.ax.txt` 实读 serve 已连接 revision `aa17724e37754259e3c24141809835b1a607d0f6d2c57e600ad04cb7e0417b26`。`final-grant.ax.txt` 实读 Task1.1.2、原 installationId、generation2、epoch11、批准时间14:28:22与开关开启，均未重新批准。实际安装的 Sidebar 仍为0.3.6。 |
| 3 · 用户实际入口 | 两轮均在原生项目“在 opendesk-browser 中新建聊天”编辑器，用产品生成→点击复制→正常 ⌘V 粘贴→读回完全一致→原生 Enter 发送；无 AX setfile 或构造文本替代。`round{1,2}.prompt.txt` / `round{1,2}-filled.json` 及 `round2-blank.json` 留空草稿、无附件和零当前历史证据。旧网页浮层覆盖原生发送按钮的指针尝试没有产生见证或消息，改用官网原生 Enter 后只发生一次真实发送；没有把驱动 ACK 当作已发送。 |
| 4 · 自动准入 | 两个全新 candidate 均取得 native-submission → exact-new-user → pending → 正式项目 `/g/.../c/...` → unique-complete-reply，见 `round{1,2}-progress.json` / `round{1,2}-chat.json`；各仅一个严格五字段块，无采用、执行或逐次批准点击。 |
| 5 · 第一轮业务 | `round1.dom.jsonl` 观察百度首页空输入→填写 OpenDesk Browser→结果；Task trace仅一次搜索点击。三条自然结果的 slot、标题、URL/directUrl、摘要与独立 DOM 核对；`round1-envelope.json`、`round1-ui-value.json` 和原持久历史同 data，侧栏 verified/released，原聊天恰好一条完整结果消息。 |
| 6 · 第二轮与普通入口 | 第一轮 released 后，原批准/epoch/开关不变，真实项目新聊天第二轮相同全链通过；`round2-hidden-fixed.json` / `round2-cleared.ax.txt` 记录隐藏旧历史和旧结果清除。因修改共同 DOM 适配器，另做普通 `/c/` 首发完整自动执行回归，见 `ordinary-*` / `ordinary.dom.jsonl`；仍沿相同批准、真实复制粘贴与单次交付。 |
| 7 · 保护与解释 | 两个 RED 及修复后定向检查见 `hidden-history-red.log`、`discovery-ui-red.log`、`discovery-green.log`、`protections.log`、`replay-ui.log`。覆盖真实来源/document/安装代次、旧/合成发送、流式/回答替换、撤权/取消/UNKNOWN不重放、单次交付及具体错误保留；87个不同命名检查通过，不以 Node 取代新原生矩阵。原失败重复候选不重放，重复拒绝提示可生成下一次指令。 |
| 8 · 可见结果与保存 | `two-round-durable-history.json` / `final-durable-history.json` 均通过原“开发→运行结果→刷新运行历史”读取，三轮各一条对应 Run/Result、completed/released，原始值与侧栏及原聊天逐字一致。释放资源时普通成功tab759148567与可信同Run回执可见，最新项目成功tab759148561保留，`final-visible.ax.txt` / `round2-chat-final.json` / `ordinary-chat-final.json` 保留事实。源码/测试/本节与精简摘要安全本地提交；无推送。 |

| 原生轮次 | candidateId | requestId | Run / Result |
| --- | --- | --- | --- |
| 项目首轮 | `wf-acd766c1-5a75-4045-a1f3-14cfc39aaf51` | `dcb5a624-44e6-4e24-85a4-1a9a08d10e02` | `d0cc6f57-97d1-4629-9406-ba91d5edf515` / `75d1e5c9-2a46-4b87-a992-77c57c966a21` |
| 项目第二轮 | `wf-8149cc31-b86d-4adf-9119-2dda55e3922c` | `36458b90-5270-4b0f-a00c-5f8ce00870d2` | `78db594b-79fc-474f-881d-5eba6d876981` / `eb2ac821-f35c-4f11-a064-61727c49531b` |
| 普通 /c/ 回归 | `wf-bf4618cd-aca2-4d77-a4e7-c73012e816dc` | `098c2665-27e8-414f-a720-fef83a4e3043` | `554b5b6a-9591-4b17-b41e-bf9d5f42c7d6` / `23f9ae7f-a5ff-48f7-9e5f-a0308a4d1dba` |

第一轮项目聊天为 `https://chatgpt.com/g/g-p-6ae779125890819197fcee27dd51d25e-opendesk-browser/c/6ae98d6e-d120-83ec-a129-947504be6a61`；第二轮为 `https://chatgpt.com/g/g-p-6ae779125890819197fcee27dd51d25e-opendesk-browser/c/6ae98e96-b510-83e8-a201-d0db3c6730c3`；普通回归为 `https://chatgpt.com/c/6ae98fe3-510c-83e8-9604-8638118b045a`。结果均为真实百度数据，不把官网 AI 续答是否即时结束混作执行、持久化或交付状态；其最终回复另见原聊天采集。

**资源与阶段收尾：** 浏览器读取插件超时后使用已授权原生/只读 DOM，保留了驱动失败与加载中旧标签页，不将其分类为产品故障。仅复用原 watcher 的相关增量更新；并行 Knowledge/可信工具壳来源 pin 导致的构建拒绝未放宽，UI owner 单独处理。2026-11-03 15:48（+08）前完成最后原生回读并释放前台给 UI owner `01a1a03b-aa4d-75c3-a283-a89fe66435c3`；本任务此后只做文档/源码保存，不再操作其浏览器或 watcher。MCP、production、跨对话编排、持久队列、完整原生撤权/取消矩阵、完整测试矩阵及评分继续 NOT_TESTED / 延期；不因此阻塞本轮核心 dev 收尾。


### 12.11.15 用户再次质疑侧栏生成指令：新任务核查当前真实入口（2026-11-03）

**最新用户原话：** “创建新对话，继续完善；感觉哪里有严重问题，为什么会有这种情况？在侧边栏里面生成指令。”用户贴出 `https://www.baidu.com/`、参数 `{"limit":3,"query":"OpenDesk Browser"}`、安装身份折叠项、批准时间 `2026/11/3 14:28:22`、撤销/生成下一次指令按钮，以及“本次 ChatGPT 指令”标签，但没有提供本次实际指令正文、candidateId、复制结果或新的失败聊天 URL。新任务先只读核对当前真实生成入口，不把上一轮已用候选、未发送、空文本或 URL 当成本次已确定根因，也不要求用户先提供技术表单。

**当前产品疑点与下一条操作：** 沿用户当前侧栏读取实际版本/可信面板、生成区 textarea.value、可见/隐藏/滚动及复制结果；保护用户草稿和所有已发候选。区分正文确实为空、生成后被重挂载/刷新清空、复制整张授权卡导致漏掉 textarea.value、内容存在但被布局遮挡/焦点隔离，以及指令已生成但仍需官网原生发送/完整助手协议。只读取证前不点“生成下一次”覆盖未知候选；确认仅为未发草稿后再沿正常产品生成→复制→粘贴→原生发送复现。若用户所指是侧栏要求生成/复制的产品职责本身，明确其当前只是受限协议辅助入口、生成不代表执行，保留 BR-01–12 与固定协议目标，不擅自退化为手动执行或扩大自动授权。

**证据及版本必须分层：** `cc96d7da2` 已保存12.11.14的原生两个项目聊天及普通/c/回归，绑定 Browser dev `aa17724e...`、已安装 WebFlow0.3.6、Task1.1.2与原epoch11；原候选全部禁止重放。并行 UI owner `01a1a03b-aa4d-75c3-a283-a89fe66435c3` 已以 `f3a6fbb2da027d282873bea2ff0b5505bcb3ef9e` 保存0.3.7源码/包、独立运行面板、55项UI/恢复、3项来源检查和97分组件评审不等于当前 Chrome 入口通过。0.3.7唯一正式JSON已晋升同源但未安装；实际发布标记本次只读核对为 `7acfa04c42ff4a3dcf2e6b1c0509eebd5e6eb94ee83e0bfa03f7372dcd48db0d`，`ui/tool-shell.js` SHA `dd277fd9329c93ce1b3353ab2cecbe5ab0de22a92fc75e597c1e39b3909d5b2a`。Chrome实际应用和serve连接仍须新owner从UI实读，不能用产物、版本号或PID替代。

**资源与保存：** main先读HEAD `cc96d7da2`，UI owner提交后复读为 `f3a6fbb2da027d282873bea2ff0b5505bcb3ef9e`，Chrome PID516、唯一writer PID15593仍在。保存项目直接local/main，禁止分支/worktree/PR，不再建后续任务代替当前修复。旧任务已把浏览器资源释放给上述UI owner；本次已向其发出新任务接管协调，接收方先核对其最新保存/资源回执，复用已提交0.3.7源码/包/精确pin，保留其余未提交改动，不重复覆盖。原执行计划预存12.10 MCP段及Cookie/ScrapyJS/云控改动保留，本文新增段尚未提交。此前目标工具报告complete，本次get_goal实读null；不手改数据库、不伪报旧goal迁移或将历史状态作为当前授权缺失。

**本轮完成条件：** 查明用户当前入口的具体问题→最小修复→同候选dev定向验证→用户可见说明和结果。若改动生成/复制/面板生命周期，验证正文非空、每次显式生成新身份、复制文本与原生编辑器逐字一致、关闭/重开及正常刷新草稿行为、已用候选和UNKNOWN不重放、原精确批准/开关与来源链不变；若影响自动准入/发送，再做对应真实百度及原聊天同Run交付回归。复用仍有效的12.11.14证据，不默认重做全部双轮/根测试/全量构建。原生授权、必要任务/包更新、正常ChatGPT发送和百度操作沿用户既有明确授权继续，不重复询问。MCP、production、完整矩阵、评分、跨对话编排与持久队列继续延期。


**本轮现场诊断与最小修复（01a1a06e，2026-11-03）：** 接收资源回执后先保全当前 AX、ChatGPT 草稿/附件状态与版本；当时侧栏在扩展列表、当前聊天为上一轮已完成的普通 `/c/6ae98fe3-510c-83e8-9604-8638118b045a`，草稿为空、无附件、官网空闲。没有发现用户本次原指令或新失败聊天，因此不能认定本次是重复候选、没有发送或空正文。沿原生“打开 Web Flow → 运行与授权 → 任务授权”读取原批准仍为百度1.1.2、精确首页和原参数、14:28:22、开关开启。可信新面板已实际显示，已安装沙箱仍为0.3.6；未将0.3.7包已晋升当作已安装。

**已复现的两处缺陷：** 在长授权卡底部点击生成后，AXValue含完整正文和严格五字段指令，但正文和复制按钮在面板滚动区下方，生成没有滚动或聚焦；初始截图几乎只见授权卡与底部按钮，手动向下滚动才见正文。组件另复现同一有效批准执行“刷新授权状态”会因`!busy`条件卸载`ApprovedTaskPrompt`而清空未发送草稿。前者是本轮真实入口复现，后者有先失败再通过的组件证据；均不等于已恢复用户那一次的准确操作历史。整卡文本复制不保证含textarea.value，当前没有证据证明用户就是这样复制。

**修复及限定验证：** 仅修改本项目`trusted/AutoSettings.tsx`：显式生成后显示并聚焦/选中正文，把复制/选中动作置于正文之前，说明此处仅准备输入，官网发送与新完整助手协议后才可能执行；当前状态只在原“当前任务”核对。核验中禁用生成/复制，同一有效epoch/grant/scope的刷新不卸载草稿；范围、安装、代次变化或核验失败清除旧指令。未持久化/恢复已发或UNKNOWN候选，未改Bridge/Task/Authority/准入协议。新增两条真实组件行为回归，先RED（缺少reveal、读取时草稿被卸载）后GREEN；现有复制失败、严格新candidate、授权/撤权和面板草稿测试一起通过，`auto-settings-ui.test.mjs`20项、原`webflow-fixed-source.test.mjs`3项通过。未运行根测试或另起构建。

**持续开发发布：** 保留唯一writer15593、固定`dist/development`。原watcher先被缓存旧来源锁拒绝；审核并仅更新AutoSettings的Git blob锁为`3a70490c75f3dbfe8fffcb3873726ac4c42928a1`，保留Cookie owner在同文件的所有差异。仅touch原`wxt.config.mjs`使原服务重读锁，配置字节未变；原服务发布revision`fd2be95d3985f9c22d4bb326015defae3224efb9b3a86bd022eb423461205cfb`、tool-shell SHA`b6cb32568eb371861070d9ff79ea4a67377a32642127cb4cae573b449682a15a`。产物PASS与Chrome应用继续分开，后续原生回读记录在本节。没有新沙箱包变化，不触发打包/安装或Task升级。


**同候选原生结果与交付：** Chrome调试真实回读“开发服务已连接”，revision与上述`fd2be95d...`一致；扩展详情实际启用原ID、路径`~/文稿/workspace/opendesk-browser/dist/development`。新空白官网聊天先核对无草稿/附件/历史。产品生成后正文自动滚入可见区，原生AXSelectedText与完整AXValue一致；关闭/重开、刷新同一批准均保留`wf-866fb56c-766d-4c32-abec-3891690aa742`的同一正文（未发送）。再次显式生成得到不同身份`wf-45a79e4a-0787-4266-97df-f3c602d6de3e`，通过原复制按钮与系统NSPasteboard核对，正常物理⌘V后官网编辑器逐字一致，再仅原生Enter发送一次；不使用AX setfile或网页JS构造输入/发送。原native-submission见证、临时路由、新完整唯一五字段回复与正式聊天绑定均保留，之后自动走原Task，没有点击采用/执行/逐次批准。

| 本轮原生结果 | 准确回执 |
| --- | --- |
| 原聊天 | `https://chatgpt.com/c/6ae999f9-3740-83ee-9303-0712f0ecbf6d`，保留tab759148572 |
| Candidate / Request | `wf-45a79e4a-0787-4266-97df-f3c602d6de3e` / `1cea4195-d72a-484e-998e-a947605ed212` |
| Run / Result | `7c98a86c-45ad-494e-98ca-d76fd637931b` / `d9d30ae9-c3e0-4c35-857a-a694a19db1e3` |
| 真实操作 | 百度首页输入从空值变为OpenDesk Browser，仅一次搜索点击，独立DOM观察搜索页与三条自然结果；slot为1/2/5，标题、URL、directUrl和按原200字合同截取的摘要均一致 |
| 可信回执 | “当前任务”核实同一Run/Result持久结果、已释放、原聊天已确认新增结果消息；展开身份与原封套一致，完整原始data逐字一致 |
| 原聊天续答 | 仅一条本轮结果消息；官网完整助手续答已观察。未把模型对任务是否成功的文字当作浏览器证据 |

本轮精简证据为[生成入口实测](../evidence/prompt-generation-20261103.json)；原始AX/截图/剪贴板读回/消息和独立DOM仅保存在`artifacts/webflow-auto-20261103/prompt-01a1a06e/`，不提交聊天和用户草稿。驱动失败均保留：首次`pbpaste`受LC_ALL=C影响不能UTF8解码，首次字符式粘贴后编辑器仍空；只读确认未发送后用原复制按钮、NSPasteboard及物理键码完成。已发送之后不重试任何发送或执行。摘要初始对比因观察器保留全文而失败，核对现有Task固定截取200字后匹配，不为驱动/观察器失败修改产品。

**本轮完成与资源边界：** 生成入口、可见性、正文选择、真实复制粘贴、开合/同批准刷新及一轮原Task自动链已通过当前dev核心验证；未恢复用户本次未提供的原指令历史，不把新复现当作那次唯一根因。保留既有精确批准和开关，未重装工具/任务；已发候选禁止重放。成功原聊天与同Run侧栏回执留在原窗口。Chrome检查会话已正常finalize；随后明确释放焦点给HTML owner `01a1a071-1fde-7901-af40-2f1e50057147`，本任务不再操作其IAB/Chrome/剪贴板/writer。仅本轮源码、测试、AutoSettings精确pin、本节及精简evidence本地安全提交；预存12.10 MCP段、Cookie/ScrapyJS/云控及HTML owner文件/来源pin差异不混入。本轮不新建总goal、不伪报旧生命周期。MCP、production、完整矩阵、评分、跨对话编排与持久队列继续延期/NOT_TESTED。


### 12.11.16 用户纠偏：正常 ChatGPT 消息主入口与可见执行状态（2026-11-03）

**最新用户原话与主目标：** “创建新对话，继续完善。设置合适目标和关键测试料件，看不出当前执行情况怎样，原始需求飘移了吗？感觉方向完全错误？或使用方式完全错误。用户是正常在chatgpt里面发送消息。现在是只能使用侧边栏里面生成的‘准备指令’吗？非常奇怪。” 本轮以普通官网消息为真实主入口，不以继续美化生成器或复制JSON回显证明主流程完成。原产品合同“自然语言与任务代码的关系”已按最新澄清更新；BR-01–12保留，严格候选与原执行安全合同保留。

**差距已确认，完整根因待现场：** 现有源码`adoptLatest/matchesDiscovery`核验新用户轮次及助手候选，没有要求用户输入出自侧栏生成器。普通完整回复缺少协议时`E_CHAT_FORMAT`自动路径会直接返回。现有12.11.14–15实测主要是指定JSON让AI回显，尚未证明普通自然语言如何让AI获知本地可用任务并生成协议。不能把这个产品缺口解释成用户不会使用，也不能据此让本地执行器从自然语言猜测并越过候选/权限直接运行。能力说明/一次接入的真实来源、同一对话后续消息和用户可理解的阶段回执，是新任务必须先查的断点。

**新任务唯一目标（由新任务创建自身goal，不设token预算）：** 用户完成真实产品所需的一次接入及权限审阅后，在官方ChatGPT正常发送任务需求，AI正确产生受限候选，Web Flow在既有精确批准内自动执行原Task并回到原聊天。用户无需每轮生成/复制JSON、填写身份或点击采用/执行；当前消息的准备/等待/无候选/待批准/运行/结果/释放/交付/失败/未知可准确分辨。至少完成正常首发和同对话第二条普通任务消息，再验证无关聊天与越范围不执行；旧辅助链的有效证据复用，但不再替代这个目标。

**关键测试料件：** [normal-chat-user-flows.json](../tests/fixtures/normal-chat-user-flows.json)提供NC-01–07普通中文消息、精确原批准、原始证据字段与必要负例，全部初始NOT_TESTED。NC-01项目新聊天正常首发，NC-02同对话再运行且不重复接入/批准，NC-03无关普通聊天零派发，NC-04超出现有limit=3不执行，NC-05完整无协议回复明确解释未执行，NC-06本轮受影响的来源/权限/草稿/UNKNOWN保护，NC-07仅共同入口改变时补普通/c/回归。源码/HTML/分数与原生结果分层，不能把模型自带网页搜索当作本地Task运行。首次失败先准确定位：模型无能力上下文、消息未见证、协议未生成/无效、未批准、运行失败、回传待确认分别报告，不默认用户没发送。

**接手基线与资源：** 本任务只读实读main@9418a5d1a，875ca5a4b为上一生成器修复；本任务get_goal实读null，不将旧goal伪报迁移。旧Chrome PID516仍在，但原writer15593已不在，43119/43120无监听，当前不能称serve已连接；旧fd2be95d原生证据只属于当时产物。新owner先核对真实当前窗口、来源ID/加载路径、draft/附件/IME、旧/UNKNOWN请求与实际服务，再恢复必要且唯一的`npm run dev`，不启动第二writer、不换加载目录、不复制静态包。最近成功聊天tab759148572及原始证据`artifacts/webflow-auto-20261103/prompt-01a1a06e/`保留；全部已发送候选禁止重放。用户原生发送、百度操作及必要原安装链授权继续有效，不再询问普通可逆步骤。

**范围与协作：** 保存项目直接local/main，禁止分支/worktree/PR。只在本原计划更新本节及精简evidence，不另建总计划。只读回执确认旧HTML owner01a1a071已停止并交给UI接续owner01a1a0ea-f32e-7fb3-b2e5-e0e9a2443c2d（恢复真实扩展原风格，仅运行与授权局部布局），已向新owner通知业务接续。布局/preview/评审/README继续归UI owner；AutoSettings/RuntimePanel/CurrentTask有重叠时先约定单一writer与状态接口。真实Chrome/焦点/唯一dev writer先与该owner核对占用；独立文档及Bridge诊断可继续，不将UI协作扩为全局停工。HTML评分不证明本主入口。新任务业务owner为projects/webflow，复用原ChatGPT Bridge/Task Catalog/Authority/RunHost/结果存储；必要框架修改先证明通用缺口并按原owner最小实施，不建第二套LLM/Runner/权限层。Cookie/ScrapyJS/云控、预存12.10 MCP段及Cookie provenance pin继续保留，不混整文件提交。当前任务创建成功后交接本轮业务与真实Chrome给新owner，旧任务停止产品/浏览器/源码重复操作。MCP/production/跨对话编排/持久队列/完整矩阵和评分继续延期；不靠新增漂亮HTML或测试数量宣布正常聊天产品完成。

**本轮现场与最小修复（01a1a0ef，进行中）：** 本任务实读`get_goal=null`后按上文创建唯一active goal。保全旧完成聊天无草稿/附件与同Run回执后，确认原writer已停止，恢复唯一`npm run dev`（npm79722/node79748），固定原ID及`dist/development`。Chrome调试实读“开发服务已连接”，当前候选revision`b0f4a387e11a46f581f114f4827f1e6b759e446e15643e19008eb9ee911c5dd1`、tool-shell SHA`a565ed6e93f7c946b6df98440394334447f4aa35d57685709d7b32c6749917a9`；不以进程代替连接证明。

首次NC-01原文已在项目空白入口原生发送并取得native-submission/exact-new-user见证，聊天`6ae9b744-7e34-83ee-85d4-8a21847e17b4`随后官网显示`data-talvt-turn-state=cancelled`“已停止思考”，没有完整助手候选、没有Task；旧侧栏却永久等待完整回复。该次取消原因未知，不能将它编成AI完整无协议回复或Task故障。修复原site/discovery/page的被动状态观察：同一新用户的取消回复明确本条未执行；完整无协议回复保留no-candidate说明；新发送清除旧状态，导航/来源仍守原围栏。候选前不再将手动page.read.fixed示例投影成当前任务；已使用/UNKNOWN候选只引导查询或停止原请求，不建议换身份补跑。

能力上下文的实际缺口也已取证：项目设置“说明”原值为空。`AutoSettings`在现有使用说明中提供一次、可审阅的项目能力说明，只从当前有效安装及精确批准取taskId/目标/args，不传安装私有身份、不预生成candidateId、不发送聊天、不修改设置或授权。说明要求AI每次根据明确普通需求自行生成严格五字段的新候选，普通聊天/五条等越范围需求不输出候选，真实结果只作为数据。旧单次JSON回显示例降为高级辅助。经原产品复制按钮取得说明后，本任务在可见项目设置原生粘贴、逐字核对、点击保存，再重开核实763字符与SHA`5a368c432b09261527230ff3ed882f01dfe5008c48f5f326c6d186f843ace3c2`一致；原值为空，无其他指令被覆盖。此接入仅作用于该项目；并非全局ChatGPT、原生工具或MCP。中间关闭对话框没有保存，重开查明空值后才通过真实“保存”完成，未把粘贴成功当成持久化。

当前在全新项目聊天`6ae9bdd9-0d4c-83ee-95b6-262115dff0c7`再次仅发送NC-01普通中文原文，等待完整AI/本机回执；不得用原取消轮或历史helper成功替代。关键料件状态仍待本轮实测逐项更新。源码定向40项通过，包含先RED的no-candidate/cancelled/一次说明复制行为；原权限/来源/防重放/UNKNOWN/代次/撤权定向128项中109项先通过，19项因旧site DOM夹具缺少真实Element.closest失败，补齐夹具后该文件20项通过。失败按夹具原因记录，没有放宽产品保护。来源锁仅更新本轮两项trusted Git blob，保留Cookie并行pin；未改Task或沙箱包，不做升级/打包。原生双轮、负例及同Run交付完成后再补结论。

**已完成的普通消息链：** NC-01 在项目一次说明保存后，仅发送料件普通中文原文，AI自行产生`wf-bada5c7c-8476-402c-ac32-26800559c6c9`；Request`b3bf68fb-6231-40b5-b1e5-0e04bb01c856` / Run`a1ccac2f-a12e-46c8-a0fe-a6de0770e4b8` / Result`9e2b3411-8feb-4c11-8929-249843a81b0c`。同一聊天NC-02再发送“请再按刚才的关键词搜索一次，仍取三条自然结果，并用这一次的返回重新总结。”，AI产生新候选`wf-6c8e47b2a9314d0f857c2b96e401a3fd`；Request`b8a22d8e-24be-43b6-8d56-3e48ef0c6ef4` / Run`2b911bf1-78e5-40da-88e8-e14dfa36a440` / Result`c96749eb-8a30-4802-ac25-6340f5d97f81`。两次独立DOM均记录空首页输入→OpenDesk Browser→搜索结果，原Task各仅一次搜索点击，三条标题/URL/directUrl/原200字摘要与同Run data逐项匹配；均有持久同Run/Result核验、released、原聊天单次完整data回传和官网完整续答。没有每轮生成/复制/重新接入/批准。当前批准原生读回仍为14:28:22、原installation`da7b0581-5788-45c5-8316-ea7c03130d51`/generation2、任务1.1.2及原精确地址/参数。

NC-03普通解释且明确不要执行：完整助手无任务代码块、没有第三个Task/结果，侧栏显示本条未执行且无旧完成回执。NC-04请求五条：AI明确说明当前固定任务只支持三条，本条未执行、未生成任务指令，不静默降为三条；侧栏同样保留no-candidate。NC-05的完整无协议不执行和清楚解释由这些原生负例及专属组件用例共同证明，不把最初cancelled轮误写为完整无协议。ChatGPT在后续轮次逐步逐出最旧DOM前缀，证据按消息ID/原Run逐轮保存，不用最后页面节点总数推断全部历史。

**应用说明收敛与待完成交付：** 真实已安装0.3.6首页仍提示每轮复制，因此只改本项目沙箱概览/帮助文案与描述，版本0.3.8，权限、delegatedTasks、业务逻辑和Task源码未变。按原打包器候选→61项相关包/UI/恢复/可信来源检查→同打包器promote/check完成，唯一包SHA`de7c7aa0fb47799bdb2b9f850529eaaa4c1985b0e3620f7971e8e13928e1a1e2`；安装仍待原生核实。可信使用说明补充普通聊天可先发送能力说明一次（只限该聊天），当前任务将核验/启动/释放待确认/回传待确认显示为中文。日常原writer正在重读这两项最终来源pin，无静态build或第二writer；前述双轮证据绑定b0f4候选，最终说明版指纹与普通/c回归另记，不偷换同候选。

**Go边界只读核对：** 本机`opendesk browser doctor`返回connected=false、local无extensionId；Chrome NativeMessagingHosts仅发现旧`org.opendesk.browser_core_demo`配置允许jpj…，不是本轮ljcl…的配对证据。未修改或修复任何Native配置。此次真实Task明确返回`inputMode=isolated-dom`，不依赖该Go连接；以上Chrome原生操作/持久结果通过，绝不据此宣称Go Native配对通过。Go Native仍NOT_CONNECTED/NOT_TESTED且不阻断本次既有DOM核心链。

**最终同候选收尾（2026-11-03，dev 核心完成）：** 最终持续开发revision为`a9f14460bb9bd534702fb81efeac87a3c60ca4509236693d2eaf190436a3f6a2`，tool-shell SHA`ff9d5f16c55ab74b6777580c9853fcb71b31ecd761909af1a0d81912ed5b1289`，Bridge SHA`7f3f61691db52fcd0f9168f3255bb421d7f8a1843ab27760846c810472e7efc1`。Chrome调试实际回读同revision及“开发服务已连接”，仍是原ID、固定目录、唯一writer79748。说明包0.3.8沿原安装器从已安装0.3.6原位更新，审阅显示权限未变化及候选规范SHA与de7c…一致；更新后首页实际显示正常需求入口，未再次启用或批准Task。

普通聊天的一次接入曾被官网将原始网址转为富内容，原安全检查在发送前阻止，users=0、零Task；仅清除逐字确认属于本测试的未发送草稿。修复一次说明为单段与JSON网址转义，保留解码后的精确地址/参数，不放宽富内容或发送见证。定向先RED后24项通过；原生复制取得778字、SHA`3185742fff35e1a0f234a91380219c5046e930ef3beea90ebcb1ed330b7d7c56`，官网空编辑器逐字读回、无富内容后只发送一次说明。原项目已保存的有效763字说明不需要重做或扩权。

NC-07在普通`/c/6ae9c70a-68fc-83ec-997d-7aabfeab93b0`先进行一次可见说明确认（无任务），随后正常发送NC-01同一中文需求；AI新候选`wf-f259bd17-55ff-4c05-bdad-c28e206e9e71`，Request`2b3d3687-75dd-4eb1-a373-4b16d4ec50a4` / Run`442c97ee-846c-4cb2-8440-b112e5186192` / Result`a71d2d0d-842b-4295-851a-d83729233ee3`。原Task仍为1.1.2，原批准未变；独立DOM再次匹配首页填写、一次搜索及三条数据。可信“查看完整结果”的实际AXValue与原聊天本轮完整data逐字段/字符串一致，同Run持久核验、released、单次交付及完整AI续答均确认。此结论是一次接入后的普通聊天首条任务，不冒称全局未接入聊天会自动知道本地能力。

另在独立无执行需求聊天中原生点击官网“停止”一次，真实最新turn为cancelled，侧栏明确“本条未执行：官网已停止本轮回复，没有完整任务候选”，不再永久等待，零Task。测试聊天已关闭；成功普通聊天与真实同Run回执已恢复保留。中途预览标签被前置时，URL守卫拒绝后续UI动作，没有在离线HTML上点击或将其记作通过。

本轮精简证据为[normal-chat-20261103.json](../evidence/normal-chat-20261103.json)，关键料件NC-01–07已分别更新实际等级；NC-06保留组件与当前受影响原生核心的分层，不宣称完整原生故障矩阵通过。原始DOM/AX/复制读回/完整消息仅留忽略目录`artifacts/webflow-auto-20261103/normal-chat-01a1a0ef/`。本任务唯一goal对应的正常聊天dev核心已满足；MCP、production、跨对话编排、持久队列、全量对抗/原生撤权与IME/UNKNOWN注入矩阵及产品评分继续NOT_TESTED/延期，不自动进入旧目标阶段。仅本轮源码、唯一0.3.8包、料件与精简证据安全保存main；预存12.10 MCP和其他owner改动不混入，不推远端。


### 12.11.17 普通新范围待批准与同候选执行（2026-11-03）

**本轮核心已完成，未进入 production / MCP / 全量验收。** 原固定范围及 NC-01–07 的历史通过证据直接复用。本轮先在真实普通聊天发送“请用 OpenDesk Browser 在百度搜索 OpenDesk Browser SDK，给我前三条自然结果，并根据实际返回内容总结。”，随后沿原入口修复并验证新精确范围；没有给用户消息附候选 JSON，也没有使用单次协议生成器。

**实读与根因：** 初始 main 为 `297b192ea`，Chrome 实际启用原 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`、加载原 `dist/development`，复用唯一 `npm run dev`。真实 Task Catalog/安装核验投影的 Schema 允许 1–120 字关键词、固定 `limit=3`；Task 仍为 `baidu.search.top3@1.1.2`，installation `da7b0581-5788-45c5-8316-ea7c03130d51` / generation 2，源码与 manifest Hash 沿原基线。应用仍为已安装 0.3.8；两者未升级或重装。初始能力说明仅列已批准样本，导致 AI 误认新关键词不支持，原侧栏如实显示无候选未执行。

能力说明改为分别列出真实已安装任务的完整 Schema 和当前精确批准。普通聊天只原生发送一次可见说明，逐字回读且保留单段文本及 JSON 网址转义，不修改全局设置或既有项目指令。能力说明复制来自 `1cf75a0432fe…` 的真实可信 UI，随后保留聊天上下文；最终两轮任务均在 `d623f73025c1315a1e755555b1f174938b756599618d3c15648a60ab490bfa41` 执行，tool-shell 字节未因后续发现器修复改变。初始无候选和中间失败候选不拼作最终同候选通过。

中间候选 `wf-a11ce66b-9ed3-4225-80e1-66e9a33f04db` 已由官方完整回复产生，但官网曾短暂将用户轮次标记 cancelled，旧发现器提前退休发送见证，故零请求、零执行；该候选封存且未手动采用。修复在原 discovery/site/page：原生 Stop 手势才退休该轮见证，短暂 DOM 标记不自行丢弃发送；停止后迟到回复仍不可恢复。未让本地执行器猜自然语言，也未放宽完整回复、来源或五字段规则。

**唯一链路的最小修复：** `AutoSettings.tsx` 提供 Schema 能力说明；原 `admitAutoTask` 在完成参数/安装/来源核验后，请原持久 trigger ledger 保存 prepared 候选。缺精确批准时返回明确待批准而不 reserve/execute/start。可信 `CurrentTask.tsx` 展示原参数、候选、来源和安装身份，原生“批准此精确范围并执行”经原 Host 与 ledger 核验同一 request/candidate；在既有存储中写入精确批准和本请求批准并读回确认，再通知原 page 执行。原 reserve、check-consumed、Authority `withControllerAdmission`、controllerSubmitted、原 Task、持久结果和原聊天交付继续逐次围栏。新增待批准记录也不能绕过 Controller 提交保护；取消、撤权或 ACK 未知时不补发、不换身份。无新 Runner、Host、授权层或数据库。

**真实两轮：** 普通 `/c/6ae9e75a-50a8-83ee-8a51-10e89c3ab42a`，最终开发 revision `d623f73025c1…`，真实 UI 确认 serve 已连接。

| 操作 | candidateId | requestId | Run / Result |
| --- | --- | --- | --- |
| SDK 新范围 → 待批准 → 原生审阅执行 | `wf-f0515191-60cc-4c6f-81cd-3c4eb8d44eaf` | `00e759e2-81ca-4904-970e-eb4b50bdb7c4` | `3865425b-1432-4042-a594-cab2e1f8fcdb` / `cd4bb918-ccdd-4cd1-807f-d62e63d8e1cb` |
| “请再按刚才的关键词搜索一次，仍取三条自然结果，并用这一次的返回重新总结。” | `wf-6ed1390b9a0d4d6fa5b0c9e04a31b82f` | `af3cdca7-21c1-41ff-a846-22c122e4a077` | `e30cdc82-9c47-4838-b51c-67800a5e4ce9` / `ed8d7f5c-099c-4b83-bce1-805d125f35d3` |

第一轮在可信界面审阅 `OpenDesk Browser SDK / 3`、百度首页和原安装身份前，显示明确待批准、没有 Run/结果，发送前启动的只读观察器未见百度目标。原生批准后同一候选执行一次；第二轮未再次接入或批准。两次目标分别为 tab 759148605 / 759148607：独立 DOM 均记录首页空输入 → 填入 SDK 关键词 → 一次搜索 → 三条结果。按 Task 的 title/summary 截取合同逐条比较 slot、URL、标题和摘要，两轮真实 DOM、可信“查看完整结果”和原聊天完整 data 一致；执行 completed、同 Run 持久核验、released、每轮单条交付及官方 AI 完整续答分别确认。所有上述候选/请求/Run/结果均封存，禁止重放。

**精确批准与负例：** 现行 `grants[taskId]` 仅保留一个精确范围，2026-11-03 22:04:43 的新批准替换原 `OpenDesk Browser / 3` 为 `OpenDesk Browser SDK / 3`，未扩为通配或并存授权。最终可信刷新确认 SDK 范围仍有效且总开关开启。旧关键词重新请求会待批准；候选 `wf-9c35d01c-71a3-4a65-9a88-4cb990be62ce` / request `41f685f0-0867-4bd0-84a1-31a17e7ec536` 经可信取消后，Run/Result 均 null，只读观察器零百度目标；迟到批准不恢复的竞争条件另由组件验证。五条请求被 AI 明确解释为 Schema 不支持，没有候选，没有偷改为三条。普通解释无 Task。最终候选下的原生 Stop 留下 `native-stop-witnessed`，明确本条未执行、零新 Task，不永久等候。

**验证与驱动边界：** 定向组合 182 项通过；补充批准 ACK 丢失及批准持久写入期间取消后，两文件 28 项通过（其中 2 项新增，去重共 184 项）。验证新范围待批准、同请求执行、精确替换、权限/安装/来源、撤权、防重放、原生 Stop、结果及草稿/附件/IME 保护；未运行根全量测试。可信两组件 pin 仅更新本轮 Web Flow 项，保留并行 Cookie pin。旧 pin 曾阻止 dev 发布，修复 pin 后由同一 writer 恢复；未另起 writer 或复制静态扩展。

原生驱动的菜单/窗口守卫、动画或被裁剪 AX 坐标先按驱动诊断：第一次坐标落在被裁剪内容，核对仍待批准后滚动到实际按钮再执行，未改产品适配坐标。证据读取器曾在第二轮 UI 上校验第一轮，断言正确拒绝；随后仅在原“开发 → 查询任务”按第一轮确切 runId 读取原持久快照，确认同 Result/released/完整 value，无任务重跑。主世界无法读可信 Shadow UI 的空结果未被当作执行证据。浏览器检查会话已 finalize，普通聊天和原 dev 服务保留。

精简证据为 [normal-new-scope-20261103.json](../evidence/normal-new-scope-20261103.json)，料件扩展 NC-08–10，原始 DOM、AX、消息、真实原 Run 快照及日志仅留 `artifacts/webflow-auto-20261103/new-scope-01a1a19b/`。本轮仅 main 本地保存；预存 MCP 段落、并行 UI/预览、Cookie、ScrapyJS 和云控改动不混入，不推远端。MCP、production、Go Native 配对、跨对话编排、持久队列、完整原生撤权/代次/IME/UNKNOWN 故障注入、缩放压力及产品评分继续 NOT_TESTED/延期。

### 12.11.18 用户指定固定协议提示词两轮实测（2026-11-03）

**用户指定的两轮固定协议原生操作已核实，owner 01a1a1e8-b9b0-7c63-a7d7-490dd8f7de3a。** 用户此前仍未认可核心完成；本轮直接制作并发送可复制的官网测试提示词，要求官网 AI 自行生成全新五字段候选，不重放历史 JSON。现有普通需求入口及 12.11.16–17 的限定证据保留。本任务先实读 `get_goal=null`，再按明确要求建立本任务目标，不改写其他任务生命周期。这是本次指定操作链的实测结论，不代替用户亲测或长期产品验收。

**发现、复用与写入范围：** 正式业务 owner 为 `projects/webflow/`；组合应用沿原可信 Web Flow UI、ChatGPT Bridge、已安装 Task、Authority、RunHost 与持久结果。无已证实源码缺陷时不改实现、不打包/升级。只新增 `tests/protocol-auto-first.prompt.txt`、`tests/protocol-auto-followup.prompt.txt`、本轮精简 evidence，以及本节；不接管 UI/preview、README、Cookie/ScrapyJS/云控、预存 MCP 或 provenance 改动。共享计划仅追加本节，提交时只暂存自己的精确片段。

**现场与起始操作：** `main@f51ca3410`；旧任务明确交接真实 Chrome 焦点及本轮业务。本轮复用 Chrome PID516、窗口759148456、聊天tab759148601，唯一 dev writer79748、43119/43120；原 ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`。真实调试页显示 serve 已连接，revision `d623f73025c1315a1e755555b1f174938b756599618d3c15648a60ab490bfa41`。可信授权 UI 读回总开关开启、百度首页、`{"query":"OpenDesk Browser SDK","limit":3}`、22:04:43 原批准、Task1.1.2/原SHA/installation/generation2，未重新批准。起始操作为原生发送提示词 A；发送前启动只读百度观察器，逐字核对空草稿/无附件/完整闲置，观察新增消息及完整协议，再分别核对真实搜索、同Run持久值、released、单次回传与完整续答。原始材料独立保存 `artifacts/webflow-auto-20261103/protocol-01a1a1e8/`。此双轮原生验证由用户指定入口触发；未改源码不重复旧 Node/构建矩阵。

**用户可直接复制的实际料件：** [提示词 A](../tests/protocol-auto-first.prompt.txt) 与 [提示词 B](../tests/protocol-auto-followup.prompt.txt)。两条均为单段文本，已填入真实 Task、网址与精确参数，只要求官网 AI 自己生成新 candidateId，没有封存候选或待用户填写的字段。目标网址保留 JSON Unicode 转义以避免官网富内容转换，解析后仍是原精确百度首页。无需每轮到侧栏准备或复制 JSON；保持当前 Web Flow 自动运行及原精确批准即可。两条分别在本任务进展中完整交给用户，并原生粘贴、逐字回读后按 Enter 一次。第二条在第一轮完整续答结束后发送，没有接入、采用、执行或批准点击。

| 测试 | 官网新 candidateId | 原请求 / Run / Result | 实际结果采集时间（北京时间） |
| --- | --- | --- | --- |
| A | `wf-7da1b8e4-62c9-4e35-a0bf-19f6d2c8437e` | `7a695d58-dd5a-4272-a03b-8978e51672d4` / `770c533f-d9ed-419c-a007-792db9bd23a0` / `816960c3-0341-4ef2-b31f-bba8ec640190` | 2026-11-03 23:02:00 |
| B | `wf-2bd5e1a7-c880-4efa-9f14-51d8cfe703ab` | `f247e6de-88e3-4484-b6be-df3efb8fc243` / `33614af9-9705-4c00-8a25-d120c44ada21` / `204e53c9-b736-4ca5-8ea3-cb1d0fdfe471` | 2026-11-03 23:05:19 |

**逐段实证：** 两轮官网完整助手回复各只有一个 `opendesk-task` 五字段代码块，均通过现行 `validateWebFlowTaskIntent` 直接校验。发送前已启动的独立只读 DOM 观察分别记录目标tab759148609/759148611的首页空值→填写关键词→结果页；原 Task trace 各仅一次搜索点击。固定 Task 返回的三条网页容器在独立 DOM 的顺序、slot、标题、URL/directUrl、摘要截取与可信“查看完整结果”原始值及原聊天完整 data 逐项一致。两次脚本均 `completed`、业务 `success`/3条；原可信 UI分别确认同一Run/Result、资源已释放、原聊天已确认新增结果消息；原生展开“本次身份”核对候选到Run绑定。每轮原聊天仅一条对应完整结果，官网续答均为complete，按这次真实data总结且没有再产生任务候选。最终当前任务显示“真实结果已回传，官方 AI 已完成回复 / 触发：持续批准自动执行”。以上身份全部封存，只复制提示词让AI生成新身份，不复制实际回复补跑。

**归类与边界：** 本轮没有产品源码、Task或沙箱包变化，因此不升级、不打包、不重复184项组件回归。旧同指纹的limit=5明确不执行、新精确范围待批准/取消及原生Stop等证据按[上一轮证据](../evidence/normal-new-scope-20261103.json)复用，不冒称本轮重跑；新范围仍须可信审阅，不能静默改参数。最初浏览器快照读取超时无发送，后续用用户明确允许的原CGEvent/AX驱动与只读DOM观察完成；身份控件首次被裁剪未展开，滚动后真实展开核验，没有为驱动错误改产品。Chrome扩展详情另实读原ID的加载路径为`~/文稿/workspace/opendesk-browser/dist/development`；dev两项产物SHA与前轮一致。只读观察器已停止、检查标签已关闭、浏览器检查会话已finalize；原聊天、侧栏、批准与原dev writer保留。

精简证据为[protocol-prompts-20261103.json](../evidence/protocol-prompts-20261103.json)，包括实际提示词摘要、原生消息ID、两轮完整身份、独立网页/持久/回传核对及原始材料SHA。这里验证原固定Task的可见结果及完整桥接，不宣称任意网页自然排名、全站广告审计、MCP、Go Native配对、production、跨对话、持久队列、完整IME/撤权/UNKNOWN故障矩阵或评分通过。保存到现有main本地提交，不推送，保留并行未提交内容。

**用户再次要求先实测成功再交付提示词（同owner，两轮新请求已确认）：** 起始实读main@96c63ab34、get_goal=null；原聊天仍空草稿/无附件/完整闲置，但原79748及43119/43120已无监听。已恢复同一固定`dist/development`唯一`npm run dev`（node54212），真实调试页确认已连接、原d623指纹与两项产物SHA均一致。编译期间授权UI曾显示“安装已变化或不可用”，编译完成后原生刷新即恢复原有效精确批准，原22:04:43批准、installation/generation及Task均未变化，未重新授权。此为环境恢复，未发现需修改实现的产品缺陷。沿原提示词A/B重新测试，两轮均由官网AI生成新候选，旧candidate/Run/result全部封存不重放。写入仅本段、原证据追加本次实测及独立`artifacts/webflow-auto-20261103/confirmed-01a1a1e8/`原始证据；不改并行UI/preview、README、MCP/provenance或其他工具。两轮真实网页、同Run持久结果、released、原聊天单次回传与完整续答全部确认后，才在本次最终回复给用户提示词。

复测A：官网候选`wf-8f2a719c-55b4-4d3e-9e12-c0d78a6f423b`，Request`52396a6c-1f82-4efb-be5d-ac03e1b44586` / Run`bd51c8cc-af5e-4163-bbdc-df4af1807c32` / Result`fc935d48-7397-48ba-abcf-915753e77f31`；23:23:16北京时间采集成功。复测B：官网候选`wf-4e92b7c1-6f3a-42d8-9a05-7c1e63b8d294`，Request`edf2d87c-5116-4363-8752-4261c62d34db` / Run`017e33e5-ff02-4b1b-946f-46a718d7592d` / Result`229b70ba-8e3c-4e56-995e-6d7be400f0a2`；23:26:24北京时间采集成功。原生发送各一次，原批准内自动执行，无采用/执行/再批准；两轮目标tab759148615/759148617均独立记录空首页→填写→一次搜索→3条结果，完整持久值与原聊天data逐项一致、released、各一条结果回传且AI续答complete。当前UI再次明确“真实结果已回传，官方AI已完成回复”。本次没有仅以旧完成状态或Node数量代替实际运行。

官网AI仅看到回执，续答保留对原始槽位1/2/5的排名/过滤不确定性。本轮额外只读DOM核对实际顺序：槽位3为`bk_polysemy`百科卡，4为`recommend_list`推荐模块，都不是原固定Task的`.result.c-container`普通网页容器；实际前三个普通网页容器为1/2/5，与返回数据一致，三行未见精确广告标签。此为当前固定Task的网页容器选择核对，不扩大为全站广告或任意自然排名认证。新协议也经现行parser校验；旧权限/来源/防重放组件证据复用，无源码变化不跑全组。证据追加在原JSON的`latestReconfirmation`，保留旧两轮及其原始摘要；只读观察器已停止，原聊天空草稿/完整闲置，开发服务与侧栏保留运行，不切换安装环境、不推远端。

### 12.11.19 用户实际项目入口拒绝与旧项目说明修复（2026-11-03）

**原失败项目入口已修复并完成两轮原生核验，owner 01a1a1e8。最新用户反例优先：** 前两次只覆盖普通`/c/`聊天，不能证明用户当前项目聊天可用。本轮main@e8957b483、get_goal=null；真实用户入口已变为`/g/g-p-6ae779125890819197fcee27dd51d25e-opendesk-browser/c/6ae9fe60-ba0c-83ec-b275-68d0ad030e72`，tab759148601。用户原消息`de473f2d-f427-4194-ab42-3a7299f1e477`确实请求SDK关键词；官方完整助手`a314f57e-44f3-46fe-920d-cf5b5d600627`明确拒绝、零协议块，原发现器留有原生提交/新用户/完整回复见证，可信侧栏显示no-candidate未执行。本轮失败在AI产生候选之前，没有Host或Task Run，不重放历史身份。

**根因与最小修复：** 实读项目设置的“说明”仍是763字历史能力说明，要求完整精确范围一致才产协议，且只列`OpenDesk Browser`；可信侧栏当前实际批准却是原22:04:43的`OpenDesk Browser SDK / 3`且授权有效。当前`ChatGPTConnection`源码和真实“复制项目能力说明”已正确区分Schema与批准，问题是上轮普通聊天更新未同步这个项目的持久说明。原生打开项目设置，保留旧值及SHA；确认内容仅为旧Web Flow说明、无其他用户指令后，用真实可信UI复制的1336字新说明替换旧块，逐字回读、原生“保存”、重新打开项目设置核对持久值SHA`3ba3627b8fc0f95dd1189db8867288ac692a008a06639f19c5f2655f5737bd19`。新说明允许Schema内新参数产候选等待原可信审阅，不授予权限、不改批准、不修改Task/Host。

**本轮范围与验证：** 只修当前项目设置、追加本节与项目精简证据/必要料件；浏览器源码、沙箱包、并行UI/preview、README、MCP/provenance、Cookie/ScrapyJS/云控不写。原dev54212持续监听43119/43120，沿固定dist/development和原ID；本任务未重启或构建。已回到用户原失败聊天，原生重发该条实际文本（包括用户复制后实际的双反斜杠转义形式），由官网AI生成合法新候选，再发送第二条请求，分别核对真实网页、同Run持久值、released、单次原聊天回传和AI完整续答。原始证据只留`artifacts/webflow-auto-20261103/project-fix-01a1a1e8/`。UI驱动遇到菜单被浮动工具遮挡时，截图后点实际可见区域；误点只插入了本测试可精确识别的未发送模板，已逐字核对归属后原生清除，零消息发送，不为坐标错误改产品。

| 原项目聊天操作 | 官网新candidateId | Request / Run / Result | 采集时间（北京时间） |
| --- | --- | --- | --- |
| 逐字重发实际失败输入 | `wf-59149935-bf25-479c-af08-6e3eff8452f9` | `468488b6-d6b0-4c7a-ada8-ddf31a426029` / `d118ce3d-544f-4ca2-9b9d-f24fa228a113` / `f98fdb4f-138a-4c49-8a5a-6336ac4b6254` | 2026-11-03 23:47:40 |
| 同一项目聊天发送原提示词B | `wf-2a8e4b91-60d7-43ca-aea5-0db3c4fa721e` | `0259d550-1cda-463a-9d30-52311d8663ba` / `3dc163cb-e6ef-43d5-aee6-f44ffc46fe45` / `31904475-5762-4a85-a20b-558dae9cc4a1` | 2026-11-03 23:51:08 |

两轮均无需采用/执行/再批准，自动调用原Task1.1.2。独立DOM分别记录tab759148619/759148621空首页→原SDK关键词→一次搜索→三条普通网页结果；title、URL/directUrl、summary及顺序与可信完整持久结果及原聊天data逐项相等。原UI确认同Run/Result、released、单次新增结果消息，原生展开身份确认每次候选绑定；两轮官网续答均complete且没有继续产生任务候选。这里确认桥接及这次原固定Task的真实操作，不把模型对全站排名/广告审计的保留意见偷换成独立全面验收。原先普通聊天通过的结论仅保留其原入口范围，不再覆盖本项目失败反例。

精简证据：[project-instructions-repair-20261103.json](../evidence/project-instructions-repair-20261103.json)，保留原用户消息/拒绝、项目说明前后SHA、真实保存重开回读、当前原批准、两轮完整身份及原始材料SHA。读回校验器曾把保留的隐藏历史DOM节点算成原失败轮，已按精确用户/助手消息ID核对；未修改产品或重跑Task制造通过。真实浏览器及三个可信UI输入已明确交给UI任务01a1a216，只读观察器停止，交接时空草稿/无附件/idle、无UNKNOWN。该任务后续UI/CSS/pin变化另绑候选，不提升本轮d623证据为其95+通过；本任务继续仅保存文档/证据并在main本地提交，不推远端。

### 12.11.20 任务范围授权与换关键词免重复批准（2026-11-04）

**当前操作与失败：** 用户在自动运行已开启时，请求百度搜索“时间清单 / 前三条”，候选 `wf-f99782c5-10d2-4ac7-b9d5-442303d1e499` 停在“待精确批准”。源码证实 `assertAutoGrant` 原来逐字比较包含 `query` 的完整 args，并且新批准替换旧输入；因此只对同一关键词自动运行。沿用用户已提供的真实失败，不重放该候选或自动批准本机权限。

**Owner / 类型与复用：** 仍为现有 Web Flow Combined Application。可变搜索输入策略归 `projects/webflow/src/authorization-policy.js`，存储匹配归原 `src/auto-grants.js`；可信 UI 仍由本项目两组件静态编译，最小接线只修改原 Bridge Host / Trigger Ledger / Page 提示。继续复用原 Schema 校验、Ledger、Authority、Controller 和持久结果/原聊天交付，不新增沙箱授权 API、Runner、数据库或安装器。沙箱源码、工具 JSON、Task 1.1.2 与安装身份不改；UI owner 01a1a216 的间距、40px 等宽页签和状态卡片完整保留。

**实现行为：** 可信任务审核可选择“允许更换搜索关键词”，从真实解析出的固定安装 Schema 保存 `parameterPolicy`，仅 `query` 可变；`limit` 等其余参数、精确目标和全部安装 pin 保持固定。Host 拒绝伪造/过期 Schema 和非已审阅可变字段；Ledger 在准入、预留及最终提交前核对新规则。当前待批准卡片用原候选/请求保存规则并只执行一次，随后新关键词的新候选无需重批。旧授权仍精确；“改为允许更换关键词…”只预填并展开原审核，不自行保存或启用。高级固定输入模式保留，切换授权方式使旧审核失效；完成授权后刷新父级授权摘要。原始候选/来源/安装明细折叠，普通审核先读可变字段、固定边界与本次输入。

**定向验证与证据边界：** `node --test projects/webflow/tests/auto-grants.test.mjs projects/webflow/tests/auto-host.test.mjs projects/webflow/tests/auto-settings-ui.test.mjs projects/webflow/tests/current-task.test.mjs projects/webflow/tests/reply-admission.test.mjs projects/webflow/tests/sidebar-bridge.test.mjs`：85 PASS。新增回归先在旧实现失败，修复后不同关键词经过原最终提交且重启保留同一批准；空/超长关键词、五条、缺失/多余参数、目标变化、各安装身份变化、撤权/停用、旧精确批准、伪造 Schema、原请求只消费一次及真实事件转交均已覆盖。切换原生 select 的 Linkedom 夹具先清理全部旧 selected 再选择目标，避免测试驱动产生空选择；未为驱动错误改变产品。固定构建门禁新增 `authorization-policy.js` 精确 blob，原 auto-grants/两 UI pin 同步；`node --test --test-name-pattern='Web Flow keyword policy' tests/environment/bundle-provenance.test.mjs`：1 PASS，验证合法目标、错目标、字节漂移和 symlink 拒绝。修改的 JS 语法检查及 diff 空白检查通过。

**用户要求启动与实测（2026-11-04，进行中）：** 已通过原生侧栏“调试 → 本地开发服务”实读原扩展 ID 与已连接 `97b1997586d5`，并真实看到新授权文案。可信审核一次保存可变关键词规则后，普通消息“时间清单 / 三条”生成全新候选 `wf-5f7a0bfd-015f-4d0f-a447-6cd5e1156602`，无需再次批准即产生 Run `6838d5d4-852b-46af-926e-25f581362f2f` / Result `725d296f-aee1-43e3-968d-1aad4308f9fd`；技术执行 completed、资源 released、单次原聊天交付及 AI 完整续答已核对，但旧 Task 1.1.2 的业务结果是 `stopped / E_STRICT_MODE_VIOLATION`，不能记搜索成功。已在原 Task owner 修复隐藏重复按钮，1.1.3 候选及 18 项定向检查通过；原生开发草稿同源码 SHA `14b8dd8d…` 已填写并点击到百度 `/s`，但 UI 显示已停止，仍需原持久 Run 原因对账。随后同一侧栏显示旧 ScrapyJS 1.7.4，并被“当前工具正在保存”阻止导航；已交该实际故障 owner `01a1a253-cd68-7f40-bf44-f6bce4c15691` 独立修复，本任务暂停受影响的 UI 操作、不清锁或重跑。当前真实事实及未完成步骤见 [authorization-runtime-20261104.json](../evidence/authorization-runtime-20261104.json)。新页签产物 `5e9966bf46e8` 已磁盘发布，最终两关键词与独立整体评分仍未完成，不继承旧组件 99 分。

**新 owner 原 Run 对账与最小修复（2026-11-04）：** 本任务已接管 WebFlow，沿新普通窗口 `759148633` 的真实“开发 → 运行结果 → 运行记录与技术信息 → 刷新运行历史 → 完整历史与版本身份”只读取得完整 AX Value。原 `14b8dd8d…` Run 为 `cc354f76-bfd0-41c2-8d79-d1942ece6bee` / Result `e9bf334d-1792-4fdf-a73c-ffd7680f5c95`，目标仍是原窗口 `759148456` 的百度首页 / tab `759148631`，终态 `stopped / E_TIMEOUT: Controller fenced`、`workerRetired:true / released`，没有业务结果；未补跑、未操作原未知 AI 文档。原草稿入口固定 30000ms，Task manifest 为 60000ms，不能用页面已搜索代替验证。当前仅在原 Task 业务源码内将独立只读字段分组并发以缩短提取耗时，动作保持顺序、未知点击不重放。预期写入：`examples/tasks/baidu-search-top3.js`、同目录唯一 `baidu.search.top3.v1.opendesk-task.json`、`tests/environment/baidu-search-top3-r1.test.mjs`（已有 owner，必要回归）、WebFlow 原适配器中相应版本 pin、候选/正式工具包及本项目原 README/执行计划/证据；不改 Framework/SDK/Authority。浏览器短时已明确交给 ScrapyJS owner 仅验证其返回行为，本任务此时只做本地 Task 工作；原 writer54212 保持，相关完整原始记录在既有 artifacts 目录。

**已证明的通用开发入口缺口与当前范围：** `docs/api/controller.zh-CN.md` 已公开 1–120 秒运行期限、Task 1.1.3 固定 60 秒；`src/ui/controller-draft-run.js` 的唯一草稿入口却固定 `Date.now()+30000` 且无 UI 选择，造成同源码 `cc354f76…` 与 `986b2ce4…` 在验证阶段到期。原生只读测得每读取约 0.4–0.7 秒、六项并发约 3 秒，原只读链串行处理；在业务目录分组 Promise 无法消除期限差。改用公开 `$$eval` 的另一次有意验证返回 `E_USER_SCRIPTS_UNAVAILABLE`（Run `48de3d90…` / released），会新增原 ISOLATED Task 不需要的环境条件，已将本轮这些尝试保存到 artifacts 并仅撤回自己的源码/包/pin/夹具改动，恢复原 `14b8dd8d…`。因此由平台 Runtime Skill 最小开放现有草稿 deadline 参数：`src/ui/controller-draft-run.js`、`src/ui/develop-fields.js`、`src/ui/react/tabs/develop-execution.tsx`、`src/ui/script-editor.js`、已有 `tests/environment/sidebar-draft-runhost.test.mjs`、`docs/api/controller.zh-CN.md`；默认仍 30 秒，只允许合法 1–120 秒，可信点击内冻结，准备中变更拒绝旧启动。全体长时 Controller 草稿均可复用，不新增 API/Registry/Host/Authority，不改 manifest/权限/执行世界/Stop/未知围栏；已安装 Task 仍受其原 manifest 期限约束。复用原 dev writer 发布并定向验证，未经同候选 Chrome 证据不记通过。


**当前候选原生进展（2026-11-04 02:10）：** 原 writer 已发布并真实侧栏连接 `e694cd406fc4…`；四个草稿期限相关 source map 正文与当前源码逐字一致。原 `14b8dd8d…` 在可信 UI 选择 60 秒后，Run `898172bf-3dc6-4d93-a38c-3cab0900ccf5` / Result `e9e3c5d3-039a-41e5-aad2-dbb1b32cf9a2` 实际填写、点击一次、读三条，`success/count3/completed/workerRetired:true/released`，三条标题/URL 与独立页面观察一致。沿“我的 → 添加任务 → 浏览任务目录”导入 1.1.3，用该原 Run 核对证据、设为本地可用并安装；随后原打包器候选→36 项相关应用检查→晋升→check-project，正式工具 0.3.9 SHA `6dbc185f…` 已通过安装器原位更新（权限未变化、保留数据）。新 Task 安装身份的关键词规则原生重新审阅一次并保存有效，旧身份先真实显示需重批。第一条普通聊天“OpenDesk Browser SDK”由 AI 新建候选 `wf-5876ac36…`，未经第二次批准即产生 Run `e7ec7825-f7e6-47d5-819e-50aa572cda1e` / Result `b3c39290-59f7-4449-aa15-1e3ca4993980`，原聊天一次回传 `success/count3`，AI 后续回复已完整且位于本次结果用户消息之后。原持久 retirement 和第二词仍未完成。约 02:05 出现窗口移位、Cookie Editor 界面/授权提示及外部 Cookie-Editor 弹窗，已只暂停 Chrome 输入并向活跃 Cookie owner `01a1a295-afc1-73c3-aae0-44308af99dc3` 协调焦点；不将此状态当作 WebFlow 新需求，不批准 Cookie 权限，不清锁、不重载、不重放成功 Run。

**连续第二条的真实阻塞与宿主路由修复（2026-11-04）：** 原 A Run 已完整对账 completed / workerRetired / released，三条内容逐一匹配 DOM，原聊天唯一结果消息与其后的完整 AI 回复均已核对。第二条普通“时间清单”真实发送产生 `wf-0d6e3c42-71f8-4cb6-9e5a-2a4602dcf95b`，网页发现记录经过 native-submission-witnessed → unique-complete-reply-observed，但没有新的 Run，当前任务仍指向 A。原生字段可编辑、执行不可用，结合 Page guard，旧请求已 attempted 且未 settled；没有重放 B。A 持久 run.identity.hostInstanceId 为 `635e8084…`，本窗口观察过 `0f5c1f8f…` 与 `3ad5b358…`；现有固定 runtime 广播只筛同 window，准备回执与 execute 未绑定具体 Host，多接收者可出现一方先拒绝、另一方真正运行并回传，导致网页未拿到正确 execute 终态。新增测试已证实 adopted candidate 的 execute 缺少准备方 Host 定位。该缺口无法由沙箱/Task 业务修补，跨所有已安装任务通用；最小平台适配范围为 `src/native-agent/chatgpt-fixed-bridge-host.js`、同目录 `chatgpt-fixed-bridge-page.js`、原 `src/ui/tool-shell.js` Listener、`projects/webflow/tests/sidebar-bridge.test.mjs` 与 `auto-host.test.mjs`，由当前 Runtime owner 处理。仅增加真实响应 Host 的路由定位并剥离后再进原业务协议；不作为授权，不改变 AI 五字段、Sender/窗口/文档/安装/撤权/UNKNOWN 门禁，不建第二 Registry/Host。旧 Host 失联继续拒绝，不转发到另一 Host 执行。Root UI 输入异常已与 Cookie owner 做资源协调，其明确零原生手势，后续只做其源码；外部 Cookie 弹窗已安全关闭、未读取或批准其数据，回到扩展列表后正常导航可用。本任务不接管 Cookie 业务。

**当前收尾与环境阻塞（2026-11-04）：** 新路由已按独立评审补齐：先通过原只读 list-tasks 选择可见且真实的同窗口 Side Panel，再定向执行准备/授权/准入等操作；非目标 Host 同步忽略且不抢答，私有 hint 在进原业务协议前剥离。具体请求固定原 owner，隐藏不换 owner；progress/deliver 同时核对真实 sender URL 与 message 中的 Host 定位，回执错配/失联保留 UNKNOWN，不清 settled 围栏。原请求回执未知时的新消息获得明确未执行说明，旧 B 候选不重放。当前相关协议检查106 PASS；扩大读取类旧夹具后129项中128 PASS，单项 Legacy BAIDU_TASK_VERSION 固定1.0.0对当前包1.1.3的旧断言为本轮前已存在差异、未改旧产品常量；9项相关 shell 生命周期PASS，2项原 one-shot preview 夹具不适配现订阅入口而延期，未修改预览产品。旧 fixture 补 MyAgent 连接 stub、当前路由 envelope 的宿主元数据及双向 sender 负例，不用这些驱动改产品。

**上次交接的环境状态（本轮恢复见下文）：** 原 writer54212 已实读退出，43119 无监听，旧锁原样保留，当时是旧 e694 静态开发产物（serve断开），不是新路由已部署。固定源码/pin owner `01a1a295…` 已明确完成本轮来源审查并宣告稳定；其未恢复服务，本任务也遵守交接“原writer勿重启”，未清锁、未启动第二writer、未重载扩展或旧未知文档。唯一下一条未完成操作为：在明确允许恢复后，通过原 npm run dev 与同一 dist/development/扩展ID恢复持续开发；核对新fingerprint、SourceMap与连接后，保留原A/B事实，对已明确无新Run的B不补跑，以新普通需求产生新candidate，完成新路由同候选的两个不同关键词、同Run持久结果/单次原聊天/AI续答及独立整体≥95。production、全矩阵、MCP继续延期。当前get_goal实读null；不创建新总goal或伪报旧目标完成。

**用户授权恢复后的续跑（2026-11-04，owner 01a1a53a）：** 用户明确允许原 `npm run dev` 恢复，并要求设置合适目标；目标已创建且 active。固定 main@1a8c4b9ff、原目录/扩展 ID 下，由原开发锁正常恢复唯一 writer49560，没有手改旧锁。首次编译 183 秒，磁盘 / SourceMap / 真实侧栏一致为 `321cf9f4ea148ed7b876df1eae08954dc2102b39af0de8f6712fa73214399300`，服务已连接。旧 637 聊天文档持续 loading 且保留旧监听器 DOM；新候选 `wf-9c2f4a61…` 未观察到新 Run。没有为驱动 / 旧 DOM 修改产品；同一原聊天在新普通 tab759148642 正常加载并建立新发现基线，旧候选不重放。未手动操作、重载或清锁原 ScrapyJS unknown 窗口。

正常新需求 C `wf-3e7b6a80…` / Request `7fc2b878…` / Run `34e46e3b-eb50-46b7-8e14-677327999855` / Result `6334e52b-c684-45b2-92b8-4d4d1acdf72c` 自动成功，三条 title / URL / directUrl / summary 与独立 DOM 逐项一致，原聊天数据与完整持久值相等，Worker retired / released，结果用户消息 `e08e68b4…` 唯一且 AI 续答 complete。随后由正常 sidepanel.html 入口生成第二真实 Host `a5a71735…` / tab759148646，保留在同窗口后台。正常换词 D `wf-2f1c890a…` 实际启动 Run `9c700548-9a5e-4951-9c11-89e98869b1d2` / Result `009404cc…`，C/D 均由正确原 Host `5f7fcf91…` 拥有；D 已填写、点击并展示搜索结果，但持久终态是 `stopped / E_TIMEOUT: Controller fenced`、retired / released，不能记三条业务成功或补发。新路由连续派发已得到原生证据，完整双词闭环仍未通过。

**最小任务期限修复：** 原 Task 清单 60 秒不足以稳定容纳真实受控读取。候选 `baidu.search.top3@1.1.4` 只将 manifest 期限改为既有公开上限 120000ms，源码 SHA 仍 `14b8dd8d…`、网站 / 权限 / 参数不变，manifestHash `3d86dfa83de51535fef2f7a5d7ac81ec0d6905273191d1785e68881a28212bac`；不改 Framework 或放宽 UNKNOWN。WebFlow 两处委托 pin 同步，应用 0.3.10。原开发编辑器经原生复制逐字核对源码、输入固定参数并选择 120 秒后，有意新 Run `56321c09-4c89-46aa-b95d-145e7247ab1c` / Result `6ffbd5d5-2fbb-4924-8c0d-19b7e03367d2` 从百度首页完成一次搜索，持久 `success/count3`、workerRetired / released。AX 编辑器虚拟文本不完整不作为源码变化；完整剪贴板 SHA 保存在原始料件。Task18 / WebFlow36 相关检查 PASS；原应用打包器 candidate → promote-from → check-project，唯一正式 0.3.10 SHA `01433fbaae1f728d6d49ba0b60f45f25a9ac4d94b38f65e6973aa33d65d36d7b`。独立只读评审 Lagrange `01a1a56f…` 未发现 P0/P1、身份准入或期限绕过；尚未评分。

**当前准确断点与工具边界：** Task 1.1.4 已通过真实文件选择器导入目录并选中，状态仍待验证；展开“开发者：核对证据与设为本地可用”后，验证输入仍为空，没有误把其他 Run 验证或设为可用。原目录中已安装版本仍 1.1.3，应用已安装版本仍 0.3.9。随后尝试以 Browser Use 连接精确扩展页被 URL 安全策略拒绝；返回明确禁止其他控制方式达成同一被阻止操作。本任务立即停止受影响的浏览器控制并 finalize，未绕过。该阻断不来自此前已解除的“勿重启”限制。原 dev writer 保持；本地修复、包和记录继续安全保存，目标不伪报 complete / blocked。

下一条实际操作为用户在当前本地任务目录填入原 Run `56321c09-4c89-46aa-b95d-145e7247ab1c`，核对证据 → 设为本地可用 → 安装确定版本 1.1.4；再由原扩展安装器原位更新正式 WebFlow 0.3.10，对新安装身份原生重审关键词规则一次。此后两条全新普通需求、新 candidate / Run，核对各自真实 DOM、同 Run 持久结果 / retired / released、单次原聊天和 AI 完整续答，最后独立整体 ≥95。普通聊天的新需求不能重放 C/D；旧失败、未测和旧组件分数边界继续保留。production、全矩阵、MCP 延期。当前整体 NOT_SCORED，不能把 120 秒草稿成功当作安装后通过。

**独立代码评审：** 只读 reviewer `01a1a22d-9e58-7ad0-8832-3b70c8ff014e` 未发现严重或重要问题，确认旧精确授权、唯一可变字段、Host 来源 Schema、固定目标/参数/七项安装身份、撤权及原候选单次执行边界；没有操作浏览器或重跑测试。此结论只属于本轮源码审查，不等于 UI 评分或原生执行通过。

**持续开发磁盘发布（2026-11-04）：** 原 writer 自然发布 revision `97b1997586d557a7e70050343622688a63691822ec5a6de085f7d6c59dde612f`；UI owner 提供 `artifacts/webflow-runtime-spacing/published-build.json`，本任务再只读核对实际 `development-update.json`。`ui/tool-shell.js` SHA-256 为 `813fb7b18c64b30e67bf35d3b515e67a947ba56d63f4ffe70e8c7f2cc7b96846`，Bridge 为 `e7381e457c0969cea80b8e062db0b2a76b45bd0bf057510b2886a27c3e8e7b50`，SW 为 `5da28bab86305a9480f2e122eba40939e8ec5f6a3460e01728024aa372a95b4c`；均与发布清单一致。进一步对三份 source map 的 10 项相关 `sourcesContent` 逐字比较当前稳定源码：三可信组件、两处 policy/auto-grants 消费、Host、Ledger 与 Page 均一致，确认本轮授权源码已进入对应磁盘产物。此项只标 **DISK_PUBLICATION_PASS**；没有据此推断已加载的侧栏、客户端连接、用户授权或真实任务执行。

**运行资源与下一步：** 唯一 dev writer54212 及 `dist/development` 由原 owner/UI owner 协调，本任务没有新建/触发构建、touch 配置或停止服务。源码冻结后已通知 UI owner 重新读取当前 pin；实际连接与新可信 Side Panel 生效不能仅凭磁盘产物宣称通过。本任务只读浏览器检查遇到页面读取超时及 Chrome 内部页不可 claim，已 finalize；未读取浏览器存储、修改项目说明、扩大本机批准或运行任务。新的 Chrome 原生参数授权及不同关键词实际搜索仍为 **NOT_TESTED**，旧固定输入/布局截图不继承为本轮证据。下一用户操作是新可信界面中一次审阅可变关键词规则；若原候选已过期则保留原结果未知/取消边界，由后续全新需求产生新候选，不重放历史身份。production、完整矩阵、评分与 MCP 继续延期。


### 12.11.21 运行面板间距与等宽页签（2026-11-03）

用户当前要求优化「扩展 → Web Flow → 运行与授权」间距与一行小按钮并做 95+ 专家复核。真实 owner 为本项目已固定编译的 trusted/AutoSettings.tsx、CurrentTask.tsx、RuntimePanel.tsx；复用原 Button、Switch、Sheet、Tokens、唯一可信 Root 与完整宿主夹具，普通沙箱应用与公共 Host/SDK 不改。先恢复用户的历史未见证回复场景，修 16px gutter、独立开关状态组、40px 等宽页签、同行任务状态 / 刷新、长地址与状态阅读区，以及短字段 / 授权动作的对应关系。保护原查询、Stop、草稿、真实手势、来源、身份、撤权和 UNKNOWN 不重放。

本轮布局源码已由用户另行 Git 同步任务在 0561820a3 保存并合入 main（63090e6ee）；现有两份组件测试 23/23 PASS。冻结布局在真实 Chromium 完整宿主夹具中的方向键 / Home / End / Escape、焦点归还、跨 Tab / 开合后的 URL 与中文 JSON 草稿、审核 Tab / Shift+Tab 及无横向溢出有同候选图证；只准备审核，未批准或执行真实任务。独立 AI 专家 Herschel 对该冻结候选评 99/100，唯一扣 1 为首末控件双向焦点循环缺实测读回，不是已发现产品故障。详见[UI 评审第 15 节](webflow-v0.3-ui-ux-review.zh-CN.md#15-运行面板间距与等宽导航2026-11-03)与[精简证据](../evidence/ui-runtime-spacing-20261103.json)。

后续 12.11.20 参数授权业务在同两组件继续修改，布局保留但不继承本分数；新业务由原 owner 独立验证。writer 54212 继续负责 dist/development；原配置代曾因并行源 / pin 改变而保守拒绝，稳定新输入在精确准入检查通过后仅走原配置重读，未停服务、新建 writer、换扩展路径或放宽保护。真实 Side Panel 新混合候选、安装 / Native / production 及产品综合评分仍 NOT_TESTED，旧 d623 不提升为本轮原生通过。收尾时原 writer 已成功发布 revision `97b1997586d557a7e70050343622688a63691822ec5a6de085f7d6c59dde612f`（236s）；tool-shell / Bridge 实际 SHA 与发布清单一致，source map 三份可信组件正文逐字匹配稳定源码。构建 / 发布 PASS；实际 Chrome 已加载 / 开发客户端连接与新混合侧栏仍 NOT_TESTED。下一条尚未见证操作为真实侧栏应用该候选；新授权范围审阅 / 官网实跑归参数授权任务，不为此重复触发或升级旧 grant。临时对照 Browser 已 finalize，Chrome 焦点已释放；历史预览、并行文档和源改动全部保留。


**2026-11-04 页签风格后续：** 运行管理页签已复用主导航外观：公共 `od-button--tab`、选中强调文字与 2px 下划线、透明底、等宽 40px。仅两处展示 hunk 及 AutoSettings 精确 pin 改变，原回调、权限与草稿保留。既有 UI 检查 25/25 PASS，真实 Chromium 组件的键盘与草稿读回通过；独立 AI 新评 99/100 仅覆盖本轮 tabs。源码 blob `863e81bfc3dc193bf4cdc396af1f66ef97b247e5` 已包含在原 writer 发布的 `5e9966bf46e8527b6985246dd0e0ae1d74746ef9f677a3678a1ac6c82282ce0d`，映射与实际文件 SHA 已核对。真实侧栏新样式应用仍 NOT_TESTED。详见 UI 15.1 及原证据的 tabsStyleUpdate20261104；Browser 已 finalize，原生 Task 1.1.3 与两关键词验证继续由原 owner 负责。

### 12.12 通用网页适配 V1.1（2026-11-03，实施中）

**用户目标：** 经授权的网站以统一入口提出网页任务，识别已安装脚本，经原 Authority/Controller/RunHost 执行并持久化 Run/Result，安全交付和对账；ChatGPT 是首个案例，普通网站和其他 AI 站点不得各自复制运行器、授权、数据库或调度器。当前不得把下列组件阶段当成整个目标完成。

**现状和 owner：** `manifest.json` 在 `chatgpt.com` 顶层 ISOLATED 注入固定入口；`src/native-agent/chatgpt-{fixed-bridge-page,bridge-site,task-discovery}.js` 负责页面观察和聊天 DOM，`chatgpt-fixed-bridge-host.js` 在可信 Side Panel 核验文档、安装及结果并调用原 RunHost，`chatgpt-bridge-trigger-gate.js` 位于 SW 维护授权和去重，`src/platform/host/` 保留原 Authority 和持久运行。`src/cloud-control/runner-lifecycle.js` 管理原 offscreen 文档，但创建条件是云控或待处理 App Service，不自动接管网页任务。当前 Side Panel 自有 RunHost 在 `pagehide` 处置；SW 重启可能将未结任务标为 `paused_unknown`，不会恢复 JS 执行栈。保留原 Key、五字段协议、Task 安装身份和聊天回传，不把历史原生证据当成本次候选证据。

**架构结论：选择 C，Profile 是受限路由数据。** B 在站点数量很少时更简单，但站点仅改变精确 origin 时仍要改注册代码；C 允许共享固定 Generic Adapter，以受校验数据表达这种差异，同时仍需要审计过的站点适配代码。只有 Generic 的 A 无法证明 AI 页面的新用户轮次、完整回复、唯一身份和原聊天回传。三者相同的原 Authority、安装、Runner、Controller 和持久存储不另建。配置不允许远程可执行代码或权限字段，且不是授权凭证。

| 维度 | A 全 Generic | B 共享 Runtime + 专用 Adapter | C 再加受限 Profile |
|---|---|---|---|
| 新站接入成本 | 标准事件低；特殊站难 | 每个特殊站需代码 | 标准站配置低；特殊站仍需代码 |
| 代码复用 | 高，但泛化容易不正确 | 公共流程复用、站点逻辑独立 | 同 B，站点匹配数据可复用 |
| 兼容性 | 对 AI 页面完成/发送语义不足 | 可针对真实差异 | 同 B，不承诺配置覆盖任意页面 |
| 安全 | 泛解析扩大误触发风险 | 可逐站审计 | 配置需封闭校验且不授权；否则多一条攻击面 |
| 权限 | 仍需原 Authority | 原 Authority | 原 Authority；Profile 不扩大权限 |
| 性能 | 可集中监听，但全站注入代价高 | 按站点触发 | 精确匹配可限制触发；尚无实测 |
| MV3 | 固定入口可行 | 静态审计代码可行 | 配置仅数据；动态注册与撤权仍需实现 |
| 维护 | 特例最终集中 | 每站代码可能增多 | 简单站降低重复，增加配置版本及冲突管理成本 |
| 开发者体验 | 标准协议最少步骤 | 必须理解站点 adapter | 标准站填写受限配置；无须复制监听器 |
| 长期扩展 | 受单一协议限制 | 能容纳特殊站 | 同 B，另可配置复用；必须保持边界 |

**创建和管理规则：** 标准事件使用 Generic；仅 origin 不同时新增精确 Profile；必须观察特定 DOM、消息或交互时才创建受审固定 DOM/Protocol/Site Adapter；特殊权限走原独立审阅。每个 Profile/Adapter 均有独立版本；不支持的版本、冲突或失效时拒绝选择。安装和升级必须验证可信代码及配置来源、精确范围、冲突和用户原授权；撤权阻止未来准入，并对在途效果保留 UNKNOWN，不能声称撤销已发生的外部操作。多站可共享一个 Generic；同一 origin 出现多个启用 Profile 当前直接拒绝，而非以顺序取第一个。Profile、Adapter、Task Script、用户权限是四种对象：分别描述路由、实现观察、提供受控任务源码、批准能力和范围。

**本次落地的文件和合同：**

- `src/page-events/site-profiles.js`：严格字段 `{id,version,origin,adapter,adapterVersion,protocols,enabled}`，HTTP(S) 规范精确 origin、已知 adapter/协议、独立版本、重复 ID/启用 origin 拒绝；冻结选择结果。当前注册仅进程内静态数据，没有安装、升级、持久注册、撤权同步或动态 JSON 装载。
- `src/page-events/content-runtime.js`：顶层文档选择、固定 adapter 表及版本核对，不进行权限判定或执行；`chatgpt-runtime.js` 和 `src/entrypoints/chatgpt-fixed-bridge.js` 把原 ChatGPT 初始化接到该选择器。ChatGPT 的协议列表目前是静态描述，原 Bridge 仍使用原有独立协议校验，不能把修改列表误作运行时权限或协议开关。
- `src/page-events/generic-task-adapter.js`：监听 `opendesk:task-intent` 的字符串，复用原 `webflow.task.intent.v1` 严格五字段解析，输出不可信候选且支持 dispose。测试中的多站调用了真实 Generic 组件，但没有生产入口或后台消息链；网页可伪造该事件，绝不能把事件当提交见证或授权。重复候选必须最终由 Authority/原账本防重放。
- `tests/environment/{site-profiles,site-runtime,chatgpt-site-runtime,generic-task-adapter}.test.mjs` 覆盖相似域名、冲突、非规范配置、版本、顶层、共享组件和无效事件。`chatgpt-fixed-bridge-r12.test.mjs` 中两处旧 `runtime.getURL` stub 修正为包含传入路径，以匹配当前 Side Panel sender 合同；生产校验未变。

**阶段状态：** P0 已梳理原边界；P1/P2 为 `SOURCE_IMPLEMENTED / COMPONENT_TESTED` 的初始路由、Profile 与 Generic 候选组件，尚无可安装站点注册或普通网站端到端；P3 Background 通用入口、P4 受信来源到原 Authority/RunHost 的接线、P5 ChatGPT 专用逻辑完整收敛、P6 第二 AI、P7 普通网站实际接入、P8 关闭面板/Worker 重启/撤权/UNKNOWN 的同候选原生验证均为 `NOT_TESTED` 或未实现。不得将静态选择器、历史 ChatGPT 原生结果或 Node 测试写成 `CHROME_NATIVE_VERIFIED` / `PRODUCT_DONE`。

**下一条工程任务：** 在原触发账本与 Authority 上设计并实现一个受信后台候选入口，浏览器实际 sender 的 extension/tab/frame/document/origin 必须独立重读并绑定已审 Profile、当前站点权限、用户批准与固定安装身份；保留原防重放及最终提交围栏。先完成原 ChatGPT 行为兼容，再以普通网站最小事件验证；不要直接放宽原 `officialURL` 或把网页事件送进 `host.start`。Side Panel 解耦需在新任务准入前选择原 offscreen host 并证明生命周期，不能迁移或重跑在途 Controller。

**Profile 示例（现阶段仅演示数据，不代表网站已注册或获批）：**

```json
{
  "id": "example",
  "version": "1.0.0",
  "origin": "https://example.com",
  "adapter": "generic",
  "adapterVersion": "1.0.0",
  "protocols": ["webflow.task.intent.v1"],
  "enabled": true
}
```

这是当前代码接受的闭合字段，不包含权限、动态 JS 地址或 CSS selector；`origin` 必须是规范化精确来源。产品化注册还需要可信配置来源、持久化、审阅、原生站点权限、版本升级、失效和撤权对账；当前代码不提供这些管理能力。后续如须在同一 origin 按路径选择多个 Profile，必须先实现明确的路由交集与冲突检测，不能靠注册顺序覆盖当前的拒绝语义。

**尚不能直接接入后台的具体原因：** 既有 `normalizeAutoScope` 绑定任务、参数、目标及安装快照，但该自动批准数据本身不包含来源站点；当前安全性依赖原 ChatGPT Host/gate 的浏览器来源和会话校验。把其 `officialURL` 放宽到其他网站会把已有批准静默扩展到新来源。必须先通过原 Authority 扩展并审阅来源范围、身份与撤权语义，再考虑数据迁移及同一旧批准的兼容；不把这项未完成当成用户已批准跨站。原 `runner.js` 只取云控和 App Service 请求，也不能假设普通网页任务能使用它。通用站点事件的发送者是网页脚本，严格 JSON 和 listener 唯一性均不证明用户手势或授权。

**书面审议与当前证据：** [60 项架构与反方审议](site-adapter-review-v1.1.zh-CN.md) 由三名独立 AI 子代理分别完成；这是 60 条有正反意见和证据的书面分析，不是 60 次实际会议。审议中发现的 `null` origin、稀疏协议列表及同实例重复监听已补行为测试并修复；监听器的 WeakSet 只对同一 JS 模块实例生效，不能代替跨实例持久防重放。ChatGPT 的 Profile 协议字段仍是静态描述，动态协议缩限尚未实现；BFCache 恢复也未接未来动态停用策略。全量产品、第二 AI、原生跨世界事件和生命周期验收仍未完成。

**本轮独立 AI 评审评分（非正式验收）：** 以下评分由十个彼此独立的 AI 子代理分别给出，都是当前阶段的主观判断，不代表十名人类专家；各人侧重的完成度和专业维度不同，不能代替统一量表的正式评审。评分发生在下列 CFT 组件夹具验证之前，故未将该新证据计入。

| 独立评审侧重 | 分数 | 主要扣分依据 |
|---|---:|---|
| 适配架构与可维护性 | 62 | 后台接线、注册和多站闭环缺失 |
| MV3 安全与权限 | 65 | 通用来源、撤权与浏览器验证缺失 |
| 运行可靠性与生命周期 | 55 | 网页任务尚未接入 offscreen；重启为 UNKNOWN |
| 扩展构建与 MV3 | 35 | 仅 ChatGPT 正式入口，缺少产品级多站接线 |
| 多站适配与抽象 | 35 | Generic 没有生产消费者及安全执行链 |
| 测试与验收证据 | 30 | 同候选真实产品端到端和生命周期缺失 |
| Content Script 与网页事件 | 35 | 跨站来源尚未接 Authority 和防重放 |
| 权限隔离与重复执行 | 35 | 来源绑定授权、持久注册及撤权未完成 |
| 产品与开发者体验 | 30 | 无法安装管理普通站 Profile 或完成任务交付 |
| 长期扩展与改造风险 | 28 | 扩展管理、第二站及原生闭环均未完成 |

十个有效独立意见的算术平均值是 **41/100**。这只是阶段性主观估分，不是产品正式评审，也未达到 95 分；尤其不能用它替代后续实际实施和 Chrome 原生验证。

**补充同轮验证：** `node projects/webflow/tests/generic-adapter-isolated-chromium.mjs` 使用独立临时 Chrome for Testing 配置与最小 MV3 测试扩展，实际观察网页 MAIN 的一次事件由 ISOLATED 中的 Generic Adapter 解析为一次候选（PASS）。该 fixture 并未加载 OpenDesk 正式扩展，也未运行后台、Authority、Task 或结果交付，因此仅为 **Generic 组件跨世界 Chrome 验证**，不构成 `CHROME_NATIVE_VERIFIED` 的产品闭环证据。测试结束清理自建临时 Profile，未切换日常 Chrome 扩展。`projects/webflow/tests/auto-grants.test.mjs` 新增原 ChatGPT 持续批准不能用于 Gemini 或伪造域名的拒绝检查，不改变生产准入。

本轮最终定向回归：`site-profiles`、`site-runtime`、`chatgpt-site-runtime`、`generic-task-adapter`、`chatgpt-task-discovery-p0`、`chatgpt-independent-task-intent`、`chatgpt-fixed-bridge-r12`、`reply-admission` 和 `auto-grants` 共 **175 PASS / 0 FAIL**；新入口另经 Vite 内存 IIFE 编译通过（122,822 字节，未写入构建目录），JS 语法与 `git diff --check` 通过。该内存编译不是 WXT 正式包构建；受影响产品原生链及 production 仍为 `NOT_TESTED`。原开发 watcher 保持运行，未新增 writer、修改日常扩展路径或提交。

### 12.13 持续目标与关键测试条件（2026-11-03）

用户明确要求“直接设置目标，和关键测试条件。完善对应逻辑”。已建立本对话原生持续目标，状态 `active`；目标是统一网页运行时、声明式网站注册和原有安全执行链的真实多站闭环，不以组件或评分替代产品结果。继续在现有 `main` 上工作，保留并行文件与持续开发服务。

| 门禁 | 必须证明的行为 | 当前证据与下一步 |
|---|---|---|
| K01 来源绑定 | 旧批准只对应 ChatGPT；新的精确来源批准不能借给其他站；最终提交再次用浏览器来源核验 | 原 `auto-grants`、原 ledger 已实现并通过组件测试；五字段协议、Task/安装身份及旧持久 Key 不变 |
| K02 Profile/Adapter | 精确 origin 选唯一已知版本；只增加 Profile 即可让普通站复用 Generic；不匹配/停用/版本漂移拒绝 | 动态注册与撤权对账已接 SW，真实 Chromium 组件确认注册；产品批准/升级全链待测 |
| K03 不可信事件 | 假 sender、iframe、伪域名、缺原生权限、未知安装或参数变化不能执行 | 通用后台逐次核对真实 sender/frame/document/权限；原 Authority 提交核验保留，组件拒绝测试通过 |
| K04 幂等与 UNKNOWN | 重复事件、丢失 ACK、Worker 重建不重复副作用；已消费/未知候选只查询对账 | 复用原 ledger，消费先持久化、Host 文档固定、丢失回执不再领取；Worker 重建组件通过 |
| K05 撤权 | 关闭、撤任务、Chrome 站点撤权、导航及提交期间撤权均阻止后续准入和结果交付 | 原提交栅栏保留；新增最后异步核验期间撤销/替换批准的同步围栏，结果发送为零的回归通过 |
| K06 宿主独立 | 关闭 Side Panel 后已准入任务继续在同一 Offscreen RunHost；浏览器恢复读取同一 Run/Result | 通用请求已接原 Offscreen 循环和生命周期；组件验证忙槽保留、消费后保留及关闭重查；产品原生待测。ChatGPT 仍为原侧栏宿主 |
| K07 三类网站 | ChatGPT 无退化；第二 AI 通过少量专用适配；普通站不创建专用 JS | 原 ChatGPT 定向回归；Generic 原生组件链通过。第二 AI 专用 Adapter 未实现，三站产品闭环 NOT_TESTED |
| K08 结果与恢复 | 持久 Run/Result 与交付状态分开，原文档失效/交付 ACK 未知不重复发送；重启先对账 | 从原 Authority 快照验证同 Run/Result/安装 pin，同一原文档交付一次；未知回执、并发结算及新文档查询拒绝组件通过；产品原生待测 |

证据等级只使用 `SOURCE_IMPLEMENTED`、`COMPONENT_TESTED`、`CHROME_NATIVE_VERIFIED`、`PRODUCT_DONE`、`BLOCKED`、`NOT_TESTED`。Chrome 组件试验单独写明范围；未加载本次 OpenDesk 候选并跑通真实任务，不标记产品 `CHROME_NATIVE_VERIFIED`。尚未达到这些门禁时不把原生持续目标标为完成。

### 12.14 关键逻辑实施与本轮证据（续 12.13）

12.12 是首次组件阶段快照；其“未接后台/无注册管理”的判断已由本节的实际接线更新，历史评分保留原时点，不能直接算作本轮最终评分。

**用户新增能力：** 可信设置中的“来源网站地址”可以审阅普通网站的精确来源、已有 Task、参数、目标和安装快照。真实批准动作先申请 Chrome 网站权限，再以预期旧配置比较的方式登记通用 Profile，最后保存原持续批准。多个站点共享一个固定 Generic Adapter；每个 Task 当前只有一个来源批准，新批准替换原范围。旧批准没有来源字段时仍只允许 ChatGPT。拒绝权限不登记、不批准；仅登记 Profile 不执行任务。新登记只影响后续页面加载，已打开来源页面需要重新进入才能加载监听器。

**实际文件与执行映射：**

| 位置 | 本轮实施及原设施复用 |
|---|---|
| `src/page-events/site-profiles.js`、`site-catalog.js`、`content-runtime.js` | 唯一受限 Profile/版本目录与 Runtime 选择；无任务授权或执行能力。动态目录当前仅编译 `generic@1.0.0` |
| `src/page-events/generic-task-adapter.js`、`content-bridge.js`、`web-task-contract.js` | 标准五字段事件解析、页面回执/只读查询、同文档结果接收；数据 JSON 有界，BFCache 恢复重新取配置 |
| `src/page-events/chatgpt-runtime.js`、`src/entrypoints/chatgpt-fixed-bridge.js` | 固定 ChatGPT Profile 包装原页面桥；DOM/完整回复/发送逻辑仍在原 `src/native-agent/chatgpt-*`，不进入通用 Runtime |
| `src/page-events/content-script-registration.js`、`src/entrypoints/web-task-content.js`、`scripts/build-contract.mjs` | 一个固定打包内容入口，MV3 顶层 ISOLATED 动态注册；身份包含 Profile/Adapter 版本及协议；先撤旧再登记。Chrome 模式覆盖同主机所有端口，Runtime/Ingress 继续核对精确端口 |
| `src/page-events/web-task-ingress.js`、`src/sw.js` | 原 SW 的真实网页 sender/document/权限、Profile CAS 管理、领取/查询/结果交付；无新 Run 数据库。新配置 Key 只存路由数据 |
| `projects/webflow/src/auto-grants.js`、`src/native-agent/chatgpt-bridge-trigger-gate.js` | 原来源绑定批准、持久请求/消费/防重放账本、最终 Authority 提交栅栏；旧持久 Key、Task/安装身份和五字段协议保留 |
| `src/cloud-control/runner.js`、`runner-lifecycle.js`、`src/entrypoints/cloud-runner.js` | 原 Offscreen 循环新增网页来源，复用同一 RunHost/Controller/准入锁/执行槽；消费后不转移到新 Host，不再建调度器 |
| `src/native-agent/chatgpt-fixed-bridge-host.js`、`projects/webflow/trusted/AutoSettings.tsx` | 原可信审阅入口增加来源范围；审核对象冻结，权限来源来自内部快照；任务目录、参数 Schema、安装身份、权限及结果校验继续使用原逻辑 |
| `scripts/bundle-provenance.mjs` | 仅更新独立复核过的两个 Web Flow 源码 blob；不放宽可信来源门禁、不允许工具 JSON 替换代码 |

不按候选目录大搬迁；公共代码集中于已实际消费的 `src/page-events/`，后台、执行和站点业务留上述原 owner。无 `src/execution/`、第二 Host/Authority/Controller 或空 Gemini/Claude 目录。

| 阶段 | 用户现在得到什么；解决什么；尚缺什么 |
|---|---|
| P0 | 已梳理并保持 ChatGPT 页面/可信宿主边界；避免 DOM 混入公共层；未迁移原侧栏执行 owner |
| P1 | Registry/Generic 可共用同一固定监听，普通站无需专用 JS；已做行为测试与真实 Chromium 组件验证 |
| P2 | 封闭 Profile、精确来源/版本、冲突拒绝与可信 CAS 登记；未知 Adapter、权限字段、远程脚本拒绝；完整管理界面待补 |
| P3 | 原 SW 已接真实网页入口和动态注册；排除 iframe/伪 sender/缺原生权限；产品候选原生全链待测 |
| P4 | 网页请求进入原 ledger、准入 guard、Offscreen RunHost/Controller，结果读取原 Authority 快照；真实产品安装到执行证据待测 |
| P5 | ChatGPT 通过固定 Adapter 包装原桥，定向回归通过；原聊天编排仍依赖 Side Panel，尚未完成统一后台执行迁移 |
| P6 | 第二 AI 专用 Adapter 未实现。现有 Gemini 导航仅证实 `chat-window`、`user-query,model-response`，不能证明任务回复完成或结果回传；不得按猜测创建专用 JS 并报通过 |
| P7 | 普通本地站仅增加 Profile，真实 Chromium 标准事件→ISOLATED→后台→原账本组件通过；该夹具的安装身份是测试数据，不证明真实产品 Task 执行 |
| P8 | Side Panel 独立的共享 Offscreen 生命周期、Worker 重建、撤权、消费/交付 ACK UNKNOWN 已做组件测试；产品级关闭侧栏/真实 Worker 与浏览器重启、撤权全链为 NOT_TESTED |

**审查发现及修复：** 独立反方复现“最后异步核验期间已撤权但仍发送结果”和“失效队首阻塞新版本候选”。已增加批准策略同步代次（撤销及替换均检查），发送前仍检查来源/权限/配置变化；确认失效的队首持久标为 revoked 并保存原因和防重放候选，再处理后继。原生 API/存储状态未知继续报错，不消费或重放。另一独立审查发现可修改可信审核对象、以隐藏 `toJSON` 欺骗 JSON 比较后申请未经审阅来源权限；现已冻结完整审核树，权限参数只从内部固定字节产生。第三位独立 AI 复核三处修复并运行 82 条相关测试及额外竞态探针，无剩余所查缺陷。此结论不涵盖全产品安全验收。

**当前验证：** 19 个相关 Node 文件共 **338 PASS / 0 FAIL**，包括原 ChatGPT discovery/intent/bridge、来源批准/UI、固定源码准入、Generic/注册/后台/ledger、共享 Runner 和生命周期；没有运行根全量测试。新增测试均对应 K01–K08 的用户行为或安全回归。`generic-runtime-isolated-chromium.mjs` 在 Chrome 156 实测动态注册的真实属性、原生 documentId、MAIN→ISOLATED→SW 的 approved ACK、防重复单行、同文档查询、导航隔离及不同端口拒绝（PASS）。它使用临时最小测试扩展、显式夹具安装数据和只读 Foundation 替身，不创建或执行真实 Task，**不算产品 CHROME_NATIVE_VERIFIED**。自建 Profile、Chrome 和服务器已清理，未操作其他浏览器。

**仍未完成：** 本次真实 OpenDesk 候选的安装→批准→事件→原 Controller→持久 Run/Result→原文档交付与关闭侧栏；第二 AI 的完成/回传 Adapter；ChatGPT 原侧栏 owner 迁移；浏览器重启后的可信历史查询/人工对账界面；Profile 单独恢复/升级管理 UI；同一 Task 的多来源同时批准。当前持续目标保持 active，不据此宣布 PRODUCT_DONE 或提高历史评分至 95。

**开发阶段与体积预算（最新调整）：** 用户要求先使用 dev 继续，并允许专家合理提高 SW 等文件预算。SW 在 development/production 两种模式统一为 **2 MiB** 硬上限，保留 **512 KiB 非阻断审阅线**；`tool-shell.js` 原 3 MiB、Sidebar Tool Host 原 1 MiB、普通入口原 512 KiB 不变。构建、包验证、固定入口审计和 libs doctor 同步采用此规则，来源锁、CSP、自包含、权限及身份检查不放宽。此前 production 构建在旧 1 MiB 门限因 SW 1,128,391 字节失败，只是旧预算下的历史结果，不再是 dev 核心流程的阻塞；本轮不将 production 正式验收作为前置条件。

**已通过的静态 dev 候选：** 在独立物理源码快照 `/private/tmp/opendesk-production-source-7qm11d89` 中运行原 `scripts/build.mjs development` 成功，构建回执 `snapshot-evidence/build-development/build-development.json` 为 `passed`，构建期间源码漂移为空。候选为该快照的 `dist/development`，packageHash 为 `2c75c71e8bb91b4a982c12c91071141094c61d2cee8160064c5c25c0e548eee8`；SW 为 **1,128,760 字节**，通用内容入口为 **8,176 字节**。这是隔离的静态开发包，未连接 serve，也不是 production 验收包；日常根目录 `dist/development` 和原 dev watcher 未覆盖、停止或切换。该候选先于预算调整构建，不能宣称已用新规则重建；运行逻辑输入已冻结，可用于本轮原生核心链验证。

新预算的三组定向检查 **26 PASS**，涵盖两种模式 SW 与普通入口的恰好上限/+1 字节、固定入口审计和 doctor；遗留 Native transport 的预算断言同步后单项 **1 PASS**。另一次合并运行共 30 PASS/1 FAIL，唯一失败是旧测试对源码 manifest 调用发布 manifest 校验，触发既有工具栏品牌规则；该断言与本次预算无关，未放宽生产校验制造通过。按新规则只读核对上述物理候选：SW 1,128,760/2,097,152、通用入口 8,176/524,288、tool-shell 2,750,827/3,145,728 字节，均在各自限额内；这项核对不等于新构建或启动性能验收。

**下一项唯一工程任务：** 用上述同源静态 dev 候选完成普通网站的纵向原生闭环，并修复该链的第一个实际阻塞。首次驱动在打开真实 Side Panel 时连接了缺少 `chrome.runtime` 的执行上下文，已清理自建浏览器；属于测试驱动阻塞，尚不能据此判定产品故障或报告产品原生通过。继续修复正确的 SW/CDP 会话和原生入口，不覆盖原 watcher，不以旧 production 产物替代新候选。

**新对话交接时的最新阻塞：** `projects/webflow/tests/generic-product-chromium.mjs` 已加入真实 SW executionContext/document 绑定及原生输入见证；最新单场景在显式 `contextId` 的就绪探测出现 `CDP timeout Runtime.evaluate`，尚未到 native UI pending，根因未确认。最近证据为 `artifacts/webflow/generic-product-1793695007967-ba772585-52f2-4502-adb5-846e39095861/report.json`；自建 Chrome 156、Profile 与 shell session 28228 已由原 launcher 清理，`cleanupStatus: PASS`，无本轮活动测试会话。早期 Chrome 138 曾进入真实本地页面和扩展菜单，但未完成 Side Panel 审批；这些都不构成产品全链原生通过。用户要求创建新对话继续完善；后续文件和该窄场景由新对话接管，旧对话不再重复运行。旧对话原生 goal 实读仍为 active，创建对话不等于暂停、迁移或完成它。

### 12.15 普通网站原生纵向链与登记回读修复（2026-11-03）

**当前结果：** `CHROME_NATIVE_VERIFIED` 仅适用于以下隔离静态 dev 候选、单一本地普通网站场景。真实 Chrome 侧栏内保存并运行 Controller，在产品目录核对相同源码和运行证据、设为本地可用并安装；通过可信 AutoSettings 审阅精确来源、目标、参数和安装身份并开启自动准入。来源页面发送标准事件后，原 Offscreen 宿主准入；真实关闭侧栏后才发生本地表单副作用，原 Run/Result 持久身份与宿主文档一致，结果交付原来源文档。重复同一候选返回 `E_BRIDGE_REPLAY`，无新增 Run、副作用或第二次结果交付。详情为 [原生测试报告](../../../artifacts/webflow/generic-product-1793696826771-041b4a97-b129-410a-a3dc-ba625080a8d6/report.json)，含受信输入、逐步事实及自建进程和 Profile 清理 `PASS`。

**实际缺陷与最小修复：** 修复前真实侧栏批准后报告“网站登记写入回执未知”；[只读现场](../../../artifacts/webflow/generic-product-1793696320186-a4e85f65-7827-4f97-809f-a912399dbf62/report.json)显示 Chrome 已保存并注册 Profile，但存储回读重排了对象字段，自动批准尚未保存。原 `src/page-events/web-task-ingress.js` 按 JSON 字符串比较导致误判；现对经原 Schema/Adapter 校验的完整 Profile 按字段和值、数组顺序比较，仍对变更的审核快照拒绝，对真实回读差异报 UNKNOWN，不放宽来源、权限或安装验证。新增真实字段重排、无效 CAS 和不一致回读的回归：重排场景修复前失败；修复后 `node --test tests/environment/web-task-ingress.test.mjs` 为 58 PASS。

**产物来源：** 新候选 `/private/tmp/opendesk-webflow-profile-fix-1stbDO8b/dist/development` 的原构建回执在 `/private/tmp/opendesk-webflow-profile-fix-1stbDO8b/evidence/build-development.json`，packageHash `2545aa623bf0dc353ce79f558a03120353027063ef5d8f14c54c8da229fee69e`；与 12.14 候选的构建输入相比仅 `src/page-events/web-task-ingress.js` 改变，构建期间输入漂移为空，测试前后产物指纹一致。第一次构建因依赖符号链接指向快照外被来源门禁拒绝；在新快照内复制依赖后按原门禁成功构建，未放宽规则。该产物未连接 serve，不是 production 包；原日常 dev watcher PID 10656 仍运行。

**范围与剩余工作：** 此次不证明 ChatGPT 侧栏 owner 迁移、第二 AI、浏览器重启恢复、全量撤权矩阵或 production 正式验收，均仍为 `NOT_TESTED` / 未实施；不能据此称整个 V1.1 `PRODUCT_DONE`。本测试驱动对早期 SW 目标先打开真实页面并等待稳定、绑定指定上下文；这是观察到可工作的规避方式，原早期 CDP 目标消失的根因仍未证明。前对话 goal 上次实读为 active；本对话无法据此变更或宣称其完成。工作仍在现有 `main`，保留并行未提交改动，未提交或推送。

### 12.16 自动运行设置的真实 UI 续测准备（2026-11-03）

**当前状态：`BLOCKED`，新增真实 UI 场景尚未执行。** 接续时 `main` HEAD 为 `43203cbd20184f44ad021de49dbfd07d6f306281`；日常 dev 端口 43119/43120 无监听，机器上有其他会话的 Chrome，不操作其进程或 Profile。真实桌面 UI 协作锁由 `01a1a005-4b70-7f11-8bd8-ca07b55d7664` 持有；两次申请均返回 `native UI busy`，桌面显示该对话 `systemError` 不等于资源已释放或已交接，未强抢或代其清理。没有启动本轮 Chrome、发送网页事件或写入测试授权；申请锁的 owner 负责结束或交接其资源后，才能继续本轮原生操作。

**测试驱动：** 在唯一 `projects/webflow/tests/generic-product-chromium.mjs` 的原真实安装链后增加行为检查：来源、目标、参数改动及恢复后旧审核均失效；不批准关闭再打开不保存审核或授权；完成原自动运行后重开真实侧栏，核对持久开关，用可见开关和可信 Space 操作，并分别对关闭和撤销后的新 candidate 检查明确拒绝、Run/表单副作用及结果交付数不增加；重开设置核对撤销与开关状态。记录 busy 变化与可信输入，失败时保留已完成阶段证据。驱动已通过 `node --check`，但其新分支未在 Chrome 跑过，选择器、键盘焦点、拒绝回执和异步忙态均不能据此标记通过；若现场显示驱动问题先按真实行为分类修正，不以绕过权限或伪造动作制造通过。

用户随后指出看不到 UI 操作、关键条件和结果；驱动已增加逐项 `uiCases`，初态均为 `NOT_TESTED`，在对应真实行为断言通过后才记 PASS。安装、审核、修改失效、取消重开、开启、来源交付、重放拒绝、关闭和撤销状态均由真实目标的 `Page.captureScreenshot` 保存 PNG 到该次报告目录，失败保留之前已完成项；尚未启动本轮浏览器，因此当前没有新截图。历史 12.15 报告有可信输入及账本记录，但没有可补发的现场截图。

| 实际 UI 操作 | 关键通过条件 | 当前候选结果 |
|---|---|---|
| 开发 → 创建候选 → 目录审阅 → 安装 | 固定源码与真实开发 Run 一致，经原目录安装成功 | NOT_TESTED；历史候选该链 PASS |
| 准备审核后修改来源、目标或参数 | 旧审核立即失效，恢复原值也不恢复；零批准、零新增执行 | NOT_TESTED |
| 取消审核后重开设置 | 未批准审核不成为持久授权；重新审核才能批准 | NOT_TESTED |
| 批准精确范围并开启 | 真实可信手势，来源/目标/参数/安装身份一致，UI 与持久状态一致 | NOT_TESTED；历史候选基本批准开启 PASS |
| 关闭侧栏后的后台执行及结果 | 同一 Run/Result、资源已释放、向原文档单次交付 | NOT_TESTED；历史候选该链 PASS |
| 重复候选 | 明确拒绝；新增 Run、副作用及交付均为零 | NOT_TESTED；历史候选 E_BRIDGE_REPLAY PASS |
| 重开侧栏后通过可见开关关闭 | 已批准状态持久；新 candidate 明确拒绝且零新增效果 | NOT_TESTED |
| Space 开启，再撤销任务并重开 | 可信键盘触发、撤销持久，新 candidate 拒绝且零新增效果 | NOT_TESTED |

续查持锁对话确认其最后一轮因模型容量错误 failed；仍未取得跨 owner 回收授权，已向用户提交“只回收遗留桌面锁并重新申请”选项。等待期间只修改测试证据输出及本记录，没有操作其他对话的 UI、浏览器或租约。

**当前候选：** 隔离静态 development 构建 `/private/tmp/opendesk-webflow-ui-current-4MYODQ/dist/development`，原回执 `/private/tmp/opendesk-webflow-ui-current-4MYODQ/ui-evidence/build-development.json`；原 `scripts/build.mjs development` 返回 `passed`，packageHash `67ffe2f1cb6908c62c37de8474a1dd3d5711238a990193891b051855ceaa3ed8`，回执所列输入在构建期间无漂移，与本轮核对时工作区对应输入一致。构建模块记录 `AutoSettings.tsx` 的审核 blob 为 `cc7d6630e9fcdcd9398f449d403a9aa4c0994bd2`，与当时工作区该文件一致；`auto-grants.js` 为 `db7b5aad4d0b5f19de518659f361e3a8458e4a8a`。这是独立快照和输出 guard 的静态包，未连接 serve，尚无本候选 Chrome 安装或运行证据。原构建的通用 `sourceInputs` 不完整覆盖 `projects/`；以上通过 bundle module blob 单独核对当前这两个可信文件，不能把空漂移解读为所有项目输入均被该列表覆盖。

12.15 历史候选包含 `AutoSettings.tsx` blob `25f65781d8003278daba84bd11b8ebccaee88ff0`，与本轮当前源码不同；差异包括任务运行时版本不可用的提示，历史原生 PASS 不自动证明当前组件。12.15 的“仅 ingress 改变”应理解为**当时构建回执所列输入的比较**，并非全部编译模块的逐文件比较；历史实测和此前 76 项组件/入口测试各保留原候选及其范围。

**下一条操作：** 锁合法释放后重查候选指纹、源码漂移及实际 UI owner，按驱动 `--help` 启动独立 CFT 与临时 Profile，以 `--build-receipt=/private/tmp/opendesk-webflow-ui-current-4MYODQ/ui-evidence/build-development.json` 绑定本候选，只对 `pending-native-ui.json` 指定的自建实例做原生侧栏操作。先取得真实拒绝、持久状态和零新增副作用证据，再视具体故障做最小修复与定向回归；记录测试报告及清理结果。其他任务的 Chrome、日常扩展、源码和未提交改动继续保留；production、第二 AI、重启恢复和正式评分仍延期。

### 12.17 自动运行设置真实 UI 结果（2026-11-03，更新 12.16）

**结果：8/8 PASS，限本次普通网站静态 dev 候选。** 用户授权在其他对话未使用桌面的间隙继续；确认旧持锁对话已因容量错误结束后，通过原 Profile 管理命令释放其遗留桌面锁并为本对话申请。测试使用独立 CFT 156.0.8078.4、临时 Profile 和本地两端口夹具；原生 CUA 打开、关闭、重开真实 Side Panel，并实际执行 Shift+Tab 与空格。其余产品操作沿用原驱动的可信 CDP Input，不直接写产品授权/配置、不伪造运行或交付。没有操作其他浏览器或日常扩展。

本轮 [完整报告（含可信输入、8 项条件、原账本和清理）](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/report.json) 为 PASS，保存 11 张现场 PNG。报告包含候选测试前后指纹，均为 `67ffe2f1cb6908c62c37de8474a1dd3d5711238a990193891b051855ceaa3ed8`，即 12.16 的同一候选；测试结束重新核对回执所列源码输入，无差异，上述 AutoSettings、auto-grants 及 CurrentTask 的 bundle blob 与当前工作区仍相同。该包未连接 serve，不是 production 验收包。

| 真实 UI 操作 | 关键条件和实测结果 | 结果 |
|---|---|---|
| 开发创建、保存运行，目录核对源码、验证并安装 | 原 Controller 开发 Run 与相同固定源码对应，经原目录安装；[安装截图](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/01-task-installed.png) | PASS |
| 准备审核后分别修改来源、目标、参数 | 每次旧审核失效，恢复原值也不恢复；未保存批准、未新增执行；[参数改动截图](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/03-review-invalidated-args.png) | PASS |
| 不批准，取消后重开设置 | 旧审核不存在，持久批准不存在；[重开截图](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/04-settings-reopened-unapproved.png) | PASS |
| 重新审核精确范围、批准并开启 | 来源、目标、参数、安装身份经原可信入口批准；可见状态与持久开关一致；[开启截图](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/05-approved-enabled.png) | PASS |
| 标准事件准入后原生关闭侧栏 | 关闭后才发生自动表单动作，原 Offscreen Run/Result 完成并释放资源，结果交付原来源文档一次；[来源结果截图](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/06-result-at-source.png) | PASS |
| 重复发送同一 candidate | `E_BRIDGE_REPLAY`；新增 Run、表单效果、结果交付均为 0；[拒绝截图](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/07-replay-denied.png) | PASS |
| 重开真实侧栏，点击可见开关关闭，再发送新 candidate | 原开关/批准持久；关闭后 `E_WEBFLOW_AUTO_DENIED`，新增 Run、效果、交付均为 0；[关闭截图](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/08-disabled.png) | PASS |
| 原生 Shift+Tab 聚焦，空格开启；撤销任务后发新 candidate，再取消重开 | 捕获指向开关的可信空格事件，开启状态持久；撤销后 `E_WEBFLOW_AUTO_DENIED` 且零新增 Run/效果/交付；重开仍显示已撤销；[撤销持久截图](../../../artifacts/webflow/generic-product-1793702652722-5c1072a7-f935-4a9e-92ad-e5638aad2073/09-revocation-persisted.png) | PASS |

自动 Run `44719ddf-ef45-4e0b-b40b-9a0dba55951c` 与 Result `acfe4306-5b6c-4506-908b-2a6e3f1f1da4` 在原持久库和来源回执一致。整个测试只有 2 次表单效果（开发验证 1 次、自动执行 1 次）；三个拒绝分支均不增加 Run、效果或交付。busy 变化有真实 MutationObserver 记录，但未做延迟/故障注入矩阵。

**驱动修正及边界：** 前两次同候选运行在键盘焦点断言失败，均保留独立 FAIL 报告与已通过的 7 项结果：`generic-product-1793702331615-e0442556-4eb1-46be-a48f-e4e442ea00be`、`generic-product-1793702537862-ca172317-ecdd-4477-9982-9ce2ff2d68c8`。第一次错误假设保存期间短暂禁用后仍保留鼠标焦点；第二次 CDP Tab 未能证明原生窗口焦点。最终前置持有真实侧栏的本轮窗口，以 CUA 原生 Shift+Tab 和空格直接验证通过，未修改产品控件或放宽 Authority。这里只改唯一测试驱动和执行记录，保留并行产品改动；驱动语法检查通过，没有重复运行无新增产品改动的组件测试。

三次自建浏览器均由原 launcher 清理 PASS；最后 PID 33824 已退出、临时 Profile 已删除，桌面锁通过原命令释放为 null。本轮未提交、未推送。当前所请求 UI 续测已完成；ChatGPT/外部模型、第二 AI、浏览器重启恢复、production 正式验收及评分仍为 NOT_TESTED，整个 V1.1 不标 PRODUCT_DONE。

### 12.18 用户系统 Chrome 的真实 ChatGPT → 百度 → 原聊天回传（2026-11-03，更新 12.17 的 ChatGPT 缺口）

**结果：真实登录 ChatGPT 单轮核心链 PASS。** 用户明确授权直接控制当前系统 Chrome，并指出此前本地页面测试不能替代真实 ChatGPT。本轮使用 `/Users/shopme/Applications/Google Chrome.app` 的既有登录态、新建独立聊天与正常扩展 UI，全部交互经原生 CUA；没有提取 Cookie、修改已有聊天、直接写产品存储、注入模拟回复或点击每次「执行 / 允许本聊天」。[真实测试聊天](https://chatgpt.com/c/6ae9bf1d-4d00-83ec-8a78-b7fce5ac0331) 保留供人工查看。

**实际环境：持续开发。** 当前扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`；调试页明确显示「开发服务已连接」，运行指纹 `2c77ce889e826baa8e32865bbcd2425e99cc2c0eaf4b2f546a5ab637018d4abf` 与仓库 `dist/development/development-update.json` 相同。已有 dev watcher PID 33071 和端口 43119/43120 未停止、重启或覆盖；内部扩展设置页未读取，因此实际 unpacked 路径不另作独立证明。本次不是 12.17 的隔离静态候选，也不是 production 验收。

**入口发现与复用：** 原 AutoSettings 中已有任务均提示 `E_BUILTIN_VERSION_UNAVAILABLE`，无可审核任务，自动运行关闭、无批准。本轮不替换这些旧任务；复用「开发 → Controller 固定版本 → 真实 Run → 任务目录核对证据 → 本地可用 → 安装」建立唯一测试任务 `webflow.realchat.read.20261103@1.0.0`，名称「Web Flow 实网只读验证」。源码只调用 `await page.title()` 和 `await page.url()`，返回公开百度页面元数据及测试标记；无表单提交、登录数据或私有业务采集。开发核对 Run `5f159213-5ac1-4182-93e4-810f179512d6` 的真实返回与候选固定源码一致，原目录证据核对通过后安装。

| 原生 UI 操作 | 关键条件与可见结果 | 结果 |
|---|---|---|
| 保存、运行、核对并安装只读 Controller | 真实百度页返回标题「百度一下，你就知道」和 `https://www.baidu.com/`；固定源码与真实 Run 通过原目录核对；[安装截图](../../../artifacts/webflow/system-chrome-20261103/01-task-installed.jpg) | PASS |
| 任务范围审核、批准、开启 | 来源 `https://chatgpt.com`、精确目标 `https://www.baidu.com/`、参数 `{}`；固定安装身份见下文；[批准截图](../../../artifacts/webflow/system-chrome-20261103/02-exact-scope-approved.jpg) | PASS |
| 生成全新指令并发送给真实 ChatGPT | 候选 `wf-0ebcb604-c1a2-4d8a-9758-0d0f2760ad6c`；ChatGPT 完整输出 `opendesk-task` JSON 后出现「持续批准自动执行」，自动打开真实百度页；未点击执行或逐次批准 | PASS |
| 等待自动结果回传及官方 AI 续答 | 原聊天新增一条 `opendesk.task.result.v1` 用户消息，随后官方 ChatGPT 续答；UI 显示「本次执行已完成，资源已释放。真实结果已回传，官方 AI 已完成回复」；[真实结果截图](../../../artifacts/webflow/system-chrome-20261103/03-chatgpt-result.jpg) | PASS |
| 「我的」→ 测试任务 → 最近结果 / 技术信息 | 仅一条安装任务成功记录；原始标题/网址、Run、Result、源码哈希与原聊天一致；[持久结果截图](../../../artifacts/webflow/system-chrome-20261103/04-persistent-result.jpg) | PASS |
| 测试收尾 | 总开关恢复 off；仅撤销本轮测试任务的持续准入，UI 显示已撤销；独立测试任务与聊天保留；[收尾截图](../../../artifacts/webflow/system-chrome-20261103/05-scope-revoked.jpg)；原命令释放桌面锁为 null | PASS |

实际自动 Run `ef3c6469-1aaa-4401-a14d-739bc009df58`，Result `c18ce646-8551-4131-898f-1060f77882f4`，request `3de01b1e-4b79-4507-a651-3d7d4e8b72d1`；`scriptId=task:webflow.realchat.read.20261103:1.0.0`、revision 1、源码 SHA `be2b1bc25f88e6f8ff08f4b1c901c3b21f1b9714e645c5fe4af6c33780942a85`，installation `303b19ac-4d5b-4b19-9316-f90bfadc63c9`、generation 1，manifest SHA `54d69a529edb1a1218a0dace1edec1e40ed0efdac12665529498a34d0a5a4a91`。完整可访问性现场及结构化结果保存在 [本轮证据目录](../../../artifacts/webflow/system-chrome-20261103/)。

**证明范围：** 本轮证明真实 ChatGPT 完整回复准入、已安装只读 Controller、真实百度元数据、持久结果及同聊天自动回传/续答。ChatGPT 测试全程保持同窗口可信 Side Panel 打开；不据此宣称 ChatGPT 已迁移为关闭侧栏后台运行。关闭侧栏和拒绝分支仍按 12.17 的独立普通网站候选证据报告，未在系统 Chrome 重放。第二 AI、浏览器重启、production 与正式评分继续延期。本轮没有修改产品源码、重建产品、提交或推送，不将官方 AI 对返回值的推断当作额外浏览器证据。

### 12.19 关键业务测试方法纠偏与搜索入口核查（2026-11-03）

**结论：12.18 是真实协议闭环通过，不是自然语言搜索业务通过。本轮搜索场景在前置检查中阻塞，未执行自然语言生成或搜索，不新增 PASS。** 用户最新要求先确认测试方法正确，再做最少必要的真实业务验证；不恢复旧测试矩阵。

**方法核对与能力边界：** 产品合同 2026-10-28 的范围是识别明确协议并触发已安装脚本；不能把自然语言映射能力当作该历史合同已经交付。当前 `trusted/AutoSettings.tsx` 的 `ApprovedTaskPrompt` 把已批准 taskId、targetUrl、args 和新 candidateId 全部填好，要求 ChatGPT 原样返回。这能检查完整回复识别、准入、执行、持久化与回传，不能检查 AI 是否从业务需求选择正确任务、生成参数或得到正确搜索结果。官方 ChatGPT 路线未发现自动交付可用任务目录/参数说明的入口；工作流 Tab 内的独立 AI 对话也不能替代官方网页路线。必要的任务说明可以人工提供，但须明确记录这种前提；一个可用任务最多证明单任务匹配与参数生成，不能证明多任务选择或自动创建脚本。

**下一次业务验证只用下面这一条场景，按顺序判定，不以 completed 或 AI 自述代替网页事实：**

| 用户想做什么 / 检查项 | 前置条件与真实操作 | 怎样算通过 | 本轮实际结果 |
|---|---|---|---|
| 能用已有百度任务搜索公开资料 | 系统 Chrome、新独立 ChatGPT 测试页、同窗口可信侧栏；通过原任务目录及自动设置核对当前安装版本、Schema 和运行时身份 | 搜索任务可审核，安装身份有效；仅审阅不执行 | **BLOCKED**：真实设置显示 `baidu.search.top3` 为 `E_BUILTIN_VERSION_UNAVAILABLE`，提示保存新版本并重新验证 |
| AI 理解“在百度搜索 OpenDesk Browser，给出前三条非广告网页结果及链接” | 前置通过后，提供真实可用任务的能力说明及五字段协议规则；不提供本次完整请求 JSON、已填参数或业务答案；在新聊天发送该自然语言需求 | AI 实际输出唯一新候选，选择正确 taskId/目标，自己从需求生成 `query` 和固定 `limit=3`；保存原始需求和完整实际回复 | **NOT_TESTED**：前置不成立，未发送消息；自动交付任务说明的产品入口仍缺失 |
| 浏览器确实完成搜索并得到正确结果 | 经原可信 UI 审阅精确范围并开启；让上一步完整回复进入原执行链；只执行一次，不重用 candidate | 观察真实输入和单次搜索，核对搜索词、页面顺序、广告标记及前三条标题/链接与同次持久结果逐条一致；不足三条、截断、blocked/stopped 均不能算本需求通过 | **NOT_TESTED**：未派发，无本轮 Run/Result，不拿标题任务替代搜索 |
| 结果准确回到提出需求的聊天 | 沿上一行同一 Run/Result 查询与交付，保留聊天 URL、网页截图和结果证据 | 原聊天单次收到相同真实结果，AI 的总结与数据一致，另证资源已释放；回传和业务分别判定 | **NOT_TESTED**：本轮未产生结果；12.18 只读任务的历史回传事实保留 |

任务文件 `examples/tasks/baidu.search.top3.v1.opendesk-task.json` 的 Manifest 是 `baidu.search.top3@1.1.2`，Schema 要求非空 query（最长 120 字符）及 `limit=3`，不允许额外参数；这只是磁盘合同，不证明本机当前可运行。源码会过滤广告并收集最多三条，但 `status=success` 可以只含一至两条，因此业务判定必须另核对三条与真实页面，不能照搬运行状态断言。

**本轮真实 UI 和环境证据：** 使用 `/Users/shopme/Applications/Google Chrome.app` 的“您的 Chrome”窗口，新建“🧪 Web Flow业务核验”分组中的空白测试页（tab `560069622`）；没有修改旧聊天或草稿。经“工作流 → AI 来源 → 高级 AI 设置 → 任务范围与授权 → 诊断”读取上述拒绝。唯一可审核项仍为 `webflow.realchat.read.20261103@1.0.0`（仅标题/网址）；自动运行保持 off，该任务持续准入保持已撤销。未保存新授权、未升级/替换任务、未发候选，也未重放未知请求。

- [搜索任务阻塞截图](../../../artifacts/webflow/business-method-20261103/01-search-task-blocked.png)及[完整 AX](../../../artifacts/webflow/business-method-20261103/01-search-task-blocked.ax.txt)。
- [持续开发连接截图](../../../artifacts/webflow/business-method-20261103/02-development-connected.png)及[完整 AX](../../../artifacts/webflow/business-method-20261103/02-development-connected.ax.txt)：真实 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、开发服务已连接、运行 revision `2c77ce889e826baa8e32865bbcd2425e99cc2c0eaf4b2f546a5ab637018d4abf` 与 `dist/development/development-update.json` 一致。PID 33071、43119/43120 仍监听。实际 unpacked 路径未独立读取；不是静态候选或 production 证据。

**归属及下一步：** 本轮仅追加本执行记录及本机证据，沿现有 `main` 保留全部并行改动；不修改产品合同的历史范围、不修改产品源码或原唯一测试驱动、不构建、不提交/推送。下一条受影响操作是沿既有 Controller Candidate → Verification → Available → Installed 流程重新验证搜索任务运行时身份，再执行表中同一最短业务场景；不能放宽版本/SHA 校验、用内部函数或存储写入代替 UI。该前置未解除前不发送一份注定不能执行的搜索请求来制造测试数量。第二 AI、关闭 ChatGPT 侧栏、浏览器重启、production、评分继续延期。四个证据链接已核对存在；桌面锁经原 Profile 管理命令释放为 null，系统 Chrome 和既有 watcher 保留运行。

### 12.20 本机任务恢复与自然语言业务核心目标（2026-11-03）

**用户已要求设置目标、关键测试条件并继续完善。** 本聊天原 `get_goal=null`，本轮建立持续目标；不是恢复其他聊天的旧目标。当前操作是恢复本机百度任务的有效运行时身份，再完成 12.19 的单条搜索业务链。使用已授权系统 Chrome 和登录 ChatGPT、现有 `main`、`dist/development` 与唯一 watcher；先检查真实现场，复用已有入口。Controller 业务/包仍归 `examples/tasks/baidu-search-top3.js` 及唯一 `baidu.search.top3.v1.opendesk-task.json`，Web Flow 业务和证据归本项目；本次不预设修改通用框架。

| ID | 条件、操作与通过标准 | 初始状态 |
|---|---|---|
| K1 本机任务恢复 | 核对当前已安装版本、固定源码和失效原因；沿原 Candidate → 真实开发 Run → Verification → Available → Installed 完成必要的新版本升级。源码/权限不扩张，不修改旧冻结记录；新安装在可信目录可解析并能审核 | 待执行；上次观察旧任务运行时不可用 |
| K2 AI 理解业务 | 新独立 ChatGPT 聊天只收到真实能力及协议说明和“在百度搜索 OpenDesk Browser，给出前三条非广告网页结果及链接”。不提供本次完整请求 JSON、预填 args 或搜索答案。保存 AI 实际完整输出，核对任务、精确目标、query 和 limit；单可用任务不宣传为多任务选择 | NOT_TESTED |
| K3 真实搜索 | 用户已授权范围通过原可信 UI 审阅，开启后由新完整助手回复自动准入。观察真实百度输入和搜索；按页面顺序核对三条非广告标题及链接与同 Run/Result 完全对应；不足三条、截断或模型自行搜索不算通过 | NOT_TESTED |
| K4 结果与回传 | 原持久结果、可信侧栏和原聊天绑定相同 Run/Result；单次交付，资源 released；AI 后续解释不夸大真实返回值。协议、理解、业务、交付分别给结论 | NOT_TESTED |
| K5 保护与收尾 | 保留精确来源/目标/参数、安装代际和版本指纹，未知效果只查原运行不重放；不覆盖草稿/其他聊天。只对本轮实际变更做定向保护检查；完成后关闭本轮自动准入并撤销本轮批准、释放桌面锁，保留聊天/结果供复核 | 待执行 |

**执行与停止边界：** 优先本机正常 UI 恢复，不等待另一台电脑重复提交已有修复；源码缺陷有现场证据才最小修复。新版本号取决于本机目录实读，不能预设 1.1.2 仍可重新使用。若本机已存在同版本旧指纹候选，按原不可变合同使用新的版本，不改旧记录。不得直接写授权/数据库、调用内部函数代替 UI 或注入 AI 回复。当前阶段不新增自动创建脚本/完整多任务自然语言产品入口；能力说明人工提供的限制如实报告。第二 AI、关闭 ChatGPT 侧栏后台、重启恢复、production、全量矩阵和评分延期；不提交推送。目标只有真实核心业务达成才完成，执行细节和证据继续追加本节。

#### 12.20.1 第一轮真实业务结果：执行完成，前三条条件失败

**当前结论：目标未完成；不能以 completed / count=3 判定业务成功。** 本机目录实读原安装为 1.0.0，随后通过原导入、真实开发运行、核对证据、设为本地可用和安装流程升级为 1.1.2；没有改写旧候选。开发验证 Run `5eb20fd4-12f4-403d-b281-7db050324182`，源码 SHA `28d1d508a5fd8e04eb7dfbffb6ca36c6a545bb66feaa772b74a971a6e0bbb5e8`。[开发运行](../../../artifacts/webflow/business-method-20261103/03-development-search.png)、[目录升级](../../../artifacts/webflow/business-method-20261103/04-task-upgraded.png)和[精确审核](../../../artifacts/webflow/business-method-20261103/05-exact-scope-approved.png)均保留原 AX。安装 ID `4fb33bcf-ced1-43b0-8af2-584999f865e1`，generation 2、revision 1、manifestHash `6e73df2f70377ec2cc65761416344945d22a7c7e59c6e9aa3aae922d71490cd5`。没有扩大网站、权限或参数范围。

独立聊天 [百度搜索结果](https://chatgpt.com/c/6ae9d675-ac20-83e8-8d63-6c5dffa1a748)只收到[能力/协议及自然语言需求](../../../artifacts/webflow/business-method-20261103/natural-language-request.txt)，没有提供本次完整请求 JSON 或业务答案。[AI 实际请求](../../../artifacts/webflow/business-method-20261103/first-round-ai-intent.json)的 task、target、query、limit 正确，candidate 为 `wf-0fa82fc1-b258-4536-9381-68b544e62784`；没有点击逐次采用、执行或批准。原聊天自动收到一次[实际结果](../../../artifacts/webflow/business-method-20261103/first-round-returned-result.json)：request `35b35827-bdba-413e-b7af-ff6955157372`，Run `1f5f0a70-1fab-4d51-b143-476ac75cf6c1`，Result `040e06b2-8185-4974-aef2-af4bd2c70d42`。trace 记录输入读回 `OpenDesk Browser`、一次 click started/returned、导航以及结果读取；原 UI 显示完成及资源已释放。完整复制结果由正常聊天复制入口取得，[原始 AX](../../../artifacts/webflow/business-method-20261103/08-returned-result-full.ax.txt)可追溯；结构化 JSON 仅从该 AX 解码，不是模拟结果或直接读取浏览器数据库。

| 条件 | 本轮事实与结论 |
|---|---|
| K1 | **PASS（恢复步骤）**：1.0.0 → 1.1.2 经原验证/安装链完成；后续源码修复须新不可变版本及新验证，不能沿用本次源码证据 |
| K2 | **PASS（单能力理解）**：模型自行生成严格请求；不代表多任务能力发现产品已完成 |
| K3 | **FAIL**：实际返回的结果 slot 为 1、2、5，第三项是 OpenProject 13.1；同查询真实页面的第三条可见非广告网页是 openDesk 百度百科，被漏掉。见[页面复查截图](../../../artifacts/webflow/business-method-20261103/10-before-inspection.png)和[页面 AX](../../../artifacts/webflow/business-method-20261103/03-development-search.ax.txt)。搜索/回传成功不能掩盖排序漏项 |
| K4 | **部分已验证**：原聊天、执行详情的 Run/Result 一致，单次结果消息及资源释放可见；尚未再从“我的”独立核对该自动 Run 的持久原值。AI 后续回复见[完成现场](../../../artifacts/webflow/business-method-20261103/09-first-round-complete.png)，不据此提升 K3 |
| K5 | **未收尾**：未重放未知操作、未覆盖其他草稿；工具中止前本轮 Auto 仍开、本轮精确授权仍有效，尚未通过正常 UI 关闭/撤销。不得记清理 PASS |

**诊断与历史：** 当前 `baidu-search-top3.js` 只遍历 `.result.c-container`，只接受空 tpl / `se_com_default` / `www_index`，并要求既定选择器的可见摘要。2026-10-26 提交 `20791f48d` 已具有相同容器、上述模板及摘要规则，2026-10-25 `e1c2bfb0d` 已采用保守模板排除；这说明限制有历史来源，但尚不能证明当前百科卡片究竟在哪个条件被过滤，更不能凭这些历史把本次故障归因于某次 UI 改版。先前测试把 `bk_polysemy` 作为未知模板的人工数据，也不证明现场百科的实际 tpl。**真实卡片 wrapper、tpl 和摘要 DOM 尚未取得，不猜选择器、不删除广告/未知模块保护制造 PASS。**

**当前外部阻塞及下一条操作：** 正常检查器操作未取得该 DOM，点击结果意外进入百度跳转页；浏览器工具随即明确拒绝当前网址并要求结束控制，未改用其他自动化通道绕过。`06-ai-generated-intent` 实际已捕获百度首页，`07-automatic-baidu-search` 实际已返回 ChatGPT，文件名不作为页面阶段证明；`12-baike-dom.ax.txt` 没有取得百科 DOM，不能作为定位证据。已请求用户切回原百度搜索标签页，不重新搜索；恢复后先正常 UI 关闭本轮 Auto 并撤销本轮精确授权，再检查可见卡片 DOM，补真实结构回归（先失败）、最小修复、新版本正常验证/安装，最后用全新自然语言聊天重跑 K2–K5。尚未修改 Controller 或任务包，不执行与当前缺陷无关的全量测试/构建；main、并行文件、现有服务继续保留。

**本轮离线收尾：** 已从保存的原始 AX 解码 AI 请求和真实结果，核对本段本地链接存在、正式包与源码逐字相同及上述 SHA；没有重跑产品测试。用户再次授权“你直接控制”，操作授权不存在缺口，但不能解除工具的网址强制限制，页面恢复尚无证据。通过原 `profiles.py --owner 01a1a149-a266-7850-a23b-8cda92bbd2e0 ui-release` 已回读 `native_ui_owner: null`；这仅释放桌面协作锁，**没有关闭 Auto 或撤销浏览器内授权**。目标继续 active，不把外部恢复未完成记为产品通过或目标完成。

**后续目标审计：** 同一网址控制阻塞连续三个目标回合仍未解除，用户最新授权没有提供页面已恢复的状态证据。重新读取原生 goal 为 active、当前源码/正式包仍是相同 SHA 的 1.1.2、保存的真实返回仍是 slot 1/2/5；没有可据以确定百科提取规则的新 DOM，也没有合法的浏览器收尾路径。因此已通过原生 `update_goal` 将本聊天目标设为 **blocked**（工具回读确认），保持完整目标及延期边界不变；不是 complete 或用户请求暂停。恢复条件仍为外部切回允许控制的百度搜索页面，随后先收尾临时 Auto/授权，再按上段步骤修复和复验。

**续接现场（2026-11-03，本聊天 `01a1a17e-45de-7dc2-b5f4-0ab10717c4f4`）：** 本聊天启动时 `get_goal=null`，已按交接建立自己的 active 目标；不操作原聊天目标。只读确认 `main`，任务源码仍为 SHA `28d1d508a5fd8e04eb7dfbffb6ca36c6a545bb66feaa772b74a971a6e0bbb5e8`，任务源码与包无未提交改动；执行计划已有并行未提交内容，本次仅追加本段。已有 watcher PID 33071 及端口 43119/43120 仍在，未启动第二 writer；运行时加载路径及安装身份本轮未重新核验。

取得本 owner 桌面锁后，浏览器清单显示原百度搜索页、原测试聊天和 `chrome-extension://ccfcjegpkdlgbclopjmadlcjedelidmf/sidepanel.html` 标签仍存在；清单不证明页面内容可控。尝试读取该可信侧栏标签时，浏览器安全策略拒绝 `chrome-extension:` 协议，明确禁止通过其他浏览器表面、底层协议或间接方式绕过。因而未能核对活动运行、关闭 Auto 或撤销本轮精确授权；这些状态仍为**未核实、未收尾**。未操作百度页面、未重新搜索或重放 candidate。原 AX 仍只证明百科在页面可见，未提供真实 wrapper/tpl/摘要选择器；没有编造 fixture、修改源码/任务包或运行与缺陷无关的测试。桌面锁经本 owner 正常释放，回读 `native_ui_owner=null`，不等于浏览器内授权已撤销。

**恢复入口：** 需要外部提供允许控制的可信 Web Flow 正常 UI；不能换通道规避上述浏览器策略。恢复后先核对无活动运行，关闭本轮 Auto 并撤销本轮百度精确授权，记录真实回读；再在原搜索页检查百科真实结构，按本节既定顺序完成回归、修复、正常升级和 K1–K5。当前真实前三条仍失败，修复版安装及新业务链均 `NOT_TESTED`；目标未完成。

**本聊天续跑阻塞审计：** 相同侧栏协议限制已在初次操作及两次续跑中持续；最新浏览器清单仍只有同一 `chrome-extension:` 可信侧栏，未见用户清理回读或可合法控制的新入口。原证据仍不足以判定百科过滤点，无法安全实施修复或经原安装链验证。桌面锁仍为空；Auto 和精确授权仍未核实、未收尾。目标保留完整范围，按原生目标状态工具记录为 blocked，等待外部恢复，而非完成。

**用户恢复目标后的离线核查：** 当前目标实读 active；`main` 上 Task 源码仍为上述 SHA，未改任务或包。扩大搜索现有项目、测试和本次 artifacts，未发现此次百科卡片的真实 wrapper/tpl/摘要 DOM。补充边界：`src/native-agent/chatgpt-fixed-bridge-host.js` 的旧固定百度结果分支限定 `null` / `se_com_default` / `www_index`，其旧测试中的 `bk_polysemy` 只是人工未知模板；该函数对 `request.installation` 先走有限 JSON 路径并返回，因此不能把旧固定分支的限制直接归因于本次已安装任务链。实际 tpl 尚未知；修复后仍须按真实安装请求验证原持久值及交付，不能伪造 evidence 或放宽保护。

**恢复后的阻塞审计：** 用户恢复后，初次及两次续跑均未获得可控可信入口、授权清理回读或真实百科 DOM；最新清单仍是原 `chrome-extension:` 侧栏，浏览器策略拒绝及禁止绕过仍适用。未改任务源码/包，未执行或重放请求。原生目标重新记为 blocked；目标及待清理事项保留，等待外部状态变化。

**用户纠偏（2026-11-03，优先于上述将百科 DOM 作为前置的判断）：** 用户说明目标是获取搜索结果；百科导致提取失败时可跳过，不要求取得百科卡片 DOM。现有 [真实返回](../../../artifacts/webflow/business-method-20261103/first-round-returned-result.json) 已有三项标题及链接，slot 为 1、2、5；按新允许跳过无法可靠提取项的条件，该漏项不再单独触发源码修改、升级或新的运行。不得将其说成严格页面前三条，也不改变现有广告、未知模板或来源保护。12.20.1 的 K3 FAIL 是按当时严格前三条的历史判定，不能覆盖本次纠偏。

原 1.1.2 真实验证和安装、模型自行生成请求、返回结果、侧栏报告 released 及原聊天回传仍是已有证据；未从「我的」独立核对自动 Run 原持久值，本轮 Auto 和精确授权也尚未完成正常 UI 清理。本聊天原生 goal 的旧正文仍要求修复遗漏、状态为 blocked；该工具不能修改正文或自行恢复状态，不能把旧目标表述或 blocked 状态冒称已同步到新要求。后续仅在获得合法入口或用户提供真实清理回读后处理相关缺口，不再以百科 DOM 为阻塞理由。

#### 12.20.2 核心流程测试：返回一条真实数据也可验证链路

**最新阶段与完成条件：** 用户进一步明确百度搜索只是流程测试的其中一环，返回一条数据即可；本轮重点是完善核心流程测试。检查自然语言及协议产生任务请求、已安装任务按授权执行、至少一条真实数据保持原值、同一 Run/Result 回传原聊天一次、资源释放。条数或百科模板不再触发修复或新版本安装；1.1.2 既有正常验证/安装证据可复用。

**本次测试计划与写入范围：** 复用 `auto-host.test.mjs` 中原 Host、Ledger 和 Broker 集成夹具（外部 Chrome/Controller 为注入边界），只追加一个核心流程用例，核对单条持久结果与实际交付 JSON、侧栏身份及原值一致、相同候选不重跑、关闭 Auto 和撤权后拒绝新准入；保留该文件原有并行修改。`current-task.test.mjs` 补单条原始结果的 React 展示，避免 UI 补齐三条或改变值。执行首条消息发现、完整候选准入、Host、当前任务、原会话投影的定向检查，分别验证本链路的发送见证、最终来源检查、单次执行/交付、展示及跨请求隔离。测试使用独立 fixture，不向真实 Chrome 或 ChatGPT 注入结果，也不把组件测试提升为本机实测。生产源码/安装包没有已确认缺陷时保持不变。

**本轮结果：** 新增两个用例，以上单条结果核心链和 React 原值展示均通过。`node --test --test-name-pattern='one returned search row|trusted approval then|Host rejects|revocation immediately|sidebar receipt' projects/webflow/tests/auto-host.test.mjs` 为 5 PASS；`node --test projects/webflow/tests/first-message.test.mjs projects/webflow/tests/reply-admission.test.mjs projects/webflow/tests/current-task.test.mjs projects/webflow/tests/sidebar-bridge.test.mjs` 为 30 PASS；合计 35 PASS / 0 FAIL。测试和本文 `git diff --check` 通过。未改生产源码、Task 参数/版本/包、已有安装或浏览器授权，未构建或提交；新测试首次运行即通过，属于既有行为的覆盖补充，不宣称修复了产品故障。

**现在如何继续：** 核心流程自动化测试已补齐当前缺口，已有实网运行可复用：真实能力说明及自然语言 → 模型新五字段协议 → 1.1.2 已安装任务 → 百度输入/单次搜索 → 三项真实结果 → 同 Run/Result 原聊天回传及资源释放。返回至少一条即可满足本轮业务样本条件；不再调查百科、强制恰好三条或为此重新升级。真实现场的 Auto/精确授权清理与从「我的」独立读取原持久值保留未完成事实，浏览器策略限制仍适用于相关操作；本次组件测试的清理 PASS 不能冒充该本机清理。它们不阻止本轮独立的测试完善收尾，也不触发重复轮询、重新搜索或旧请求重放。

### 12.21 ChatGPT 新准入迁移为框架后台 owner（2026-11-04）

**当前结论：源码迁移和定向检查通过，官方 ChatGPT 双轮验收未完成。** 本轮用户明确要求新完整固定协议回复在精确持续授权内自动执行，关闭侧栏后仍完成执行、持久结果、释放和原聊天单次回传。沿用 12.13–12.18 的框架与证据边界；历史普通网站、系统 Chrome 或只读任务 PASS 不替代本候选。第二 AI、完整多来源管理、production 不作前置；不把旧 goal 或旧验收清单恢复为本轮任务。

**真实入口与缺口：** 修改前 `src/sw.js` 的原 `webTaskIngress` 已处理普通网站入口，原 `src/entrypoints/cloud-runner.js` / `src/cloud-control/runner.js` 已有 Offscreen RunHost、单槽和 Controller 执行；ChatGPT 的 `auto-task` 仍由 `src/ui/tool-shell.js` 创建的 `createChatGPTFixedBridgeHost` 接收，可信侧栏关闭就没有该入口。这是现有框架的接入缺口，不需要重建网页运行框架。复用 Site Profile、ChatGPT 完整回复读取器、原触发账本、Task integrity validator、Authority、Controller 和持久 Results；新 Adapter 只做官方 ChatGPT 来源/DOM/协议核验与原结果消息格式适配。Web Flow 持续授权策略与可信 UI 继续归本项目，不向网页或模型开放授权。

**owner、写入与运行环境：** 当前聊天 `01a1a27d-949e-7fd2-b22e-c0213e3c6410`，`main` HEAD `8ec5c9421f61519c2c29158d9da117ba70af411e`。平台写入限 `src/page-events/{web-task-contract,web-task-ingress}.js`、`src/native-agent/chatgpt-{background-adapter,bridge-trigger-gate,fixed-bridge-host,fixed-bridge-page}.js`、原 `src/{sw.js,ui/tool-shell.js,entrypoints/cloud-runner.js,cloud-control/runner.js,platform/host/authority.js}`；项目写入限 `trusted/CurrentTask.tsx`、相关 tests、当前计划与证据。`scripts/bundle-provenance.mjs` 只更新已审查 CurrentTask 的精确 blob，未放宽来源门禁。新增通用内部 fence 位于原 Authority 的安装/停用/卸载写入入口，不成为公开 SDK 或网页权限接口。独立子 agent 仅执行有界账本测试与只读审查，不并行操作浏览器。

其他 owner 的 ChatGPT 文件意图、ScrapyJS、共享 Chat、React 工作台及测试改动均保留。本轮没有修改百度 Controller/任务包、提交、推送、新建分支/worktree/PR、发布或重装扩展。现有 PID 19312 的 dev watcher 及 43119/43120 服务保持原状，未覆盖日常 `dist/development`；观察到日常 SW/可信侧栏产物尚未包含本轮迁移，不能将其当成本轮已验证版本。后续使用前须重查实际路径、ID、serve 连接与产物指纹。

**实现与安全边界：**

- 仅从新的 `auto-task` 准入选择 SW/Offscreen owner。原侧栏手动和已在途请求不转移、不重新执行。固定官方 ChatGPT Site Profile 不签发授权；仍核对完整回复、turn/answer、原聊天 URL、Chrome 顶层 document、七项安装快照、完整参数与精确来源/目标范围。
- 原账本先持久准入，页面确认原 request 后才置 ready；ready 不批准、不重置 consumed。原单槽和 Controller admission 消费一次。确定的候选或任务失配保留拒绝墓碑并允许处理下一候选；读取失败、资源不可用等未知错误保留原状态，不猜测授权。
- 原 Run/Result 按 request、namespace、原 Offscreen document 查回；执行、结果持久化、资源释放、原聊天交付、AI 续答分开记录。持久交付 fence 在发送前建立，ACK 丢失保持 unknown，查询原记录而不补发。页面发送前再次核对原来源、任务、持续授权和该 request 未取消；安装变更在异步最终检查期间由原 Authority 同步 fence 拦截。
- 取消先持久撤销该 request，再通知原 RunHost 取消原 request 的启动或停止已确认相同 Run；不按共享槽猜目标。历史结果仍经原 Authority 读取，拒绝时只展示状态/错误，不泄露原值。
- SW 重建只对同一仍存活 Offscreen owner 的原 consumed 身份对账；更换 Offscreen 或浏览器重启不接管、不重跑。原 `paused_unknown` / 缺失 ACK 不称透明续跑。可信「运行与授权」可查看原身份、结果和 unknown，提示先关闭/撤销，再核对目标网站与原 Run/Result。恢复后的旧文档历史与当前会话回执分开，不能向新聊天送旧结果。

**当前源码验证：** 原 Host/回复准入、后台 Adapter/账本/Ingress、旧普通网站入口、页面桥接、可信 React 展示、Offscreen bootstrap 和原 runner 的 17 个定向文件合计 **319 PASS / 0 FAIL**；原 Authority 安装变更/撤权/停用用例另 **7 PASS / 0 FAIL**。包括新增双独立请求、重复候选、关闭/撤销、任务/来源失配、换聊天、执行 ACK 丢失后重建 SW 对账、交付 ACK 丢失不重发、新 Offscreen 不接管、最终交付时取消及安装变更交错。这里的 Chrome/DOM/执行边界使用注入夹具，不能记为真实网站或权限 UI PASS。相关 JS 语法检查、组件编译及 scoped `git diff --check` 通过；未运行无关全量 CI。日志及源码哈希见[本轮证据摘要](../evidence/background-migration-20261104.json)。

**同候选构建与真实 Chromium 传输：** 在独立物理快照 `/private/tmp/opendesk-webflow-background-a_7ole3z` 使用原 `node scripts/build.mjs development` 构建通过；产物为该目录的 `dist/development`，静态开发包、未连接 serve、非 production。原回执 `evidence/build-development.json`，packageHash `f73280c222dd17c441541cea35129b62ce184f8053c949295329db3852c5f088`，构建期间原回执输入漂移为空；另核对本轮 14 个实现/生成器/审查文件与实际快照字节全部相同。第一次快照缺少已有根 `native-agent/local-project-source-contract.mjs`，补复制原依赖后经原门禁重建通过，未修改产品来适配快照。

自建无登录、无授权、无 Task 的 headless CFT 154.0.8037.92 实测原 SW 启动、原 Offscreen bootstrap、实际 SW `MessageSender` 及原 `stop-owned` ACK，通过且全过程无 Side Panel。实际测试扩展 ID `dnjckkpphhkcclmlklopilmipdjfeamc`；这是本临时路径的 ID，不是日常扩展/Native 配对证据。产物前后指纹一致，launcher 正常关闭本实例并删除本临时 Profile，cleanup PASS。首次驱动绑定早期 SW 目标时 CDP 求值超时，保留 FAIL 与清理证据；随后按既有驱动绑定稳定的原 worker context 后 PASS，没有为此改产品。完整报告在 `artifacts/webflow/background-migration-20261104/runtime-smoke-bound-context.json`；本项仅证明传输，不代替以下实网验收。

| 当前用户验收项 | 源码/夹具结果 | 同候选官方 ChatGPT + 百度 |
|---|---|---|
| 可信 UI 对当前已安装任务/来源/目标一次授权，关闭侧栏后新回复自动执行 | 原授权与后台准入保护 PASS | NOT_TESTED |
| 实际输入、搜索、导航、读取三条结果、持久化、释放、原聊天一次回传与 AI 续答 | 原 Run/Result/交付及分阶段回执 PASS | NOT_TESTED |
| 同一有效授权下第二次独立请求，身份/结果分别正确，每次一次 | PASS | NOT_TESTED |
| 重复候选、关闭/撤销、任务/来源失配拒绝执行 | PASS | NOT_TESTED |
| 导航/换聊天后禁止错误交付 | PASS | NOT_TESTED |
| 执行/交付 ACK 丢失、SW 重建后查询原身份，不盲目重跑/重发 | PASS，含新 owner 拒绝接管 | NOT_TESTED；透明重启续跑未实现或证明 |

**实网阻塞与下一条操作：** 三个已登记 ChatGPT Profile 分别属于 `01a181b4-3c6d-7831-b003-73965362118e`、`01a18c66-2de6-7822-a7b4-96e53c2b2f68`、`01a19d33-48b5-7aa2-8081-86e6de53afac`。最后 status 的桌面锁为空，但 Profile 租约仍在；进程退出或租约陈旧不构成移交。个人 [chatgpt-test-profiles Skill](/Users/shopme/.codex/skills/chatgpt-test-profiles/SKILL.md) 明确“都已占用则报告忙碌，不触发扩容”“不会因超时抢走其他owner”，因此未操作这些实例、强抢租约、另建登录池或发未经授权的跨聊天消息。合法释放/明确移交后，下一条操作是在本 owner 的隔离浏览器绑定本候选，沿可信 UI 核对已安装百度任务与权限并只批准一次，再做下列两轮；如出现验证码、站点限制、权限缺口或未知副作用，停止相应动作并记录，不重放。

**当前版本用户手测步骤与提示词：**

1. 在可合法独占的隔离测试浏览器确认实际扩展路径、ID 和上述候选 packageHash；不要用旧日常产物冒充新版本，也不要重装日常扩展。打开「扩展 → Web Flow → 运行与授权」，检查真实已安装 `baidu.search.top3` 的版本、源码与安装代际。仓库任务包当前为 **1.1.3**，但本轮未读取浏览器实际安装，不能假定二者相同；版本不可用或身份变化时停止，由正常可信流程处理，不复用旧批准。
2. 在可信 UI 审阅并批准来源 `https://chatgpt.com`、任务 `baidu.search.top3`、目标 `https://www.baidu.com/`、完整参数 `{"query":"OpenDesk Browser","limit":3}` 的精确范围，开启自动运行一次。必要的网站权限仍由可信手势批准。生成两个不同候选提示词后关闭侧栏；没有匹配授权时网页应保持待批准，模型文字不构成批准。
3. 在官方 ChatGPT 新对话**只发送一次**[第一轮当前生成提示词](../tests/manual-background-baidu-first.prompt.txt)，不要点击采用/执行。等完整 `opendesk-task` 回复后观察真实百度输入、一次搜索与导航、三条真实结果、目标资源释放、原聊天单条 `opendesk.task.result.v1` 用户消息和 AI 续答。缺少任何一步分别记录，不能用 AI 推断补齐结果。
4. 第一轮明确结束后，在同一聊天、同一有效授权下**只发送一次**[第二轮当前生成提示词](../tests/manual-background-baidu-second.prompt.txt)，保持侧栏关闭，核对两套不同 request / Run / Result，每套仅执行和回传一次。不要复用第一轮 candidateId。
5. 重开「运行与授权」查看「后台原请求与对账」，并从原任务最近结果核对两次持久原值、资源与交付身份。执行完成、结果已核实、释放、交付确认、AI 续答分别看；UNKNOWN 只查询原记录，不换 ID 重跑或补发。测试结束通过可信 UI 关闭本轮自动运行并撤销本轮批准，保留结果供复核。

两份文件由当前 `AutoSettings.tsx` 中原 `ApprovedTaskPrompt` 的生成动作产生，并经原五字段解析器核验；不是浏览器里已完成授权的证据。生成器 SHA256 `9f80d769e386d612176f5ad19acf9a4bc1802bf3e0c692756ea85da2d19d0274`；候选分别为 `wf-872ae43b-b58f-46a8-99d4-5bf97beb3092` 和 `wf-de4f3c44-7abd-42ff-8164-f206c387467e`，均尚未发送。未来测试用过后应从同一可信组件重新生成，不修改或重用已消费候选。本文两轮和拒绝/故障矩阵在真实站点仍未完成，整个迁移不记为已正式验收。

#### 12.21.1 本聊天持续目标与关键测试条件（2026-11-04）

用户明确要求设置目标后，已通过原生 `create_goal` 为本聊天 `01a1a27d-949e-7fd2-b22e-c0213e3c6410` 创建 **active** 目标，无指定 token 预算。目标是：**完成现有 Web Flow 的 ChatGPT 后台迁移，在精确可信持续授权内，关闭侧栏完成两次独立真实执行、保存结果、释放资源及原聊天各一次回传和 AI 续答，并验证拒绝与未知状态不重放。** 继续复用原框架与上述 owner，不新建另一份总计划。状态以原生 `get_goal` 实读为准；本文不是应用状态的替代存储。

以下条件已经写入原生目标。全部真实验收绑定**同一 dev 候选、同一个合法独占隔离浏览器**；源码测试与历史证据单独保留，不折算为实网 PASS。

| 条件 | 具体操作与通过标准 | 设置时状态 |
|---|---|---|
| K01 候选与资源身份 | 重查 main/diff、文件 owner、Profile/UI 租约；核对真实扩展路径、ID、候选指纹/模式、登录，以及已安装任务的版本、源码、manifest、revision、installationId、generation。源码包不当安装证明 | 待重查；已有构建/传输证据，实际安装身份未读 |
| K02 一次精确可信授权 | 通过真实可信 UI 一次批准 `baidu.search.top3`、来源 `https://chatgpt.com`、目标 `https://www.baidu.com/`、完整参数 `{"query":"OpenDesk Browser","limit":3}`，开启后关闭侧栏；缺少网站权限仍走原可信手势链 | 实网 NOT_TESTED |
| K03 第一轮关闭侧栏闭环 | 官方新聊天发送一次当前生成的全新固定协议提示词，不点采用/执行；观察实际输入、一次搜索、导航、三条真实结果；同一 request/Run/Result、持久原值、released、原聊天单条结果及 AI 续答分别确认 | 源码/夹具 PASS；实网 NOT_TESTED |
| K04 同授权第二次独立请求 | 第一轮明确结束后，同一仍有效授权发送第二个新候选，继续关闭侧栏且不再批准；两轮 request/Run/Result 正确，每轮各执行/回传一次。相同查询的数据值可以相同 | 源码/夹具 PASS；实网 NOT_TESTED |
| K05 拒绝与零副作用 | 重复候选、关闭开关、撤权、任务/安装版本或来源失配均拒绝，新增 Run、网站效果、交付为零；保持原单槽与安全链 | 源码/夹具 PASS；实网 NOT_TESTED |
| K06 原聊天及最终交付检查 | 原聊天/URL/document 导航变化不向错误聊天发送；取消、安装或授权变化交错继续拦截；未知交付不补发给替代聊天 | 源码/夹具 PASS；实网 NOT_TESTED |
| K07 执行和交付 ACK 丢失 | 自有隔离环境分别有界验证两种丢失，先查原账本与 Run/Result；执行不换 ID、不启动第二 Run，交付保留 unknown、不重复发送；可信 UI 能查看和处理 | 源码/夹具 PASS；实网 NOT_TESTED |
| K08 SW/浏览器重启对账 | 验证自有 SW 重建后原身份对账；原 Offscreen 存活只查同一 owner。更换 owner 或浏览器重启后，无法确认副作用就保持 UNKNOWN/paused_unknown，不接管、不重跑、不重发 | 源码/夹具 PASS；实网 NOT_TESTED；透明续跑未实现或证明 |
| K09 可复核交付与收尾 | 分别报告源码和真实结果、每阶段身份及一次效果；保留当前提示词/手测步骤；可信 UI 收尾本轮开关/批准，按原 owner 命令清理自有资源；未知动作先对账，不误报清理成功 | 源码交付已有；实网收尾 NOT_TESTED |

**硬条件与完成线：** 核心真实双轮、可信授权、身份与来源隔离、拒绝零副作用、未知不重放必须通过；每个适用条件都有当前候选对应证据才完成原生目标。透明重启续跑不作本轮前提，未实现/未证明必须继续明确列为未完成；不能以 `paused_unknown` 表述为续跑成功。出现 Profile/窗口归属不明、验证码、站点限制、权限缺口或未知副作用时，停止相应动作、记录阻塞并继续独立必要工作，不制造 PASS。

**持续边界：** 保留 main、并行改动、现有 watcher 和日常加载目录；不新建分支/worktree/PR、不提交/推送/发布/重装，不未经授权向其他聊天发消息或抢浏览器。第二 AI、完整多来源管理、production、95 分评分和无关全量 CI 不作前置。319+7 源码 PASS、快照构建及传输 PASS 是上次基线，未因设置目标重复执行；后续仅在变更、失败或证据失效时补相关验证。下一条实际操作为重查合法 Profile/窗口租约与候选身份，再执行 K02–K04；历史占用不构成抢占依据。

**设置目标后的第一次实测入口复核：** 上个目标回合已创建原生目标并固定条件，属于已完成的进展；本回合没有取得新的实网执行证据。14 个实现/生成器/审查输入均与快照相同，171 个产物文件的 packageHash 仍为上述值，无需重建或重复源码测试；PID 19312 及两开发端口仍存活。三个 Profile 租约仍属其他 owner，当前原生 UI 锁改由 `01a1a297-f4bc-7992-b2c9-45fe3161ab4e` 持有。只读核对 `test-chatgpt-03` 原 owner 的最后一轮已结束，其原目标报告 blocked、浏览器正常关闭但租约未释放；其上次页面提示登录过期，不当作当前登录实读。已向用户提出仅移交该关闭 Profile 的明确选项，不包含接管现有 UI 锁，也没有默认批准、代签 owner 或改注册表。目标保持 active；这是创建目标后的第一次实际入口阻塞审计，不提前记 blocked。获得明确移交或合法空闲后再按原管理命令申请，核验正常登录与窗口身份，随后做 K02–K04。证据摘要保存了本次检查，K02–K08 实网仍 NOT_TESTED。

**用户授权移交后的实际进展：** 用户明确回复“移交 test-chatgpt-03 给本聊天”。确认该目录无运行进程后，按用户授权通过原 `profiles.py --owner <旧owner> release --name test-chatgpt-03` 释放，再用本聊天 owner 原 `acquire` 申请成功；仅此 Profile 转移，未手改注册表或接管原生 UI 锁。随后在本 owner 独占 headless 实例 PID 84750/端口 57495 使用原 `check` 检查现有登录：官方 ChatGPT 显示“请稍候…”、`challenge:true`、无账号菜单和编辑器，结果 `NOT_VERIFIED`。没有刷新、循环导入 Cookie、自动点击验证、发送消息或运行任务；原 `stop` 命令已正常关闭本实例，保留本聊天 Profile 租约与登录数据。原 helper 截图只在私有 slot 中，不复制入项目。这是已完成的资源移交和当前登录诊断，不是实网业务 PASS。

当前桌面 UI owner 仍为 `01a1a297-f4bc-7992-b2c9-45fe3161ab4e`，其原生聊天实读 `active/inProgress`，不能按空闲或结束处理。下一步在其正常释放后取得本 owner UI 锁，准确绑定此 Profile 的可见窗口，按网站正常流程处理验证并核对登录；不再以“全部 Profile 被占用”作为本聊天阻塞理由。源码映射另证实日常 SW/可信侧栏主包尚缺本轮迁移，而 ChatGPT 页面桥接已更新；没有操作日常 writer 或把混合产物当成本候选。原冻结静态 dev 候选保持有效，实际业务验收仍须核对加载身份并满足 K01–K09。新外部条件为原生 UI 忙及网站验证，不沿用旧 Profile 租约阻塞次数；目标继续 active。

**移交后的连续阻塞审计结论：** 移交并诊断出网站验证的回合、其后一次实时 owner 等待及本次复核，共三回合均未取得合法原生 UI 使用权及正常登录条件。本次原 owner 的同一 turn 实读仍为 `active/inProgress`（cursor `357db128-ec80-4749-9528-08e3bd0f4fec:8`），不因等待超时判定结束。14 个本轮实现输入无漂移，原候选仍在，没有需要独立继续的已知源码修复或失效测试；未重复启动浏览器、导入 Cookie 或重跑测试。已经通过原生 `update_goal(status="blocked")` 登记，工具回读确认为 **blocked**，不是 complete 或用户暂停；目标全文和 K01–K09 不变。已完成的源码、构建和传输证据保留，实网双轮、拒绝及故障条件仍 NOT_TESTED。`test-chatgpt-03` 继续由本聊天保留、无运行进程，其他 owner 的浏览器和 watcher 不动。恢复须先由原 owner 正常释放 UI，再取得本 owner UI 锁、绑定本 Profile 可见窗口、按网站正常流程完成验证并确认登录，随后从 K01 继续。没有将“设置阻塞状态”当作产品目标已完成，也不以反复查询维持续跑。


#### 12.21.2 新对话续接的实际入口检查（2026-11-04）

本对话 `01a1a2b9-3b15-7a83-9c14-661dee32475d` 首先调用原生 `get_goal`，返回 `goal: null`；随后通过 `create_goal` 建立包含最终后台行为、K01–K09、约束和停止条件的 **active** 目标，未设置 token_budget。原对话目标按用户交接为 paused，本次没有跨对话迁移或改写它，亦未把未完成工作标完成。

当前 `main` HEAD 仍为 `45d561be780374d84b51ec22ff708fa4aeef2775`。本轮 14 个迁移/生成器输入与原已构建快照的字节均相同，复用原源码测试、静态构建和传输证据，没有重复运行测试或独立构建。已阅读实际迁移 diff 和 SW → 原 Ingress/Adapter → 原 ledger → Offscreen Runner/RunHost → Authority → 原聊天交付调用链，没有据此新增另一套实现。

**资源已取得，原生入口仍阻塞：** 用本对话真实 ID 显式 acquire `test-chatgpt-03` 成功，目录及登录态保留，当前没有本对话启动的浏览器。原 `ui-acquire` 返回 busy；最后实读 UI owner 为 `01a1a2b7-4e36-7ae0-8367-5c7086a3325a`，不操作或查询其窗口，不代其释放、不发协调消息。01/02 租约及浏览器保持不动。当前正常登录、窗口/PID/CDP 绑定和实际安装任务身份均 **NOT_READ_CURRENTLY**；旧挑战页不当作当前现场。

**候选接入的具体缺口：** Profile03 的只读扩展元数据仍指向 `ccfcjegpkdlgbclopjmadlcjedelidmf`、仓库 `dist/development`，禁用原因列表为空；这不是运行时安装或开发连接证明。原 writer PID 19312、43119/43120 与输出锁仍存活。本轮沿原 watcher 对自有源码做内容不变的保存探针：cloud runner 与 ChatGPT page bridge 的相关源码映射相同，SW 与可信 tool-shell 的相关源码映射仍不同，且 SW 中缺少本轮后台 adapter。最新磁盘 revision 为 `19daad2a5a34aa96d19e6329cd40e0b684ae5f817cddb4542fe056d23094cb0c`；发布标记存在不能证明全部本轮迁移已经进入候选。未从现有可读信息确认两个入口未更新的原因，不能擅自断言是源码、pin、预算或 watcher 错误。没有停止/重启原 watcher、另起 writer、覆盖产物、重装扩展，亦未把不同 ID 的静态快照加入 Profile03。

本轮证据追加在[原摘要的 continuations](../evidence/background-migration-20261104.json)，实际检查明细为 `artifacts/webflow/background-migration-20261104/current-entry-01a1a2b9.json`。K01 部分完成；K02–K08 当前候选实网仍 **NOT_TESTED**，业务消息/新 Run 均为 0；K09 仅完成本次来源与阻塞记录。旧字段中的 owner/blocked/UI 忙均保留为历史时点，不能覆盖本节。现成两份提示词未发送、未重用，发送前仍须从当前可信生成动作产生新 ID 并核对实际安装任务。

下一条操作仍是：UI 合法释放后取得本 owner 租约并准确绑定可见 Profile03，沿原共享 writer 取得包含后台迁移的当前日常候选（不重装、不绕过刷新保护），核对官方登录与真实安装百度任务，再做可信 UI 一次精确批准、关闭侧栏双轮。若候选更新确实要求改变“不得重启共享 writer”等当前边界，只暂停该动作并明确所需协调；不自行绕过。这个新目标的第一次入口阻塞审计保持 active，未提前设为 blocked 或 complete。


**本新目标的连续三轮入口审计结论：** 首轮完成目标建立、Profile03 申请及日常候选缺口取证；第二轮对当前实时 UI owner 有界等待，仍 active/inProgress；第三轮再次用同一 turn 与 cursor 核对，仍 inProgress，UI 申请失败。最新磁盘 revision `8bd51efe934afb2c4c4ac2eb98e51589a6a5051c7ba677db7cc3cb373e0e5d15` 中，SW/可信 tool-shell 相关源码映射仍旧，14 个迁移输入无漂移；没有独立必要源码修复或失效测试可继续。相同实际阻塞已连续三轮，原生 `update_goal(status="blocked")` 回读确认为 **blocked**，原目标全文与 K01–K09 不变，未标完成。已通过本 owner 原 `release --name test-chatgpt-03` 正常释放未运行的 slot，返回 released；目录和登录数据保留，没有取得或释放他人的 UI 锁。恢复时需重新显式 acquire Profile03 及 UI，沿原 writer 取得当前迁移候选、绑定窗口并核对登录/实际安装任务，然后继续 K02–K04。未启动浏览器、未发送消息、未执行任务、未重跑测试或构建；K02–K08 实网仍 NOT_TESTED。源码、旧构建、传输冒烟与真实验收继续分开。后续停止轮询，不通过重复检查维持续跑。


### 12.22 官方 ChatGPT 图片保存增量：核心链尚未完成（2026-11-04）

**当前结果：官方新图与完整资源字节已证明；P0 固定流程保存、已安装 Native 核验及原聊天单次回传未完成；P1 未开始。** owner 为聊天 01a1a2b7-5802-74d0-944a-7bb6ad5027e8，原生 goal 最后实读 active。沿用本计划、原 Web Flow / 固定协议、Chrome downloads 和 Native files；不新建总计划、下载引擎、授权层或 MCP Tunnel。仅核心开发及必要验证，没有提交、推送、重装、新分支/worktree 或停止他人服务。

**真实来源与本轮新证据：** 在官方 [原聊天](https://chatgpt.com/c/6aea2fc0-db1c-83e8-a953-15eeeed62e12) 只发送一次非敏感生成提示，得到白底蓝色卡通小猫、无文字或球。官方查看器的一次诊断下载已完成；保留原 Downloads 文件，并以 COPYFILE_EXCL 复制到批准目录的 official-source-probe.png，字节相同。macOS ImageIO 完整缓存解码及 CoreGraphics 光栅读取通过：PNG、1254×1254、1,367,957 字节，SHA256 为 0e9ae73bb864c59427f9e13b8ba905abab3f9ef0560fda5dfe1cd94dc4b0b05d。本轮又在原官网页面通过 CUA 操作 Console，对选中 gallery blob 做一次只读 fetch / digest；MIME、字节数、尺寸和 SHA 与官方完整下载逐项相同。先前“两个 blob URL 不同所以原资源映射未知”已被本张图片的字节证据解除，不继续沿用旧阻塞；此结论限当前已核对资源，不宣称任意 blob 都是完整生成图。

**发现与最小实现：** 这是经审计第一方可信功能，业务 owner 为 projects/webflow/trusted/chatgpt-{image-page,images,images-ui}.js；settings.html#chatgpt-images 是原扩展的可信审阅页。继续复用 workspace-chatgpt 来源/回复/草稿入口、NativeConnection / File Workspace Service 和 Chrome downloads。公开下载能力没有可信落盘解码元数据，原 files.read 仅为 32768 字节文本合同，已证明的公共缺口限定为授权目录内只读 files.inspectImage。Browser 原链增补此方法，Native master 的 files_image_unix.go 复用 session / workspace grant / lease 和 descriptor-relative、no-follow、设备及硬链接保护，8 MiB 数据 / 16×1024×1024 像素上限、稳定快照和完整 PNG/JPEG 解码，返回可信路径、尺寸、字节数和 SHA，不传二进制或新增下载器。旧文本读写及 SHA 合同保持。

**本轮实际 DOM 与摘要修复：** 官网助手节点现在仅有单个 UUID 的 data-chatgpt-search-message-ids，其直接父节点有唯一 assistant 角色标题；同一 complete turn 同时含 user / assistant，不能用宽祖先推断角色。共享读取器据此增加窄适配，并保留用户最新轮次、唯一完整代码块、嵌套来源、隐藏/引用、streaming 和请求 echo 检查。图片观察器要求完成的助手、明确 gallery / preview、精确图片 owner，拒绝引用、普通附件、未知 CDN、跨站或非 UUID blob；当前已证明官网形态的 same-origin blob 可作为显式选择。仅对选中资源读取有界流并计算摘要，异步后再查图片、文档、生成状态和尺寸。准备请求固定 expectedSha256；下载前复查同一消息/asset、SHA、字节、MIME、尺寸，独立 Native 读回必须匹配相同 SHA，防止同尺寸不同内容误报成功。固定协议只回显可信页字段，模型不能加 URL、Shell、授权或覆盖参数。

**生命周期与零重放：** 原来源/document、Native session/grant 在最终边界回查；先持久 dispatch / delivery fence，Chrome 另存为使用新文件和 uniquify，已存在或错误文件拒绝。原下载 ACK 丢失、同路径未知结果、回填未知不换 request 绕过或重复执行；输入框草稿导致明确 NOT_DISPATCHED 时允许同一操作 ID 重试，真正 unknown / replay 仍保留 fence；过期仅允许查询原下载/已发送结果。结果草稿不等于送达，只有原聊天可见真实 resultId 才记 received。3 个业务文件仅按精确 Git blob 摘要准入原 settings / transport，UI 不进入 transport，错误目标、变更字节及 symlink 继续拒绝。

**当前运行边界：** 原 PID 19312 watcher 曾自动产出包含图片协议的 settings / transport，仍使用 dist/development，没有第二 writer。完成本轮准入摘要后，仅触发原 watcher 重读配置（配置字节未变、原 PID 保留）；settings / transport 的 5 项适用 source map 输入已与当前源码逐字节相同。该证据证明持续开发产物同源，不证明浏览器已安全重载或 Native 已激活。扩展 ID ccfcjegpkdlgbclopjmadlcjedelidmf 与原 Native doctor / allowed_origins 配对；serve 已连接是上次 UI 观察，实际加载目录未从扩展详情重新证明。已安装 Native 仍为旧 build-cookie-service-20261031-a92036ec。独立官方完整签名 App 已构建成功，位于 Native 仓库 .runtime/tests/chatgpt-images-20261104/native-candidate/OpenDesk.app；主 App、vision / status helper 连续性通过，但 UI helper 从旧裸路径/identifier 迁移为嵌套 App / 新 identifier，整包连续性检查 FAIL。两包完整签名有效；该失败不是主程序签名失败，也不是 updater 强制的 Native 注册拦截，但不能宣称 GUI/TCC 连续性通过。不替换 signed bundle 内单个二进制，不放宽检查器。

**真实链仍有具体阻塞：** 只读核查 Native Host PID 13799 没有可见本地 accepted client、网络连接或子进程，但仍连接共享 Chrome；原 status 不提供全局 idle 证明，不能排除 Chrome-originated pending AI。官方 browser update 要求原 Host/socket 退出，当前未确认所有消费者空闲，因而没有断开、停止或激活候选。另一次 Chrome downloads.download 精确 blob 诊断调出 Save As，但随后 AX 窗口变为 scrapyjs 文件名，未点保存、未猜测归属，结果 UNKNOWN，未重试。尝试绑定本任务扩展标签页时，浏览器安全工具明确拒绝 chrome-extension 协议并禁止换入口绕过；此后停止相关 UI 操作，没有从其他 surface 或命令继续访问。原生 UI 锁已通过本 owner 原命令释放；未知保存窗口和 DevTools 不冒称已关闭。下一条真实操作需要工具允许访问的可信审阅入口，以及共享 Native 连接可安全更新的明确空闲条件；不得通过手改配置、猜测下载归属或中断他人工作绕过。

**验证范围：** 本轮先以失败测试复现摘要冲突、新 DOM 识别和引用图片误选，修复后图片/原 files/共享读取定向文件合计 87 PASS，来源准入定向 3 PASS，语法和 git diff --check 通过。共享读取器子 agent 另报告关联调用方定向合计 130 PASS。之前 Native TestNativeFilesInspectImage 主聊天新运行 PASS，子 agent 报告 files/lease/MCP 定向 race 与 vet PASS（race 有既有 LC_DYSYMTAB 警告），相关 Native 输入未变化，不重复构建或测试。无关 package brand 断言曾失败并保留，不宣称全 CI 通过。独立复查先提出图片 owner 歧义及明确未插入后无法重试两项 MEDIUM，均以失败回归复现并修复；同一 reviewer 复查无剩余具体 HIGH/MEDIUM，3 个定向回归通过。自动验证与源码审查均不替代真实 Chrome 下载完成、已安装 Native 联合核验或原聊天单次回执。

已批准目录仍为 artifacts/chatgpt-images-20261104/workspace，workspaceId 为 workspace-9266be80-75fa-463a-bd51-b63e6444d22d。唯一已核对落盘文件是手动诊断 official-source-probe.png；它不算固定协议保存。原对话未发送固定保存请求或结果，P0 未完成，P1 尚未上传或编辑。安全入口恢复后从原图显式选择 / 新文件路径继续，取得真实下载 ID、独立读回及单次原聊天结果；P0 后再上传同一图做语义编辑、另存并核对原图不变。并行文本协议、后台迁移、共享 Chat 和其他改动保留。本机最新产物/源码摘要、检查与阻塞见[本轮证据](../../../artifacts/chatgpt-images-20261104/evidence.json)。


**连续三轮阻塞审计结果：** 上一目标回合完成真实 blob / 官方原图字节比对、DOM / SHA / 重试边界修复及同源产物，属于 progress。本轮只读复核发现旧 PID 13799 已退出，但 Chrome PID 47748 已自动建立同一旧签名包的新 Host PID 20110，agent.sock 仍由其监听；不是得到安全维护窗口，亦不是新版 inspector 已激活。当前相关 Browser / Native 输入、5 项来源映射及原诊断文件均未变化，没有重复测试、构建、下载、浏览器动作或停止服务。共享 Native 安全更新条件未满足是从原始目标回合至本轮连续三轮的同一真实阻塞，工具禁止扩展协议访问的边界也仍有效，所请求的维护窗口 / 人工接管信息尚未收到。没有剩余可独立推进的必要修复，因此原生 update_goal(status="blocked") 已回读确认为 **blocked**；完整 P0/P1 目标保留，未标 complete 或用户 paused。P0 固定保存 / 已安装 Native 读回 / 原聊天单次回执仍未完成，P1 未开始。停止循环复查，待共享 Native 的安全维护条件及获准可信操作入口实际具备后，再恢复原图的新路径保存链；未知诊断下载只对账、不重放。详情记入本轮 evidence.json 的 blockedAudit。

### 12.23 任务协议可读显示与内部编解码（2026-11-04）

**当前操作与原因：** 用户看到的 `opendesk-task` JSON 将网址斜杠显示成 Unicode 转义。实际 `WebflowAutoSettings` 的“生成 ChatGPT 指令 / 复制指令 / 一次接入能力说明”组件入口复现了该行为：`AutoSettings.tsx` 主动改写全部斜杠，单次指令还额外改写反引号；原五字段解析器已经支持普通网址和合法 JSON 转义。历史为官网富链接和自动化发送见证添加的可见转义，被本轮用户要求取代。

**归属与修复：** Web Flow 组合式应用的固定可信 Side Panel UI，owner 为 `projects/webflow/trusted/AutoSettings.tsx`，按 `opendesk-trusted-sidebar-feature` 处理。显示与剪贴板复用标准 `JSON.stringify`，返回复用原 Bridge / `validateWebFlowTaskIntent` 的 `JSON.parse`；没有公共 SDK 缺口，不新增 Framework API、解码器或安装器。网址、中文及普通标点直接显示，仅保留引号、反斜杠和换行必需的 JSON 语法处理，并在能力说明中要求 AI 同样输出可读 JSON。用户无需手工转码。原严格五字段、任务身份、权限与发送保护继续适用。

**写入与验证：** 修改上述组件、原 `auto-settings-ui.test.mjs`、现用 `protocol-auto-first.prompt.txt` / `protocol-auto-followup.prompt.txt`、README、本节，以及 `scripts/bundle-provenance.mjs` 的该组件一条摘要。组件 Git blob 为 `3868a516fef337d7d7e62698a979538d08806cef`；真实 `describeBundle` 核验仅准入原 `ui/tool-shell.js`，错误 SW / Content / sidebar-tool-host 目标继续拒绝。现有三个行为用例先因可见网址转义而失败，修复后通过；随后 `node --test projects/webflow/tests/auto-settings-ui.test.mjs projects/webflow/tests/reply-admission.test.mjs` 共 43 PASS，覆盖显示/复制、中文/反引号/引号/反斜杠/字面转义值、普通与合法转义 JSON 内部解析等价、安装变化/撤销、唯一完整回复与防重放。原 esbuild 夹具只在内存编译组件。未改旧固定 candidateId 料件、历史证据或并行 background 料件。

**运行与边界：** 保持 main 和全部并行改动，不提交/推送，不替换正式工具 JSON，不启动/停止/重启 watcher，不静态构建或写 `dist/development`，不发送浏览器/模型消息，不重放任务或重装工具。本轮是源码与内存组件验证；日常目录仍为仓库 `dist/development`，实际 Chrome 加载路径/ID、serve 连接、指纹及新源码是否安全应用未重查。真实 Chrome 新显示、粘贴发送及官网 AI 可读输出为 `NOT_TESTED`；production、评分和完整验收延期。后续只核对本次显示与复制变化，不恢复历史双轮执行等无关目标。

**本目标续核：生成 → 官网代码块读取 → 严格解析（2026-11-04）：** 用户明确要求核对对应逻辑、提示词约束与转码风险，并建立完成目标；本聊天已通过原生 `create_goal` 建立本次可读协议目标，没有另建总计划。实际代码改动在 `AutoSettings.tsx` 的 `ApprovedTaskPrompt` / `ChatGPTConnection`：前者删除网址和反引号的额外改写，后者删除能力与批准范围 JSON 的斜杠改写，并增加可读 JSON 的 AI 约束。提示词提高模型输出一致性，程序的标准序列化、原始文本读取和严格校验负责正确性，不要求人工替换文本。

现有链路为 `workspace-chatgpt.js` 从唯一完整助手代码块读取 `code.textContent` → Page / Background 原样传递 `candidateText` → `validateWebFlowTaskIntent` 对原始 JSON 文本解析。各边界会独立校验同一原始文本，不对已经解析的字符串再次 Unicode / HTML / URL 解码。旧 `opendesk-request` 手动 Bridge 的提示词属于另一协议，本轮不改。独立只读 reviewer 未发现本轮具体 HIGH / MEDIUM 问题；该结论不替代官网实测。

在原 `reply-admission.test.mjs` 增加真实读取器与解析器联合回归：6 类参数 × 5 种合法 JSON 表达共 30 项子用例覆盖中文 / emoji / 组合字符、标点、字面反斜杠、实际控制字符、HTML-looking 数据与百分号文本；分散高亮文本节点合并后保持原始字节及解析值。另有 7 项子用例拒绝非法转义、Unicode 解码后重复键、二次编码 / Markdown / HTML 实体网址和超长 JSON，全部在授权或派发前失败。两份定向测试文件合计 **82 PASS**；随后发现并行 listener UI 源码变化，仅重跑本次显示 / 复制 / 能力说明 / 联合解析相关选择，**42 PASS**。没有为了本轮新增失败而改原生产解析器。

真实无界面 CFT 154.0.8037.92 中，通过原组件及真实解析器完成生成 → 显示 → 原复制按钮 → 解析 → 新候选检查，标准 JSON 与合法斜杠转义解析值一致，中文、emoji、引号和字面反斜杠保留；授权 / 执行边界调用为零。安装、任务目录与剪贴板由夹具模拟，不是已安装扩展或系统剪贴板的证明。该组件候选为上文 `3868a516…` 源码；报告与截图位于 `artifacts/webflow/readable-json-01a1a54b/`。本 owner 正常申请已有空闲 Profile03，官网停在挑战页，未发送任何消息或任务；已正常关闭本 owner 的浏览器并释放租约，保留登录目录，没有操作其他 Profile 或 UI 锁。

**当前应用边界：** 本次只读检查时，`dist/development/ui/tool-shell.js.map` 中该组件尚未与本次源码相同，锁文件记载的 PID 35137 已退出，43120 没有监听；同时其他 owner 正在修改同一文件的 listener 功能，源码已变化为 `2c16c6a6…`，原精确准入摘要仍为已复核的 `3868a516…`。这是检查时点的混合开发状态，不证明已安装扩展收到修改，也不授权本聊天替其他 owner 审核并更新整份文件摘要。保留并行变化、原输出和来源围栏，不启动新 writer、不覆盖产物。并行 owner 完成其源码与摘要集成后，沿正常持续开发入口安全应用；本次不恢复双轮任务、正式安装或 production 验收。官网 AI 本轮可读输出与已加载扩展的新链仍为 **NOT_TESTED**；已完成的源码及组件验证与这两项未测边界分开记录。

**本目标收尾状态：** 源码修复、定向解析验证及真实 Chromium 组件验证已完成；原生 goal 保持 **active**，未把尚未进入日常产物的变更或官网受阻链标完成。15:05 CST 再次只读检查时，并行源码已变为 `f771f366…`，原准入摘要未变；日常 source map 中仍没有新的可读 JSON 逻辑。继续所需的是并行 UI owner 完成当前候选及精确摘要集成，然后核对正常开发产物与已加载扩展；官网挑战解除前只记录未测，不重发任务。本聊天停止修改共享组件和准入摘要，保留本轮回归与记录；单次状态摘要为 `artifacts/webflow/readable-json-01a1a54b/status.json`。没有重复构建、重跑无关测试或抢占并行资源。

**连续三轮同一阻塞的审计结果（15:14 CST）：** 前轮完成源码与回归后，在两次原目标续跑中再次核对同一 UI 文件、精确准入和日常候选，并通过 `wait_threads` 确认实际 owner 聊天「Web Flow 监听状态与后台闭环（95+）」仍为 active / inProgress；等待超时未当作任务退出或重启理由。该 owner 仍在修复独立审查发现的未知回传 / 安全刷新问题。本轮先后检查源码 `f645ed7e…` / `27d7e6f5…`，均与原准入摘要 `3868a516…` 不匹配，日常 `ui/tool-shell.js.map` 已缺失，开发锁与 43120 监听均不存在；缺失产物只记为当前不可用，不推断损坏原因，不自行恢复共享 writer。没有剩余可独立推进的必要源码修复；源码生成、解析、防重放与组件证据复用，不重复测试。本目标原文保留，原生 `update_goal(status="blocked")` 已回读确认为 **blocked**，未标 complete 或 paused。待当前 UI owner 完成审核及源码/摘要集成、正常日常候选可用后，恢复本次已加载扩展的显示 / 复制 / 读取核对；官网挑战未解除仍记录 NOT_TESTED。实读状态与恢复入口追加在上述 `status.json`，此后停止循环等待，不占用其他浏览器、输出或文件。

**用户恢复后的首轮核查（15:21 CST）：** 原生目标已由用户恢复 active，阻塞计数重新开始。实读源码仍为 `27d7e6f5…`、准入仍为 `3868a516…`，日常 source map / 开发锁缺失，43120 无监听；通过同一实际 owner 的 `wait_threads` 句柄确认其仍为 active / inProgress，独立复审后的安全刷新竞态仍在处理，原生 UI 租约现由该 owner 持有。完成一次 45 秒有界等待，没有把超时当任务退出，没有另起 writer、占用浏览器、复跑已通过测试或扩大写入。目标继续 active，完整范围不变；本轮为 verified wait，当前精确句柄及恢复审计已写入原 `status.json`。

**恢复后的三轮审计结束（15:25 CST）：** 恢复首轮及两次续跑均以当前文件和同一 live peer 句柄核对，源码 `27d7e6f5…` / 准入 `3868a516…` 持续不匹配，日常 source map 与开发锁缺失、43120 无监听；peer 仍 active / inProgress，未完成候选集成。前轮为 verified wait，超时没有被解释为退出；本轮没有其他必要独立修复可做。原生 `update_goal(status="blocked")` 已再次确认 **blocked**，完整目标与官网 / 已加载扩展未测项不变。当前候选与来源摘要集成完成、正常开发产物可用后再恢复；不继续循环查询，不覆盖共享文件 / 输出，不另启 writer 或重放任务。准确审计与恢复条件保留在原 `status.json`。

**再次恢复后的实际进展（15:31 CST）：** 本轮先确认原 owner 仍 active，再沿其实际开发进程等待，未另起 writer。原 owner 已将当前组件精确准入更新为 `27d7e6f577f161a5cb5b86f195c3c6775d4b84ee`，并通过原 `npm run dev` 启动 PID 87636 / 43120；此前的摘要与缺失产物阻塞已解除。日常候选 `8844987b8b6c806d43c1292dbd40a867a05c0e3e6e67a59063af5f3827b3a3cc` 的 tool-shell / page bridge / SW 三份文件 SHA 与同一前后稳定 revision 匹配，适用的组件、原回复读取器、五字段解析器和 Background adapter 共 8 项 source map 逐字同源，可读 JSON 已进入实际开发产物。鉴于并行监听 / 准入输入已合并，重跑本次相关 42 项显示 / 复制 / 合法与非法 JSON 联合检查，42 PASS / 0 FAIL；未跑全组 CI。本轮属于 progress，goal 已由用户恢复并保持 active，不能继续沿用旧 blocked 结论。当前原生 UI、Bridge 及开发输出由同一并行 owner 管理，已加载扩展身份 / revision 与官网本轮显示 / 回复读取仍待合法入口实测，未发送或重放任务。固定候选证据为原目录 `development-candidate.json`，最新状态同步至原 `status.json`；磁盘同源不等于浏览器已加载。

**读取到授权准入的取值回归补齐（本轮 progress）：** 原 30 项合法表达用例只验证回复读取与五字段解析，还不能直接证明批准范围和实际 Controller 提交保留同一字面值。本轮仅扩展原 `reply-admission.test.mjs` 夹具的参数输入，并新增三种表达的联合行为用例：可读 JSON、JSON 斜杠转义、Unicode 斜杠转义分别经过原 DOM 读取、持续批准、持久准入、Controller 最终校验，中文 / 引号 / Windows 反斜杠路径 / 字面 `\u002f` / emoji 均保持原值，模拟提交各只调用一次；再提交被原防重放拒绝。先把参数中的字面转义错改成斜杠，最终准入会以 E_BRIDGE_CONTEXT 拒绝、零模拟提交且未消耗原提交围栏，随后原值仍可成功。原回复准入文件完整运行 **59 PASS / 0 FAIL**，含原撤权、来源与最终回答变更围栏；没有生产解码器或权限改动，没有真实任务执行。本轮继续 active。

当前原生 UI owner 已能打开侧栏，但其最新实读进展报告 Chrome 对原聊天仍返回导航中，精确文档尚未确认；因此不能把源码 / 产物 / 夹具通过当作当前官网完整链。保留并行 owner 的浏览器和 watcher，不替其刷新或改用另一个文档重放。旧 8844987… 是已核对的磁盘候选；随后其他产物产生的新 revision 不自动继承浏览器已加载证明，也不触发本聊天重复构建或无关测试。

**当前仅剩实站入口阻塞（15:43 CST）：** 原 59 项授权准入回归及界面 / 解析验证后，又在连续三轮目标回合核对同一实际 live owner 与入口。原 owner 已正常恢复开发 writer（当前 PID 93582 / 43120 LISTEN）；组件源码 / pin 均为 `27d7e6f5…` 且当前 UI source map 同源，旧“摘要或产物缺失”阻塞已解除，不再沿用。最新磁盘 revision 为 `1c9ace397e7a4f5f364891c351208e1b241add32171280a649d43fb6323a57b5`，没有据此宣称浏览器已加载。真实浏览器 UI 租约仍由同一 active / inProgress owner 持有，旧文档监听恢复和原请求对账尚未交出可用入口；本聊天不能独立确认当前官网完整链。没有其他必要源码修复或失效测试可独立推进，原生 `update_goal(status="blocked")` 已确认 **blocked**，完整目标及官网 / 已加载扩展的未测要求保留。等待合法可用入口和精确候选 / 文档身份后继续本次显示、复制和读取验证，不重放旧请求、不接管浏览器、不重启服务；当前逐项状态记录在原 `status.json` 的 runtimeAudit。

### 12.24 系统 Chrome 实测失败与状态 UI 续接（2026-11-04）

用户已明确允许控制已有系统 Chrome，并在看到“网页监听器未就绪，请刷新当前空闲对话”后要求在 Web Flow 中以图标、颜色及文字明确显示状态，采用 95 分以上方案，创建新对话继续完善。该最新要求覆盖旧 Profile03 限制和评分延期；仍不自动进入 production、全量 CI 或压力验收。

本聊天 01a1a2b9-3b15-7a83-9c14-661dee32475d 使用 /Users/shopme/Applications/Google Chrome.app、原 dist/development 与实际扩展 ccfcjegpkdlgbclopjmadlcjedelidmf。经原打包器生成、36 项定向 UI/恢复用例通过后，在正常可信导入审阅中安装了 Web Flow 0.3.9 候选；工具目录正式包仍 0.3.8，未晋升。已安装 baidu.search.top3 实读为 1.1.2、revision 1、generation 2，原精确持续授权有效、自动开关原已开启，本聊天未改授权。0.3.9 手动任务 pin 为 1.1.3，不能当作实际安装证明或强制升级依据。

在自有官方聊天 https://chatgpt.com/c/6aead398-7780-83ee-a9d8-9e296034aaa7 关闭侧栏后，一次发送新候选 wf-084e05c5-0230-44fc-9ecb-4f94cea6e759，官网返回完整五字段 JSON，随后出现 E_BRIDGE: Extension context invalidated。没有观察到百度执行、结果或回传；原持久账本尚未确认，不能把“未观察到”记成零执行。未重发、未重放；一次原生刷新点击也未证明文档已刷新。失败截图为 artifacts/webflow/background-migration-20261104/first-context-invalidated.png。下一步先只读核查原 request/Run/Result 与当前监听握手，再完善可信可访问状态和安全恢复，不能靠盲目刷新、重发或换 ID 重跑恢复未知请求。

page 业务已被并行 owner 迁至 projects/webflow/trusted/chatgpt-bridge-page.js，旧 src 文件仅兼容 re-export；保留该迁移、可读 JSON、legacy overlay 清理及其他并行改动。当前磁盘 revision 为 09b5eb092fa30e3caf222df68ce55be9c2fd6e9af55168186f63522ebae046fa，但当前浏览器同版尚未重核。共享 watcher lock 仍记 PID 35137，交接时该 PID 未存活；未启动第二 writer、重启服务或覆盖输出。

原生 UI 锁已通过本 owner 原命令正常释放；Profile03 自有进程停止、租约释放，保留登录目录；系统 Chrome、自有测试聊天和现有授权留给接收方，不关闭他人窗口。当前聊天原生 goal 实读仍 active，未完成、未暂停，工具不能改写正文；最新系统 Chrome 与评分要求尚未同步进旧 goal。创建新对话不代表生命周期已迁移，移交确认后旧聊天不重复操作该业务、浏览器或输出。独立评分尚未执行（NOT_SCORED），真实无侧栏双轮及后续拒绝/ACK/重启条件仍未完成。详细身份与事实追加在 background-migration-20261104.json 的最新 continuation；创建及首条正文核对结果随后另记。


### 12.25 可信监听状态、安全恢复与原生工具阻塞（2026-11-04）

**核心流程续接（2026-11-05，owner `01a1abf9-e767-70d3-b041-a2e291b20c24`）：** 当前阶段仅为核心功能与最小验证。开始时 `main=865064af`、工作区干净；旧 writer 93582 已退出且两个端口空闲，由原 `npm run dev` 和 OS 输出守卫正常恢复为 PID 34246，未手删锁或静态构建覆盖。固定输出仍为 `dist/development`，首次编译成功；真实侧栏确认原扩展 ID、开发服务已连接及 live revision `9121af7f…`。收尾发现该 writer 约602秒后因 Node 默认约4 GiB堆耗尽退出（exit 134），确认无其他 writer 后按本节既有恢复方式，以进程级 `NODE_OPTIONS=--max-old-space-size=8192 npm run dev` 恢复为 PID 35291，不改配置。第二次恢复后的 Chrome 连接未重读，不沿用第一次观察冒充。Bridge 的首次磁盘摘要与 marker 相同，三个相关业务源指纹未变；没有重复源码测试或修改业务代码。实际加载目录未在 Chrome 详情重查，连接成功不代替闭环成功。

本轮独立新聊天 [确认接入规则](https://chatgpt.com/c/6aec8b7a-a48c-83ee-8879-e9044c0ad01e)（tab 560069845）已完成一次可见能力说明，随后仅发送一条普通需求“请通过 OpenDesk 用百度搜索 OpenDesk Browser，返回前三条自然网页结果。”复用现有有效精确批准，不修改授权。发送见证、完整候选 `wf-9c6d4f2a-7b81-4e35-a920-6f1c8d3b5e74`、交给框架后台的状态和真实百度搜索标签已观察，关闭侧栏截图也已取得；空白页 AX 和该截图未见旧浮层。本轮未做 DOM 节点计数或五场景，不能把一个可见候选等同于后台单次执行证明。

关闭后侧栏未经本轮操作切到 Cookie Editor，前台又换至另一个 Chrome 窗口的账户设置，实际操作者未知；已停止全局输入、用原命令释放自己的 UI 租约，并发出异步资源协调问题。CUA 可列出本轮标签，但精确绑定仍超时，没有改用 shell/CDP 绕过。原 request/Run/Result 尚未读回，百度业务正文、持久结果、released、原聊天唯一交付和 AI 续答仍未核实；当前请求保留 **UNKNOWN，只读对账，不重发或换 ID 补偿**。下一条操作是在不冲突的 UI 时段，通过原聊天“当前任务 / 原请求记录”取回同一请求身份并继续核对。没有修改 Native、安装、权限、来源 pin 或旧 UNKNOWN，没有恢复 production、评分和全矩阵。8 GiB 恢复后的日志已到 RUNNING，35291 存活并独占监听 43119 / 43120，marker 仍为同 revision；服务保留运行，不据此宣称长期稳定。详见[本轮核心记录](../evidence/core-flow-20261105-01a1abf9.json)。

**旧浮层退役验收接收差量（2026-11-04，owner `01a1a61c-d772-7e00-b69f-e5449bfd6409`）：** `WF-LEGACY-CHATGPT-OVERLAY-RETIREMENT-ACCEPTANCE` 沿用本节，不另建总目标。系统 Chrome 独立窗口 560069843 / tab 560069844 首次打开 `https://chatgpt.com/`，定向 DOM 实读旧节点 0、旧标题 false、空草稿；截图未写入即超时，随后定向 DOM 读取也超时。实际运行候选与 serve 尚未关联，其他四场景、真实初始化次数及当前候选任务闭环仍 NOT_TESTED。Native 独立任务已交付；本轮原扩展 ID、日常加载路径、manifest Origin 及显式连接的 ready / nativeConnected / enabled 已只读核对，不把连接成功当 Task 成功。磁盘候选 `9121af7f…` 的 Bridge 摘要、源码映射及 Page 精确 pin 同源，未覆盖 watcher 输出。

本轮五个受影响文件首跑 109 项中 104 通过，5 项仍假设批准后等轮询或固定旧文案。仅调整 `chatgpt-bridge-cancel-page-r21.test.mjs` 的测试时序：先保持回复未完成再批准，核对取消后零执行；显式批准后无需轮询即可执行一次。修后该文件 28/28、exit 0，前后源码指纹稳定；其余 81 项沿用首跑通过结果，未变旧面板 2 项复用历史记录，不将这些数量说成一次全绿运行。独立模块诊断在当前 Page 仍得到 2 监听器 / 2 interval / 0 挂载 / 0 任务；它证明模块间单例缺口，不证明真实 Chrome 重复执行。Page / sidebar 测试 / 单项 pin 继续归 listener owner，本轮未抢写。未知候选均未重发，本轮新业务发送 0；原暂停 goal 未改变。七个独立视角为 60 / 88 / 76 / 86 / 85 / 58 / 62，合计 515，平均 73.57，未达到 95；扣分依据与未决项见[独立复核](../evidence/legacy-overlay-retirement-20261104-01a1a61c/reviews.json)。准确来源、初跑失败、修后日志、Native 配对及未测边界见[本轮证据快照](../evidence/legacy-overlay-retirement-20261104-01a1a61c/acceptance-snapshot.json)。取得不冲突的 UI 时段并恢复本任务定向读取后，下一步仅先核对当前加载候选、打开历史聊天并记录旧节点，不自动重放未知请求或扩大验收。

本轮 owner 为 01a1a556-e7f9-7040-a201-f29deff0fd7a。用户要的监听状态已接入可信 Web Flow 头部：图标、颜色、文字和辅助技术状态同时表达；监听、授权、执行及交付分别核验，未知原请求保持独立记录。当前文档需通过一次新 nonce 握手，导航或迟到回复不能沿用绿色状态。刷新须真实用户手势、影响确认、一次性短时挑战和末次页面 / Native / Provider 空闲检查；刷新派发后的传输错误也保持准入围栏到挑战失效，不重试。原 history 成功才显示查询 URL 与数量，空数组明确不等于零执行。

**当前真实用户操作证据：** 恢复原 npm run dev 的缺失产物后，原系统 Chrome 以原扩展 ID ccfcjegpkdlgbclopjmadlcjedelidmf 显示开发服务已连接，live revision 为 1c9ace397e7a4f5f364891c351208e1b241add32171280a649d43fb6323a57b5。日常目录仍为 dist/development。前一自有 writer 因 Node 默认 4GB 堆上限退出，确认无存活 writer 后以同一入口、进程级 8GB 堆恢复，现为 PID 93582；服务留运行，不改安装、路径、授权或模型路由。Bridge / tool-shell / SW 的 SHA 与同版 marker 一致，9 项相关 source map 内容逐字等于当前源码。

旧会话的原请求 history 查询成功，当前精确 URL 返回 0 条；UI 如实显示“未找到记录不代表旧任务未执行；不会重跑或补发”。Developer 可见 Run 1f5f0a70-1fab-4d51-b143-476ac75cf6c1 的结果时间为昨天 2026-11-03T12:42:30.809Z，不能关联今天旧 candidate wf-084e05c5-0230-44fc-9ecb-4f94cea6e759。旧候选永久保留 UNKNOWN，本轮没有重发、补跑、交付或换 ID 重试它。原 tab 560069827 的浏览器自动化归属仍是前一会话；未转移。

新建的同一历史聊天文档 tab 560069829 已原生显示“监听就绪 / 任务工作状态：空闲”，旧浮层不出现；旧回复按历史 / 未见证基线处理，没有新请求。安全刷新影响确认和确认按钮初始焦点已观察，点击一次后导航进入 pending，**未证明重载完成或重新握手**。另建 tab 560069830 打开 ChatGPT 新聊天，仅准备不含任务协议的消息；中文输入丢字、paste 及后续应用状态读取连续超时，未点击发送。当前草稿内容未核实，不得把这一环境阻塞归因为任务源码缺陷。本轮新任务候选提交数为 0。

**定向源码验证：** 核心七文件 159 PASS / 0 FAIL；最后 historyRead 增量两文件 43 PASS / 0 FAIL（覆盖前组中的部分测试，数量不相加）。受影响 JS 语法和定向 diff 检查通过。独立审查已关闭所审源码中的 HIGH / MEDIUM，并认可三项精确 provenance pin；审查者未独立操作 Chrome。证据见 [listener-recovery-20261104.json](../evidence/listener-recovery-20261104.json)，含候选 SHA、source map 同源和原生事实边界。没有重跑全量 CI、生产构建、正式包晋升或提交。

**未完成与接续：** 关闭侧栏的新业务两 Run、原 Run/Result 持久关联、资源释放、原聊天单次交付与完整刷新恢复仍未完成；整体目标不标完成，评分为 NOT_SCORED，不能宣称 ≥95。新验证必须是明确独立的新业务请求，不能补回旧 UNKNOWN。退役 owner 01a1a547-87d1-7432-9ea2-7ad0b7016f09 继续负责五场景和真实初始化次数；独立模块重复初始化探针只证明组件加固缺口，不是当前产品实际重复注入证据。原生 UI 已按本 owner 官方命令释放，返回 native_ui_owner: null；本轮停止原生操作，保留系统 Chrome、所有授权、并行 Profile 与服务。旧原生 goal 的生命周期没有由本轮迁移或改写。

**接收对话实查（2026-11-04 17:14，owner `01a1a5d2-c10d-72a1-9740-4ee3204666fc`）：** Page 基础 blob 仍为 `dd8b7c56…`，已有两项安全修复补丁的 `git apply --check` 通过但尚未应用；退役 owner 最新 completed 回合只释放 UI，未明确移交 Page / 测试 / 单项 pin。已就这三处提出最小移交问题，等待明确答复，未修改产品源码或重复有效测试。原 writer PID 93582 存活，磁盘 revision 仍为 `09f51995…`。只读核对系统 Chrome PID 47748、Default 的扩展路径 `dist/development`、原扩展 ID 和 Native manifest allowed origin 一致；Native Host PID 15514 的父进程为该 Chrome。此配置与进程证据不等于 live serve / revision 通过。只读 AX 显示“需要刷新当前对话”，刷新因无法确认页面安全而禁用。另一个 listener UI 对话 `01a1a5c2…` 正在处理该真实握手步骤，不并发操作其窗口或发送候选；本对话没有取得 UI 租约、点击、输入或导航。两轮执行及完整刷新仍 NOT_TESTED，评分 NOT_SCORED，旧 UNKNOWN 未触碰。细节追加在原 [进度证据](../evidence/listener-recovery-goal-progress-20261104.json) 的 receivingThreadAudit；旧 goal 生命周期未改变。

**三处移交后修复（2026-11-04 17:22，同接收 owner）：** 用户明确移交 Page Bridge、`sidebar-bridge.test.mjs` 和该 Page 的单项 provenance pin 后，重新核对基础摘要并应用已审查补丁，Page blob 为 `30aae9e6d3b422624a0f5c95b062eebfc6daaadd`，与最终审查候选相同。未结束的原生发送拒绝刷新；Navigation `navigate/currententrychange` 同步作废旧挑战并绑定导航代次与 currentEntry.key，缺少观测能力时保留只读握手但拒绝刷新，dispose 清理监听。实际产品三文件定向 76 PASS / 0 FAIL；实际 Host/Page 三个集成场景均拒绝刷新，reload / Run / delivery 各为 0；固定来源保护另 3 PASS / 0 FAIL。原 writer PID 93582 首次增量因缓存旧 pin 被门禁拒绝，仅通知其重读字节未变的配置后，原进程发布 `264c5f5669aaf611aba7292ba4ad8c1b500d21ed5b4426d814efc3fa2fbf51f4`。Bridge SHA 为 `56b65e739391da219719022b8d68f30408a65146edead2785b9e735c57d1a90d`；Bridge / tool-shell / SW SHA 均匹配 marker，9 项相关源码映射匹配当前源码。取得本对话 UI 租约后只读发现另一 listener 对话仍在同一 Chrome 的 DevTools 中操作，未点击或输入，已释放本租约；请求一次跨对话协调消息的明确授权。源码问题已在组件层修复，真实 isolated-world Navigation、安全刷新新文档握手、关闭侧栏双轮与独立评分仍 NOT_TESTED / NOT_SCORED；未提交、推送、重装或晋升正式包。

### 12.26 事件驱动监听与异步完成唤醒（2026-11-04）

本轮 owner 为 01a1a58c-a62a-7791-82d3-905abbce979c，用户要求优化看起来依靠刷新的监听。实际发现正常发送已有可信原生手势见证和 DOM 观察，但观察器只记录发现，准入仍由 850ms 轮询推进；输入属性、部分完成标记及 body 替换也可能等到轮询。刷新不是执行入口，历史 / 未见证提示是在阻止错误补跑，不能为消除提示而恢复旧候选。

**最小修复：** 归属为现有第一方可信 Content 模块 `trusted/chatgpt-bridge-page.js`，不新增 SDK、Host 或安装器。DOM、输入、可见性、焦点及导航事件合并唤醒原检查函数，观察稳定的 documentElement 并补齐影响消息 / 输入资格的属性；只保留 5 秒巡检处理缺少事件的路由或属性变化。观察器仍立即捕获首发的临时路由用户消息，准入前继续精确复核。异步准备、执行、取消及交付结束时检查等待中的新请求；后台交付必须在原 owner 状态落定之后再唤醒。自有 UI 的 DOM 变化不触发反馈循环，dispose 移除事件并拒绝排队回调。事件不创造发送见证、权限或重放许可，UNKNOWN 保持原围栏。

**验证与复查：** 新增本项目 `tests/listener-events.test.mjs` 的 9 项行为回归，保留真实 discovery / admission，仅模拟 Chrome 传输与 Node 无法提供的原生手势；测试不触发定时器，证明完整新回复直接准入、streaming / 非可信发送拒绝、两种执行 owner 只执行一次、延迟完成接续而 UNKNOWN 阻止、后台真实交付状态机完成后立即接续、输入属性 / body 替换和 dispose。先用失败回归证明轮询依赖及交付落定竞态，再完成修复。联合原首发、回复准入、Sidebar Bridge 与发现回归 **153 PASS / 0 FAIL**；固定来源准入 **3 PASS / 0 FAIL**，继续拒绝错误 bundle、变更字节及 symlink。根发现夹具仅补齐真实 runtime.getURL mock，以适配并行 owner 的恢复握手；保留其新增后台测试。相关 JS 语法检查通过。独立 reviewer 最终未发现本轮剩余具体回归；未重复全 CI、production 或评分。

**运行与并行边界：** 保留监听恢复 owner 的可信 UI、握手 / 安全刷新及后台迁移。源码精确 pin 同步至 `scripts/bundle-provenance.mjs`，未放宽来源检查。原日常 writer PID 93582 曾因缓存旧摘要拒绝新 bridge；本轮仅通知同一 WXT 配置 watcher 重读（配置字节未变、Node PID 保留），未另起 writer、覆盖 dist、重装或修改授权。同一 PID 已发布开发候选 `09f519953ed11d693d165b444078822bf49ba2b6d5760043d1a678246d62ca9e`，页面 Bridge 的 source map 与当前源码逐字相同，文件 SHA256 `b61d21e9da463e8a3e9774a3bbc2c442196e71f7bf0b16d84c47a01cfa6c7efb` 与同版发布标记一致，配置重读后无构建错误；该证据与 Chrome 已加载 / 新任务实跑分开。本轮未占用原生浏览器、发送新业务或重放旧请求，真实 Chrome 新候选与后台双轮仍 NOT_TESTED。本轮无提交 / 推送，不接管其他聊天的 goal 或验收。

**真实 UI 续接首轮（2026-11-04，owner `01a1a5c2-71a3-78b0-accd-0d78aaf4dbcd`）：** 下一条用户操作仍是在合法自有 ChatGPT 聊天正常发送新需求，验证完整回复无需刷新即可自动执行及回传，再验证第二条独立需求接续。本轮在 `main` 只读重核：writer PID 93582 存活，日常目录仍为 `dist/development`；稳定磁盘候选仍为 `09f519953ed1…`，Bridge 的精确 Git blob pin、source map 原文、bundle SHA256 和发布 marker 全部一致。相关输入未变，复用上轮定向回归证据，没有重复测试、构建或修改业务源码。这些事实仅证明源码与磁盘产物，Chrome 实际加载路径、ID、live revision、serve 连接及现行安装 / 批准均未由本轮 UI 核验。

原生 UI 租约实读由 `01a1a56c-cc26-7062-936a-0d118040a842` 持有；该 owner 的原生聊天状态为 active / inProgress，正在合法操作其 CFT。一次 45 秒有界等待后，官方 `profiles.py ui-acquire` 仍返回 exit 1 / `native UI busy; do independent work, retry after owner releases`。本轮没有调用浏览器控制、接管窗口、释放他人租约或发送跨聊天消息，新业务发送数为 0。当前阻塞为 **BLOCKED_UI_LEASE**，不归因于监听源码，也不声称真实 UI 通过；双轮 Run / Result / released / 原聊天单次交付继续 **NOT_TESTED**。旧 `wf-084e05c5-0230-44fc-9ecb-4f94cea6e759` 继续 UNKNOWN，没有重发或补跑。合法 owner 释放后，由本聊天申请自己的 UI 租约并沿上述核心操作继续；不循环查询维持续跑，不恢复 production、评分或全矩阵。准确候选、租约失败与恢复条件保存在本机 `artifacts/webflow/listener-ui-01a1a5c2/status.json`；本轮未提交 / 推送，也未改变其他聊天的 goal 状态。


**用户纠偏后的真实 UI 推进与参数校验修复（2026-11-04，同 owner `01a1a5c2…`）：** 用户明确 Skill 是可调整的协作指导。本轮已把个人 `chatgpt-test-profiles` Skill 改为按实际资源冲突协调：精确绑定的只读 / 独立页面工作继续，全局焦点与原生弹窗按实际占用串行；不抢注册表、不释放他人租约、不绕过工具明确拒绝。补充原生 app 句柄不等于新建 tab，输入前核对实际窗口 / 标签组 / 选中标签与 URL，超时后先核对部分执行结果。本轮确曾发现原生前台窗口与 API 新建 tab 不同，已纠正；不把纠正前窗口的观察当作新文档证据。原 `BLOCKED_UI_LEASE` 保留为历史申请结果，已不代表本轮整体进度。

在系统 Chrome 的自有 `🧪 Web Flow 自动监听` 组、实际 tab `560069838`、原聊天 `https://chatgpt.com/c/6aeaf6d1-da80-83e8-8e7f-ccfe26c957e3`，完成一次能力说明，再正常发送一次“百度搜索 OpenDesk Browser / 前三条自然网页结果”。核对扩展实际 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、日常加载路径 `dist/development`、serve 已连接、live revision `264c5f56…`；既有 Task 1.1.2 / 精确参数批准有效且未更改。新文档显示监听就绪，原生发送被见证，完整 AI 候选 `wf-8d7c2a91-4e63-4f20-a85b-91c6e3d702bf` 无需刷新 / 重新检查即自动识别。随后当前任务显示 `E_SCHEMA：IndexedDB operation failed；未自动重试` 和“当前候选（尚无任务请求）”；原聊天账本查询为 0，不能据此推断零执行。没有第二条需求、手动采用、重发、补跑或交付；原旧候选 `wf-084e05c5…` 继续 UNKNOWN，新候选也保留未知围栏。原标签页已保留续接。

**最小修复及定向证据：** 真实入口失败触发了现有 `src/native-agent/chatgpt-background-adapter.js` 的实际 verifier 回归，先得到 4 项失败：完整参数经 parser 排序为 `limit/query`，manifest 归一化为 `query/limit`，原 `JSON.stringify` 比较误判缺参；事务内普通 Error 又被原 storageError 包装为相同的通用 IndexedDB 错误。仅复用原 `canonical` 作值比较，并使用现有 `FoundationError` 保留校验错误；未改数据库、Host、权限、安装或未知重放逻辑。新增本项目 `tests/background-task-verification.test.mjs`，联合原后台 ledger / ingress 共 **30 PASS / 0 FAIL**，覆盖完整参数、遗漏默认参数、安装 pin 变更、精确站点、额外字段、固定 limit、停用和缺失安装，以及原未知 ACK 不重试。相关 JS 语法与定向差异检查通过。此夹具运行实际 verifier / 安装完整性检查和原存储错误投影，存储与资源为 Node 本地夹具，不宣称真实 IndexedDB / Native 成功。

原 writer PID 93582 持续存活，自动发布开发产物 `c86970ed333d3ab0f9090b640ceb612ca83dca774f0ac7d128a21af308115661`；SW SHA256 `cb2c805c5d63b1346e0169484c54d9dff8c40f1763b1ccf0d5926f4f64ac9306` 与 marker 相同，adapter 的 source map 原文与修复源码逐字相同。未重启服务、另起构建或强制重载扩展；修复后的 Chrome live revision / 成功实跑尚未验证。失败图、AX 与完整本机进度在 `artifacts/webflow/listener-ui-01a1a5c2/actual-ui-progress.json` 及同目录 `first-candidate-failure.png/.txt`。下一步只读核对原 request / Run / Result 与安全的当前候选状态，不能通过刷新、重发或换 ID 补偿 UNKNOWN；关闭侧栏双轮、同 Run 持久结果 / released / 原聊天单次交付仍 **NOT_TESTED**。本轮保持 `main`，保留并行改动，无提交 / 推送、production 或评分。


### 12.27 原生 URL 装饰图标阻止发送见证（2026-11-04）

**当前操作与归属：** owner 为接收对话 01a1a5d2-c10d-72a1-9740-4ee3204666fc。原三处安全补丁已按用户明确移交应用，之后 main 合并保留；本轮继续真实关闭侧栏运行。系统 Chrome 自有窗口 560069839 / tab 560069842、原扩展 ID 与 dist/development 的 live revision 2a1cb5d06cd8 已核对。可信刷新确认一次后，同一 URL 的新页面重新显示监听就绪；未取得前后 documentId，A→B→A isolated-world 导航仍未原生验证。

**真实失败与最小公共缺口：** 关闭侧栏后只发送一次新候选 wf-015d0f5e-ade3-4aea-95b5-b4093a67c471，133 秒内未见结果。重新打开侧栏只读诊断：Page discovery 从未进入 submitted，candidate 为空。将同文仅作为未发送诊断草稿粘贴，官网自动给普通 URL 插入无文字、aria-hidden=true 的 data-inline-url-icon / contenteditable=false span，内部仅 span / svg / path。原通用 DOM adapter 把所有不可编辑节点视为富内容，拒绝了真实发送见证。该检查也服务安全结果填入，工具业务内不能绕过，故在唯一原 owner src/native-agent/chatgpt-bridge-site.js 做窄适配；不新增 API、Host、权限、来源、执行世界或生命周期。Web Flow 业务回归归本项目 tests/bridge-inline-url.test.mjs。旧 ai-send-queue owner 和 Page/Host 不改。

**最小修复计划：** 先用真实 adapter + discovery 失败回归锁定普通 URL 草稿无法见证，再只忽略同一 editor 内、无文字、隐藏且仅含已观察装饰标签的 URL 图标；其他不可编辑节点、附件、媒体和异常子节点继续拒绝，精确草稿读回不变。运行该行为回归及受影响原 adapter / 首发 / 事件用例；沿用原 writer PID 93582，不另起构建。原生证明只使用自有窗口和原 UI 租约，诊断草稿清理后释放，不重放任何未知请求。

**未完成边界：** 第一轮请求结果未知，不作 PASS，也不以 history=[] 宣称零效果；第二轮 wf-3820f2be-5e4f-44b8-8468-e272746d0f69 尚未发送。旧 wf-084e05c5-0230-44fc-9ecb-4f94cea6e759 与并行真实 UI 对话候选保留 UNKNOWN。关闭侧栏双轮 / 同 Run 持久结果 / released / 单次回传未完成，NOT_SCORED；不提交、推送、重装、晋升或改变原 goal 生命周期。

**修复与验证结果：** 新增行为回归先以 rich=true 的错误判定失败，修复后联合原 adapter / 首发 / 事件监听四文件 42 PASS。独立复查未确认新增 HIGH/MEDIUM；根据其覆盖建议，再补真实 prepare 插入 URL 图标、commit 前图标变为文字或新增附件的回归，最终本项目新文件 3 PASS，成功仅一次 click，变化时零 click，重复 commit 拒绝。JS 语法与 diff 检查通过。原 writer 自动发布 revision `9121af7f0594ed8026bcbad925f77bf2765d5cae7d5bc79dafebd108c6a0620e`，Bridge / tool-shell / SW marker 摘要及 10 项相关 source map 均匹配当前源码，未新增 writer 或手动重建。该新候选的 live Chrome / 页面重注入与 URL 发送见证仍 NOT_TESTED；全局 UI 租约由新的 CFT 文件测试对话 `01a1a61c…` 正常持有，本对话没有抢占。前述 2a1cb5… 原生刷新证据不能冒充修复后版本。详情保留在原 [进度证据](../evidence/listener-recovery-goal-progress-20261104.json) 的 `nativeRecoveryAndFirstRound` / `inlineUrlRepair`，历史快照明确标注为旧观察。


### 12.28 后台核心链续查与当前运行时 Task 恢复（2026-11-06）

本轮 owner `01a1b02e-00cb-7e32-8b3f-9774c9822c6f`，阶段仅为核心功能与最小必要验证。保留现有 main、并行文件接入与 provenance 改动；没有修改产品源码、另起 writer、覆盖输出、提交、推送或发布。原开发 writer PID 68812 / 43119、43120 存活；原系统 Chrome 的真实侧栏显示开发服务已连接、live revision `f3300cc5c0e0…`。固定日常输出仍为 `dist/development`；本轮只在 ego 的扩展详情核对了该实际路径，系统 Chrome 的扩展详情加载路径未重新读取，二者证据不互相替代。ego 当前共享 Profile 未安装 Web Flow / Task 且账号上下文不同，因此沿原系统 Chrome 专项环境继续，没有迁移登录态。

**旧候选只读对账：** 在原聊天 `https://chatgpt.com/c/6aec8b7a-a48c-83ee-8879-e9044c0ad01e` 的 Web Flow 历史，找到了 `wf-9c6d4f2a-7b81-4e35-a920-6f1c8d3b5e74` 对应请求 `120018d3-65ce-4056-8c2c-01783cc5d260`、Run `49e4b1a7-0def-4c47-92f3-0e71b7f40bd9`、Result `4983de79-2a70-4414-bd2f-9f25ca437414`。记录为 `revoked`，回执为 `execution: stopped / persistence: not-confirmed / release: released / delivery: not-sent`。未核对持久 Result 正文和前三条业务数据，业务结果继续 UNKNOWN，不认定成功。原精确 document、安装身份和时间见本轮 evidence。没有重发、补跑、补发或换 ID 补偿任何旧候选。

**当前入口的实际阻塞与恢复：** Web Flow v0.3.9 已安装；原百度 Task 1.1.2 因 `E_BUILTIN_VERSION_UNAVAILABLE` 被拒绝。这属于固定编译运行时来源绑定，不是官方 Catalog 发行版本匹配门槛，未放宽校验。通过原任务目录导入仓库现有 `baidu.search.top3@1.1.4` 候选与同源 JS，在真实百度首页用开发草稿明确运行，期限 120 秒、参数 `{"query":"OpenDesk Browser automation","limit":3}`。Run `591a0283-f1e0-4313-9207-6c7a58f8d000` 的 SHA 为 `14b8dd8d…`，实际搜索导航与返回 count=3 已观察，UI 显示“已完成 · 资源已释放”；原“核对运行证据”确认本机持久运行及页面原生回执。全部三行尚未逐项独立比较；该侧栏开启的验证运行不计入要求的两条无侧栏新需求。

候选经原入口设为本地可用，并点击一次“安装确定版本”。在最终安装回执读回前，原生前台被切到 Cookie Editor 专项页面，尽管 UI 租约仍归本任务；未操作该页面或关闭他人窗口。最终安装/升级状态保留 UNKNOWN，后续先查询原状态，不重复安装。定向浏览器会话绑定也超时，未以 shell/CDP 注入绕过。用户明确“暂不发送，先做独立工作”，本轮没有发送跨对话协调消息。

**独立验证与剩余步骤：** 并行文件接入修改完整回复识别与同轮路由，因此仅运行 reply-admission、background-task-verification、chatgpt-background-ingress、chatgpt-task-discovery-p0 四个受影响文件，142 PASS / 0 FAIL、exit 0。证明 Node 夹具下正常网页候选、文件/Task 互斥、安装/权限变化拒绝、精确原文档交付及 UNKNOWN 不重发；不能替代真实后台闭环。本轮新业务发送 0，两条无侧栏核心链均 NOT_TESTED，整体未完成、NOT_SCORED。产品文案未提前改为已通过。

下一条操作是在不争用原 Chrome 的时段，只读确认 Task 1.1.4 最终安装及有效授权；在独立新聊天完成必要能力接入与监听握手；发送前关闭实际 Side Panel，并在同一 candidate → request → Run → Result 上核对真实内容、持久化、released 和一次原聊天交付。第一条完整成功后才做第二条独立需求。production、完整 CI、压力/全矩阵、95 分、跨日/跨对话及 MCP 完整验收仍延期。完整身份、观察边界及源码快照见 [本轮证据](../evidence/core-flow-20261106-01a1b02e.json)。

**续接只读核对（2026-11-06 18:17 CST，owner `01a1b058-c3cb-7830-9a46-2b27434b8512`）：** 完整闭环仍 **0/2**。现有 main、writer PID 68812 及 43119/43120 监听已重查；未重读系统 Chrome 实际加载路径、live revision 或 serve 客户端状态，不把端口存活当已连接。ego v2.2.0 的自有 TaskSpace 7 能打开原扩展 ID 的详情，但其任务目录实读为 0，不能承接系统 Chrome 的安装与授权证据；已通过 `finish({keep:[]})` 释放。原 Chrome 可见窗口仍为 `od-cookie-selection-01a1b020.localhost:43138`，共享原生 UI 租约归另一活动对话；只读枚举未见原任务目录标签，未切换、点击或操作该 Cookie Editor 窗口。原 Task 1.1.4 的最终安装及授权继续 UNKNOWN，下一条操作不变；新业务发送为 0，无新增 candidate/request/Run/Result。原证据中的七项相关源码/Task SHA 全部未变，复用已有定向 Node 证据，不重复测试或构建；没有可据此归因的新产品缺陷，未修改产品源码。没有抢占租约、发送跨对话消息、提交或推送；细节追加在同一证据的 `continuations`，不新建总计划。

**设置原生目标后的实际推进（2026-11-06，同 owner）：** 按用户要求创建本对话原生目标，回执 active，并在顶部原执行卡补齐 K1–K7，只有两条同身份的真实业务全链及受影响安全保护通过才标 complete。本轮重新核对租约已空闲，用原命令取得自有租约，进入原系统 Chrome 百度窗口的 Side Panel“我的”，已读回安装 Task 为 `local-developer · v1.1.4`、网站 `https://www.baidu.com`、能力 `page.automation`；此前安装 UNKNOWN 至此收敛为已安装，没有再次安装。随后 Web Flow v0.3.9 → 运行与授权 → 任务授权 → 刷新授权状态/诊断，仍报该 Task `E_BUILTIN_VERSION_UNAVAILABLE`，epoch=6，旧精确批准保留但当前不可用；未更改批准、执行 Task 或发送新业务消息。

只读诊断定位到原 `src/libs/identity.js` 与 `src/platform/tasks/service.js` 的 candidate/verification/install/current 三重固定身份比较，未发现足以修改源码的缺陷，不放宽校验。磁盘 Worker 资源 mtime 为 10:10:56 UTC，晚于旧验证 Run 09:45:28 UTC；这是运行时输入可能漂移的线索，尚未取得预期/当前身份逐项比较，不认定根因已经证明，也不将磁盘 revision 当 Chrome 已加载。随后原生工具报告元素过期，重读窗口已为“新标签页”；切换者未知，停止前台操作并释放自有租约，没有以其他 surface 绕过。下一步为原版本验证入口核对运行时身份，按确证失败沿原合法流程最小恢复，再回到新聊天监听与关闭侧栏首条需求。完整闭环仍 0/2，新业务发送 0；未新增产品代码、测试、构建、提交或推送，目标保持 active。

**工具入口限制与独立候选准备（2026-11-06，同 owner）：** 原系统 Chrome 自有空白标签直接导航扩展内部地址被浏览器工具明确拒绝，理由为只允许 HTTP/HTTPS；工具同时禁止换用 computer use、ego、CDP 或其他 surface 达成同一被拒绝动作。未绕过；已请求用户手动打开原任务详情，用户给予了全部工具权限，尚未确认入口已打开。共享原生 UI 的其他 owner 租约未被触碰。

等待入口期间，使用原 Task 合同函数准备 `artifacts/webflow/task-recovery-01a1b058/baidu.search.top3.candidate.opendesk-task.json` 临时候选 v1.1.5，仅提升版本，源码 SHA `14b8dd8d…`、参数、站点、能力及期限不变；同目录 receipt 保留原打包核验与磁盘公开运行时资源身份。磁盘快照不等于 Chrome 已加载身份，候选未导入、未验证、未安装，原正式包未改；恢复后先查询真实目录再决定是否需要使用。没有产品源码改动、新测试或构建，新业务发送 0，完整闭环仍 **0/2**；原生目标继续 active，K1–K7 和延期范围不变。

**用户恢复后原入口与本地项目实查（2026-11-06，owner `01a1b058-c3cb-7830-9a46-2b27434b8512`）：** 用户明确继续并给予全部工具权限，原生目标实读 active，完整闭环仍 **0/2**。官方 `opendesk browser doctor` 返回原扩展 ID、连接 false/socket 不存在；`opendesk-dev --doctor --json` 证明已安装 CLI 包及登记内容一致，但认证 Native 为 `E_NATIVE_NOT_READY`。沿原 `resolveNativeConnection` / `probeConnection` 仅认证复核同一 legacy 连接，仍未就绪，没有重新配对、安装、启动 Provider 或附加项目。该事实只限制本地项目 provider 路径，不据此认定已安装 Task 或后台 RunHost 故障。原开发 writer PID 68812 与 43120 监听仍在，未触碰输出。

只读原 Chrome 当前界面为 ChatGPT 登录页，未打开侧栏；这不证明所有历史标签或账号都已退出。本任务原独立聊天 tab 560070201 定向绑定超时，再读同一 tab 仍超时，没有改用其他协议或控制通道绕过原扩展地址拒绝。原任务详情尚不可用，无法读取已安装/当前身份差异或沿原审阅链验证临时候选。没有已证实的新源码缺陷，不为制造进展修改公共校验；没有新测试、构建、业务发送或 UNKNOWN 重放。恢复条件是合法原任务详情可操作；若采用本地项目，则其原 Native 连接须就绪。保留原 K1–K7、未导入 v1.1.5 临时候选与全部延期项。

### 12.29 固定协议文件读写与自然完成（2026-11-06，owner 01a1afe0）

**本轮范围已完成：** 用户要求提示词含完整 JSON、AI 只原样回显，原监听器正常触发，真实读写及相关功能能够重复发起并自然结束。范围为现有“高级：旧版文件协议访问与审阅”的受控 read／edit-write／list；不替换上方后台 Task owner 的执行卡、旧 UNKNOWN 或延期验收。

实际发现只读回填后仍等待编辑、同页后续请求可能被旧项目会话接管；关闭页面不能代替完成。本轮沿项目唯一可信 owner 修复：默认只读不生成编辑身份；可信页面明确选择读后修改；成功结果回填后标 completed 并停止轮询；写入须审阅确认、取得真实保存回执、独立读回和最终回填后完成；新轮清除旧状态并生成新身份，未知交付拒绝换身份重放。短提示词直接含任务和完整六字段 JSON，模型协议未增加权限字段。复用原解析、Native、持久账本和权限边界。

**实际运行：** 原 CFT 149／原扩展 ID／原 Native，原同一可信页面及同一聊天连续两轮只读、两轮读改写、一轮根目录 list，全部由自动监听触发并在关闭页面前自然完成。第二轮修改读取第一轮刚保存的新内容；确认前磁盘未变，确认后两轮均 saved=true／readBackVerified=true；独立只读磁盘核对最终 65 字节、LF，SHA aa6d37c4507adfcedac067b46ddf51a9beff1f0377d6de5de232645c259e3a6b。list 真实返回 demo.txt／65B／truncated=false。最终回执未发送模型不影响完成。

**验证和来源：** 本次相关 Node 检查 145 PASS／0 FAIL；Mendel 独立审查三份 trusted 源码及对应来源 pin。既有唯一 npm run dev writer 发布 revision 85af1a3c0736e6eb05ef5ff9046298300f68f91d17da51f0ec47355a899fa3e8，三份相关目标 source map 与源码一致；CFT 只读配置核对为 canonical dist/development。未另捕获 UI live serve 客户端状态，不以磁盘 revision 冒充该证据。独立本轮方案复评 96/100（不是继承旧97），整产品原92及 production 状态不变。

实际改动归 projects/webflow/trusted 的 controller／UI／HTML、项目定向测试，外加仅三项准确来源 pin 及其门禁测试；没有新协议、Host、Native 修改、第二 watcher、分支、提交或推送。无原始 Native 报文、实际总派发计数、本候选未知故障注入或 production 证明，不宣称零额外 IO。测试后原聊天草稿清空、临时诊断关闭、审阅页关闭和本任务 UI 租约释放；用户浏览器、Native、原项目撤权状态及唯一 watcher 保留。

完整链路、含测试内容的完整提示词和手动读／写／list 步骤见 [文件链说明](chatgpt-local-files.zh-CN.md#固定协议发起与完成修复目标2026-11-0601a1afe0)；逐轮身份、保存／读回、独立磁盘及边界见 [本轮记录](../evidence/file-protocol-completion-20261106-01a1afe0.json)。本轮已设置的原生目标只覆盖该文件链，不接管其他 owner 的后台 Task。

#### 12.29.1 本轮路由补漏与新的完整链路（2026-11-06，owner 01a1afe0）

用户要求假设有遗漏继续完善，并解释原 Web Flow 监听怎样触发文件业务。实证发现固定文件协议被自然语言文件识别排除后，仍可能进入 Task 路由；文件解析又可能只选文件块而漏看同回答 Task。沿原 owner 最小补齐原监听/Task 最终准入与文件 controller 的双向拒绝，核对协议解析和独立路由观察属于同一完整回复，并区分未取得结果、只读、修改、审阅、最终回执、暂停与完成提示。没有新监听器、协议、权限或 Host，未修改 src/Native。

5 个新增行为回归 RED 5 → GREEN 5；相关九文件 390 PASS、0 FAIL、0 skip，三份语法通过。Hubble 独立审查当前三份源码无 P1/P2 阻断，批准精确 blob，原来源保护同步后 4/4 PASS。唯一原 dev writer 发布 3534b57386f41c4e649293e8a9b193eea5d288185d0f5a70271dafa042ac3e2b；controller/UI/route 映射与源码一致，未捕获本次独立 live serve UI 状态。

原 CFT 149 中 Native 已连接，新阶段提示可见；官网加载失败恢复后，以全新身份 6f75880c-1484-43cd-a6d9-0d59f1cd83f8 回填完整协议并发送一次，官网持续“正在思考”且停止禁用，没有完整回答。新版真实读写及混合拒绝复测 NOT_TESTED，不继承 12.29 的原生 PASS/96 分；本轮 NOT_SCORED，后续文档独立复核因 429 未返回，未改 provider/model。磁盘仍为原 65B/SHA aa6d37c4507adfcedac067b46ddf51a9beff1f0377d6de5de232645c259e3a6b。自有审阅页关闭停止轮询、诊断恢复隐藏、草稿为空、UI 释放，保留原环境和撤权状态。

新说明明确区分普通聊天的原 Web Flow discovery/adapter/project 链与保持高级页打开的 JSON poll 链；逐步列明提示词完整 JSON、解析分派、Native read/list、真实上下文、edit、确认、SHA 保存及独立读回/完成，并保留未知写入只读对账和现有范围限制。见[最新链路](chatgpt-local-files.zh-CN.md#最新链路与本轮补漏2026-11-0601a1afe0)及[本轮独立记录](../evidence/file-protocol-routing-20261106-01a1afe0.json)。无提交、推送或其他项目改动。

---

## R2 差量 · ChatGPT→ChatGPT 交接合同与 GitHub 分工（2026-11-10）

**用户目标**：复用 AI Send Queue、Web Flow 与 GitHub 完成多步骤、多对话日常任务；不重写原发送队列、不重复造 Host/任务库；以真实跨 ChatGPT 对话为下一阶段 MVP，而不是重新讨论旧 P0。补充技术决策见 [multi-conversation-github-r2.zh-CN.md](multi-conversation-github-r2.zh-CN.md)，BR-06/07/08/10/11/12 仍以本项目 product-contract 为权威。

**本轮实际修改（main）**：
- 新增 `projects/webflow/docs/multi-conversation-github-r2.zh-CN.md`：只记录 gh-aw/Actions 与 Web Flow 的执行分工、P1a 最短链、输入互斥、安全与验收，不另建需求真相/并行计划。
- 新增 `projects/webflow/src/chat-handoff-contract.js`：**纯数据** `opendesk.workflow.handoff.v2`，仅允许同 Profile 的 ChatGPT 原 A → 最多一次新 ChatGPT B → 原 A 的有界交接候选；要求可信调用侧提供 expectedSource/Target/InputRefs/AuthorizationRef，拒绝错源、篡改证据、错误时间/预算/多余字段。它不会验证真实授权，也**不能**执行任何网页动作。
- 新增 `projects/webflow/tests/chat-handoff-contract.test.mjs`：10 组 Node 顶层测试覆盖冻结、版本隔离、封闭 Schema、可信预期范围、期限/步数、恶意附加字段、UTF-8 长度与来源回填；在独立 Node 22 环境对**精确 Git blob 内容**验证 `10/10 PASS`（blob SHA 分别为 `05009811950a092c7f0da90523dd48256da36496`、`26e527e4652bd3af6436f92e75a4e1e2c4ebb0c8`）。非仓库 CI、非 Chrome/Native 原生测试。
- 原 `handoff-contract.js` v1、`queue/state.js` v1、AI Send Queue Page / Host、Web Flow 自动执行/授权链、`dist/development` 与现有正式包**完全未改**；未触发任何 ChatGPT 发送、Codex、GitHub Issue 写入或权限申请。

**证据分级**：`SOURCE_IMPLEMENTED=YES`（纯 v2 合同和测试已提交），`COMPONENT_TESTED=10/10`（独立 Node 22，Git blob 一致），`INTEGRATION=NOT_IMPLEMENTED`，`CHROME_NATIVE_VERIFIED=NOT_TESTED`，`PRODUCT_DONE=NOT_TESTED`，`ENGINEERING_SCORE=NOT_SCORED`。不能把数据解析测试当多对话已跑通。

**下一条最小执行动作**：只读核查并行中的 `chatgpt.conversation.create` 是否已有正式可信入口和单次创建回执；若已合入，新增最小 ChatGPT site adapter 并接现有 Bridge/Authority/RunHost 做 A→B→A（一轮 B）实测；若仍未合入，先完成不执行真实网页的 v2 交接 Receipt 与读写对账测试，**不要重复开发新对话按钮/Runner**。测试时必须隔离原 Send Queue 的草稿、IME、附件与 unknown；真实结果基于 conversationId/turnId/Run/Result/唯一交付回执验证。GitHub 初期只读，写入评论须另行明确授权。

---

## 2026-11-11 · 文件任务网页浮窗退役／可信扩展接管（OD-AI-WORKFLOW-BRIDGE）

**用户问题：** ChatGPT 上的「项目文件／打开／×」浮窗污染正常聊天，原浮窗又承担文件任务 Stop、回执和诊断；必须退役页面 UI，不删除其自动监听和文件业务。

**本轮只做的源码差量：**
- 将 chatgpt-file-intent-page.js 改为 Headless adapter：无网页 DOM/Toast，复用 chatgpt-bridge-page.js 的唯一消息及完整答复发现器。
- 在原 chatgpt-files-service.js/controller.js 增加可信 project-list / project-status / project-stop / project-review：绑定原 tab/document/project，保留原状态/授权/Native/写入账本，无第二套 Runner。
- 在原 native-agent/settings.html 加入任务选择、状态/回执、Stop、审阅，以及无需先创建项目任务的当前窗口 ChatGPT 原文档选择与一次性审阅；Side Panel 只链接已有可信扩展设置页。
- 原 file-intent-gate.js 复用一次性安全 handoff；旧 diagnosticsVisible 保持兼容但仅属于扩展内折叠诊断。
- 替换浮窗相关过时断言，保留文件协议、Native SHA、写入回执与跨重启 Stop 栅栏核心回归。其他并行 V2、MD 队列、通用 Toast、安装器 owner 不改。

**分层：** SOURCE = 最新 GitHub 提交待核对；SYNTAX = 源码 V8 解析；NODE_TEST = 只按与提交 SHA 匹配的实际 CI 日志判定；PACKAGE / CHROME / Native / BUSINESS = NOT_TESTED，直到本地真机证据取得。

**Codex 下一步唯一任务：** 基于最新 main 核对增量已落地，执行 WebFlow 文件专属 Node 回归/构建，再在真实 Chrome 用隔离授权项目验收：网页全状态无浮窗、官网自然发送、文件授权/读取/审阅/写入读回、设置页面原任务状态/Stop/撤权/UNKNOWN、关闭与重开侧栏、原网页 Task 回归。任何实测缺陷只修本轮责任范围，不重做其他 owner 工作。

**本轮最新实际 CI 证据（2026-11-11）：** `main` 上最终测试代码提交 [80447bb](https://github.com/shopable-ai/opendesk-browser/commit/80447bbcd5fb795fa38646d28ca4f4f26663ebcf)；[专项 Actions 42872904587](https://github.com/shopable-ai/opendesk-browser/actions/runs/42872904587) 的 `headless-contract` 真正执行 Node 22 + `node --check` + 7 组文件安全回归，**204 PASS / 0 FAIL / 0 skipped**。这仅验证本轮固定模块/可信控制器/测试夹具，不代表完整 WebFlow/App CI 或 WXT 生产包通过；后者当时受到并行 Task 版本、Provenance 固定源等其他 owner 问题影响，不能掩盖。PACKAGE/CHROME/Native/BUSINESS 仍 **NOT_TESTED**。

### 2026-11-11 · 项目文件浮窗溯源与可信 Stop 语义修复增量（OD-AI-WORKFLOW-BRIDGE）

**原始目标未改变：** 用户正常使用 ChatGPT 时，不再出现 WebFlow 注入的「项目文件 · 需核对状态／停止项目任务／展开」窗口；原文件任务发现、执行、审阅、结果、Stop 和 UNKNOWN 防重放必须保留。不要再次开发旧窗口，不重写 Runner/Authority/Native/账本。

**已确认的准确原码来源：** 在旧提交 `4af4ca84a3703dfdf2ebf00446a88d3e75ee3147` 的 `projects/webflow/trusted/chatgpt-file-intent-page.js`，第 50 行创建「展开」，第 69 行创建「停止项目任务」，第 95 行把悬浮 DOM `append(root)` 注入网站，第 130 行计算「项目文件 · 需核对状态」标题。随后提交 `d5a5c7afeae546b3a68045e83335b976e8bdf7ac` 已将该文件替换为无 DOM 的 Headless adapter，现有 `main` 继续保留它。独立旧 `legacy-chatgpt-panel.js` 的默认挂载参数为 `showLegacyPanel=false`，不是这组精确文字的生成者。

**正式入口与控制面：** `manifest.json` 注册 `https://chatgpt.com/*` 的 `agents/chatgpt-fixed-bridge.js`，由 `src/entrypoints/chatgpt-fixed-bridge.js` 启动唯一网页消息桥接并组合 Headless file adapter。可信 Stop/Status/Review 由现有 `chatgpt-files-controller.js`、`chatgpt-project-runtime-ui.js` 和 `native-agent/settings.html#chatgpt-files-controls` 处理，Web Flow Side Panel `AutoSettings.tsx` 只链接到同一个可信设置页。用户无需通过网页悬浮 UI 管理任务；关闭 Side Panel 不授予也不取消后台任务许可。

**本轮实际最小修复（main）：** `trusted/chatgpt-project-runtime-ui.js` 的 Stop 首次回执及任务账本变化后的二次查询从「原文件任务已停止」改为「停止请求已接收；后续文件操作已阻止；当前阶段以真实 phase 为准；已派发副作用以真实回执结算，不能视作撤回」。`trusted/chatgpt-files-controller.js` 的可信 Stop 消息采用同一准确语义。`tests/chatgpt-project-runtime-ui.test.mjs` 两组原有 Stop / reconcile 回归改为断言不再误称写入撤回。其他文件执行/Authority/Native 实现未修改；本轮只做上述行为语义缺口和文档增量。

**明确区分源码、CI、发行与安装：** 只读核查时 `main` HEAD 是 `d246f723eef39d021bcb2d396ec87aef49df0e06`；源码中 Headless 已存在。历史 [Actions 42872904587](https://github.com/shopable-ai/opendesk-browser/actions/runs/42872904587) 对 `80447bbcd5fb795fa38646d28ca4f4f26663ebcf` 真实取得 **204 PASS / 0 FAIL / 0 skipped**，只证明当时的专项 Node 安全回归。较新的 [Web Flow 包 42983420751](https://github.com/shopable-ai/opendesk-browser/actions/runs/42983420751) 在 Chromium hover-only「取消收藏 Google 搜索」按钮隐藏时失败，候选 Node 检查通过但未完成正式晋升；[App CI 42983468499](https://github.com/shopable-ai/opendesk-browser/actions/runs/42983468499) 在并行 owner 的 `src/ui/react/tabs/my-sections.tsx:56` 发生 esbuild 语法错误而失败，不能越界重写该项目。

`projects/webflow/tool.config.json` 为 **0.3.27**，仓库唯一正式 `projects/webflow/webflow.opendesk-tool.json` 为 **0.3.26**，缺少同源晋升成功证明。但 **Sidebar JSON 版本与 Chrome 固定内容脚本版本是两条独立交付链**：更新应用 JSON 无法替代构建/安装 `agents/chatgpt-fixed-bridge.js`；需要核对实际扩展 ID、加载路径、bundle SHA、活动 ChatGPT tab/document、旧扩展或注入脚本、watcher/开发包/正式包。没有实际安装事实时，旧构建残留和重复注入只列待验证假设，不写成最终根因。

**当前状态与阻塞：** 本次会话 GitHub 可读写；本机 CodexPro `UNAVAILABLE`、OpenDesk 桌面浏览器 `429/UNAVAILABLE`，不能核对实际加载版本、重新构建、操作真实 Chrome 或配对 Native。本轮代码与回归的提交 `03d8b99d3a0a1ab92e1a1338095a71cdd4f23ff6` 已在 [Headless 专项 Actions 42987103673](https://github.com/shopable-ai/opendesk-browser/actions/runs/42987103673) 实际完成 **230 PASS / 0 FAIL / 0 skipped**（Node 专项；仍明确标记 `CHROME/NATIVE/PACKAGE=NOT_TESTED`）。随后 `371d30a`、`20d2016` 两次仅改文档；再次反方核查发现原网页 Stop 备用路径仍有过度确定的旧文案，`7436dbef` 将这些消息统一为停止请求已接收、已派发写入以真实回执为准，`5ee6556f7bacc675a74cd0e16afd3b761f022b06` 在原测试中加入 SUCCESS/UNKNOWN 双分支断言。[最新 Headless 专项 Actions 42987624921](https://github.com/shopable-ai/opendesk-browser/actions/runs/42987624921) 对这一最新代码提交得到 **230 PASS / 0 FAIL / 0 skipped**，仍明确只证明 Node，不证明 Chrome/Native/Package；不以历史 204/204 冒充本次验收。`SOURCE=修复已提交`、`HISTORICAL_NODE=204/204`、`CURRENT_NODE=230/230（最新受测代码 5ee6556）`、`BUILD/PRODUCTION=NOT_TESTED`、`PACKAGE=正式包版本不一致`、`CHROME_INSTALLED=NOT_TESTED`、`NATIVE_FILE=NOT_TESTED`、`BUSINESS=NOT_TESTED`。P0 用户现场窗口是否消失未得到证明，不能标记 PRODUCT_DONE。

**下一步唯一执行路径（本地 Codex）：** 先只读读取 `AGENTS.md` 和原计划、确认 main 最新 SHA 与并行工作区/锁；按历史旧源码精确字符串及当前入口查目标网页是否仍加载旧脚本，导出实际扩展 ID/unpacked 路径/content bundle hash/多个扩展实例和旧 tab 的证据；使用仓库已有构建、同源校验、包晋升、安装审阅，不覆盖其他 owner 的构建或数据；执行文件专项 Node 检查及受影响的最低限度编译。在真实隔离 Chrome/Native 已授权测试项目检查：新建普通 ChatGPT、刷新、空闲/运行/完成/失败/UNKNOWN/撤权均无浮窗；合法文件任务完整识别与授权、SHA 读写、可信 Stop/审阅/结果回执；关闭/重开 Side Panel 持久状态与后台继续、旧 UNKNOWN 仅查询不自动重放；逐项记录截图、安装身份、Run/Result、磁盘独立读回及失败。任何无现场证据的项目保留 NOT_TESTED，不自动重试有未知副作用的旧操作。

### 2026-11-11 · 本机续接：新版已出现与设置锚点阻断（01a1c9e9）

**当前用户操作：** 正常打开 ChatGPT 不出现项目文件浮窗，再从可信设置管理文件任务。复用既有 Headless adapter，本轮不再次改造网页监听或文件执行链。

**本机新观察：** ego TaskSpace 81 的新 ChatGPT 首页及刷新后均显示原生输入框，旧文件/项目节点及「停止项目任务」按钮均为 0；真实扩展 `ccfcjegpkdlgbclopjmadlcjedelidmf` 返回的固定 bridge SHA-256 为 `ace6601be28a0d8518af83d1476cbc966f61a90726322a40a85e7a3a98f13608`，与当时 `dist/development` 相同，不含旧浮窗字符串。可信项目文件管理已存在。该证据限于新开空闲页及浏览器提供的资源，不能证明用户此前旧标签、所有扩展实例、活动任务状态或生产包。第一次刷新检查因旧 `#prompt-textarea` 定位超时；现场输入框已无此 ID，依据真实 `role=textbox` / `aria-label=询问 ChatGPT` 重新检查后通过，未为驱动问题修改产品。本轮未发送聊天消息、授权文件或重放任务。

**已复现并最小修复：** 从正式链接 `native-agent/settings.html#chatgpt-files-controls` 打开时 Native 状态报 `E_OWNER`；同一真实文档去掉锚点立即显示「已连接」。原因是 `src/native-agent/service-worker.js` 把页内 fragment 当成另一文档。此处属于 Native 可信 sender 的平台所有权，沙箱业务无法修复；本轮按 runtime Skill 只在原 URL 检查忽略 fragment，仍精确比较完整设置页路径并拒绝 query、其他扩展/网站、无 documentId、子框架、隐身和非 active 文档，不改变权限、Native 配对、Runner 或文件授权。回归归根 Native Bridge 测试，未修改并行业务文件。

**验证：** 新增行为回归修前因 `E_OWNER` 失败，修后 `node --test tests/environment/native-agent-bridge.test.mjs` **50 PASS / 0 FAIL / 0 skipped**；语法和定向 `git diff --check` 通过。原浮窗已有有效专项证据，本轮未重复整组文件测试或 production 构建。

**运行结果与资源：** 浏览器中途转为用户控制时硬停止，用户明确回答「继续浏览器复验」后只恢复同一 TaskSpace 81。先前 dev writer PID 26507 已退出，本轮通过原输出锁启动 `npm run dev`，新 writer **41134** 保留运行，路径仍为 `dist/development`，服务 `127.0.0.1:43119`。真实页面读回「开发服务已连接 · 构建指纹 d8ab735ace39」，完整 revision `d8ab735ace3918523ea4f86b0008dbc29e3ebcdfadf49ec121830a9ff8eb0d51`。带锚点的正式设置入口现显示「已连接」、错误为空；浏览器实际 transport SHA-256 `2a18f42a6c969d342c0f1f6442657d09248705121cf921bf539ddacbfdcc6003` 与含修复的磁盘产物相同。未重装扩展或修改 Native 配对。TaskSpace 81 已执行一次 `finish({keep:[]})`，仅关闭本任务自建页面。证据增量保存在原 [headless-final-acceptance-20261111.json](../evidence/headless-final-acceptance-20261111.json) 的 `localContinuation01a1c9e9`；截图和原始回执位于本机 `artifacts/webflow-headless-01a1c9e9/`。文件读写、真实 Stop/UNKNOWN、活动状态无浮窗与 production 验收仍 **NOT_TESTED**，未改变原完整验收结论。

## R12 · OD-WEBFLOW-AI-TASK-OPTIONAL-RETURN-R12 · 2026-11-29

基线 `5ec0835b876e3db79e82a13efc17a6ba57253bcd`。远程差量候选：V2 对 reviewed ChatGPT 0.2.2 增加显式不回填元数据；原批准范围与候选精确比较；原后台持久结果核验后写入不回填终态；原网页发送入口、Ledger 发送 fence 与格式化器拒绝显式不回填；审阅、状态、能力说明及现有预览同步；新增协议及后台夹具回归。不新增 Runner、Authority 或 Result 库，不改 Task release、生产包、旧账本及历史 R11 证据。

本机 Codex 与 Mac96 浏览器连接不可用；T01–T16 真实浏览器验收本轮均 NOT_TESTED。协议解析定向 JS 检查与正式 Node 夹具测试须分开记录，后者尚未执行。不回填后 A 关闭、RunHost 恢复、完整结果的独立读取、权限撤销与发现均须本地复验。显式 draft/send 尚未实现，原发送格式及 R11 UNKNOWN 不变。不得认定完整 R12 或发布完成。下一步先以真实 0.2.2 与当前源码构建验证 T02/T03/T07/T09，再完成草稿及精确发送读回；全部验收与独立评审过关后才冻结正式包。

### R12 CI 首次回归与修复（2026-11-29）

源码候选 0a4f2c998f7a96a32c2188566fded8f029896f63 的 GitHub Actions 实际 Node 结果：Headless 230 PASS；AI Chat Bridge 完整定向组新增两项 R12 后台夹具均 PASS（原 A 关闭后原 B 结算/重启不重复派发，以及拒绝读取 Durable Result 时不得发送）。首轮通用组 288 PASS / 5 FAIL，失败含本轮通用解析器混入供应商策略、可信源码 pin 失配，以及历史 Issue workflow 路由、已迁移百度示例路径、旧 manifest 假设。WebFlow package 169 PASS / 2 FAIL，原因是测试使用会滚动更新的百度 v1 文件（1.1.6），而正式 WebFlow 依赖固定 1.1.5。修复：供应商约束移至原固定入口，保留通用解析器纯结构；精确更新本轮七个受审源码的 Git blob SHA，不改变允许的入口或 hash 校验逻辑；夹具改读与原依赖 manifest/contentHash 完全一致的 1.1.5 不可变 release；原 CI 加入 R12 协议测试。其余历史跨业务失败不擅自修改。后续 CI 结果与本地真实验收另行核实，仍不是正式完整发布。
