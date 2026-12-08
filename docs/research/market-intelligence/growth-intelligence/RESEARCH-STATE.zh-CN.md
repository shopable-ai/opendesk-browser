# R1-D 交接更新 — 2026-11-30

PARTIAL / NOT_ACCEPTED。父目录已新增 [R1-D 执行记录](../R1-D-EXECUTION.zh-CN.md)、分析程序和测试；3个Parquet未下载、SHA未实测、DuckDB不可用、真实市场排行未生成。既有14个商店ID/16条OPP/GI引用已按ID预关联，未与真实Parquet连接；不新增机会、不改变增长商业证据。只在网络可达环境完成剩余步骤。

---

# Growth Intelligence R1 — PARTIAL / NOT_ACCEPTED

任务 OD-GROWTH-INTELLIGENCE-R1，2026-11-30；main起始 8b0b4c8f0705584236b20e697e2c1e7b7608a3c9。延续 R1-E seed 和既有84条机会/8个EXP，不修改正式账本、不新建扩展。原有6案例、12证据、8渠道、13工具保持；新增20个不同产品名（非全量商店ID去重，只有Easy Folders明确ID，其余身份待复核）、23收入/订阅证据行覆盖12个产品（含近期零收入反例，不等于均盈利）、8条公开增长榜选样、34个唯一推广/上市/合作URL（31条明确历史日期；另有日期缺失/观测日，非34条已核付费营销）、26个公开候选（3个有直接主页或公开个人站，其他留空）；13个固定SKILL.md审阅、8个仓库元数据、20个既有ID研究排名、5项未运行商业验证、15个假设情景。此前seed没有覆盖的产品按名称增量，正式ID去重未完成，不能称20个完整深度成功案例。当前证据未全面独立交叉核验，不能当市场排行或真实利润。

R1-D：官方2026-11-29发布已在前轮登记312469扩展（含非live）、1223647历史、707552变化；本轮尝试域名解析 data.extensiontracker.com 仍报 Temporary failure in name resolution。未下载、未校验SHA256、未读Parquet、未生成Top1000；没有伪造结果。历史从2026-09-26起，90日基准尚不足。下一轮在网络可达本机Codex只继续该数据任务，不重复来源调查：读父目录RESEARCH-STATE与DATA-SOURCES，锁定最新官方manifest及许可，下载3个Parquet至gitignored数据区，核发布SHA与字节数，DuckDB按店铺/扩展ID/日期规范化去重，分别生成用户规模、增长、新品、低评分、未维护榜；商店用户非活跃；按完整7/30/90天区间标缺失；关联现有GI/OPP ID；提交轻量派生/SQL/验证日志，不提交原始大文件。实际下载失败应保存HTTP/DNS/校验输出，不虚构排名。

下一轮增长研究：只补未核的商店ID、创作者直接主页/日期/公开商务入口和公开互动指标；补小红书、抖音、TikTok、Instagram、X、newsletter的授权公开记录；验证AI Toolbox标题与订阅/一次性口径差异，补具体价格与真实用户访谈，执行经批准的GX-001及EXP-005/007，不重复已有URL和案例。没有实际支付/实验/联系/投放，无真实CAC/留存/利润/渠道归因，无独立专家及95分验收，无生产部署。

## 角色自评（同一研究者模拟，非独立专家）
| 角色 | 分数 | 缺口 |
| --- | --- | --- |
| 市场研究 | 79 | 全量榜及店铺ID不足 |
| 增长运营 | 78 | 渠道归因、跨平台达人不足 |
| 商业化 | 82 | 有相邻支付证据，未验证自身付费 |
| 数据工程 | 66 | 下载/Parquet阻塞，未执行完整市场计算 |
| 独立开发者 | 83 | 轻量实验已设计，未执行 |
| 扩展架构 | 74 | 复用仅目录线索，未源码及运行验收 |
| 反方审计 | 85 | 反例及限制已列，独立交叉验证不足 |

算术平均 78.14/100，未达95，不验收。未声称真实独立评分。CSV宽度、唯一ID/URL、引用及评分上限在生成时检查；本地应用、全部源页面未独立复测。正式main写入后须核ref和diff。


