# GOAL：Web Flow · Portable Workflow Lifecycle Research R1 — 开发生命周期与运行生命周期分离、历史运行架构恢复

**任务 ID：** WEBFLOW-PORTABLE-WORKFLOW-LIFECYCLE-RESEARCH-R1

**执行环境：** ChatGPT 网页版普通对话（研究、推理、仓库阅读；不是 Codex 执行任务）

**正式仓库：** shopable-ai/opendesk-browser

**目标分支：** main

**本轮性质：** 历史需求恢复、现有源码与文档审计、生命周期建模、产品与架构推导、方案比较。

**本轮不执行代码、不修改仓库、不启动真实网页任务、不提前生成大型工程实施合同。**

---

## 一、原始目标

重新推导 Portable Workflow / Web Flow 的正确产品与工程框架。

之前的讨论把“开发流程”和“运行流程”混在一张图中，形成了不正确的“用户完整使用流程”。

本轮必须纠正这一问题。

首先明确：这里至少存在三个相互关联、但不能混为一谈的生命周期：

1. **Web Flow 产品/软件开发生命周期**：Web Flow 功能本身如何被定义、设计、开发、测试、打包、安装、验收和维护。
2. **Workflow Definition / Recipe 生命周期**：一份工作流定义如何被 AI 生成或人工编写、审阅、纠错、验证、测试、冻结版本、发布、安装、更新和停用。
3. **Runtime Execution 生命周期**：用户实际运行工作流时，原始对话、工作流定义、可信授权、独立子任务、结果传递、暂停恢复和最终交付如何发生。

前两项属于不同层次的开发生命周期；第三项是实际运行过程。

不要把三者拼成一条流程图。

## 二、重要执行上下文

本地 Codex 已收到 Portable Workflow A1.2 提示词，正在进行本地工作流内核、YAML 定义和 Fake WebFlow 交接模拟。

**A1.2 当前结果尚未在本对话取得真实证据。** 不得宣称其已完成或通过。可以将它作为正在进行的基础验证轨道，但本轮重点是恢复和完善产品/运行架构，不依赖猜测 A1.2 的结果。

已经保存的基础决策：

- **projects/webflow/docs/core-runtime/PORTABLE-WORKFLOW-DECISIONS.zh-CN.md**
- **projects/webflow/docs/product-contract.zh-CN.md** 中的 Portable Workflow 基础决策章节

先读取这两份文件。它们记录的是已确认基础决策与未决边界，不是完整流程，也不是最终 PRD。

## 三、必须读取的仓库资料

通过 GitHub 连接读取 shopable-ai/opendesk-browser 当前 main，首先记录真实 HEAD。

至少读取：

1. **projects/webflow/AGENTS.md**
2. **projects/webflow/README.md**
3. **projects/webflow/docs/product-contract.zh-CN.md**
4. **projects/webflow/docs/execution-plan.zh-CN.md**
5. **projects/webflow/docs/PRD.zh-CN.md**
6. **projects/webflow/docs/multi-conversation-github-r2.zh-CN.md**
7. **projects/webflow/docs/core-runtime/PORTABLE-WORKFLOW-DECISIONS.zh-CN.md**
8. **projects/webflow/docs/core-runtime/BUSINESS-SOURCE-ARCHITECTURE.zh-CN.md**
9. **projects/webflow/docs/core-runtime/CORE-RUNTIME-DESIGN.zh-CN.md**
10. **task-packs/chatgpt.conversation.create/README.md**
11. **task-packs/chatgpt.conversation.create/contracts/result-v2.js**
12. **task-packs/chatgpt.conversation.create/contracts/installed-result.js**

还需要通过仓库搜索，核实以下历史运行相关文件当前是否存在、是否仍被调用、是否已迁移或退役：

- md-run-contract.js
- md-run-ledger.js
- md-workflow-engine.js
- serial-two-step-run.js
- md-native-artifacts.js
- chat-handoff-contract.js
- chat-handoff-receipt.js
- chatgpt-b-prepare-stage.js
- chatgpt-result-adapter-v0.3.js
- 其他与 Markdown 多任务、A/B 对话接续、工作流状态、持久化和恢复相关的源码与测试。

