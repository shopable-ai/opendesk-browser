# OpenDesk Growth Intelligence — R1-E seed (2026-11-30)

状态 PARTIAL / NOT_ACCEPTED。此子目录是原 docs/research/market-intelligence/ 的运营与商业化证据层，不是新扩展、独立应用或另一套 canonical 机会账本。

## 目标
1. 找到 2024—2026 年仍有效的低成本获客方式：商店搜索、SEO、场景内容、达人/联盟、社区、邮件及产品自传播；用真实案例而非平台流量推测。
2. 找到有真实需求、可收费、可低成本开发和维护的扩展产品，分别评估流量价值与利润机会，形成下一轮实际开发排序。OneTab 仅是历史参照。
3. 将公开增长/收入证据、渠道、工具和验证实验持续沉淀，可追溯、可增量、不重复立项。

## 已有基线
先读 ../RESEARCH-STATE.zh-CN.md、../R1-C-OPEN-DATA-AND-HISTORY.zh-CN.md、../DATA-SOURCES.zh-CN.md；复用既有机会记录及 docs/product/browser-extension-ecosystem 的 canonical register（以当前仓库为准）。R1-D 下载/校验/Parquet Top1000 仍待实际完成。本轮核对 Extension Tracker 2026-11-29 发布目录：312469 扩展记录（含非 live）、1223647 历史、707552 变更。文件未下载，不能称已入库；历史从 2026-09-26 起，精确 90 日基期可能缺失。

## 本次新增实质成果
- data/case-evidence.csv：6 个产品的 12 条来源明确的规模/增长/收入/渠道证据。并非 6 个都确认盈利。OneTab WIPO PDF 第2页已查；Immersive Translate/Sider 官网合作条款已查；Pretty Prompt 公司时间线和 Tailscan 访谈已查；Superpower 访谈直接访问受限，仅以索引原文摘录作为自述线索。
- data/tool-register.csv：13 个工具/来源候选，包含权限、许可及验收限制；无安装或生产集成。
- data/channel-register.csv：8 条渠道路线，已验证案例证据与假设严格分离；没有声称真实获客成本或收入贡献。

下一轮逐条补 product_id/store_id、地区、观测日期、来源等级、指标口径、原始链接、独立交叉证据。收入、MRR、利润、GMV、定价、累计下载、商店用户、WAU 不可混用；缺失留空，不以假设补值。查证真实失败案例，避免幸存者偏差。推广及收入信息与现有 OPP 去重后关联，不新增重复账本。

## 下一轮执行
P0：读并审计 Marketing Skills 的 reverse-engineer-marketing / competitor-profiling / customer-research / influencer-marketing / pricing 等实际 SKILL.md，记录 commit、许可、权限和输入输出。首批 20 个新案例（以 2024—2026 证据为主），至少 5 个有收入自述或更强证据、30 条近期真实推广内容/合作证据、20 个合规公开创作者候选；此为目标而非已实现数字。若 R1-D 全量尚未完成，并行使用公开榜候选、标明样本偏差；交给本地 Codex 完成数据下载、哈希校验和排名，禁止重复基础数据源搜索。
P1：形成流量型/盈利型/战略型候选 Top20，给出目标客户、付费动机、竞品价格、差异、开发/维护成本、单位经济模型及最低成本验证实验，排名只能作为研究假设。按证据评分，未确认收入不得伪造。渠道推广适用性需区分国内外、B2C/B2B；不自动发帖、不私信、不采集非公开个人数据、不绕过平台访问限制、不未经授权商业使用受限代码或数据。没有批准不得购买服务、安装第三方 Skill 或启动任务。

## 2026-11-30 增量：Growth Intelligence R1

状态仍为 **PARTIAL / NOT_ACCEPTED**。先看 [RESEARCH-STATE.zh-CN.md](RESEARCH-STATE.zh-CN.md)（覆盖、反证、缺口及后续任务），再看 [产品优先级](PRODUCT-PRIORITY.zh-CN.md)、[推广渠道](MODERN-GROWTH-CHANNELS.zh-CN.md)、[收费与单位经济](MONETIZATION-MODELS.zh-CN.md)、[源码审计](OPEN-SOURCE-TOOLS.zh-CN.md)。机器可读增量位于 data/。保留原有GI/GC/GT，原账本未改；研究排序不是正式立项。


