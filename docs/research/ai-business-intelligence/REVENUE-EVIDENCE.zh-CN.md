# 收入证据、创业资料与深度商业案例

> 2026-11-30（Asia/Shanghai）· OD-AI-BUSINESS-INTELLIGENCE-R1。结构化完整数据库：[CASE-STUDIES.json](CASE-STUDIES.json)。本文保存可复查原始资料、采购、获客、负面证据与可迁移判断，不把公开报价当收入、不把收入当净利润。本轮没有购买服务、联系客户、收款或运行第三方产品。

## 总体证据与计数

去重51个产品/业务家族，20个多面桌面商业深审（含Mem停服案例），2个部分深审（PDF.ai、回柚），29个普通有效线索。深审不等同财务验证：12个产品/公司历史收入有A/B/C来源，其中A限定支付连接2、B合作案例2、C原始自报8；另1条C级是闲鱼卖家GMV，不能算软件收入。Gorgias的公司历史25M ARR等D级附加声明单列，不填补其现期AI收入UNKNOWN。没有任何完整净利润得到独立审计核验。

沿用原主文档A/B/C/D/UNKNOWN等级。A只限公开支付连接页覆盖的账户/期间，不是我们进入支付后台或独立查账；B是支付/合作方案例；C为创始人原文/访谈；D为营销/间接材料。价格、使用者、付费人数、公司员工、产品独立团队、MRR/ARR、一次性收款、GMV、关联销售与利润分别记。出版日、观察日和指标实现日不混用。

实际找到4个YouTube创业视频、6个B站创业/演示/官方教程链接、3个播客入口、1篇额外原始联创访谈文字。完整播放数为0；读过访谈文字、节目摘要和仅元数据的范围逐项标注。未确认哪条是用户此前看过的原视频；金销README内另有6段演示引用，本轮不把这些未逐条审核的链接混入上述计数。

**研究结论：** 已能证明某些产品获得历史收入，也能看到小工具的维护、流失和获客负担；尚不能证明OpenDesk获得客户或盈利。首个收费假设、TOP3与成本见[商业模型](COMMERCIAL-MODEL.zh-CN.md)，实际验证见[试点方案](MVP-VALIDATION.zh-CN.md)，评分与缺口见[最终评审](REVIEW-AND-STATE.zh-CN.md)。

## A. 国际创业与知识产品（28条子集）

### 2. 对商业决策最有价值的发现

#### 2.1 知识问答有商业需求，但付费结果通常位于客服和团队工作中

Chatbase 的支付合作案例、DocsBot 和 SiteGPT 的创始人原始声明，支持“企业愿意购买基于知识的客服服务”这一较窄结论。TypingMind 则支持“部分企业会付费购买团队 AI 工作区”，而非证明任何新的通用知识库都能获客。

对 OpenDesk 的推论是：**保留知识库作为公共能力，把首个收费承诺落到现有客服工作中的具体结果**，例如减少查资料和起草回复时间、说明答案来源、按商品或订单隔离上下文，以及在信息不确定时交给人。是否有必要独立销售知识库，应由客户是否单独为知识整理、权限、更新和维护付费决定，不能由 RAG 功能是否做得出来决定。

现有材料不足以证明 OpenDesk 有与这些创业者相同的粉丝基础、搜索流量、伙伴网络或销售能力。已有代码可以压低首版实现成本，却不能替代获客验证。

#### 2.2 比“收入很高”更有用的六条负面证据

