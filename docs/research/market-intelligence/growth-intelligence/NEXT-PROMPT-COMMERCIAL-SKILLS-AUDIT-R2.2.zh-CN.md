> **已废止（2026-12-08）：不要复制或执行本提示词。** 它错误地把商业任务变成 Skills 质量审计。正确接续任务为 [NEXT-PROMPT-COMMERCIAL-EXECUTION-R2.3.zh-CN.md](NEXT-PROMPT-COMMERCIAL-EXECUTION-R2.3.zh-CN.md)：直接采用完整 Marketing Skills，推进 OpenDesk 客户、服务套餐、报价、获客和收入验证。

---

# GOAL：OpenDesk Browser · Commercial Intelligence Skills 质量审计、对照测试与采用决策 R2.2

任务 ID：OD-COMMERCIAL-SKILLS-QUALITY-AUDIT-R2.2

正式仓库：https://github.com/shopable-ai/opendesk-browser  
唯一分支：main

研究入口：
- docs/research/market-intelligence/growth-intelligence/SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md
- docs/research/market-intelligence/growth-intelligence/data/skill-adoption-matrix.csv
- docs/research/market-intelligence/growth-intelligence/OPEN-SOURCE-TOOLS.zh-CN.md
- docs/research/market-intelligence/growth-intelligence/README.md
- docs/research/market-intelligence/growth-intelligence/RESEARCH-STATE.zh-CN.md
- docs/research/market-intelligence/growth-intelligence/BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md

上游主要仓库：
https://github.com/coreyhaines31/marketingskills
历史固定提交：
2bf95edb4ebd37198ab7fd18b99ba95c2145ec64
另一个候选仓库：
https://github.com/alirezarezvani/claude-skills

## 一、原始目标

我之前让 AI 搜索过商业研究相关 Skills，并在 OpenDesk 仓库登记了 13 个 Marketing Skills，但我没有亲自查看它们，因此不能假定质量合格或直接使用。

本轮目标是：
1. 查清 13 个 Skills 的真实来源、目录、版本、许可证、作者/维护情况。
2. 审查它们的 SKILL.md、references、scripts、evals、外部依赖和安全边界。
3. 评估它们是否真的能改善 OpenDesk Browser 的商业模式、海外外包采购、竞品和买方研究。
4. 用真实公开研究任务做小样本对照，验证“使用 Skill”是否优于普通 ChatGPT 研究流程。
5. 给每个 Skill 做 ADOPT / ADAPT / REFERENCE_ONLY / REJECT 决策。
6. 不要因为上游 GitHub Star、MIT 许可证或作者宣传而直接判定高质量。

## 二、必须恢复的历史结论

已确认 13 个 Skills 来自 coreyhaines31/marketingskills，路径均为：
skills/<skill-name>/SKILL.md

原 13 项：
1. reverse-engineer-marketing
2. competitor-profiling
3. customer-research
4. influencer-marketing
5. pricing
6. free-tools
7. referrals
8. seo-audit
9. content-strategy
10. attribution
11. analytics
12. marketing-council
13. marketing-loops

历史审计固定版本为 commit 2bf95edb4ebd37198ab7fd18b99ba95c2145ec64，根 LICENSE 为 MIT。上游 main 相对固定版本已有 48 个 commit；13 项中 5 个 SKILL.md 文件发生变化。不得将历史版本和 main 当前版本混为一谈。

历史文档审计发现：
- reverse-engineer-marketing：18 个 eval 场景、93 条 assertions。
- competitor-profiling：7 个 eval 场景、37 条 assertions。
- customer-research：13 个 eval 场景、67 条 assertions。
这些是测试场景定义，不是已经执行并通过的结果。

上游 README 自述兼容 Claude Code、OpenAI Codex、Cursor、Windsurf 和 Agent Skills 规范；这是上游兼容性声明，不代表本项目已经逐个安装测试。
上游存在付费赞助/Verified Partners/作者自有产品与服务，虽然其 PARTNERS.md 声称赞助不改变 Skill 推荐，但需要检查工具推荐中立性和披露。

## 三、三项核心 Skills 必须优先审计

### A. reverse-engineer-marketing
主要任务：还原竞品增长时间线、价格变化、招聘、渠道、公开流量与营销动作。
检查：
- 是否要求 Observed / Inferred / Not found 分层；
- 是否正确区分相关性与因果；
- 是否要求同一流量供应商构建时间序列；
- 是否保留原始数据和采集日期；
- scripts/teardown.mjs 是否安全、可复现、是否绕过网站限制；
- paid calls 是否有预算上限和审批；
- 对 Upwork/服务商/浏览器扩展商业模式是否适配。

