# OpenDesk Browser · 商业变现执行 R2.3

> 任务：OD-BROWSER-COMMERCIAL-EXECUTION-R2.3  
> 日期：2026-12-08  
> 分支：main  
> 状态：PARTIAL / NOT_ACCEPTED / PUBLIC_EVIDENCE_AND_SALES_PREPARATION  
> 性质：公开买方需求与竞品价格核查、服务套餐设计、单位经济假设、销售材料准备；没有真实客户联系、合同、付款或交付。

## 0. 决策摘要

### 当前首选路径

**先卖一个范围严格受控的 Browser Workflow Pilot（浏览器业务流程自动化试点），用 MV3 Reliability 作为更容易成交的入口服务；暂不把 HIPAA/PHI 级 AI Agent 项目作为首单主攻。**

排序：

1. **Browser Workflow Pilot — 首要销售方向，U4。** 已出现与具体企业流程直接对应的公开 $2,000 固定价采购：五门店汽车经销商希望把车辆网页数据、Gemini 描述生成、Facebook Marketplace 人工发布、Google Sheets 记录及每日库存差异检查连成流程。该需求与浏览器扩展 + API/Workflow + 人工确认 + 维护的交付形态高度吻合。公开招聘不是成交证明。
2. **MV3 Reliability — 低门槛获客/现金流入口，U4。** 有近期 MV3 bug fix / audit 职位，也有多档 MV3 项目服务商品。范围可以缩小为诊断、修复、权限检查、回归测试和发布交接；应避免与 $15–$80 的极低价单纯迁移商品竞争。
3. **AI Browser Agent Engineering — 高价值但暂缓主动主攻，U4。** 有 HIPAA-ready 浏览器 Agent 的公开长期招聘，预算 $85–$100/h、付费试点、持续维护和严格数据边界；但买方要求医疗隐私、威胁建模、无遥测、Azure 租户交付、PHI 不入日志、合规经验和知识产权转让。没有可证明的医疗合规交付案例前，不应承诺 HIPAA-ready 或接触真实 PHI。可仅以合成数据、只读、allowlist 范围承接非受监管的先导验证。

这三项是本轮销售准备排序，不是新 OPP/EXP，不改变既有 GO/HOLD/DEFER/ARCHIVED_STOP。

## 1. 已采用的上游 Marketing Skills

上游仓库： https://github.com/coreyhaines31/marketingskills  
固定版本：`b985a4d730746020a35e0cc5b40b41ce09b296d4`（53 个 Skill 目录；MIT）。

本轮 ChatGPT 网页端实际读取并采用的 Skills：
- `reverse-engineer-marketing`：将竞品当前产品/定价与增长路径区分，避免把公司简介当增长证据。
- `competitor-profiling`：事实/推断/商业含义分层；未观察到不能写成不存在。
- `customer-research`：从买方原话提取 JTBD、购买触发、替代方案、结果和反证；公开需求不是访谈。
- `prospecting`：采用 Demand-signal 分支，优先找正在公开描述痛点和预算的人，而非先堆企业名单。
- `offers`：围绕买方结果设计交付物、风险降低、范围和保证，不靠营销文案包装弱服务。
- `pricing`：用市场公开价格作为锚点而非直接照抄；先提出可学习的首轮报价，并核算成本。
- `sales-enablement`：销售材料按具体买方、阶段和可证明结果编写；不做无法证明的竞品或性能承诺。
- `cold-email`：只准备个性化短邮件与低摩擦 CTA；本轮不发送。
- `marketing-plan`：按当前团队资源安排渠道、行动、转化事件和停止条件，而不是泛化年度营销计划。

网页端只读取并执行 Skills 工作流，**没有安装本地 Skills**。本地完整 53 项安装仍由 OpenDesk Codex 按官方命令执行；不得把网页读取称为本地安装成功。

## 2. 采购需求与买方证据

证据等级沿用本专题：A=付款/合同/官方交易证据；B=多独立来源交叉验证；C=单一可信公开采购/报价；D=供应商或第三方自述；E=假设。

