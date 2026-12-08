# GOAL：OpenDesk Browser · 全球真实软件需求挖掘与首单机会筛选 R2.5

任务 ID：OD-BROWSER-COMMERCIAL-DEMAND-MINING-R2.5  
正式仓库：https://github.com/shopable-ai/opendesk-browser  
唯一分支：main  
执行环境：ChatGPT 网页端联网研究 + GitHub 仓库连接；本地工程能力由 OpenDesk Codex 验证。

## 0. 本轮唯一目标

**从全球公开外包市场、企业自动化采购和服务商合作需求中，找到 OpenDesk 能交付、买方有预算、范围可验收、最可能尽快获得首单的真实需求。**

不是继续宏观讨论商业模式，不是继续审计 Marketing Skills，不是收集更多平台，不是批量开发扩展。

用户此前多轮讨论后容易丢失上下文。开始时先用不超过 10 行恢复目标、当前阶段和本轮交付，然后直接执行。

## 1. 先读已有资料，不重复建体系

按顺序读取：

1. `COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md`（本轮商业目标与执行入口）
2. `RESEARCH-STATE.zh-CN.md`（历史状态、已完成/未完成）
3. `BROWSER-EXTENSION-COMMERCIAL-EXECUTION-R2.3.zh-CN.md`（已有采购、套餐、报价和销售材料）
4. `BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md`（竞品和商业研究）
5. `data/outsourcing-source-register.csv`（现有 34 个来源）
6. `data/outsourcing-demand-sample-template.csv`
7. `data/developer-service-provider-template.csv`
8. 已有 `data/outsourcing-demand-samples-r2.3.csv`（UJ-12–UJ-15）
9. R2 报告中已有 UJ-01–UJ-11；禁止重复计数。

唯一 OPP/EXP 账本仍为：
- `docs/product/browser-extension-ecosystem/opportunity-register.json`
- `docs/product/browser-extension-ecosystem/commercial-experiments.json`

**不得修改唯一账本，不得擅自新增/重编号 OPP/EXP，不得改变历史 GO/HOLD/DEFER/ARCHIVED_STOP。**

## 2. OpenDesk 的商业目标与能力边界

沿用 U1–U4，不新建战略分类：

- U1 平台基础设施：浏览器宿主、运行时、扩展框架、Side Panel、Workflow、API、权限、构建、测试、更新。
- U2 应用产品：浏览器扩展、Mini App、Workflow、垂直工具、Micro-SaaS。
- U3 流量与商业化：SEO、应用分发、交叉推荐、联盟、赞助和合作。
- U4 服务与企业：软件外包、旧项目救援、MV3、网页自动化、AI/API 集成、企业实施、维护、白标/OEM。

本轮必须同时考虑三个自动化入口：OpenDesk Browser（浏览器）、OpenDesk（桌面）、Todo-Use（用户定义的手机自动化；仓库归属需核实）。同时把 Shopable Station、Document-to-Markdown、Voice Input、AI Proxy、TimeReview、Pay Person、ScrapyJs 等作为可复用项目资产。详细项目映射见 `BUSINESS-PORTFOLIO-AND-CAPABILITY-MAP-R1.zh-CN.md`。本轮优先 U4 现金流需求；判断能否利用 U1 降低交付成本；重复需求再考虑 U2 产品化；U3 作为获客与长期分发，不抢占首单研究主线。

需求搜索必须跨三端，不得只搜 Chrome 扩展。优先搜索以下真实需求：
- 现有 Web App / SaaS Bug 修复、功能补齐、技术债救援和长期维护；
- Chrome/Edge 扩展、Manifest V2/V3 迁移、兼容性、权限和故障修复；
- Playwright / Puppeteer / Selenium 网页自动化、QA、稳定性和失败恢复；
- CRM、ERP、Shopify、电商、客服、销售和运营工作流；
- API Integration、Google Sheets/Excel/CSV、数据同步、审批和报表；
- AI Workflow、Agent、AI 客服/销售/运营辅助；
- 网页数据采集、清洗、文档处理和系统集成；
- 服务商/代理商的白标、OEM、分包和持续技术维护；
- Shopable Station 企业建站/多语言网站、电子书/文档转换与修复、时间管理、AI Proxy/API 管理、语音输入、收款/商户运营等已有项目可能承接的需求。

不要因为职位标题包含 AI、Automation 或 Chrome 就认定匹配。必须读懂买方实际任务和验收。

## 3. 来源与研究方法

优先复用现有 34 个来源注册表，不新建重复来源清单。优先平台：
- Upwork
- Freelancer
- Contra
- Guru
- PeoplePerHour
- Workana
- Clutch / GoodFirms / 服务商官网（作为服务供给和合作伙伴研究）
- SAM.gov、TED、CanadaBuys、AusTender（作为较长周期采购补充，不作为首单唯一渠道）

允许按需要查看平台公开职位页、公开服务目录、正式采购/授标页和服务商官方价格页。

禁止：
- 抓取 LinkedIn；
- 绕过登录、验证码、付费墙、访问限制或平台技术限制；
- 将搜索摘要当作已核验的原始需求；
- 将职位数、目录数、预算、标价、提案数或客户历史支出当作本项目成交/付款；
- 将职位需求和服务商供给混为一谈。

