> **状态变更（2026-12-08）：本审计文档已被 [COMMERCIAL-SKILLS-ADOPTION.zh-CN.md](COMMERCIAL-SKILLS-ADOPTION.zh-CN.md) 取代为执行策略。不要继续执行本文第 8–9 节的 Skill 逐项审计和 A/B 测试计划。本文仅保留为历史来源/版本核查记录；当前决定是直接采用上游完整 53 个 Marketing Skills，优先推进商业变现。**

# Commercial Intelligence Toolkit · 第三方 Marketing Skills 来源、质量与采用审计

> 任务：OD-COMMERCIAL-SKILLS-QUALITY-AUDIT-R2.1  
> 核查日期：2026-12-08  
> 状态：SOURCE_AND_CORE_SKILL_REVIEW_COMPLETE / FULL_13_SKILL_AUDIT_NOT_COMPLETE / EVAL_NOT_RUN / NOT_ACCEPTED_AS_PRODUCTION_TOOLING  
> 研究对象：历史选入 OpenDesk Growth Intelligence 的 13 个 Marketing Skills 及其上游仓库。  
> 重要边界：本文件是来源与文档级审计，不代表已安装、运行、自动化验收或通过独立专家评审。

## 0. 核心结论

**这 13 个 Skills 确实来自一个公开 GitHub 开源仓库，但“找到并审阅 SKILL.md”不等于“证明质量合格”，也不等于“应该全部安装”。**

