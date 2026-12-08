# GOAL：Web Flow · Chat Multi-Conversation Runtime Solution R1 — 复用既有协议，实现有界多对话自动接力

**任务 ID：** WEBFLOW-CHAT-MULTI-CONVERSATION-RUNTIME-SOLUTION-R1

**执行环境：** ChatGPT 网页版普通对话；只读 GitHub main、恢复历史合同、进行架构推导。

**正式仓库：** shopable-ai/opendesk-browser

**本轮性质：** 真实需求还原 → 既有协议/源码审计 → 运行链设计 → 最小工程缺口 → A1.2 兼容验收。

**禁止：** 不修改代码或文档；不发明新协议；不重命名字段；不建设第二套 Runner/Authority/Controller/Installer/Task 数据库；不展开泛化 LangChain/LangGraph 研究。

---

## 1. 用户真正要实现的能力

用户在 ChatGPT 普通对话中提出目标。当前对话中的 AI 在需要委派时输出既有固定格式的 opendesk-task 候选。Web Flow 识别完整助手回复中的候选，调用已安装的 chatgpt.conversation.create Task，创建独立 ChatGPT 对话，并将 AI 生成的完整任务 Prompt 传给新对话。子对话完成后，可以再次输出相同的 opendesk-task 候选，触发下一次独立对话任务。Web Flow 负责把连续候选、父子对话、Task Run、Durable Result 和最终交付关联到同一个有界工作流。

用户希望正常授权范围内自动接力，不要求每个普通步骤逐个人工批准；协议本身不授予权限。最终结果需要能回到正确的来源/根对话。

A、B、C 是运行时动态角色，不是固定产品角色。

## 2. 必须沿用的协议，不得重新设计

### 2.1 实际 Task 执行触发

沿用既有 opendesk-task 代码块和 webflow.task.intent.v2 五字段约定：

- protocol：webflow.task.intent.v2
- candidateId：每次候选全新 wf- + UUID
- taskId：chatgpt.conversation.create
- args：严格只含 prompt、布尔 send
- returnMode：none / draft / send

args.prompt 是新对话真正要执行的完整任务描述；AI 负责生成它。args.send 控制新对话是否提交。returnMode 控制结果是否回到当前来源对话，二者不能混淆。

不得添加 workflowId、stepId、action、task、parameters、targetUrl 或其他字段。V2 没有 targetUrl。不要把 V1 与 V2 字段拼接。

### 2.2 ChatGPT → ChatGPT handoff 数据合同

opendesk.workflow.handoff.v2 已存在于 projects/webflow/src/chat-handoff-contract.js。

它是交接上下文/身份/证据/范围数据合同，不是 AI 输出后直接派发 Task 的 opendesk-task 命令。它包含 workflowId、stepId、handoffId、attemptId、idempotencyKey、source、target、returnTo、objective、summary、inputRefs、expectedResult、authorizationRef、stopConditions、limits、createdAt、expiresAt；没有 prompt、send、returnMode，也不执行派发。

不得给 handoff.v2 添加字段。先查清它在当前生产链中的真实生产者/消费者；如果只存在 parser 和只读 receipt，必须明确报告，不能假设已接线。

### 2.3 早期独立协议已经被取代

webflow.conversation.create.v1 / opendesk-conversation 是 2026-11-09 的历史提案，后续已选择统一复用 task.intent.v1/v2 和固定 chatgpt.conversation.create Task。不得复活。

## 3. ID 责任不得混淆

- candidateId：AI 每次输出候选时生成全新 wf- UUID；Host 校验去重并绑定来源轮次。
- workflowId：整个运行链的内部身份，由可信 Host/协调状态创建或解析；不放进 task.intent.v2。
- stepId：内部步骤身份，从工作流定义/可信状态确定；不让 AI 在 task.intent.v2 中生成。
- handoffId / attemptId / idempotencyKey：沿既有可信 handoff/事务合同生成或绑定。
- operationKey / deliveryKey：原可信协调器的幂等身份。
- requestId / runId / resultId：由原 Web Flow / Controller / Durable Result 产生。
- conversationId：从真实 ChatGPT Task 回执取得，AI 不得编造。

必须通过源码确认每个字段当前真实生产者，不要把设计约定写成已实现事实。

## 4. 必须读取的仓库资料

首先记录 main HEAD。至少读取：

1. projects/webflow/AGENTS.md
2. projects/webflow/README.md
3. projects/webflow/docs/product-contract.zh-CN.md
4. projects/webflow/docs/execution-plan.zh-CN.md
5. projects/webflow/docs/multi-conversation-github-r2.zh-CN.md
6. projects/webflow/docs/core-runtime/PORTABLE-WORKFLOW-DECISIONS.zh-CN.md
7. projects/webflow/src/task-intent-contract.js
8. projects/webflow/src/chat-handoff-contract.js
9. projects/webflow/trusted/chat-handoff-receipt.js
10. projects/webflow/trusted/serial-two-step-run.js
11. projects/webflow/src/md-run-contract.js
12. projects/webflow/trusted/md-run-ledger.js
13. projects/webflow/tests/chat-handoff-contract.test.mjs
14. projects/webflow/tests/serial-two-step-run.test.mjs
15. projects/webflow/examples/workflows/md-demo.md
16. task-packs/chatgpt.conversation.create/README.md
17. 所选固定 Task release/Manifest 与实际参数 Schema

