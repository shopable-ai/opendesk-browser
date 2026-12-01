# Web Flow → 本机 Codex 单向触发

## 查找和调用

| 功能 | 作者源码和入口 | 登记、运行与回执 |
| --- | --- | --- |
| 百度搜索 | [baidu-search-top3.js](../../../task-packs/baidu.search/src/baidu-search-top3.js) 和[冻结包、参数、测试](../../../task-packs/baidu.search/README.md) | [内置发行表](../../../src/platform/tasks/builtin-releases.js) 登记 `baidu.search.top3`。在「我的」发现或导入、审阅和运行。Controller Worker 通过公开 `page` SDK 对百度页执行操作，输入 `query`、`limit=3`、`showExecutionTab`，结果关联原 Run/Result。 |
| Google 搜索 | [google-search-top3.js](../../../task-packs/google.search/src/google-search-top3.js) 和[冻结包、参数、测试](../../../task-packs/google.search/README.md) | 同一登记与运行链，独立身份 `google.search.top3`。稳定版以同关键词结果页读取或直达搜索结果为主，返回前三条自然结果。 |
| 本机 Codex | [local-agent-page.js](../../../src/native-agent/local-agent-page.js) 是正式网页触发脚本。[固定桥入口](../../../src/entrypoints/chatgpt-fixed-bridge.js) 调用 `initLocalAgentChatGPTPage`。 | [manifest.json](../../../manifest.json) 将 `agents/chatgpt-fixed-bridge.js` 注册于 `https://chatgpt.com/*` 的顶层 ISOLATED 文档。随 Browser 固定代码加载。用户操作入口为「扩展 → Web Flow → 右上角工具设置 → 本机 Codex 设置」，私人结果在「本机连接 → 本机 Codex 任务」。 |

可以沿用搜索任务的文档结构，在同一入口定位脚本、输入输出、运行路径和平行可跑的业务测试。Codex 的网页观察、Chrome 来源证明、Native 执行授权和本机结果读取分别归现有可信组件。Web Flow 设置按钮负责打开生成器。动态 Task、Page Program 与 Sidebar Tool 包继续使用原有公开能力。

## 正式调用链

~~~mermaid
flowchart LR
    WebFlow["Web Flow 可信侧栏"] --> Options["本机连接 · 生成提示词"]
    Options -->|用户粘贴并提交| ChatGPT["ChatGPT · 首轮答复"]
    ChatGPT --> Reader["顶层 ISOLATED 固定读取器"]
    Reader -->|原命令与 turn witness| Worker["Browser 扩展后台"]
    Worker -->|当前 Native port| Native["OpenDesk Native Host"]
    Review["本机 CLI 精确审阅"] --> Native
    Native -->|批准与来源证明通过| Codex["Codex app-server"]
    Codex -->|Thread / Turn / 终态| Journal["本机 journal"]
    Options -->|按原 requestId 查询| Worker
    Journal -->|可信本机结果| Options
~~~