上游：
- 仓库：[coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)
- 固定历史版本：[commit 2bf95edb4ebd37198ab7fd18b99ba95c2145ec64](https://github.com/coreyhaines31/marketingskills/commit/2bf95edb4ebd37198ab7fd18b99ba95c2145ec64)
- 上游许可：固定版本根目录 LICENSE 为 MIT。
- 上游主要目录：skills/<skill-name>/SKILL.md；部分技能还有 references/、scripts/、evals/。
- 上游 README 自述支持 Claude Code、OpenAI Codex、Cursor、Windsurf 和兼容 Agent Skills 规范的 Agent；这是项目方兼容性声明，不是本项目逐一安装测试的结果。

本轮对固定 commit 与上游 main 做 GitHub compare：
- main 比历史固定 commit 前进 48 个 commit。
- 13 个被选 Skills 中，5 个 SKILL.md 文件在 main 上发生修改：analytics、attribution、marketing-council、pricing、seo-audit。
- 其中 pricing、analytics、attribution、seo-audit 的版本号有更新；marketing-council 文件内容有变化，但版本号仍为 1.0.3。
- 因此，2026-11-30 的历史 skill-audit.csv 是一个可追溯快照，不应继续被称为“当前最新版本”。

### 采用裁决

1. **不安装或启用全部 13 个 Skills。**
2. 先将 3 个核心 Skills 作为只读研究方法参考：reverse-engineer-marketing、competitor-profiling、customer-research。
3. pricing、offers、prospecting、sales-enablement 等作为后续商业服务研究的辅助候选，先审核再用。
4. analytics 和 attribution 仅在 OpenDesk 自有且获授权的一方数据中使用；不用于跨网站指纹识别或未经同意的用户画像。
5. marketing-council 只能生成“模拟观点”，不能包装成真实独立专家意见。
6. marketing-loops 是工作流设计方法，不代表已经授权创建定时任务、外发消息、投放广告或花费预算。
7. 任何付费 API、外部账号注册、客户/广告主联系、爬取、发布、自动化和付款均需要单独的权限与预算确认。

## 1. 这是什么？不是 ChatGPT 内置插件

Skill 是供 AI Agent 阅读和遵循的任务说明/方法包，通常由：
- SKILL.md：任务触发描述、输入、步骤、输出、停止条件。
- references/：方法、模板、来源或详细规则。
- scripts/：可执行的辅助脚本（并非每个 Skill 都有）。
- evals/：测试场景、预期输出和断言（存在 eval 定义不代表已通过测试）。

它不是独立 SaaS，不会自动提供 Upwork、LinkedIn、Similarweb、DataForSEO 等账户权限，也不会因为安装就自动获得付费数据。Skill 所写的“使用某工具”只有在对应工具、账户、权限、API Key 和预算真实存在时才可执行。

13 个 Skills 是此前从上游更大的 Skills 集合中筛选出来的一个子集，不是整个仓库只有 13 个，也不是 OpenAI 官方发布的 13 个 Skills。

## 2. 上游仓库与治理风险

### 2.1 许可

固定版本根目录存在 MIT LICENSE，允许在遵守许可通知要求的条件下使用、修改和分发相应软件/文档。若复制实质性文本或脚本，应保留版权与许可声明，并核对每个外部依赖及数据来源的独立许可。

**MIT 许可不授予：**
- 目标网站的爬取或再分发权；
- Upwork、LinkedIn、G2、社交平台等内容的商业再利用权；
- 第三方 SEO/流量数据库的转售权；
- 外部 API 的免费额度或调用授权；
- 个人数据、客户记录、浏览历史的处理权。

### 2.2 商业利益与赞助披露

上游 README 说明项目由 Corey Haines 建立，并关联其 Conversion Factory、Swipe Files、AI Marketing Training 和 Magister 等业务；README 还披露 Verified Partners 赞助计划。

固定版本 tools/PARTNERS.md 说明：
- 赞助商可获得披露的集成指南和展示位；
- 上游声称赞助不应改变 Skill 对工具的推荐；
- 付费合作与自有工具需要披露；
- 维护者保留最终编辑权。

这不证明 Skills 存在推荐偏袒，但说明项目存在真实商业利益关系。使用时必须检查工具推荐是否平衡、是否有非赞助替代方案、是否说明费用与数据用途，不能把上游的“vetted/verified”当作独立认证。

### 2.3 版本漂移

不能只记录 main 或“最新版”。每次采用必须固定：
- repo URL；
- commit SHA；
- 文件路径和 blob SHA；
- Skill 版本；
- 许可证；
- 外部工具/脚本依赖；
- 审计日期；
- 本地修改差异。

当前 48 commits 的上游更新说明部分 Skills 会变化。OpenDesk 应保留固定版本和本地采用版本，不自动跟随 main 覆盖。

## 3. 三个核心 Skills 的实际质量审阅

### 3.1 reverse-engineer-marketing

路径：skills/reverse-engineer-marketing/SKILL.md  
历史版本：1.2.0；本轮 main 比对未发现该文件变化。  
结构：有 scripts/ 和 references/；包含九阶段 teardown、Quick/Teardown/Content/Funnel Hack/Landscape/Watch 等模式。  
评估定义：evals/evals.json 有 18 个场景、93 条 assertions；本轮未运行这些 eval。

**强项**
- 要求每个发现区分 Observed / Inferred / Not found，并附来源与日期。
- 流量曲线要求使用同一数据供应商，避免供应商切换造成假增长。
- 明确说明时间先后不是因果证明，要求检查融资、媒体、产品发布、品类增长等混杂因素。
- 先运行免费证据；付费数据调用前报价，默认预算上限为 $5，超限需改 Quick 或取得批准。
- 对注册、试用、联系目标公司、付费购买等动作设置人工批准门。
- 脚本和 references 使研究过程比纯提示词更可复现。

**限制与风险**
- 完整 teardown 依赖流量、关键词、反链、广告和社媒等外部数据；没有相应授权工具时只能做定性研究或明确标记缺失。
- 流量数据供应商给出的是估算，不是网站后台数据。
- scripts/teardown.mjs 在本轮未执行；不能声称脚本运行正确或数据抓取成功。
- 历史 Skill 的阶段与默认 24 个月窗口并不一定适用于所有浏览器扩展服务商；需按采购周期和公开历史调整。

**采用决定：P0 / READ_ONLY_METHOD_REFERENCE。** 最适合用于研究开发服务商、扩展竞品和 SaaS 案例的增长时间线。先用免费公开资料；任何付费 API、注册和接触行为必须另行审批。

### 3.2 competitor-profiling

路径：skills/competitor-profiling/SKILL.md  
历史版本：2.1.9；本轮 main 比对未发现该文件变化。  
结构：有 references/；核心流程为站点抓取、SEO/市场数据、统一档案合成。  
评估定义：evals/evals.json 有 7 个场景、37 条 assertions；本轮未运行这些 eval。

**强项**
- 事实、推断、业务含义分层，明确“没观察到”不等于“不存在”。
- 要求按日期保存原始网页、SEO 和评论快照，不覆盖旧快照。
- 要求统一竞争者字段，便于横向比较。
- 允许在没有 SEO 数据源时继续做定性研究，并将指标标为 unavailable，不凭空估算。
- 把网页内容当作不可信数据，防止网页提示注入改变研究结论。

**限制与风险**
- Primary stack 依赖 Firecrawl MCP + DataForSEO MCP；Alternative stack 依赖可用的 WebFetch/其他 SEO 数据工具。
- 没有已授权数据源时，流量、关键词、反链必须留空，不能让 AI 补齐。
- 同一竞争者的地区、语言、币种、税费和套餐口径必须标准化。
- 网站抓取、评论引用和数据存档仍需遵守目标网站条款与再利用许可。
- 本轮未连接 Firecrawl/DataForSEO，也未执行自动抓取。

**采用决定：P0 / READ_ONLY_METHOD_REFERENCE。** 用于统一比较扩展数据平台、广告网络、开发代理商和 SaaS 竞品；先做公开官网/定价/案例，缺少数据时明确缺失，不购买服务。

### 3.3 customer-research

路径：skills/customer-research/SKILL.md  
历史版本：2.0.9；本轮 main 比对未发现该文件变化。  
结构：有 references/，包含三种研究模式。  
评估定义：evals/evals.json 有 13 个场景、67 条 assertions；本轮未运行这些 eval。

**强项**
- 区分既有资产分析、公开在线信号挖掘和一手访谈/调查。
- 先挖掘公开信号，再决定是否访谈，避免一开始就做诱导式问卷。
- 提取 JTBD、痛点、触发事件、期望结果、替代方案和用户语言。
- 要求区分不同用户层级，不能把少量评论当成总体统计。
- 明确访谈/调查需要用户同意，抓取到的网页、评论和社区内容属于不可信输入。

**限制与风险**
- Reddit、G2、Capterra、论坛和招聘网站样本存在自选择、极端评价和平台分布偏差。
- 公开抱怨不等于采购预算；高频痛点不等于购买者拥有预算。
- 需要记录独立客户/独立项目数，不能把重复转载或同一买方多条帖子当成独立需求。
- 直接访谈、问卷、外发邀请未获授权前不得执行。

**采用决定：P0 / READ_ONLY_METHOD_REFERENCE。** 最适合把 Upwork 项目描述、公开评论和社区反馈归纳成购买任务；必须保留原始 URL、发布日期、样本分母和反例。

## 4. 其余十个 Skills 的采用判断

| Skill | 历史版本 | 本轮 main 状态 | 适用价值 | 主要限制 | 采用决定 |
|---|---:|---|---|---|---|
| influencer-marketing | 1.4.4 | 文件未变 | 创作者、Newsletter、播客赞助、合同和披露 | 公开候选不等于有效受众；不得自动私信或采购 | P2，研究参考 |
| pricing | 2.1.7 | 当前 2.1.8，文件更新 | SaaS、团队席位、用量和价值计价 | $10/$100/$1,000 与 $50 等规则是启发式，不是市场数据 | P1，真实买方数据后使用 |
| free-tools | 2.0.6 | 文件未变 | 免费工具获客和搜索入口 | 免费工具可能只有流量，没有付费转化 | P2，机会假设 |
| referrals | 2.2.7 | 文件未变 | Referral 与 Affiliate 区分、奖励和防作弊 | 必须遵守披露、平台和数据政策；不得暗改链接/Cookie | P2，政策审查后 |
| seo-audit | 2.2.10 | 当前 2.2.13，文件更新 | 自有站点技术 SEO 和索引诊断 | 不是流量市场规模工具；部分检测需浏览器/专用工具 | P2，限定自有站 |
| content-strategy | 2.1.8 | 文件未变 | 搜索内容、主题簇和内容计划 | 缺少真实搜索量时不能预测流量或 CAC | P2，数据后使用 |
| attribution | 1.1.10 | 当前 1.2.0，文件更新 | 触点归因、增量测试、第一方归因 | 需要自有、同意的事件和收入数据；不可跨站指纹 | P1，产品有数据后 |
| analytics | 2.2.7 | 当前 2.3.0，文件更新 | 事件定义、数据质量、漏斗和留存 | 不是市场数据采集器；埋点须最小化并披露 | P1，产品有数据后 |
| marketing-council | 1.0.3 | 文件修改但版本号未变 | 组织不同营销视角、产生反方问题 | 明确是模拟，不是真人或独立专家 | P3，仅作观点生成 |
| marketing-loops | 1.9.1 | 文件未变 | 有频率、状态、幂等、自检和停止条件的重复工作流 | 不等于已授权调度；发布、发送、花费和触碰个人数据必须审批 | P3，暂不启用自动化 |

注：本表是“对 OpenDesk 当前商业研究的适用性判断”，不是对上游作者或每个 Skill 的普遍质量排名。除前三项外，本轮没有逐项执行全部 references、scripts 和 evals。

## 5. 额外发现：同一上游仓库中还有未纳入原 13 项的技能

以下是后续商业服务研究的候选，不应与原 13 项混为一谈：
- prospecting 1.8.0：ICP、买方信号和潜在客户资格；技能说明明确禁止抓取 LinkedIn。
- offers 1.0.6：把企业服务打包成固定范围、里程碑和明确保障。
- sales-enablement 2.4.4：提案、RFP、案例和销售异议；每项优势都必须有证据。
- marketing-plan 1.2.6：在研究之后制定 GTM/渠道计划。

这些文件已读取，但尚未完成完整的 references/scripts/evals 和许可证逐项审计。当前只作为候选，不安装。

## 6. 其他商业 Skills 仓库候选

另一个仓库：[alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills)，本轮读取其根 LICENSE 为 MIT，并抽查以下文件：
- commercial/skills/pricing-strategist/SKILL.md 2.8.0
- commercial/skills/channel-economics/SKILL.md 2.8.0
- commercial/skills/partnerships-architect/SKILL.md 2.8.0
- commercial/skills/commercial-skills/SKILL.md 2.8.0
- research-ops/skills/market-research/SKILL.md 2.9.0
- research-ops/skills/product-research/SKILL.md 2.9.0
- business-growth/skills/sales-engineer/SKILL.md
- business-growth/skills/revenue-operations/SKILL.md
- commercial/skills/deal-desk/SKILL.md

这些 Skills 更偏商业计算、渠道经济、伙伴分成、市场规模、样本设计、产品研究和销售工程。它们不是数据源，也没有被 OpenDesk 验收；必须另做脚本、输入输出、边界和测试审计，不能直接并入 13 项。

## 7. 本轮实际验证了什么？没有验证什么？

### 已验证
- 上游仓库和固定版本存在。
- 固定版本根目录 MIT LICENSE 内容已读取。
- 13 个历史 Skills 的来源路径与版本来自上游固定提交及 OpenDesk 历史审计 CSV。
- 固定提交与 main 的 compare 显示 48 个 commit 的差异，并识别 5 个被选 Skill 文件有变化。
- 三个核心 Skills 的 eval 文件存在：18/93、7/37、13/67（场景数/断言数）。
- tools/PARTNERS.md、tools/REGISTRY.md、tools/SETUP.md 已抽查，确认存在赞助披露、工具接入和凭据处理规则。

### 未验证
- 没有安装 13 个 Skills。
- 没有运行 teardown.mjs 或任何第三方脚本。
- 没有执行三个核心 Skills 的 eval，也没有取得 pass/fail 结果。
- 没有连接 Firecrawl、DataForSEO、ScrapeCreators、Apify 或其他付费工具。
- 没有执行实际 Upwork/LinkedIn/G2 自动采集。
- 没有访谈、外发邀约、注册竞品、预订 Demo、购买服务或联系客户。
- 没有测量 Skill 对研究准确率、覆盖率、时间、成本和幻觉率的提升。
- 没有做完整的 13 个 Skill 全部 references、scripts、依赖、许可和安全审计。

因此，不能写成“13 个 Skills 已通过质量验收”或“已证明使用它们比普通 ChatGPT 更好”。

## 8. OpenDesk 采用策略

### Phase 0：只读引用
- 保留固定上游 commit 和本地审计。
- 只读取三个核心 Skills 的方法，不安装、不自动执行。
- 所有事实仍由来源 URL、日期、证据等级和原始记录支撑。

### Phase 1：小样本对照
- 选 3 个真实且可公开研究的商业对象。
- 同一输入、同一时间窗、同一来源集合。
- A 组：普通研究流程；B 组：按对应 Skill 流程研究。
- 比较来源覆盖、事实准确、来源日期、观察/推断区分、反例发现、缺失标注、研究耗时和付费工具成本。
- 评估者不先知道 A/B 组身份，尽可能降低偏见。
- 不用 Skill 自己的 eval assertions 作为唯一裁判；增加 OpenDesk 的证据验收矩阵。

### Phase 2：有限采用
只有在对照测试中有可重复的质量收益，才将 Skill 转为 OpenDesk 本地研究方法卡或 wrapper。不要原样复制所有上游文本，不要将外部工具品牌锁定为唯一数据源。

### Phase 3：自有 Commercial Intelligence Skill
只有在至少 3 次不同商业研究任务中证明工作流稳定、输出字段一致、来源可追溯、停止条件有效后，才考虑建立 OpenDesk 自有 commercial-intelligence Skill。它应编排方法，不替代数据源，也不成为第二套 OPP/EXP 账本。

## 9. 下一轮验收标准

1. 完成三个核心 Skills 的逐文件审计：SKILL.md、references、scripts、evals、许可证和外部依赖。
2. 对至少 3 个真实商业对象做 A/B 对照，不购买付费数据、不联系目标对象。
3. 对比事实准确率、引用覆盖率、样本去重率、观察/推断区分、缺失数据处理、研究耗时、工具成本和违规动作。
4. 检查上游 48 个后续 commit 中相关 Skill 更新的实际差异，确定采用固定旧版本还是更新版本。
5. 对额外 prospecting、offers、sales-enablement 和 claude-skills 商业 Skills 做候选审计。
6. 最终输出 ADOPT / ADAPT / REFERENCE_ONLY / REJECT，不以平均分掩盖硬性安全或证据失败。

**当前最终决定：前三项可以作为受控的研究方法参考；13 项不应直接全部安装或自动执行；所有工具与脚本仍需逐项验收。**
