# Portable Workflow A1.1

任务 `PORTABLE-WORKFLOW-A1.1-PORTABLE-CORE`。本地 Demo 将两步计算定义为受限 YAML，用同一份规范化 JSON 和同一个串行 Runner 执行。Local 和 Fake WebFlow 都得到 `sum → {"x":20} → multiply → {"y":60}`，最终结果为 `60`。

## 运行

在 `opendesk-browser` 仓库根目录执行。需要 Node.js 22.12 或更新版本。

```sh
npm ci --ignore-scripts --prefix projects/webflow/demos/portable-workflow
node projects/webflow/demos/portable-workflow/demo.mjs --executor local
node projects/webflow/demos/portable-workflow/demo.mjs --executor fake-webflow
node --test projects/webflow/demos/portable-workflow/demo.test.mjs
```

[workflow.yaml](workflow.yaml) 是定义来源，[workflow.normalized.json](workflow.normalized.json) 是可移植的 JSON 产物。编辑 YAML 后，从 Demo 目录重新生成产物。

```sh
node --input-type=module -e 'import { readFileSync } from "node:fs"; import { parseWorkflowYaml } from "./workflow-loader.mjs"; console.log(JSON.stringify(parseWorkflowYaml(readFileSync("workflow.yaml", "utf8")), null, 2));' > workflow.normalized.json
```

## 定义与执行

| 文件 | 职责 |
| --- | --- |
| [workflow.yaml](workflow.yaml)、[workflow.normalized.json](workflow.normalized.json) | 工作流定义和与执行器无关的 JSON 数据 |
| [workflow-loader.mjs](workflow-loader.mjs) | 使用 `yaml` 2.9.1 解析单份 YAML 1.2 Core 文档，允许注释，拒绝解析错误、告警、重复键、非字符串映射键、锚点、别名、合并键及显式标签 |
| [workflow-validator.mjs](workflow-validator.mjs) | 规范化 JSON、校验固定字段、ID、依赖、环和引用，校验任务输出 |
| [runner.mjs](runner.mjs) | 按依赖串行派发，记录每一步的输入、状态、结果与证据，并解析最终输出 |
| [local-executor.mjs](local-executor.mjs) | 执行两个本地算术能力。Fake 执行器复用算术函数生成模拟回答 |
| [fake-webflow-executor.mjs](fake-webflow-executor.mjs) | 构造和核验 V2 候选及 Task 结果，模拟一次性结算和最终交付回执 |
| [demo.mjs](demo.mjs)、[demo.test.mjs](demo.test.mjs) | CLI 与 T01–T25 定向测试 |
| [package.json](package.json)、[package-lock.json](package-lock.json) | Demo 专用的依赖与锁文件 |

定义使用固定字段和 JSON 类型。对象键按确定顺序序列化，整数索引形式的键遵循 JavaScript JSON 顺序，数组保留元素顺序。数值须有限，整数须在 JavaScript 安全范围内。引用对象仅含一个 `$ref` 字段。`inputs.<path>` 读取工作流输入，`tasks.<id>.output[.<path>]` 读取已完成任务的输出。路径以点分隔，数组使用从零开始的索引。任务引用的生产者须出现在该任务的 `dependsOn` 中。引用支持嵌套结构，保留被引用值的类型，并按自有属性查找。`outputSchema` 是封闭的浅层字段表，接受 `number`、`string`、`boolean`、`object`、`array`、`null`。嵌套输出内部的路径在实际解析时检查。

`runWorkflow(spec, executor)` 在首次派发前验证定义及可静态核验的引用，按依赖选取下一项，同样就绪时按定义顺序执行。执行器实现 `executeTask({ workflowId, workflowTaskId, task, input })`，返回 `status`、`executionRef`、`evidence`，成功时附带 `output`。`completed` 表示适配器已确认输出可供消费。Runner 通过输出 Schema 后才把它提供给下游。`failed` 或 `unknown` 会停止整条运行，剩余任务保持 `pending`。可能已发生副作用的未确认执行由适配器返回 `unknown` 并附原身份，普通异常由 Runner 记录为 `failed`。已开始任务的状态留在返回快照中，执行器每步只调用一次。核心仅使用 ECMAScript 数据和 Promise，可将规范化 JSON 直接传给核心模块。文件读取和 CLI 属于外层。