每条样本尽量打开原始页面，记录原始 URL、职位 ID、发布时间、观察日期、买方国家/行业、需求摘要、预算/币种、期限、买方历史（若公开）、提案/面试/雇佣状态、采购阶段、付款/授标证据、技术要求和访问限制。缺失留空，不猜测。页面失效或无法访问时标记，不用旧摘要伪装当前状态。

## 4. 本轮样本目标：先做 30 条高质量样本

30 条是研究目标，不是硬凑数量。质量不足就少报并说明缺口。

样本必须覆盖不同任务类型，不按平台平均配额：
1. 浏览器扩展/MV3；
2. 网页自动化/浏览器 Agent；
3. API/CRM/ERP/电商集成；
4. AI 工作流/Agent；
5. 现有系统修复/维护；
6. 数据、表格、报表和文档自动化；
7. 白标、分包和代理商合作。

先排除明显低价垃圾、需求模糊、买方身份/权限不清、涉嫌绕过平台限制、无法合理验收的需求。保留少量低价反例作为市场价格边界，不作为首单推荐。

## 5. 每条需求必须进行项目资产适配判断

为每条样本填写：

- 买方购买的业务结果；
- 采购是否明确、预算是否公开；
- OpenDesk Browser / OpenDesk Desktop / Todo-Use / Shopable Station / 其他现有仓库可复用的模块与能力（必须引用真实仓库路径或标记待核）；
- 是否需要新增代码、第三方 API、付费服务或特殊资质；
- 浏览器扩展是否必要，还是 API/脚本/Web App 更合理；
- 预计交付周期和人工工时（明确标注估算）；
- 数据、账号、网站条款、隐私、安全和监管风险；
- 可量化验收标准；
- 维护/复购可能；
- 是否可产品化，以及产品化所需重复需求证据。

不要为了推广某一个平台而强行把所有项目改造成浏览器扩展。按客户任务选择浏览器、桌面、手机、Web/API 或组合交付；选择客户最容易接受、维护成本最低的合理方式。

## 6. 研究结束必须收敛到首单

输出：

1. 目前最值得争取的前 5 个具体需求/买方项目；
2. 最值得优先经营的 3 类需求；
3. 每类需求对应的买方、购买触发、预算证据和竞争情况；
4. 推荐 1–2 个固定范围服务套餐；
5. 报价假设、交付工时、人工/API/平台/测试/返工成本；
6. 贡献毛利情景模型，明确假设，不伪装为实际利润；
7. 验收标准、排除项、变更单和维护方案；
8. 可直接人工审核后使用的 Upwork 提案或合作邮件草稿；
9. 7–14 天实际销售行动和停止条件；
10. 哪些需求值得后续产品化，必须说明重复需求证据。
11. 哪些需求最适合 Browser / Desktop / Mobile 三端独立交付，哪些需要跨端组合？
12. 现有其他项目（Station、文档转换、语音输入、时间管理、AI Proxy、收款工具、爬虫）中哪些可直接形成服务或产品收入？

不要只交付行业分类、平台数量、竞品列表或宏观建议。

## 7. Marketing Skills 使用

上游：https://github.com/coreyhaines31/marketingskills  
固定版本：`b985a4d730746020a35e0cc5b40b41ce09b296d4`

ChatGPT 网页端按任务直接读取并使用相关 Skills，不声称已安装本地 Skills。优先：
- `prospecting` + `prospecting/references/demand-signals.md`
- `customer-research`
- `competitor-profiling`
- `reverse-engineer-marketing`
- `offers`
- `pricing`
- `sales-enablement`
- 必要时 `cold-email`

不再做历史 13 项审计、A/B 测试或完整 53 项逐个审计。Skills 是执行方法，不是交付目标。

## 8. 文件保存要求

将新研究结果增量保存到现有目录：
- 报告：`BROWSER-EXTENSION-COMMERCIAL-DEMAND-MINING-R2.5.zh-CN.md`
- 新增采购样本：`data/outsourcing-demand-samples-r2.5.csv`
- 更新：`RESEARCH-STATE.zh-CN.md`
- 更新：`README.md`

不覆盖 R2.3 原始样本、不删除历史研究、不创建第二套账本。CSV 写入后核对表头列数、每行列数、唯一 sample_id、URL、日期和币种；回读 GitHub main 验证提交结果。

## 9. 执行边界

- 不联系客户、不发送消息、不投递、不注册、不付款、不购买 API/会员、不投广告，除非用户另行明确授权。
- 不做产品工程开发。
- 不更改 OPP/EXP 决策。
- 不把研究目标写成已完成事实。
- 不为了凑满 30 条牺牲质量。
- 先给结论，再给框架，最后给详细证据；避免把用户淹没在大段资料中。
- 所有事实、推断、估算和假设分开标记。

## 10. 最终判断问题

**哪一类公开买方需求，最适合 OpenDesk 利用现有浏览器扩展与自动化能力快速交付，并最有可能在未来 7–30 天内获得第一笔真实付款？**