| 样本 | 买方任务与采购信号 | 预算/期限/状态 | 对 OpenDesk 的含义 | 等级 |
|---|---|---|---|---|
| Upwork：五门店汽车经销商 MV3 + Apps Script | 车辆页字段读取、Gemini 文案、Facebook Marketplace 表单辅助、按门店写 Google Sheets、每日库存 CSV 对账、配置化站点映射、源码归客户所有 | $2,000 固定价；2026-11-30 发布；页面显示 50+ proposals、1 interviewing；可选后续维护 | 与 Browser Workflow Pilot 高度吻合；范围需锁定站点数量、字段、CSV 输入方式和 Facebook 页面稳定性 | C |
| Upwork：HIPAA-ready AI browser agent | Chrome Side Panel + Playwright，访问 EMR/付款方门户、只读采集、结构化结果、审计轨迹；合成数据试点；Azure 租户部署；无遥测/敏感日志；长期维护 | $85–$100/h；30+ h/week；6+ months；paid trial；50+ proposals、7 interviewing；买方历史支出 $255K、9 hires | 证明高价值买方正在采购；合规与安全门槛极高，不能用普通 Agent Demo 代替 HIPAA 经验 | C |
| Upwork：多实例浏览器自动化稳定性 | 10+ Chrome 实例并行、会话稳定、profile isolation、失败重试和日志 | $24–$48/h；1–3 months；页面显示 50+ proposals、47 interviewing | 可作为自动化稳定性与恢复能力服务，但需核实平台条款、账户授权和反滥用边界 | C |
| Upwork：Syncit MV3 元数据/缩略图管线 | TypeScript/MV3、跨域 iframe、SPA、MAIN/ISOLATED world、DRM/CORS 失败回退 | $10 固定价；2026-11-26；页面显示 5–10 proposals、1 hire | 需求技术细节真实具体，但预算明显不能代表合理成本；不应以此低价承接 | C |
| Upwork：MV3 bug fix + permission audit | 现有扩展修 bug、检查权限、JavaScript/TypeScript | 页面显示近期新职位，预算未公开 | 支持诊断/修复作为入口；需要逐条核实客户、预算和交付范围 | C |
| Upwork：扩展自动化服务商品 | 单站点单任务：表单填写、点击流程或提取；测试脚本、安装脚本 | $120/$249/$449，4 天，服务商品价 | 可作为小范围服务市场价格参照，不是买方采购或成交证据 | C |

重要限制：
- Upwork 目录页“89 个 Browser Extension jobs”和“254 个 Browser Automation jobs”是平台搜索目录展示值，不是经过去重的有效采购需求或市场规模。
- 公开预算、报价、投标数和面试数都不能当作成交或付款。
- 本轮不抓取 LinkedIn，不绕过登录、验证码、付费墙或访问限制。
- 现有 R2 报告已有 UJ-01–UJ-11；本轮不把它们与新样本重复计数，也不宣称完成 50 条样本目标。

## 3. 竞品与服务价格证据

| 竞品/服务商 | 公开证据 | 可借鉴之处 | 限制 |
|---|---|---|---|
| JSK Business Solutions | Browser Extension Build 起价 $4,500，2–4 周；含范围定义、MV3、多浏览器、商店提交、隐私披露、源码和商店所有权交接 | 把“交付并可接管”而非“写几段代码”作为卖点；免费 20 分钟初谈；维护另售 | 服务商公开报价，不是客户实际付款证据 |
| ZAWN Technologies | $50/h；固定范围按里程碑报价；强调 MV3、商店审核、权限最小化、每 1–2 周交付可运行软件 | 透明小时锚点、里程碑固定报价、客户仓库所有权 | 服务商报价，不代表 OpenDesk 可直接收取同价 |
| Fiverr Browser Extensions | 类目页 719 个结果；展示多个 $36–$317 起价服务；页面称约 7K 评论 | 供给竞争激烈，低价通用开发商品化；需要突出可靠性、测试、交接和业务流程 | 类目结果、评价总数和起价不能当订单成交额 |
| Fiverr 成本指南 | 浏览器扩展固定价平均 $198.69（平台页面自述） | 说明低价单任务市场存在 | 平台口径与样本范围有限，不能用于企业项目定价 |
| Upwork MV3 产品化服务 | 可见 $399/$599/$899 套餐，4 天交付；另有 $120/$249/$449 单任务服务 | 可将服务拆为清晰 Starter / Standard / Advanced 范围 | 服务商品展示价，不是已成交记录 |