1. 可信 Side Panel 的 [WebflowAutoControls](../trusted/AutoSettings.tsx) 响应真实点击，打开本机连接 `#local-agent`。可信扩展页 [initNativeAgentSettings](../../../src/native-agent/settings.js) 获取当前连接可写工作区，从工作区 ID 和任务正文生成新 `requestId`、`taskId`，校验并显示提示词。固定字段为 `protocol=opendesk.local-agent.command.v1`、`action=create`、`agent=codex`、`returnMode=none`。生成的直接回执是可复制文本。
2. 用户在全新 ChatGPT 对话粘贴、读回并发送一次。网页读取器的 `onComposerGesture`、`observe` 和 `inspect` 绑定首轮提交和后续正式对话路由，等最新答复稳定且只含一个完整代码块。经 [parseLocalAgentCommand](../../../src/native-agent/local-agent-command.js) 处理后提交原命令、turn witness 和站点权限 epoch。网页适配复用 Web Flow 的固定 DOM 和 composer 能力。
3. [Browser SW](../../../src/native-agent/service-worker.js) 调用 [local-agent-service.js](../../../src/native-agent/local-agent-service.js) 的 `handle`。`captureSource`、`assertSource` 和 `verifyWitness` 核对扩展、ChatGPT origin、活动 top frame、tab、documentId、实时 URL、站点权限和原 turn 的命令摘要。首页 SPA 首次提交允许 Chrome 的 `MessageSender.url` 留在首页，正式 URL 从同一 document 的实时 tab/frame 获取。后台从 URL 确定 conversationId，按请求持久预留，并经原 Native port 交接。Native 请求绑定连接代际、工作区、来源对话和命令摘要。
4. OpenDesk 的 `internal/browserbridge/host_local_agent_unix.go` 负责 `handleLocalAgent`、`awaitLocalAgentIntent` 和 `proveLocalAgentSource`。按本机 CLI 审阅同一连接、工作区、实际对话 UUID、完整 JSON 和文件 SHA-256，再挑战原网页证明。当前工作区与精确命令通过审阅后，`internal/localagent` 的 `Manager.Handle` 和 `startServer` 通过 Codex app-server 的 `thread/start`、`turn/start` 接收可靠身份并记入 journal，随后记录终态和结果。拒绝或来源证明失败应在创建前终止。
5. 可信设置页使用 `local-agent.recent` 与原 `requestId` 的 `local-agent.inspect`。后台 `readStatus`/`inspect` 查询原授权范围内的状态，可信返回可带 Thread、Turn 和回答。单向模式的网页只显示绑定请求的有限进度，回答留在本机。遇到断连或发送效果未知，从原请求查询，后续新任务才重新生成提示词。

## 单段复现

1. 在已连接的 Browser 中打开「扩展 → Web Flow → 右上角工具设置 → 本机 Codex 设置」。首次使用按可信页的 CLI 指引在当前连接添加可写工作区。选择该工作区，输入 `不要调用工具。只回复 WEBFLOW_ONEWAY_OK。`，点击「生成提示词」。读回 JSON，确认工作区、任务正文、两个 UUID 及上述四个固定字段。此时可以独立核对生成器输出。
2. 从 Browser 仓库根目录运行下方第一条命令。夹具验证可信首轮、多个代码块与实时顶层来源。实站另记录同一 documentId 在首页至 `/c/<UUID>` 的迁移、原首条用户消息和唯一完整代码块，随后对账原请求。
3. 在 OpenDesk 仓库运行下方第二条命令。真实审阅时只对已读回的原代码块保存 JSON，按可信页指引传入 SHA-256、工作区和地址栏会话 UUID。批准前、超时或拒绝后对账原请求的 journal 和 Thread 数。
4. [隔离 CLI Demo](../demos/codex-local-handoff/README.md) 可验证 app-server 原语。`trigger.mjs draft` 的草稿回执、mock app-server 测试及 opt-in 的真实 `run` 分别取证。真实 `run` 会新建 Thread。正式 Native 的 journal、`session_meta` 和可信查询还需按同一请求独立对账。
5. 在本机连接列表按原请求打开「查看本机结果」。普通刷新后按同一请求读回。在夹具中分别制造丢失终态事件和恢复查询失败，核对后续读取只走 status，原 create 的派发计数保持一次。实测短时中断须保留同一请求 ID，并使用独立可控的操作范围。

```sh
node --test --test-name-pattern='first send|strict command schema|exact top-frame|post-review challenge|multiple code blocks|recent status|dropped terminal event|denied recovery read' tests/environment/local-agent-chatgpt.test.mjs

go test -v ./internal/browserbridge ./internal/localagent -run 'TestLocalAgent(OneWayCreateWaitsForExactReviewOfNewConversation|RequiresExactTrustedIntent|SourceProofRejectsApprovedRequestBeforeJournal)|TestInspectOneWayOriginalRequest|TestTaskSnapshotReadsWithoutRecoveryOrLease'
```
