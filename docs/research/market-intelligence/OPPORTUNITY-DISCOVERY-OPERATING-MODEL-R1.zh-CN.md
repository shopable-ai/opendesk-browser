# OpenDesk Browser · 市场机会发现与客户验证运行框架 R1

> 日期：2026-12-07  
> 状态：**OPERATING MODEL / RESEARCH BACKLOG / NOT PAID-VALIDATED**  
> 性质：统一市场线索、付费需求、购买者、产品机会和验证实验的研究与执行方法；本文件不是新的 OPP/EXP 账本，也不代表任何产品已经完成开发、发布、客户访谈或收入验证。

## 一、核心决策

OpenDesk 不以“开发多少个扩展”作为商业目标，而以“持续发现可验证的付费问题，并用最低成本交付可重复的解决方案”为目标。

本框架统一处理五类问题：

1. 哪些平台和行业有足够的用户注意力与需求入口？
2. 哪些具体岗位/用户反复遇到有成本的问题？
3. 谁实际使用、谁拥有预算、谁批准采购、谁授权数据？
4. 现有免费/付费替代解决得如何，仍有什么具体缺口？
5. 哪一种最轻的产品或服务形态可以先验证付款和重复使用？

必须区分：
- **流量**：搜索、访问、安装、播放、粉丝、曝光。
- **需求**：真实任务、频率、错误、等待、返工和现有替代。
- **购买能力**：预算、采购权限、当前支出、人工成本或收入损失。
- **商业验证**：真实订单、付款、采购批准、复购或续费。

高流量不自动等于高付费；高粉丝数不自动等于高利润；有竞品价格不等于 OpenDesk 能获得客户。

## 二、仓库中的权威资料与数据边界

本文件是研究运行框架，不取代已有文件：

| 内容 | 唯一/现有入口 | 本文件如何使用 |
|---|---|---|
| 稳定产品机会 ID | docs/product/browser-extension-ecosystem/opportunity-register.json | 唯一 OPP 账本；新增方向先去重、映射，不能另建平行账本 |
| 商业实验 ID | docs/product/browser-extension-ecosystem/commercial-experiments.json | 唯一 EXP 账本；客户验证和 MVP 实验继续使用现有 ID 规则 |
| 商业机会框架 | docs/product/browser-extension-ecosystem/commercial-opportunity-framework.zh-CN.md | 沿用五层机会漏斗、14 个发现视角、G0–G4 和停止条件 |
| 获客与实验方法 | docs/product/browser-extension-ecosystem/distribution-and-validation.zh-CN.md | 沿用渠道、访谈、试点和单位经济验证 |
| 高商业价值用户研究 | docs/product/browser-extension-ecosystem/high-value-audience-creator-analytics-x-dimension-r2-20261012.zh-CN.md | 继承跨行业用户与创作者数据工作流研究 |
| 高价值用户 R3 | docs/product/browser-extension-ecosystem/high-value-user-opportunities-r3-20261012.zh-CN.md | 继承平台角色/地区/API/导出核验和既有反证 |
| 市场证据层 | docs/research/market-intelligence/ | 保存公开来源、日期、市场观察、竞品和证据交接 |
| 商业案例 | docs/research/ai-business-intelligence/CASE-STUDIES.csv、CASE-STUDIES.json、CASE-DEEP-DIVES.zh-CN.md | 继承历史案例；收入自述、报价、估算和真实到账必须分开 |
| App Factory 派生目录 | docs/research/app-factory/APP-OPPORTUNITY-CATALOG.zh-CN.md | 派生候选目录，不是第二个商业机会账本 |
| AI 现有产品资产 | projects/ai-insight/、projects/ai-send-queue/、projects/ai-scroll-navigation/、projects/ai-reply-mindmap/、projects/ai-new-chat-window/ | 先做源码/状态/用户价值审计，再决定是否复用，不重复开发 |