价格结论：低价目录竞争不应成为 OpenDesk 的主战场。专业服务应卖“稳定、可测、可交接、边界明确的业务结果”，而不是“便宜地写一个 Chrome Extension”。JSK $4,500 / 2–4 周和 ZAWN $50/h 为较高端公开锚点；首单可用低于专业服务商的试点价换取买方反馈，但不能低于自己的完整交付成本。

## 4. 三个可销售套餐

### A. MV3 Reliability Check & Fix

**目标买方：** 已有 Chrome/Edge 扩展的 SaaS 团队、独立开发者、产品公司；购买触发包括 MV2/MV3 迁移、Chrome 更新后故障、Service Worker 休眠、权限/审核问题、SPA 或 iframe 兼容问题。

**客户结果：** 明确复现问题、确定根因、修复约定范围内的故障，并交付可重复回归的证据。

| 套餐 | 建议报价（USD） | 周期 | 交付 |
|---|---:|---|---|
| Reliability Diagnostic | $350–$550 | 2–3 个工作日 | 复现报告、权限/生命周期检查、风险清单、修复估算 |
| Focused Fix Sprint | $900–$1,800 | 3–5 个工作日 | 最多 2 个约定缺陷、回归测试、变更说明、构建包 |
| Care Plan | $250–$600/月 | 月度 | 约定工时池、浏览器更新巡检、故障响应和小修；超额另报价 |

**包含：** 单一扩展代码库、约定浏览器版本、最多 2 个已确认缺陷；源码和测试交付。  
**不包含：** 全量重写、未经授权的第三方站点逆向、绕过访问控制、商店审核通过保证、无限次返工。  
**验收：** 双方预先写明复现步骤；目标浏览器上回归通过；无新增高危权限；交付测试结果、构建产物和变更记录。  
**续费：** 月度维护按 3–6 小时工作池计费，未使用工时是否结转须合同约定。

### B. Browser Workflow Pilot（首选）

**目标买方：** 多门店零售/汽车经销商、运营团队、代理商、使用多个网页系统的 SMB；购买触发是员工每天重复复制字段、跨网页录入、更新表格或人工核对状态。

**客户结果：** 把一个具体流程从“人工重复操作”变为“可触发、可检查、可恢复、有人确认”的流程。

| 套餐 | 建议报价（USD） | 周期 | 交付 |
|---|---:|---|---|
| Workflow Discovery & Feasibility | $400–$650 | 2–3 天 | 当前流程图、页面/权限清单、风险、可行性 Demo/验收计划 |
| One-Workflow Pilot | $1,800–$3,000 | 7–10 个工作日 | 一个流程、最多 2 个站点/系统、配置化映射、人工确认、失败提示、操作回执、测试与交接 |
| Operations Care | $350–$900/月 | 月度 | 运行检查、站点变化修复、约定小改动、月度运行报告 |

**包含：** 一个业务流程；客户提供测试账户/样本数据/授权；不超过 2 个网页系统；最多 1 个表格/API 目标；人工确认和失败恢复；源码归客户。  
**不包含：** 无授权抓取、绕过 CAPTCHA/访问限制、自动群发/发布、账号共享、复杂 ERP/CRM 全面集成、24×7 SLA、未批准的付费 API。  
**验收：** 以双方批准的 10–20 条合成或脱敏测试记录执行；字段准确率目标、成功/失败分支、重复执行防护、人工确认、日志不含敏感页面内容；失败时可停止并提供明确原因；交付安装、配置、回滚和维护文档。实际字段准确率阈值应按任务风险书面约定，不做无证据的 100% 保证。  
**续费：** $350–$900/月，按站点数、响应窗口和包含工时定价；新增站点或流程单独估价。

### C. AI Browser Agent Engineering（条件性销售）

**目标买方：** 有明确网页任务、受控数据边界和长期预算的 SaaS/运营团队。医疗、金融、法律等受监管领域必须先验证合规能力和合同要求。

**首个可承接形态：** 非受监管数据、只读、allowlist 网站、合成数据、客户提供模型/API 凭证、人工批准写操作。

| 套餐 | 建议报价（USD） | 周期 | 交付 |
|---|---:|---|---|
| Agent Architecture & Risk Assessment | $750–$1,500 | 3–5 天 | 系统边界、威胁模型草案、数据流、失败模式、PoC 计划 |
| Controlled Agent Pilot | $3,500–$7,500 | 2–4 周 | 一个只读 Agent 流程、allowlist、人工批准、审计事件、测试和部署交接 |
| Engineering & Maintenance | $2,000–$6,000/月起 | 月度 | 按范围的迭代、监控、模型/API 适配和安全回归 |