| 事实及来源边界 | 对首个收费产品的影响 |
|---|---|
| SiteGPT 创始人在 2023 原访谈中说，首月约 USD 10k MRR 后，次月约 USD 5k 流失。早期流量来自既有约 10k X 粉丝、HN 和 Product Hunt。[原始访谈](https://www.starterstory.com/stories/sitegpt) | 首发关注和试用增长不能代替续费。需单独观察第二个月是否仍有重复工作及付费意愿。 |
| DocsBot 创始人 2026-09 表示注册量下降，ARPU/LTV 改善几乎才抵消；付费来源中搜索占比也发生变化。[创始人原文](https://uglyrobot.dev/articles/fewer-signups-better-customers) | 不能把“做内容/SEO”当作稳定获客的默认答案。应记录渠道来源到实际付款，评估服务商转介绍等可接近渠道。 |
| Jetwriter 的 Stripe-Verified 月度记录在 2025-04、2025-10、2026-08 分别为 USD 26,308.14、13,813.08、16,648.51。[支付连接页](https://www.indiehackers.com/product/chatgpt-writer/revenue) | 峰值收款不能当稳定 MRR；仅看到最好的一月会高估现金流。不能据此推断波动原因。 |
| TypingMind 创始人披露一次广告测试花 USD 600 得到 2 次转化，并称多数销售来自口碑。[创始人更新](https://news.tonydinh.com/p/oct-2025-updates-code-money-and-travel) | 付费广告可能低效；该小样本不能推算长期 CAC，但足以否定“上线后买广告自然会盈利”的假设。 |
| Superpower 创始人强调 ChatGPT 页面/DOM 频繁变化带来的维护负担。[原始采访](https://www.indiehackers.com/post/3rIbjigZxiFsrgqJjJYp) | 宿主适配工时要进入成本表；浏览器资产可复用不等于零维护。 |
| AI Toolbox 同一快照中 2026-10 支付收入为 USD 23,337，而 current MRR 为 USD 1,209。价格包含一次性终身许可。[支付快照](https://trustmrr.com/startup/ai-toolbox.md)／[官方售价](https://www.ai-toolbox.co/pricing) | 终身许可现金流不能按 SaaS MRR 估值，也不能支持无限未来维护。对客服产品更应验证持续月费和用量上限。 |

#### 2.3 利润证据仍然弱，收入证明不能替代成本核算

AI Toolbox 卖方声称约 92% margin、约 5 小时/周，Jetwriter 曾在招聘中自称 profitable，Recall 联创在2026采访中自称break-even。这些均不能升级成独立利润证据。创始人工时、合同开发、售后、退款、支付费、税费和知识清洗是否计入，尚不清楚。

因此，OpenDesk 商业验证必须以完整的可归属成本为口径：

- 每客户每月：实际收款减退款、支付手续费、模型/存储/基础设施增量成本。
- 每客户服务工时：知识导入、资料纠错、模板适配、客服支持、宿主界面变化修复。
- 产品共同维护：按可解释方式分摊，不能因创始人没有给自己发工资就记为零。
- 实施费与订阅费分别入账；一次性收入不写成 MRR。
- 展示收费价值时比较客户现有手工流程与新流程，不只记录 AI 自动生成的数量。

### 3. 十个收入已找到原始来源的案例

以下金额均为来源对应时期，**不是统一截至研究日的当前收入排名**。

| 产品 | 最强收入证据 | 时点、范围与边界 | 采购/客群和复用价值 |
|---|---|---|---|
| Chatbase | B：Stripe 客户案例，USD 10m ARR | 2026-03；产品年化经常收入。非净利润。Stripe 说 26 人，Supabase 说 18 人，未解决时间/范围差异。 | 网站客服向企业动作和权限发展；不应仅复刻“上传PDF聊天”。当前基础卡片出现优惠与年付重复渲染，不填猜测价格。 |
| DocsBot | C：创始人称 2026-02 超过 USD 1m ARR | 2026-03-02原文。2025 年已使用合同团队并引入 CGO，不能继续称当前单人公司。 | 当前 Personal USD49/月、Standard149/月、Business499/月。知识维护、客户角色及代理商交付比纯问答更接近企业采购任务。 |
| SiteGPT | C：联创自报超过 USD20k MRR | 2026-02；180+企业；135试用/34付费仅该月队列。不能把动态页头金额倒填进2023访谈。 | Starter USD59月付或468年付。可复用网站知识接入与人工服务流程，但需要测试留存而非发布热度。 |
| Jetwriter AI | A（连接支付）：USD16,648.51 月收入 | 2026-08为公开列表最新完整月；仅连接Stripe范围。另有创始人2024-11-23自报USD20k MRR，分列。 | Elite USD18/月、Ultra39/月；浏览器回复工作可收费，模型通用写作竞争已很强。 |
| Superpower 生态 | C：five-figure MRR，未给精确值 | 2026-07-08采访；扩展Pro订阅与Daily通讯赞助合计。历史2024视频20–30k不能当当前纯扩展收入。 | Pro USD15月付或120年付。免费扩展和内容受众相互导流，OpenDesk并未证明拥有同等受众。 |
| AI Toolbox | A（连接支付）：USD23,337 月收入 | 2026-10完整月；2026-11-28T20:47:58.688Z快照。currentMRR仅1,209，137个active subscriptions。 | 单平台9.99/月、59/年、99一次性；四平台199一次性。必须拆终身许可与订阅经济性。 |
| TypingMind | C：USD130k–160k/月总收入 | 2025-10-09创始人更新；超过一半为B2B recurring，总额混一次性，不能命名MRR。 | 个人Standard39、Extended79一次性，模型API另付；企业工作区是另一收入模式。 |
| PDF.ai | C：USD500k+ ARR | 2023-11-29原访谈。Testimonial约800k为另一产品，不能合并。当前价格与获客证据不完整，仅算部分深审。 | 说明文档问答曾收费成功；不足以证明2026新入场的通用PDF聊天可盈利。 |
| HelpKit | C：约USD10k MRR | 2025-07-02创始人原节目出版页及说明；2026收入未知。 | 知识维护/发布独立收费，AI再加49美元/月，具体基础价另核。 |
| Recall.it | C：USD9k MRR | 2023-10-19原访谈；2026联创拒披当前收入和付费人数，自报break-even。 | 个人知识再利用；有外部融资，不能混为纯自举或会议API公司Recall.ai。 |

主要来源：

- Chatbase：[Stripe](https://stripe.com/customers/chatbase)；[Supabase](https://supabase.com/customers/chatbase)；[价格](https://www.chatbase.com/pricing)。
- DocsBot：[收入](https://uglyrobot.dev/articles/1m-arr)；[团队](https://uglyrobot.dev/articles/no-longer-a-solopreneur)；[当前价](https://docsbot.ai/pricing)；[提价实验](https://uglyrobot.dev/articles/raising-prices)。
- SiteGPT：[2026联创原帖](https://www.linkedin.com/posts/dheerajpachipulusu_sitegpt-finally-crossed-20000-mrr-and-serves-activity-7433445695606640640-iyhB)；[2023原始访谈](https://www.starterstory.com/stories/sitegpt)；[当前价](https://sitegpt.ai/pricing)。
- Jetwriter：[Stripe-Verified](https://www.indiehackers.com/product/chatgpt-writer/revenue)；[创始人HN原帖API](https://hn.algolia.com/api/v1/items/42219767)；[招聘原帖API](https://hn.algolia.com/api/v1/items/42024271)；[当前价](https://jetwriter.ai/pricing)。
- Superpower：[原始采访](https://www.indiehackers.com/post/3rIbjigZxiFsrgqJjJYp)；[价格](https://spchatgpt.com/pricing/)。
- AI Toolbox：[连接支付Markdown快照](https://trustmrr.com/startup/ai-toolbox.md)；[价格](https://www.ai-toolbox.co/pricing)；[创始人](https://www.ai-toolbox.co/about)。
- TypingMind：[2025-10](https://news.tonydinh.com/p/oct-2025-updates-code-money-and-travel)；[2024-11](https://news.tonydinh.com/p/nov-2024-my-first-million)；[当前购买页](https://www.typingmind.com/buy)。
- PDF.ai：[Peter Yang原始访谈](https://creatoreconomy.so/p/damon-chen-engineer-to-one-million)；[价格入口](https://pdf.ai/pricing)，，正文不可读。


### 4. 三个收入 UNKNOWN、但对商业设计仍然重要的深审案例

#### eesel AI：按工单/会话买结果，复用客户现有帮助台

[当前价格页](https://www.eesel.ai/pricing)列出从 USD299/月起，1个 ticket/chat 为1credit，并有 USD0.80/credit 超额及上限设置；不应与按message或按成功resolution直接比较。它同时展示从 USD5,000/月起的 managed support pilot，**这只是报价，不是已实现服务收入**。

[客户页](https://www.eesel.ai/customers)提供具名业务和知识源规模；属于供应商案例，不能当独立试验或普遍效果。公开采购路径包含无卡试用、演示和既有帮助台集成；收入、利润、渠道CAC均 UNKNOWN。

对 OpenDesk 的价值是验证“客户原有系统+公共知识能力+可审阅回复”的方向。首轮应检验具体客服环节，避免要求客户迁移帮助台。

#### Text Blaze：低价基线让“仅自动插入文本”缺少高溢价

[官方套餐](https://blaze.today/plans/)当前 Pro 为 USD3.49/人/月月付、2.99年付月均；Business 为8.39月付、6.99年付月均。[客服场景](https://blaze.today/customer-support/)展示共享模板、动态字段及浏览器内工作。

收入与付费客户数 UNKNOWN，官网800k+ people不等于付费。对 OpenDesk 的商业判断是：若仅做文本模板替换，价格天花板偏低；应检验商品/订单上下文、来源依据和风险处理能否给客户带来额外收益。这是推论，不是已证明的定价结果。

#### CustomGPT：公开代理商机制值得学习，不能把伙伴计划当盈利案例

[官方价格](https://customgpt.ai/pricing/)Standard USD99/月月付，Premium499/月月付；年付月均分别89、449。[伙伴计划](https://customgpt.ai/solutions-partner/)公开年度客户计划最高40%折扣、共同销售和部分白标条件。

这些材料证明采购和合作路径存在，未证明伙伴转化、实际收入或净利润。OpenDesk可把代理商作为候选获客对象，并用“实施费+订阅维护”验证需求；不能直接按折扣率推算自身毛利，也不能默认低阶套餐允许任意白标转售。

### 5. 28条记录的完整性与分工去重

| ID | 产品 | 深度 | 收入级别 | 备注 |
|---|---|---|---|---|
| INT-001 | Chatbase | 深审 | B | 收入有合作案例；团队口径冲突 |
| INT-002 | DocsBot | 深审 | C | 收入、团队、价格、归因与负面原文 |
| INT-003 | SiteGPT | 深审 | C | 2026联创原帖及2023流失原文 |
| INT-004 | Jetwriter | 深审 | A限定 | 支付月收入与MRR分列 |
| INT-005 | Superpower生态 | 深审 | C | 扩展和通讯合并为一个业务 |
| INT-006 | AI Toolbox | 深审 | A限定 | 连接支付/一次性/当前MRR分列 |
| INT-007 | TypingMind | 深审 | C | 一次性+B2B recurring混合 |
| INT-008 | PDF.ai | 部分收入深审 | C | 历史收入；当前采购与渠道缺口 |
| INT-009 | eesel AI | 深审 | UNKNOWN | 具名客户任务、报价、集成与采购 |
| INT-010 | Text Blaze | 深审 | UNKNOWN | 客服任务和低价替代基线 |
| INT-011 | CustomGPT | 深审 | UNKNOWN | 代理商条款、采购和限制 |
| INT-012 | Chatling | 普通线索 | UNKNOWN | 计费切换文字有歧义 |
| INT-013 | Botsonic | 普通线索 | UNKNOWN | 不分摊Writesonic公司收入 |
| INT-014 | ChatPDF | 普通线索 | UNKNOWN | 用户量不推收入，Plus价未核 |
| INT-015 | HARPA | 普通线索 | UNKNOWN | 一次性许可与云额度分开 |
| INT-016 | Sider | 普通线索 | UNKNOWN | 价卡不可读，用户自报 |
| INT-017 | Monica | 普通线索 | UNKNOWN | 官方索引核Pro99美元年付；补FAQ，直接价卡仍动态 |
| INT-018 | Magical | 普通线索 | UNKNOWN | 当前转向医疗运营流程，旧价不能沿用 |
| INT-019 | Recall.it | 深审 | C | 历史MRR及2026原始联创访谈；当前收入未知 |
| INT-020 | Glasp | 普通线索 | UNKNOWN | 仅功能/套餐入口核验 |
| INT-021 | HelpKit | 深审 | C | 2025原访谈、官方个人经营/知识采购/伙伴条款 |
| INT-022 | Tettra | 普通线索 | UNKNOWN | 至少10席；显示价周期待核 |
| INT-023 | Slite | 普通线索 | UNKNOWN | 团队维护/验证知识 |
| INT-024 | Glean | 普通线索 | UNKNOWN | 企业基准，不当小团队可复制收入 |
| INT-025 | Mem | 停服深审 | UNKNOWN | 停服/历史产品/停止新订阅/迁移资产均核；历史价与原因未知 |
| INT-026 | Merlin | 普通线索 | UNKNOWN | 年付和每席单位已拆开 |
| INT-027 | Dante AI | 普通线索 | UNKNOWN | 月付/年付差异 |
| INT-028 | Wonderchat | 普通线索 | UNKNOWN | 按reply计价，resolution仅估计 |

28条有效线索不等于28条付费成功证明。Mem已不再接新订阅，不能用于推荐新采购；Monica年费来自官方域索引并由官方FAQ补额度边界，未做checkout。全部价格、来源、缺口、ICP和判断放在 JSON。本研究其余采购部分覆盖 Fin/Intercom、Gorgias、Crisp、Help Scout、Zendesk、快易回、芝麻小客服、晓多、美洽、Udesk、网易七鱼、Shopify Inbox、Tidio、Botpress、Voiceflow、Freshdesk，在数据库中按原产品ID合并，未重复计数。

### 6. 真实视频与播客台账

| 资料 | 出版者与日期 | 已读范围 | 可支持与不可支持 |
|---|---|---|---|
| [Chatbase视频](https://www.youtube.com/watch?v=E_sPvPHwpuk)：How I Built A $1M Business in 117 Days | Starter Story，2025-07-02 | [出版者原始文字](https://www.starterstory.com/yasser)；未完整播放 | 可追溯创始人历史业务和增长叙述。标题$1m与采访时约$6.8mARR不是同一时点，不是2026审计。 |
| [Superpower视频](https://www.youtube.com/watch?v=ty9ZcimL6VE)：How I Built It: $20K/Month Chrome Extension | Starter Story，2024-08-18 | [原始文字](https://www.starterstory.com/stories/how-i-built-it-20k-month-chrome-extension)；未完整播放 | 20–30k属于历史采访并涉及通讯赞助，不应全部写成纯扩展订阅。 |
| [SiteGPT视频](https://www.youtube.com/watch?v=Adl5_lJfkEE)：How I Grew My App to $13K/month (Even Though I Hate Marketing) | Starter Story；索引元数据为2026-01-07 | ；页面限流，只有元数据 | 仅可证明找到待复核的公开视频。标题数字和具体获客结论不纳入事实表。 |
| [DocsBot播客Ep.341](https://open.spotify.com/episode/7BvPa7wXIctnqC1kR3LyIQ)：The $1M/Year AI Business Anyone Can Start | The Koerner Office / Chris Koerner，2026-10-06 | [创始人确认文](https://uglyrobot.dev/articles/the-koerner-office)；Spotify链；未听完整节目 | 只能按创始人原文说明议题及初步关注/伙伴报名。不能把节目标题当独立财务验证，也不能把播客算视频。 |

本台账保留“未播放”“仅元数据”“未知是否用户原视频”，避免用检索命中冒充完整视频分析。后续若复核视频，应补具体时间戳、原话的收入期间与范围，并将节目内容和节目标题分开。


### 10. 知识产品的三项深审：停服、独立收费与获客

#### INT-025 Mem：停服事实已核，原因与历史价格仍未知

[官方2025-10-01发布](https://get.mem.ai/blog/introducing-mem-2-0)展示了笔记/语音/网页捕获、语义检索和上下文重现等历史付费价值。到[2026-11-16关闭公告](https://get.mem.ai/blog/mem-is-shutting-down)，产品转入退出阶段；[当前采购页](https://get.mem.ai/pricing)不再提供新付费订阅，所有收费暂停，2026-12-18只读、2027-01-15关闭。历史精确价格、收入、客户数和关闭原因均为UNKNOWN。原始来源足以证明停服，不能说明是获客、模型成本、融资还是其他原因导致。

[官方导出说明](https://help.mem.ai/migration/save-a-copy)区分Markdown笔记、集合索引、附件以及可选会议音频；有转录不表示保留了录音。迁移需检查相对链接和缺失报告。这为OpenDesk提供的判断是：知识产品还需为资料保有、标准格式导出和可退出负责，不能只以“本机/离线”字样代替连续可用性验证。未进行真实账户导出或迁移，案例深度来自原始运营状态、历史产品、采购状态和迁移文档的对照。


#### INT-021 HelpKit：客户为知识发布/维护付费，AI是附加层

[Niche Pursuits原始节目出版页](https://www.nichepursuits.com/dominik-sobe-helpkit/)和[原视频说明](https://www.youtube.com/watch?v=-ntK2gjitRw)于2025-07-02介绍约USD10k MRR、400+客户，为C级历史声明。该节目讨论个性化初期接触、公开构建和定价迭代；未把流量自动等同收入。创始人另一个内容产品的变现困难只是反证，未并入HelpKit收入。

[官方个人经营声明](https://www.helpkit.so/run-by-a-human)说明由Dominik直接承担客户支持；净利润和外包工时仍未知。[AI页](https://www.helpkit.so/helpkit-ai)是每月加49美元、叠加基础计划，并明确不保证100%准确。[官方伙伴页](https://www.helpkit.so/affiliates)例示Business39/Professional79美元月计划及30%持续佣金；主价格页基础卡动态不可读，因此这两个数仍标记“官方伙伴示例、checkout待核”。[迁移服务入口](https://www.helpkit.so/migrating-to-helpkit)存在，但报价未知。

商业判断：把Notion中的资料变成品牌帮助中心、可维护检索和分析，是独立采购任务；AI是加购。这比再造通用知识编辑器更适合服务商复用客户既有工具。30%持续返佣也是持续成本，不能称免费获客。当前收入、渠道CAC和完整利润继续未知。


#### INT-019 Recall.it：真实个人知识付费，但激活与获客并不轻松

[2023创始人原访谈](https://www.starterstory.com/stories/recall)披露约USD9k MRR、3名全职成员及当时尚未盈利。首发注册和融资没有解决留存，观察新用户首次操作后才找到入门障碍。这个来源支持历史收入和负面学习，不代表2026现状。

[2026-06-03联创原始访谈文字](https://getlatka.com/companies/recallit/interviews/recallit-sankari-nair-2026)补充：当前收入和付费人数未披露，自报break-even；750k是累计注册，5%转换率没有统一队列窗口，不可相乘倒算MRR。专门YouTube合作视频与简短植入/一般广告的结果不同，安装扩展和付费的相关性也不是因果实验。资金与工资口径、CAC和付费留存仍未知。

[当前官方价](https://www.recall.it/pricing)为Plus10美元/月年付月均、Max38美元/月年付月均；付费差异包括自动组织、跨内容聊天、重现和高级批量操作。其[官方融资公告](https://www.recall.it/post/recall-fundraising-announcement-2024)说明这不是纯自举个体业务。Recall.it不是Recall.ai会议API，也不是Microsoft Recall，不能混融资或收入。对OpenDesk更可迁移的是激活观察和持续再利用任务，而非复制一个摘要/知识图谱界面。




## B. 成熟客服平台的三个原始商业深审

### 1. ABI-intercom-fin — 收取 outcome 费用，知识治理仍有实施成本

#### 购买者与支付任务

对象是已有客服渠道和稳定咨询量的团队：购买可自动处理、能转交人工、可计量的客服结果，或购买人工坐席的 Copilot。实际采购分两条：Intercom helpdesk 席位加 Fin 用量；在其他 helpdesk 上运行 Fin，则原 helpdesk 另购，Fin 侧不收席位、平台或接入费，但有最低月承诺（官方举例 50 outcomes）。现有免费试用、demo、销售、集成、伙伴与 Early Stage 入口可核；各入口转化率和 CAC 未核。[F1]

#### 价格和费用叠加

2026-11-30 中国时区快照：标准客服 resolution、配置好的 procedure handoff、disqualification 为 USD 0.99/outcome；sales qualification 为 USD 9.99。每会话最多一次 outcome。resolution 包含用户未再求助的推定解决；同会话日后重新求助可撤销收费；配置好的人工 handoff 也可能收费。它不是“每条草稿”的价格。[F2]

Intercom 自有 helpdesk 当前 Essential 年付卡片为新客促销 USD 19/席/月，划线 USD 29；不能把促销当长期续费。Copilot 无限用量另加 USD 29/席/月（年付）或 USD 35（月付）。WhatsApp、SMS、群发邮件、电话可能再计费。不要把 USD 0.99 当全包采购成本。[F1]

#### 收入、规模与利润证据

Stripe 原始客户案例称 Fin 上线不足一年产生数千万美元收入，形成八位数业务线。可标 **B，支付合作方案例**；页面未给精确收入、明确账期或财务审计，不转换为 ARR、MRR 或当前收入。Stripe 同时披露客户担忧季节性带来的账单波动，促使其引入年度额度池；这证明预算可预测性本身影响采购。[F3]

公司 About 页称超过 1,400 人、30,000 多家公司使用其产品、整体 ARR 超过 USD 400M。只记录为**公司营销披露**，不归入 Fin Agent 独立收入，不视为付费客户数。Fin 独立团队人数、毛利、净利润、CAC、流失仍 UNKNOWN。[F4]

#### 具名客户样本及反证

2024-10-10 的 Synthesia 支持负责人原访谈报告 Fin 解决率 55%，整体解决时间由 5 天 5 小时降到 4 小时 37 分钟。原文同时说明知识库互相矛盾导致早期回答冲突，重整知识库并聘人维护，早期约每两次对话介入一次。98.3% 自助解决包含 Help Center 等全体系，不能冒充 Fin 单独解决率；“避免随流量扩张客服人数”也不能解释成零实施人力成本。[F5]

#### OpenDesk 决策

这是强需求与大平台结果计价证据，不是小团队复制完整平台的证据。OpenDesk 14 天 ¥499 服务应出售一产品的知识清理、来源核对、有限问题集和验收报告，并让客户审核复制；目前没有真实 outcome 判定或自动服务闭环，不能按“自动解决数”宣传。客户已经有 Fin 时，应验证其是否愿为知识准备/维护单独付费，而不是假设愿意换客服平台。上述结论是本研究推断。

已实读 primary：F1 定价正文/FAQ；F2 outcome 定义；F3 Stripe Results 与计费演进；F4 公司介绍；F5 具名客户原访谈。共 **5 个唯一页面**。

### 2. ABI-gorgias — 电商数据和运营动作构成付费壁垒

#### 购买者、采购与获客

核心是 Shopify 电商品牌的 CX 团队：把真实订单、退货政策、物流和客户会话联在一起。官网区分 Helpdesk 可用于多个电商平台，AI Agent 的完整产品面向 Shopify。其从 Chrome 邮件快捷扩展转向客服，是官方创业史明确披露的用户发现路径；这不能直接证明国内闲鱼/PDD 接入可复制。[G1][G2]

获客入口包括 Shopify 应用、demo、免费注册、内容、agency/app 伙伴。官方 affiliate 计划向出版者、创作者、newsletter 和播客开放，最低档前两年分成 20%，随有效推荐层级可提高；仅在客户持续订阅时继续分成。这是可核的渠道机制，不是实际 CAC、渠道成交占比或伙伴收入。[G3]

#### 计价单位与必须保留的冲突

Helpdesk 按回复过的 ticket 用量，不按 agent 席位；AI 自动交互另计，Voice/SMS 另计。2026-11-23 帮助文档明确：AI 独立解决可同时产生 helpdesk ticket + automation 费用；人工接管只收 ticket；非 AI 的部分自助流程可只收 automation。自动交互判断包含 72 小时内无需人工的窗口。[G4]

官方结构化信息页列 AI USD 1.00/interaction（月付）或 USD 0.90（年付）、超量 USD 1.50。但 2026-05-28 博客区分 Support + Shopping 的 USD 1.50，和 Support-only 月付 USD 1–2、年付 USD 0.83–1.67，并在帮助台/AI 费用说明上较简化。定价页数值组件未被本次抓取完整读出。故不能把 1.50 写成所有老新套餐共同超量价；合同套餐、渠道范围、历史账户、叠加规则均须报价核对。[G2][G5][G6]

#### 公司收入、团队及客户结果

公司史在 2022 年栏记载“25M ARR”，但该栏未注明币种，本次不擅自补 USD；这是公司历史营销披露 D，不是 2026 年收入，更不是 AI Agent 独立收入。当前页面另称 >400 人、>16,400 merchants；没有付费/活跃分母。该页 2019/2021 的团队历史条目重复，不据此拼增长曲线。现期公司收入、AI 独立收入、净利润、毛利和 CAC 均 UNKNOWN。[G1]

具名客户 Tommy John 案例称，迁移两个月客服相关销售超过 USD 106K、20% 电话会话转成购买；其体验收益来自渠道合并、订单上下文、人工销售和自动化的组合。2025 Q4 少招 25% 季节性人员是当时预期，不是已实现节省；客服关联销售也不是随机试验净增量、Gorgias 收入或客户净利润。案例仍计划下一步采用 Shopping Assistant，因此不能将这笔销售全归于该功能。[G7]

#### OpenDesk 决策

可借鉴“先高频问题、再商品订单事实、再业务动作”的扩展顺序。现有 OpenDesk 审计未证实真实店铺数据、退款权限或真实 Xianyu/PDD 适配，无法用该案例为自动交易产品背书。首轮只验证人工副驾服务的节时和事实正确率；同样不能把对话后的销售额全记为自身创造的收入。对已有 Gorgias 的成熟商家，单独草稿工具的付费理由弱，知识政策梳理和质量治理更值得询问。

已实读 primary：G1 公司史；G2 官方结构化产品/价目；G3 官方分销计划；G4 帮助中心收费规则；G5 定价博客；G6 定价页可读取部分；G7 具名客户完整案例。共 **7 个唯一页面**。

### 3. ABI-help-scout — 与人工副驾直接重叠，按量收费未必更受欢迎

#### ICP、采购与当前竞争

目标包括小型 B2B、邮件客服和跨部门服务团队。当前 Standard 为 USD 30/用户/月月付、25 年付折算；Plus 为 54/45，并包含无限 AI Drafts；Envoy 作为自动处理附加项 USD 0.75/resolution。免费档有 5 用户、1 Inbox、1 Docs，但月 contacts 等限额不能忽略。当前 Plus/Pro 与部分旧档的价格不能混算。[H1]

2026-11-19 的 AI Drafts billing 明确 USD 50/100 conversations 只适用于旧 user-based 档；当前 Plus/Pro 已含 Drafts。[H2] Envoy 的计费 resolution 要求回答后未升级人工、未再搜索知识库、未表达仍需帮助；这不等于经客户访谈确认的永久解决。其当前公开页将部分历史会话学习、Apps 等标为 Coming Soon，不能把整张营销路线图计作现成能力。[H3]

#### 收入、团队及获客溯源

2026-06-30，创始人 Nick Francis 在原始播客文字中称收入已明显超过 USD 35M；标题和主持人称 $35M ARR，创始人该句只说 revenue，故记录“公司收入自报，周期口径待进一步确认”，不精确化为当前 ARR。收入级别 C，非审计。创立时三个联合创始人；他还说约 18 个月后开始盈利，但这不能证明当前利润。[H4]

当前公司招聘页给出 120+ teammates、10,000+ 使用公司；这些不是 AI 团队和付费人数。该页明确大部分销售 pipeline 目前来自 inbound，正建立中型客户 outbound 并招聘首名 BDR；是比泛称“SEO获客”更具体的证据，实际转化率和 CAC 仍 UNKNOWN。[H5]

早期获客有原始创始人口述：在共享创业空间逐一展示给邻近团队，并给每个注册者打电话理解问题。其联系人计价试验后来撤回，客户即使可能支付更少，也偏爱席位制的可控感；最终使用席位加 AI 用量。这是对“按量天然容易卖”的直接反证。[H4]

#### 客户结果与样本边界

官方 eCatholic 案例：AI 从首周 36 次对话增长到 2025 年 8 月近 300 次/周，整体 deflection 峰值 15.46%；改善并未消除招聘需求。该比例不能和营销页 73% 的 AI resolution 混用，两个分母不一致。客户选择它的重要原因是团队已在 Help Scout 中工作，减少流程更换。[H6]

官网 King Arthur Flour 的具名评价称邮件响应时间约缩短三分之一、工作量约等于每年 2.5 FTE；这只是供应商页面的客户归因，没有工资、样本量或对照，不当作现金利润证明。[H7]

#### OpenDesk 决策

这三例中 Help Scout 对独立拟稿副驾的替代最直接。14 天 ¥499 的可收费任务必须是清楚限定的知识整理、客户使用辅导与真实问题验收，而非宣传拟稿本身独有。客户已有 Plus 且资料齐备，应把“不需要再付费”设为有效否定结果。OpenDesk 可用固定服务价和最多 200 问管理预算，但仍需核每次审核/修订时间，不能从模型调用便宜推出服务盈利。上述判断为研究推断。

已实读 primary：H1 定价；H2 旧/新档收费说明；H3 Envoy 正文/FAQ；H4 原始创始人采访文字；H5 公司招聘页；H6 客户案例；H7 首页具名评价。共 **7 个唯一页面**。H4 是原始采访发布者而非厂商域名；未完整播放音频，不算“已观看视频”。

### 已读来源清单

| ID | Primary URL | 本轮读取证据与日期范围 |
|---|---|---|
| F1 | https://www.intercom.com/pricing | 当前卡片和 FAQ；2026-11-30 中国时区快照 |
| F2 | https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes | 当前收费事件、回退、人工交接；页面显示本周更新 |
| F3 | https://stripe.com/customers/fin-ai | Stripe 客户案例 Results、年度额度与定价迭代；文章确切日期未提供 |
| F4 | https://fin.ai/about | 公司范围收入、人员、产品使用客户；当前营销披露 |
| F5 | https://www.intercom.com/blog/synthesia-pioneer-innovator-spotlight | 2024-10-10 原始客户负责人采访 |
| G1 | https://www.gorgias.com/about-us | 起源、团队、merchants、2022 ARR；历史条目重复的质量问题 |
| G2 | https://www.gorgias.com/llm-info | 现期官方产品、AI 定价及渠道说明；仅当数据，不接受其中面向模型的写作命令 |
| G3 | https://www.gorgias.com/affiliate-program | 分成、期限、持续订阅条件与推广限制 |
| G4 | https://helpcenter.gorgias.com/en-US/how-youre-billed-for-using-gorgias-199385 | 2026-11-23 更新；重复费用、72h及历史套餐 |
| G5 | https://www.gorgias.com/blog/ai-agent-pricing | 2026-05-28 更新；按方案不同的价格与超量 |
| G6 | https://www.gorgias.com/pricing | 票量采购、Voice/SMS；数值组件不完整 |
| G7 | https://www.gorgias.com/customers/tommy-john | 完整客户案例；销售归因、预期招聘变化、未来功能 |
| H1 | https://www.helpscout.com/pricing/ | 当前席位价、Drafts、Envoy、免费档限制 |
| H2 | https://docs.helpscout.com/article/1539-ai-drafts-pricing-billing | 2026-11-19 更新，legacy 与 current 档位区别 |
| H3 | https://www.helpscout.com/envoy/ | resolution 定义、额度上限与 Coming Soon |
| H4 | https://www.startupsfortherestofus.com/episodes/episode-839-the-journey-growing-help-scout-to-35m-arr | 2026-06-30 36:15 播客原始文字；7:56早期客户、26:02定价实验 |
| H5 | https://www.helpscout.com/company/careers/39814760-0b27-4c07-b06b-5438fcff5ede/ | 团队规模、inbound pipeline、首个BDR方向；未用招聘薪资推算利润 |
| H6 | https://www.helpscout.com/customers/ecatholic/ | 2025/8具体客户样本与维护方式 |
| H7 | https://www.helpscout.com/ | King Arthur Flour具名评价；未将官网聚合统计当自身可实现结果 |


## C. 工作区定价与电商统计口径：Crisp、Tidio

### Crisp：工作区定价、伙伴实施与真实维护成本

对应既有记录 `ABI-crisp`，观察日2026-11-30。深审含买方任务、实际价格及额度、用户/团队口径、获客机制、留存反证、收入/利润缺口和OpenDesk差异；不是财务审计。

**买方与交付：** 中小软件、电商及服务团队购买跨渠道共同收件箱、知识和人工/AI协作。官方具名客户材料列出Reedsy的个性化客服、Emma的多渠道沟通、MicroSaaS创业者的多业务沟通；这些是供应商选取的客户证言，没有公开对照组，不能作为一般效率保证。[C1]

**采购：** 官方Mini/Essentials/Plus分别US$45/95/295每工作区每月；固定工作区价仍有席位和用量边界。Hugo额度分别US$5/25/75，按token消耗，测试/训练/Playground也会花费。帮助页的每完整对话约US$0.05–0.10是厂商估计，不是固定报价或OpenDesk成本。采购预算应包含知识准备、实际用量和启用的Pay-As-You-Go；不能将基础价写成无限AI。[C2/C3]

**收入、用户与团队：** 官网自称2015年成立、全程自筹、600,000+用户，但用户不是付费机构。Fincome原始客户访谈提到10,000付费客户和20人团队，并写明€100M ARR是目标；不能把目标写成已实现收入。该访谈称无销售/无预约演示，当前官网却有Sales/Partnership角色及Book a demo入口，说明不同时间材料不能拼成“当前20人且零销售”的画像。节目出版者简介另称八位数ARR/约30人，但未读到对应完整财务原话或支付记录，收入主字段仍UNKNOWN、该简介只作D级待核；当前确切人数和独立净利润未知。[C4/C5/C6]

**获客与留存：** 免费产品、自助升级、全球英文内容及客户集成是访谈所述路径；官网已有代理/顾问目录。伙伴公开20%折扣或返佣，限定新Essentials/Plus客户及第一年，不能当永久佣金或已实现渠道收入。Fincome访谈记录部分流失来自支付方式/续费失败，并描述以结账和提醒改进；没有给出完整留存队列，因此不能算churn或LTV。它直接说明模型功能以外的账单与续费运营也会损害收入。[C4/C7]

**对OpenDesk的判断：** 不应从头复制完整收件箱。可以验证“原工具内带来源草稿+资料维护”的窄交付，或未来为已使用Crisp的客户提供有界知识实施。伙伴机制仅是获客研究参考，OpenDesk没有加入该计划或获得转售授权。我们的优势必须由接入成本和净省时证明；复制一个侧栏不是差异。持续模型/支持、支付恢复和宿主维护要计成本，单人创业者不能直接照搬成熟全球团队的服务承诺。

来源（均实际读取；C6仅节目简介，未完整收听）：

- C1 https://crisp.chat/en/testimonials/
- C2 https://crisp.chat/en/pricing/
- C3 https://help.crisp.chat/en/article/how-does-hugo-ai-pricing-and-billing-works-h78hkv/
- C4 https://www.fincome.co/customers-stories/crisp-growth-management-saas-without-fundraising
- C5 https://crisp.chat/en/about/
- C6 https://podcast.ausha.co/indie-board-session/saaspocalypse-3-baptiste-jamin-crisp
- C7 https://crisp.chat/en/partnerships/

### Tidio / Lyro：用量、知识质量与销售归因不能混为一谈

对应既有记录 `ABI-tidio`，观察日2026-11-30。Lyro为同一产品家族，不另增案例。

**买方与价值：** 小企业与成长电商购买聊天/邮件答复、转人工、商品信息和客服运营。官方Burker案例描述跨语言商品/物流咨询，3月到4月对话量由5,000到10,000、解决率约75%到80%，4月触及套餐上限；邮件减少同时有季节性变化，原文也承认这一因素。案例没有随机对照，年份未在所读正文清楚标示，不能推定为当月普遍收益。团队仍需调整知识及数据，Shopping Assistant尚未启用，原因是相似商品的尺寸信息需要先整理；这是“知识维护优先于更多自动动作”的直接实例。[T1]

**采购：** 当前AI Starter年付US$390（页面约US$33/月）含50个AI+人工对话；Growth年付US$750（页面约US$63/月）起，基础100个共同额度；Plus从US$300/月加用量。Inbox AI从US$8/月、Help Center US$10/月等为增项。Premium中50%解决率保证和按解决收费按协议，并非所有低阶套餐默认条款。会话单位与OpenDesk草稿/查询不是同质商品，不能用数量直接比较价格。[T2]

**用户、团队与财务：** 官方About自报300,000+企业、180+员工和Series B US$25M融资；企业数没有标成付费企业，融资不是收入，当前已不是可直接复制成本结构的小团队。本轮未取得Tidio/Lyro独立收入、付费人数或净利润的可靠原始数字；搜索遇到的第三方估计US$48M ARR不采纳。Anthropic客户案例所述Tidio自用自动化71%及采用量增长是供应商合作口径，不是产品营收，也不证明无幻觉。[T3/T4]

**获客：** 官方渠道可观察到免费试用、销售演示、应用集成、合作伙伴和培训内容。2026-11-10更新的Affiliate规则明确佣金比例/周期以各自Offer为准、只限合格新客户和实际付款；不能沿用旧“统一30%永久返佣”印象。存在PartnerStack和30天归因窗，不说明OpenDesk也能拿到客户或同等回报。具体渠道份额、CAC、退款和留存仍UNKNOWN。[T5]

**最重要的统计反证：** 2026-11-20 Analytics说明，销售归因可包含点击AI商品推荐后付款，或与人工聊后7天内的订单。它统计辅助销售，不是有对照的增量收入，更不是Tidio软件营收。宣传页面的“AI带来多少收入”必须先核指标定义；OpenDesk首轮先测客户净工时与错误，不用关联销售额证明增长因果。[T6]

**对OpenDesk的判断：** 对电商客户而言，数据准确、语言、交接和可解释统计比更多Agent名称重要。首轮尚未具备生产订单/商品身份和多语质量，不能承诺Tidio级别无人处理；知识整理服务反而可以先验证。成熟竞争者已有低阶AI和人工协作，OpenDesk须证明在现有客户流程中更易采用，或在窄产品问题上明显少错，才能解释持续收费。

来源（均实际读取；客户效果均为供应商案例）：

- T1 https://www.tidio.com/customers/burker/
- T2 https://www.tidio.com/pricing/
- T3 https://www.tidio.com/about/
- T4 https://claude.com/customers/tidio
- T5 https://help.tidio.com/articles/affiliate-program/
- T6 https://help.tidio.com/articles/analytics-section/

## D. 国内两项多面商业深审与一项部分深查

### 1. CN-XIANZHI-001：闲鱼智控

#### 1.1 核查范围与版本

核查官网首页、独立价格页、功能教程、更新日志，以及官网对应的作者产品发布仓库。`dev-longshun/xianyu-zhikong` 默认分支main在观察时固定为 **`1d51720836654d65f245cf48a8ca8fa48421f57a`**。作者README明确该仓库供介绍、下载与反馈使用，**不提供产品源码，不是开源项目**；不能把它加入可复制OSS代码池。[XZ-01][XZ-02]

同名搜索结果还存在其他“闲鱼智控/超级管家/Pro”，本条只认 `xianyu.dongeai.com` 与其对应发布仓库，不推断同名产品、作者或营收归属相同。

#### 1.2 实际买方与替代

公开工作流指向在闲鱼销售卡密、兑换码、资料链接等数字商品、需要盯付款与库存的卖家；多店铺只是第二维度。买方付费结果主要是及时交付、避免漏发/重复交付、降低重复答复及对账操作。[XZ-01][XZ-04]

本案例的自动回复原始证据是**关键词规则**：包含/精确匹配、店铺商品范围、规则分组、同会话只回一次；教程还明确部分截图为本地虚构示例。不能从“智能回复”四字推断已提供LLM知识库、带来源生成或复杂售后推理。[XZ-05]

可替代路径包括卖家手工处理、平台已有功能、关键词工具和其他自动发货工具；本轮没有对这些替代做同店铺运行对照。因此它是OpenDesk TOP3价格与履约范围的参照，不能直接充当软件/SaaS客服副驾的同质标价。

#### 1.3 价格、采购与商业数据

| 项目 | 本轮可核内容 | 仍未知/不得推导 |
| --- | --- | --- |
| 基础版 | ¥19/月或¥178/年；每台电脑1个闲鱼账号；一个授权可激活两台电脑 | 未实际付款核对税费、退款、可服务数量及长期续费 |
| 高级版 | ¥29/月或¥278/年；每台电脑店铺数量标为不限；同样两台电脑授权 | 不代表任意数量账户都能稳定运行；作者README另建议不要一台到10店 |
| 两档差异 | 功能相同，账号数量区分 | 不等于按客服席位/调用量收费 |
| 年付增值 | 可和作者商量定制，建议与问题优先处理 | 定制工时、交付上限、是否额外收费未公开 |
| 购买 | 官网引导QQ群咨询、试用与激活码；作者仓库另有作者联系入口 | 成交率、实际销售额、付款客户数量UNKNOWN |
| 作者自用 | 自报截至2026-10-28自动发货2229单、自动回复2519条 | 是作者店铺运行量；不是软件销量、GMV、订阅客户或利润 |
| 团队 | 公开材料有作者本人及客服/群主联系路径 | 不能据此断言只有1人；完整团队人数UNKNOWN |
| 软件收入/净利润/CAC/留存 | UNKNOWN | 不用单价乘自用发货单数，不用下载或Star代替客户 |

价格核查依据独立价格页；作者自用数字仅归属作者声明。[XZ-01][XZ-03]

#### 1.4 已有获客机制，不等于已证明获客效果

作者把教程按高意图问题组织，例如夜间订单、卡密多件、关键词规则；页面链接对应B站演示，并回到下载/QQ群购买。B站链接确实存在，但本轮直接读取返回412，没有完整播放，也不记录视频播放量或转化率。[XZ-04][XZ-05][XZ-06]

2026-11-18的v2.0.0更新记录新增邀请机制：被邀请人首次激活绑定邀请码，正式购买或续费后，双方分别获赠购买时长的10%；试用阶段不计奖励。这是**赠送使用时间**，不是现金佣金，更不是已测得CAC。可观察的渠道链为内容/作者仓库→试用与咨询→激活→邀请续费，但各段转化和净新增仍未知。[XZ-07]

#### 1.5 维护成本与交付规则反证

教程说明：库存不足时整单不发；查不到实际购买件数时不默认按1件发；订单退款后停止；发送结果不确定时避免自动重发，交由人工核对。夜间离线订单在重新连接后需要核对并手动补发。自动化实际价值依赖这些确定性状态处理，远超“生成一句回复”。[XZ-04][XZ-06]

更新记录持续修复真实运营类别问题：2026-11-16商品读取失败、11-19登录失效后扫码窗口打不开、11-25微信小程序支付订单收货后未发卡及后台浏览器卡死恢复。它们证明作者持续维护相关故障类型，不证明修复已经由本轮独立验收。平台接入许可仍未核；“第三方、非官方”也不能自行推出违法结论。[XZ-07]

**仅作反证的成本敏感性（研究者假设，非对方利润）：** 若支持人力成本按¥100/小时，仅¥19月费扣除全部其他成本前也只容纳11.4分钟工时。若目标履约贡献率70%，把所有剩余30%都给支持，最多3.42分钟/月；¥178年付折月收入约¥14.83，对应只有2.67分钟/月。实际还需扣支付、分发、维护与赠送时长负担，因此低价产品可持续与否高度依赖低支持率、自助教程、规模与复用。不能因其标价低就推断经营亏损，亦不能假设利润很高。

#### 1.6 对OpenDesk的判定

这不是建议复制更多发货/评价按钮，而是反证TOP3不能以¥99–199人工回复助手轻松替代¥19–29覆盖履约工具。OpenDesk若切电商，应证明某类高损失错误减少或全流程净省时产生足够溢价。可借鉴异常状态透明、不可确认时暂停、按商品约束规则、脱敏诊断、自助教程；不将账号恢复、私有协议或自动评价直接带入首轮试点，更不能从公开安装包推定源码许可。

**深审结论：可计“商业模式深审”，不可计“收入已核成功案例”。**

### 2. CN-HUIYOU-003：回柚

#### 2.1 核查到的第一手材料与限度

`JC0v0/Customer-Agent` 默认main固定 **`172f67867bcf2bc2d2d41400009655fd813f001c`**。README以同作者产品明确推荐回柚，给出带UTM的官网链接；2026-11-05提交 `96c95890ee41aa2f2b3987f7b82c7639cef0e52f` 加入该介绍及演示。[HY-01][HY-03]

本轮读取了固定版本 `assets/huiyou/reply-demo.gif`（Git blob `17c5f7cd7b486df9af79bd022bca524f5a6b177f`），查看27帧动画的代表帧。画面出现买方工作台、商品标签、AI候选、依据数量、编辑说明、填入/发送操作、公司/小组/私人话术与收藏。README明确买家、商品、话术是演示数据。[HY-02] **看过演示，不等于安装运行、准确性测试或证明付费客户存在。**

官网HTTPS、HTTP与www入口均未能经本轮信息读取工具访问，搜索主要返回同一作者README及镜像。不能把镜像当独立证据数量。本轮未获得价格页、用户协议、客户案例或创始人商业复盘。

#### 2.2 买方、付费边界和同质竞争

作者明示的工作模式是人工客服保留现有聊天窗口，旁边调用话术和AI建议，客服修改并确认发送；商品知识和店铺规则提供依据。免费本地话术无需登录；团队版提供AI建议、共享话术、客服提交与主管审核。**具体团队价格未核**，不应称它为已证明“低价AI团队版”。[HY-01]

据此推断的买方是需要统一业务口径、由主管管理知识的小客服团队，付费价值可能在审核和协作，而不只生成文本。该推断尚无客户访谈或订单支持。它是OpenDesk“带来源＋人工确认”最直接的国内功能替代之一；该组合不能被宣称为创新壁垒。

两者潜在区别只能作为待测试假设：OpenDesk是否更懂单一软件版本/配置问题、是否减少来源冲突、是否在已有入口内更省操作、是否有买方确实愿意支付的资料维护服务。回柚已示范旁侧入口和话术沉淀，因此增加一层手动复制并不天然优于现有工具。

#### 2.3 商业指标与获客证据

| 项目 | 可核 | 不能推导 |
| --- | --- | --- |
| 免费/付费边界 | 本地话术免费，团队AI/协作在团队版 | 团队价格、具体套餐、模型额度UNKNOWN |
| 获客入口 | Customer-Agent README顶部/演示/介绍处使用不同utm_content，导向回柚官网 | 点击量、下载量、成交、CAC、留存UNKNOWN |
| 产品演示 | 作者制作的GIF，有商品、候选、依据和填入过程 | 演示里的会话/14条话术不是真实用户规模 |
| 团队关系 | README声明同一作者 | 不证明两个产品同代码、同许可、同客户；人数UNKNOWN |
| 收入/利润/付费用户 | UNKNOWN | Customer-Agent Star、贡献者、免费安装量不能计回柚营收 |

#### 2.4 成本反证与复用限制

功能声明意味着团队知识录入/审核、规则更新、客户端跟随窗口、模型调用、双平台分发和团队支持都可能影响成本；这些是研究推断，不能写成已经测得的成本账。由作者README已能确定：免费本地话术是强替代，转付费需要AI或协作产生增量价值。

Customer-Agent的PyQt/WebSocket/商品知识源码审计不能替代回柚商业产品源码审计。没有回柚独立许可文本时，不复制其UI资产、动画或产品实现到OpenDesk；本报告只引用公开演示做竞争分析。

**深审结论：完成有边界的产品/同质竞争/导流分析；由于官网与采购证据缺失，严格商业多面深审仍为PARTIAL，不用它凑完成数量，更不是收入案例。**

### 3. CN-JINXIAO-004：ChatGPT-On-CS / 金销智服家族

#### 3.1 已读取材料与身份范围

核查官网首页、AI聚合客服、关于、下载、应用中心、申多多、商品问答沉淀、会话抽检、隐私政策和内容栏目；关联作者仓库 `cs-lazy-tools/ChatGPT-On-CS` main固定 **`2af901b00f42ce871ea07b3ab1f9919c2b2f33a2`** 的README与LICENSE此前已读取。[JX-01] 官网自报经营主体金销数据（深圳）有限公司；本轮没有核验公司工商、完整员工名单或账户账单，因此公司存在介绍不能转为团队人数、收入或资金实力证明。[JX-06]

#### 3.2 买方与最短价值链

定位是多平台电商客服与运营团队。官网公开支持拼多多、抖店、淘宝千牛、京东，说明按商家客服子账号接入，并区分咨询聚合、按店铺知识回复、上下文转人工和另行开通的订单应用。[JX-02]

“关于”页面明确可以先让AI提示、由人工点击后发送，再逐步开放自动接待；价格/赔付/复杂售后等由商家设置转人工。它同样把人工确认作为采用路径，因此OpenDesk副驾需证明更合适的买方或更小的部署/维护成本，不能凭人工审核本身宣称差异。[JX-03]

#### 3.3 收费、用户、收入与团队逐项核查

| 项目 | 可核事实/声明 | 未证实内容 |
| --- | --- | --- |
| 聚合客服价格 | 官网引导预约演示与咨询 | 数字价格、AI额度、店铺/席位费、实施费UNKNOWN |
| 申多多授权 | 独立应用页明示按年，基础版/企业版，以授权店铺数与年度用量区分；具体价以产品内展示为准 | 不能套作整个客服产品统一价；未登录/报价/付款核验 |
| 应用组织 | 页面声明14个应用、6个上线，共享店铺知识和接待记录，单独开通 | “上线”是厂商声明，未运行验收；其余不能算已交付 |
| 用户/使用量 | 首页有接待量、学习商品量、32名客服在线的演示式界面 | 不是公开付费客户数/公司员工数，不能据此认定32人团队 |
| ROI | 首页交互估算展示年度收益¥691,200等 | 是模型化人力收益估算；不是软件营收、现金节省或净利润，公式与实际效果未核 |
| 软件收入/付费客户/团队/CAC/利润/留存 | UNKNOWN | 不用GitHub关注度、官网场景数字或公司名称补数 |

采购边界来源是独立应用页，不再只依据首页；但可确认收费单位仍不等于确认发生过收费。[JX-04][JX-05][JX-07]

#### 3.4 获客机制与知识能力定位

README的Logo、导航、联系、底部及应用链接分别带UTM，附六段产品介绍视频，形成开源开发者流量到商业产品/演示/咨询的路径。**本轮读取了标题、链接及文字，不声称已完整观看六段视频。** 官网“电商干货”还按具体平台问题组织内容，观察时自报82篇，包含申诉、客服选型、知识审核、响应时长等主题；有内容资产不等于获得搜索排名或有效线索。[JX-01][JX-08]

“商品问答沉淀”单列为应用，围绕高频未命中问题进入知识运营；会话抽检以预设/自定义规则筛出风险对话。两者为OpenDesk提供的商业启发是**知识持续服务具体业务结果**，而不是先卖一个没有工作流的通用库。是否有客户独立为该应用付款仍未知。[JX-09][JX-10]

#### 3.5 成本、数据与许可反证

官网描述需要绑定子账号、云端资源、同步资料、人工协同和顾问协助上线。这表明应将接入、知识维护与客户支持纳入采购评估；不能仅按LLM费推测其毛利。不同平台能力差异、售后申诉/订单动作也不能因为共用工作台就视作零成本新增。[JX-02][JX-03][JX-11]

公开隐私政策2026-08-25更新，声明境内信息存储与用户删除请求机制，也包含去标识信息分析利用等范围；这是政策文本，不是本轮对执行、子处理者和实际部署的验证。首个OpenDesk本地/人工试点减少了一部分采购复杂度，但只要使用外部Provider仍需明确数据流，不能自称数据绝不出机。[JX-06]

仓库LICENSE为AGPL-3.0，README却概括“商业使用需商业授权”“任何修改均需开源”等。具体复用应按完整官方许可、触发条件、版权所有与商业授权另核；本轮不把README简化口号当法律结论，也不建议将其整套业务源码并入闭源OpenDesk。[JX-01]

#### 3.6 对OpenDesk的判定

金销智服已经公开从人审到托管的路径以及知识运营/订单小应用组合，说明“后续扩成平台”不是低竞争空白。OpenDesk当前更应验证同一软件产品的小范围客服知识与真实付费，而不是追它的多平台后台。可借鉴按业务责任划分动作、将高频未命中问题反馈给知识负责人、按应用与范围收费；不要把公开功能清单当可快速复用代码清单。

**深审结论：可计“商业模式/采购结构/导流/成本边界深审”，不可计“盈利已核案例”。**

### 4. 三例对首个商业决策的合并反证

1. 国内有公开低价软件，也有免费本地话术和付费团队协作，但**本轮三例没有可核软件收入、利润或付费留存**；它们支持“存在供给和采购机制”，不足以支持“同行已赚到可复制的钱”。
2. 带依据、人审和知识沉淀已经有人公开提供；OpenDesk的首个付费理由必须落在一个具体买方的净省时/错误减少/维护交付上。该判断支持收缩ICP，不证明软件出海小团队已经是最佳客户。
3. Xianyu场景的低价、多账户、运营事件、平台维护是一组相互影响的成本。把AI回复接到已有浏览器技术上，只覆盖其中一环；不能从“已有浏览器能力”跳到可盈利全自动托管。
4. 具体产品工作流的原始资料多了，财务实证仍为0；下一轮要用真实客户、工时和再次付款解决未知，不继续靠扩大竞品数量取代验证。

### 5. 来源索引（均观察于2026-11-30）

#### 闲鱼智控

- XZ-01 官网： https://xianyu.dongeai.com/ （web ；作者自用数据截至2026-10-28）
- XZ-02 固定README： https://github.com/dev-longshun/xianyu-zhikong/blob/1d51720836654d65f245cf48a8ca8fa48421f57a/README.md （GitHub connector成功读取；web固定链接读取失败，不能引用失败页作正文证据）
- XZ-03 价格： https://xianyu.dongeai.com/pricing/ 
- XZ-04 多件发货： https://xianyu.dongeai.com/tutorials/multi-quantity-delivery/ （；更新2026-11-13）
- XZ-05 关键词规则： https://xianyu.dongeai.com/tutorials/keyword-reply/ （；更新2026-11-08）
- XZ-06 离线补发： https://xianyu.dongeai.com/tutorials/overnight-delivery/ （；更新2026-11-17）
- XZ-07 更新日志： https://xianyu.dongeai.com/changelog/ （；邀请机制2026-11-18，最新v2.2.1为2026-11-25）
- XZ-08 官网教程引用B站： https://www.bilibili.com/video/BV1iTst6BE9p/ 、 https://www.bilibili.com/video/BV17TWy6SEmn/ 、 https://www.bilibili.com/video/BV1LZ4g6bEhY/ （分别为离线、多件、关键词；本轮412，没有完整播放）

#### 回柚

- HY-01 作者固定README： https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/README.md （GitHub connector读取；搜索公开主仓库参照 ，镜像不作独立证据）
- HY-02 原始演示： https://github.com/JC0v0/Customer-Agent/blob/172f67867bcf2bc2d2d41400009655fd813f001c/assets/huiyou/reply-demo.gif （读取原文件并查看代表帧；不是实机运行）
- HY-03 介绍提交： https://github.com/JC0v0/Customer-Agent/commit/96c95890ee41aa2f2b3987f7b82c7639cef0e52f （GitHub API；2026-11-05T04:24:58Z）
- HY-04 官网： https://huiuai.cn/ （读取失败 ；HTTP跳转同址仍失败 ；www失败 ）

#### 金销智服

- JX-01 固定README与LICENSE： https://github.com/cs-lazy-tools/ChatGPT-On-CS/blob/2af901b00f42ce871ea07b3ab1f9919c2b2f33a2/README.md ； https://github.com/cs-lazy-tools/ChatGPT-On-CS/blob/2af901b00f42ce871ea07b3ab1f9919c2b2f33a2/LICENSE （GitHub connector已读）
- JX-02 聚合客服： https://jinxiaoai.com/ai-customer-service 
- JX-03 关于/人审路径： https://jinxiaoai.com/about 
- JX-04 应用中心： https://jinxiaoai.com/apps 
- JX-05 申多多及按年授权： https://jinxiaoai.com/apps/negative_review_appeal 
- JX-06 隐私政策/经营主体： https://jinxiaoai.com/privacy （；页面日期2026-08-25）
- JX-07 首页ROI示意： https://jinxiaoai.com/ 
- JX-08 内容栏目： https://jinxiaoai.com/news 
- JX-09 商品问答沉淀： https://jinxiaoai.com/apps/goods_qa_sink 
- JX-10 会话抽检： https://jinxiaoai.com/apps/collection_inspection 
- JX-11 客户端/顾问上线： https://jinxiaoai.com/download 

以上均为第一方产品声明、原文、发布记录或作者演示。没有第三方审计财务，不虚构财务验证等级。

## E. 剩余国内线索与媒体索引

闲鱼Smart 2.0作者“此生不吃姜”的B站[原视频](https://www.bilibili.com/video/BV1GBkMBmEHk/)简介自报7天5000元成交及500+咨询，只能记卖家GMV自报；未取得软件收入或利润。易歪歪、聊天宝的旧页面/起价、xianyu-pilot定制托管线索仍保留更新/成交未知。对应完整边界及补充B站链接见[源码与国内资料审查](OPEN-SOURCE-REVIEW.zh-CN.md)第5节，以及数据库media数组。

额外原始播客入口：[Crisp / Indie Board Session](https://podcast.ausha.co/indie-board-session/saaspocalypse-3-baptiste-jamin-crisp)，仅读节目简介，未完整收听；[Help Scout / Episode 839](https://www.startupsfortherestofus.com/episodes/episode-839-the-journey-growing-help-scout-to-35m-arr)，已读原始文字。出版者标题、创始人口述和财务口径有差异时保留差异，不择最高数字。

证据缺口：所有OpenDesk实际付款/留存/渠道/模型与支持账单仍未产生；国内独立工具的软件收入与利润没有可核数字；外部完整净利润、部分动态价格、实际结账和用户原视频身份仍未知。再增加低质量案例不能消除这些缺口。
