# OpenDesk Browser Native Agent Bridge R1：正式运行链可选入口

## Local Agent Bridge R1.1 · 开发阶段验收

在已登录的 ChatGPT 原对话生成 `opendesk.local-agent.command.v1` 任务。固定网页入口将它交给 Browser Service Worker，经已认证的 Native Port 到 Desktop Native Host，再由独立 Local Agent Manager 调用本机 Codex App Server。任务仅在用户已授权工作区运行，使用 `workspace-write` 或本机 Schema 等效模式，默认关闭网络。命令和文件权限由用户逐项审阅。Workflow AI 保持只读。

使用现有 watcher 和 `dist/development`。每个用例先记录浏览器实际加载路径、扩展 ID、已应用 revision、ChatGPT 顶层文档及原对话 URL、Native 连接 ID、对应 Host PID 和二进制 SHA-256。先建立临时工作区读写权限及对应连接、对话和回填模式的授权，再提交请求并逐条审阅生成的命令。对可信设置中的状态按请求 ID 取证，保留所见语言的界面提示。ChatGPT 回填以同一原对话的真实用户消息及消息 ID 计数。每次使用新请求 ID，先核对提交目标、草稿和焦点，再单独点击。

| 操作 | 通过条件 |
| --- | --- |
| 无工具、无文件写入的 `none` | 固定入口识别完整任务，可信设置能按请求 ID 显示实际受理、进度及终态。需要本地审阅时可看到待办与超时原因。Local Agent Manager 到达 `completed`，设置页显示跳过回填，原对话中该请求的结果消息数为 0。 |
| 缺少本机授权的 `none` | 使用独立的新请求 ID。可信设置显示拒绝原因及下一步，简体中文提示为「此工作区和对话缺少有效的本机授权。请在 OpenDesk Desktop 审阅后提交新请求。」原对话中该请求的结果消息数为 0。 |
| `full` 审阅，分别用独立请求点击拒绝和允许 | 可信设置可打开预览，逐字核对实际待发内容及原对话 URL。决定前两个请求均为 0 条结果消息，检查期显示等待回填或待审阅，开始向原对话送达时才显示正在回填。拒绝后显示拒绝且仍为 0 条，允许后恰有 1 条 `confirmed` 回执，内容与审阅一致。 |
| 拒绝修复与停止 | 修复拒绝可见，原请求和原回执可查询。普通状态探测排队时仍可触发停止，并按目标请求 ID 显示实际结算，原回填结果仍可查询。已满的审阅容量给出可见原因，已有待审预览仍可打开。 |
| 撤权、重授与断线 | 撤回真实站点权限后，旧文档和在途授权停止接收新动作。重授需重新核对当前文档和连接，同 Port 的确认在有界等待内到达或报告超时。断线重连后可按原请求 ID 读取持久状态及拒绝或未知原因。未知写入保留持久围栏，可信恢复只用可核验的终态证据，原任务执行和回填次数不因重连增加。 |

有接收失败时，沿 ChatGPT 已完成回复、网页入口判定、浏览器请求记录、Native 受理、Codex 终态和回填回执逐段核对，报告第一处实际偏差及对应修复。开发阶段先复验 `none`，再进行余下关键 UI 操作；缺真实事件的项目记录为 `NOT_TESTED`。隔离 Chrome for Testing 专项使用独立资源和原生 UI 租约，记录真实权限事件及同 Port 重授。

正式验收从同一冻结候选先在临时项目、再在正式 OpenDesk 工作区完成两轮。首轮真实修改文件、执行测试并回填，ChatGPT 基于回执生成修复；次轮沿用同一 Thread ID、产生不同 Turn ID，修复后重跑测试并回填。两组各保留两条 `confirmed` 回执，以及候选路径和 SHA-256、实际测试输出及退出码、Thread/Turn ID。分别给出单元、Native Host、真实 Codex、Chrome Native Messaging 和登录态双工作区证据。冻结候选获得 Browser 架构、Native/macOS IPC、App Server、任务调度、安全、测试验收六项独立评分后，列出扣分和算术平均。全部必需断言通过且平均至少 95/100 时结算正式验收。