**不允许承诺：** HIPAA 合规、SOC 2、医疗级安全或法规认证，除非有可证明的合规体系、合格人员、合同和独立验证。不得把“HIPAA-ready”当普通宣传词。真实 PHI 不进入本轮试点。

## 5. 贡献毛利模型（显式假设，不是实际利润）

计算口径：
`贡献毛利 = 合同收入 - 直接交付人工成本 - AI/API/云成本 - 测试/外部成本 - 平台/支付费用 - 预计返工准备`

为避免把创始人劳动当作免费，本轮用 **$35/小时内部影子人工成本**作计划假设；它不是工资、市场薪酬或实际账单。平台费按合同额 10% 作保守规划假设，实际以平台当期费率为准。未计所得税和固定管理费用。

| 套餐示例 | 收入 | 人工 | API/云/测试 | 平台/支付假设 | 返工准备 | 预计贡献 | 贡献率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Diagnostic $450 / 6h | $450 | $210 | $15 | $45 | $35 | $145 | 32.2% |
| Fix Sprint $1,200 / 18h | $1,200 | $630 | $35 | $120 | $70 | $345 | 28.8% |
| Workflow Pilot $2,400 / 30h | $2,400 | $1,050 | $60 | $240 | $120 | $930 | 38.8% |
| Agent Pilot $5,000 / 65h | $5,000 | $2,275 | $250 | $500 | $250 | $1,725 | 34.5% |

以上是报价决策模型，不是已经实现的毛利。若超出工时，毛利会迅速下降；因此必须在签约前做需求冻结、变更单和测试数据约定。直接获客不应机械计入 10% 平台费，可将该项替换为实际支付处理费和销售成本。

**首单建议：** Workflow Pilot 先报 $2,400 固定范围；如果客户预算敏感，先卖 $500 左右 Discovery，而不是把完整项目砍到 $500。目标交付不超过 30 小时；超出范围先变更报价。若客户要求超过 2 个站点、真实敏感数据、无人工确认或无法提供合法授权，暂停报价。

## 6. 获客路径与行动标准

### P0：Upwork（首要渠道）

- **买方：** 正在发布 MV3 修复、浏览器自动化、表格/CRM/网页流程集成项目的企业或产品团队。
- **行动：** 每天人工筛选 5–8 条新职位；只对任务范围、预算、买方历史和授权边界清楚的职位投递。使用客户原始措辞定制 100–180 字开场 + 方案/里程碑/验收 + 相关作品。
- **成本：** 初期现金成本 $0–$50/周的 Connects 预算上限建议；没有批准不购买 Connects 或付费会员。先用可用免费额度。
- **转化事件：** 合格回复 → 需求澄清 → 付费 Discovery/Trial → funded milestone → 实际付款。
- **停止条件：** 连续 20 个高匹配、个性化提案无有效回复，暂停并调整 ICP、样例和报价；不以投递数量自我安慰。

### P1：直接服务商/代理商合作

- **买方：** 已经承接 SaaS、自动化、营销运营、IT 服务的代理商和小型开发工作室；他们需要浏览器扩展/MV3/网页自动化的白标或溢出交付能力。
- **行动：** 从现有 34 来源注册表中的 Clutch、GoodFirms 和服务商官网选 10 家，逐家核实是否有浏览器扩展/自动化项目；准备白标交付说明、NDA/IP 归属和响应 SLA。
- **成本：** 研究与人工时间；不购买目录名单。
- **转化事件：** 技术负责人回复 → 合作范围确认 → 付费分包试单。
- **停止条件：** 10 家定向联系（经用户另行批准后）无 2 次有效沟通，改细分行业或合作报价；本轮不自动联系。

### P2：Fiverr / Upwork Project Catalog / Contra

- **买方：** 需求边界小、希望固定价购买的个人开发者和 SMB。
- **行动：** 发布两个独立产品化服务：MV3 Reliability Diagnostic、One-Workflow Browser Automation Pilot；展示明确交付和排除项，不用“任何扩展/任何网站”式泛化服务。
- **成本：** 上架时间和平台费用；先确认平台收费，不开付费会员。
- **转化事件：** 合格咨询 → 付费订单 → 评价/复购。
- **停止条件：** 30 天无合格询盘，暂停优化关键词与样例，不持续投入广告。

