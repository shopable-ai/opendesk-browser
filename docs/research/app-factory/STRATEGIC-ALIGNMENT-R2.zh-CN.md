# OpenDesk App Opportunity & Factory R2 · 跨研究战略对齐与决策基线

> 更新日期：2026-12-13  
> 任务：OD-APP-OPPORTUNITY-FACTORY-R2  
> 核对基线：main@fdb575254043e1281ee84ef0c9f304358668ac33  
> 文档性质：跨研究结论对齐、权威边界与交接规则；**不是新的产品机会账本、商业实验账本、产品路线图或开发授权。**

## 一、核心结论

OpenDesk App Factory 不是“批量生成浏览器扩展”的独立目标，而是一套跨越产品发现、研发、验证和商业化的生产机制：

- **U1 平台基础设施**提供经过验证的 SDK、Host、权限、安全、构建、更新和运行能力。
- **U2 应用产品**把具体用户任务转化为扩展、Mini App、Workflow、垂直工具或 SaaS。
- **U3 流量与商业化**负责发现、获客、分发、交叉推荐和交易。
- **U4 服务与企业**通过有预算的项目、自动化实施、集成和维护获取真实需求及现金流。

App Factory 是连接四个宇宙的横向生产机制，主要支持 U2，复用 U1，从 U4 获得付费需求信号，并在产品成熟后借助 U3 扩大分发。**它不是第五个产品宇宙，也不是先建设一个通用“300 App 生成器”。**

权威战略：[四大产品发展宇宙 R1](../../product/browser-extension-ecosystem/product-universes-strategy-r1.zh-CN.md)。

## 二、必须区分两种优先级：商业现金流与产品实验

### 2.1 商业战略顺序

Growth Intelligence R2.4 的战略顺序为：

1. **P0 / U4：** 找到正在为明确问题付钱的买方，优先准备 Browser Workflow Pilot、MV3 Reliability 等有边界的企业服务。
2. **P1 / U2：** 从多个买方重复采购、重复使用的任务中筛选产品；先服务交付，再判断是否产品化。
3. **P2 / U3：** 先有真实用户和可验证的分发效果，再做应用推荐、联盟、赞助或广告；不先建设完整广告网络。
4. **P3 / U1：** 用同一任务对照传统开发、一般 AI 辅助和 OpenDesk + AI，测量全生命周期成本与质量，不以代码生成速度作销售承诺。

来源：[Commercial North Star R2.4](../market-intelligence/growth-intelligence/COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md)。

### 2.2 R2 的 U2 产品使用实验

R2 决策报告建议先对以下三个现有产品/能力开展短周期用户实验：

- OPP-022 网页剪藏；
- OPP-024 TabDepot / 标签收纳恢复；
- AF-AI-PROMPT / Prompt Shortcuts。

这三项是**产品使用与复用验证**，不等于它们取代 U4 成为整体现金流战略第一，也不意味着同时启动三个新产品开发。R2 的其余候选仍有各自门槛：AF-WORKFLOW 只做授权企业试点；OPP-028 只考虑明确垂直监控；OPP-083 在取得合法脱敏数据和买方前暂缓编码。

因此，后续报告必须把“U4 商业买方研究”和“U2 现有产品 7 天使用实验”分成两条轨道，分别记录目标、授权、指标和结果，不能用一个排名混为一谈。

## 三、R1 到 R2：哪些结论已更新

| R1 原结论/产物 | R2 当前处理 |
|---|---|
| 134 条候选、76 个初步产品族、16 个能力组 | 保留为派生机会库基线；不是 134 个产品或 76 个已验证独立市场 |
| R1 Top20 / Top30 队列 | 仅为历史研究顺序，不是正式市场排名或开发批准 |
| R1 首批 10 个候选 | 由 R2 的六项重点决策和三个短周期产品实验取代；其余仍可保留为研究候选 |
| R1 成本区间与 10/50/100/300 情景 | 以 [COST-MODEL-R2](COST-MODEL-R2.zh-CN.md) 为当前规划模型；仍然是估算，不是实测 |
| R1 八维自评 78.5/100 | 只保留历史记录；R2 为 NOT SCORED / NOT CLOSED，不人为调分 |
| R1 市场情报 9 条关联 | 市场输入现有 17 条；需要区分原来已持久化的关联与后来新增的精确 ID 匹配 |

R2 当前产品组合裁决见 [R2 决策报告](R2-DECISION-REPORT.zh-CN.md) 和 [R2 商业验证计划](COMMERCIAL-VALIDATION-R2.zh-CN.md)。

## 四、机会库、市场情报与实验账本的权威边界

### 4.1 唯一权威账本