区分 parser、纯状态机、测试夹具、已接线生产代码、真实 Chrome/ChatGPT 证据。不要用历史 PASS 代替当前 HEAD 的真实状态。

## 5. 必须回答的核心问题

### A. 现有协议实际怎样连起来？

画出并核对：

ChatGPT 完整助手回复
→ opendesk-task / task.intent.v2
→ Web Flow 候选识别与来源绑定
→ 固定 Task 安装/Schema/授权核验
→ chatgpt.conversation.create
→ B 创建、Prompt 读回、send
→ 原 Run/Result
→ 必要的 handoff/return
→ 原来源对话。

明确每一段的实际源码入口、输入输出和证据等级。

### B. 怎样支持 A→B→C→… 的连续接力？

用户期望：A 输出 opendesk-task 创建 B；B 完成后如果需要继续，B 的 AI 输出相同格式创建 C；C 可以继续创建 D。当前对话角色动态变化。

请给出最小内部关联方案：
- 首次候选怎样创建或解析内部 workflowId；
- B/C 的 conversationId 如何绑定父工作流和当前父对话；
- 后续候选如何凭真实 source conversation/turn 找回同一 workflow context；
- 每个 candidateId、requestId、runId、resultId、conversationId 如何关联；
- 怎样保存根 A 和当前父对话；
- 每一步的结果如何回到正确父对话，最终怎样返回根 A；
- returnMode 是返回当前来源对话还是根对话，当前合同能证明什么；
- 是否需要扩展现有 coordinator/ledger 的有界多步能力，具体最小缺口是什么。

不能假定现有 serial-two-step-run 已经支持任意 N 步。核对它当前 maxSteps、maxHandoffs、maxNewConversations 限制和实际状态机边界。

### C. 工作流定义的职责是什么？

如果使用 YAML/Recipe，它只负责预先定义允许的步骤、依赖、Task、输入输出约束、预算和停止条件。

AI 每次仍通过既有 task.intent.v2 的 args.prompt 提供本次实际新对话任务内容。

明确 YAML 定义与运行时 task.intent.v2 的映射，不要将完整 YAML 塞入协议，不要增加 recipeId 等新字段，除非证明现有定义确实需要且说明它属于哪个内部层。

### D. 自动执行授权如何实现？

用户不希望正常步骤逐个审批，但协议不能授予权限。

核对现有持续授权/允许本聊天/工作流预算机制：
- 哪些已经实现且有证据；
- 哪些只存在产品合同；
- 能否覆盖同一已安装 Task、同一工作流、多个连续子对话；
- 如何限制最大步骤/对话数、期限、预算、目标和参数范围；
- 撤权、停止、版本变化、超范围和 UNKNOWN 如何阻止下一步。

不要假设 R12.1 的逐候选审阅已自动变成持续授权。

### E. A1.2 本地 Demo 怎样兼容？

A1.2 已在本地 Codex 执行，状态必须从实际提交和测试恢复。

检查 Fake WebFlow Executor 是否使用真实 task.intent.v2 候选结构，而不是另造 schema。

验收至少覆盖：
- YAML 同时供 Local Executor 和 Fake WebFlow Executor 使用；
- 真实五字段 task.intent.v2 解析；
- args.prompt 原样传给模拟固定 Task；
- args.send 与 returnMode 分别处理；
- candidateId 每次唯一；
- workflowId/stepId 只在内部运行状态；
- B 能产生下一候选并创建 C；
- 内部状态将 A/B/C 和 Result 关联；
- 结果沿父子链返回；
- 重复候选、ACK UNKNOWN、重启恢复不重复创建/发送。

本地 Fake 只能证明结构与调度逻辑，不能证明真实网页自动触发和 ChatGPT 对话创建。

## 6. 最终交付必须给出解决方案

按以下顺序：

1. 一句话准确重述用户目标。
2. 现有协议的最终职责划分。
3. AI / Web Flow Host / 固定 Task 各自负责哪些字段。
4. A→B→C→…→A 的实际运行时序图。
5. 现有源码和组件的可复用清单及真实状态。
6. 当前多对话接力的最小缺口（不要泛化列出所有风险）。
7. 唯一推荐架构：如何在不改 task.intent.v2 的前提下支持多步接力。
8. A1.2 的兼容性审计结论和最小修正建议。
9. 方案反方审计：哪些设计不应做、为什么。
10. 下一步只执行一项具体工作。

不要用长篇解释重复仓库里有什么；每个发现必须回答“它解决什么需求、是否复用、还缺什么”。

## 7. 执行边界

- 只在 ChatGPT 网页端研究，不执行本地 Codex 开发。
- 只读 GitHub main，不修改源码和文档。
- 不新增协议或参数。
- 不复活 webflow.conversation.create.v1。
- 不把 handoff.v2 当作 task dispatch command。
- 不把 workflowId/stepId 加进 task.intent.v2。
- 不建设第二套 Runner、Authority、Controller、Installer、Task 数据库。
- 不宣称 Mock、parser 或 Node 测试等于真实 ChatGPT E2E。
- 如果证据不足，明确写 NOT_IMPLEMENTED / NOT_TESTED / BLOCKED。
- 最终只推荐一条最小可执行路线，不同时启动多个方向。
