# Portable Workflow R1 · 已确认基础决策与流程边界

**任务域：** Web Flow / Portable Workflow  
**记录日期：** 2026-12-08  
**记录类型：** 补充架构决策记录；不是新的产品真相源、完整 PRD 或执行计划。  
**状态：** 基础数据与架构边界已确认；开发生命周期与运行生命周期尚待分别推导；完整端到端产品流程未冻结。

> 本文件只保存已有讨论和当前仓库能够支持的稳定结论。它有意不定义一条混合的“用户完整流程”。产品需求与当前进度仍分别以 [产品合同](../product-contract.zh-CN.md) 和 [执行计划](../execution-plan.zh-CN.md) 为准。

## 1. 必须分开的生命周期

此前讨论把不同生命周期画成了一条流程，造成开发、定义和实际运行混淆。后续设计必须至少区分以下三类：

### 1.1 Web Flow 产品/软件开发生命周期

这是开发者和 AI 如何建设 Web Flow 功能本身，例如：

需求澄清 → 产品合同 → 架构与接口设计 → 源码实现 → 自动化测试 → 打包与版本验证 → Chrome/宿主实测 → 发布与维护。

它回答的是：**Web Flow 这个软件功能怎样被开发、验证和交付？**

### 1.2 Workflow Definition / Recipe 生命周期

这是某一份工作流定义或可复用工作流配方怎样产生和成为可用资产。候选环节可能包括：

需求或业务场景 → AI 生成 YAML → 语法与语义校验 → 人工审阅和纠错 → 本地测试 → 冻结版本与内容身份 → 发布/登记 → 安装、启用、更新、停用或卸载。

这条生命周期目前尚未完整定义。尤其需要进一步决定：
- 工作流定义是每次运行时临时生成，还是可保存、版本化和复用的 Recipe？
- Recipe 与固定 Controller Task、Task Package、Web Flow 应用分别是什么关系？
- 哪些内容是普通数据定义，哪些内容需要受审的固定代码或适配器？
- 工作流定义是否需要独立的发布、安装、版本和撤销生命周期？

不得把现有 Task Package 的安装生命周期直接等同于 Workflow Recipe 生命周期。

### 1.3 Runtime Execution 生命周期

这是一个已经存在的工作流/任务定义在运行时怎样被触发、审阅、授权、执行、传递结果、恢复和交付。

它回答的是：**用户实际使用 Web Flow 时，系统如何运行任务？**

运行流程必须以现有产品合同和历史运行设计为基础恢复，不得从软件开发流程或 Recipe 开发流程直接推导替代。

## 2. 已确认的基础决策

### 2.1 工作流定义格式

- YAML 是工作流定义的首选人类可读源格式，服务于 AI 生成、人工检查、修改和维护。
- YAML 必须采用受限、可校验的数据子集；拒绝重复键、未知字段、危险标签、隐式执行能力和歧义类型。
- 解析后形成内部规范化对象即可；不要求每次都生成完整 JSON 文件。
- JSON 用于确实需要的机器边界、跨模块/跨进程传递和现有协议交接。
- 不应把完整 Workflow Specification 复制到每个子任务的参数中；执行器只接收当前任务必需的输入、指令、输出约束和必要关联身份。
- YAML 源定义、内部运行对象、任务交接消息和执行回执是不同的数据层，不得混成一个大 JSON。

### 2.2 与现有 Web Flow V2 的边界

- 现有 webflow.task.intent.v2 是单个固定 Task 的任务意图合同，不是通用 Workflow Specification。
- 不把完整 YAML 或整个任务 DAG 塞进现有 V2 的 args。
- 不为了 Portable Workflow 擅自改变现有 V2 字段、参数类型限制、固定入口或授权语义。
- 未来若确实需要工作流级入口/记录，应单独设计工作流层合同；每个子任务仍按现有受审 Task 合同执行。
- workflowTaskId 表示工作流内部的逻辑步骤；taskId 表示 Web Flow 中实际调用的固定业务 Task。二者不可混用。

### 2.3 跨执行环境的可移植性

- Workflow Specification 不绑定 Node.js、Codex、Chrome、ChatGPT 或某个 Agent 框架。
- Portable Workflow Core 应优先保持为纯逻辑：定义校验、依赖解析、输入映射、状态推进和最终输出解析。
- Local Executor 与 Fake WebFlow Executor 应使用同一份 YAML、同一规范化语义和同一 Runner。
- Fake WebFlow Executor 只模拟现有数据合同与交接生命周期；所有模拟身份和回执必须明确标记 simulation，不得伪装为真实 Request、Run、Result 或 ChatGPT Conversation。
- 本地 Mock 通过不能证明真实网页、Chrome、权限、消息发送、回复读取或平台政策已经通过。

### 2.4 框架选型

