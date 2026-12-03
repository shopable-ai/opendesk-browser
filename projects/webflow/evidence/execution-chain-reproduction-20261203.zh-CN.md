# 「我的」与 Web Flow 执行链复跑手册

2026-12-03，北京时间。源码基线 `main` / `b2ac2e089`，包括当时工作树内的并行接线。开始时 R2 待独立复审，核对期间产品合同和执行计划的候选标题更新为 R3，独立评审仍未给出冻结回执。本手册记录现行调用、夹具回执和④的实载步骤。正式共享实现以评审冻结后各原 owner 的合同为准。[产品合同](../docs/product-contract.zh-CN.md) · [执行计划](../docs/execution-plan.zh-CN.md) · [独立评审对话](https://chatgpt.com/codex/thread/01a23797-d859-7d91-9ce1-9c8f2516cda3)

## 两条入口与同一运行权威

~~~mermaid
flowchart TD
  M[我的 · 参数与运行] --> MT[可信点击 · 冻结目标 · resolveInstalledTask]
  MT --> MH[可见侧栏 RunHost.start · 手动 requestId]
  A[原 A · 本轮可信提交 · 唯一完整 V2 回复] --> C[固定 Content · witnessSubmission]
  C --> S[Worker · auto-task · 顶层原文档和注册复验]
  S --> P[共用 V2 parser · matchV2 · 精确安装]
  P --> L[原 Ledger · 待审 Request]
  L --> G[可信 CurrentTask · 授权及原 A 定向交接]
  G --> O[原 A background-ready · arm · offscreen claim]
  O --> WH[Offscreen RunHost.start · 原 Web Flow requestId]
  MH --> R[同一 Authority · startControllerRun · 独占槽与绑定 B]
  WH --> R
  R --> X[同一 Controller Worker · 原 B 顶层文档]
  X --> D[finishControllerRun · Durable Result · retireControllerTarget]
  D --> MR[手动 snapshotControllerRun · 同次 Run 和 Result]
  D --> WR[Web Flow settle · 同一 Request Run Result · query 或 history]
  P -.-> PR[Developer 模拟只读复用解析和匹配]
~~~

- **「我的」。** 打开参数面板和点击`运行任务`均走可信侧栏。`taskRunClick → run` 检查 `event.isTrusted`、当前面板身份、运行占用、安装启用和 Chrome 站点权限。命中允许 origin 的当前页会被借用，按 `tabId / frameId / documentId / expectedUrl / expectedWindowId` 前后复验。非同源入口从 Manifest 选首页，使用 `target.mode:"owned"`。从 `resolveInstalledTask` 读回 pin，RunHost 以 `source:{kind:"saved",scriptId,revision,contentHash}`、`expectedTaskInstallationId`、`expectedTaskGeneration`、参数和新的手动 `requestId` 调原 Authority。历史 UI 会按脚本列出近期执行。单次对账用可信客户端 `snapshotControllerRun({runId})`，缺 Run ID 时用 `{requestId}`，两者互斥。以 `run.resultId` 连接 `results[]` 和原退休记录。[手动入口](../../../src/ui/task-workbench.js#L1333) · [安装 pin 与启动](../../../src/ui/task-workbench.js#L1420) · [手动历史](../../../src/ui/task-workbench.js#L1150) · [Authority Snapshot](../../../src/platform/host/controller-methods.js#L260)
- **Web Flow。** 固定 Content 见证本轮提交，发现唯一完整助手回复，提交 `auto-task`、候选字节和轮次标识。Worker 用 Chrome 实际 sender 和当前顶层文档核对 A，再复读 DOM 中原回复，验证应用注册、固定入口和受审安装，之后才准入原 Ledger。可信侧栏按原 Request/来源/冻结 scope 审阅，定向通知原 A 的 `documentId`。原 A 回 `background-ready` 后才 arm 和唤起已有 offscreen Runner；只允许原 offscreen 文档消费，并在 `withControllerAdmission` 写提交围栏并最终复验。`controllerSubmitted` 发生在 Authority 最终接纳之前，需读取唯一原 Run 才能证明准入。可信 `history` 和 `diagnostic-read/verify` 按原 Request/Run/Result 查证，同文档 `query` 只查状态。`none` 的 `settle` 在原 Run 终态与释放、结果校验通过后登记 `not-required`。[Content](../trusted/chatgpt-bridge-page.js#L227) · [Worker](../../../src/sw.js#L202) · [DOM 复读](../../../src/native-agent/workspace-chatgpt.js#L28) · [匹配与派发](../../../src/native-agent/chatgpt-background-adapter.js#L86) · [可信批准及交接](../../../src/native-agent/chatgpt-fixed-bridge-host.js#L761) · [原提交围栏](../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L474) · [领取、结算与历史](../../../src/page-events/web-task-ingress.js#L205)
- **共同身份。** 对比 `taskId / version / manifestHash / sourceHash / installationId / generation`。Manifest 的 `program.sourceHash` 同一值在安装和 saved 请求里叫 `contentHash`，另对照 `scriptId / revision`。Web Flow 的 `candidateId` 属于候选，`requestId` 由原 Ledger 分配，手动 `requestId` 来自其原运行入口。两条路径都从 Authority 接纳记录连接 `runId → resultId`，并按各自原宿主 document 回查。0.2.3 的 `scriptId` 为 `task:chatgpt.conversation.create:0.2.3`，源码 revision 为 `1`，`manifestHash` 为 `fb95e65808513aa3116cdeb7f6e87a4414a344721fe6e2e3dd3a9c045674c20b`，`sourceHash` 为 `05555aaad0ad9a6bccd2aae7b67490576c7215e106d13670d847b1a1000f341c`。`installationId / generation` 从每次真实安装读回，测试和官网各有独立值。[发行包](../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json) · [安装核验](../../../src/native-agent/chatgpt-background-adapter.js#L36) · [RunHost](../../../src/run-host.js#L54)

## 六段独立复跑与推进条件

下面的逻辑调用均位于现有可信调用方或隔离夹具。操作实载时通过原 UI 和原来源读取。使用从上一段原回执读回的身份；检查日志缺席时记为未观测。运行夹具前记录 Request、Run、Result、B、页面写入、Send 的基线计数。

| 段 | 单段输入与动作 | 通过回执以及继续条件 | 停止与只读对账 |
|---|---|---|---|
| ① 接收与解析 | 实载由 A 的本轮原生提交触发。离线由 `readChatGPTEdit` 从合成 A 读当前回复，再向 `ingress.handleChatGPT` 送 `auto-task`、`candidateText/turnKey/answerKey/roundKey/attemptKey`。独立解析可将下方五字段 JSON 粘贴到 Developer「模拟事件」，或以 `validateWebFlowTaskIntentV2(text)` 读回值。 | 真实 `receive:received → parse:confirmed`，原 A 的 tab、顶层 document、当前 URL 与同轮回复一致。Developer `source:simulation`、`parse:confirmed` 直接证明解析。手动入口此段以参数面板当前目标和输入读回为证。 | `E_BRIDGE_FORMAT`、`E_BRIDGE_SCHEMA`、旧文档 `E_WEB_TASK_SOURCE`、多候选 `E_EDIT_AMBIGUOUS`。未见本轮提交或完整唯一回复时停在 A，部分证据用 `unknown` 或未观测，无后续 Run。 |
| ② 唯一匹配 | 给原 `matchV2` 合法候选及真实/测试安装。模拟调用 `diagnostic-simulate` 的 `input` 只含一段 JSON 或围栏，复用原解析和 matcher，`initializeCatalog:false`。真实入账后，离线通过 `inspectWebTask(requestId)` 查冻结 `scope.installation`。手动通过 `resolveInstalledTask` 对比面板冻结的任务、版本和安装代次。 | `registration:confirmed`、`match:confirmed`；比对启用、原 Available、单一受审绑定、完整 pin、origin、参数和 `none`。模拟只回 `taskId/version`；真实 `admission` 回原 Request。待审零 Run/B。 | 无绑定 `E_WEBFLOW_TARGET_UNBOUND`，未安装 `E_TASK_NOT_INSTALLED`，停用 `E_TASK_DISABLED`，身份冲突 `E_WEBFLOW_TARGET_BINDING`，Available 缺失 `E_TASK_NOT_AVAILABLE`，安装漂移 `E_BRIDGE_REVISION`。I/O 未确认 `match:unknown / E_WEB_TASK_UNKNOWN` 时从原入口查。模拟前后业务账本、Run、B 和发送均须零增量。 |
| ③ 本次授权 | Web Flow 用原 Request、A 和冻结 scope 点可信侧栏。离线运行 `v2-approve-pending`，先用合成页面 sender 查拒绝，再用合成可信 panel sender 查批准。手动以真实「运行任务」按钮点击、已审安装及当前 Chrome 权限准入。 | `pendingApproval:true` 对应 `prepared / pending-approval`，此时 `claim:null`，零 Run/B。离线现行批准回 `{ok:true,data:{approved:true}}`，并保留原 scope。④要求另读回仅本次的 `v2Authorization`、原全局设置及政策代次，持续 grant 计数零增量；同范围新候选仍待审。原批准写入确认后才定向交接 A。 | 页面 sender `E_BRIDGE_SENDER`、未批/过期 `E_WEBFLOW_V2_DENIED`、来源/安装漂移或撤权；写入和定向 A 的 ACK 分别记录。现行按钮显示「单次执行」仍走持续批准，④在该候选只取待审证据，单次批准端到端待②和评审冻结后复验。 |
| ④ Run 准入与 B | 对原 A 的 `background-ready(requestId)` 读 `ready:true`，再由原 offscreen 调 `claim` 并以冻结 saved pin 调 `RunHost.start`。手动点击直接到同一 Authority。查原槽、Run 和 target-creation journal，并用 Chrome 读回创建及最终绑定的 B。 | `dispatch:armed` 只证明就绪及唤起。原 Request `consumed`，只有一个原 `webHostDocumentId`、一次 claim、一条同 `requestId` 的 Run、一次 B 创建/导航，第二次 tick 为 `null`。获权浏览器观察补 B 的实际 `windowId/tabId/documentId`、`frameId:0`、origin、活动状态、焦点及 `targetSessionId/targetVersion`。确认绑定和 Authority start 回执后才观察 Worker。 | 槽忙、授予恢复前身份不符、跨 host 或撤权在本段停。ACK 丢失时按 `requestId` 查原槽和 Run；原持有方用 `fenceControllerAdmission` 判定 `not-admitted` 或定位原已准入 Run，并沿原退休链释放。原回执未明时保持围栏。同次 Run 期间 B 不换页重跑。 |
| ⑤ 执行 | 先用 `send:false` 与固定 prompt，从 B 空白 composer 使用原 Locator 填入并 `inputValue()` 逐字读回。Ego 自有夹具另用 `send:true`，以已批准参数和原 B 验证 Send。 | 拟稿 `draft-prepared / readbackConfirmed:true / messageConfirmed:false`，B 零提交，A URL 和草稿原样。执行段分别记 `fill` 成功、唯一可见可用且稳定的 Send 控件、`click` 派发一次、同一 B 的官方用户/助手标识、完整回答；`reply-complete / messageConfirmed:true` 证明提交及回答已确认。浏览器原生读取实际页面值，检查每个 LF、空格和标记。 | 草稿/附件/现有 turn、读回不符或 `E_CHAT_SEND_PREFLIGHT` 时停在 Send 前。有命令派发但回执缺失，查 journal 和站点原 turn；`E_EFFECT_UNKNOWN / No tab with id` 只能证明该步不明，不能推断实际写入或未写入，禁止再填、再点或新建 B。 |
| ⑥ 持久结果与交付 | 手动按 `snapshotControllerRun({runId})` 对账。Web Flow 用原 offscreen `settle`、原同源 `query`、可信 `history` 和 `diagnostic-read/verify`，用同一原 Request、Run 和 Result。 | Result 用 `run.resultId` 匹配唯一 `controller-result`、pin 和结果契约。记录 `completed / persistence:verified / release:released / delivery:not-required` 或明确失败。不回填模式 A 零写入；拟稿结果只证明草稿，发送结果要与 B 完整回答逐字一致。独立核对运行槽和 `retain-on-success` 的 `owned-transferred-to-user`。 | `UNKNOWN`、`E_WEB_TASK_UNKNOWN`、拒绝、失权以及多条或不匹配的 Result 都停止披露和交付。可信诊断仅取受权关联 ID 和状态。`paused_unknown` 是结算状态，`effect_unknown` 是具体页面动作，`revoked` 是 Request 状态，分别保留。结果已释放仍可能是失败或未知。 |

[离线阶段断言](../tests/diagnostic-controller-fixture.test.mjs#L200) · [Task 原脚本](../../../task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js) · [诊断状态投影](../trusted/chatgpt-trigger-diagnostics.js#L182) · [结果与退休](../../../src/run-host.js#L166) · [风险及停止点](../docs/execution-plan.zh-CN.md#原请求查询与停止点)

### 固定输入与最小命令

从仓库根运行。Developer 模拟和离线贯通共用下面的输入形状及 Task 参数。此处的 ID 是夹具值。真实 A 由当前助手回复生成从未使用的候选 ID。

~~~json
{"protocol":"webflow.task.intent.v2","candidateId":"offline-v2-controller-candidate","taskId":"chatgpt.conversation.create","args":{"prompt":"Offline Web Flow fixture draft","send":false},"returnMode":"none"}
~~~

~~~sh
# 六段贯通，输出原 Request / Run / Result
node --test projects/webflow/tests/diagnostic-controller-fixture.test.mjs

# ① 格式、轮次及候选冲突。失败与歧义零后续准入
node --test --test-name-pattern='malformed escapes|final reply verifier rejects streaming, incomplete and ambiguous' \
  projects/webflow/tests/reply-admission.test.mjs

# ② 读真实安装校验器。无匹配、未安装、冲突、非可信和 Standard 拒绝
node --test --test-name-pattern='simulation uses the real install verifier|Developer simulation shares V2 parsing' \
  projects/webflow/tests/background-task-verification.test.mjs projects/webflow/tests/chatgpt-background-ingress.test.mjs

# ③ 待审批与最后复验撤权。零提交或拒绝披露原受限结果
node --test --test-name-pattern='pending range review|history denies durable data after original auto grant|revocation inside the final authoritative reply read' \
  projects/webflow/tests/chatgpt-background-ingress.test.mjs projects/webflow/tests/reply-admission.test.mjs

# ④ 重复、原领取与准入 ACK。原 host 对账，已创建的 B 释放，零重放
node --test --test-name-pattern='only once across worker restart|lost claim ACK|exactly once through the ingress verifier|offscreen V2 startup ACK loss|lost manual admission' \
  tests/environment/web-task-ingress.test.mjs tests/framework/run-host-recovery.test.mjs
node --test --test-name-pattern='installed task refuses stale target|twenty installed Task runs|owned shared sheet keeps' \
  tests/environment/task-workbench.test.mjs

# ⑤ Task 精确读回、Send 前围栏和丢失 Send ACK
node --test task-packs/chatgpt.conversation.create/tests/paragraph-composer.test.mjs

# ⑥ 原结果、已知零派发、歧义和未知
node --test --test-name-pattern='0.2.3 no-return settles|terminal history rejects denied|lost execution ACK and SW restart|missing Run with|lost Run lookup' \
  projects/webflow/tests/chatgpt-background-ingress.test.mjs
~~~

验证②可把固定输入中的 `taskId` 换成 `unknown.search.top3`，预期 `E_WEBFLOW_TARGET_UNBOUND`。缺安装、错误 scriptId 和 Available 不一致由原安装读取夹具注入固定快照，测试前后分别读业务存储及 Run。贯通夹具用合成 A/B、panel/offscreen sender 和安装环境，复用原 Ledger、Gate、Authority、RunHost、Controller 和 Result 编解码。实际浏览器回环先运行 `ego-browser skill`，再按 [Task README 原命令](../../../task-packs/chatgpt.conversation.create/README.md#复跑本机夹具) 取得自有 TaskSpace 和对应回执，最终以同一 ID 调用 `finish({keep:[]})`。

## 本轮回执

- **Web Flow 离线，Node v24.16.0。** `4a2932ff-bb0f-459b-8cdf-5ac57c9867a8 → f73242d5-68b4-4c47-9f70-71210f98abe5 → 883ea16e-6241-47ee-ad2e-dfc8e6715437`。待审时无法领取，原面板批准后须等 A ready，随后只一次 Worker 和 B 创建。原读取接口对同一次 Run 读到 `completed / verified / not-required / released`；B 读回 `Offline Web Flow fixture draft`。零页面提交、零外部调用、零 Worker 网络尝试；第二次 tick 为空。诊断不包含 prompt。这里的批准是现行持续审批实现。四组相关定向测试合计通过 53 项，另外通过 1 项未完成/歧义回复拒绝。
- **Ego Task 0.2.3 回环。** `send:false` 的 Run `ba27c693-37fd-4d2d-be77-a3c073ef5424`，Result `d63b89e4-a5a0-4cb3-9d3a-2ab71aadb650`。B 读回 `"[standalone-draft]\n\n leading  spaces 🕊\ntrailing "`，零提交；原 A 仍是 `/source`、原草稿和零提交。B 在退休后按 `owned-transferred-to-user` 交还，原回执 `releaseCount:1`。`send:true` 的 Run `83cecbb0-576b-4b0c-b85b-6fa84f925c40`，Result `1ac4be9a-c86a-4bdd-bb24-ba7e8899a76b`；只收到 `"[standalone-send]\n\n第二段  两个空格 🕊"` 一次。B 的完整回答 `"第一行：🙂\n\n第二行：完整结果。"` 与同一 Result 逐字一致，已释放。TaskSpace `7` 最终 `closedSpace:true`、关闭 `p1/p2`。两次运行从原 RunHost 受控入口进入，Chrome 身份、真实安装存储和官网 origin 由适配器提供，Ego 执行回环真实编辑与提交。现有输出给出原 Run/Result；要核对该夹具的手动 requestId，可从原 `snapshotControllerRun({runId}).run.requestId` 读取，当前夹具 stdout 未投影该字段。[夹具代码](../../../task-packs/chatgpt.conversation.create/tests/standalone-ego.mjs#L132)
- **官网历史只读证据。** `9631f561-bb94-43a6-bdfe-b2e090fa61b4 → 8a1ed67c-7d35-4fe6-9be6-e86e944a056e → 1d84c472-44f4-4530-b199-a5b9e414e6ac`。④ 在 12 月 3 日 00:35 从原身份读回唯一 Run/Result、一次 B 创建、一次 `locatorAction(fill)` 派发并报 `effect_unknown / E_EFFECT_UNKNOWN / No tab with id`。原 Run 已释放，Request 投影 `revoked`，无 Send 派发或发送回执。B 失联原因与 fill 实效未知。此项继续只读，零重放。[④ 原请求对账](../docs/execution-plan.zh-CN.md#-ego-实载预检与原请求对账2026-12-03)

## ④ 实载复跑

**当前固定待审候选为 R16。** 现场操作按 R16 的两条精确拟稿正文、完整 A 提交模板与预期 V2 围栏执行。候选还需四位独立复评与同候选实证。本手册下列早期向量和持续批准回执用于历史对账。两条新官网拟稿只用 `send:false`，Web Flow 明确 `returnMode:none`，旧持续批准不能作为本次仅一次的审批凭证。[R16 原件](r16-review-candidate-20261203.zh-CN.md#用户操作)

④ 先沿原调试环境读回同包审批状态、实际安装六元组与 ready，再核同候选的侧栏、Worker 和 A/B Content revision。当前停在可信任务目录的同包确认，上一轮实际 Ego 官网和公网对照均在导航时报代理错误。回环 E01W/E03/E11、官网登录和 provider 收据尚待验证。正文、原 ID 和清理按 R16 白名单归档。应清理资源状态未知时保留该例开放，产品明确交还给用户的原 B 凭交还与一次释放回执结账。[现场停点与六段实证](../docs/execution-plan.zh-CN.md#r15-固定候选独立复评与六段实证2026-12-03) · [R16 回环与清理](r16-review-candidate-20261203.zh-CN.md#e01we03e11--④-的被动复跑)

④ 在原开发环境串行执行。先从「调试 → 本地开发服务」读实际扩展 ID、Side Panel 文档、窗口、工作区路径 `dist/development`、当前连接和已应用 revision；与 Worker/磁盘标记相验。核对已有 Web Flow 与精确 0.2.3 安装。此次本机只读未见 43119/43120 监听，待由原开发环境 owner 核对现有服务和加载版本。④ 上次实际预检确认 GrayDove Developer 2.0.6、Web Flow 1.0.0、扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、已应用 revision `7749859d0274508af43d129c49d9809c472bf8cd8b6fd68bbf4081a65e834813`，并看到「我的」参数入口。④ 最新官网与公网对照仍报 `ERR_PROXY_CONNECTION_FAILED`，发生在网站登录前。复查用④自有 Ego TaskSpace 和去敏 A；先确认官网及对照导航、空闲登录状态和可用站点权限，再开始用例。短期供本任务使用的回环浏览器不代替实载候选。[④ 最新实载记录](../docs/execution-plan.zh-CN.md#-ego-实载预检与原请求对账2026-12-03) · [④ 联调对话](https://chatgpt.com/codex/thread/01a2378c-19f9-7d93-9d9c-9b038a50a3cd)

### 用例 A · 从非 ChatGPT 页经「我的」拟稿

1. 保留 A 原浏览器窗口，记录其 URL、composer 原值和用户轮次数。用原 Chrome 入口新开专属调试窗口，在非 `chatgpt.com` 的普通启动页打开真实「我的 → 已安装任务 → ChatGPT 新对话 → 参数与运行」。记录 A、启动页及侧栏的实际 `windowId/tabId/documentId`、活动状态、系统焦点和页面焦点。对照「将新建独立网页」，确认正在使用预期 0.2.3 安装。
2. JSON 模式粘贴下列向量，读回并确认同一输入与目标，只点击一次「运行任务」。B 建立后先读原 Run 的绑定证据，再读取 B 编辑器的段落和浏览器原生焦点。核对 B 的 `windowId/tabId/documentId`、顶层文档与 origin 及 B 是否从占槽开始就归调试窗，避免移动仍由 Run 管理的标签。现行 `tabs.create({active:false})` 未指定 `windowId`。B 归属错误或缺实际标识时，记录失败/未观测及原 Run；框架 owner 重查窗口绑定。`bringToFront()` 只能激活现有目标。
3. B 草稿与向量逐字相等，用户 turn/发送命令差量为零；A URL、草稿和轮次不变。用可信原 `snapshotControllerRun({runId})` 记录其 `requestId/runId/resultId`、saved pin、`draft-prepared/readbackConfirmed`、原 `retainedTarget`、`releaseCount` 和 `released`。保留 B 到读回结束，仅清理本用例创建且已交还的 B。必要时在已释放的同一 B 上用 Chrome 手动确认焦点与标签归属，另记时间，保留运行中窗口证据。

~~~json
{"prompt":"[OD-STANDALONE-DRAFT]\n\n leading  spaces 🕊\ntrailing ","send":false}
~~~

### 用例 B · 新的官网 V2 事件，显式不回填

1. 用专属、已登录的普通 ChatGPT A，确认空闲、监听 ready、有明确权限且不存在适用持续授权。按「运行与授权 → 使用说明 → ChatGPT 一次接入」核对 0.2.3 能力说明并读回已生效的项目指令。若需要提交或保存内容，取得该次动作授权。记录应用、安装 pin、原 A 的 native 文档和 A/B/Run/Result 计数基线。候选内容须来自 A 的真实助手回复。
2. ④ 取得该次 A 提交的明确授权后，在 A 粘贴下方的 A 输入，逐字读回，再提交一次。预期当前助手回复的唯一完整 `opendesk-task` 围栏包含下方五字段，使用本轮生成的新 ID。最多观察完整回复 180 秒、准入 30 秒。若官网错误、回复有歧义或没收到回执，按同一原轮次读诊断，不提交第二次。
3. 读原可信「当前任务 → 本次诊断」与后台原记录。记 `requestId`、原 A、`candidateId`、实际精确 pin 和 `pendingApproval:true`，证明待审零 Run、B、发送。需要按 R3 方案复验本次专属批准时，如现行构建只提供写入持续 scope 的 `v2-approve-pending`，停止于待审。批准不产生新持续 scope 的实载候选可用后，由④对该 Request 真实点击一次，读取授权原行、A 交接 ACK、armed、原 offscreen 一次领取和同一 Authority Run。必要时核对同范围全新候选仍待审，不改变旧 Request。
4. 记录 B window/tab/document、默认后台状态和实际焦点。B 草稿逐字一致，B 零提交；与用例第 2 步已授权的 A 提交相比，Web Flow 处理阶段 A 零新增用户轮次、零程序写入或回传。原 `query/history/diagnostic-read` 读出 `requestId → runId → resultId`、`draft-prepared`、`not-required` 和原释放，只读重开后仍为同一组。若另要在官网 B 用 `send:true` 验证完整回答，另给明确的本次授权和全新候选；本用例和常规诊断使用草稿。夹具的 `send:true` 已独立证明单次提交与完整结果。

A 输入

~~~text
请在独立的新 ChatGPT 对话准备一份草稿，不提交 B，也不回填本对话。提示词按下面的 JSON 字符串解码，逐字保留空行和空格。
"[OD-WF-NONE-20261203]\n\n leading  spaces "
~~~

预期候选

~~~json
{"protocol":"webflow.task.intent.v2","candidateId":"wf-REPLACE-WITH-NEW-UNIQUE-ID","taskId":"chatgpt.conversation.create","args":{"prompt":"[OD-WF-NONE-20261203]\n\n leading  spaces ","send":false},"returnMode":"none"}
~~~

## 实载缺口与责任人

| 实际缺口 | 责任人与下一次可验证条件 |
|---|---|
| R2 未冻结，R3 正在整理/复审。 | 独立评审对话确认同一冻结 PRD 与执行计划。共享实现和实载后续以原 owner 的已冻结合同推进。 |
| 现行批准可跨候选复用，R3 的 Request 专属许可缺可信写入口。 | ② 与原授权/UI owner 延用现有可信 Host、Ledger 和 Gate。新增测试接缝只需在隔离审批现有事务前后读取旧设置/epoch、原 Request 许可、第二候选及调用计数。先验一条批准、零新增持续 grant，再由④实载，禁止将模拟入口接成授权。 |
| owned 创建未固定调试窗口，历史 B 失联实因未观测。 | 原 Authority/Controller owner 同②核对 `tabs.create` 调用范围与可信侧栏窗口绑定。④在官网恢复后收集原窗口、标签、文档和实际焦点。失败需同一 B 的创建、导航、替换/移除与 Locator 证据；历史未知不重放。 |
| 现有诊断可读原回执，实载合流候选和受限历史响应仍待证。 | ③核对原可信投影、过期 fence 和诊断失权时的可见范围；②核对原 history 服务端返回。已有差异是受限响应可能带 `scope/candidate`。沿原接口验证字段级裁剪与撤权，不另造读写面。①继续持有 Task 0.2.3 源码与精确执行夹具。 |
| 官网网络和持续更新连接未复验，未有新的官网 Run。 | ④保留共享浏览器及原生 UI 所有权。官网与公网对照导航恢复，原 watcher 与应用 revision 相符，且任务已审安装后，按用例 A 和 B 串行取证。仅可查原历史行的情况继续保持只读。 |

本次交付为开发阶段调用图、分段复跑与夹具结果。正式发布、完整测试矩阵和运行表现评分列在原验收计划的后续阶段。
