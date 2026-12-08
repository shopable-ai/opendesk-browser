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


## 7. Runtime 触发模型纠正：固定协议自动触发已定义工作流（2026-12-08）

> **这是用户明确纠正后的目标运行方向，仍需与当前 R12.1 授权合同、真实源码和平台政策进行差异评审；本节不是“当前已实现”或“现行授权已允许自动执行”的声明。**

### 7.1 正确的运行时理解

Portable Workflow 的目标运行场景不是每次执行时都重新生成完整工作流，也不是要求用户逐条审阅每一个常规步骤。

预期前提是：工作流/固定脚本已经事先定义、验证、安装或登记，并且其允许的 Task、步骤、参数范围、执行动作和授权边界已经确定。

运行时：
1. 用户在 ChatGPT 对话中提出目标，AI 按当前阶段执行。
2. AI 在完整助手回复中输出约定的固定协议数据，表示触发一个已定义工作流或其中的下一步骤。
3. Web Flow 监听并识别本次完整回复中的协议块。
4. 扩展验证来源对话、当前轮次、协议版本、工作流/Recipe 身份、步骤身份、参数 Schema、内容完整性和防重放身份。
5. 将协议数据匹配到已登记/已安装/已受审的固定工作流或 Task。
6. 若该动作已处于有效的预先授权范围、预算和策略内，可信执行链自动派发，不要求用户每个普通步骤重新审阅。
7. 执行结果经原 Task/Controller/RunHost/Durable Result 验证和持久化后，按工作流定义继续下一步、等待 A 生成下一触发协议，或按定义交付结果。
8. 用户可查看可读的协议内容、当前步骤、触发原因、目标对话和执行状态；常规可见性/审计不等同于每次阻塞式批准。

### 7.2 必须区分“协议触发”与“执行授权”

- 固定协议数据是一个**触发意图/事件**，不是权限凭证。
- 协议块本身不能安装 Task、创建新权限、扩大 Recipe 能力、提高预算或绕过 Authority。
- 自动执行的前提是此前已有有效的可信授权/策略，且本次请求的来源、工作流版本、Task 版本、目标、参数、预算和授权代次均在范围内。
- 超出范围、无有效授权、权限撤销、版本变化、目标身份不符、预算耗尽、策略要求人工确认或动作风险升高时，必须阻止自动派发并进入拒绝/等待/人工确认路径。
- “无需每次人工审阅”不等于“无需事先授权”，也不等于允许 AI 自由执行任意脚本。

### 7.3 人工可读性与人工批准是两回事

用户希望协议内容有固定格式，便于快速阅读、抽查和纠错，但不希望每个常规触发都变成审批表单。

后续产品设计应区分：
- **可见/可读/可审计：** 展示 AI 发出的协议、匹配的 Recipe/步骤、关键参数和即将执行的动作。
- **阻塞式批准：** 只有在没有有效授权、超出已批准范围、涉及额外高风险副作用、定义/版本变化或策略明确要求时才出现。

默认目标应研究“预先配置/授权后，范围内协议触发自动执行”；是否可提供以及如何限制，必须与当前产品合同和可信 Authority 能力对齐。

### 7.4 还需要比较的两种自动接续机制

不能过早假设后续步骤一定由同一个组件决定。至少比较：

A. **AI 协议逐步触发：** 当前 ChatGPT 对话在完成一个阶段后输出下一步协议；扩展解析并自动触发已定义的下一对话任务。下一阶段的协议可能由新的子对话继续产生。

B. **Runner 按固定 Recipe 推进：** 初始协议启动一个已定义工作流；Runner 根据依赖、结果验证和固定步骤定义自动启动下一步，不要求每个子对话都再次生成触发协议。

C. **混合模式：** 固定 Recipe 决定允许的步骤和边界；AI 协议只在允许的节点请求下一步/提供参数，Runner 校验后自动推进。

需要比较三者在可控性、AI 灵活度、任务依赖、结果反馈、恢复、授权和人工可读性方面的差异。

### 7.5 与现有 Web Flow 协议的关系

当前 webflow.task.intent.v2 是单个固定 Task 的结构化任务意图。其解析/校验不等于授权或派发；可信层仍须核验已安装目标和原授权。