路径仅作为检索线索，不得假定这些文件仍然存在或仍然有效。

读取代码时区分：
- 当前 main 中真实存在的源码。
- 已提交但未接入的代码。
- 历史实现或已退役代码。
- 文档设计。
- Mock/离线测试。
- 真实 Chrome/官网验收证据。

不得仅凭文档中的历史 PASS 推断当前 main 仍通过。

## 四、必须恢复的既有 Runtime 设计

之前多个对话已经推理过运行流程。本轮必须先恢复，再判断哪些仍然有效。

### 4.1 Markdown 驱动的 T01 → T02 两任务接续

历史设计包括：

1. 从 Markdown 读取总目标和有序任务 T01、T02。
2. T01 在一个独立普通 ChatGPT 对话中执行。
3. 对 T01 的结果进行独立验收。
4. 保存成果并重新读回。
5. T02 必须消费 T01 已验证、已保存、已读回的完整成果。
6. T02 在另一个独立 ChatGPT 对话中执行。
7. 任务中断、刷新或恢复时沿原运行身份继续，不重复发送。

需要查明：相关定义、解析器、运行账本、结果保存和 UI 是否仍存在，实际接线到哪一层，哪些仅是历史 Demo。

### 4.2 A → 唯一 B → 原 A 的 R3 两阶段接续

历史产品合同 R3 定义：

1. 原始 ChatGPT 对话 A 发起任务。
2. 创建唯一独立对话 B，先 PREPARE 未发送草稿。
3. 可信界面冻结原 B、原 Run、草稿、安装和账号身份。
4. 独立 APPROVE_SEND。
5. 在同一个 retained B 上 borrowed SUBMIT_ONCE。
6. 观察完整助手回复和真实 /c/ 链接。
7. 对原 A 执行 DELIVER_ONCE。
8. 不创建 B2，不重复提交，不在 ACK/副作用 UNKNOWN 时盲目继续。

需要查明：这一流程哪些已实现、哪些未接线、哪些被后续合同调整。

### 4.3 当前较新的 R12.1 合同

当前产品合同还记录：

- A 以自然语言提出任务。
- 可信侧栏审阅候选、来源、固定 Task 版本、发送和回填模式。
- B 可以只准备草稿，也可以独立执行。
- none、draft、send 是不同的交付模式。
- B 的完整结果进入原 Durable Result。
- A 收到结果后，如果要继续分派，后续候选需要独立身份和可信审阅，并受同一工作流持久预算控制。
- R12.1 文档状态为 NOT_ACCEPTED；部分装机、真实结果取回、撤权和恢复验收仍有缺口。

**重要：** R3 与 R12.1 不能直接拼接。必须比较版本、目标、发送阶段、回传阶段和证据，明确当前有效合同及未决差异。

### 4.4 Multi-conversation R2 架构决策

已有设计明确：

- Web Flow 只做薄编排与可信适配。
- 不新增第二套 Runner、Authority、Host、Controller、Installer、Task 数据库。
- 业务动作由原 Task/Authority → RunHost → Controller → Durable Result 执行。
- operationKey 绑定 workflow/step/attempt/目标身份/内容 hash。
- 动作前持久记录意图并复核身份、授权、安装、停止和预算。
- 结果持久化、结果验证、交付意图、交付确认和 AI 回复完成是不同事实。
- UNKNOWN 只读对账，不盲目重试。
- 人工草稿、IME、附件和其他写入者优先，必要时 WAIT_INPUT_CLEAR。
- 初期并发范围和原子锁能力必须以真实证据为准。

这些属于既有架构约束，不是本轮重新发明的功能。

## 五、先统一术语，避免概念混用

至少区分：

| 概念 | 含义 |
|---|---|
| Web Flow Product | 浏览器扩展产品本身 |
| Workflow Definition | 可读、可审阅的工作流源定义 |
| Workflow Recipe | 可复用、可版本化的工作流配方；是否需要独立资产生命周期待推导 |
| Workflow Run | 一次工作流运行实例 |
| Workflow Step / workflowTaskId | 工作流内部步骤 |
| Controller Task / taskId | 现有已安装的原子业务 Task |
| Executor | 执行当前工作流步骤的环境适配器 |
| Conversation A | 原始用户对话和工作流入口 |
| Child Conversation B/C | 独立执行对话，是否每步都创建新对话待推导 |
| Request / Run / Result | 现有 Web Flow/Controller 可信执行身份 |