## 2026-12-07 增量：浏览器扩展商业生态与 AI-Native 开发服务

新增专题基线：[BROWSER-EXTENSION-ECONOMY-AND-AI-NATIVE-SERVICES-R1.zh-CN.md](BROWSER-EXTENSION-ECONOMY-AND-AI-NATIVE-SERVICES-R1.zh-CN.md)。

覆盖第三方 CRX 下载/扩展目录/数据情报网站、广告与 SEO 流量、浏览器扩展外包和合同开发、AI-Native 框架交付效率、MV3 迁移/兼容修复/企业自动化/维护/白标、SDK/模板/API、开发者服务市场及订阅/赞助/联盟/交易等收入来源。

当前仅为研究基线：上一轮第三方流量估算、广告检测和竞品功能属于待复核线索；不代表真实流量、收入或市场规模。下一轮需开展联网调查，建立近期项目样本、预算与买方证据，并通过可复现对照测量 OpenDesk 框架 + AI 相对传统开发的总交付工时、质量、返工和维护成本。

本专题归入既有 U1–U4：CRX 分发/SEO/广告归 U3；定制开发/维护/企业实施归 U4；框架和开发工具归 U1；可重复的标准化扩展/Workflow 归 U2。不得新建第二套 OPP/EXP，不改变既有 GO/HOLD/DEFER 决策。
### 浏览器上下文广告网络

本专题新增“浏览器上下文广告网络 / 扩展赞助推荐”模型：扩展按当前页面主题提供相关赞助推荐，广告主购买展示、点击或有效线索。需区分扩展自有 UI、页面内独立赞助卡片、网站授权广告位和替换原站广告四种形态。Chrome 官方 FAQ 对窄用途的相关内容赞助推荐给出条件性合规示例，但不允许将广告注入与无关扩展功能捆绑；广告必须披露、标注来源且不得干扰/伪装原站广告与功能。浏览活动数据不得用于跨站用户画像或个性化广告。

专题细则、风险、数据设计和验证问题见主文档第八节。当前优先研究，不立刻开发；扩展自有 UI 推荐优先，未经授权替换原站广告/内容直接否决。


## 2026-12-08 增量：商业模式与 AI-Native 开发服务研究 R2

新增报告：[BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md](BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md)。

状态：**PARTIAL / NOT_ACCEPTED**。已核查 Chrome Ads、Single Purpose、Affiliate Ads、Limited Use 及 Edge/Firefox 数据政策；发现 ExtAds 扩展广告网络实例；补充 Chrome-Stats、Extension Downloader、Ext Watch 等数据情报订阅案例；采集少量近期 Upwork 采购样本和 Fiverr/专业服务商报价；补充 Scribe、Text Blaze、Grammarly 等收费案例。

本轮没有完成 50 条逐条采购样本、15–30 家完整分发竞品审计、10 家服务商深度对比、广告主真实预算/成交核验或三项 AI-Native 同任务基准。没有客户联系、订单、合同、广告投放或收入。报告自评未达 95，不能作为商业验收通过。

初步研究优先级为 U4 企业网页工作流交付与维护，其次 MV3 迁移/修复；U3 扩展自身 UI 赞助推荐作为长期验证方向，不先建设广告平台。替换/遮挡第三方网站广告或内容明确否决。四大宇宙、OPP/EXP 唯一账本和历史 GO/HOLD/DEFER/ARCHIVED_STOP 状态不变。


## 2026-12-08 增量：R2 第二轮采购证据与政策细化

