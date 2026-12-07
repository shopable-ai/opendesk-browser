# Language Study R1 · 首个浏览器场景与验收

工程目录 `projects/language-study/`。产品名 **Language Study · 语言学习**。命名与搜索研究见[原始决策](https://github.com/shopable-ai/ai-life-system/blob/main/20_products/language-learning/NAMING-AND-SEO.md)。仓库目录用于工程定位，商店正式标题、描述、本地化与同名检索在上架前独立验证。

## 首个场景

建议先用**中文界面、英语作为第二语言**的样本，验证用户写英文网页回复时能否保住原意并理解修改。这个语言组合是工程验证候选，正式首发语言仍待样本校准后确定。

用户在网页写好一段简短英文，自行复制到侧栏，点击「检查」。侧栏先标出影响意思的疑点，再给出最小修正及简短理由。用户可接受、编辑、忽略或主动复制修正结果回网页。原文与结果分别保留在当前会话。含义有两种合理解释时展示区别并请用户确认。可接受的语体差异或地区变体标为可选表达。

## 功能与验收

| 功能 | 操作和预期结果 | 验收样本 |
|---|---|---|
| 提交一段文字 | 用户主动粘贴，点击检查。空输入给出提示。编辑输入后，晚到的旧响应不得覆盖新输入 | 粘贴、空输入、发出请求后编辑、超时后显式重试 |
| 保住原意 | 原文可见，修改逐处对照，解释错误及影响。含义不确定则先澄清 | 用否定、数量、人名和时间各准备样本，再覆盖正常地区变体和纯风格建议 |
| 审阅与复制 | 接受、编辑、忽略可分别操作。只复制当前确认文本，复制失败可手动选择文本 | 对照剪贴板结果，忽略后核对原文，模拟复制失败 |
| 数据边界 | 只处理用户提交的文本。拟接入在线模型时，先明确发送内容及接收方。原文默认不跨会话保存 | 观察真实请求体。模型不可用时保留输入并显示原因 |

## 工程可行性

- 首个候选采用 OpenDesk Sidebar Tool。手动粘贴由输入框接收，避免为首个原型申请读取正文或选区的权限。公开 `currentPage.info` 只提供网页标题与 URL，因此「从网页选区一键导入」留待单独核对公开能力及授权方式。[Sidebar Tool API](../../../docs/api/sidebar-tools.zh-CN.md)
- 原型使用固定样本模拟诊断，包括超时、原意不明和地区变体。实际模型接入前核对宿主受控 AI 能力、超时取消与文本传输边界。记录真实能力、权限和复现结果，再确定正式实现。[AI 公开合同](../../../docs/api/sidebar-tools-ai.zh-CN.md)
- 生词库与纠错档案准备持久化时，核对工具存储的配额、数据归属及用户删除方式，再定存储合同。维护词、词组及原句语境。网页选择性替换或释义按已掌握程度调整，生词比例留作研究变量，**30% 尚待验证**。

## 后续功能依据

| 后续功能 | 设计原稿 |
|---|---|
| 网页生词、词组、语境及个人生词库 | [词汇与知识模型](https://github.com/shopable-ai/ai-life-system/blob/main/02_learning/00_project/VOCABULARY-AND-KNOWLEDGE-MODEL.md) |
| 第一语言写作与第二语言习得分开，覆盖拼写、标点、词汇、搭配、语法、语义、逻辑、语用与母语迁移，支持按教育或学习阶段检索 | [错误分类](https://github.com/shopable-ai/ai-life-system/blob/main/02_learning/00_project/LANGUAGE-ERROR-TAXONOMY.md) |
| 优先处理影响沟通的错误，结合严重度、重复频率、场景和学习目标决定反馈 | [错误严重度与优先级](https://github.com/shopable-ai/ai-life-system/blob/main/02_learning/00_project/ERROR-SEVERITY-AND-PRIORITY-MODEL.md) |
| 从多次错误中找个人弱点，安排练习及间隔复习，并以独立表达、延迟记忆和新语境迁移评估 | [个性化反馈](https://github.com/shopable-ai/ai-life-system/blob/main/02_learning/00_project/PERSONALIZED-CORRECTIVE-FEEDBACK.md) · [自适应学习](https://github.com/shopable-ai/ai-life-system/blob/main/02_learning/00_project/ADAPTIVE-LEARNING-ENGINE.md) |
| 选择错误语料时核对许可、适用人群和标签覆盖 | [语料与开放数据](https://github.com/shopable-ai/ai-life-system/blob/main/02_learning/10_research/ERROR-CORPUS-AND-OPEN-DATA-RESEARCH.md) |

## 续接任务

从 [扩展开发工作流](../../../.agents/workflows/extension-creation.md) 的需求与技术校核开始。以上四项验收作为首个原型的完成条件。将已确认的语言样本贯穿「输入 → 诊断 → 对照 → 编辑或忽略 → 复制」，并记录每项实测结果。原型通过后再接真实模型和 Chrome，沿用同一组样本对照。当前已有产品定义与验收草案，交互原型、安装包、模型质量及真实 Chrome 均待验证。专家综合目标 ≥95/100，独立评审时按意义保真、诊断正确、交互可用、数据边界四项等权取平均，出现确定的原意反转或越权传输直接判不通过。