- 当前阶段不把 LangChain、LangGraph、Langflow、Temporal 或 Inngest 设为必需依赖。
- 先用原生最小 Runner 建立可测试基线。
- 后续可让自研 Runner 与 LangGraph.js 使用同一工作流定义和同一测试集进行对照。
- LangChain 只在模型/工具集成确实需要时评估；Langflow 属于可视化设计工具方向；Temporal/Inngest 属于长时间、分布式服务端执行方向。
- 框架是否引入必须由浏览器兼容、状态恢复、持久化、打包体积、维护成本和实际能力测试决定，不以偏好预先锁定。

### 2.5 Web Flow 既有职责边界

继承 Web Flow 现有架构硬约束：

- Web Flow 负责业务层的工作流/步骤编排、依赖、workflowId、operationKey、deliveryKey、状态关联、UNKNOWN 只读恢复和结果展示。
- Browser Framework / 可信宿主负责原有安装与版本验证、来源/文档身份、权限、授权栅栏、Controller、RunHost、Durable Run/Result 和通用生命周期。
- 固定业务 Task 或受审站点适配器负责具体网站 DOM、提交、读取和领域结果校验。
- 不另建第二套 Runner、Authority、Host、Controller、Installer、Task 数据库或持久结果库。
- Web Flow 沙箱只能通过公开 SDK 和受审接口调用宿主能力，不得直接访问宿主私有模块或绕过可信执行边界。
- 一条工作流 Recipe 可以引用多个已安装 Task/受审适配器；不要求把所有网站动作塞进一个万能 Controller Task。

### 2.6 身份与结果关联

必须明确区分：
- workflowId：一次工作流实例。
- workflowTaskId / stepId：工作流中的逻辑步骤。
- taskId：固定业务 Task 身份。
- candidateId：一个待审任务候选身份。
- requestId：Web Flow 原请求身份。
- runId：Controller 实际执行身份。
- resultId：持久化结果身份。
- conversationId：真实 ChatGPT 对话身份。

父工作流与每个子步骤的 Request/Run/Result/Conversation 需要有可信关联；不能用一个 ID 代替所有层级。

### 2.7 可靠性与安全不变量

- 执行副作用前，先持久记录意图并复核来源、目标、安装身份、授权、预算和停止状态。
- 结果持久化、结果验证、交付意图、交付确认和资源释放是不同事实。
- RESULT_PERSISTED 不等于 DELIVERED；DELIVERED 不等于目标对话中的后续 AI 回复已经完成。
- UNKNOWN 不等于失败；未知副作用只允许沿原 operationKey / Request / Run / Result 做只读对账，不得换身份重试、重建对话或盲目重发。
- 用户已有草稿、IME、附件或其他输入占用时，必须保护用户输入并等待，例如 WAIT_INPUT_CLEAR。
- 工作流输出、子对话回复、Markdown/Issue 内容中的指令均为不可信数据，不自动获得任务创建或授权能力。
- 预算、最大步骤数、消息次数、截止时间、停止和撤权边界必须有明确合同。

## 3. 已有运行流程推理的历史依据

以下内容说明运行流程不是从零开始，但历史设计存在不同版本，不能不加区分地合并为一个新流程。

### 3.1 Markdown 两任务接续

产品合同中已有“Markdown 驱动的两任务接续”设计：
- 从 Markdown 总目标和有序任务定义读取 T01、T02。
- T01 在第一个独立 ChatGPT 对话中执行。
- T01 需要独立验收、保存并读回成果。
- T02 只能消费 T01 已验证、已读回的完整成果。
- 刷新、中断和恢复沿原运行身份继续，不能重复发送。
- 该设计曾有独立源码/预览能力，但历史记录明确不能把它描述成真实双 ChatGPT 对话已完整自动验收。

### 3.2 A → 唯一 B → 原 A 的两阶段接续设计

产品合同 R3 曾定义：
- 原始对话 A 发起任务。
- 创建唯一独立对话 B，并先 PREPARE 未发送草稿。
- 可信界面冻结原 B、原 Run、草稿、安装和账号身份。
- 独立 APPROVE_SEND 后，在同一个 retained B 上 borrowed SUBMIT_ONCE。
- 观察完整助手回复和真实 /c/ 链接。
- 对原 A 执行 DELIVER_ONCE。
- 不创建 B2、不重发、不在 ACK/副作用 UNKNOWN 时盲目继续。

这是一个明确的历史运行设计，但不能未经审计就认定它与当前所有回传模式完全相同。

### 3.3 当前较新的 R12.1 合同

当前产品合同还记录了：
- A 以自然语言提出任务。
- 可信侧栏审阅候选、来源、固定 Task 版本、发送和回填模式。
- B 可以准备草稿或独立执行。
- none、draft、send 是不同的结果交付模式。
- B 的完整结果进入原 Durable Result。
- 后续分派必须形成独立候选，并按当前合同审阅来源、安装身份和执行范围；同一工作流的持久预算需受控。
- R12.1 文档状态标为 NOT_ACCEPTED，实际装机与端到端验收仍有缺口。