R2 报告第 13 节新增近期 Upwork 采购样本 UJ-01 至 UJ-11（去重后开发/维护采购约 8–9 条；另含获客服务和预算待核样本），重点包括：
- HIPAA-ready AI browser agent：$85–100/h、6+ 月、付费试点、合成数据、只读、审计、Azure 和严格数据边界。
- 五门店汽车经销商扩展 + Apps Script：$2,000 固定价，网页车辆字段、Gemini 文案、Sheets、每日 CSV 对账。
- MV3 bug fix + 权限审计：$25–50/h。
- 已有扩展 + Node/TypeScript/AWS 长期维护：$25–40/h、6+ 月。
- Fiverr 目录 677 个服务结果；平台指南给出 $198.69 平均固定价及按复杂度分层的价格参考，不能当作行业整体均价。

新增证据加强 U4 的企业工作流、合规 AI Agent、MV3 维护三类服务需求，但不构成实际成交。Firefox 当前政策明确网页广告注入必须标识来源，且修改网页内容/重定向插入联盟标签不允许；扩展自身 UI 联盟推广与网页内容修改需区分。

**状态不变：PARTIAL / NOT_ACCEPTED。** 仍未完成 50 条合格采购样本、15–30 家完整竞品审计、10 家服务商深度对比和三项 AI-Native 工程基准。没有联系客户、投放广告或更新 OPP/EXP 账本。


## 2026-12-08 增量：R2 外包采购数据源与 Skills 复用

新增 [R2 商业情报研究报告](BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md) 第 13 节，恢复并扩展海外外包/人才网络/代理商目录/政府采购来源。新增：
- [outsourcing-source-register.csv](data/outsourcing-source-register.csv)：34 个来源，已区分买方项目、卖方服务、人才网络、代理商目录、职位、政府采购和流量工具。
- [outsourcing-demand-sample-template.csv](data/outsourcing-demand-sample-template.csv)：公开采购需求字段模板。
- [developer-service-provider-template.csv](data/developer-service-provider-template.csv)：服务商统一比较字段模板。

明确区分历史 22 家产品竞品（不是 22 家外包平台）与外包数据源。原 13 个 Marketing Skills 继续复用；补充读取 prospecting/offers/sales-enablement，以及 alirezarezvani commercial/research-ops Skills 候选。新增开源工具许可/状态更正见 [OPEN-SOURCE-TOOLS.zh-CN.md](OPEN-SOURCE-TOOLS.zh-CN.md)。

当前仍为 PARTIAL / NOT_ACCEPTED：尚未完成 50 条需求采集、10 家服务商同口径比较或实际成交核验；不改变 OPP/EXP。


## 2026-12-08 增量：Marketing Skills 来源、质量与采用审计

新增：
- [SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md](SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md)：上游来源、MIT 许可、赞助披露、固定版本与 main 差异、13 项质量/适配判断、三个核心 Skill 的 eval 定义和未执行边界。
- [skill-adoption-matrix.csv](data/skill-adoption-matrix.csv)：13 项采用矩阵。
- [NEXT-PROMPT-COMMERCIAL-SKILLS-AUDIT-R2.2.zh-CN.md](NEXT-PROMPT-COMMERCIAL-SKILLS-AUDIT-R2.2.zh-CN.md)：新对话继续执行的完整提示词。

采用原则：不因 GitHub Star、MIT 许可证或 SKILL.md 存在而默认质量合格。前三项只读参考；后续需以同任务 A/B 对照验证研究质量。未安装、未执行 eval、未运行脚本、未购买服务或联系客户。


## 2026-12-08 增量：直接采用完整 Marketing Skills，转向商业执行

纠正此前方向：历史 13 个 Marketing Skills 只是 `skill-audit.csv` / `skill-adoption-matrix.csv` 中的第三方上游子集，不是本地已安装文件。当前 `.agents/skills/` 有 8 个 OpenDesk 第一方工程 Skills，必须保留。

决定直接采用 [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) 当前完整 53 个 Skills（核查 commit `b985a4d730746020a35e0cc5b40b41ce09b296d4`），官方项目安装命令为 `npx skills add coreyhaines31/marketingskills`，目标位置 `.agents/skills/`。本地安装状态仍为 **LOCAL_INSTALL_PENDING**，待本地 Codex 实际执行并核对；未执行前不声称安装成功。