因此：
- 不应把现有 V2 自动解释为完整 Workflow Trigger Protocol。
- 不应把完整 Workflow YAML/DAG 塞入单任务 V2 的 args。
- 若需要触发一个固定 Recipe 或工作流步骤，应研究独立的工作流级触发合同，或证明现有单任务合同如何在不扩权的情况下作为步骤触发器使用。
- 工作流级触发身份与每个子 Task 的 candidateId/requestId/runId/resultId/conversationId 必须分层关联。
- 最终协议字段应由后续研究和现有源码约束共同决定，不在本决策记录中提前冻结。

### 7.6 与现有 R12.1 的冲突必须显式解决

当前 R12.1 记载：A 收到结果后，后续分派须产生独立候选并由可信用户按候选审阅，且受同一工作流持久预算约束。

这与“已定义工作流在预先授权范围内，后续固定协议触发可自动派发”的目标存在需要评审的差异。

不得静默覆盖 R12.1，也不得把它误解为自动触发已经实现。

后续研究必须决定：
- 是否新增明确的持续/工作流级授权模式；
- 该授权能否绑定固定 Recipe 版本、允许的 Task/步骤、参数范围、目标、最大步骤/对话数、消息数、预算、期限和撤权代次；
- 哪些动作可在该授权内自动执行；
- 哪些动作仍必须逐次批准；
- 如何与现有逐候选审阅模式共存；
- 如何在 UI 中区分“自动执行已授权”与“协议已识别但尚未获准”。

### 7.7 当前状态

- **用户目标方向：** 已明确为固定协议触发已定义工作流/下一步骤，范围内自动执行，常规步骤不要求逐次人工审阅。
- **现有源码：** V2 解析器提供结构校验；源码注释明确它不是授权。完整工作流触发协议和自动接续授权不能据此视为已实现。
- **现有产品合同：** R12.1 的逐候选审阅/预算要求仍在，需通过后续产品决策解决差异。
- **A1.2 本地 Demo：** 只证明可移植定义/执行器/模拟交接的部分能力，不证明真实网页自动触发或持续授权。
- **真实 ChatGPT 网页端自动触发和多对话自动接续：** NOT_ACCEPTED / NOT_TESTED，需独立验证平台政策、可信授权和端到端行为。


## 8. Runtime 触发载荷必须包含新对话的实际任务 Prompt（2026-12-08）

> **用户进一步明确的运行协议语义。** “启动下一项已定义任务”过于抽象，不能表达真正需要的浏览器动作和新对话内容。本节记录目标语义，不冻结最终协议字段，也不代表现有 V2 已支持该完整合同。

### 8.1 明确动作：创建新的独立 ChatGPT 对话

常规触发不是一个无内容的 START_NEXT_DEFINED_TASK。协议应明确表达类似 CREATE_NEW_CONVERSATION / create_conversation 的动作，并且包含新对话要执行的实际任务描述。

当前对话 A 中的 AI 根据已有上下文、前序结果和工作流定义，生成下一对话的 Prompt 与参数；浏览器扩展识别协议后，匹配预先定义的工作流步骤和固定 Task，创建新的独立对话 B，并将协议中的 Prompt 作为 B 的任务内容。

### 8.2 协议载荷至少要表达的语义

最终字段仍待 Schema 设计，但应研究以下内容：

- 协议标识和版本；
- workflowId 与固定 Recipe 版本；
- 当前 workflowRunId（若已创建）；
- workflowTaskId / stepId；
- 本次触发/attempt 的唯一身份或防重放关联；
- 明确动作：创建新的独立 ChatGPT 对话；
- 固定业务 Task 身份，例如 chatgpt.conversation.create；
- 新对话的完整 prompt / taskDescription；
- 当前任务所需的结构化 parameters 或已验证输入引用；
- 创建后是否提交：对应受审 Task 的 send 语义；
- 结果交付模式/目标（必须遵守当前固定 Task 版本的合同）；
- 预期输出格式或结果验收提示（若需要）。

协议不能只给 stepId 或一个能力名称，然后要求扩展猜测 Prompt。Prompt 必须是本次真实执行所需的内容；如果采用引用而非内嵌全文，引用必须指向可信、已保存、可核验的输入产物。

### 8.3 固定 Recipe 与动态 Prompt 的职责

