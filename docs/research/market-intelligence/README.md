# OpenDesk Browser · 市场与商业研究入口

## 0. 当前市场数据研究入口（2026-12-13）

- **R1-E 决策基线：** [R1-E-DECISION-BASELINE.zh-CN.md](R1-E-DECISION-BASELINE.zh-CN.md) —— 已固化最新 Extension Tracker 发布、Extmap 使用边界、R1-D 代码审计缺口和阶段边界。
- **R1-E 本地 Codex 执行提示词：** [NEXT-PROMPT-MARKET-INTELLIGENCE-R1-E.zh-CN.md](NEXT-PROMPT-MARKET-INTELLIGENCE-R1-E.zh-CN.md) —— 唯一下一步：在真实本地网络环境下载、校验并运行最新全量数据。
- 当前最新公开发布候选为 2026-12-13；**真实 Parquet 下载、SHA、DuckDB、Top1000 尚未完成**。本轮只完成研究基线和执行提示词，不把网页清单当成已入库数据。
- 若目标是找客户、采购需求、销售与真实收入，请转到下方 Growth Intelligence；R1-E 不作为 U4 首单前置条件。

本目录包含两条相关但职责不同的研究线。**如果目标是赚钱、寻找客户、销售服务或研究浏览器商业化，请优先进入 Growth Intelligence；不要从 Extension Tracker 的数据工程任务开始。**

## 1. 当前商业变现主线（优先入口）

目录：[growth-intelligence/](growth-intelligence/README.md)

建议阅读顺序：

1. [商业目标与执行导航 R2.4](growth-intelligence/COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md) —— 为什么做、四条商业路线、U1–U4 和当前执行顺序。
2. [研究状态](growth-intelligence/RESEARCH-STATE.zh-CN.md) —— 已完成、未完成、历史决策和下一步交接。
3. [商业执行 R2.3](growth-intelligence/BROWSER-EXTENSION-COMMERCIAL-EXECUTION-R2.3.zh-CN.md) —— 公开采购样本、服务套餐、报价假设、成本模型和销售草稿。
4. [商业宇宙 R2](growth-intelligence/BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md) —— 竞品、商业模式、浏览器扩展服务和市场背景。
5. [流量商业化 R1](growth-intelligence/BROWSER-TRAFFIC-MONETIZATION-UNIVERSE-R1.zh-CN.md) —— U3 流量、推荐、联盟、赞助和用户价值。
6. [行业应用组合 R1](growth-intelligence/BROWSER-APP-PORTFOLIO-AND-VERTICAL-ACQUISITION-STRATEGY-R1.zh-CN.md) —— 从已验证需求发现垂直应用和产品组合。
7. [R2.5 下一轮执行提示词](growth-intelligence/NEXT-PROMPT-COMMERCIAL-DEMAND-MINING-R2.5.zh-CN.md) —— 在新对话中继续全球采购需求挖掘。

数据入口：
- [现有 34 个来源注册表](growth-intelligence/data/outsourcing-source-register.csv)
- [采购需求样本模板](growth-intelligence/data/outsourcing-demand-sample-template.csv)
- [服务商比较模板](growth-intelligence/data/developer-service-provider-template.csv)
- [R2.3 新增采购样本 UJ-12–UJ-15](growth-intelligence/data/outsourcing-demand-samples-r2.3.csv)

## 2. 浏览器扩展市场数据研究（独立数据任务）

本目录的 [RESEARCH-STATE](RESEARCH-STATE.zh-CN.md) 及 R1-A/R1-B/R1-C/R1-D 记录，主要追踪扩展商店数据源、历史快照、Parquet/DuckDB 和 Top1000 市场数据。

该任务仍有下载、许可、哈希校验和数据处理缺口。**它不是寻找第一个企业服务客户的前置条件**，不要让它阻塞 U4 采购需求挖掘。

## 3. 战略和账本边界

- 四大产品宇宙沿用 U1 平台基础设施、U2 应用产品、U3 流量与商业化、U4 服务与企业。
- 唯一 OPP/EXP 账本位于 `docs/product/browser-extension-ecosystem/`：
  - `opportunity-register.json`
  - `commercial-experiments.json`
- 本目录报告保存证据、研究、假设和执行交接；不建立第二套机会账本。
- 不把职位、预算、报价、目录数量、安装量、供应商自述当成 OpenDesk 的真实收入或成交。
- 不未经授权联系客户、投递、发送邮件、投放广告、付款或启动工程开发。


## 2026-12-08 · 项目资产地图新增

- Growth Intelligence 新增 [项目资产与三端自动化地图](growth-intelligence/BUSINESS-PORTFOLIO-AND-CAPABILITY-MAP-R1.zh-CN.md)，用于区分 OpenDesk Browser、OpenDesk Desktop、Todo-Use 手机自动化及其他项目。
- 新对话继续执行时，请从 Growth Intelligence README 的阅读顺序进入 R2.4 总目标、项目资产地图和 R2.5 执行提示词；不要仅凭目录文件名判断项目已完成或已验证。


## 灰色产业与自动化商业生态研究

- OpenDesk Browser 的 Growth Intelligence 中保存了两个分阶段研究提示词：第一阶段独立产业研究，第二阶段现有工程资产匹配与合法商业机会排序。详见 [Growth Intelligence README](growth-intelligence/README.md)。
- 这不是已批准的新顶级知识宇宙；VizTell Business Universe 当前阶段约束不变。