- [COMMERCIAL-SKILLS-ADOPTION.zh-CN.md](COMMERCIAL-SKILLS-ADOPTION.zh-CN.md)：采用决定、目录处理、安装命令和商业任务路由。
- [NEXT-PROMPT-COMMERCIAL-EXECUTION-R2.3.zh-CN.md](NEXT-PROMPT-COMMERCIAL-EXECUTION-R2.3.zh-CN.md)：新对话直接使用 Skills 推进商业变现。
- 原 [SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md](SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md) 和 R2.2 审计提示词已标记为历史/废止，不再继续执行。
- 不删除历史 13 项记录，不删除 OpenDesk 第一方 8 项 Skills，不新增重复商业研究 Skill。

后续重点回到真实买方、企业服务套餐、报价、获客、提案和首个付费客户，不再把 Skill 质量审计当作前置任务。


## 2026-12-08 · Commercial Execution R2.3

- 执行报告：[BROWSER-EXTENSION-COMMERCIAL-EXECUTION-R2.3.zh-CN.md](BROWSER-EXTENSION-COMMERCIAL-EXECUTION-R2.3.zh-CN.md)
- 新增采购样本：[data/outsourcing-demand-samples-r2.3.csv](data/outsourcing-demand-samples-r2.3.csv)，仅收录本轮新增公开样本 UJ-12–UJ-15；历史 UJ-01–UJ-11 不复制。
- 本轮结论：优先销售 U4 Browser Workflow Pilot，MV3 Reliability 做低门槛诊断/修复入口；AI Browser Agent Engineering 需先满足安全与合规证据。具体套餐、报价假设、贡献毛利、获客动作和提案见执行报告。
- 本轮读取并使用上游 Skills，不代表网页端安装本地 Skills；完整安装待本地 Codex。无真实客户联系、付款、广告投放或产品部署；未修改 OPP/EXP 唯一账本。


## 2026-12-08 · Browser Traffic Monetization Universe R1

- 新报告：[BROWSER-TRAFFIC-MONETIZATION-UNIVERSE-R1.zh-CN.md](BROWSER-TRAFFIC-MONETIZATION-UNIVERSE-R1.zh-CN.md)。
- 归属 U3，继承 U1–U4 和唯一 OPP/EXP；不建立第二套账本。
- 新增浏览器流量价值链、商业模式关系地图、Honey/Capital One Shopping/ExtAds 等机制案例、Revive Adserver 与开源联盟基础设施候选、Chrome 2026 与 Mozilla 2026-12-01 政策边界。
- 核心判断：先验证免费场景工具 → 自有 UI 交叉分发 → 自营 Pro/透明联盟；高价值企业线索作为 U4 价值桥接。暂不建设跨站广告网络或第三方应用交易市场。
- 新增 1 元 CAC / 200 美元队列贡献毛利的透明反推模型；参数均为情景假设，不是 OpenDesk 预测或真实基准。
- 状态 **PARTIAL / NOT_ACCEPTED / NO_REVENUE_VALIDATION**。没有 OpenDesk 实际 CAC、留存、广告主付款、联盟佣金或 LTV 数据；未修改 OPP/EXP。


## 2026-12-08 · 行业应用组合与需求驱动产品生产 R1

- 新专题：[BROWSER-APP-PORTFOLIO-AND-VERTICAL-ACQUISITION-STRATEGY-R1.zh-CN.md](BROWSER-APP-PORTFOLIO-AND-VERTICAL-ACQUISITION-STRATEGY-R1.zh-CN.md)。
- 归属既有 U2 应用产品宇宙为主，关联 U3 流量与商业化、U1 平台基础设施、U4 服务与企业；不建立第五大产品宇宙，不复制 OPP/EXP 账本。
- 固化六个初始商业方向：浏览器上下文广告网络、搜索结果与需求场景推荐、轻量应用分发、联盟/优惠/会员聚合、热门网站配套应用获客、网站场景智能推荐。
- 新增重要策略：**需求驱动的行业应用组合**。扫描行业中已有付费、订阅、广告投放、赞助、采购和持续使用信号的产品，反向发现真实需求与缺口，再利用 AI-Native 研发和 OpenDesk 共用能力生产少量高价值的浏览器工具、Mini App、Workflow 或配套产品。
- 将其归入 Vertical SaaS、Micro-SaaS、Product Portfolio Strategy、Demand-led Product Discovery、AI-Native Software Production、Product-led Growth / Cross-sell、App Marketplace 等相关领域。
- 明确不采用批量换皮、低质量克隆、无需求批量上架、强制跳转、下载劫持或未经授权的跨站追踪；以全生命周期成本、用户价值、付费证据和维护能力决定是否扩张。
- 状态：**STRATEGY BASELINE SAVED / INDUSTRY SCAN PENDING / NOT MARKET-VALIDATED**。未批准批量开发、广告平台建设或新产品立项。