已有研究曾将 84 个 OPP、8 个 EXP、R8 188 项能力和 E01–E40 作为稳定资产。执行前必须重新读取 main 上的最新版本和状态，不把历史提交、旧评分、旧排名或旧实验计划当成当前已验收事实。

**禁止：**新建第二份 OPP/EXP 权威表；把 APP Factory 候选直接升级成产品；把下载量、价格页或用户抱怨升级成收入事实；覆盖旧 ID 或抹去历史失败记录。

## 三、统一的机会宇宙：六个维度交叉分析

所有线索必须同时标记以下维度，而不是仅按“AI、视频、电商”等标签堆产品名。

### 1. 平台与流量入口
- AI：ChatGPT、Claude、Gemini、DeepSeek、Grok、Perplexity、NotebookLM 等。
- 视频/社交：YouTube、TikTok、抖音、小红书、Bilibili、Instagram、Twitch 等。
- 电商：Amazon、Shopify、TikTok Shop、独立站及本地电商平台。
- 办公与企业：CRM、客服、ERP、采购、财务、项目管理、知识管理等网页系统。
- 开发与研究：GitHub、文档站、API 控制台、研究资料和专业工具。

平台名称只用于确定研究入口。TikTok 与抖音、不同国家的 TikTok Shop、不同角色的创作者后台必须分别研究，不得默认数据字段、API、权限、结算口径和政策相同。

### 2. 用户角色与购买者
优先识别：小企业主、运营负责人、电商卖家、专业创作者、MCN、社媒代理商、品牌营销团队、销售、客服、开发者、咨询顾问、研究人员、财务/采购负责人和企业 IT。

每个候选都要分别记录：
- 使用者：谁每天实际操作？
- 受益者：谁得到结果？
- 购买者：谁决定买？
- 预算批准者：谁能批准支出？
- 数据授权者：谁有权允许读取/处理数据？

“有钱用户”不是按个人财富或粉丝数定义，而是按可验证的预算、重复任务、经济损失、采购权和当前付费替代判断。

### 3. 真实任务
使用 Jobs-to-be-Done 描述任务：触发条件 → 当前操作步骤 → 失败/等待/重复劳动 → 当前替代 → 用户希望获得的结果。

例如：
- AI 对话完成后，如何可靠地保存可检索成果、文件和来源？
- 用户在 ChatGPT 与 Claude 之间切换时，如何恢复同一问题的上下文和验证证据？
- MCN 如何核对不同账号/客户的合同交付与佣金结算？
- 电商卖家如何解释订单、退款、平台费用和结算差异？
- 客服团队如何生成准确回复并保留人工审阅与发送记录？

### 4. 产品交付形态
每个机会至少比较以下方案，选择满足真实任务的最轻形态：
- 浏览器扩展：单一明确用途、页面内即时价值。
- OpenDesk Mini App：宿主内受控工具，不必每个功能都独立上架。
- Workflow：可复用任务定义、步骤、输入输出和回执。
- SaaS：跨设备、团队、历史数据、云同步或持续监控确有需求时采用。
- 企业私有应用：有企业授权、部署和审计要求时采用。
- 服务/外包：先以人工交付验证需求，之后再产品化。

### 5. 收入模型
逐项验证订阅、按席位、按用量、企业许可、项目实施、维护服务、应用交易抽成、赞助推广和联盟佣金。不得先假设广告联盟、强制推荐或流量截流一定可行。

### 6. 证据与经营成本
每个方向都要同时记录需求证据、付款证据、数据许可、技术复用、获客渠道、站点/API 维护、模型推理成本、客服支持、退款和留存。技术上能做不是市场证据。

## 四、首轮并行研究的三条主线

### A. AI Platform Companion：主流 AI 平台配套工具

**市场判断：**ChatGPT、Claude 等拥有很大的注意力入口，但通用 AI 侧边栏、多模型聚合、提示词库和摘要工具已经有大量竞品。不得把“AI 用户多”或“扩展开发者少”作为未经验证的结论。