不要将 Workflow Recipe、Task Package、Workflow Run、ChatGPT Conversation 统称为“脚本”或“任务”。

## 六、必须回答的核心研究问题

### A. Runtime Execution：先恢复真实运行流程

1. 原始对话 A 在运行时究竟负责什么：提出目标、生成工作流、选择 Recipe、批准、决定后续步骤，还是多个角色兼有？
2. 工作流定义由 A 动态生成，还是从已审阅/已安装的固定 Recipe 选择？是否需要混合模式？
3. A 的自然语言如何变成一个可审阅的工作流候选？现有 V1/V2 单任务协议能负责哪些部分，不能负责哪些部分？
4. 工作流级身份、子步骤身份、candidateId、requestId、runId、resultId、conversationId 怎样关联？
5. 每个工作流步骤是否必然对应一个新的独立 ChatGPT 对话？
6. 哪些场景使用 A→B→A，哪些场景使用 A→B→C→A，哪些场景需要同一个 B 的 PREPARE/SUBMIT 两阶段？
7. T01 的完整结果经过什么验证后，才允许交给 T02？
8. 子任务结果是自动传给下一个固定步骤，还是先回到 A，由 A 决定继续、暂停、结束或提出新任务？
9. 最终结果由谁汇总、谁确认、通过什么既有交付模式返回原 A？
10. 结果已持久化但未交付、交付 ACK UNKNOWN、原 A 已关闭、Worker 重启时怎样恢复？
11. 现有 R12.1 对“后续候选需独立审阅”的要求，与“一次批准固定工作流后自动执行后续步骤”的设想是否冲突？若冲突，允许哪些有限模式？
12. 哪些运行能力已由当前源码和真实测试证明，哪些仍只是设计或 Mock？

### B. Workflow Definition / Recipe：工作流如何被创建和维护

独立研究：

1. 工作流是用户每次临时生成，还是可以保存为可复用 Recipe？
2. YAML 是唯一源定义吗？如何进行 Schema 校验、语义校验、人工审阅和错误纠正？
3. 人工修改 YAML 后，旧审核、旧授权和旧运行版本怎样失效？
4. 如何冻结版本和语义 Hash？
5. Recipe 是否需要独立的目录、版本、发布、安装、启用、停用、更新和卸载？
6. Recipe 如何引用现有 Task ID、版本、Manifest/Content Hash 和输入输出 Schema？
7. AI 动态生成的任务能否直接执行？哪些必须映射到受审固定 Task？
8. 如何防止 YAML 变成任意代码执行入口？
9. 工作流定义是否需要开发环境、测试环境和正式可用版本的区分？
10. 工作流模板与某一次运行的状态数据如何分离？

必须区分 Workflow Recipe 生命周期与现有 Controller Task Package 生命周期，不重复开发 Task Installer。

### C. Web Flow Product Development：扩展功能怎样开发

单独推导 Web Flow 作为软件产品的开发过程：

- 需求与历史合同恢复。
- 产品范围与非目标。
- 源码架构审计。
- 公开 SDK/可信接口缺口。
- 架构和协议设计。
- 最小实现。
- Node/组件/打包测试。
- Chrome/Native 实测。
- 真实业务验收。
- 发布、版本维护和回滚。

明确 A1.2 本地 Portable Core Demo 在这个开发流程中的位置；它不是用户 Runtime 流程，也不等于 Web Flow 正式功能完成。

### D. 三种生命周期之间的关系

解释：

- Web Flow 产品开发如何提供 Runtime 能力。
- Workflow Recipe 如何被创建、版本化和交给 Runtime。
- Runtime 如何执行一个 Recipe，并将证据反馈给产品和 Recipe 维护过程。

分别绘制三张图，禁止合并为一张“用户完整流程”。

## 七、架构路线比较

至少比较：

1. 临时 AI 生成工作流定义 + 受限执行。
2. 版本固定的 Workflow Recipe + 现有 Task。
3. 混合模式：已审阅 Recipe + 有界动态参数/步骤建议。