## 2026-10-26 · Native 连接设置与共享 AI 弹窗

**产品目标：** 从「AI 对话 → AI 设置」即可看清当前本机通信状态和此前是否曾成功握手。日常启停通过 Switch 就地完成，只有安装、开发版配对、目录工作区和诊断才需要打开独立的 `native-agent/settings.html`。不要把“AI 来源”与“本机连接”混为一个开关，也不要把已启用、在线、Codex Provider 已就绪说成同一种成功。

**源码唯一归属：** `src/ui/react/components/provider-settings.tsx` 是四处可信对话共用的 React Sheet；`src/ui/tool-shell.js` 提供不含 Provider API Key 的 Native Facade；`src/ui/react/main.tsx` → `app-shell.tsx` 传递同一个 Facade。`src/native-agent/settings.html` / `settings.css` / `settings.js` 是 Chrome Options 页；`src/native-agent/service-worker.js` 和原 `AGENT_CONFIG_PROTOCOL` 仍是唯一启停/状态权威。不创建第二个 Host、Bridge、权限仓库或 Provider Runtime。

用户可看到五类主要实时状态：未启用、正在连接、已连接、已启用但当前离线、需要重载；读取失败显示未知并提供重试，绝不按“未连接”冒充真实失败。已启用不等于连接成功。若 `lastConnectedAt` 有真实 `hello/welcome` 握手证据，即使当前离线/关闭也显示「上次成功连接」；没有证据就不猜历史。时间戳仅存 `chrome.storage.local`，不上传或视为 Codex 能力验证；当前运行可用性只采用 `nativeConnected` 的实时握手值。AI 来源的保存与本机连接 Switch 各自独立，已有 HTTPS API Key 仍只保留原会话处理。

**权限与来源：** `permissions.request({permissions:['nativeMessaging']})` 仅由用户真实启用手势同步触发；状态读取绝不弹授权框。后台 Native 配置消息仍检查 `sender.id`、顶层 `documentId/frameId`，只允许打包 Options 页或通过 `toolDocumentIdentity` 校验的可信 `sidepanel.html`；安装工具 iframe、内容脚本、错误路径、Hash/未知 query 均不得读取或变更设置。状态查询可对已启用且断开的连接做有限重新发现，绝不触发 RunHost 业务任务。拒绝授权/断连/回执未知须可见并恢复，不自动重复授权或配对。

**布局：** Options 第一屏展示 Switch、实时状态与重新检测；本地工作区入口独立；开发版配对、技术身份和诊断默认折叠；使用统计仍为默认关闭的独立同意项，原 `analytics-disclosure-2026-10-24-v8` 完整披露文本未删除，只将长说明置于可展开区域。桌面、360/320 px 及键盘/读屏均按单列响应式和真实可聚焦控件设计。

**验证边界：** `tests/environment/native-agent-bridge.test.mjs` 新增可信 Side Panel 启停、无握手不报历史、握手后时间戳持久化、离线仍可识别历史及伪造 sender 拒绝的定向断言。代码写入 main 不等于测试/真实 Mac Chrome 通过；没有同一候选的原生 UI、Native Host、权限弹窗、焦点、窄屏测试回执时保持 `NOT_TESTED`，不能把设计评分当作实测质量。



## 当前 R2.2 增量：目录源码、MCP 和原运行链