## Web Flow 合同审计

本机 `opendesk-browser/main` Git HEAD 为 `8b9332835e9a93a559295e934592202425600d7a`。与本轮核对的 GitHub `main` `120efe082ca2b89f284b3d83afffe1153f932a93` 按 Git blob 比对，下表中的源码、结果合同、Task 发行包和产品文档一致。

| 审计项 | 当前源码事实 |
| --- | --- |
| V2 结构 | 通用解析器接受四个必填字段 `protocol/candidateId/taskId/args` 与可选 `returnMode`，拒绝额外和重复字段。Demo 显式使用五字段。`candidateId` 匹配 `^[a-zA-Z0-9._:-]{8,128}$`，候选输入文本最长 4096 个 JavaScript 字符。`args` 最多 16 个合法命名的字段，值限于布尔、有限数值或最长 4096 字符的合法 UTF-16 字符串。见 [V2 解析器](../../src/task-intent-contract.js)。 |
| 固定入口与版本 | `chatgpt.conversation.create` 绑定 `https://chatgpt.com/`。`0.2.3` 需在目录显式审阅安装，Web Flow 固定入口仅允许显式 `none`。`0.2.2` 仍支持已有的 `none/draft/send` 合同。`0.3.0` 使用独立两阶段合同。显式模式使用非空 `prompt` 和布尔 `send`，冻结的 0.2.3 Manifest 将 prompt 限为 1–3000 字符。见[固定入口](../../../../src/native-agent/webflow-v2-entry.js)、[目标解析器](../../../../src/native-agent/webflow-v2-target.js)、[Task 版本说明](../../../../task-packs/chatgpt.conversation.create/README.md)及[冻结包](../../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json)。 |
| 两种 Task 结果 | `send:false` 只允许 `draft-prepared`，会话 ID 和 URL 都是 `null`。`send:true` 允许 `reply-complete`，要求已读回 prompt、消息确认、UUID 形状的会话 ID、与其对应的精确官网 URL、不同的用户与助手消息引用、非空且至多 65536 UTF-8 字节的回复、规范 UTC 时间戳，以及与实际参数一致的 `promptChars` 和 `send`。`kind` 为 `chatgpt.conversation.create.result`，结果 `version` 是数值 `2`。见[原 Task 结果验证器](../../../../task-packs/chatgpt.conversation.create/contracts/result-v2.js)。 |
| 安装、执行与持久化身份 | 真实安装绑定 `version/manifestHash/contentHash/scriptId/revision/installationId/generation`。后台先核对安装与原 A，再由原 Ledger 保存 Request，获准后由原 Host 创建关联的 Run。结果从同一 Run 的唯一 `controller-result` 读回，核对 `resultId`、版本／源码哈希、结果状态、Codec、Run 已释放及保留的原 B 标签和文档。0.2.2/0.2.3 的已发送结果还要求官方 B 消息 UUID。读取需走原授权。`none` 只结算原 Request 的 `not-required` 状态。见[后台适配器](../../../../src/native-agent/chatgpt-background-adapter.js)、[安装结果验证器](../../../../task-packs/chatgpt.conversation.create/contracts/installed-result.js)、[原结算入口](../../../../src/page-events/web-task-ingress.js#L320)、[产品合同](../../docs/product-contract.zh-CN.md)与[源码工程地图](../../docs/core-runtime/BUSINESS-SOURCE-ARCHITECTURE.zh-CN.md)。 |

## 模拟交接与结果

Fake 执行器直接调用 `validateWebFlowTaskIntentV2`、`resolveWebFlowV2FixedTarget` 和 `validateChatGPTCreateResult`。它用冻结包的版本与哈希、显式模拟的安装 ID 通过静态匹配。每个候选只带当前任务的指令、已解析输入和期望输出字段，工作流父子身份留在外层证据。所用候选为 `send:true / returnMode:none`，因此能测试完整回复进入下一步的路径。

| 验证项 | Local | Fake WebFlow |
| --- | --- | --- |
| `sum` | `{"x":20}` | 合同验证后的 `replyText = {"x":20}` |
| `multiply` 输入 | `{"c":3,"x":20}` | 实际任务输入与 prompt 同为 `{"c":3,"x":20}` |
| `multiply` 输出与最终汇总 | `{"y":60}`，最终 `60` | `{"y":60}`，最终 `60` |
| 子任务回传 | 本地执行回执 | 两条交接证据，均为 `not-required` |
| 原对话 A 的最终交付 | 本地输出 | 一份 `simulation:true / simulated-only` 的工作流回执 |

模拟结算按原 Request/Run/Result 三元组核对事件，验证通过并确认持久状态和释放后，写入本次调用的内存结果槽。随后从该槽读取 `replyText`，拒绝重复 JSON 键，再由 Runner 核对 Schema。相同的完成事件只保留一份结果。身份或内容冲突、未确认持久化、未释放或 UNKNOWN 会停止后继派发。若冲突出现在首次写入后，证据保留原结果身份和内容，供只读对账。最终回执由完成快照派生，重复读取使用同一回执 ID。

模拟报告和交接证据标记 `simulation:true`。候选、Request、Run、Result、安装与回执 ID 使用 `sim:` 前缀。严格候选和 Task 结果的内部字段保持原合同，因此模拟标记置于外层。Task 要求官网 URL 与 UUID 形状，测试会话及消息改用 `00000000-0000-0000-0000-…` 专用号段，并使用固定历史时间戳。报告中 `verified/released` 指模拟的内存回执。真实安装、原 B 身份、Controller 快照、授权、浏览器恢复及 A 回传仍需实测，模型回答由本地算术生成。`installed-result.js` 仅用于审计真实链，Demo 没有伪造其所需的原 Chrome 标签／文档快照。

测试 T01–T05 覆盖 YAML 和序列化，T06–T13 覆盖调度与拒绝路径，T14–T23 覆盖原合同和模拟结算，T24 比对跨执行器调度和输入输出，T25 验证嵌套数组引用。本轮 Node.js 22.23.4 与 24.16.0 均通过 25 项测试。另用隔离的 ECMAScript 模块上下文加载规范化 JSON、Runner 和 Local 执行器，在没有 `process/require/chrome/document` 的上下文中得到 `60`。

## 迁移到可信 Workflow Coordinator

1. 让 Web Flow 内部可信 Coordinator 接收版本化的规范化定义，复用 Validator、Runner、输入输出合同和执行器接口。定义和结果始终作为数据处理。若产品需要新入口，另行设计工作流级协议。
2. 为一次运行冻结定义、来源 A 和工作流授权，建立持久父级运行及子任务的幂等身份。真实 Executor 将已知 capability 映射到受审 Task，使用原准入、安装栅栏、Controller 和授权。`chatgpt.conversation.create` 继续作为独立子任务，沿用单任务 V2。
3. 记录每个子任务的原 Request/Run/Result 关联。通过授权读取原结果并对账身份与释放，完成后才给 Runner 提供输出。为 Worker 休眠/重启增加持久领取、进度检查点与按原身份恢复；UNKNOWN 只读对账，禁止重派。
4. 将工作流汇总交给原 A 的可信交付适配器，单独绑定原文档／锚点、授权及幂等回执。用真实浏览器验收安装、派发、结果读回、重启恢复与原 A 的最终交付。

**A2 建议**。适合用本样例做 LangGraph 对比实验。沿用同一 JSON 定义、数据 Schema 和 T06–T24 的可观察行为，重点比较依赖调度、检查点、UNKNOWN 与幂等恢复的实现成本。当前交付到 A1.1 为止。
