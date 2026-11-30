# OpenDesk AI Business Intelligence R1

**任务：`OD-AI-BUSINESS-INTELLIGENCE-R1` · 2026-11-30（Asia/Shanghai）**

## 当前研发接续（2026-11-30 用户纠偏）

本目录是跨产品研究证据库，不是扩展、没有独立业务逻辑和安装身份。原始 CSV/JSON、来源、财务模型及历史提示词不移动、不重复复制。Browser 产品研发回归唯一已有 [AI 知识问答 / AI 客服](../../../projects/ai-knowledge-answers/README.zh-CN.md)，产品需求、实现差距、验收与下一条实际操作见 [REQUIREMENTS.zh-CN.md](../../../projects/ai-knowledge-answers/REQUIREMENTS.zh-CN.md)。Desktop 保留已有客服 owner 与路线。

当前执行顺序以产品核心路径为先：`OD-AI-KNOWLEDGE-ANSWERS-PRODUCT-EVOLUTION-R1.1-MANUAL-REPLY`（在真实现有入口验证手动问答、审核编辑、复制；只修已确认缺口）。下文 R2 付费方案及完整提示词为保留的后续商业实验，状态 DEFERRED，非本轮研发 GOAL；不自动开始客户联系/收款，不新建 AI Reply 或 AI Business Intelligence 产品，不改变原收入/评分口径。待产品核心路径验证后，再根据真实需求与用户决定启动商业试点。

## 原商业实验决定（保留，延期）

**先验证一个AI Reply客服副驾的真实付费闭环。**首轮面向国内中文B2B SaaS小型支持团队，用已有Browser手动知识问答准备有依据、由人审核的草稿。Desktop按真实本地需求选用；知识库先做内部能力，不同时推出九个独立产品。

候选报价为299元/30日：单负责人、单设备、一个产品的5–10个高频中文意图，整库同时≤20条且规范化JSON UTF-8≤8KiB，最多1000次草稿，一次≤2小时导入、月≤30分钟支持。容量、当前包/Provider和真实最小路径必须先验；不承诺整站文档RAG、团队同步或自动发送。5–10意图仍可能超容量，不得删掉政策限定来压缩。

状态：`RESEARCH_DELIVERED / COMMERCIAL_VALIDATION_NOT_STARTED`。代码存在、历史测试和搜索结果均不等于真实客户可交付、实付或续费。所有报价、成本、规模和阶段目标均为待验证假设。

## 统一入口与并行成果

本README是整合索引，保留[先发布的完整中文报告](README.zh-CN.md)及其历史附录。该报告在`13186ef8dc775caed4f0e225b3e28cf972b38e18`写入；本轮追加研究避开其已有文件，未以旧种子覆盖新报告。两份报告共享大量案例，**样本数、深析数和角色数不能相加**。

| 项目 | 本轮可复算主数据与结论 | 保留的并行研究 |
| --- | --- | --- |
| 案例口径 | CSV 63研究对象、60品牌/企业组、24深析；58商业产品/报价对象+5免费/开源/历史/停服参考 | JSON 51产品族、20桌面研究；另有开源/媒体参考 |
| 收入边界 | 19对象有历史绝对金额，A2/B1/C16；Monica另有B级相对增长，Text Blaze为D；42对象无产品量化收入 | 原支付快照、转述及自报逐项保留；不能直接覆盖本CSV的时期/等级 |
| 来源 | 128不同案例URL；56份固定源码资料（52全文+4区间），另补读并行资料及3个语言路由文件 | 固定开源版本、许可证、竞品采购与国内媒体入口 |
| 机会评分 | 9候选×10角色×8维度；TOP3 71.88 / 68.53 / 66.46 | 不同范围的7角色评审与排序原样保留 |
| 研究设计质量 | 3个同模型子代理模拟10角色，五稿快照均分92.3；未达95 | 7角色90.71，不能与92.3平均成“独立专家共识” |
| 报价选择 | 优先验证299元/30日单机软件价值；先过实际交付门槛 | 499元/14日、≤4小时资料整理与验证服务；499元/月另属后续假设 |

如果软件门槛未过或客户主要为整理服务付款，记录原因后整组改用499元服务验证；首批客户只运行一个范围清楚的报价。一次试点费、订金、实施费和持续订阅分别记账。下一轮统一为`OD-AI-BUSINESS-VALIDATION-R2`，目标是同一画像的首批三家非关联实付客户，不重复启动另一项研究或产品。

新增AI Toolbox已由主代理复读TrustMRR连接LemonSqueezy数据和官网；其利润率仍只是卖方自述。Mem停服来自官方公告，未披露财务原因。Jetwriter并行支付页主代理复读失败，CSV仍保留可读创始人HN的C级历史金额，不无依据升A。详见营收审计。

## 阅读路径