P0–P3 在候选 `99a26c38e576ad0653143dd130582d15820054d6` 完成真实 macOS Chrome 验收，PR #37 / #42 已合入 main；main `4adf5dc4966f82a71c2c5116f8d5a35c21eafd06` 与该候选 tree 相同。Local Dev 22 项真实断言、Native macOS ARM / Intel 真实握手均通过。见 [原始摘要](../../framework/evidence/local-dev-r22-c036/p3-ci-summary.json)、[未测边界与交付报告](../../framework/local-development-r22-report.zh-CN.md) 及 [专属工作记录](../../framework/workstreams/local-dev-r22-c036.json)。本节是当前增量，下文 R1 的历史候选和 NOT_TESTED 原始记录保留。

默认开发入口为 [Local Dev / MCP 指南](../../framework/local-development-r22.zh-CN.md)：连接允许项目、修改源码、直接运行、查询结果。`native-agent/local-dev/mcp.mjs` 提供标准本地 stdio MCP，7 个 `opendesk.dev.*` 工具复用同一个 Resolver 与 Native 认证 Socket，不要求创建 frozen-request.json。目录 provider 也复用这个 MCP 进程和 Socket，只有已登记的真实 Host 能请求有界最新执行代码。

| 内部 Native 方法 | 原有消费者与身份 |
| --- | --- |
| bridge.status / target.current | 原 Native 连接、真实登记 Host、精确窗口/标签/文档 |
| run.start / run.get / run.stop | 原 Controller / RunHost / Authority，冻结 revision、持久 Result 与未知效果保护 |
| page.preview / page.get | 类型专用 USER_SCRIPT 预览，返回 previewId；不伪装成 Controller runId |
| page.dispose | 原 USER_SCRIPT 世界清理登记的受管 UI；原 Page admission 所有权与变更 ledger，成功 receipt scope 为 managed-ui-only |
| request.get | 只读查询原 run.start/page.preview 的 admission 摘要；从不再次派发业务运行 |

三个线协议保持分工：Codex 与 MCP 使用 stdio JSON-RPC；MCP/CLI 与原 Native Host 使用带私有凭据的本机 IPC；Chrome Native Messaging 使用原帧协议和可信扩展 origin。MCP 不提供网页 HTTP 源码接口；没有新的本地服务或外部 CDP 执行器。完整 JSON envelope 仍限 60 KiB，大小校验和未知效果处理不放宽。

旧安装的 Host 是复制快照。增加 Page、provider 或 page.dispose 方法后须先停止既有运行、停用 Native，再按同一扩展/浏览器/profile 执行一次 `node native-agent/cli.mjs update --extension-id "实际扩展ID"`，随后重新启用。后续项目源文件修改无需重复安装。

`page.dispose` 会调用项目登记的清理函数，因此属于变更请求，丢失回执不可自动重试。只有原登记 Host、原 previewId、worldId、documentId、nonce 和网站授权均成立才可清理。清理失败不挂载新代码；超时或回执未知保留与 Controller 共用的执行栅栏。普通网页只见自己的 DOM，拿不到 Native、文件读取或生命周期控制权限。


## 历史 R1 / R6.2 记录（截至 2026-10-08）

以下保留当时的候选、命令、13 个打包入口与失败状态，仅用于追溯，不作为当前状态或默认开发操作。当前 Local Dev、受管 Page Stop 与真实 Native 状态见上节；当前固定构建入口和预算以仓库构建合同为准。历史 `NOT_TESTED` 不改写成今天的 PASS。


日期：2026-10-08。主干起点 66f11874fa27f6de438155124a3f772129386f8b。
分支：agent/native-agent-bridge-r1-20261008。状态：**NATIVE_HOST_SOURCE_IMPLEMENTED / NATIVE_NOT_TESTED / NOT_READY_FOR_MERGE**。

## 产品边界