## 2026-12-07 专题增量：浏览器扩展商业生态与 AI-Native 开发服务

- 新增研究基线：[BROWSER-EXTENSION-ECONOMY-AND-AI-NATIVE-SERVICES-R1.zh-CN.md](BROWSER-EXTENSION-ECONOMY-AND-AI-NATIVE-SERVICES-R1.zh-CN.md)。
- 状态：已保存研究范围、四大宇宙归属、先前讨论线索、商业模式清单、证据纪律和下一轮联网调查合同；**尚未完成本轮专项联网调查、职位样本采集、真实预算核验或 AI-Native 对照基准，NOT ACCEPTED**。
- 核心增量：不再只研究第三方 CRX 下载站广告；同步研究浏览器扩展开发外包/合同需求、MV3 迁移与维护、AI 浏览器自动化、企业集成、白标/OEM、SDK/模板/API、开发者服务及可持续订阅。
- AI-Native 速度优势仍是假设。必须用相同需求和验收标准，对照传统开发与 OpenDesk 框架 + AI 的人工工时、日历周期、工具/API 成本、测试通过率、缺陷、返工、发布和 30/60/90 天维护成本。
- 既有商业状态保持不变：EXP-001 受控浏览器工作流为 GO validation；CreatorOps 为 HOLD；AI Platform Companion 为 HOLD / content acquisition only；Seller Payout Auditor 为 defer。不得仅凭本专题改变正式状态。
- 下一轮目标：15–30 个分发/目录/数据竞品、至少 50 条近期公开采购/外包需求（不足则如实报告）、至少 10 家开发商/代理商、至少 10 个多收入模式案例、至少 3 个可复现开发对照；输出证据表、买方需求矩阵、单位经济、OpenDesk 适配评分和前 5 个低成本验证机会。
- 不重复 R1-D Extension Tracker Parquet 下载/全量榜任务；该数据任务仍以父目录 R1-D 执行记录和研究状态为准。
### 浏览器上下文广告网络增量

- 用户补充了一个重要 U3 模型：扩展识别当前页面/网站主题，向相关场景展示广告主付费的赞助推荐，将点击流量导向广告主。它既可能是 OpenDesk 自有产品交叉推荐的获客方式，也可能成为第三方广告主购买展示、点击或有效线索的商业网络；两类收入必须分开核算。
- 专题文档第八节已增加四种投放形态：扩展自有 UI、页面内独立赞助卡片、网站授权广告位、替换原站广告/内容。优先研究扩展自有 UI；页面内注入仅作单一、狭窄用途产品的条件性研究；替换/覆盖原站广告和内容直接否决。
- 政策复核：Chrome Web Store FAQ 给出“相关内容扩展展示赞助文章链接”的窄范围单一用途示例；不能把广告注入捆绑进无关工具。第三方网页旁广告必须清晰披露、标注来源、不干扰/伪装原站广告或功能。Affiliate 还要求披露、相关用户动作和真实直接用户利益。浏览活动数据不得转移/出售给广告平台或用于个性化广告。
- 当前仅完成政策边界初步核对和研究范围更新；广告网络竞品、广告主需求、库存、真实 CPM/CPC/CPL、网站合作意愿和商店审核结果尚未调查。不得宣称已证明可盈利或已获商店批准。


## 2026-12-08 · OD-BROWSER-COMMERCIAL-UNIVERSE-RESEARCH-R2