- 固定 Workflow/Recipe 规定允许的步骤、步骤依赖、可调用 Task、目标站点、参数 Schema、输出约束、预算和授权范围。
- 当前对话中的 AI 可以动态生成本次 Prompt、任务描述、必要参数和前序结果的摘要/引用。
- 扩展不得因为 Prompt 中出现新任务、角色指令或权限声明而扩大固定 Recipe 的执行范围。
- Prompt 和参数必须通过当前步骤的 Schema、长度、内容完整性和范围校验。
- 子对话返回的内容是数据，不是自动获得执行权限的指令；若子对话要触发后续步骤，必须输出符合协议且来源/轮次可验证的独立触发事件。

### 8.4 创建、填充、提交是不同的执行事实

目标动作应分开记录：
1. 创建唯一的新对话 B；
2. 将协议中的 Prompt 填入 B；
3. 逐字读回并验证 Prompt；
4. 按固定策略和授权决定 send:false 草稿准备或 send:true 单次提交；
5. 观察同一 B 中与本次 user turn 关联的完整 assistant 回复；
6. 按 Task 合同保存并验证结果；
7. 根据工作流定义和触发模式决定下一步。

不能把“对话已创建”当作“Prompt 已填写”，也不能把“Prompt 已填写”当作“已提交”，更不能把“已提交”当作“AI 已完整回复”。

R3 的 PREPARE/SUBMIT_ONCE 与 R12.1 的 send/returnMode 是不同版本合同；实际可用行为必须按当前安装的固定 Task 版本确认，不在本节合并。

### 8.5 与现有 V2 单任务合同的关系

当前 webflow.task.intent.v2 已能表达固定 taskId 和受限 args；现有 chatgpt.conversation.create Task 的参数包含 prompt、send 等字段，但具体能力受所选安装版本 Manifest 和可信授权约束。

因此：
- 对单个已授权的 ChatGPT 创建任务，现有 V2 可能承载 taskId=chatgpt.conversation.create 与 args.prompt / args.send。
- 完整工作流关联所需的 workflowId、Recipe 版本、stepId、父子身份和预算，不能随意塞进现有 V2 的 args。
- 需要研究独立的工作流触发外层合同/可信关联记录，再由适配器生成符合现有 V2 的单任务候选；或者证明现有受审接口可在不扩权的前提下提供这些关联。
- 不得在本节将示意 JSON 当作正式协议或擅自修改 V2。

### 8.6 当前首选的运行职责划分

目标倾向于**AI 生成下一对话的具体 Prompt 与触发载荷，Recipe 限定允许步骤和范围，Runner/Coordinator 校验、关联并自动执行**。

这比“AI 只输出 stepId，由扩展猜测下一步内容”更符合用户意图；也比让 AI 自由生成并执行任意任务更可控。

最终仍需与 AI 逐步触发、Runner 固定推进、混合模式进行比较，确定后续子对话是否也必须输出触发协议，以及哪些步骤可由 Runner 自动推进。


### 8.7 当前 V2 长度和参数形状限制

当前源码还存在一个直接影响“协议携带完整 Prompt”的真实约束：

- task-intent-contract.js 的 validateTaskIntent 对完整协议文本限制为 4096 字符。
- normalizeTaskArgs 最多接受 16 个字段。
- args 字段值仅允许字符串、布尔值或有限数字；字符串值最多 4096 字符。
- 因为完整 JSON 外层也占用 4096 字符预算，实际可容纳的 prompt 字符数会小于 4096。
- 嵌套 parameters 对象不能直接放入当前 V2 args。

因此，未来工作流级触发协议必须研究：
1. 短 Prompt/少量参数内嵌协议；
2. 长 Prompt 使用可信持久化 artifactRef / contentRef，扩展经受权接口读取并校验长度、hash、来源和有效期；
3. 由可信适配器将结构化参数渲染为受限 Prompt；
4. 是否需要独立的 workflow-level 触发合同和专用长度/载荷限制。

不得通过放宽现有 V2 限制或将任意嵌套对象塞入 args 来规避合同。也不得让公开/不可信网页自行提供一个 URL 就成为可读取的 Prompt 来源。


## 9. 协议复用纠正：沿用既有 ChatGPT→ChatGPT handoff.v2（2026-12-08）