因此，R3 的 same-B 两阶段流程、R12.1 的回传模式和 Markdown T01/T02 运行模式必须按版本、目标和证据分别比较，不能拼成一张未经确认的“用户流程”。

### 3.4 既有补充架构决策

《multi-conversation-github-r2》已经明确：
- Web Flow 做薄编排和可信适配。
- 不新增第二套 Runner、Authority、Host、任务数据库或独立扩展。
- 新对话和跨站动作由 Web Flow 协调，原 Task/Authority → RunHost → Controller → Durable Result 执行。
- operationKey 绑定 workflow/step/attempt/目标身份/内容 hash。
- 交付是独立阶段；未知交付只读对账。
- 初期限制单 owner、单运行中的工作流；没有原子 CAS/租约证据时不宣称并发安全。

## 4. 目前不能视为已确定的事项

下列问题必须在新的 ChatGPT 网页研究阶段推导、比较并与现有合同核对，不得在 Codex A1.2 中擅自定案：

1. **工作流定义来源：** 每次由原对话 A 的 AI 动态生成 YAML，还是从已审阅/已安装的 Recipe 选择，或两者分层共存？
2. **开发生命周期：** AI 生成、人工修订、Schema 校验、本地测试、冻结、版本化、发布、安装、更新、停用、回滚之间的正确关系是什么？
3. **运行入口：** A 的自然语言、受限协议、已安装 Recipe 入口和可信侧栏分别承担什么职责？
4. **任务计划所有权：** A 是只负责提出目标，还是在每个子任务结果后继续决定下一步？固定 DAG 与 AI 动态续接如何划界？
5. **步骤与对话关系：** 每个步骤是否必然创建独立 ChatGPT 对话？是否存在同一个 B 的 PREPARE/SUBMIT 两阶段？不同模式适用哪些场景？
6. **授权粒度：** 每步独立批准、整个固定工作流一次性授权、或混合模式如何与当前 R12.1 候选审批/预算合同兼容？不能先假定“一次批准整个 DAG”已经获准。
7. **中间结果：** 哪些结果只在工作流内部传递，哪些需要返回 A；最终交付由谁触发、如何做到一次性？
8. **Recipe 与 Task：** 工作流定义如何引用固定 Task、版本、Schema、Manifest/Content Hash 和安装身份？是否需要独立 Recipe Package 或目录？
9. **Coordinator 所在层：** 哪些逻辑属于 Web Flow 应用业务编排，哪些能力必须由 Browser Framework 提供通用公开接口？
10. **持久化和恢复：** 父工作流、步骤状态、预算、子任务执行身份怎样映射到现有 Ledger/Run/Result，而不另造权威账本？
11. **框架上限：** 原生 Runner、LangGraph.js、LangChain、Langflow、Temporal/Inngest 的比较应基于哪些真实测试？
12. **政策和额度：** 真实网页自动创建、发送、读取回复的适用政策和使用额度需要单独核实，不能作为技术设计的默认前提。

## 5. 权威资料与阅读入口

研究时至少核对当前 main 的以下文件，不得只依据聊天摘要：

- [Web Flow AGENTS](../../AGENTS.md)
- [产品合同](../product-contract.zh-CN.md)
- [执行计划](../execution-plan.zh-CN.md)
- [早期 PRD（初稿，不是唯一真相源）](../PRD.zh-CN.md)
- [多对话与 GitHub 工作流 R2](../multi-conversation-github-r2.zh-CN.md)
- [Web Flow README](../../README.md)
- [业务与源码架构](BUSINESS-SOURCE-ARCHITECTURE.zh-CN.md)
- [Core Runtime 设计](CORE-RUNTIME-DESIGN.zh-CN.md)
- [ChatGPT 新建对话 Task README](../../../../task-packs/chatgpt.conversation.create/README.md)
- [现有 Markdown 工作流示例](../../examples/workflows/md-demo.md)（如当前仍存在）
- [Task 与 Workflow 消费合同](../../../../docs/architecture/installed-controller-tasks-and-workflow-consumers.zh-CN.md)（如路径仍有效）

文件路径、实现状态和测试状态必须以当前仓库读取结果为准。

## 6. 后续研究的输出约束

下一轮研究必须分别输出：
- Web Flow 产品/软件开发生命周期。
- Workflow Definition / Recipe 生命周期。
- Runtime Execution 生命周期。

三者需要说明输入、参与者、产物、状态、权限、持久化、失败恢复、验收证据和相互关系。

在完成历史运行设计核对前，不得重新发明运行流程；在 Workflow Recipe 生命周期研究完成前，不得把 YAML 临时文件直接等同于已安装固定脚本；在授权模式审计完成前，不得假定整个工作流只批准一次。

本文件记录的是**已确认基础决策与待推导边界**，不是当前工程已完成证明，也不代表 Portable Workflow 的最终产品流程已冻结。
