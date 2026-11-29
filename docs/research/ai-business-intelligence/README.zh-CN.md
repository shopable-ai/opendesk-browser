# OpenDesk AI Business Intelligence R1 — 客服、知识库与商业案例研究入口

> 2026-11-30 · OD-AI-BUSINESS-INTELLIGENCE-R1 · REFERENCE_SEED_SAVED / RESEARCH_NOT_CLOSED
> Browser 静态文档基线 20024a17f31843ac41815638dbebec9d71d55626（main）。Desktop 既有产品路线见 [PRODUCT-ROADMAP](https://github.com/shopable-ai/opendesk/blob/master/examples/ai-customer-support/PRODUCT-ROADMAP.md)（master）。本次只保存可复查的研究材料与续接任务，不新增功能、改变产品合同或宣称真实渠道已接通。

## 1. 原始目标与当前决策

研究浏览器知识库、AI 客服、智能回复、垂直电商助手等小团队创业案例如何获得收入；评估 OpenDesk Browser 与 Desktop 能否以现有能力低成本获得首批付费客户。寻找真实需求、付费意愿、技术复用、获客成本和可持续利润的交集。不能只堆功能或只研究 GitHub Star。

优先候选：现有 AI 客服作为垂直收费产品、知识能力按验证结果共享、浏览器作为就地使用和获客入口、桌面作为获准桌面聊天渠道的专业入口。所有商业定位、价格与公共服务架构为待验证假设，而非批准实施。不要为此重新创建浏览器客服项目。

## 2. 商业案例及收入证据（2026-11-30 核查）

证据等级：A=独立可核验支付/财务数据；B=支付服务商或可信合作方案例（非独立审计）；C=创始人直接自报/访谈；D=转述、营销或间接来源；UNKNOWN=尚无收入证据。官方功能页只证明公开功能声称，不自动提高营收证据等级。MRR/ARR 是月/年经常性收入，不是利润、累计收入或 GMV。数字按来源日期保存，不当作今日收入。

| 案例 | 收入、时间、证据 | 官方/原始线索与借鉴 |
| --- | --- | --- |
| Chatbase | 2026-03 达 US$10M ARR；B | [Stripe 客户案例](https://stripe.com/customers/chatbase)；[官网](https://www.chatbase.co)。自助 SaaS + 企业销售，基础套餐和超额用量收费；验证从知识问答到可执行客服 Agent 的成长路径。Stripe 案例并非审计财报。 |
| DocsBot AI | 2026-02 达 US$1M ARR；C | [创始人 2026-03-02 原文](https://uglyrobot.dev/articles/1m-arr)；[官网](https://docsbot.ai)。研究知识库价值、首次上手、B2B 定价、代理合作；作者也披露 2025 下半年增长停滞。 |
| Jetwriter AI（原 ChatGPT Writer） | 合作方案例称首年 US$20k MRR；D，具体月份、当前 MRR 与创始人原文待核 | [合作方案例](https://fcto.ai/case-studies/jetwriter/)；[官网 About](https://jetwriter.ai/about)。Gmail、WhatsApp Web 等原位拟稿、用户审核后发送；官网称 Chrome 商店 50 万以上用户，此为厂商/商店口径，不是活跃或付费人数。上一轮提到的 2024-11 收入日期本次未核实，不作为已证实事实。 |
| SiteGPT | 2026-02-25 转述创始人突破 US$20k MRR；D | [转述及原帖线索](https://arrfounder.com/news/sitegpt-crosses-20k-mrr)；[官网](https://sitegpt.ai)。需回溯原帖并核对流失与后续数据；不宣称已达百万 ARR。 |
| Superpower ChatGPT / Superpower Daily | 2026-07-08 创始人访谈称整体五位数美元 MRR；C | [Indie Hackers 访谈](https://www.indiehackers.com/post/3rIbjigZxiFsrgqJjJYp)。扩展和 newsletter 合并业务；不把合并收入归因于扩展订阅。研究小工具、社区反馈、免费分发与内容获客。 |
| eesel AI | UNKNOWN | [Chrome 商店](https://chromewebstore.google.com/detail/eesel-ai-agents-for-custo/ejhkkbilnpifailgngpkgmiofhioacjd?hl=en)；[帮助中心](https://docs.eesel.ai/)。同一知识与 Agent 跨网页复用、网页转知识、客服拟稿；直接对照 OpenDesk 的剪藏+知识问答链。 |
| 快语 AI / 快易回 | UNKNOWN | [官方下载页](https://www.talkq.cn/download)。Windows 快捷话术、桌面聊天助手、电商工作台、Chrome/Edge 插件；官方当前插件说明仅 WhatsApp，不能推定所有 Windows 渠道均支持浏览器。上轮提到用户数量未在本轮重新核实。 |
| Text Blaze | UNKNOWN；官方价格是收费证据而非收入 | [套餐](https://blaze.today/plans/)。个人 Pro/团队 Business、动态话术、共享模板；研究不依赖复杂模型的低成本高频付费。 |

上轮其余待查线索（非已核实商业结果）：CustomGPT.ai、Botsonic、Chatling、Intercom Fin、Tidio、Gorgias、Crisp、Chatwoot、Magical、AI Blaze、Sider、Monica、HARPA AI、芝麻小客服、晓多科技、快麦、美洽、Udesk、网易七鱼、ChatGPT-On-CS。逐一补官方 URL、价格、收入来源、客户/团队、成本与失败证据，避免把品牌别名或同一产品重复计数。

## 3. 闲鱼与电商客服源码参考（重点增量）

以下来自公开仓库 README/元数据，本轮未 clone、运行、审计依赖或验证任何真实闲鱼账号。Stars 为网页观察近似值，不是买家、商户或收入。GPL/AGPL 可商业使用但有相应源码与分发/网络使用义务；不等于可无条件复制至闭源产品。每个实际复用决定须固定 commit，核对 LICENSE、上游及依赖许可、平台权限和安全。没有明确许可时不复制代码。任何平台接入以官方允许、商户授权和数据最小化为前提，不复用私有认证、Cookie 提取或风控绕过实现。

| ID | 源码仓库 | 公开许可/关注度 | 可研究的功能与设计 |
| --- | --- | --- | --- |
| XY-01 | [shaxiu/XianyuAutoAgent](https://github.com/shaxiu/XianyuAutoAgent) | GPL-3.0；约 9.7k Stars | 多轮上下文、意图路由、议价和客服角色协作；研究确定性业务规则约束模型。 |
| XY-02 | [zhinianboke/xianyu-auto-reply](https://github.com/zhinianboke/xianyu-auto-reply) | AGPL-3.0；约 8.2k Stars | 多账号、商品、订单、消息/回复、发货管理；观察后台信息架构与业务数据模型。 |
| XY-03 | [GuDong2003/xianyu-auto-reply-fix](https://github.com/GuDong2003/xianyu-auto-reply-fix) | AGPL-3.0；约 3k Stars | 回复策略、消息通知、异常恢复及维护；与上游系谱核对，不把派生项目当独立市场需求。 |
| XY-04 | [xueshengshuma/XianyuAutoAgent](https://github.com/xueshengshuma/XianyuAutoAgent) | LICENSE/上游待核 | FastAPI/React/Electron 相关目录；本地客服、半自动拟稿、接管、统计和诊断；对照 Desktop。 |
| XY-05 | [dameng2026/xianyu-pilot](https://github.com/dameng2026/xianyu-pilot) | README 声明 Apache-2.0，依赖待核 | FastAPI/Vue 3、多账号、商品订单、部署与安全文档；优先核可复用的独立业务模型。 |
| XY-06 | [chenjicai2024/xianyuAIauto](https://github.com/chenjicai2024/xianyuAIauto) | LICENSE/上游待核 | 商品上下文、图片理解、语音转写、人工接管、桌面控制台。 |
| EC-01 | [JC0v0/Customer-Agent](https://github.com/JC0v0/Customer-Agent) | README 声明 MIT；已在 Desktop 路线中出现 | 拼多多客服、商品与客服知识、转人工；不重复已完成竞品调查。 |

扩展发现入口：[GitHub xianyu topic](https://github.com/topics/xianyu)。后续查 issue/release、活跃维护、分支派生和可运行性；只在自有 fixture、明确允许的渠道或授权测试环境验证。发货、改价、退款、订单确认等不可逆业务动作不纳入首期自动发送；先做草稿、人工审核及可靠回执。

## 4. 知识库及客服基础设施候选（新增索引）

| 参考 | 研究用途 |
| --- | --- |
| [Dify](https://github.com/langgenius/dify) | RAG、Agent 工作流与管理；独立服务/API 复用、许可待深审 |
| [RAGFlow](https://github.com/infiniflow/ragflow) | 文档解析、检索与来源定位 |
| [FastGPT](https://github.com/labring/FastGPT) | 知识问答与工作流 |
| [MaxKB](https://github.com/1Panel-dev/MaxKB) | 企业知识与 Agent 平台 |
| [AnythingLLM](https://github.com/Mintplex-Labs/anything-llm) | 本地优先、知识空间与桌面部署 |
| [Chatwoot](https://github.com/chatwoot/chatwoot) | 多渠道会话、共享收件箱、人工接管与客服运营 |
| [Jev Chat macOS](https://github.com/jev-chat/jev-chat-jarvis-mac) | 桌面聊天感知与副驾；沿用 Desktop 既有试验任务，不重跑 |
| [TGO](https://github.com/tgoai/tgo) | 多 Agent 客服、知识与人工协作；许可/运行待核 |

这些仓库仅确认公开入口/产品定位；不宣称代码或商业许可已审查通过。公共业务能力先比较本地已有实现、可独立接入第三方服务、自研三种路线；不把外部 RAG 平台直接引入当前产品。

## 5. OpenDesk 已有资产及不重复原则

本轮实际阅读 Browser 项目 README 与 Desktop PRODUCT-ROADMAP，未审计全部源码或重跑测试。以下描述为文档与历史证据，不是本轮实测。

| 现有 owner | 可复用方向 / 边界 |
| --- | --- |
| [ai-knowledge-answers](../../../projects/ai-knowledge-answers/README.zh-CN.md) | 已有独立客服 Sidebar Tool v2（README 标记 0.1.7），正式工作台接待/知识库/手动问答；历史 Chrome 验收限定本地测试页。六页业务预览不等于真实客户/商品/订单接入；包一致性、真实 Provider、新安装仍有待验项。先查现行状态，不新建客服扩展。 |
| [knowledge-inbox](../../../projects/knowledge-inbox/README.zh-CN.md) | 来源明确的知识收集、Markdown、导出与受控本机文件写入；不是已实现的企业共享 RAG。 |
| [web-markdown-clipper](../../../projects/web-markdown-clipper/README.md) | 网页区域摘录与 Markdown 编辑；研究显式选择加入业务知识、出处/时间/版本、去重、权限与撤回。禁止默认上传或未经批准跨应用访问私有内容。 |
| [prompt-shortcuts](../../../projects/prompt-shortcuts/README.zh-CN.md) | 提示词编辑、插入及交互参考；话术业务边界、团队共享另行验证，不直接改变既有 owner。 |
| [webflow](../../../projects/webflow/) | 已有工作流项目；具体可用脚本、授权与执行回执由现有审计 owner 验证，不以目录证明业务已可自动化。 |
| [Desktop ai-customer-support](https://github.com/shopable-ai/opendesk/tree/master/examples/ai-customer-support) | 既有六业务页与审核流程，真实个人微信身份/自动发送未验证；遵循 PRODUCT-ROADMAP 的 CHANNEL-R4、QUERY-Q1 等任务分工。 |

现有研究的边界：
- [市场情报](../market-intelligence/RESEARCH-STATE.zh-CN.md)：扩展榜单、增长、数据管道与市场证据；本轮不重跑。
- [小应用工厂](../app-factory/RESEARCH-STATE.zh-CN.md)：宿主能力、机会账本和成本；本轮不重复分类/建账。
- [Desktop 产品路线](https://github.com/shopable-ai/opendesk/blob/master/examples/ai-customer-support/PRODUCT-ROADMAP.md)：客服功能、六页 UI、渠道合同与测试；本轮只补商业与外部参考，不重写设计。
- 已有机会账本使用既有 opportunityId，由原 owner 精确关联；不自动按相似名称合并或重复建账。

## 6. 候选产品与最小架构（研究假设）

候选：跨平台客服、企业知识库、网页 AI Reply、智能话术、电商客服、销售/外贸助手、网站客服组件、知识采集、企业内部问答。先比较一个统一产品与多个收费入口、浏览器免费获客+桌面专业版、独立知识 SaaS 与垂直行业产品。先选择一个 ICP 与付费任务，证实后再扩张。

```mermaid
flowchart TD
  B["Browser: 当前网页、侧栏与获准采集"]
  D["Desktop: 获准本地聊天与人工接管"]
  K["知识与来源：FAQ、商品、政策、版本"]
  E["现有客服业务引擎：检索、拟稿、审核"]
  A["渠道 adapter: 身份、授权、失效、回执"]
  C["可选云能力：账户、团队、同步、计费"]
  B --> A
  D --> A
  A --> E
  K --> E
  E --> A
  C -. "经单独验证和授权" .-> K
```

该图不是实施合同。不要建立第二套 Host、Runtime、RAG 或无需求的大型共享云平台。知识库数据默认本机，上传需单独授权；账号、店铺、会话、资料和动作严格隔离。回复依据不足时澄清或转人工，旧会话/迟到候选不发送，UNKNOWN 回执不重试。议价必须遵守商户确认的规则，不允许模型自行承诺折扣、库存、退款或发货。

## 7. 还需要补齐的证据与先保存的交付物

优先保存原始链接/观察日期/收入口径/证据等级、源码许可证与固定 SHA、核心工作流/交互设计、失败原因和复用决策，再扩写功能矩阵。不以聊天截图或视频转载代替来源；后续实测保存脱敏结果、原始截图引用和可复跑命令，不提交真实客户数据、密钥或会话凭证。

尚未完成：
- 用户看到的具体自媒体视频尚未定位。搜索中英文（闲鱼 AI 客服、浏览器插件 知识库 赚钱、AI chatbot bootstrapped ARR、Chrome extension AI reply revenue），跟到原始访谈、作者、发布日期；不得假装已找到同一个视频。
- 商业案例目标 50 个有效线索、20 个深度案例，当前仅 8 条初核商业案例，深度研究 0/20；数量不足保留真实状态。额外收集小团队失败、停更、收入下滑、低留存案例。
- 补客户细分、支付方、重复工作频率、竞品价格快照、付费/留存/获客数据、实际模型与支持成本、毛利/盈亏平衡和价格敏感性。
- 闲鱼及电商渠道官方允许能力、平台限制、官方 API/商家合作资格；目前未核实真实授权或可用性，不直接开展真实平台自动化。
- 知识库质量：多语言、商品/政策版本、冲突证据、召回与引用、过期知识、无依据拒答、脱敏与删除；结合 QUERY-Q1 的既有测试。对比现有知识引擎与第三方方案。
- 客服反馈、接管、错误回复、误发/跨店风险、用户体验；验证草稿采纳率、回答准确率、首答时间、单次成本、付费转化、持续使用及取消原因。
- 客户访谈和实际收费验证均未开展，不能宣称商业闭环已完成。

## 8. 唯一续接任务：OD-AI-BUSINESS-INTELLIGENCE-R1

新对话先读本文、现有客服 README 与 Desktop 路线以及已有市场/工厂研究状态；已有初核案例只补缺字段或变化，不原样重搜；固定两仓库实际 HEAD。Browser 研究主目录为本目录，Desktop 仅在独立任务需要时索引相关商业决策，不复制全文。

按以下次序推进：
1. 追踪用户提到的原始创业视频，并增量收集全球/国内商业案例；优先 Stripe、创始人、官方产品/价格、商店、可信支付证据，辅助 Indie Hackers、Starter Story、TrustMRR、YouTube、Product Hunt、Hacker News、Reddit、Bilibili、抖音、小红书和公众号。每条区分收入时间、产品/组合范围、MRR/ARR、利润、用户口径。
2. 固定重点源码版本并检查许可证/上游、维护与风险；先读公开文档/代码，获准后用合成数据测试；按复用/集成/独立实现/暂缓分别给结论，不追求绕过平台限制。已有 Desktop JEV/CHANNEL/QUERY 的实测不重复。
3. 核两端实际客服及相关知识能力的实现、缺口、接口、授权和版本；形成任务→竞品→现有 owner→缺口→是否值得做的矩阵。先审 3 个候选 ICP：小电商、跨平台客服、SaaS 技术支持；实际客户需求决定排序。
4. 商业模式比较订阅、席位/店铺、用量、知识容量、买断及私有部署；国内/海外分开。建立可调营收模型（MRR/ARR、模型/云/客服成本、CAC、毛利、盈亏平衡），事实/估计/假设分离。
5. TOP 3 机会给出目标客户、为何付费、最小可收费功能、现有复用、首批客户渠道、价格假设、验收指标和停止条件。7/30/90 天仅作为验证规划；先做一个人群和付费闭环。
6. 机会评分百分制加权：需求15、付费15、复用15、获客15、毛利15、竞争10、MVP成本10、合规维护5。每项 0–100、加权平均，未知证据不给虚高分。研究质量独立从商业、增长、产品、架构、安全、财务和反方等视角分别百分制评审，综合算术平均；目标 >=95 不是既定结果，单模型模拟必须标明，未达标保留缺口。
7. 按需扩充本目录 CASE-STUDIES.csv（稳定 ID/来源/观察日期/版本/指标与单位/范围/证据/未知字段）、REVENUE-EVIDENCE、OPEN-SOURCE-REVIEW、CAPABILITY-MAPPING、COMMERCIAL-MODEL、MVP-VALIDATION 等；先填实质数据才新增文件。保留一份主入口，不写重复空壳，不动业务代码、配置和正式包。差量提交，读回核对。
8. 最终明确：真实赚钱的案例及证据、为什么赚钱、可复用的产品、知识库是否值得独立收费、两端分工、首批客户如何获得、已完成/未完成、提交、评分及下一轮唯一目标。无真实付费验证不宣称商业成功。

本次验收仅为参考材料与研究交接文档保存，NOT_RUN：源码/依赖实审、第三方项目运行、真实平台验证、商业访谈、独立专家评审。未将聊天中未经核实的数值或自评优先级转为正式市场事实。