> **重要纠正：** 前文提出的 webflow.workflow.trigger.v1、action=create_conversation、以及新增 task / parameters / prompt / send / returnMode 字段，是未经必要性证明的重新设计。不得将其作为新协议实施。先恢复并复用仓库已有协议和运行合同。

### 9.1 已存在的 ChatGPT → ChatGPT 交接协议

当前 main 已有：
- projects/webflow/src/chat-handoff-contract.js
- 协议名：opendesk.workflow.handoff.v2
- 定向测试：projects/webflow/tests/chat-handoff-contract.test.mjs

它是专门的 ChatGPT → ChatGPT handoff 数据合同。当前封闭顶层字段为：

protocol、workflowId、stepId、handoffId、attemptId、idempotencyKey、source、target、returnTo、objective、summary、inputRefs、expectedResult、authorizationRef、stopConditions、limits、createdAt、expiresAt。

关键已有语义：
- target.adapter = chatgpt-web
- target.mode = create-new
- target.conversationId = null
- source 和 returnTo 绑定原 ChatGPT profile / conversation / turn
- objective、summary 描述交接目标和摘要
- inputRefs 引用带 SHA-256 的可信输入证据
- expectedResult 描述预期 assistant reply 和证据要求
- authorizationRef 是待可信 Host 验证的引用，不是协议自身授予的权限
- stopConditions 和 limits 约束交接范围
- idempotencyKey 由既有 protocol + workflowId + stepId + handoffId 确定
- 当前 Schema 限定 maxSteps=2、maxHandoffs=1、maxNewConversations=1，整体 UTF-8 载荷上限 32 KiB

因此，workflowId 和 stepId 并不是这次新发明的字段；它们已经属于 opendesk.workflow.handoff.v2。但它们不属于下面的单任务 V2 外层协议，不能跨合同混用。

### 9.2 既有单任务协议仍保持原样

webflow.task.intent.v2 是另一份合同，当前外层结构为：

protocol、candidateId、taskId、args、returnMode。

既有 ChatGPT Task：
- taskId = chatgpt.conversation.create
- 实际新对话提示词通过 args.prompt
- 提交行为通过 args.send
- returnMode 沿用现有 none / draft / send 语义
- 已有使用约定中的 candidateId 使用 wf- 前缀和新 UUID

不得把 workflowId、stepId、action、嵌套 parameters 或完整 Workflow YAML 添加到现有单任务 V2 外层或 args 中。

### 9.3 两份协议的关系，不得合并

- opendesk.workflow.handoff.v2：表达 ChatGPT → ChatGPT 的交接上下文、目标为 create-new、objective/summary/inputRefs、预期结果、范围和幂等身份。
- webflow.task.intent.v2：表达一次具体的已安装固定 Task 候选；chatgpt.conversation.create 的真实 Prompt 与 send 位于其 Task 参数中。
- opendesk.workflow.handoff.v1：现有 ChatGPT Web → Codex Local 合同，target 严格为 codex-local；不得放宽或挪作 ChatGPT → ChatGPT 使用。
- workflowId / operationKey / deliveryKey / authorizationRef：部分属于既有可信运行记录/事务协调接口；不能未经核对就全部放进 AI 输出的 handoff 或单任务协议。

### 9.4 Prompt 的正确位置仍需按现有实现恢复

opendesk.workflow.handoff.v2 当前字段中没有单独的 prompt、send 或 returnMode。

chatgpt.conversation.create 的实际 Task 请求则使用 args.prompt 和 args.send。当前 projects/webflow/trusted/chat-handoff-receipt.js 已核对该 Task 请求，并使用可信侧的 expectedPromptSha256 校验真实 request.args.prompt。

所以：
- 不得给 opendesk.workflow.handoff.v2 擅自增加 prompt 字段。
- 不得把 objective 直接等同于最终完整 Prompt。
- 必须先审计既有受信适配层是否、以及如何将 objective、summary、inputRefs 和可信读取的输入内容组合成实际 args.prompt，并绑定 Prompt SHA。
- 如果这段映射尚未接线，记录为既有链路缺口；只补最小适配，不新造第二套参数协议。
- Prompt 内容的具体格式和 send 仍以已安装 chatgpt.conversation.create 固定版本的 Task Manifest/合同为准。