另外比较：
- Local Runner 与 Fake WebFlow Executor。
- 自研最小 Runner 与 LangGraph.js。
- LangChain.js、Langflow、Temporal、Inngest 的真实适用边界。

评分应说明权重和证据，不为达到 95 分人为抬分。

重点判断：
- 人工审阅与纠错体验。
- 工作流可读性和可维护性。
- 跨环境兼容性。
- 运行可靠性。
- 安全和授权。
- 与现有 Web Flow 复用程度。
- 引入框架后的维护成本。
- 长期扩展上限。

## 八、必须识别并纠正的前序错误

1. 把开发流程和运行流程画成一条“用户完整流程”。
2. 把 Web Flow 软件开发、Workflow Recipe 开发和 Workflow Runtime 混为一谈。
3. 把 YAML 临时文件直接等同于已安装固定脚本。
4. 把现有 V2 单任务协议当作完整 Workflow Specification。
5. 假定整个工作流一次批准后所有后续任务自然获得执行权。
6. 未核对 R3、R12.1、Markdown T01/T02 历史合同就拼接流程。
7. 将 Mock Request/Run/Result/Conversation 当成真实执行。
8. 在 Web Flow 中重复建设已有 Controller、Authority、RunHost、Installer 或结果数据库。
9. 把 RESULT_PERSISTED、DELIVERED 和 AI_REPLY_COMPLETED 混为一谈。
10. 把 UNKNOWN 当成失败并自动重试。

发现之前结论有误时，明确说明错误原因和修正依据，不要为了维护前文而保留错误。

## 九、最终交付格式

按以下顺序输出：

1. **结论摘要：** 目前真正已经确定什么，哪些流程尚未确定。
2. **术语与边界：** Product Development、Recipe Lifecycle、Runtime Execution。
3. **仓库证据清单：** 文件、源码、提交/版本、状态和缺口。
4. **既有 Runtime 设计恢复：** Markdown T01/T02、R3、R12.1、Multi-conversation R2 的差异对照。
5. **三张独立流程图：** 软件开发、Recipe 生命周期、Runtime 执行。
6. **推荐的 Runtime 模型：** 只在完成证据核对后给出，不得凭空补齐。
7. **推荐的 Recipe 生命周期：** 包含 AI 生成、人工纠错、验证、版本冻结和发布/安装边界。
8. **数据模型和身份关系：** YAML、最小 JSON 交接、父子身份、状态与证据。
9. **方案比较与反方审计：** 逐项给出选择理由和放弃理由。
10. **当前未决问题：** 按对产品正确性的影响排序。
11. **分阶段路线：** A1.2 之后怎样继续，哪些是研究、哪些是开发、哪些是真实验收。
12. **下一步唯一行动：** 明确应该先继续推导什么，不能同时启动所有阶段。

## 十、执行约束

- 本轮是 ChatGPT 网页端研究，不是本地 Codex 工程实施。
- 只读当前仓库，不修改源码和文档。
- 不生成大型工程实施合同。
- 不提前实现新的 Workflow Coordinator。
- 不提前确定一次批准整个工作流。
- 不将历史设计和当前实现混为一谈。
- 不将离线、Mock、Node 测试冒充真实 Chrome/ChatGPT 验收。
- 所有未证实事项明确标记 NOT_TESTED、NOT_IMPLEMENTED、BLOCKED 或 DECISION_REQUIRED。
- 如果当前仓库与历史讨论不一致，优先报告差异并说明证据。
- 不重新讨论已经确认且没有反证的基础决策；重点补齐生命周期和运行流程。

**最终目标：** 得到一套真正分离“软件如何开发、工作流定义如何成为可复用资产、用户如何实际运行工作流”的完整框架，并且与 Web Flow 已有源码、产品合同和历史运行设计兼容。

---

## 十一、重要用户纠正：Runtime 是固定协议触发，不是每步人工审阅

此前研究草案把运行时描述成“AI 生成工作流 → 每次人工审阅 → 执行”。用户已明确纠正：这不是目标体验。

### 11.1 目标运行模型

