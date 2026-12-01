---
title: "OpenDesk Local Agent Bridge R1.3 — Browser 接入与回填边界"
status: "R1.3 关联设计，R1.1 已有开发实现，完整链路待验收"
owner: "shopable-ai/opendesk-browser"
version: "1.1"
---

# OpenDesk Local Agent Bridge R1.3 · Browser 接入与 Web Flow 回填边界

> **本文是 Browser 仓库的关联设计文档，不是第二份 Local Agent 技术合同。**
>
> 唯一权威技术合同位于 Desktop 仓库的 `docs/architecture/local-agent-bridge/dispatch-queue-contract-r1.zh-CN.md`。[Desktop 主合同发布地址](https://github.com/shopable-ai/opendesk/blob/master/docs/architecture/local-agent-bridge/dispatch-queue-contract-r1.zh-CN.md)（待发布）
>
> 所有 Native Local Agent 消息 schema、Command Registry、Task/Queue 数据模型、Codex RPC、WorkspaceLease、事件和恢复语义均以 Desktop 主合同为准。本文只记录 Browser 自己拥有的接入、身份绑定、断线补读和 Web Flow 回填职责。

- 任务 ID：`OD-LOCAL-AGENT-BRIDGE-R1.3-DISPATCH-QUEUE-DESIGN`
- Browser 仓库：`https://github.com/shopable-ai/opendesk-browser`
- 目标分支：`main`
- Desktop 仓库：`https://github.com/shopable-ai/opendesk`
- 来源为「架构设计合同」消息中的最新版 `local-agent-bridge-r1.3.zh-CN.md`（文档版本 1.1）。[原设计对话](https://chatgpt.com/c/6b0ceeb8-a540-83ee-8664-29c79960a641)
- [R1.1 开发验收记录](browser-framework/native-agent-bridge-r1.zh-CN.md#local-agent-bridge-r11--开发阶段验收)（小节位于当前本地工作区）

---

## 1. 原始目标

建立 ChatGPT 网页端 → OpenDesk Browser → Native Messaging → OpenDesk Desktop Local Agent Service → 本地 Codex 的双向协作链路。

Browser 负责识别并验证 ChatGPT 任务来源、提交 Native 请求、接收异步任务事件、断线补读结果，并将结果投递回发起任务的原始 ChatGPT 对话。

Browser 不负责执行本地代码、不管理 Codex 进程、不拥有 Local Agent 队列，也不维护第二套任务结果数据库。

## 2. Browser 的职责边界

| Browser 拥有 | Desktop 拥有 |
|---|---|
| ChatGPT 页面来源验证 | Native Host 命令分发 |
| 原始 Conversation 关联 | Workspace 授权解析 |
| Web Flow 外层 task 身份 | Local Agent task 身份 |
| Native requestId 生成与保存 | requestId 幂等账本 |
| Native Port 客户端 | Durable Task Queue |
| 任务事件接收和补读游标 | 事件持久化和递增序号 |
| Web Flow 结果投递 | Codex Thread / Turn |
| 原始对话 draft/send 授权 | Git、Codex、审批、进程恢复 |

禁止将 Browser Web Flow 的 `taskId` 当作 Desktop Local Agent 的 `taskId`，也禁止把 ChatGPT `conversationId` 当作本地权限凭据。页面输入不得提供任意 Shell、`cwd`、脚本路径或 executable path。

## 3. 必须复用的现有实现

原设计列出的复用模块如下。实施时同时复用当前工作区的 [Local Agent Command](../../src/native-agent/local-agent-command.js) 和 [Local Agent Service](../../src/native-agent/local-agent-service.js)。

- `src/native-agent/service-worker.js`
- `src/native-agent/workflow-ai-protocol.js`
- `src/native-agent/workflow-ai-client.js`
- `src/native-agent/workflow-ai-service.js`
- `src/page-events/web-task-ingress.js`
- `projects/webflow/src/task-intent-contract.js`
- `docs/architecture/workflow-r15-contract.zh-CN.md`

现有 `workflow-ai` 的 `ai.request` / `ai.response` 是另一种协议，不得直接改名或混成 Local Agent Task API。可以复用 Native Port 管理、请求关联、来源围栏和断线处理模式，但 Local Agent 必须使用 Desktop 主合同定义的独立 `kind` / `protocol` / `method`。

## 4. Conversation 与任务身份绑定

Browser 必须分别保存：

- `conversationId`：原始 ChatGPT 对话；
- `webFlowTaskId`：Web Flow 外层任务；
- `requestId`：一次 Native 请求的幂等身份；
- `localAgentTaskId`：Desktop 返回的持久任务身份；
- `clientInstanceId`：当前 Browser Profile 的稳定关联；
- `lastEventSequence`：当前任务已连续处理的事件游标；
- `resultId`：Desktop 持久化结果引用；
- `deliveryMode`：结果投递方式；
- `resultMode`：返回内容范围。

映射关系：

```text
ChatGPT conversationId
  └── Web Flow webFlowTaskId
        └── Desktop localAgentTaskId
              ├── requestId
              ├── lastEventSequence
              ├── resultId
              ├── resultMode
              └── deliveryMode
```

`conversationId` 仅用于回填目标关联，不能证明调用者有权访问 Workspace 或执行本地命令。

## 5. Native 请求生命周期

Browser 使用现有 Native Messaging 连接体系中的长连接 Port，提交任务后只等待 Desktop 的持久化接受回执，不等待 Codex Turn 完成。

流程：

```text
trusted ChatGPT ingress
→ validate origin / tab / document / conversation
→ create and persist requestId
→ send Desktop task.submit
→ receive accepted / taskId / status
→ return control to Web Flow
→ receive task events asynchronously
```

`requestId` 必须在第一次发送前持久化。响应丢失后，Browser 只能使用同一 `requestId` 和完全相同的 payload 查询或重发；不得新建 requestId 以规避未知结果。

Native Port 断开不意味着 Desktop Task 取消。Chrome 关闭期间任务继续由 Desktop Service 管理。

## 6. 事件接收与断线补读

Desktop 主合同拥有事件 schema 和序号规则。Browser 只负责：

1. 验证事件属于当前 Profile 已登记的 `localAgentTaskId`；
2. 校验 `eventId` 和 `eventSequence`；
3. 丢弃重复事件；
4. 对乱序事件暂存，不越过序号缺口推进游标；
5. 按 Desktop `task.events.read(afterSequence)` 补齐缺失事件；
6. 只持久化连续处理完成的 `lastEventSequence`；
7. 在任务终态后读取 `task.result.read`。

Push 是低延迟通知，不是持久事实来源。Pull 补读是断线恢复依据。

Browser 不保存 Codex Thread / Turn 权威状态，不创建第二套 Task Queue，也不在 Browser 端猜测任务终态。

## 7. 结果内容与投递方式分离

Desktop 主合同定义：

- `resultMode`：`none / summary / full`，控制返回结果内容范围；
- `deliveryMode`：`none / draft / send`，控制结果投递方式。

现行 [Web Flow 产品合同](../../projects/webflow/docs/product-contract.zh-CN.md)及[回填策略测试](../../projects/webflow/tests/r12-explicit-return-policy.test.mjs)规定 `returnMode` 为 `none / draft / send`。R1.1 Local Agent 的 `opendesk.local-agent.command.v1` 同名字段取 `none / summary / full`，属于内容范围。兼容适配按来源协议解释字段，保留 R1.1 已有回填授权和审阅语义。

唯一映射：

| Desktop `deliveryMode` | Browser `returnMode` |
|---|---|
| `none` | `none` |
| `draft` | `draft` |
| `send` | `send` |

`resultMode` 与 `deliveryMode` 分别记录和验证。`resultMode=none` 时 `deliveryMode` 只能为 `none`。

实施必须复用 `projects/webflow/src/task-intent-contract.js` 的 `explicitReturnMode()` 和现有回填链路。不要创建第二个 delivery enum、第二个结果投递器或第二套 ChatGPT 自动发送授权。

结果投递规则：

- `none`：不触碰 ChatGPT 输入框；
- `draft`：复用现有草稿填入能力；
- `send`：只在原有明确发送授权有效时调用既有发送路径；
- 原始 Conversation 无法确认时，不得把结果发往当前另一个对话；
- 同一任务结果不得因重复事件而重复投递；
- 发送结果未知时先对账，不盲目重发。

## 8. 结果读取

完整结果由 Desktop 持久化。Browser 使用 Desktop `task.result.read` 分块读取：

- 不把完整 Codex 输出塞进单个 Native 消息；
- 按 Desktop 返回的 cursor / byte limit 读取；
- 校验最终 SHA-256；
- 缺块时只重新读取结果，不重新执行 Codex；
- 结果不完整或摘要校验失败时不得作为完整结果回填；
- 对用户展示继续复用 Web Flow 的 `presentTaskValue` / `decodeValue`。

## 9. 建议文件边界

新增文件前必须先搜索当前仓库是否已有等价实现。

```text
src/native-agent/
  local-agent-protocol.js    # Desktop 主合同的 Browser 侧 schema adapter
  local-agent-client.js      # Native Port 请求、关联、断线处理
  local-agent-service.js     # task binding、事件游标、结果读取

projects/webflow/src/
  local-agent-task-adapter.js # Web Flow intent 到 Desktop Task 的映射
```

必要修改：

| 文件 | 修改范围 |
|---|---|
| `src/native-agent/service-worker.js` | Local Agent 消息路由和事件接收 |
| `projects/webflow/src/task-intent-contract.js` | 在不破坏现有协议的前提下增加 Local Agent intent 校验 |
| `src/page-events/web-task-ingress.js` | 只有现有身份信息不足时才作最小补充 |
| `src/native-agent/workflow-ai-service.js` | 不改造成 Task Queue；仅在确有必要时复用其 Port 生命周期模式 |

不新增：

- Browser Task Queue；
- Browser Codex Manager；
- Browser Thread Store；
- Browser Durable Result Store；
- 第二套 Web Flow 回填器；
- 任意本地 Shell / 文件路径执行入口。

## 10. Browser 验收矩阵

| ID | 场景 | 预期 |
|---|---|---|
| B01 | 非可信 ChatGPT sender | 拒绝 |
| B02 | Content Script 直接访问 Native | 不允许 |
| B03 | requestId 未持久化即发送 | 不允许 |
| B04 | 请求回执丢失 | 同 requestId 对账，不创建第二任务 |
| B05 | Desktop 返回 accepted | Browser 不等待 Codex 完成 |
| B06 | Codex 长时间运行 | Native Port 不被单次长 Promise 占用 |
| B07 | Native Port 断开 | 不自动创建新任务 |
| B08 | Chrome 关闭 | Desktop 任务继续 |
| B09 | Browser 重连 | 按 lastEventSequence 补读 |
| B10 | 重复 eventId | 去重 |
| B11 | eventSequence 缺口 | 不越过缺口推进游标 |
| B12 | 多个 Web Flow task | 正确绑定各自 localAgentTaskId |
| B13 | 原始 Conversation 关闭 | 不发送到其他 Conversation |
| B14 | resultMode none | 不读取结果内容进行回填 |
| B15 | summary / full | 按要求读取对应内容 |
| B16 | deliveryMode none | 不触碰输入框 |
| B17 | deliveryMode draft | 复用原草稿路径 |
| B18 | deliveryMode send | 复用原授权发送路径 |
| B19 | 重复终态事件 | 不重复投递 |
| B20 | 结果缺块或 SHA 不匹配 | 不回填为完整结果 |
| B21 | Desktop outcome_unknown | 不重发执行请求 |
| B22 | Native 权限撤销 | 停止新请求，保留已有 Desktop Task 关联 |

## 11. 唯一合同和变更规则

Task、Queue、Thread、Turn、WorkspaceLease、RPC、Desktop 错误及恢复状态均以 [Desktop 主合同](https://github.com/shopable-ai/opendesk/blob/master/docs/architecture/local-agent-bridge/dispatch-queue-contract-r1.zh-CN.md)（待发布）为准。

任何跨仓库字段、状态、RPC 或错误码变化：

1. 先修改 Desktop 主合同；
2. 再更新 Browser adapter；
3. 更新跨仓库兼容测试；
4. 不在 Browser 文档复制 Desktop Task 数据模型；
5. 不因 Browser 侧实现便利改变 Desktop 权威语义。

## 12. 本轮状态

当前 R1.1 源码已包含命令与回执解析、Native Port 请求关联、来源绑定、状态读取、`full` 回填审阅和 `confirmed` 回执处理。协议中的 `action`、请求携带的 `taskId`、`eventSeq` 及 `returnMode` 仍属 R1.1，R1.3 的 `method`、Desktop 分配 Task 身份、连续事件补读和分块结果读取仍按本设计验收。

旧加载版本的阶段报告记录 `none` 零回填、`full` 拒绝零回填、`full` 批准恰有一次 `confirmed`。当前候选的修复版 UI、排队时停止、同 Port 撤权重授、断线读取同一持久任务及零重放，尚无本轮核验的运行证据。B01–B22 是验收要求。以下清单按 R1.3 完整链路计。

- [ ] Browser Local Agent Protocol Adapter
- [ ] Native Port 请求和响应关联
- [ ] Browser Profile task binding
- [ ] 事件 push 和断线补读
- [ ] 结果分块读取与 SHA 校验
- [ ] 原始 ChatGPT Conversation 回填
- [ ] Chrome 真实端到端验收

Desktop 队列、Codex、Workspace、Git、审批和恢复验收以 Desktop 主合同为准。