普通用户安装扩展后继续直接使用 Side Panel 的 Task/Run；Native Messaging 不是依赖。Developer 在 Chrome 扩展详情的 Options（独立设置页）真实点击“授权并启用”，由该同步点击调用 \`permissions.request(nativeMessaging)\`；Chrome 站点权限必须独立经真实用户批准，Native 回调绝不调用权限请求或伪造可信手势。

R1 不改 Sidebar 三页签、不引入第二 Controller、TargetAuthority、Runner、Page DOM 旁路、权限数据库、Task/Result Store。新增 \`chrome.storage.local\` 中有限且持久的外部请求关联日志，不存脚本源码，不取代 Controller durable Run/Result。

## 组件真实映射

| 历史来源 | 复用内容 | 目标 R1 文件 | 调用者与验证 |
| --- | --- | --- | --- |
| \`opendesk/lab/browser-automation-core/protocol.mjs\` | 32 位小端 Native frame / UTF-8 实际字节、逐行 IPC 和有界 decoder | \`native-agent/wire.mjs\` | CLI / Native Host；\`native-agent-wire.test.mjs\` |
| 旧 \`native-host.mjs\` + \`broker.mjs\` | Chrome origin 约束、客户端凭证认证、私有 Socket、stdout 协议隔离、断连不重放 | \`native-agent/native-host.mjs\` **已实现；需要真实 macOS Chrome 验证** | Chrome connectNative → Host → CLI；需要真实 Mac 验证 |
| 旧 \`setup.mjs\` / \`installation.mjs\` | 绑定明确扩展 ID、注册 manifest、安装隔离、保留同名旧 Demo 文件 | \`native-agent/install.mjs\` | \`native-agent/cli.mjs setup/update/doctor/cleanup\`，Mac 待测 |
| 旧 \`client.mjs\` / MCP demo | 明确 requestId 与零自动动作重试的 CLI 边界 | \`native-agent/cli.mjs\` | Codex CLI；待 Host 实现和本机验证 |
| 旧浏览器 DOM Core + \`todo-user/src-bex\` | **只复用目标快照与结果行为语义，不复用旧执行器** | \`src/native-agent/host-adapter.js\` | 仅消费真实 \`RunHost.start()/stop()\`、Controller 查询 |
| 目标主干 \`src/platform/host/client.js\`、\`src/sw.js\` | 已注册 Host Port、Host Authority、现有连接 | \`src/native-agent/service-worker.js\` + 定向薄改动 | 受控 SW→存活 Host；\`native-agent-bridge.test.mjs\` |
| SW 固定打包入口 | 13 个严格 WXT 输出；可选 Native 协议和配置监听驻留同扩展的本地静态脚本，不放宽动态执行 | `src/entrypoints/transport.js` / `src/native-agent/transport.js` | `native-agent-package.test.mjs` + CI 生产/开发构建与 verify |
| 目标主干 \`src/ui/current-page-target.js\`、\`src/run-host.js\` | 当前窗口精确 document / 正式 Worker、RunId 和保存版本 | \`src/native-agent/host-adapter.js\` | \`native-agent-host.test.mjs\` |

**变化说明：** R1 将旧 Demo 中“独立 Broker 进程 + Native Host”合并为一个由 Chrome 启动的**独立本机 Node Host**，此进程同时负责私有 Unix IPC Socket；不需要另行保活第二个 Broker。Chrome Native Port 断开则 Host 退出，CLI 明确未就绪；任何不确定请求不自动重放。这个简化应在真实 Mac 验证之后才可接受。旧 Demo 的 \`org.opendesk.browser_core_demo\`、\`jpjgepfbapojijlabljgdpbhfmiapkin\`、credential 和 socket 完全保留不碰。

## 受控调用路径

\`\`\`text
Codex CLI --file frozen-request.json (本机 credential)
  → Native Host 私有 Unix Socket
  → Chrome Native Messaging (独立可选端口)
  → 固定包内 native-agent/transport.js (classic MV3 SW importScripts)
  → src/native-agent/service-worker.js (启用状态、requestDigest 和 Host 选择)
  → 已认证的 foundation Host Port (registrationId/documentId)
  → src/native-agent/host-adapter.js (当前 Sidebar window/document + permissions.contains)
  → 同一 scriptEditor.host.start({source,params,target,requestId})
  → startControllerRun (仅持久准入)
  → 同一 Controller / Sandbox Worker / PageProxy / Authority
  → 原有 durable Run / Result / Stop / worker retirement
\`\`\`

关闭/未打开 Sidebar 时没有真实 RunHost，拒绝 \`E_HOST_NOT_READY\`，**不占任务槽**。多个 Sidebar Host 需要选择从 \`bridge.status\` 列出的特定 \`registrationId\`。新页面、新端口、新 Chrome session 重新调用 \`target.current\` 获取实际 tab/document/URL；不修改业务脚本源码 hash。

**API v1**（CLI 参数放在 UTF-8 JSON 文件，CLI 绝不自动 retry）：

- \`bridge.status\`：扩展身份、Native bridge 状态、已登记 Host 列表。
- \`target.current\`：需指定或唯一选择 Host，返回实际 \`registrationId\` 与 \`target\` 快照。
- \`script.save\`：\`scriptId\` / \`expectedRevision\` / \`sourceUtf8\`；复用已有 Controller Revision CAS。
- \`run.start\`：\`source:{kind:'draft',sourceUtf8}\` 或 \`source:{kind:'saved',scriptId,revision,contentHash}\`、精确 \`target\`、\`params\`、可选 \`deadlineMs\`；返回 \`runId\` 和 \`completion:'PENDING'\`，**不是业务成功回执**。
- \`run.get\`：仅对本 Agent 已确认归属的 runId 读取原 Controller 持久 snapshot。
- \`run.stop\`：只停止本 Agent 已确认归属的 runId；走相同 RunHost Stop。

\`target\` 必须来自相同 Host 最近实际 CurrentPage 观察、且在运行时二次核对 \`windowId/tabId/frameId/documentId/URL/origin\`；站点须已有 Chrome grant。外部请求不能批准 Candidate 或 Available，亦不能替换正式 Worker。外部保存脚本与 Task 发布无关。

## 幂等和未知效果合同

SW 在转发每条外部**变更请求**（\`script.save\` / \`run.start\` / \`run.stop\`）之前，在 \`chrome.storage.local\` 的 \`opendesk.native-agent.ledger.v1\` 持久保存外部 requestId、规范化输入 SHA-256、Host registrationId 与 \`OUTCOME_UNKNOWN\` 栅栏。只有真实 Host 回包后填充 result/runId。相同 requestId+digest 只复用原回包或返回未知，不重新执行；不同 digest 返回 \`E_REQUEST_CONFLICT\`。日志容量 256：满额拒绝新请求、不随意丢弃可能存在的副作用记录。

SW / Native / CLI 断连或者超时，只返回 \`OUTCOME_UNKNOWN\`，不能重放；这不意味着页面动作一定成功。只有得到原有 Controller terminal run/result/retirement 的原始证据，才能声称完成。

## 安装与安全

macOS R1 源码安装目录预定 \`~/.opendesk-browser/native-agent-r1\`，使用独立 Native manifest 名称 \`com.shopable.opendesk_browser.agent\`，Chrome \`allowed_origins\` 绑定本次 Extension ID。不要采用旧 Demo ID。\`setup\` 复制本机 Node 组件快照至私有目录，并将证书式随机令牌写在 0600 文件；Native Host stdout 仅允许 UTF-8 长度帧，诊断走 stderr。Host 进程同时作为本地 Broker，不需要二次启动。

**历史实施状态（2026-10-08）：** `native-agent/native-host.mjs` 已在现有 PR #11 分支，Linux/Node 模拟 IPC 与权限/Service Worker/Host 组件测试成功。为严格保留原 **320 KiB** `sw.js` 上限，改为只加载固定的扩展内部 `native-agent/transport.js` 经典脚本：`src/entrypoints/transport.js` 通过 WXT 打包，`src/native-agent/transport.js` 仅注册配置/宿主回包监听并调用原来的 Native Agent Service，复用同一受权 `hostPorts` 和 RunHost，不建第二业务 Controller。`scripts/build-contract.mjs` / `wxt.config.mjs` 固定 **13 个**源码入口；`scripts/verify-package.mjs` 仅为 `sw.js` 中精确字面量 `importScripts('native-agent/transport.js')` 开小范围例外，拒绝远程、动态和其它 importScripts。GitHub Actions 在 `c3e6e0387fa9c0c468008e36ac9bf86edbf51c0a` 的 Native、Sidebar、依赖、站点授权 4 项均通过，其中 Native CI 记录 `npm run check`、生产/开发 build、verify 均成功，未扩大 SW 预算。**该历史候选只证明 Node 和包；后续独立 macOS-15 Host/CLI 模拟 Chrome 帧测试见下文。真实 Chrome Native Messaging、Options 可信点击、网站 grant、Codex draft/saved/Stop/Result、断连/重启仍未完成，禁止标记最终 NATIVE_PASS 或提前合入 main。**

下一阶段：\`docs/framework/prompts/goal-native-agent-local-acceptance-r1.txt\`。

## 2026-10-08 历史候选的分层验收

- **SOURCE / NODE / PACKAGE：PASS（历史已校验 HEAD）**。以 `9f4635ae3d1bb1a04fec810599305656972005a8` 对应的 GitHub Actions [Native Agent R1](https://github.com/shopable-ai/opendesk-browser/actions/runs/37792731631) 为准：28 项定向 Node、55 项共享 Node、check、WXT 13 固定入口的生产/开发构建与 verify 均成功；生产 SW 约 324.76 KB，未提升原 320 KiB（327680 字节）上限。Schema 自适应位宽只用于 SW，其他经典 IIFE 保持原输出。
- **真实 macOS Node Host + AF_UNIX + CLI：CI 受控环境 PASS**。同一次 macOS-15 Actions 在独立临时 HOME 安装，校验 Native Host 可执行入口、0600 凭据和 Socket、32 字符扩展 ID、错误 origin 拒绝、真实 Unix Socket 与 CLI 成功认证/单次请求、停止清理；Google Chrome 与 Chrome for Testing 两种 manifest 均各自做了独立安装测试，不覆盖旧 Demo。**Chrome 侧 hello/welcome/response 帧由测试程序模拟，不是浏览器。**
- **Chrome Extension / Native Messaging / 可信权限操作 / Codex E2E / 页面真实动作及重启：NOT_TESTED**。没有实际浏览器实例加载相同安装包，未获得真实 Options 权限回执和网页 grant，不能认为 R1 已具备正式合入条件。用户本机 Mac Worktree、profile、stash、未提交数据均未触及。

Chrome 官方文档在版本 **146 起**区分 macOS 上 Google Chrome 和 Chrome for Testing 的 NativeMessagingHosts 用户目录。CLI 默认 `node native-agent/cli.mjs setup --extension-id <real-id>` 使用 Chrome；使用 Chrome for Testing（146 或更高）时明确指定 `node native-agent/cli.mjs setup --browser cft --extension-id <real-id>`。旧版 CFT 的目录行为不同，不用当前 `--browser cft` 推断旧版安装成功。同一安装根只绑定一个浏览器版本及扩展 ID，切换先停止 Native Host、安全清理，再重新 setup 和 doctor。

## 历史候选当时仍需核实的问题

1. 需要实证 \`chrome.runtime.connectNative\` 在可选权限首次批准后无需刷新 SW 即可调用、Native manifest 路径和稳定扩展 ID。
2. 无 SW 持久监听 Host ACK 的情况下，极小窗口内回包丢失仍可能只有关联日志 \`OUTCOME_UNKNOWN\` 而无 runId；不能因此再执行。可在受控 Controller read-only run journal 内用 requestId 对账，但不能建立新的执行旁路。
3. \`chrome.storage.local\` 相关日志需要显式人工备份、清理策略和原生重启核对；容量达到上限应 fail closed。
4. 必须在同一真实版本 Chrome 和 CI 对齐所有打包文件 SHA、Manifest options 页、Native Host 脚本快照，不将 source check 作为运行证据。
5. PR #9（Sidebar R5）已经合并；PR #7 已关闭但未以原 PR 合并。新的 main 已有集中站点授权代码，候选已逐项保留 `siteAccess` 初始化、权限检查和生命周期清理。下一轮必须核对现行站点授权 UI 与 Agent `permissions.contains` 的一致性，不把 Native 接入当网站授权。

## R6.2 Native Bridge 安全收敛（2026-10-08，未完成原生验收）

现有 PR #11 未替换 Native Messaging，以下仅为小范围安全边界修复，保留同一 RunHost、Authority、Controller、Worker、Durable Result 和权限体系：

1. src/native-agent/service-worker.js 中 run.get/run.stop 要求 runId 在 Native ledger 中已确认 ACKNOWLEDGED，且 **registrationId 必须等于最初 run.start 的 Host**；跨 Sidebar Host 不能获取或停止另一 Host 的运行。
2. 已投递变更并由 Host 回复 ACK 后，如果写入 storage.local 的 finalize 失败，按 **OUTCOME_UNKNOWN** 返回；不能误称 FAILED_CONFIRMED 而使上层 Agent 误以为可以重新操作。相同 requestId 已留账本栅栏，仍不得重复派发。
3. tests/environment/native-agent-bridge.test.mjs 新增这两项失败路径，tests/environment/agent-to-task-fixtures.test.mjs 校验只读 observe 草稿与现代 Task v1 package 的不可变 SHA；这些只属于 Node 组件层证据。

既有 [Native CI 37793448204](https://github.com/shopable-ai/opendesk-browser/actions/runs/37793448204) 于 8ab0ada6 HEAD 生产 sw.js=324759 bytes，上限 327680 bytes，Node、源码检查、双构建、verify 均通过。**此为本轮修改前的历史基线，新增提交必须重新验证**。Native Host 的 macOS Actions 使用真实临时 Host/Socket，但 Chrome 帧仍为模拟。

Agent 观察、draft/saved JS、Candidate→Verification→Available→Install 和脱离 AI 的复用仅在 [Agent→Task R1 合同](agent-to-task-contract-r1.zh-CN.md) 中定义；不向 Native 新增直接发布 RPC，也不伪造已验证状态。真实 Mac Chrome/Codex、用户手势、站点 grant、documentId、断线、关闭 Bridge 后普通 Task 仍需现场验收。该 R1 / R6.2 历史候选当时为 NATIVE_CHROME_VERIFIED=NOT_TESTED、AI_AGENT_E2E_VERIFIED=NOT_TESTED、FINAL_FRAMEWORK_ACCEPTED=NO；不代表上节 R2.2 的当前定向状态。

### 独立 CFT profile 的 Native Host 注册目录

R62 本地验收发现：使用有效 `--user-data-dir` 启动 Chrome for Testing 时，Native Messaging host 解析跟随该 profile 目录；仅写入默认用户 `Google/ChromeForTesting/NativeMessagingHosts` 不能证明独立 profile 已注册。当前真实 Chrome 测试通过 `node native-agent/cli.mjs setup --browser cft --extension-id <实际ID> --user-data-dir <profile>` 让 CLI 直接写入 `<profile>/NativeMessagingHosts`，并在测试中断言 manifest 目录、allowed_origins 与 Host 路径身份。

该结论只补充独立 profile 的验收驱动和排障记录，不改变 Host/CLI 凭据、Native 协议、MCP stdio JSON-RPC、Controller RunHost 或证据等级。R62 原始失败与恢复记录保留在 `docs/framework/evidence/r62-local-acceptance-01a11c20/`；本次合并不把其真实浏览器结果提升为当前候选的最终 PASS。