目标前提是工作流/固定脚本事先已经定义、验证、安装或登记。用户在 ChatGPT 对话中让 AI 执行当前阶段任务；AI 在完整助手回复中输出固定格式的协议数据。浏览器扩展识别到协议后，自动解析并匹配已定义的工作流/脚本，触发下一项独立对话任务。

常规、已在预先授权范围内的步骤，不应要求用户逐个审阅或逐次点击批准。

协议应有稳定、可读的格式，方便用户快速查看、抽查和纠错；但“可见/可读/可审计”不等于“每次都阻塞式审批”。

### 11.2 协议触发与授权必须分开

AI 输出的协议只是触发意图，不是授权凭证。

自动派发必须建立在此前已配置的可信授权和固定执行范围内。扩展仍须验证：
- 来源对话和当前完整助手回复轮次；
- 协议版本和完整性；
- 已定义的 Workflow/Recipe 身份及固定版本；
- 当前步骤身份和参数 Schema；
- 目标 Task/适配器及版本；
- 目标对话/站点范围；
- 授权代次、预算、截止时间、停止和撤权状态；
- operationKey / 防重放与重复事件身份。

超出预先授权范围、未授权、撤权、版本变化、目标不匹配、预算耗尽或策略要求人工确认时，必须阻止自动派发或进入例外审批。

### 11.3 人工审阅的正确位置

请将人工审阅拆为两个阶段：

1. **定义/配置阶段：** AI 生成或修改工作流定义，进行 Schema/语义校验、人工纠错、测试、冻结版本、安装/登记和授权配置。这是工作流资产的准备过程。
2. **常规运行阶段：** AI 输出固定协议后，扩展在有效预授权范围内自动解析和触发。用户可以查看协议和执行状态，但不必逐步批准。
3. **例外阶段：** 定义改变、权限扩大、高风险副作用、无授权、异常或未知状态时，才暂停并要求人工介入。

不得再把定义阶段的人工审阅复制到每一次 Runtime 触发。

### 11.4 必须比较三种 Runtime 机制

A. **AI 协议逐步触发：** 当前 ChatGPT 对话完成一个阶段后输出下一步协议；扩展解析并触发下一项已定义的独立对话任务。后续子对话也可能输出下一步协议。

B. **Runner 按固定 Recipe 推进：** 原始对话输出初始启动协议后，Runner 根据已定义依赖和结果验证自动启动后续步骤，不要求每个子对话重复输出触发协议。

C. **混合模式：** 固定 Recipe 限定步骤、权限和预算；AI 协议在允许的节点提供参数或请求下一步，Runner 验证后自动推进。

比较三者的可控性、灵活度、可读性、结果反馈、恢复、授权和开发成本，推荐最符合用户原始目标的方案。

### 11.5 与现有合同的差异

当前仓库的 webflow.task.intent.v2 是单个固定 Task 的结构化任务意图。其解析通过不等于授权或执行派发。当前 R12.1 还规定后续候选须由可信用户独立审阅。

必须明确说明：目标自动触发体验与当前 R12.1 之间的差异是什么，是否需要新的工作流级持续授权/Recipe 授权模式，以及如何在不修改既有 V2 单任务合同的情况下增加工作流级触发能力。

不得静默覆盖 R12.1，不得假定自动授权已经存在，也不得把协议格式本身当成权限。

### 11.6 研究输出必须修正

- Runtime 流程图必须体现“预先定义/登记的工作流 + AI 固定协议事件 + 扩展自动解析/匹配 + 有效授权范围内自动派发”。
- 把“人工阅读协议”与“人工批准执行”分开。
- 把工作流定义阶段的审阅与常规运行时触发分开。
- 明确正常自动执行路径和例外阻塞路径。
- 说明每一步是由 AI 下一协议触发、Runner 自动推进，还是混合模式。
- 不得再输出“每个运行步骤都必须人工审阅”的默认流程。
- 不得将自动触发设计、Mock 或本地测试描述为当前真实 Web Flow 已经实现。

本轮研究仍须只读仓库，不修改源码或产品合同。以上是需要认真推导的用户目标，不是预先冻结的技术实现。


---

## 十二、最新用户纠正：触发协议必须携带新对话的实际 Prompt