- 产品机会唯一 ID 与历史状态：[opportunity-register.json](../../product/browser-extension-ecosystem/opportunity-register.json)。
- 商业实验唯一记录：[commercial-experiments.json](../../product/browser-extension-ecosystem/commercial-experiments.json)。
- App Factory 的 [app-opportunities.json](app-opportunities.json) 是派生研究视图，不是第二份 canonical register。
- Market Intelligence 的 [opportunities.json](../market-intelligence/opportunities.json) 是外部证据输入，不自动批准新机会或实验。
- 具体产品的真实实施、版本、测试和验收归对应 projects/<id>/ 文档。

当前 canonical 基线仍为 84 个 OPP、8 个 EXP。AF-* 是派生候选 ID；MI-CAND-* 是待审核候选 ID。未经原账本 owner 确认，不得把它们改成新的正式 OPP/EXP，也不得按相似名称模糊合并。

### 4.2 2026-12-13 市场关联核对

当前 Market Intelligence 输入有 17 条记录。对照 App Factory 的 134 条派生机会：

- 11 条具有精确 ID 重合（10 个 OPP ID + MI-CAND-audio-tab-control）。
- App Factory JSON 中目前只持久化了 9 条 marketIntelligenceId 关联。
- OPP-028、OPP-059 是另外两个精确 ID 重合，但尚未持久化为关联字段；后续应补齐并记录来源版本。
- 其余 MI-CAND 仍须经 owner 审核，不自动新建正式机会。

这不是模糊匹配任务。更新时必须保留输入文件 commit、观察日期、来源和证据口径；竞品商店展示用户数不等于 MAU、付费用户或 OpenDesk 可获得用户。

Market Intelligence R1-D 的完整排行榜数据管线仍有未完成项；17 条机会证据不代表全市场排名、完整竞品样本或真实收入。继续执行前读取 [Market Intelligence RESEARCH-STATE](../market-intelligence/RESEARCH-STATE.zh-CN.md)，不要重复已经完成的数据源基础研究，也不要把未取得的数据称为已入库。

## 五、商业实验决策存在一个需要 owner 裁决的状态差异

目前可见的正式记录存在两种口径：

- opportunity-register.json.currentCommercialDecision.activeResearchExperiments 列出 EXP-005 与 EXP-007。
- commercial-experiments.json 中 EXP-001、EXP-003、EXP-005、EXP-007 的 priority 字段均为 NOW，但这些实验的 stage 仍为 PROPOSED，安全、需求、真实产品、付款和经济性门槛均未通过。
- Growth Intelligence R2.4 将 U4 的真实买方需求列为 P0；R2 报告也将 AF-WORKFLOW 列为有条件的企业试点。

**不得把 R2.4 的 U4 战略优先级，自动解释为 EXP-001 已获准启动；也不得仅凭某条记录的 priority=NOW 就声称实验已经开始。** 后续 owner 应明确：Browser Workflow Pilot 对应哪个 canonical OPP/EXP、是否需要更新 activeResearchExperiments、授权边界和启动门槛。裁决前保持原账本不变。

另一个明确边界：EXP-002 / Page QA 的商业状态为 ARCHIVED_STOP。历史研究排名或旧 Page QA 设计不能重新激活它。

## 六、重点产品的归属和边界

| 机会 | 现有 owner / 定位 | 继续验证的重点 | 不应做的事 |
|---|---|---|---|
| OPP-022 网页剪藏 | projects/web-markdown-clipper/ | 来源/时间/引用、图片离线完整、去重、Markdown 互操作 | 不做另一个通用 AI 笔记平台 |
| OPP-024 标签收纳 | 当前产品 owner 为 projects/tab-depot/；旧 projects/tab-shelf/ 是研究基线 | 本地优先、保存成功后才关闭、可撤销、准确恢复顺序/窗口/标签组 | 不把目录收纳本身当壁垒；首期不扩 AI、账号、云同步、团队、知识库和复杂时间线 |
| AF-AI-PROMPT | projects/prompt-shortcuts/ | AI 工作流内快捷调用、用户自定义动作、重复使用 | Text Blaze 的价格只是邻近片段工具付费信号，不证明 AI Prompt 专用市场 |
| AF-WORKFLOW | projects/webflow/ | 预算买家、审批、审计、停止、回滚、真实结果回执 | 不做无边界自动化；未授权不接触客户或生产数据 |
| OPP-028 网页监控 | 现有机会，不默认新建通用监控产品 | 价格、库存、供应商等窄任务；低误报、可导出 | 不与 Distill/Visualping 做通用功能堆叠 |
| OPP-083 数据对账 | 机会候选，先不编码 | 3 组合法脱敏 CSV、2 名卖家/会计访谈、一个真实付费试点 | 没有合法样本和明确买方，不开发通用 CSV 对账器 |