- 报告：[BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md](BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md)
- 状态：**PARTIAL / NOT_ACCEPTED / DESK_RESEARCH_ONLY**。
- 本轮公开证据：Chrome 官方 Ads/Single Purpose/Affiliate/Limited Use 政策；Edge 和 Firefox 数据政策；ExtAds 广告网络产品及其自述门槛/结算方式；Chrome-Stats、Extension Downloader、Ext Watch 数据情报/订阅产品；少量 Upwork 公开采购样本；Fiverr 与专业开发服务商报价；Scribe、Text Blaze、Grammarly 等订阅案例。
- 初步判断：U4 企业网页工作流交付/维护和 MV3 迁移修复比先建流量广告平台更接近可验证现金流；ExtAds 证明扩展自有 UI 广告网络已有竞品，但广告主预算、广告库存、实际发布者收入未独立验证；AI-Native 框架优势未通过实测。
- 缺口：未完成 50 条近期采购样本、15–30 家完整竞品审计、10 家服务商深度对比、10 个案例原始证据追溯、广告主实际预算/成交核验、三个 A/B/C 工程对照基准。
- 未执行客户联系、广告投放、合同、开发或新产品立项。未更新 OPP/EXP 唯一账本；既有决策保持不变。
- 自评：研究报告各维度分数见 R2 报告，未达到 95/100；非独立专家评审，不验收。
- 下一步：先补足采购样本和服务商证据，再执行同任务成本基准；未经授权不得联系客户。不得重复 R1-D Extension Tracker Parquet 下载任务。


### 2026-12-08 第二轮增量：采购质量与平台政策

- R2 报告第 13 节新增 UJ-01–UJ-11 公开 Upwork 样本，去重后开发/维护需求约 8–9 条；不把 89 条分类目录计数当作合格职位或市场规模。
- 高质量采购信号：HIPAA-ready AI browser agent（$85–100/h，付费试点和长期维护）、五门店汽车经销商工作流（$2,000 固定价）、MV3 修复/权限审计（$25–50/h）、既有扩展 + Node/AWS 长期维护（$25–40/h）。
- Fiverr 目录 677 个服务结果、约 7K 评论；Fiverr 2026 成本指南称固定价均值 $198.69，并给出 $150–600 小型、$800–2,500 中型、$3,000–8,000+ 高级、$10,000+ 企业层级。此为平台数据/指南，非全市场均价。
- Firefox 当前政策补充：网页广告注入需清楚标识扩展来源；修改网页内容或重定向插入联盟标签不允许；扩展自身 UI 的联盟推广可以接受，但仍需满足数据用途、披露和同意要求。
- U4 进一步聚焦三个可产品化服务包：MV3 Reliability、Browser Workflow Pilot、AI Browser Agent Engineering。其合规和交付责任比纯编码更能形成差异化。
- 本轮没有实际客户付款、成交核验或 OpenDesk 工程对照数据；50 条需求、15–30 家竞品、10 家服务商和三项 A/B/C 基准仍未完成。状态保持 PARTIAL / NOT_ACCEPTED，未改 OPP/EXP。


## 2026-12-08 · R2.1 海外外包来源与 Skills 复用增量

- 恢复 R1 明确列出的 Upwork、Fiverr、Freelancer、Contra、Toptal、PeoplePerHour、LinkedIn Jobs/Services、服务商官网和政府采购来源。
- 纠正口径：既有 22 家竞品表是产品/服务 SaaS 案例，不是 22 家外包平台。
- 新增 34 个来源注册表及两个采集模板，路径见 Growth Intelligence README。
- 当前已核验部分平台页面和政府采购入口；其余标为候选或待重查。平台计数、报价、预算和目录均不能直接推断实际成交/收入。
- 已重新读取 13 个 Marketing Skills 中的核心方法，并补充读取 prospecting/offers/sales-enablement；另发现 alirezarezvani 的 commercial 与 research-ops Skills，均为待采用审计候选。
- MediaCrawler 于 2026-12-05 归档并删除历史源码；BettaFish README 明确禁止商业用途。更新旧工具审计结论，不用于商业采集。
- **未完成**：50 条近期去重采购需求、10 家服务商同口径比较、AI-Native 三组工程基准、真实客户付款。状态仍 PARTIAL / NOT_ACCEPTED；不新增/修改 OPP/EXP。


## 2026-12-08 · R2.1 Marketing Skills 质量与采用审计