## 2026-12-08 · OpenDesk Browser 商业生态总图 R1

- 总体架构：[COMMERCIAL-ECOSYSTEM-MAP-R1.zh-CN.md](../COMMERCIAL-ECOSYSTEM-MAP-R1.zh-CN.md)。
- 定义 OpenDesk 商业生态边界、13 个 L1 一级系统、对应 L2 二级领域、六个初始商业方向、多维观察坐标、横向价值链和关系类型。
- 明确与 VizTell 的商业模式宇宙、营销宇宙、通用链路宇宙等既有知识 Owner 的引用关系；不复制通用知识，不改变 OpenDesk 四大产品宇宙 U1-U4。
- 本图为 L1-L2 架构基线；市场证据、开源项目审计、真实客户付费和单位经济验证仍待开展。
- 状态：**L1-L2 BASELINE CREATED / ARCHITECTURE REVIEW PENDING / NOT MARKET-VALIDATED**。


## 2026-12-08 · 商业目标恢复与执行导航 R2.4

- **先读**：[COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md](COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md)。它概括此前商业目标、U1–U4 分工、四条收入路线、公开市场信号和下一轮 30 条高质量采购样本任务。
- 核心顺序：U4 真实项目现金流 → U1 + AI-Native 交付效率验证 → U2 重复需求产品化 → U3 浏览器应用分发和流量变现。
- 继承 R2.3、流量商业化 R1、行业应用组合 R1 和唯一 OPP/EXP；不创建第二套战略或账本。


## 下一轮执行提示词 R2.5

- [NEXT-PROMPT-COMMERCIAL-DEMAND-MINING-R2.5.zh-CN.md](NEXT-PROMPT-COMMERCIAL-DEMAND-MINING-R2.5.zh-CN.md)：全球软件外包与企业自动化采购需求挖掘，30 条高质量样本目标，首单机会筛选。先读 R2.4 总目标，再执行本提示词。


## 2026-12-08 · 三端自动化与项目资产地图

- [BUSINESS-PORTFOLIO-AND-CAPABILITY-MAP-R1.zh-CN.md](BUSINESS-PORTFOLIO-AND-CAPABILITY-MAP-R1.zh-CN.md)：统一导航 Browser/Desktop/Mobile 三端自动化和 Station、文档转换、语音输入、时间管理、AI Proxy、Pay Person、爬虫等现有项目资产；明确哪些已核实、哪些待核。
- R2.5 全球采购需求研究必须跨三端及现有项目资产，不再把浏览器扩展当作全部市场边界。


## 灰色产业与自动化商业生态研究（双阶段）

这是一项独立的商业研究输入，不是已批准产品或新顶级知识宇宙：
1. [第一阶段：灰色产业与自动化商业生态独立研究](GRAY-ECONOMY-AUTOMATION-UNIVERSE-RESEARCH-R1.zh-CN.md) —— 先中立研究产业，不绑定现有项目。
2. [第二阶段：现有工程资产匹配与商业机会排序](CROSS-PLATFORM-AUTOMATION-ASSET-FIT-AND-OPPORTUNITY-R1.zh-CN.md) —— 再映射 Browser/Desktop/Mobile 和其他资产，筛选合法可销售机会。

两阶段均未执行；不提供违规操作教程，不改变 OPP/EXP。