优先研究具体任务：
1. 跨 ChatGPT/Claude/Gemini 的问题、尝试、证据和成果连续性。
2. 对话、附件、生成图片和引用来源的可靠归档、导出与检索。
3. 多模型结果比较、事实核验、测试和回归。
4. 长任务队列、执行状态、失败恢复和结果回执。
5. 提示词/上下文的项目化管理与版本比较。
6. API 用户的模型、Token、成本和预算统计；区分 API 数据与消费版网页数据。
7. 客服/销售回复草稿、人工审阅、批准和发送记录。
8. AI 生成内容到知识库、工单、项目和文件系统的受控交付。

现有项目映射：
- ai-insight：跨模型问题、尝试、执行、证据和成果；当前 README 标记为尚未实现正式站点采集、持久化和生产业务。
- ai-send-queue：长任务发送队列。
- ai-scroll-navigation：长对话定位。
- ai-reply-mindmap：回答结构化。
- ai-new-chat-window：独立会话入口。

执行要求：先对照现有源码、README、测试、真实站点权限和验收状态，找出可复用能力及缺口；不要新建另一个通用 AI 聊天侧边栏。每个候选必须明确它解决的独立工作结果、目标买家、替代品和付款理由。

### B. CreatorOps：YouTube / TikTok / 抖音等创作者与机构工作流

不要把 CreatorOps 缩减为“定时发布工具”或“另一个数据看板”。重点研究专业创作者、MCN、直播工作室、品牌方和多客户代运营机构的后台工作：

1. 内容流水线：选题、脚本、素材、字幕、封面、平台适配、审核、排期。
2. 发布与复用：多平台版本管理、发布状态、草稿、失败恢复和内容日历。
3. 评论/私信辅助：分类、回复草稿、风险提示、人工确认；不做未经许可的群发或骚扰。
4. 经营分析：官方数据导入、指标口径、内容周期对比、异常解释。
5. 商单交付：合同要求、内容链接、发布时间、指标截点和证据包。
6. 收入核对：预估佣金、审核佣金、退款、结算、到账和机构分成分开记录。
7. 多账号/多客户：授权范围、客户隔离、角色权限、报告和审计。

优先研究“后台经营、合同交付、佣金核对、多客户报告”等可能直接影响收入或人工成本的工作；普通内容排期、剪辑、基础分析已有大量成熟替代，必须证明差异化。

平台研究边界：
- YouTube Analytics/Reporting API 的数据请求需要频道或内容所有者授权；不能将授权用户自己的数据扩展为任意第三方频道私有数据。
- TikTok Content Posting API 需要开发者应用、scope 和用户授权；直接发布还涉及平台审核，未审计客户端可能受到私密可见性限制。
- TikTok Shop 的销售、视频和 LIVE Analytics API 必须核对地区、角色、scope 和当前版本。
- 抖音国内生态独立研究官方开放平台、创作者中心、电商/巨量体系及其实际权限；不复制 TikTok 国际版结论。
- 小红书、Bilibili、Instagram、Twitch 等逐平台/地区/角色核验，不凭第三方文章推断 API 或导出权限。

### C. High-value B2B Workflows：有预算的企业重复任务

继承既有研究，不因新方向出现而丢弃：
- 电商卖家结算、退款、SKU、费用和毛利核对。
- 企业受控网页工作流与自动化部署维护。
- CRM/客服的上下文、回复草稿、工单检查和审计。
- 代理商多客户报告、合同交付与指标核对。
- 研究资料的引用溯源和可交付证据包。

先找有预算的买方和一项可量化的任务，再确定扩展、Mini App、Workflow、SaaS 或服务交付形态。

## 五、证据来源地图与强度分级

### 1. 市场规模与注意力
来源：Chrome Web Store、Edge Add-ons、Similarweb 类流量研究、Google Trends、关键词工具、第三方扩展数据集和行业报告。