此前“要求启动下一项已定义任务”仍然不够准确。目标运行时动作应明确为**创建一个新的独立 ChatGPT 对话**，并且协议载荷必须包含新对话真正要执行的任务描述/完整 Prompt 和必要参数。

研究时必须回答：

1. 当前对话中的 AI 是否应根据已有上下文和前序结果，动态生成下一对话的完整 Prompt？
2. 固定 Recipe 预先定义的是步骤/能力/约束/输出契约，还是也固定 Prompt 模板？动态 Prompt 如何在模板范围内变化？
3. 协议需要表达哪些语义：workflowId、Recipe 版本、workflowRunId、stepId、触发身份、action=create_conversation、固定 taskId、prompt、parameters、send、returnMode、预期输出约束？
4. prompt 应内嵌在触发协议，还是引用已持久化、可核验的输入产物？什么情况下需要摘要而不是全文？
5. 前序任务结果怎样选择、摘要、引用并注入新对话，如何避免传递不相关或过量内容？
6. 创建新对话、填入 Prompt、逐字读回、单次提交、完整回复、结果持久化与验证，怎样分别记录和恢复？
7. 当前 chatgpt.conversation.create 的 prompt / send 参数如何由现有 V2 单任务合同承载？完整 workflow/recipe/step 父子关联如何在 V2 之外可信保存？
8. 子对话是否也输出下一步创建协议，还是某些固定 Recipe 步骤由 Coordinator 自动推进？比较 AI 逐步触发、Runner 固定推进和混合模式。
9. Prompt 可以动态变化，但如何阻止 Prompt 或参数中的文字扩大已安装 Recipe、Task、权限、目标、预算和动作范围？
10. send:false 草稿准备与 send:true 提交的差异如何与 R3 PREPARE/SUBMIT_ONCE、R12.1 returnMode 合同兼容？不得把不同 Task 版本的行为混为一谈。

示意载荷仅用于讨论，不是正式协议：

- workflow/recipe 身份；
- 当前步骤身份；
- action=create_conversation；
- taskId=chatgpt.conversation.create；
- prompt=本次新对话完整任务描述；
- parameters=本次任务的受限参数；
- send=true/false；
- 与当前固定 Task 版本兼容的结果交付模式。

**关键要求：** 不能只传一个 stepId 或 capability 名称，让扩展猜测新对话该做什么。AI 必须生成本次实际任务内容；扩展只负责按固定定义和授权范围验证、创建、填充、提交和追踪。协议本身不是授权凭证。

本轮研究只读仓库，不冻结最终字段名，不修改 V2，不执行真实网页动作。


### 12.1 必须审计的现有 V2 载荷限制

当前仓库 task-intent-contract.js 的实际限制包括：
- 完整 V2 意图文本最多 4096 字符；
- args 最多 16 个字段；
- args 值只允许字符串、布尔值、有限数字；
- 单个字符串最多 4096 字符；
- 完整 JSON 外层占用总长度预算，实际 prompt 可用空间更少；
- 嵌套 parameters 对象不符合现有 V2 args 合同。

研究必须说明长 Prompt 怎样安全传递：短内容内嵌、受信任持久化内容引用、或由可信适配器从受限结构化参数生成。不得通过扩大 V2、接受任意外部 URL 或直接传嵌套对象绕过现有合同。


---

## 十三、协议审计纠正：必须恢复并复用既有 handoff.v2

**重要纠正：** 不得继续设计新的 webflow.workflow.trigger.v1，也不得默认新增 action、task、parameters、prompt、send、returnMode 等字段。此前这些字段是未经现有协议审计的提案，不是正式决定。

当前仓库已经存在 ChatGPT → ChatGPT 专用协议：

projects/webflow/src/chat-handoff-contract.js

协议名：

opendesk.workflow.handoff.v2

其封闭字段已经定义为：

- protocol
- workflowId
- stepId
- handoffId
- attemptId
- idempotencyKey
- source
- target
- returnTo
- objective
- summary
- inputRefs
- expectedResult
- authorizationRef
- stopConditions
- limits
- createdAt
- expiresAt

目标已有 target.mode=create-new，source/returnTo 绑定 ChatGPT profile、conversation 和 turn；inputRefs 使用 kind/id/sha256；limits 约束 maxSteps、maxHandoffs、maxNewConversations 和 deadlineAt。