### 暂不优先：付费广告、赞助广告网络、第三方 CRX 下载站

这些方向依赖库存、用户规模、广告主预算、归因和平台政策，不能比直接向已有采购需求的买方卖服务更快形成首单。

## 7. 销售材料

### 7.1 服务定位（一句话）

We build reliable browser workflows and Manifest V3 extensions that remove repetitive work from the web apps your team already uses — with testing, human approval, failure recovery, and a clean handoff.

### 7.2 Upwork 服务简介

**Title:** Manifest V3 Browser Automation & Workflow Reliability

**Description:**
I help teams turn repetitive browser work into reliable, testable workflows.

Services include:
- Chrome / Edge Manifest V3 extension fixes and migrations
- Browser workflows connected to Google Sheets and approved APIs
- Page data extraction and form assistance with explicit user approval
- Playwright end-to-end tests, failure handling, and handoff documentation
- Ongoing compatibility and maintenance support

Every engagement starts with a defined scope, target URLs, permission review, and acceptance checklist. You keep the source code and project accounts. I do not bypass CAPTCHAs, access controls, or site restrictions, and I do not automate publishing or sensitive actions without explicit approval.

**Typical first engagement:** a fixed-scope diagnostic or one-workflow pilot. Final price depends on the target sites, permissions, integrations, and test cases.

### 7.3 首选提案草稿：经销商/多站点运营流程

Hi,

I can help scope and deliver the first version of this workflow as a small, testable MV3 extension plus Google Apps Script.

I would split it into three milestones:

1. **Workflow lock:** confirm the five source sites, required vehicle fields, the inventory CSV format, each store's Sheet mapping, and the exact Facebook handoff behavior.
2. **Pilot build:** implement one representative site first, generate the description through your supplied Gemini key, write the listing record to the correct Sheet, and keep the final publish action with the salesperson.
3. **Rollout & handoff:** add the remaining approved site mappings, test inventory price/sold status changes against sample CSVs, and deliver the source, configuration guide, and live walkthrough.

I would keep site mappings in configuration, avoid collecting photos, and make failures visible rather than silently continuing. Before quoting the full rollout, I suggest a paid discovery/pilot milestone using sample vehicle data.

A few points to confirm: are the five dealer sites structurally similar, and can you provide sample pages plus a representative inventory CSV?

Best,

### 7.4 冷邮件草稿（仅供人工审核，不发送）

Subject: A small browser workflow your team may not need to build in-house

Hi {{FirstName}},

I noticed {{Company}} works across {{specific web tools / repeated workflow}}. If your team is still moving the same fields between browser pages and spreadsheets, I may be able to help with a small Manifest V3 workflow rather than a larger software project.

I usually start by mapping one process, confirming the site permissions and failure cases, then pricing a short pilot with a clear handoff.

Would it be useful if I sent over a one-page scope for one workflow?

Best,  
{{Sender}}

不得批量发送；每封必须基于真实业务信号个性化，并遵守当地营销和隐私规则。

## 8. 7–30 天行动计划

| 时间 | 行动 | 完成标准 |
|---|---|---|
| Day 1–2 | 从现有仓库项目中选 2 个可公开展示的真实浏览器工程案例；制作短演示、架构/权限边界和测试回执 | 不虚构客户、不泄露敏感数据；每个案例有可复现步骤 |
| Day 2–4 | 准备 MV3 Diagnostic 与 Workflow Pilot 两个销售页面/平台服务描述 | 固定范围、报价、排除项、验收和维护选项完整 |
| Day 3–7 | 每日筛选 5–8 条 Upwork 新职位，提交 1–2 个高匹配提案 | 记录职位 URL、预算、买方质量、提案、回复和下一步 |
| Day 5–10 | 从现有注册表筛选 10 家潜在代理商/集成商，形成合作名单 | 每家有具体业务匹配和公开商务入口；联系需另行批准 |
| Day 8–14 | 对真实回复开展需求澄清，优先销售付费 Discovery | 至少争取 2 次有效需求沟通；不是保证成交 |
| Day 15–21 | 根据买方反馈修订报价、范围和交付成本；如获授权再开展付费试点 | 合同、里程碑、验收和数据授权书面化 |
| Day 22–30 | 复盘提案回复率、Discovery 付费率、工时偏差、贡献毛利和维护意愿 | 决定继续、调价、缩窄 ICP 或停止 |

