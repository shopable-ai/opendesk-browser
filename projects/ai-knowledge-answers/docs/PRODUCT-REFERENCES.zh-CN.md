# AI 客服（AI 知识问答）· 产品、商业案例与开源参考

> 2026-11-30 · 状态：参考资料已保存 / 产品研究未关闭。
> 本文是 ai-knowledge-answers 的产品级研究入口和需求候选清单，不是已批准的实现合同。商业证据、收入时间及证据分级以[统一商业研究主文档](../../../docs/research/ai-business-intelligence/README.md)为准（首次研究提交 038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4）；不另建营收账本。
> 桌面端对应产品：[AI Customer Support](https://github.com/shopable-ai/opendesk/tree/master/examples/ai-customer-support)，[已有产品路线与架构](https://github.com/shopable-ai/opendesk/blob/master/examples/ai-customer-support/PRODUCT-ROADMAP.md)。

## 当前接续与资料归属（2026-11-30）

研究阶段的 63 对象 CSV、51 产品族 JSON、来源索引、固定源码许可审计及财务工作簿均保留在[跨产品研究目录](../../../docs/research/ai-business-intelligence/README.md)，不迁移、不复制进产品，也不注册为扩展。收入与许可细节以[收入审计](../../../docs/research/ai-business-intelligence/REVENUE-AUDIT.zh-CN.md)、[原并行收入证据](../../../docs/research/ai-business-intelligence/REVENUE-EVIDENCE.zh-CN.md)、[固定版本开源审计](../../../docs/research/ai-business-intelligence/OPEN-SOURCE-REVIEW.zh-CN.md)为准，下文早期参考线索保持历史口径。两个数据集不相加，商业研究的候选定价不是已批准产品功能。

当前产品功能、优先级和具体待验收业务链统一转入 [REQUIREMENTS.zh-CN.md](../REQUIREMENTS.zh-CN.md)，本文件只维护参考来源与可借鉴思路。下文 P0/P1 候选表与 R1 研究续接保留作为历史参考，以新需求的阶段顺序为准；商业试点延期至最小产品路径得到验证及用户另行决定。Desktop 继续原路线，不复制其六页数据模型到 Browser。

## R1.1 研究转化的实际产品决策（2026-11-30）

已对照原 [案例 CSV](../../../docs/research/ai-business-intelligence/CASE-STUDIES.csv)、[竞品矩阵](../../../docs/research/ai-business-intelligence/COMPETITOR-MATRIX.zh-CN.md)、[能力审计](../../../docs/research/ai-business-intelligence/CAPABILITY-AUDIT.zh-CN.md)、[架构](../../../docs/research/ai-business-intelligence/ARCHITECTURE.zh-CN.md) 及固定源码审计；此处仅记录本扩展采用的业务设计，不新增研究数据或声称代码已落地。细化需求、验收及待实现状态统一见 [REQUIREMENTS R1.1](../REQUIREMENTS.zh-CN.md)。

| 已有参考 | 用户问题 → 现有实现 → 实际缺口 / 决策 → 优先级与证据 |
| --- | --- |
| Chatbase / DocsBot（S01/S02） | 重复查政策 → 当前 20 条/8KiB FAQ、scope、来源 ID → 不先建设企业 RAG，先让客服看到本轮引用原文及条件 → P0，固定零 AI、冲突不产生可采纳答案 |
| Jetwriter / eesel（E01/S04） | 在原工作页准备答复 → 现有手动 question/scope 与共享 Provider → 在原结果卡审核、编辑、复制；不另建聊天窗口/自动写网页 → P0，实际剪贴板等于最终稿 |
| Text Blaze / 快易回 | 高重复文字 → FAQ 固定回答、既有 prompt-shortcuts 参考 → 先实现一键采纳，变量/模板独立于政策事实 → P0 复制，P1 模板（有真实高频需求才做） |
| Chatwoot（S12） | 客服接管、不误发 → 原 fixture 接待、暂停、人工确认和 UNKNOWN 核对 → 保留现有机制，不扩建多渠道收件箱 → P0 旧链定向回归 |
| XY-01 XianyuAutoAgent | 根据意图和商品处理咨询/议价 → 原多问题路由、FAQ → 后续确定性价格规则、商品来源与人工核对，不以提示词代替限制 → P1，低于下限拒绝、未获准不改价 |
| XY-02 xianyu-auto-reply | 店铺、商品、账号和消息组织 → Browser 六页仅演示，Desktop 有业务模型 → 按需读取获准商品/客户/订单，同名跨店隔离 → P1，来源/店铺/对象匹配，不复制整后台 |
| EC-01 Customer-Agent | 商品事实与客服政策分工 → 现有 FAQ → 分开业务真相与措辞，未来按 SKU/时效检索，不将订单状态写成 FAQ → P1，有真实源才实现、缺资料需澄清 |

固定源码许可采用 [统一开源审计](../../../docs/research/ai-business-intelligence/OPEN-SOURCE-REVIEW.zh-CN.md) 的核查而不是下方早期线索：XY-01 `540bbc26cf02ee6348d997843942776a9be9460b` 根 GPL-3.0；XY-02 `89cfe973954e1ecd3b0dd6c93b1ae8d4a12716a5` 根 AGPL-3.0；EC-01 `172f67867bcf2bc2d2d41400009655fd813f001c` README 称 MIT 但固定树无根 LICENSE，直接复用仍阻塞许可核查。只采用产品设计思路，无第三方代码复制、运行或新授权。Desktop 路线只读，CHANNEL-R4、QUERY-Q1 不重复。

## 新增：人工客服回复副驾驶交互研究（2026-11-30）

本轮新增的独立研究文档：[REPLY-COPILOT-INTERACTION-RESEARCH.zh-CN.md](REPLY-COPILOT-INTERACTION-RESEARCH.zh-CN.md)。

该文档专门保存：
- Intercom Copilot、Zendesk Agent Copilot / Suggested first replies、Freshdesk / Freshservice Freddy AI 的官方交互模式和生命周期注意事项。
- Chatwoot、Konversio、FusterAI、SupportLoop 的实际核验源码路径、可借鉴点与许可证边界。
- A/B/C 三种回复编辑模式的比较，以及 320px / 380px 跨应用侧栏的设计建议。
- 唯一草稿编辑区、建议切换、知识引用、AI 改写、外部草稿覆盖保护、填入失败和人工发送边界。

**归属约束：** 该研究的共享草稿 C 方案主要面向 Desktop `examples/ai-customer-support/` 的跨应用侧栏原型验证。Browser `projects/ai-knowledge-answers/` 不因此新增第二个客服产品、第二编辑器或新 Tab；其现有 R1.1 手动问答核心链和权限/Host 合同仍由 [REQUIREMENTS.zh-CN.md](../REQUIREMENTS.zh-CN.md) 管理。跨产品商业数据与完整许可证审计仍留在统一研究目录，不复制到本产品目录。

## 1. 原始目标与产品定位

利用已有浏览器扩展与桌面客户端，在客服原有工作环境内完成客户问题理解、业务知识查询、可信回复生成、人工审核和获准的回复操作。研究知识库、AI 客服、智能话术、销售助手和垂直电商产品已经验证的付费需求，先选择一类客户、一个高频任务和一个最小可收费闭环，再决定是否独立商业化知识库。

不重新创建浏览器客服应用；优先演进本工具，比较两端已有实现并按实际需求共享业务能力。暂不承诺自动托管真实闲鱼、微信或其他渠道，也不为未来功能预建全渠道 CRM。

## 2. 优先保存的商业产品与借鉴价值

下表为产品设计参考；收入指标为上轮研究中的历史线索，并非今日收入或净利润。来源、日期、范围及核验等级见主文档第 2 节。

| 产品与入口 | 重点研究与可借鉴设计 |
| --- | --- |
| [Chatbase](https://www.chatbase.co/) · [Stripe 案例](https://stripe.com/customers/chatbase) | 历史 US$10M ARR 合作方案例；资料导入→知识问答→网站客服→Agent 业务工具；研究首次可用时间、订阅和用量计费。 |
| [DocsBot AI](https://docsbot.ai/) · [创始人收入记录](https://uglyrobot.dev/articles/1m-arr) | 2026-02 US$1M ARR 创始人自报；知识库、文档客服、持续更新与知识库商业化。 |
| [SiteGPT](https://sitegpt.ai/) | US$20k MRR 二手线索待追原帖；网站资料转客服、自助开通与小团队 SaaS。 |
| [Jetwriter AI](https://jetwriter.ai/) | US$20k MRR 历史合作方案例线索；在现有网页中获取用户主动提供的上下文、拟稿、审核和插入。 |
| [Superpower ChatGPT](https://www.indiehackers.com/post/3rIbjigZxiFsrgqJjJYp) | 扩展与资讯业务合并营收线索；小工具免费分发、社区反馈与内容获客，不能把组合营收归于单个扩展。 |
| [eesel AI](https://docs.eesel.ai/) · [Chrome 商店](https://chromewebstore.google.com/detail/eesel-ai-agents-for-custo/ejhkkbilnpifailgngpkgmiofhioacjd) | 现有网页内知识采集、客服拟稿、企业知识复用；与本工具最直接的浏览器工作场景对照。 |
| [快语 AI / 快易回](https://www.talkq.cn/download) | 桌面聊天辅助、话术、多店铺与浏览器入口；关注跨端分工与渠道差异，不能把 Windows 支持范围视为浏览器能力。 |
| [Text Blaze](https://blaze.today/plans/) | 低模型成本的快捷话术、动态模板、个人与团队付费；作为智能话术产品的价值对照。 |
| [Chatwoot](https://www.chatwoot.com/) · [Captain](https://www.chatwoot.com/hc/user-guide/articles/1738101283-captain-_-introduction) | 多渠道收件箱、知识、拟稿、人工接管和客服运营。 |
| [晓多科技](https://www.xiaoduoai.com/help-center) | 商品知识库、电商客服与业务资料治理；按渠道和套餐核实功能。 |

进一步调查的商业候选：CustomGPT.ai、Botsonic、Chatling、Intercom Fin、Tidio、Gorgias、Crisp、Magical、AI Blaze、Sider、Monica、HARPA AI、芝麻小客服、快麦、美洽、Udesk、网易七鱼、ChatGPT-On-CS；与桌面端已有研究去重。未知收入保留 UNKNOWN，不使用安装量、Star、融资额代替收入。

原始自媒体视频尚未定位。后续保存视频原址、发布者、日期、具体片段时间、原始收入来源、产品与组合业务范围；只保存可合法引用的摘要和必要证据，不把转载当成独立证据。

## 3. 闲鱼 / 电商客服源码参考（优先）

下列为已有公开 README/元数据研究线索。此处稳定 ID 与主文档一致；不宣称本轮已 clone、安装、运行或逐行审计。正式引用源码时须固定 commit、核对 LICENSE、依赖许可、上游关系与授权。

| ID / 仓库 | 重点借鉴 |
| --- | --- |
| XY-01 [shaxiu/XianyuAutoAgent](https://github.com/shaxiu/XianyuAutoAgent) | 意图识别、多轮上下文、议价规则和多专家协作；GPL-3.0 线索，审查后决定独立实现或其他方式。 |
| XY-02 [zhinianboke/xianyu-auto-reply](https://github.com/zhinianboke/xianyu-auto-reply) | 多账号、商品、消息、订单和发货管理；AGPL-3.0 线索；重点看后台数据模型及操作流程。 |
| XY-03 [GuDong2003/xianyu-auto-reply-fix](https://github.com/GuDong2003/xianyu-auto-reply-fix) | 关键词、商品专属回复、AI 回复、消息通知与异常恢复；AGPL-3.0 线索；核上游和维护差异。 |
| XY-04 [xueshengshuma/XianyuAutoAgent](https://github.com/xueshengshuma/XianyuAutoAgent) | 桌面客服、半自动处理、人工接管、统计；参考本地工作台交互，许可待核。 |
| XY-05 [dameng2026/xianyu-pilot](https://github.com/dameng2026/xianyu-pilot) | 商品订单、多账号和部署架构；README 声明 Apache-2.0，须进一步核依赖及固定版本。 |
| XY-06 [chenjicai2024/xianyuAIauto](https://github.com/chenjicai2024/xianyuAIauto) | 图片、语音、商品上下文、人工接管；许可待核。 |
| EC-01 [JC0v0/Customer-Agent](https://github.com/JC0v0/Customer-Agent) | 电商商品/客服双知识库、商品同步、队列与转人工；README 声明 MIT，核实具体版本及依赖。 |

研究重点为可迁移的业务逻辑和信息架构，而不是照搬非官方认证、会话凭证、绕过平台限制或不稳定接口。GPL/AGPL 商业使用并非禁止，但有相应许可义务；许可不明确不复制源码。先使用合成商家、商品、订单与会话数据进行测试。真实平台必须核实合法渠道、平台许可、商户授权、稳定身份与回执。

## 4. 知识库与跨平台客服基础设施

| 项目 | 研究边界 |
| --- | --- |
| [Dify](https://github.com/langgenius/dify) | RAG、Agent 与工作流；核实许可、服务接入、部署与成本。 |
| [RAGFlow](https://github.com/infiniflow/ragflow) | 文档解析、结构化知识与检索引用。 |
| [FastGPT](https://github.com/labring/FastGPT) | 知识问答、工作流、管理。 |
| [MaxKB](https://github.com/1Panel-dev/MaxKB) | 企业知识管理与 Agent。 |
| [AnythingLLM](https://github.com/Mintplex-Labs/anything-llm) | 本地优先知识空间、桌面部署。 |
| [Chatwoot](https://github.com/chatwoot/chatwoot) | 会话模型、共享收件箱、人工接管。 |
| [TGO](https://github.com/tgoai/tgo) | 多 Agent 客服及人机协作，许可和运行待核。 |
| [Jev Chat macOS](https://github.com/jev-chat/jev-chat-jarvis-mac) | 原聊天窗口上下文与紧凑副驾；引用桌面端 JEV-R1 独立实验，不重复安装。 |

先评估现有知识引擎的检索、证据审核与结构化业务数据；对比复用现有实现、接入独立服务、独立实现三条路线。未确定业务需求与许可前不添加第三方运行时依赖。

## 5. 功能借鉴 → 现有工具 → 待验证的研发决策

当前 README 记录正式工作台为接待、知识库、手动问答；已有历史测试页验收，六页预览（推荐回复、知识库、客户、商品、图片、订单）不能视作真实业务接入。表中的优先级为研究顺序，不是立即开发指令。

| 业务能力 | 已有基础 / 参考对象 | 下一步研究与验收目标 |
| --- | --- | --- |
| P0 知识管理、来源与引用 | 本工具知识库；Chatbase、DocsBot、RAGFlow | 来源版本、精确政策、冲突资料、过期撤回、多语言；无法给出依据时澄清或转人工。 |
| P0 可信智能回复 | 本工具接待和手动问答；Jetwriter、eesel、XY-01 | 现有审批与回执保护不削弱；测答复准确、草稿采纳、响应耗时和成本。 |
| P0 聊天上下文与人工接管 | Browser Host、Desktop 现有方案、Chatwoot、Jev | 先支持用户主动提供的上下文及获准测试页；建立身份、失效、读回能力表，真实渠道分开验收。 |
| P1 商品知识及图片 | 六页预览、XY-02、XY-06、EC-01 | 商品身份、SKU、图片来源、价格/库存时效和商户授权；不要虚构商品信息。 |
| P1 智能话术 | Text Blaze、快语 AI、XY-03；现有 prompt-shortcuts 交互 | 固定模板、动态变量、检索和分类，比较独立收费价值；不要把提示词工具改成客服应用。 |
| P1 议价及业务规则 | XY-01 | 可解释商户规则、最低价与折扣边界；模型仅拟稿，不自行改变价格或承诺。 |
| P1 客户、订单与多店铺 | 桌面端六业务页、XY-02、XY-05 | 按店铺/账号/会话隔离，权限内只读查询优先；真实身份和订单来源单独验收。 |
| P1 知识采集 | [网页剪藏](../../web-markdown-clipper/README.md)、[知识收件箱](../../knowledge-inbox/README.zh-CN.md) | 用户主动选择、预览、确认后加入知识；保留出处及版本，避免跨应用默认读取或上传。 |
| P2 工作流与业务执行 | [Web Flow](../../webflow/)、获准官方接口 | 先核现有脚本和授权、明确动作回执；不因 AI 输出直接触发不可逆订单、发货、退款或改价动作。 |
| P2 团队、运营和计费 | Chatwoot、商业 SaaS、现有平台账号能力 | 人工接管、质检、知识审核、席位/店铺/用量定价；先验证付费需求再建设云端。 |

## 6. 候选执行链路与产品分工（可维护图源）

```mermaid
flowchart TD
  A["浏览器网页 / 桌面聊天：用户授权的上下文"] --> B["渠道适配：账号、会话、消息、能力"]
  B --> C{"来源、范围、身份可信？"}
  C -->|否| H["用户纠正 / 人工核实"]
  C -->|是| D["识别问题与查询业务知识"]
  D --> E["FAQ、政策、商品、订单、图片等获准数据"]
  E --> F{"证据和业务规则充分？"}
  F -->|否| H
  F -->|是| G["生成带证据的回复草稿"]
  G --> I["客服审核、编辑、选用"]
  I --> J{"当前会话仍有效且动作获准？"}
  J -->|否| H
  J -->|是| K["复制 / 受支持的填稿 / 获准发送"]
  K --> L["确认回执或标记未知，不盲重试"]
  L --> M["脱敏评测、人工纠错、知识改进"]
```

Browser 优先现有网页工作台、主动资料采集与草稿；Desktop 优先本地聊天场景的获准感知与操作；共同业务能力只在验证必要性后抽象，具体 Host、Runtime、知识存储和身份协议继续由各自现有 owner 管理。可选云端只处理用户明确授权的数据、团队、同步和收费。不得由登录状态推定上传授权。

## 7. 商业验证与研发接续

先比较小型电商商家（闲鱼等）、跨平台客服团队、SaaS 技术支持三个候选客户群。需要保存原始访谈/评论、实际工作任务、问题频率、现有支付方案、可接受价格、每条答复成本和维护成本。知识库是否独立收费、浏览器是否作为免费获客入口、桌面是否为专业版，均为待验证假设。

重要指标：首次有效问答耗时、正确与有据回复、人工修改/采纳率、错误承诺与误发、平均处理时间、单次 AI 成本、每店铺支持成本、付费转化、留存与取消原因。优先选择一个 ICP 做最小可收费闭环；收入和 Star 不能代替自有客户验证。

继续执行 OD-AI-BUSINESS-INTELLIGENCE-R1 时，读取[主研究文档](../../../docs/research/ai-business-intelligence/README.zh-CN.md)第 7–8 节。按增量补齐竞品 UI（合法截图/原始链接/版本/步骤）、功能矩阵、源码模块与许可、收入原始证据、失败案例、产品优先级和验证结果。研发任务待研究决策后独立派发；桌面端 CHANNEL-R4、QUERY-Q1、JEV-R1 等已有任务不重复。评审采用各维 100 分及平均值，目标 ≥95，但证据缺失不补分。

本轮保存了文档内容与候选图源；没有导入第三方代码、复制竞品截图、启动第三方应用、核实真实渠道授权、改变扩展逻辑或进行独立专家评审。各项仍以现行 README、源码与真实验收为准。
