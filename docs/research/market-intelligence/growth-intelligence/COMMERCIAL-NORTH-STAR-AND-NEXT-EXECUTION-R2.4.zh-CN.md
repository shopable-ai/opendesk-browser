# OpenDesk Browser · 商业变现总目标与下一步执行 R2.4

> 任务：OD-BROWSER-COMMERCIAL-NORTH-STAR-R2.4  
> 日期：2026-12-08  
> 状态：STRATEGIC BASELINE / MARKET VALIDATION IN PROGRESS  
> 仓库：shopable-ai/opendesk-browser  
> 分支：main  
> 本文作用：帮助后续对话快速恢复“为什么做商业研究、要赚什么钱、下一步做什么”；不是新建商业宇宙、不是新机会账本。

## 0. 一句话目标

**利用 OpenDesk 的浏览器扩展、网页自动化、Workflow/API、AI-Native 工程和应用分发能力，先通过真实客户项目获得现金流，再把重复需求产品化，并逐步利用浏览器应用生态形成低成本获客、交叉销售和持续收入。**

商业研究不是为了收集市场资料本身，而是为了回答：谁正在为哪个问题付钱、OpenDesk 能否更快/更可靠/更经济地交付、如何获得第一个客户，以及怎样把一次收入变成可重复收入。

## 1. 原本的四条商业路线（相互衔接，不互相替代）

1. **现金流：外包与企业服务。** 从全球软件外包、旧系统改造、Bug 修复、浏览器自动化、AI 集成、API/CRM/电商集成和长期维护中寻找明确买方及预算。
2. **交付优势：OpenDesk + AI-Native。** 复用现有框架、代码、技能、自动化测试和 AI 协作，降低交付时间与全生命周期成本。效率优势必须通过同任务对照实测，不能用模型生成速度作销售承诺。
3. **产品化：需求驱动的应用组合。** 从外包项目、竞品收费功能、真实用户痛点和重复工作流中发现共性；先做服务，再把重复交付沉淀为组件、模板、扩展、Mini App、Workflow 或 SaaS。不是批量换皮。
4. **流量与生态：浏览器分发及商业化。** 以免费且有用的场景工具、SEO/内容、热门网站配套工具和合作分发获取用户；通过自有 UI 的自然交叉推荐、自营 Pro、透明联盟、赞助合作和企业线索形成收入。没有真实活跃用户、推荐库存和广告主预算前，不先建设广告网络。

## 2. 沿用既有战略，不新建分类

### U1–U4 四大产品宇宙

| 宇宙 | 商业职责 | 典型收入/价值 |
|---|---|---|
| U1 平台基础设施 | OpenDesk 宿主、SDK、运行时、Workflow、权限、安全、构建、更新、测试、计量 | 开发者订阅、API/托管、企业授权；也是内部降本能力 |
| U2 应用产品 | 扩展、Mini App、Workflow、垂直工具、Micro-SaaS、行业应用组合 | Pro、订阅、授权、席位、按量 |
| U3 流量与商业化 | SEO、应用发现、分发、交叉推荐、赞助、联盟、交易合作 | 订阅增量、佣金、赞助、交易分成 |
| U4 服务与企业 | 软件外包、旧项目救援、MV3、浏览器自动化、AI 集成、企业实施、维护 | 项目费、试点费、里程碑、月度维护、SLA、白标/OEM |

### 四种经营角色

- 流量与获客引擎；
- 垂直产品收入引擎；
- 企业现金流引擎；
- 开发者生态扩张引擎。

### 唯一决策账本

`docs/product/browser-extension-ecosystem/opportunity-register.json` 与 `commercial-experiments.json` 是唯一 OPP/EXP 账本。后续研究只能补充证据和建议，不得擅自新增重复 ID、改变 GO/HOLD/DEFER/ARCHIVED_STOP 或改写历史决策。任何新实验必须先按既有治理流程授权。

## 3. 当前执行顺序

### P0：先找能付钱的真实需求（U4）

把搜索入口从“Chrome Extension Developer”扩大到全球应用外包和企业自动化采购，但只筛选 OpenDesk 能合理交付的任务：

- 浏览器扩展/MV3 故障修复、迁移、兼容性和维护；
- Playwright/Puppeteer/Selenium 网页自动化、会话/状态管理、失败恢复；
- API Integration、CRM/ERP/Shopify/电商工作流；
- Google Sheets/Excel/CSV/数据录入、核对和报告自动化；
- AI Workflow、Agent、客服/销售/运营辅助；
- 现有 Web App/SaaS 的 Bug 修复、功能扩展、技术债救援；
- 多系统数据同步、审批、文档/表单处理；
- 代理商/软件服务商的白标、OEM、分包和长期技术维护。

不要因职位标签含“AI”或“Automation”就认定匹配。必须看具体业务任务、预算、买方、授权边界、交付期限、验收和付款保护。

### P1：用已成交/重复采购的需求筛产品（U2）