- 已确认历史 13 项来自 coreyhaines31/marketingskills 的公开 GitHub 仓库，固定版本 commit 为 2bf95edb4ebd37198ab7fd18b99ba95c2145ec64，根 LICENSE 为 MIT。
- 上游 main 比固定版本前进 48 commits；13 项中 5 个 Skill 文件有变化。历史 skill-audit.csv 不代表最新版本。
- 三个核心 Skill 有 eval 场景定义，但本轮未执行：18/93、7/37、13/67（cases/assertions）。
- 已新增来源、质量、赞助披露、版本漂移和采用边界审计；前三项只作为只读研究方法参考，不直接安装或自动执行。
- 尚未完成所有 13 项的完整 scripts/references/evals/依赖安全审计，也没有 A/B 对照结果。
- 新对话接续提示词：NEXT-PROMPT-COMMERCIAL-SKILLS-AUDIT-R2.2.zh-CN.md。
- 状态：SOURCE_AND_CORE_SKILL_REVIEW_COMPLETE / FULL_13_SKILL_AUDIT_NOT_COMPLETE / EVAL_NOT_RUN / NOT_ACCEPTED_AS_PRODUCTION_TOOLING。未改变 OPP/EXP。


## 2026-12-08 · 商业 Skills 采用策略纠偏

- 纠正“本地 13 个 Marketing Skills”的说法：13 项是历史 CSV 登记，不是已安装的 13 个本地 Skill 文件。
- 当前 `.agents/skills/` 有 8 个 OpenDesk 第一方活跃 Skills 和一个 Marketplace 预留目录；全部保留。
- 上游 [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) 当前有 53 个 Skill 目录，核查 commit 为 `b985a4d730746020a35e0cc5b40b41ce09b296d4`。
- 决定直接采用完整 53 项，不再执行 13 项质量审计或 A/B 测试。官方安装命令：`npx skills add coreyhaines31/marketingskills`，安装位置 `.agents/skills/`。
- **LOCAL_INSTALL_PENDING**：本轮本地 Codex 连接不可用，未执行安装；不得宣称安装成功。待本地 Codex 执行后回报目录数和来源版本。
- 新接续提示词：[NEXT-PROMPT-COMMERCIAL-EXECUTION-R2.3.zh-CN.md](NEXT-PROMPT-COMMERCIAL-EXECUTION-R2.3.zh-CN.md)。
- 原 R2.2 Skills 审计提示词已废止；详细审计文件保留为历史记录，不再作为商业执行门槛。
- 商业任务回到客户、采购需求、服务套餐、报价、获客、销售材料和首个付费客户；U1–U4 与 OPP/EXP 唯一账本保持不变。


## 2026-12-08 · OD-BROWSER-COMMERCIAL-EXECUTION-R2.3

- 新报告：[BROWSER-EXTENSION-COMMERCIAL-EXECUTION-R2.3.zh-CN.md](BROWSER-EXTENSION-COMMERCIAL-EXECUTION-R2.3.zh-CN.md)。状态 **PARTIAL / NOT_ACCEPTED / PUBLIC_EVIDENCE_AND_SALES_PREPARATION**。
- 本轮实际读取并使用上游 Marketing Skills：reverse-engineer-marketing、competitor-profiling、customer-research、prospecting（含 demand-signals reference）、offers、pricing、sales-enablement、cold-email、marketing-plan。网页端只读上游文件并执行方法；未声称本地安装。完整 53 项本地安装仍待 Codex。
- 新增 4 条可追溯公开 Upwork 采购样本 UJ-12–UJ-15，保存在 `data/outsourcing-demand-samples-r2.3.csv`；另有服务商/服务商品价格对照。采购预算、投标数、面试数均不等于成交/付款。
- 当前商业优先级建议：首选 U4 Browser Workflow Pilot；MV3 Reliability 为较快切入的诊断/修复服务；AI Browser Agent Engineering 为高价值但受安全/合规经验限制的后续方向。均为销售验证排序，不修改 OPP/EXP。
- 建议报价假设：MV3 Diagnostic $350–$550；Fix Sprint $900–$1,800；Workflow Discovery $400–$650；One-Workflow Pilot $1,800–$3,000；Agent Architecture Assessment $750–$1,500。单位经济使用 $35/h 影子人工成本和 10% 平台费规划假设，非实际成本/费率/利润。
- 未完成 50 条采购样本、10 家服务商深度比较、真实客户访谈/联系/付款或同任务 AI-Native 工程对照。未购买 API/服务，未发送邮件/投放广告，未部署产品。
- OPP/EXP 唯一账本未修改；未新增 EXP/OPP ID；历史决策保持不变。


