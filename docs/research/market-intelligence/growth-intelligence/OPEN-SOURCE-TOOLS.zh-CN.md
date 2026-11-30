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