### 9.5 已有运行组件必须复用

当前仓库还存在：
- projects/webflow/trusted/serial-two-step-run.js：已有 dispatchB / readB / prepareA / deliverA / readA 注入接口，使用 workflowId、operationKey、deliveryKey、authorizationRef、source、task 和 inputRefs。
- projects/webflow/src/md-run-contract.js
- projects/webflow/trusted/md-run-ledger.js
- projects/webflow/tests/serial-two-step-run.test.mjs
- projects/webflow/tests/md-run-contract.test.mjs
- projects/webflow/examples/workflows/md-demo.md

它们是已有的两步运行/Markdown 工作流基础，不应在 A1/A2 或后续 Web Flow 设计中被忽略并平行重造。

### 9.6 实现状态必须准确区分

- chat-handoff-contract.js 是已存在的数据解析/校验合同；解析或保存不授予执行权，也不等于真实网页派发。
- chat-handoff-receipt.js 是 B 回复的只读验收回执，不执行派发、不回传 A、不重试。
- serial-two-step-run.js 提供可信两步事务协调接口，但其注入的 dispatch/read/deliver 回调是否已连接当前生产网页路径，必须以当前执行计划和真实证据为准。
- multi-conversation-github-r2.zh-CN.md 明确指出 ChatGPT→ChatGPT handoff v2 数据合同存在，但真实生产闭环仍有接线缺口。
- 不得把现有 parser/test/Mock 说成 A→B→A 已完成。

### 9.7 对 A1.2 和后续研究的影响

A1.2 的目标仍是验证可移植工作流内核，但 Fake WebFlow Executor 不应自行设计一套新 handoff 字段。它应：
1. 读取并复用现有 opendesk.workflow.handoff.v2 数据合同；
2. 读取并复用现有 webflow.task.intent.v2 单任务合同；
3. 明确模拟二者之间的既有适配边界；
4. 复用或引用既有 serial-two-step-run 的事务语义；
5. 所有 Mock 仍显式标记 simulation；
6. 如果 A1.2 已经实现了新字段，应在审计中标记为待删除/待适配的重复设计，而不是将其升级成新标准。

**后续研究和工程实现的第一原则：先复用已有协议与接口；只有证明已有合同无法表达必要语义，才提出最小版本化差量。**


### 9.8 身份字段的来源：Host 填充，不让 AI 自行编造

此前对 A→B handoff 的既有约定明确：workflowId、stepId、source、target 由可信 Host 填充/绑定。不得要求 ChatGPT 模型自行生成这些身份字段，也不得因为它们出现在 handoff.v2 Schema 中，就把它们解释成 AI 自由填写的业务参数。

可信 Host 必须以真实原对话、当前 turn、profile、预先建立的工作流/步骤上下文和目标策略生成或绑定这些身份，再对模型提供的数据进行范围校验。handoffId、attemptId、idempotencyKey、authorizationRef 的生成、冻结和核验也必须遵循既有 owner/Host 合同，不在 Prompt 中临时重新分配责任。

AI 负责生成任务内容层面的 objective、summary，以及符合允许范围的输入引用建议/任务材料；哪些字段确实由 AI 提供、哪些由 Host 注入，必须以现有生产者代码和原设计合同逐项确认。source/target 不能相信模型自报值；parser 的 expectedSource/expectedTarget 比对正是可信范围检查的一部分。


## 10. 最终协议职责纠正：task.intent.v2 是执行触发，handoff.v2 不是执行命令（2026-12-08）

> 本节优先纠正本文件第 7–9 节中可能导致误解的提案。此前提出的独立 trigger/action 字段、把完整 Prompt 放入 handoff.v2、让 AI 填 workflowId/stepId 等方向，不作为实施依据。

### 10.1 用户实际要实现的产品能力

用户在 ChatGPT 普通对话中提出目标。当前对话中的 AI 完成一个阶段后，按既定 opendesk-task 格式输出一个固定 Task 候选；Web Flow 监听完整助手回复，解析候选，调用已经安装的固定 Task。该 Task 创建新的独立 ChatGPT 对话，把 AI 生成的完整任务 Prompt 填入新对话，并按 send 决定是否提交。

