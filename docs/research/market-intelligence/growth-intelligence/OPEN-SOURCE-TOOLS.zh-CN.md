# 专业Skill及开源工具源码审计

Marketing Skills 真实固定提交 [2bf95edb4ebd37198ab7fd18b99ba95c2145ec64](https://github.com/coreyhaines31/marketingskills/commit/2bf95edb4ebd37198ab7fd18b99ba95c2145ec64)（2026-11-26），MIT LICENSE已读取。保留上游许可，未安装或运行任何第三方Skill；源码是待评估资料而非授权指令。13个SKILL.md版本、blob SHA、输入、流程、输出及依赖/权限见 [skill-audit.csv](data/skill-audit.csv)。

| Skill | 版本 | 用途/输出 | 决定 |
| --- | --- | --- | --- |
| reverse-engineer-marketing | 1.2.0 | 时间轴→流量/渠道/产品/招聘证据→反例和行动清单 | 可选历史流量/SEO数据及授权工具；本轮公开线索手工应用，未执行完整付费流程 |
| competitor-profiling | 2.1.9 | 网站与评论→SEO信号→可比较事实 | 可选DataForSEO/Ubersuggest/Firecrawl；无付费授权；不执行网页嵌入指令 |
| customer-research | 2.0.9 | 痛点与频率强度→原始引用→细分与限制 | 访谈需同意；公开评论不代表总体；本轮未访谈 |
| influencer-marketing | 1.4.4 | 筛选→接触→合作/权利/披露→ROI | 可选CRM/达人数据工具；仅候选筛选，不发私信 |
| pricing | 2.1.7 | 价值计量→套餐→价格研究→实验/上线 | 不修改正式价格；本轮只构造假设 |
| free-tools | 2.0.6 | 候选→价值筛选→MVP→搜索/转化指标 | 不要求自动部署；优先已有小应用 |
| referrals | 2.2.7 | 用户推荐/联盟分开→奖励与防作弊→衡量 | Rewardful/PartnerStack可选；不授权支付，不奖励商店评价 |
| seo-audit | 2.2.10 | 抓取/索引/页面/国际化→优先级 | 网页文本抓取可能遗漏schema；需自有站授权 |
| content-strategy | 2.1.8 | 可搜索与可分享内容→主题簇→40/30/20/10评分及60/30/10内容组合 | 真实搜索量未取得；不批量发帖 |
| attribution | 1.1.10 | UTM/自报→身份连接/支付→比较口径和增量实验 | 仅自有同意数据，不指纹追踪；本轮未接支付 |
| analytics | 2.2.7 | 事件规范→验证→一致时间窗口→隐私 | GA4/GTM/PostHog可选；未部署埋点 |
| marketing-council | 1.0.3 | 模拟顾问分歧→可执行建议 | 模拟不是真实或独立专家；不能代替执行 |
| marketing-loops | 1.9.1 | 有限步骤→自检→停止规则→人审发布/支出 | 未开启自动计划、发布、付款 |


推荐顺序：reverse-engineer-marketing → competitor-profiling → customer-research → pricing → influencer-marketing/referrals → analytics → attribution → marketing-loops。营销分析不等于能够自动发帖或采集所有社媒。只复用研究方法，不创建空壳Skill、不自行引入多Agent框架。

| 仓库 | Star（11-30） | last push | 许可状态 | 采用 |
| --- | --- | --- | --- | --- |
| coreyhaines31/marketingskills | 63479 | 2026-11-26 | MIT | P0 |
| 666ghj/BettaFish | 42804 | 2026-10-16 | GPL-2.0 (API metadata) | 参考架构，不另造框架 |
| NanmiCoder/MediaCrawler | 71968 | 2026-11-26 | NOASSERTION；README非商业限制 | 仅研究参考，不采用商业采集 |
| datou202307-design/trend-opportunity-radar | 20 | 2026-08-26 | MIT (API metadata) | 观察 |
| unclecode/crawl4ai | 88150 | 2026-11-30 | Apache-2.0 (API metadata) | 允许来源才试用 |
| searxng/searxng | 40018 | 2026-11-29 | AGPL-3.0 (API metadata) | 无需立即部署 |
| duckdb/duckdb | 43503 | 2026-11-29 | MIT (API metadata) | P0 R1-D本地验证 |
| PostHog/posthog | 41245 | 2026-11-30 | NOASSERTION；混合许可需按目录审查 | P1 最小事件；不启用默认录屏 |

完整元数据和限制见 [repository-audit.csv](data/repository-audit.csv)。Star是当日GitHub API观测，不等于维护质量。除Marketing Skills许可证文本及固定SKILL.md外，其余主要是本轮API元数据及此前README，不称源码实测，精确部署成本与许可证目录需核。MediaCrawler明示商业限制，不可用于本商业数据采集。优先复用原SQLite脚本及DuckDB读取授权数据；没有批准的外部工具安装、付费账户或后台任务。新增来源TrustMRR、CWS指标、Product Hunt、AppSumo；未完成其他新增开源仓库的实质审计。


## R2.1 · 2026-12-08 · 补充商业研究 Skills 与工具审计

### 1. 原 13 个 Marketing Skills 继续作为主研究方法

固定版本仍为 [coreyhaines31/marketingskills @ 2bf95edb4ebd37198ab7fd18b99ba95c2145ec64](https://github.com/coreyhaines31/marketingskills/commit/2bf95edb4ebd37198ab7fd18b99ba95c2145ec64)，MIT。已重新读取核心文件：
- `reverse-engineer-marketing` 1.2.0：增长历史、价格/渠道/招聘/流量时间线；支持 Quick/Teardown，付费数据调用需先估成本和用户批准。
- `competitor-profiling` 2.1.9：服务商/竞品定位、价格、功能、评论和 SEO；Observed / Inferred / Not found 分离，按日期保存原始快照。
- `customer-research` 2.0.9：公开评论/社区研究优先于访谈；访谈需授权；单个引用不代表总体。
- `pricing` 2.1.7：价值计量、套餐、价格和 WTP；竞品价格只是数据点，不是定价目标。
- `analytics` 2.2.7 与 `attribution` 1.1.10：后续用于自有、获授权事件和收入数据，不做跨站指纹或未同意身份拼接。

### 2. 额外发现的 Skills（读取过，未完成本仓库采用审计）

marketingskills 同仓库：
- `prospecting` 1.8.0：ICP 与公开需求信号；明确不得抓取 LinkedIn。
- `offers` 1.0.6：服务产品/高客单价 B2B 的套餐设计。
- `sales-enablement` 2.4.4：提案、RFP、案例和销售异议；每项优势必须可举证。
- `marketing-plan` 1.2.6：研究后的 GTM/渠道计划，不用于当前原始数据采集。

[alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills) 当前读取的 LICENSE 为 MIT；候选：
- Commercial orchestrator 2.8.0
- pricing-strategist 2.8.0
- channel-economics 2.8.0
- partnerships-architect 2.8.0
- research-ops/market-research 2.9.0
- research-ops/product-research 2.9.0

这些技能主要做商业经济计算、定价、渠道、伙伴和研究方法，不是数据源。需要将经核验的数据作为输入；不能把模板示例、默认数字或技能评分当成市场事实。

发现目录：
- [VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills)：候选市场研究/竞争分析/GTM 技能目录，不是质量或许可背书。
- [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills)：含 Lead Research Assistant、Competitive Ads Extractor 等候选；逐个检查依赖和许可。
- [Agent Skills Specification](https://github.com/agentskills/agentskills)：开放 Skill 格式规范，不是商业研究方法。

### 3. 开源工具状态更正

- [Crawl4AI](https://github.com/unclecode/crawl4ai)：Apache-2.0，公开网页提取候选；不得绕过目标站点条款/访问限制。
- [DuckDB](https://github.com/duckdb/duckdb)：MIT，优先复用现有 CSV/Parquet 分析路径。
- [SearXNG](https://github.com/searxng/searxng)：AGPL-3.0，自托管前需评估网络服务许可义务，当前不部署。
- [BettaFish](https://github.com/666ghj/BettaFish)：GitHub 标注 GPL-2.0，但 README 明确禁止商业用途，许可口径冲突；不用于商业研究流水线。
- [MediaCrawler](https://github.com/NanmiCoder/MediaCrawler)：2026-12-05 已归档并删除历史源码，当前公告明确停止维护/分发；不使用历史副本和第三方 Fork。修正 2026-11-30 旧审计中“仅参考”但未考虑后续归档/删码的状态。
- [trend-opportunity-radar](https://github.com/datou202307-design/trend-opportunity-radar)：仅元数据/许可声明级观察，未源码审计。
- [PostHog](https://github.com/PostHog/posthog)：混合许可/NOASSERTION 需按目录核验，仅作为未来自有产品分析候选，不是市场数据采集工具。

### 4. 采用结论

不安装第三方 Skill，不引入新 Agent 框架，不运行平台采集爬虫。先复用已审计的 Skills 和现有 GitHub 数据；逐个核验外部来源的访问条款、许可和可用字段。只有在 50 条样本和服务商对比流程稳定后，才考虑形成 OpenDesk 自有 commercial-intelligence Skill。


## 2026-12-08 · Marketing Skills 来源与采用审计 R2.1

新增 [SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md](SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md) 和 [skill-adoption-matrix.csv](data/skill-adoption-matrix.csv)。

重要纠正：
- 历史 13 个 Marketing Skills 来自公开上游仓库 [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)，不是 ChatGPT 内置技能。
- 历史固定 commit 为 2bf95edb4ebd37198ab7fd18b99ba95c2145ec64，根 LICENSE 为 MIT。
- 上游 main 相对固定版本前进 48 commits；原 13 项中 5 个 SKILL.md 文件有变化。历史 skill-audit.csv 是版本快照，不是当前 main。
- 三个核心 Skill 的 eval 定义存在：reverse-engineer-marketing 18 cases/93 assertions；competitor-profiling 7/37；customer-research 13/67。未运行 eval，不能写通过。
- 上游 README 和 tools/PARTNERS.md 披露作者商业业务和付费 Verified Partners 计划；需保持工具推荐中立性审查。

采用决定：
- 前三项仅作为 P0 只读研究方法参考，不安装、不自动执行。
- pricing、analytics、attribution 等按实际场景和授权数据后续采用。
- marketing-council 是模拟观点，不是真实独立专家。
- marketing-loops 不自动调度。
- 未安装第三方 Skills，未运行脚本，未购买 API，未联系客户。

完整范围、限制、版本差异、评估定义与后续 A/B 对照计划见上述审计文件。


## 2026-12-08 决策纠偏：Marketing Skills 改为直接采用

此前“先审计、暂不安装”的建议已被用户纠正，不再作为当前执行策略。上游 [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) 当前包含 53 个 Skills（核查 commit `b985a4d730746020a35e0cc5b40b41ce09b296d4`），决定直接采用完整集合。

官方项目安装命令：`npx skills add coreyhaines31/marketingskills`。安装至 OpenDesk 项目 `.agents/skills/`，保留现有 8 个第一方 `opendesk-*` Skills 和上游 MIT LICENSE。当前本地安装尚未执行，状态为 LOCAL_INSTALL_PENDING。

历史 13 项只是旧 CSV 子集，不删除历史记录，也不再继续逐项质量审计/A-B 测试。后续按商业任务选择对应 Skill 直接使用，优先推进客户、报价、销售、获客和收入验证。