记录：采集日期、地区、语言、时间窗口、统计对象、安装/活跃/访问的定义、数据授权/许可和来源方法。安装量不是 MAU；访问量不是独立用户；第三方排名不是全市场真实排名。

### 2. 用户痛点
来源：G2、Capterra、Chrome Web Store 低评分评论、Reddit、Hacker News、GitHub Issues、专业论坛、Discord/Slack 社群、YouTube/TikTok 评论和用户访谈。

重点提取：具体任务、发生频率、失败结果、当前替代、重复抱怨、用户是否已经尝试付费产品。评论是个案，必须记录样本量和抽样方式。

### 3. 付款与采购证据
优先级从强到弱：
- A：实际付款、订单、续费、已签合同或经授权的匿名交易证据。
- B：有预算的外包任务、采购需求、正式报价接受或付费试点。
- C：付费竞品的官方价格、可核验客户案例和用户明确说明正在付费。
- D：重复抱怨、主动寻找替代方案、明确提出采购需求但未付款。
- E：搜索量、安装量、浏览量、点赞和泛泛兴趣。

A–E 代表证据类型，不是产品评分。收入自述必须标为 self-reported；估算必须标为 estimated；官网标价只证明报价存在，不证明实际成交。

### 4. 找到潜在购买者
- Upwork、Fiverr、Contra 等：寻找公开、有预算、有明确交付内容的外包需求。
- G2、Capterra：寻找现有付费软件的差评、替代需求和采购角色。
- LinkedIn、行业协会和代理商目录：识别公司、岗位、购买者和业务流程。
- Reddit、Indie Hackers、Hacker News、专业社群：发现问题、替代方案和早期试用者。
- YouTube、TikTok、抖音评论区：发现创作者、卖家和运营人员反复遇到的问题。
- Chrome Web Store/GitHub Issues：发现现有扩展的缺陷、功能请求、兼容性和维护问题。

公开抱怨不等于购买线索。线索必须关联明确的公司/岗位、具体任务、预算证据或现有支出，才进入合格买方池。

## 六、统一需求证据卡

每条证据至少记录：

| 字段 | 要求 |
|---|---|
| source_url / source_title | 原始来源链接和标题 |
| observed_at | 采集日期与时间 |
| platform / country / language | 平台、地区和语言 |
| user_role / buyer_role | 使用者和购买者角色；未知标 UNKNOWN |
| job_to_be_done | 用户实际要完成的任务 |
| problem_evidence | 原文短摘或准确转述，注明是否直接引用 |
| frequency / urgency | 频率和紧急程度；没有证据标 UNKNOWN |
| current_workaround | 当前手工方法或替代产品 |
| current_spend / budget_evidence | 真实支出/预算；未知标 UNKNOWN |
| impact | 时间、收入、错误、风险或返工成本；不得估算冒充事实 |
| competitor / price | 竞品、套餐、价格、核验日期 |
| data_permission / api_scope | 数据归属、用户授权、官方 API/导出证据 |
| evidence_grade | A/B/C/D/E，说明依据 |
| confidence / counter_evidence | 置信度、反例和未解决问题 |
| related_OPP / related_EXP | 映射已有 OPP/EXP；没有则待去重 |
| next_validation | 下一项可证伪的测试 |

仓库只保存公开来源、脱敏证据和必要的业务摘要。不得保存个人 Cookie、访问令牌、账号密码、私人聊天、客户原始订单或未获授权的企业页面内容。

## 七、从市场信号到产品立项的统一流程

Signal → Evidence → Existing OPP mapping → Buyer qualification → EXP → MVP → Paid validation → Portfolio decision。

1. **Signal**：先收集原始需求线索，不创建产品。
2. **Evidence**：查证来源、时间、地区、角色、样本和反例。
3. **OPP mapping**：优先补强已有 OPP；确实是不同用户任务和独立购买结果，才申请新 ID。
4. **Buyer qualification**：确认使用者、购买者、预算、当前支出和数据授权者。
5. **EXP**：在唯一 commercial-experiments.json 中建立或更新实验。
6. **MVP**：只实现一个用户、一个任务、一个明确结果的最小闭环。
7. **Paid validation**：记录真实试点、付款、复用、退款、支持和维护成本。
8. **Portfolio decision**：GO / PIVOT / HOLD / STOP，并记录反方证据。

