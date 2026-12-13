# OpenDesk Market Intelligence R1-E｜决策基线与研究治理

**日期：** 2026-12-13  
**任务：** OD-MARKET-INTELLIGENCE-R1-E-DATA-INGESTION-AND-QUALITY  
**状态：** PLAN_READY / EXECUTION_NOT_RUN / NOT_ACCEPTED  
**正式仓库：** https://github.com/shopable-ai/opendesk-browser  
**唯一分支：** main

> 本文固化跨对话不可漂移的事实、边界、数据口径和下一阶段决策。它不是全量市场数据已下载的证明。R1-D 的真实下载/哈希/Parquet/DuckDB/排行榜仍未完成。

## 1. 项目真正要解决的问题

建立一个长期、可复现、证据可追溯的浏览器扩展市场情报系统，帮助 OpenDesk 判断：
- 哪些用户任务已被市场需求验证；
- 哪些产品有真实规模、增长、维护、竞争和商业化信号；
- 哪些缺口值得进一步研究或进入既有产品机会治理；
- 市场数据和用户反馈如何持续更新。

市场数据收集本身不是最终商业目标。不要为了凑数量而制造机会，不要把排行榜直接当立项决定。

## 2. 三层职责必须分开

1. **Market Intelligence（本目录）：** 外部市场事实、数据集、排行榜、竞品、关键词代理指标、评论样本、需求证据和市场机会研究。
2. **Growth Intelligence（growth-intelligence/）：** 获客、公开采购需求、客户、报价、服务套餐、销售、真实付款、渠道、留存和单位经济。其商业主线见 R2.4 / R2.5；不要求 Market Intelligence 先完成 Top1000 才能开展 U4 客户研究。
3. **唯一决策账本：** `docs/product/browser-extension-ecosystem/opportunity-register.json` 与 `commercial-experiments.json`。本目录的 `opportunities.json` 是外部市场证据交接，不是第二套 canonical OPP/EXP。不得自动新增、重编号或修改 GO/HOLD/DEFER/ARCHIVED_STOP。

## 3. 当前权威数据源基线

### 3.1 Extension Tracker：主数据集