必须同时核对：
- projects/webflow/tests/chat-handoff-contract.test.mjs
- projects/webflow/trusted/chat-handoff-receipt.js
- projects/webflow/trusted/serial-two-step-run.js
- projects/webflow/tests/serial-two-step-run.test.mjs
- projects/webflow/src/md-run-contract.js
- projects/webflow/trusted/md-run-ledger.js
- projects/webflow/docs/multi-conversation-github-r2.zh-CN.md
- projects/webflow/docs/product-contract.zh-CN.md
- projects/webflow/docs/execution-plan.zh-CN.md

### 13.1 必须区分的既有合同

1. opendesk.workflow.handoff.v2：ChatGPT → ChatGPT handoff 数据合同，已存在。
2. webflow.task.intent.v2：单个固定 Task 候选合同，外层是 protocol/candidateId/taskId/args/returnMode；实际 ChatGPT Task 使用 taskId=chatgpt.conversation.create，参数 args.prompt、args.send。
3. opendesk.workflow.handoff.v1：ChatGPT Web → Codex Local 合同，target 严格 codex-local，不得扩展成 ChatGPT→ChatGPT。
4. serial-two-step-run.js：可信两步事务协调器接口，包含 workflowId/operationKey/deliveryKey/authorizationRef 和 dispatchB/readB/prepareA/deliverA/readA。这些内部运行身份不能不加区分地塞入 AI 输出协议。
5. md-run-contract.js / md-run-ledger.js：已有 Markdown T01/T02 工作流运行合同和状态账本，不得忽略后重新造一套。

### 13.2 Prompt 的既有边界

handoff.v2 当前字段中没有独立 prompt、send 或 returnMode。它已有 objective、summary、inputRefs 和 expectedResult。现有 chat-handoff-receipt.js 会核验固定 Task 请求的 args.prompt，并用可信 expectedPromptSha256 绑定实际 Prompt。

因此研究必须先查明已有受信适配层怎样把 handoff.v2 的 objective/summary/inputRefs 转成 chatgpt.conversation.create 的实际 prompt；若尚未接线，报告具体缺口。不得给 handoff.v2 添加新 prompt 字段来绕过审计，也不得将 objective 简单视为完整 prompt。

### 13.3 workflowId 是否正确

workflowId 和 stepId 已明确存在于 handoff.v2 的源码与测试中，不是这轮新发明的字段。它们只在该合同及相应可信运行关联中使用；不能因此把它们添加到 webflow.task.intent.v2 的五字段外层。

handoff.v2 的 parser 是 data-only，解析不授予权限或派发。chat-handoff-receipt.js 是只读 B 结果验收，不派发、不回传 A、不重试。serial-two-step-run.js 的回调是否连接生产网页链路，必须按当前执行计划和真实 E2E 证据判断。

### 13.4 本轮研究要求

- 不重新设计 handoff schema。
- 不重新命名已有字段。
- 不发明第二套 workflowId/stepId/operationKey/deliveryKey。
- 先绘制 handoff.v2 → 可信适配 → task-intent.v2 → chatgpt.conversation.create → B Result → 原 A delivery 的既有合同关系。
- 标出已实现 parser、receipt、ledger、coordinator、实际 dispatch 和 delivery 的不同证据状态。
- 只提出已有合同无法表达的最小缺口，并说明是否需要版本化变更。
- 对 A1.2 Fake WebFlow Executor，检查是否可以直接复用现有合同和测试夹具；若它已经新造字段，报告差异，不把重复设计升级为正式标准。

**最终原则：不要为了让新方案看起来完整而重新发明已经存在的协议。先恢复、复用、接通和验收既有设计。**


### 13.5 身份字段由谁填写

此前 A→B handoff 的既有约定明确 workflowId、stepId、source、target 由可信 Host 填充/绑定，不让 AI 自行编造。研究必须恢复其原始生产者和可信绑定点；不得让模型自由生成 workflowId、stepId、profileId、conversationId、turnId、target 或 authorizationRef。objective、summary 和任务材料属于内容层；身份、来源、目标、授权、幂等键的生产责任按既有 Host/owner 合同核对，不得重新分配。


---