评估维度：
- 需求证据与样本质量。
- 任务频率、紧急性和错误成本。
- 购买者、预算、当前支出和采购周期。
- 竞品成熟度、免费替代和真实差异。
- 可触达用户与获客成本。
- 自然复用、留存和扩张可能。
- 现有代码/SDK/Workflow 复用率。
- API、数据权利、平台政策和权限可行性。
- 模型成本、站点适配、支持和维护成本。

每项使用 0–5 或 UNKNOWN，并附来源和解释。**不得把缺失数据填成 0，也不得用加权平均掩盖法律、数据授权、真实需求或单位经济上的 BLOCKED。不得仅凭“95 分”宣布商业验证通过。**

沿用既有 G0–G4：合法/安全 → 真痛点 → 真可用 → 真留存和付款 → 真经济性。任何硬门失败都不能被其他高分抵消。

## 八、客户线索到成交的管理流程

线索阶段：
1. SOURCED：发现公开公司/岗位/需求来源。
2. QUALIFIED：符合目标用户、具体任务和预算/采购证据。
3. CONTACT_APPROVED：用户明确批准采用的联系方式和内容。
4. DISCOVERY：已完成需求访谈和真实工作观察。
5. PILOT_PROPOSED：已提出范围、报价、数据权限和验收标准。
6. PAID_PILOT：已实际付款并开始交付。
7. REPEAT_OR_RENEW：再次使用、复购或续费。
8. CLOSED_LOST：明确记录失单原因或停止原因。

不得自动群发骚扰信息、批量抓取私人联系方式或绕过平台规则。未经用户批准不得代表用户联系第三方。公共仓库只保存脱敏线索 ID、公司公开资料 URL、任务证据和阶段，不保存个人敏感信息。

## 九、初始研究优先级（研究排序，不是立项）

| 优先级 | 研究主线 | 首轮重点 | 主要反方风险 |
|---|---|---|---|
| P0 | 有预算的 B2B 工作流 | 延续卖家结算/退款核对、企业网页工作流、客服/CRM | 采购周期、集成和维护成本 |
| P1 | AI Platform Companion | 只研究一个具体高频任务；优先复用 AI Insight 等现有资产 | 通用 AI 扩展竞争激烈，平台政策和接口变化 |
| P1 | CreatorOps 机构后台 | 商单证据、佣金核对、多客户报告 | 平台原生工具和 Metricool 等成熟替代 |
| P2 | 多平台内容发布/定时运营 | 官方 API、授权、审核和人工确认 | API 审批、地区限制、平台规则和高竞争 |
| P2 | 免费通用小工具 | 作为低成本获客入口，验证自然分发和复用 | 下载多但付费弱，维护与审核成本 |

本排序只决定研究资源，不覆盖现有 OPP/EXP 和已批准的商业决策。每条主线必须用相同证据卡、买方问题、竞品分析和 Gate 评估。

### 组合经营角色：流量入口、收入引擎和生态引擎

| 角色 | 主要承担方向 | 核心任务 | 不应犯的错误 |
|---|---|---|---|
| 流量/获客引擎 | AI Platform Companion、免费小工具 | 借 ChatGPT/Claude 等高意图入口获得自然搜索、首次使用和用户关系 | 把访问/安装直接当收入；开发无差异通用侧边栏；靠强制广告或跳转变现 |
| 垂直收入引擎 | CreatorOps、专业卖家工具 | 为创作者机构、MCN、品牌、卖家提供可量化的运营、结算、交付和报表结果 | 只做普通统计看板；忽略官方 API、地区和账号授权 |
| 现金流/企业引擎 | B2B Workflow、部署实施和维护服务 | 先用范围明确的付费试点验证预算、ROI 和交付能力 | 在没有买方和合同前先开发大而全 SaaS |
| 生态扩张引擎 | OpenDesk 应用市场、开发者和服务市场 | 让通过验证的产品、工作流和服务被复用与交易 | 把应用数量当成商业成功；批量换壳上架 |