官方入口：[数据下载](https://extensiontracker.com/data/) · [方法论](https://extensiontracker.com/methodology) · [使用条款](https://extensiontracker.com/terms) · [Schema](https://data.extensiontracker.com/2026-12-13/SCHEMA.md)

截至 2026-12-13，官网公布的最新发布候选为 2026-12-13：
- extensions Parquet：324,715 行，约 107.8 MB；
- history Parquet：1,467,232 行，约 10.9 MB；
- changes Parquet：886,805 行，约 25.9 MB；
- other-items CSV.gz：112,946 行，约 4.3 MB；
- coverage JSON：约 1.6 KB；SCHEMA：约 12.2 KB。
- 固定发布 coverage 的 extension 状态：live 313,756、removed 9,766、unlisted 940、hidden 253，合计 324,715。官网首页另显示 313,753 live，存在 3 条统计时点差异；固定发布分析必须以下载并校验的 release manifest + coverage + 数据文件为准，不要把首页数字替代发布快照。
- 数据自 2026-09-26 开始；至 2026-12-13 只有 78 天。90 天窗口最早在 2026-12-25 左右才可能形成，而且每个扩展仍需有可用历史基期。
- >=1,000 用户的扩展通常每周检查；其他扩展通常每月检查；新品有额外 7/30 天检查；新版本也会触发检查。每行的 `data_as_of` 才是该扩展数据时点，不能把发布日误当成所有扩展的观测日。
- 历史数据只有每次检查的 users/rating/rating_count；变更文件按字段记录变化。
- 当前 Schema 在 2026-12-08 起加入 `in_app_purchases`。旧记录为空代表未知/未读取，不能自动当 false。
- 状态含 live、hidden、missing、unlisted、removed、pending；用户规模主榜只对 live 集合排序，其他状态单独分析。
- 许可：Extension Tracker 自有数据 CC BY 4.0，可商业复用并需署名 “Data: Extension Tracker (extensiontracker.com), CC BY 4.0”。开发者撰写的扩展名称、摘要、商标、图标等不在该数据许可内；不得将其批量复制到公开派生数据集。公开输出优先使用 extension ID、数值、分类、日期、权限事实和来源链接。
- 不采集评论、完整描述、截图或开发者联系信息；不要把这个数据集当成评论语料。

**缓存/版本防错：** 本轮网页检索读到的数据下载页已显示 2026-12-13，但 Web 对 `latest.json` 的一次读取仍返回 2026-11-29。此现象可能是检索缓存，不足以断言供应方文件错误。下轮本地执行必须同时核对数据下载页、`latest.json`、`index.json` 和固定日期 manifest；如日期/文件清单不一致，先停止并记录 HTTP Date/Age/ETag/Last-Modified、响应内容和时间，再决定发布版本，禁止静默选择旧快照或硬编码日期。

### 3.2 Extmap：辅助市场研究，不是可镜像的原始数据库

入口：[Extmap](https://www.extmap.com/) · [价格](https://www.extmap.com/pricing) · [条款](https://www.extmap.com/terms) · [关键词机会](https://www.extmap.com/chrome-extension-ideas) · [收入估算方法](https://www.extmap.com/blog/make-money-with-a-chrome-extension)

已核公开计划：
- Free：可浏览 Chrome/Firefox/Edge 扩展用户数、评分、增长、历史和排行榜；
- Starter：$9/月，增加收入估算、关键词研究/排名和少量自有产品跟踪；
- Pro：$19/月，增加 API（5,000 requests/day）和更多跟踪。
- 不购买任何付费计划，除非用户单独明确批准。
- 条款允许为自己的业务研究使用，但禁止未经书面同意自动抓取/爬取/批量下载（API 除外）、复制或转发大量数据、转售或建立竞争数据库。API 数据仅供自有研究和业务内部使用，不得转交大量数据或用于未经请求的开发者外联。
- Extmap 收入数字是模型估算，不是披露收入；供应商称其已知收入校验中一半估算误差超过 2.4 倍。只能作为排序/数量级线索，不能进入 `verifiedRevenue`。
- Extmap 的关键词热度不是 Chrome 官方搜索量。其关键词受众/竞争指标来自扩展名称和描述中出现该短语的扩展及其用户；搜索热度信号使用 Microsoft Edge 搜索建议。必须标记为 proxy，不得称为 Chrome 搜索量、月搜索量或真实流量。
- 仅用免费网页进行人工、少量、可引用的单项核验；不批量爬取或把大量 Extmap 数据导入自建库。

### 3.3 其他补充来源

- Chrome Web Store：单品官方事实核验、版本、评分、用户档位、权限和商店描述；没有可直接用于全市场研究的公开查询 API。重要事实要回查官方页面。
- Extension Downloader：公开说明可对最多 100 个 ID 导出元数据；评论导出需登录，单扩展最多 10,000 行，且可能不完整。其评论数据许可/二次使用权尚未核验；在核清条款前仅列候选，不做批量导出。
- Chrome-Stats、Ext Watch 等历史研究保留为交叉核验来源；不重新调查其基础功能、不购买、不突破付费限制。
- Extension Tracker 不提供评论/搜索量；Extmap 也不能替代原始评论。评论、搜索和收入分别寻找合规的独立证据来源。

## 4. 不可混淆的统计口径

- `users` 是商店展示的用户数，Chrome 对大用户量会舍入/分档；不是 DAU、MAU、活跃用户、独立自然人、累计下载或收入。
- 用户数变化可能只是跨越显示档位；报告必须称“商店显示用户数变化”，不能直接称真实用户流失/增长。
- `rating` 是平均评分；`rating_count` 是评分数量；两者都不等于文字评论数量。
- `published_at`、`updated_at`、`first_seen`、`last_seen`、`removed_on`、`data_as_of`、`last_checked_at` 各有含义，不得互换。
- “Last updated”指扩展发布版本更新；“Last checked”指数据源检查时间。
- `in_app_purchases=true` 只表示商店标记有应用内购买，不等于真实付费客户、付费转化或收入；空值是 UNKNOWN。
- `google_flag` 是 Google 更新服务返回的标记，不是研究者独立安全结论；权限字段表示扩展请求/声明的能力，不证明实际滥用。
- publisher_id/business_name/is_trader 可辅助发布者组合分析，但不能只凭开发者显示名称就判定“独立开发者”或“公司品牌”。无法核实一律 unknown。
- 汇总多个扩展的用户数会重复计算同一个人；总和只能叫“扩展用户数合计”，不能叫独立市场人数。

## 5. R1-D 程序审计：真实执行前必须修订/验证

R1-D 的 `extension-tracker-r1d.py` 与 7 项测试已提交，但只通过合成数据测试；真实 Parquet 下载、SHA 校验、DuckDB 查询和排行榜均未执行。下轮先审计并修正：
1. release 发现：不盲信可能缓存的 latest；交叉核对 data page/index/latest/fixed manifest；manifest 文件名、行数、字节、SHA 和 CC BY 4.0 必须全部核对。
2. 原始记录完整性：不能只对投影字段 `SELECT DISTINCT` 后就认为 ID 唯一；先按完整原始记录检测 exact duplicate 与同 ID 冲突，冲突必须 fail closed。
3. 当前值核验：users、rating、rating_count 分别与同 ID + data_as_of 的 history 记录核对；不可只用 users 的匹配标记控制所有增长指标。
4. 增长指标：严格分开 exact 7/30/90-day、至少 N 天前最近一次观测（同时输出真实 elapsed_days）和供应商 users_gained_7d/30d。不能把三者混为精确窗口；90 天基期缺失就 null/NOT_AVAILABLE。
5. 扩充 Schema：纳入 publisher_id、business_name、is_trader、manifest_version、permissions、host_permissions、optional permissions、content_script_matches、pkg_status、esb_allowlist、google_flag、in_app_purchases、users_gained_7d/30d、rank_overall/rank_category、size、data_as_of 等有决策价值的字段；公开输出仍排除开发者文本/名称/联系信息。
6. 并列排名：Top1000 边界的并列项要全部保留，或显式输出 tie_truncated 和边界用户数。
7. 原子输出：先写独立临时目录，所有文件和质量校验通过后原子发布；失败保留隔离日志/部分文件，不覆盖既有成功快照，不以“目录已存在”阻断安全重试。
8. 证据关联：按精确 extension ID 关联 Market Intelligence `opportunities.json`、Growth Intelligence `product-cases.csv`，并核对完整 canonical `opportunity-register.json`/`commercial-experiments.json`；不按名称猜测 ID，不创建或改写 OPP/EXP。
9. quality.json 必须保存实际下载 bytes、实际 SHA-256、manifest 期望值、row count、schema、版本、状态分布、data_as_of 新鲜度、缺失、冲突、孤立历史、计算覆盖率、抽样复核结果和脚本版本/commit。
10. 交叉验证不能只抽任意 20 条；至少做确定性分层样本（头部/中位/长尾、新品、低分、增长正负、缺失/边界）并独立复算，且包含零基数、并列、缺失、当前值不匹配和冲突等边界测试。

## 6. R1-E 本轮唯一主目标

在本地网络可达的 Codex 环境，实际获取并验证 Extension Tracker 最新一致发布，安全地建立私有 DuckDB/Parquet 分析数据，生成可复现的 Top1000 和多维排行榜。不要在本轮同时追求 100 个机会、30 个深度竞品、Growth Intelligence 销售需求或新扩展开发；这些属于后续独立阶段。

### R1-E 成功验收门

- 正式仓库、main、工作树状态已核；不覆盖用户现有改动。
- 发布日期、manifest、许可、固定文件、文件大小和 SHA-256 全部一致。
- 三个 Parquet 的真实行数/Schema 与 manifest/coverage 一致；数据库实际查询成功。
- ID、状态、重复/冲突、缺失、日期、孤立历史均有真实质量报告。
- Top1000 和约定的多维排行榜由真实数据生成；并列和缺失口径正确。
- exact / at-least / provider-reported growth 分开；不能生成虚假的90日结果。
- 与现有 OPP/EXP 的 ID 关联可复现；不新建第二账本。
- 单测、真实数据集成测试、SQLite/独立计算交叉验证通过。
- 原始 Parquet、原始 CSV、数据库、凭证、完整开发者文本不提交 Git；公开仓库只保存必要的小型派生数值/ID/质量报告及 CC BY 署名。
- 任何一步受阻都如实记录错误和已完成阶段，状态保持 PARTIAL / NOT_ACCEPTED；不得用计划、网页样本或合成测试冒充全量数据已完成。

## 7. 后续阶段顺序

- **R1-E：** 完成真实数据获取、质量校验、数据库和排行榜。
- **R1-F：** 根据真实榜单形成候选市场，逐领域研究关键词代理指标、评论、用户痛点、收费、竞争集中度和维护缺口；优先做30个合格深度竞品，而非机械填满100个机会。
- **R1-G：** 将合格证据映射回唯一 OPP/EXP；再交给 Growth Intelligence 或产品研发流程进行购买者、付费、CAC、维护成本和真实商业验证。
- 定时更新只在手动运行稳定、许可与数据完整性验收通过后再设计；不得提前声称已自动化。