## 2026-12-08 · OD-BROWSER-TRAFFIC-MONETIZATION-UNIVERSE-R1

- 新增报告：[BROWSER-TRAFFIC-MONETIZATION-UNIVERSE-R1.zh-CN.md](BROWSER-TRAFFIC-MONETIZATION-UNIVERSE-R1.zh-CN.md)。
- 状态：**PARTIAL / DESK_RESEARCH / NOT_ACCEPTED / NO_REVENUE_VALIDATION**。
- 已核实 main 中既有商业案例 R1、商业宇宙 R2、商业执行 R2.3、U1–U4 战略、唯一 OPP/EXP 与 Growth Intelligence 索引；本轮按增量研究处理。
- 新增商业模式分类与关系图、浏览器流量价值层级、Honey/Capital One Shopping/ExtAds 商业机制、Revive Adserver/TakeSlice/OpenPartner/AffiliateTracking/RefKit 开源候选、Chrome Web Store 2026 政策和 Mozilla 2026-12-01 政策边界。
- 核心建议：优先验证“免费场景工具 → 自有 UI 交叉分发 → 自营 Pro/透明联盟”；以用户主动表达的企业需求连接 U4。自有 UI 赞助推荐作为第二阶段人工试单；不先建设广告网络。
- 1 美元 CAC / 200 美元价值模型已给出公式和保守/中性/乐观情景，但所有数值均为显式规划假设，不能作为 OpenDesk 预测。普通消费广告/联盟/订阅模型难以自然达到每个用户 200 美元贡献；高价值 B2B 线索才可能抬高队列期望贡献，仍待真实成交验证。
- 未取得 OpenDesk 真实活跃用户、触达率、推荐曝光、广告主付款、联盟佣金、用户留存、CAC/LTV；没有开展客户联系、广告投放或产品开发。
- 未修改任何 GO/HOLD/DEFER/ARCHIVED_STOP 状态，未修改唯一 OPP/EXP 账本。研究报告自评 78/100，未达 95，不验收。
- 后续 P0：将 5 个建议实验映射到既有 experiment ID；选取一个真实活跃免费工具做对照式交叉推荐；测量激活与留存，而非只看点击。P1 再核广告主预算、联盟合同和实际结算。


## 2026-12-08 · 商业目标与下一步执行路线 R2.4

- 新增恢复导航：[COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md](COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md)，用于恢复此前商业讨论目标，避免跨对话重复推理。
- 固化核心目标：先通过 U4 外包/企业自动化服务获得现金流；用 U1 OpenDesk + AI-Native 能力提高交付效率（必须实测）；把重复需求产品化为 U2；再通过 U3 浏览器自有场景、免费工具、SEO、交叉推荐、透明联盟/赞助形成分发与持续收入。
- 本轮新增公开需求信号：Upwork Automation、Business Process Automation、Browser Automation、Scripts & Utilities 分类页及具体 AI/CRM/审批/电商项目；Pushbuild 对 Freelancer/Upwork 公开项目的第三方汇总。均非 OpenDesk 成交证据，详细来源、口径和限制见 R2.4。
- 下一轮先用现有 34 来源注册表、UJ-01–UJ-15 和原模板，采集 30 条高质量跨领域采购需求；不等凑满 50 条，不重建清单，不把分类数量当市场规模。
- 不修改唯一 OPP/EXP 账本，不改变任何历史状态；不发外联、不投广告、不购买服务、不做产品开发。


## 2026-12-08 · R2.5 下一轮采购需求挖掘交接