这四种角色可以共用账号、权限、运行、计费、质量和分析基础设施，但产品定位、买方、获客渠道和收入指标必须分开。**AI 流量入口与 B2B 付费验证可以并行，不必强迫同一个小工具同时承担流量和高客单价。**


## 十、首轮 30 天执行计划

### 第 1 周：恢复事实与去重
- 读取本文件第二节所有权威资料的最新 main 版本。
- 核查 OPP/EXP 数量、当前状态、历史失败、现有产品源码和验收状态。
- 为 AI Companion、CreatorOps、B2B 三条线建立相同的研究任务和证据模板。
- 输出“已有能力 / 现有产品 / 未满足需求 / 未验证事实”映射。

### 第 2 周：并行采集需求与付费证据
每条研究线收集：
- 具体用户问题和原始来源。
- 竞品及免费替代。
- 官方价格和公开商业案例。
- 公开招聘/外包/采购需求。
- 数据权限、API、平台政策和技术约束。
- 反方证据和不值得开发的理由。

首轮每条线建议至少 10 条独立需求证据、5 个相关竞品/替代品；样本不足必须明确报告，不得为凑数复制同一来源。

### 第 3 周：筛选买方并做真实访谈
- 只选择证据最强的 1–2 个用户群。
- 目标争取 8–12 位符合画像的访谈对象；该数字是研究计划，不是统计学代表性保证。
- 观察最近一次真实任务，记录步骤、耗时、失败、替代、采购权和实际支出。
- 争取取得合法脱敏样本或用户主动导出的文件。
- 未经明确批准不主动联系潜在客户。

### 第 4 周：验证一个可收费的最小服务
- 给出一个范围明确的解决方案和报价。
- 优先人工辅助/本地工具/现有 OpenDesk 能力交付。
- 尝试获得付费试点，而不是先开发完整 SaaS。
- 记录实际付款、工时、模型/API 成本、支持、退款和复用。
- 形成 GO / PIVOT / HOLD / STOP 决策，未获得付款时如实写 NOT_PAID_VALIDATED。

## 十一、平台与商业合规硬边界

- ChatGPT：优先官方 API、用户主动导出和明确用户操作；OpenAI 消费服务条款限制自动或程序化提取服务数据/输出及绕过限制。不得设计后台静默抓取私人对话的产品。
- Claude：逐项遵循 Anthropic 当前 Consumer Terms、Commercial Terms、Privacy Policy、Service Specific Terms 和 Usage Policy；消费版网页访问不等于第三方拥有数据采集权。优先官方 API 或用户明确提供的数据。
- YouTube：官方 Analytics/Reporting API 需要频道/内容所有者授权；不得把一个账号的权限扩大到其他频道。
- TikTok：发布、分析、Shop 数据分别核验产品、scope、用户授权、应用审核、地区和角色；不得假设上传草稿等于自动公开发布。
- 抖音：独立核验国内平台开放能力与商业政策，不套用 TikTok 国际版接口。
- Chrome Web Store：单一用途、最小权限、隐私披露、远程代码、重复内容和广告注入均需单独审查。
- 不采用强制跳转、暗中替换链接、广告注入、干扰原站广告、未披露联盟营销、后台浏览历史画像、未经许可的跨站跟踪或自动骚扰用户。
- 自动回复、自动发布必须区分“生成草稿”“用户确认”“官方 API 发布”“平台审核完成”，保留权限、日志、撤销和人工介入。

## 十二、首轮公开证据快照（2026-12-07）

以下资料只用于证明研究方向和平台能力，不证明 OpenDesk 已有市场份额、付费用户或收入：