## 十四、研究任务纠偏：不要再设计协议，解决既有协议的多对话接续

本研究此前过度关注新协议字段和通用生命周期，偏离了用户真实需求。现在不再要求设计新 trigger schema，也不再把 handoff.v2 当作 AI 执行命令。

### 14.1 目标产品能力

ChatGPT 当前对话中的 AI 在需要委派时输出既有 opendesk-task 代码块，采用 webflow.task.intent.v2。Web Flow 自动解析、匹配已安装 Task，并调用 chatgpt.conversation.create 创建独立对话；新对话的完整任务说明通过 args.prompt 传入，args.send 控制是否提交。子对话可以再次输出相同协议，触发下一次委派。Web Flow 必须把多次委派关联到同一个有界工作流，最终结果可沿可信父子关系返回根对话。

### 14.2 不得更改的协议

V2 五字段约定：
- protocol = webflow.task.intent.v2
- candidateId = 每次全新 wf- + UUID
- taskId = chatgpt.conversation.create
- args = 仅 prompt、严格布尔 send
- returnMode = none / draft / send

args.send 是新对话 B 是否发送；returnMode 是结果是否回当前来源对话。不得混淆。

旧的独立 webflow.conversation.create.v1 / opendesk-conversation 已被后续统一 Task 方案取代，不得复活。

### 14.3 handoff.v2 的正确位置

opendesk.workflow.handoff.v2 是 ChatGPT→ChatGPT 的交接数据合同，不是实际 task dispatch command。它已有 workflowId/stepId/handoffId/attemptId/idempotencyKey/source/target/returnTo/objective/summary/inputRefs/expectedResult/authorizationRef/stopConditions/limits/time 等字段。它不含 prompt/send/returnMode，不派发 Task。先核对现有可信生产者和消费者；不得添加新字段。

workflowId、stepId、handoffId、attemptId、operationKey、deliveryKey 由可信 Host/协调状态生成或绑定，不由 AI 放进 task.intent.v2。AI 每次只生成已有合同要求的 candidateId 和任务内容。

### 14.4 必须解决的工程问题

1. 当前 task.intent.v2 候选如何绑定来源 conversationId/turnId？
2. 第一次候选如何建立可信内部 workflow run；后续 B/C 输出相同 V2 时，如何根据已验证 conversationId 找回同一 workflow context？
3. 如何把每次 candidateId、requestId、runId、resultId、conversationId 关联为父子任务链？
4. 当前 chatgpt.conversation.create Task 如何原样接收 args.prompt/send，并验证实际 Prompt SHA？
5. returnMode 如何作用于当前来源对话；多层接续时如何沿父子链将最终结果送回根 A？
6. 如何在不改变 task.intent.v2 的前提下，支持多个子对话连续委派？
7. 当前 handoff.v2 的 maxSteps=2/maxHandoffs=1/maxNewConversations=1，以及 serial-two-step-run 的单 B→A 范围，哪些可复用、哪些是明确扩展缺口？
8. 持续授权/预算如何在可信 Host 中限制自动触发，而不要求每个正常步骤重复审批？
9. UNKNOWN、重复候选、Worker 重启、来源对话切换、停止和撤权如何沿原身份恢复？
10. A1.2 的 Fake WebFlow Executor 是否模拟了真实 V2 候选；如没有，最小修改是什么？

### 14.5 研究输出必须给出解决方案

不要再输出泛化的三生命周期长篇介绍作为主要结果。请输出：

1. 用户真实目标的精确一句话定义。
2. 现有协议职责图：opendesk-task / task.intent.v2、handoff.v2、固定 Task、Host 内部工作流状态。
3. 精确字段归属表：AI 提供、Host 生成、Task 返回。
4. A→B→C→…→A 的运行时序图。
5. 已有代码可直接复用的部分。
6. 支持多对话连续接力所缺的最小内部能力。
7. A1.2 应如何模拟真实协议的验收矩阵。
8. 唯一推荐的最小方案，以及明确不做的事项。
9. 下一步只执行一项具体工作。

评分必须根据证据，不得为了达到 95 分抬高。只读仓库，不修改代码，不新建协议，不重复开发 Runner/Authority/Installer/Task 数据库。