| 文件 | 用途 |
| --- | --- |
| [EXECUTIVE-SUMMARY.zh-CN.md](EXECUTIVE-SUMMARY.zh-CN.md) | 结论、TOP3、首选及暂停项 |
| [CASE-STUDIES.csv](CASE-STUDIES.csv) | 63对象、32字段、财务口径/来源/UNKNOWN |
| [CASE-DEEP-DIVES.zh-CN.md](CASE-DEEP-DIVES.zh-CN.md) | 24例MVP、付费价值、获客、风险与复用 |
| [REVENUE-AUDIT.zh-CN.md](REVENUE-AUDIT.zh-CN.md) | A/B/C/D计数、19个历史金额、追加复核 |
| [SOURCE-REGISTER.json](SOURCE-REGISTER.json) | 案例来源、固定源码、读取范围、并行整合 |
| [MARKET-OPPORTUNITIES.zh-CN.md](MARKET-OPPORTUNITIES.zh-CN.md) | 12类工作需求、九候选八维分及TOP3方案 |
| [CAPABILITY-AUDIT.zh-CN.md](CAPABILITY-AUDIT.zh-CN.md) | 两仓27项能力、历史验收、容量与语言路由 |
| [PRODUCT-PORTFOLIO.zh-CN.md](PRODUCT-PORTFOLIO.zh-CN.md) | 六种组织方式、反方及独立知识库条件 |
| [ARCHITECTURE.zh-CN.md](ARCHITECTURE.zh-CN.md) | 六张业务/职责图；共享能力的最小边界 |
| [UNIT-ECONOMICS.zh-CN.md](UNIT-ECONOMICS.zh-CN.md) | 国内/海外成本、首单与稳态、渠道与敏感性 |
| [UNIT-ECONOMICS.xlsx](UNIT-ECONOMICS.xlsx) | 两市场可编辑假设、170公式、盈亏平衡 |
| [PAID-PILOT-PLAN.zh-CN.md](PAID-PILOT-PLAN.zh-CN.md) | 单机方案7/30/90日验证、指标与停止条件 |
| [EXPERT-REVIEW.zh-CN.md](EXPERT-REVIEW.zh-CN.md) | 十角色逐项机会/质量分及修订闭环 |
| [EXPERT-SCORES.json](EXPERT-SCORES.json) | 90组原始分、理由、输入hash和财务复算 |
| [NEXT-ACTIONS.zh-CN.md](NEXT-ACTIONS.zh-CN.md) | 唯一R2目标与完整提示词 |

## 保留的专题与证据

| 文件 | 适用范围 |
| --- | --- |
| [README.zh-CN.md](README.zh-CN.md) | 先发布报告与原种子全文；按本文理解整合后的口径 |
| [CASE-STUDIES.json](CASE-STUDIES.json) / [REVENUE-EVIDENCE.zh-CN.md](REVENUE-EVIDENCE.zh-CN.md) | 并行51产品族的嵌套证据、原始快照和20例评述 |
| [OPEN-SOURCE-REVIEW.zh-CN.md](OPEN-SOURCE-REVIEW.zh-CN.md) | 客服/知识库开源版本、许可及复用限制 |
| [COMPETITOR-MATRIX.zh-CN.md](COMPETITOR-MATRIX.zh-CN.md) | 竞品、付费方、采购与差异化对照 |
| [CAPABILITY-MAPPING.zh-CN.md](CAPABILITY-MAPPING.zh-CN.md) | 并行能力核查；语言路由精确边界以本轮能力审计附录补充 |
| [COMMERCIAL-MODEL.zh-CN.md](COMMERCIAL-MODEL.zh-CN.md) / [MVP-VALIDATION.zh-CN.md](MVP-VALIDATION.zh-CN.md) | 499元服务试点与后续订阅假设，不与299模型混算 |
| [REVIEW-AND-STATE.zh-CN.md](REVIEW-AND-STATE.zh-CN.md) | 并行7角色、90.71分及当时交付范围 |

## 源码事实与交付边界

| 仓库 | 默认分支 | 审计冻结版本 |
| --- | --- | --- |
| [OpenDesk Browser](https://github.com/shopable-ai/opendesk-browser) | main | `20024a17f31843ac41815638dbebec9d71d55626` |
| [OpenDesk Desktop](https://github.com/shopable-ai/opendesk) | master | `bf4f432ee814140cde16ab3960fe8e04d7302b01` |

本轮27能力判定为11已实现未验证、11部分实现、5尚未实现；0项升格本轮原生验收通过。增量补读Browser `5d527a0`的WebFlow1.0.1、Desktop `3de05fc`生态研究及上述并行研究。特定Recipe→已安装Browser Task已有两次受控历史成功；这不替代WebFlow/Codex全链或真实客服商业验收。旧adapter另有状态保真风险，沿原owner处理。

继续引用[market-intelligence](../market-intelligence/)、[app-factory](../app-factory/)与[Desktop PRODUCT-ROADMAP](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/PRODUCT-ROADMAP.md)。不重跑其既有市场采集或复制客服业务。CHANNEL-R4/QUERY-Q1仍沿原owner；Desktop仅补[商业决定索引](https://github.com/shopable-ai/opendesk/blob/master/examples/ai-customer-support/BUSINESS-DECISION-R1.zh-CN.md)。

本轮未改产品代码、配置、版本、依赖或既有路线图；没有访问用户Mac工作区或宣称本地已同步。写入采用默认分支差量提交、expected SHA与非强制快进，保留并行历史；范围见[workstream](../../framework/workstreams/ai-business-intelligence-r1-20261130.md)。源码审计SHA、研究提交SHA与实际安装身份不同，不能互相替代。

## 数据说明

CSV为UTF-8 BOM，32字段；`company_group`是研究去重组，不等于法定主体审查。`source_ids`对应SOURCE-REGISTER；MRR、ARR、月销售、过去12月、首12月、年度财报收入、累计收入分列，未可靠取得写UNKNOWN。日期区分数据所属期与查阅日；安装量、融资与GMV不算收入；收入不算利润。

工作簿经公式复算、空输入负例及四张渲染图检查，170公式、无导出错误单元格；原生Excel/Google Sheets仍NOT_TESTED。模型仅假设比较，不是收入承诺。评审hash只代表当时五稿输入，最终整合没有冒称另获外部认证。