## 9. 关键风险与停止条件

1. **无可证明案例：** 仓库源码和 Demo 不等于客户交付案例。销售材料只能称“工程样例/演示”，不能称客户成果。
2. **网站规则与自动化风险：** 逐站确认客户授权、服务条款、API 和允许的操作；不绕过 CAPTCHA、登录或访问限制。
3. **社交平台发布风险：** Facebook Marketplace 的自动化规则和页面稳定性需单独核验；默认由人完成最终发布。
4. **AI Agent 安全：** 页面内容可能含 prompt injection；Agent 必须限制 allowlist、工具权限、数据出口和日志，不把网页内容当可信指令。
5. **医疗/敏感数据：** 未有证据前不接真实 PHI，不宣称 HIPAA-ready；先合成数据和只读验证。
6. **固定价超范围：** 站点 DOM 变化、额外流程、账号/权限问题必须走变更单；否则贡献毛利迅速转负。
7. **没有回复：** 20 个高匹配提案无有效回复即调整；30 天无合格询盘停止当前平台描述并重定位。
8. **单位经济失败：** 两个连续项目实际人工+API+平台+返工成本超过合同额 70%，暂停固定价套餐，重新估时或转小时/阶段报价。
9. **维护负担：** 若月维护费无法覆盖预留工时和响应责任，不卖无限维护或 24×7 SLA。

## 10. 尚未验证的事项

- 尚未获得任何 OpenDesk 商业客户付款、合同、成交或复购证据。
- 尚未联系本轮样本买方；没有授权，不发送邮件或平台消息。
- 尚未验证 OpenDesk 在同一工作流上相较传统开发的总工时、质量和返工优势。
- 尚未实测任何上述报价的成交接受率。
- 尚未获得客户可公开授权的案例、评价或可引用指标。
- 尚未完成 50 条近期采购样本或 10 家服务商深度比较；本报告不声称完成目标数量。
- 未修改 OPP/EXP 唯一账本；未新增实验 ID、未改变历史决策。
- 未购买 API、广告、平台会员或数据服务；未发布广告、未联系客户、未部署产品。

## 11. 参考来源

### 买方需求
- Upwork：五门店经销商 MV3 + Apps Script，$2,000 固定价（2026-11-30）：https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Manifest-Google-Apps-Script-Automation-for-Dealership-Group_~022127522267782847712/
- Upwork：HIPAA-ready AI browser agent，$85–$100/h、付费试点和长期维护：https://www.upwork.com/freelance-jobs/apply/Build-HIPAA-ready-browser-agent-Chrome-side-panel-Playwright-Claude-OpenAI_~022107321039009011461/
- Upwork：多实例 browser automation，$24–$48/h：https://www.upwork.com/freelance-jobs/apply/Browser-Automation-Specialist-Parallel-Workflow-Session-Stability_~022120849319729993210/
- Upwork：Syncit MV3 提取管线，页面显示 $10：https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-TypeScript-Manifest-Media-Metadata-Thumbnail-Extraction-Pipeline_~022125940783664545633/
- Upwork：近期 MV3 bug fix / permission audit 职位目录：https://www.upwork.com/freelance-jobs/full-stack-development/

### 服务商与定价
- JSK Browser Extension Build：https://jskbusinesssolutions.com/offers/browser-extension/
- JSK pricing：https://jskbusinesssolutions.com/pricing/
- ZAWN Chrome extension development：https://www.zawntechnologies.com/chrome-extension-development.html
- Fiverr Browser Extensions：https://www.fiverr.com/categories/programming-tech/software-development/browser-extension
- Fiverr Chrome extension developer cost guide：https://www.fiverr.com/resources/guides/costs/chrome-extension-developer
- Upwork MV3 productized service：https://www.upwork.com/services/product/development-it-a-custom-chrome-and-edge-mv3-browser-extension-2126273914949258340
- Upwork one-task automation service：https://www.upwork.com/services/product/development-it-a-custom-chrome-extension-that-automates-your-repetitive-browser-work-2127703754609199821

### Skills
- https://github.com/coreyhaines31/marketingskills/tree/b985a4d730746020a35e0cc5b40b41ce09b296d4/skills
- https://github.com/coreyhaines31/marketingskills/blob/b985a4d730746020a35e0cc5b40b41ce09b296d4/skills/prospecting/references/demand-signals.md

---