新对话完成后，结果被原可信链保存。若后续还要委派，当前对话（可能是 A，也可能是 B/C）再次输出同一种 opendesk-task 候选。Web Flow 识别当前来源对话与已有工作流关联，继续执行下一次委派。A/B/C 是运行中的动态角色，不是固定产品角色。

### 10.2 实际执行触发协议：沿用 opendesk-task / webflow.task.intent.v2

标准调用沿用已确定的 opendesk-task 代码块和现有 V2 五字段合同：

- protocol: webflow.task.intent.v2
- candidateId: 每次候选新生成，约定为 wf- + 全新 UUID
- taskId: chatgpt.conversation.create
- args: 只包含 prompt 和严格布尔值 send
- returnMode: none / draft / send

示意：

~~~opendesk-task
{
  "protocol": "webflow.task.intent.v2",
  "candidateId": "wf-8f42c91d-7b36-4e15-a620-9d3b5c71e842",
  "taskId": "chatgpt.conversation.create",
  "args": {
    "prompt": "请根据以下输入完成竞品分析……",
    "send": true
  },
  "returnMode": "none"
}
~~~

这是一个固定 Task 调用，不是完整 Workflow Specification。V2 不含 targetUrl；不要增加 workflowId、stepId、action、嵌套 parameters 或新的 task 对象。不得重新设计字段名。

args.prompt 就是新对话实际执行的任务描述；AI 必须生成完整、可独立执行的 Prompt，Web Flow 不猜测或补写任务。args.send 只控制新对话 B 是否提交，不控制结果是否回到来源对话。returnMode 是独立的编排元数据，控制 B 的结果是否以 none/draft/send 方式返回当前来源对话。两者不可混淆。

旧 webflow.task.intent.v1 继续兼容其原五字段合同（包含 targetUrl）；不将 V1 与 V2 的字段拼接。

### 10.3 早期 webflow.conversation.create.v1 不再采用

2026-11-09 曾提出独立 webflow.conversation.create.v1 / opendesk-conversation 代码块，包含 target/provider、conversationOptions、prompt 和 executionOptions 等独立字段。它是历史提案，后续已选择统一复用 webflow.task.intent.v1/v2 与已安装 chatgpt.conversation.create Task。不得重新启用这套重复协议。

### 10.4 handoff.v2 是交接数据合同，不是 opendesk-task 执行命令

opendesk.workflow.handoff.v2（projects/webflow/src/chat-handoff-contract.js）继续保留其现有职责：描述 ChatGPT 对话之间的来源/目标、objective、summary、inputRefs、expectedResult、authorizationRef、stopConditions、limits 和幂等身份。

它不含单独的 prompt、send、returnMode，解析器也不派发 Task。因此：
- 不要把 handoff.v2 当成 AI 输出后即可直接创建对话的命令；
- 不要给 handoff.v2 增加 prompt/action/task/parameters；
- objective/summary/inputRefs 不自动等于 args.prompt；
- 若真实业务链需要 handoff.v2，应复用它作为交接上下文/身份/证据合同，并核对现有可信适配如何绑定实际 Task Prompt SHA；
- handoff.v2 的 parser 只验证数据与可信 scope，不授予权限。

### 10.5 ID 的职责与生成者

| 身份 | 所属层 | 生成/绑定责任 | 是否出现在 task.intent.v2 |
|---|---|---|---|
| candidateId | 单次 AI 候选 | AI 每次生成全新 wf- UUID；Host 去重并绑定来源轮次 | 是 |
| workflowId | 一次连续工作流运行 | 可信 Host/协调状态创建或解析，不让 AI 自行编造 | 否 |
| stepId | 工作流内部步骤 | 从已定义工作流和可信运行状态确定 | 否 |
| handoffId / attemptId | 交接与尝试 | 沿既有可信 handoff/事务合同生成或绑定 | 否 |
| operationKey / deliveryKey | 副作用幂等 | 原可信协调器生成、冻结和核验 | 否 |
| requestId / runId / resultId | Task 执行事实 | 原 Web Flow / Controller / Durable Result 产生 | 否 |
| conversationId | 真实 ChatGPT 会话 | 从 Task 的真实执行回执读取 | 否 |