1. AI 工具流量报告：2025-05 至 2026-04 的第三方报告估算 9,531 个 AI 工具共 144.5B 次访问，Top 100 占 89.69%；ChatGPT 64.7B、Claude 3.4B。访问不是独立用户或付费用户。来源：[MediaPost / 2026 AI Tools dataset PDF](https://s3.amazonaws.com/media.mediapost.com/uploads/2026_AI_tools.pdf)。
2. AI 扩展数据：Crawlora 发布的 2026 年 7 月数据集收录 39,241 个 AI 标签 Chrome 扩展，字段包含安装量、评分、权限和数据声明；这是第三方抓取数据集，不是 Google 官方市场统计。来源：[GitHub dataset](https://github.com/Crawlora-org/ai-browser-extensions-data)。
3. AI 助手细分：Ext Watch 页面于 2026-12-07 显示 AI assistants 分类有 15,939 matching listings；页面示例包括 Claude 约 20M、ChatGPT 约 8M、Sider 约 5M 商店用户。这是第三方目录/分桶估算，非精确安装数；分类与数据商口径会变化，不能与其他来源直接相加或排名。来源：[Ext Watch AI Assistants](https://extwatch.com/niches/ai-assistants)。
4. YouTube：官方文档说明 Analytics API 用于定向查询，Reporting API 用于批量报告，所有请求必须由频道或内容所有者授权。来源：[YouTube Analytics and Reporting APIs](https://developers.google.com/youtube/reporting/)。
5. TikTok 发布：Content Posting API 支持 Direct Post 和 Upload Draft；直接发布需要按官方流程获取授权并完成审核，未审计客户端可能限制为私密可见。来源：[Content Posting API](https://developers.tiktok.com/products/content-posting-api/)；[Direct Post reference](https://developers.tiktok.com/docs/zh-Hans/content-posting-api-reference-direct-post)。
6. TikTok Shop：2026-09-28 的官方 Analytics API 更新扩展了 Shop、Video 和 LIVE 销售、流量转化及表现指标。来源：[TikTok Shop Analytics API Changelog](https://partner.tiktokshop.com/docv2/page/6az7iwe9)。
7. OpenAI：消费服务条款限制自动/程序化提取服务数据或输出，并禁止绕过速率限制和保护措施。来源：[OpenAI Terms of Use](https://openai.com/policies/terms-of-use/)。
8. Anthropic：所有产品适用的条款和政策应从官方 Legal Center 按 Consumer、Commercial、Usage Policy 和 Service Specific Terms 分别核验。来源：[Anthropic Legal Center](https://www.anthropic.com/legal)。

所有市场数字均应在后续研究中重新核验日期、统计定义和来源方法。不要将本节快照直接写入收入预测。

## 十三、完成标准

本框架的研究执行只有在以下事项全部有证据时才可标记为完成：

- [ ] 已读取并核对现有 OPP/EXP、商业框架、AI 商业案例和 App Factory 派生目录。
- [ ] AI Companion、CreatorOps、B2B 三条线均有可追溯的需求证据和竞品证据。
- [ ] 每条线区分了流量、痛点、购买者、预算和真实付款。
- [ ] YouTube、TikTok、抖音按地区、角色、API/导出权限分别核验。
- [ ] 已识别至少一个明确买方和一项可观察的重复工作流。
- [ ] 反方审计包含免费替代、成熟竞品、平台依赖、维护成本和停止条件。
- [ ] 只有去重后的新机会才进入唯一 OPP 账本；只有真实实验才进入唯一 EXP 账本。
- [ ] 至少一个方案取得真实用户试用或付费试点证据；没有则如实标 NOT_VALIDATED。
- [ ] 形成 GO / PIVOT / HOLD / STOP 及下一轮任务合同。

**当前结论：本文件只完成了统一运行框架和初步证据快照。三个研究方向的全面市场验证、客户访谈、付费试点、CAC、留存和单位经济仍为 NOT_VALIDATED / NOT_MEASURED。**