TabDepot 的市场研究还指出：OneTab、Session Buddy 等已覆盖大量通用标签收纳功能；其研究评分 88/100，尚缺代表性访谈、完整评价样本、竞品安装任务、活跃使用与付费证据。真实浏览器测试仍须按当前项目报告核对，不能把静态 18/18 或预览测试提升为原生 PASS。来源：[TabDepot 市场研究](../tab-depot-market-intelligence/README.zh-CN.md) 与 [当前产品 README](../../../projects/tab-depot/README.zh-CN.md)。

AI Business Intelligence 研究是跨产品商业证据库，不是新的 AI 客服应用 owner。Browser 当前产品归属仍是 projects/ai-knowledge-answers/；其 R1.1 手动问答审核、编辑、复制链尚未闭合，商业付费试点明确 DEFERRED。不得另建 AI Reply / AI Business Intelligence 产品或自动开始客户联系、收款。来源：[AI Business Intelligence NEXT-ACTIONS](../ai-business-intelligence/NEXT-ACTIONS.zh-CN.md) 与 [AI Knowledge Answers README](../../../projects/ai-knowledge-answers/README.zh-CN.md)。

## 七、公共能力与 App Factory 的投资纪律

1. 继续复用现有 SDK、Host、Shared UI、AI Provider、安装器、Skill、Workflow 和原项目目录；不新建第二套 Runtime、Host、Runner、Installer 或通用构建系统。
2. 先修两个真实消费者共同受阻的具体问题，再决定是否提升为公共能力。两个消费者都存在源码接线，不代表问题已在两者中复现。
3. 站点级授权/撤权/SPA 清理优先在 Clipper 与 Page Modifier 的具体失败场景验证；标签保存、读回、CAS、容量优先在 TabDepot 与 Bookmark Manager 实测。
4. Web Flow 与 AI Send Queue 只对共同、可复现的任务身份、暂停/取消、unknown 防重放缺口做最小修复。
5. 独立扩展最小权限构建尚未证明有两个真实独立发行产品；账号同步、遥测、远程代码分发也不默认已具备或应优先建设。
6. 通用能力新增须按现有 SDK Gap Gate 提供真实消费者、复现失败、公开接口缺口、权限和生命周期影响；不为“工厂完整性”提前重构。

## 八、研发成本与证据规则

当前 [COST-MODEL-R2](COST-MODEL-R2.zh-CN.md) 是最新规划模型：简单 2–5、中等 5–12、跨站 12–30+、云服务 20–60+ 工程日；按 45%/35%/15%/5% 组合估算，首版约 9.7 日、稳定化约 6.1 日/应用。10/50/100/300 全部持续活跃时，每月维护约 6/30/60/180 工程日。

**这些均为情景估算，不是实测工时或人员承诺。** 实际人工/AI 工时、返工、测试、上线等待、维护和支持费用缺少凭证时保持 UNKNOWN/null。R3 至少恢复简单、中等、跨站、云服务四类样本的真实完整周期，并补一个维护周期。

证据层级继续分开：目录/文件存在、源码接线、定向自动化、真实 Chrome/Edge 操作、商店发布、真实用户/付款是不同事实。R1 78.5/100 是历史自评；R2 当前 NOT SCORED / NOT CLOSED。没有独立评审与实际用户/成本/运行证据，不得宣称 95 分或研究完成。

## 九、R3 新对话的读取顺序与边界

先读：

1. 本文件；
2. [R2 RESEARCH-STATE](RESEARCH-STATE.zh-CN.md)；
3. [R2 决策报告](R2-DECISION-REPORT.zh-CN.md)；
4. [R2 商业验证](COMMERCIAL-VALIDATION-R2.zh-CN.md)；
5. [R2 成本模型](COST-MODEL-R2.zh-CN.md)；
6. [R2 分发治理](DISTRIBUTION-GOVERNANCE-R2.zh-CN.md)；
7. [四大产品宇宙](../../product/browser-extension-ecosystem/product-universes-strategy-r1.zh-CN.md) 与 [Growth Intelligence R2.4](../market-intelligence/growth-intelligence/COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md)；
8. 原 OPP/EXP 账本、Market Intelligence 状态、TabDepot 与 AI Knowledge Answers 当前产品 owner 文档。

R3 先完成三个 7 天产品使用实验和四类成本样本；U4 买方研究可并行准备证据，但外联、投递、收款、付费服务、广告投放或生产自动化均须遵守原授权边界。不得重复建机会库、实验账本、产品分类、Skill、Runtime 或构建系统；不得把历史队列当作开发批准。