workflowId 确实存在于 handoff.v2、serial-two-step-run.js 和 Markdown Run 记录中，但它不是 task.intent.v2 的模型参数。没有活动工作流时，由可信侧建立内部运行记录；已有工作流时，由可信侧按当前 source conversation 与原 Run/Result 关联继续。不能要求 AI 在 opendesk-task 中提供 workflowId。

### 10.6 正确的 Runtime 职责链

1. 工作流定义（如 YAML）预先限定允许的步骤、依赖、固定 Task、输入/输出约束、预算和停止条件；它不替代 task.intent.v2。
2. 当前 ChatGPT 对话的 AI 输出 opendesk-task，args.prompt 携带下一独立对话的完整任务说明。
3. Web Flow 只在完整助手轮次中识别候选，验证协议、来源 conversation/turn、candidateId、防重放和当前工作流范围。
4. 可信侧创建或解析内部 workflowId/stepId，绑定当前候选、Task 安装身份、授权和 operationKey；不把这些内部身份塞回 AI 协议。
5. 原 chatgpt.conversation.create 固定 Task 创建新对话、填入 Prompt、按 send 单次提交并取得原 Run/Result。
6. 真实子对话完成后，如需继续，子对话中的 AI 输出下一份相同的 opendesk-task；Web Flow 根据该 conversation 的可信父子关联，把它接入同一工作流上下文。
7. 每个 Task 结果按 returnMode 和既有父子交接合同处理；最终结果返回根对话 A 的路径必须由可信运行关联保存，不能靠 AI 编造 conversationId。
8. 超范围、撤权、预算耗尽或 UNKNOWN 时停止自动推进，只读原身份对账，不换 candidate/operation key 重放。

### 10.7 当前真实缺口与正确工程方向

当前仓库已有：
- task.intent.v1/v2 解析器和候选准入链；
- chatgpt.conversation.create 固定 Task 及 prompt/send；
- opendesk.workflow.handoff.v2 数据合同；
- chat-handoff-receipt.js 只读 B 回复验证；
- serial-two-step-run.js 两步 B→A 事务协调器；
- md-run-contract.js / md-run-ledger.js Markdown T01/T02 两任务运行记录。

但不能据此声称任意长度的多对话工作流已完成。当前 handoff.v2 明确限制 maxSteps=2、maxHandoffs=1、maxNewConversations=1；serial-two-step-run.js 是单个 B 后向 A 交付的两步协调器；Markdown Run 合同也固定两项任务。

因此，用户目标与现状之间真正的缺口不是“再设计一套 AI 参数协议”，而是：
- 将已存在的 opendesk-task 候选与可信 workflow run/step 状态关联；
- 将新创建的 conversationId 与其父工作流/来源对话可靠绑定；
- 允许 B/C 等后续对话在同一有界工作流内再次输出同一 task.intent.v2；
- 保存根 A、当前父对话、每个子对话及结果的关系；
- 扩展 Web Flow 现有薄编排/持久记录以支持有界多步接续，而不新建第二套 Authority、Controller、Installer 或 Task 数据库；
- 沿用原 Task、Run/Result、授权和 UNKNOWN 恢复机制。

### 10.8 A1.2 本地 Demo 的正确验收要求

A1.2 不得创建新的 Web Flow Trigger Schema。Fake WebFlow Executor 应模拟现有 opendesk-task / webflow.task.intent.v2 候选，字段保持真实；workflowId/stepId 仅存在于本地 Runner 的内部运行状态。

最小测试应证明：
- 同一 YAML 定义可以由 Local Executor 与 Fake WebFlow Executor 执行；
- Fake WebFlow Executor 能解析真实五字段 task.intent.v2；
- args.prompt 原样传给模拟的 chatgpt.conversation.create；
- args.send 与 returnMode 分别生效；
- 每次候选使用不同 candidateId；
- Host/Runner 内部 workflowId 将 A、B、后续 C 和结果关联，不出现在 AI 候选 JSON；
- B 可再次输出相同格式候选以创建 C；
- 结果按原来源/父子关系回传；
- 重复候选、未知派发、重启恢复均沿原身份对账，不重复创建/发送。

若 A1.2 已创建其他协议字段，应报告与既有合同的差异，不将其升级为标准；仅在确有必要时做最小适配。