从多条独立采购需求中找重复问题，优先具备：
- 多个买方重复提出；
- 当前已有付费产品或外包预算；
- 浏览器是主要工作入口，或浏览器是合理的交付触点；
- 任务边界清晰，结果可测试；
- 有明确经济买方；
- 可复用 OpenDesk 现有能力；
- 可形成订阅/维护/席位或产品组合交叉销售。

一次职位或一次报价不能证明产品市场。先以 U4 交付获得真实需求，再评估是否转 U2。

### P2：验证分发与流量商业化（U3）

优先顺序：
1. 免费单用途工具和真实使用价值；
2. 自有 UI（Side Panel、工具栏、应用目录）中的相关自然推荐；
3. 自营工具 Pro/订阅；
4. 有清晰披露的 SaaS/商品联盟与合作；
5. 人工销售的少量赞助合作；
6. 有真实库存、广告主、归因和政策依据后，再评估广告网络。

不得替换/遮挡原站广告、伪装自然结果、劫持下载、强制跳转、静默改写链接、出售浏览活动数据或依赖未经授权的跨站画像。

### P3：证明交付效率优势（U1）

选取真实且可复现的同类任务，对照传统方式、一般 AI 辅助和 OpenDesk + AI：
- 人工总工时；
- 日历周期；
- AI/API/工具成本；
- 首次验收通过率；
- 缺陷、返工和回归；
- 浏览器/网站兼容；
- 部署与交接；
- 30/60/90 天维护工时。

只有全生命周期总成本和质量都改善，才能把效率优势写进销售承诺。

## 4. 公开市场信号（2026-12-08 本轮观察）

以下是公开页面/第三方汇总的市场信号，不是 OpenDesk 的收入，也不是完整市场规模：

| 来源与观察 | 可支持的判断 | 不能推断 |
|---|---|---|
| Upwork Automation 分类页展示 1,214 条样本职位；可见 CRM/AI automation、内部运营自动化、Shopify+Zendesk 等近期需求 | 自动化需求不限于浏览器扩展；业务流程、CRM、电商和客服值得研究 | 分类结果重叠、含低预算及不相关职位；不能当 1,214 个合格买方 |
| Upwork Business Process Automation 分类页展示 1,261 条；可见 QuickBooks/Shopify 对账、AI bot、运营系统等 | 财务运营、电商核对、内部管理工作流是潜在买方任务 | 职位数不是成交数或市场规模 |
| Upwork Browser Automation 分类页展示 254 条；可见 Shopify API、QA、浏览器自动化等 | 浏览器自动化可作为多个业务领域的交付方式 | 目录样本包含无关职位 |
| Upwork Scripts & Utilities 页面可见跨应用审批 API 集成、AI workflow 固定价 $3,500 等 | API 集成和跨应用流程可能比“扩展开发”标签覆盖更广 | 预算不等于成交或付款 |
| Upwork 公开职位：AI Automation Engineer / multi-agent bid management & CRM integration，页面标示 $2,500 固定价 | 有买方将 AI、投标管理、CRM、营销和运营整合为一个项目 | 单个招聘不能证明行业普遍预算 |
| Pushbuild 对 Freelancer.com 2026-10-22 至 11-20 公开项目的汇总：253 个 Automation 标签项目；190 个有固定预算样本，中位发布预算 $155；60 个已完成项目中位 paid $275 | 自动化订单存在大量小额任务；需过滤低价、拆分 discovery 与完整实施 | 第三方聚合口径、标签可重叠；不能视为独立审计或 OpenDesk 可实现价格 |
| Pushbuild 对 Upwork/Freelancer 2026-11-01 至 12-01 的汇总：59,650 个职位，含自动化、全栈、AI、Shopify、数据等分类 | 综合外包市场可作为需求雷达 | 第三方分类统计，不等于相关开发订单，也不代表成交 |
| Upwork 浏览器自动化人才页显示个别开发者 $30/h、38 jobs、$100K+ earnings | 专业服务市场存在公开收入档案，可用于研究定位与供给 | 个体历史收入不是新手报价保证或平均值 |

来源：
- https://www.upwork.com/freelance-jobs/automation/
- https://www.upwork.com/freelance-jobs/business-process-automation/
- https://www.upwork.com/freelance-jobs/browser-automation/
- https://www.upwork.com/freelance-jobs/scripts-and-utilities/
- https://www.upwork.com/freelance-jobs/apply/Automation-Engineer-Multi-Agent-Business-Automation-Bid-Management-CRM-Integration_~022126937888593550490/
- https://pushbuild.com/research/freelance-demand/workflow-automation/
- https://pushbuild.com/research/freelance-demand/
- https://www.upwork.com/hire/browser-automation-developers/

### 当前最值得验证的需求类别

1. 跨应用审批、数据同步与 API 集成；
2. 电商订单、库存、结算和客服工作流；
3. 企业运营/销售/CRM 自动化；
4. 浏览器 Agent 与复杂网页操作；
5. 现有系统 Bug 修复、功能补齐和维护；
6. MV3 扩展可靠性与网站兼容；
7. 数据采集、清洗、报表和文档处理；
8. 代理商/服务商白标与长期分包。