- 新提示词：[NEXT-PROMPT-COMMERCIAL-DEMAND-MINING-R2.5.zh-CN.md](NEXT-PROMPT-COMMERCIAL-DEMAND-MINING-R2.5.zh-CN.md)。
- 本轮目标：从全球软件外包、浏览器自动化、API/CRM/电商集成、AI 工作流、旧系统救援和白标合作中寻找 30 条高质量公开采购样本（不足则如实报告），并筛出首单机会。
- 必须先读 R2.4 商业目标导航、R2.3 执行报告、现有 34 来源注册表、UJ-01–UJ-15 和现有模板；不重复建体系、不重复计数。
- 本轮新增文件仅为下一轮执行提示词；尚未执行 R2.5 采购采集。没有新客户联系、投递、付款或产品开发。
- 质量提醒：R2.4 中 Upwork 分类数量和第三方平台汇总仅为当时公开页面观察/第三方口径；下一轮不得当作当前值或有效买方数量，必须重新打开原始页面并标注观察时间。R2.3 的四条新增 CSV 样本已做 35 列一致性校验，但采购/付款仍未验证。


## 2026-12-08 · 项目资产与三端自动化范围补充

- 新增 [BUSINESS-PORTFOLIO-AND-CAPABILITY-MAP-R1.zh-CN.md](BUSINESS-PORTFOLIO-AND-CAPABILITY-MAP-R1.zh-CN.md)，整理 OpenDesk Browser、OpenDesk Desktop、用户所称 Todo-Use 手机自动化，以及 Station、文档转换、Voice Input、AI Proxy、TimeReview、Pay Person、ScrapyJs 等资产与商业方向。
- 核对仓库：`shopable-ai/opendesk-browser`（main）、`shopable-ai/opendesk`（master）、`shopable-ai/shopable-station`（main）、`shopable-ai/todo-user`（main）、`shopable-ai/document-to-markdown-workflow`（main）、`shopable-ai/voice-input`（main）、`shopable-ai/ai-proxy`（main）、`shopable-ai/timebank-log-go`（master）、`shopable-ai/pay-person`（main）。
- **待核**：用户称 Todo-Use 为手机自动化，但可访问的 `todo-user` README 主要定位“时间清单”，不得直接认定为同一项目；BigApp 当前未确认对应仓库。
- 更新 R2.5 执行提示词：采购需求挖掘必须同时考虑 Browser/Desktop/Mobile 三端，并将其他现有项目作为可复用交付资产；不再只围绕浏览器扩展。
- 商业方向清单中的验证码绕过、批量虚假注册、水军/假互动/假热榜、垃圾群发、指纹伪装规避平台风控等不进入可销售服务；保留合规 RPA、授权账号管理、官方 API 发布、QA 和真实客服辅助。
- 本轮是资产盘点与范围校正，不代表全部项目已通过源码/真机验收或已具备可销售能力；不修改 OPP/EXP。


## 2026-12-08 · 灰色产业研究双阶段任务 R1

- 新增两个分阶段提示词：
  1. [GRAY-ECONOMY-AUTOMATION-UNIVERSE-RESEARCH-R1.zh-CN.md](GRAY-ECONOMY-AUTOMATION-UNIVERSE-RESEARCH-R1.zh-CN.md)：独立研究灰色产业、平台规则边缘经济与自动化服务生态，不绑定 OpenDesk 资产；研究产业结构、需求、资金流、商业模式、技术类别、法律/平台风险及合法替代机会。
  2. [CROSS-PLATFORM-AUTOMATION-ASSET-FIT-AND-OPPORTUNITY-R1.zh-CN.md](CROSS-PLATFORM-AUTOMATION-ASSET-FIT-AND-OPPORTUNITY-R1.zh-CN.md)：将第一阶段结果映射到 Browser/Desktop/Mobile/Crawler/AI/Station/文档/语音/时间/支付等现有资产，筛选并排序合法商业机会。
- 两阶段尚未执行；本次只创建任务提示词，不代表灰色产业市场已完成研究，也不代表任何方向获准开发。
- 安全边界：允许研究产业结构、公开案例、经济机制、治理、防御和合法替代；不提供 CAPTCHA 绕过、虚假注册、水军/刷量、垃圾群发、指纹规避、盗号、支付欺诈、未授权数据获取等操作步骤、代码或规避策略。
- 研究归属暂不创建 VizTell 新顶级知识宇宙。VizTell 的 Business Universe 仍受第一阶段未验收约束；通用社会机制引用社会运行规则宇宙，商业模式引用商业模式宇宙；OpenDesk Browser 仅保存应用资产匹配和商业机会筛选结果。