### B. competitor-profiling
主要任务：统一比较竞品和服务商。
检查：
- Firecrawl、DataForSEO、WebFetch 等依赖；
- 无付费数据时能否诚实输出；
- 价格、客户、团队、案例和评论是否有统一口径；
- 原始快照是否保存；
- 观察事实、推断和建议是否分离；
- 网页 prompt injection 和访问条款处理是否可靠。

### C. customer-research
主要任务：从公开项目、评论、社区、访谈中识别买方任务与痛点。
检查：
- 公开信号和一手访谈是否分离；
- 是否处理样本偏差、重复样本和买方独立性；
- 是否将职位/预算/评论错误推断为成交；
- JTBD、频率、经济损失、购买者和预算证据是否可追溯；
- 访谈、问卷和外联是否需要授权。

## 四、其余 Skills 的审核范围

对原 13 项逐个给出用途、输入、输出、依赖、强项、弱点、风险、对本项目适配度和最终决定。

尤其检查：
- pricing：启发式价格建议是否被误用成真实市场价格；
- attribution / analytics：只允许使用 OpenDesk 自有且获授权的数据；
- influencer-marketing / referrals：披露、联盟、反作弊和禁止未经授权外联；
- seo-audit：区分自有站技术 SEO 与竞品流量估算；
- marketing-council：模拟专家不是真实独立专家；
- marketing-loops：自动化设计不等于允许调度、发送、发布或花钱。

另外评估同仓库的 prospecting、offers、sales-enablement、marketing-plan 是否应该补充采用；单独审查 alirezarezvani/claude-skills 的 pricing-strategist、channel-economics、partnerships-architect、market-research、product-research。不得将候选直接并入原 13 项。

## 五、对照测试：不能只读 Skill 后自我打分

设计至少三个真实、可复核的商业研究任务：
1. 一家浏览器扩展开发服务商/代理商的商业模式和增长历史。
2. 三家浏览器扩展/AI 浏览器自动化产品或服务商的同口径竞品比较。
3. 一组真实公开采购需求的买方任务、预算、替代方案和采购意愿证据分析。

对每个任务进行 A/B：
- A：普通 ChatGPT 研究流程。
- B：严格遵循对应 Skill 的流程。

保持输入、研究时间窗、允许来源和搜索预算相同。优先只使用公开免费数据，不购买付费 API，不注册竞品，不联系客户，不发邮件，不发布内容。

评估维度：
- 来源覆盖率和来源质量；
- 原始 URL、发布日期和观察日期完整性；
- 事实准确率；
- Observed / Inferred / Not found 区分；
- 预算、报价、合同、授标、付款是否正确区分；
- 去重和样本独立性；
- 反例与缺失项发现能力；
- 研究耗时；
- 付费工具成本；
- 违规访问、未经授权外联、虚构数据和 prompt injection 风险。

使用 OpenDesk 自己的验收矩阵，不得只用上游 eval assertions 自证通过。尽可能盲评 A/B 结果，保留原始输出和判分理由。

## 六、执行边界

- 本轮先做审计和对照测试，不安装全部第三方 Skills。
- 不运行付费 API，不购买服务，不创建账户，不提交客户联系方式。
- 不抓取 LinkedIn，不绕过登录、付费墙、验证码、访问限制或网站条款。
- 不联系 Upwork 买方、服务商、广告主或任何第三方。
- 不创建定时任务，不自动发送、发布、投放或付款。
- 不更改唯一 OPP/EXP 账本，不改变 GO/HOLD/DEFER/ARCHIVED_STOP。
- 不直接复制第三方 Skill 全部内容进 OpenDesk；需要复用时保留 MIT 许可并形成原创的 OpenDesk 适配方法。
- 不因为目标是 95 分而人为抬分。没有运行的数据写 NOT_TESTED。

## 七、交付物

1. 13 项 Skill 的来源/版本/许可/依赖清单。
2. 每项 SKILL.md、references、scripts、evals 审计摘要。
3. 上游固定 commit 与 main 差异表。
4. 三个核心 Skill 的 A/B 对照研究结果。
5. 每个 Skill 的 ADOPT / ADAPT / REFERENCE_ONLY / REJECT 决策。
6. 是否值得建立 OpenDesk 自有 commercial-intelligence Skill 的判断。
7. 更新 SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md、skill-adoption-matrix.csv、README 和 RESEARCH-STATE。
8. 形成下一阶段可以复用的研究流程，不新增重复商业机会账本。

## 八、验收原则

最终必须明确回答：
- 哪些 Skills 真正值得使用？
- 哪些只适合参考，不能直接执行？
- 哪些存在过时、依赖、偏见或安全风险？
- 使用 Skill 相比普通 ChatGPT 是否有可测量的提升？
- 是否值得在 OpenDesk 中沉淀自己的商业研究方法？

当前预判仅供反证：前三项是优先审计对象，不代表已经通过验收。请从实际源码、测试定义、数据结果和对照证据得出结论。