这些是下一轮采样方向，不是已确认的商业机会排名。

## 5. 下一轮研究怎么做（不再发散）

### 第一轮：30 条高质量采购样本

复用现有：
- `data/outsourcing-source-register.csv`（34 个来源）；
- `data/outsourcing-demand-sample-template.csv`；
- `data/developer-service-provider-template.csv`；
- 已有 `data/outsourcing-demand-samples-r2.3.csv`（UJ-12–UJ-15）；
- R2 报告中 UJ-01–UJ-11。

优先来源：Upwork、Freelancer、Contra、Guru、PeoplePerHour、Workana；Clutch/GoodFirms/服务商官网作为供给和合作补充；政府采购作为长周期观察，不作为首单唯一入口。

30 条目标样本应按任务类型覆盖，而不是按平台平均配额。每条至少记录：
- 原始 URL、职位 ID、发布时间和观察日期；
- 买方行业/国家/历史支出（若公开）；
- 任务原文摘要和业务结果；
- 固定/小时预算、币种、期限；
- 投标/面试/雇佣/授标/付款证据分别记录；
- 技术栈、浏览器触点、API/Workflow/AI 触点；
- OpenDesk 适配能力、未知项、授权/政策风险；
- 预计交付工时和维护潜力。

### 第二轮：排序并准备首单

对样本先按以下规则筛选：
- 买方有具体业务问题，而不是泛泛招聘；
- 预算/支付能力有公开信号；
- 交付范围可在 1–3 周内拆分；
- OpenDesk 现有技术能覆盖主要工作；
- 不依赖未授权网站操作或高风险数据；
- 验收可量化；
- 有维护、后续迭代或重复采购可能。

输出前 5 个候选买方任务、两个可售套餐、报价假设、提案草稿、成本模型和停止条件。不要等到收满 50 条才下判断。

### 第三轮：销售准备而非代替用户联系

可以准备公开职位提案、个性化邮件和服务目录草稿；未经用户授权不得发消息、投递、注册、付款、投广告或联系客户。

## 6. 当前首单假设（待进一步验证）

沿用 R2.3，不把本节视为新价格承诺：
- **Browser Workflow Pilot**：首选；围绕一个具体业务流程做浏览器 + API/Workflow + 人工确认 + 失败恢复 + 操作回执。
- **MV3 Reliability**：较低门槛入口；诊断、故障复现、权限/兼容性检查、修复和回归。
- **AI Browser Agent Engineering**：高价值后续方向；需明确数据边界、站点 allowlist、人工审批和审计，未证明资质前不承诺 HIPAA 等监管合规。

首单报价、工时和贡献毛利继续使用 R2.3 作为待验证假设；每次报价须根据实际需求重新估时，不能把平台低价订单直接套入专业服务套餐。

## 7. 既有研究与文档导航（不要重复建框架）

- 商业生态总图：`../COMMERCIAL-ECOSYSTEM-MAP-R1.zh-CN.md`
- 四大产品宇宙战略：`../../../product/browser-extension-ecosystem/product-universes-strategy-r1.zh-CN.md`
- 商业宇宙 R2：`BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md`
- 商业执行 R2.3：`BROWSER-EXTENSION-COMMERCIAL-EXECUTION-R2.3.zh-CN.md`
- 流量商业化 R1：`BROWSER-TRAFFIC-MONETIZATION-UNIVERSE-R1.zh-CN.md`
- 行业应用组合策略 R1：`BROWSER-APP-PORTFOLIO-AND-VERTICAL-ACQUISITION-STRATEGY-R1.zh-CN.md`
- Marketing Skills 采用策略：`COMMERCIAL-SKILLS-ADOPTION.zh-CN.md`
- 研究状态：`RESEARCH-STATE.zh-CN.md`
- 唯一 OPP/EXP 账本：`../../../product/browser-extension-ecosystem/opportunity-register.json` 与 `commercial-experiments.json`

## 8. 明确不做

- 不再进行历史 13 个 Skills 的质量审计或 A/B 测试；按任务直接使用上游 Skills。
- 不因“完整性”无限增加平台、竞品和样本；先用 30 条高质量需求形成判断。
- 不把浏览器扩展开发作为全部市场边界。
- 不把职位数、预算、报价、商店安装数、供应商收入自述当成 OpenDesk 成交或收入。
- 不先建设完整广告网络、实时竞价、第三方应用交易市场。
- 不批量生成换皮扩展。
- 不绕过登录、验证码、付费墙、访问控制或网站限制；不抓取 LinkedIn。
- 不购买 API/服务、投广告、发送外联或联系客户，除非用户明确批准。
- 不修改唯一 OPP/EXP 账本和历史状态。
- 不在网页端声称已安装本地 Marketing Skills。

## 9. 本轮状态

本文件把既有讨论重新收敛为商业目标、四条路线、U1–U4 分工、需求搜索范围和下一步执行顺序。市场信号是公开桌面研究，不代表客户付款。下一步应继续采集高质量真实买方需求，并将结果回填现有模板和研究状态，而不是再创建新战略框架。
