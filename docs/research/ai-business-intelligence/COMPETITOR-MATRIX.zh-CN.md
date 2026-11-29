# 竞品功能、采购与付费价值矩阵

> 2026-11-30（Asia/Shanghai）观察；官方公开页是功能/标价声称，不是本轮实机验收或收入证明。动态价、地区、年付、促销、额度、超量与增项分别保留。下面比较付费任务，不能用打勾数量推导成功率。

## 1. 先判断客户究竟在买什么

| 客户工作 | 直接对手及公开证据 | 真正可能付费的结果 | 对 OpenDesk 的差量启示 |
| --- | --- | --- | --- |
| 在原聊天中快速写正确回复 | Jetwriter、Text Blaze、快易回；见案例库及 P05/P06 | 少切窗口、少重写、品牌话术一致 | 快捷输入已有低价替代。必须证明业务事实、来源、限定条件和净节省时间的额外价值 |
| 从企业资料回答问题 | Chatbase、DocsBot、SiteGPT、CustomGPT；见收入研究 | 减少重复咨询与查找，并更快获得可用答案 | 单独“上传资料聊天”难成差异；知识更新、部署和质量维护更接近持续付费理由 |
| 与人工客服协作 | eesel、Intercom、Help Scout、Crisp；P01–P04/P07 | 在当前收件箱接待，不丢失上下文，必要时有人处理 | 初期副驾适合复用，但须计入人工审核、导入及复制的全部耗时 |
| 回答商品、订单、退款政策 | Gorgias、晓多、Shopify Inbox、芝麻；P08–P11 | 对应正确商品/客户/订单，避免承诺错误 | 用真实业务数据证明价值；本地示例订单和商品 Tab 不是已接通电商 |
| 多人共享、质检与运营 | Zendesk、Freshdesk、Udesk；P12–P14 | 一致政策、权限隔离、主管质量控制 | 这些是商业组织能力，不应靠前端店铺 ID 或本地同步假装完成 |
| 配置并维护客户 Agent | Voiceflow、Botpress；P15/P16 | 上线、调试、质量检查、持续维护 | 服务商渠道值得试，但多客户管理与许可成本需要计入；不为研究直接新建平台 |

## 2. 功能与入口矩阵

“公开”=官方页面明确描述；“有限”=渠道、档位或范围受限；“待核”=本轮没有足够证据。没有勾选不代表对手不存在该功能。

| 产品/产品族 | 知识与来源 | 商品/客户/订单业务 | 人工拟稿与转接 | 主要工作入口 | 本轮不应误读之处 |
| --- | --- | --- | --- | --- | --- |
| Chatbase / DocsBot / SiteGPT | 公开：网站/文档知识问答 | 按工具/集成，不能统一视为现成 | 公开产品功能，具体套餐见各官网 | 网站/服务/API | 营收只按各自来源；不能以“知识库”推出多店订单能力 |
| eesel AI | 公开：helpdesk及资料源 | 公开：工具/API动作，具体权限待核 | 公开：先观察草稿、人工协作 | 既有helpdesk、Slack、扩展等 | 2026价格多次变化；本轮页面是credit套餐，不能沿用旧40美分方案 |
| Intercom Fin | 公开：支持知识与外部系统 | 公开：工具/workflow | 公开：人工交接 | 原Intercom或既有helpdesk | outcome不都等于无人解决；销售qualification和其他outcome价不同 |
| Gorgias | 公开：商品/政策/电商资料 | 公开：电商集成 | 公开：人工与AI收件箱 | 电商helpdesk | Helpdesk ticket与AI费用可能叠加，按最新帮助页核合同 |
| Help Scout | 公开：help content、历史会话 | 通过CRM等集成，按档位 | 公开：AI Drafts/人工inbox/Envoy | 邮件及多渠道inbox | 基础坐席价和Envoy独立；免费层不是无限AI |
| Crisp | 公开：知识库、workflow | 公开：客户数据和电商集成 | 公开：共享收件箱、notes、路由 | 一体工作区 | 工作区固定价仍有AI credits额度 |
| Text Blaze | 公开：共享话术/动态字段 | 有外部API与页面变量 | 公开：插入/编辑模板 | 浏览器/桌面输入处 | 低价工具；不能把动态模板称为业务RAG |
| 快易回/电商工作台 | 话术/AI推荐公开 | 电商版多店/工单公开 | 话术与推荐公开 | Windows；插件仅WhatsApp | 两客户端及插件能力不同；个人专业版价不能套电商AI |
| 芝麻小客服 | 知识、AI推荐/提取公开 | 微信小店等业务公开 | 人机协作/转接公开 | 微信等生态聚合工作台 | 公众号助手、客服系统、ChatWiki/AI工具是不同采购项 |
| 晓多 | 商品知识、质检训练公开 | 商品/订单/接待流程公开 | 无人值守/协作/转接公开 | 电商客服工作台 | 客户案例改善数字仅厂商叙述；软件收入和利润未核 |
| Shopify Inbox | 官方当前含Inbox agent与知识资料 | 原平台商品/政策/购买上下文 | 建议回复与人工模式明确 | Shopify原后台 | Suggested replies自动生成文档限英文；不要把这个限制外推到全部agent；AI计费/资格未核 |
| Zendesk/Freshdesk | 知识库、协作公开 | CRM和工具集成公开 | 路由/AI辅助/人工公开 | 现有工单系统 | 集团收入不能当某AI单品收入；采购单位不同 |
| OpenDesk Browser | 源码已读：20条/8KiB FAQ、来源ID、ETag | 六页演示；真实资料未接通 | 历史实测仅本地测试页；手动问答已有 | 已有ai-knowledge-answers | 20条/8KiB容量限制已确认；非精确纯英文接待有已知路由限制；真实Provider仍未验证，分别记录限制与未知 |
| 回柚 | 作者README声明：商品/规则依据、免费本地话术 | 作者声明：团队AI推荐；实际范围未运行核验 | 明确人工确认、主管审核 | 聊天侧面板；商业官网本轮不可读 | 与OpenDesk直接同质；具体价格/收入未知，不能把来源+人审当独有差异；固定证据见源码审查EC-01 |
| OpenDesk Desktop | 源码已读：业务资料模型＋外部Query | 多店本地模型；native订单故意为空 | fixture真实链的历史证据；通用Manual待做 | 已有ai-customer-support | 六页不是生产渠道；原4题业务报告1/4，不能推导总准确率 |

OpenDesk固定版本证据见 [CAPABILITY-MAPPING](CAPABILITY-MAPPING.zh-CN.md)。两端的四类状态分别为源码、历史限定实测、计划、未知，不与竞品公开营销声明混为同等级运行证据。

## 3. 可复查的价格与计费单位

以下仅为采购比较用的公开快照，不是 OpenDesk 已获订单的价格依据。

| 产品 | 2026-11-30可读价格/单位 | 需要加回的成本或边界 | 来源 |
| --- | --- | --- | --- |
| Text Blaze | Pro US$2.99/月年付折算或3.49月付；Business 6.99/席/月年付折算或8.39月付 | 共享模板与团队权限为付费差异 | P05 |
| 快易回 | ¥29.9/半年、¥39.9/年促销、¥159终身 | 电商工作台另按店铺档位＋AI积分；动态套餐数值未读到 | P06 |
| eesel | Teammate US$299/月起，起始500 credits；额外US$0.80/credit，可设月上限 | ticket/chat为1 credit；Enterprise另加US$1,000/月；人工支持也是可收费服务 | P07 |
| Intercom Fin | 多数公开outcome US$0.99起；qualification US$9.99 | Intercom坐席/渠道另计；既有helpdesk路线有最低承诺；具体outcome须明确定义 | P01/P02 |
| Gorgias | 官方结构化说明AI月付US$1.00/自动交互或年付US$0.90；超量须区分套餐 | 11月23日help说明AI可叠加ticket费；5月28日博客区分Support+Shopping超量1.50与Support-only月付1–2、年付0.83–1.67，和通用说明有范围/日期差异，不套统一价 | P08 |
| Crisp | Mini/Essentials/Plus US$45/95/295每工作区每月 | 分别有4/10/20+席与约US$5/25/75 AI credit，不是无限AI | P03 |
| Help Scout | Standard US$30月付/25年付折算每席月；Plus54/45；Envoy US$0.75/resolution | 当前Plus/Pro已含AI Drafts；旧档50美元/100会话不与当前Plus重复叠加；实际套餐核对 | P04 |
| 芝麻小客服 | 客服系统标准促销¥1380/年；该表AI客服¥1500/年 | 不能用同页公众号助手¥1280代替；LLM产品是否另购及优惠期限待真实报价 | P10 |
| Zendesk | 抓取区域页Support Team US$19/席/月、Suite Team55，年付折算 | 自动跳转印度区域；不能当所有地区结账价；AI增项待报价 | P12 |
| Freshdesk | Growth US$19/席/月、Pro55，年付折算；Copilot29/席/月；追加AI49/100 sessions | 首500 sessions每账号仅一次；邮件session为72小时窗口，不是单条消息 | P13 |
| Tidio | Starter AI US$390/年，页面显示约33/月，50 AI+human conversations | 同一额度包含人工；页面四舍五入不能拿33×12当年费390 | P17 |
| Botpress | Plus US$150/月年付折算，含250会话；超量65/100会话 | AI预算与自动充值另核；免费100会话不是商用无限额度 | P16 |
| Voiceflow | 商业客户需询价；agency按使用量 | 旧文章中具体数值不沿用 | P15 |
| Udesk/美洽/晓多/七鱼 | 本轮没有直接可横比的官方小团队统一价 | Udesk云市场特定全渠道SKU¥153840/年只能代表该配置；其余保留UNKNOWN | P11/P14/P18/P19 |

### 收费方式决策

- 首期：**有边界的一次性试点费＋之后按单机构月订阅假设**。用户购买交付和持续可用结果，费用应覆盖资料整理/支持/模型；真实转化和续费决定是否成立。
- 席位：适合协作权限已有且工作价值随人员增长时。当前OpenDesk没有已验收云团队合同，首期不出售未交付的多席位能力。
- 店铺：适合确已接入且有维护成本的电商工作区。闲鱼接入未证实，不卖“无限店铺”。
- 用量：为成本上限服务；用“草稿/检索次数”比token容易理解。不要宣称解决率计费，除非能独立定义、观察和核对解决事件。
- 买断：对本地固定话术可考虑；持续模型调用与平台变动维护不宜无上限终身承诺。AI Toolbox收入大于MRR的现象也说明收款与经常性收入必须分离。
- 私有部署：按部署/升级/数据隔离/SLA另报价；仍是后续候选，当前不把示例原型称作可交付企业私有系统。

## 4. 来源索引

- P01 https://www.intercom.com/pricing
- P02 https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes
- P03 https://crisp.chat/en/pricing/
- P04 https://www.helpscout.com/pricing/
- P05 https://blaze.today/plans/
- P06 https://www.talkq.cn/pricing ; https://www.talkq.cn/download
- P07 https://www.eesel.ai/pricing
- P08 https://www.gorgias.com/pricing ; https://www.gorgias.com/llm-info ; https://helpcenter.gorgias.com/en-US/how-youre-billed-for-using-gorgias-199385
- P09 https://help.shopify.com/en/manual/inbox ; https://help.shopify.com/en/manual/inbox/chat-settings-and-appearance/suggested-replies
- P10 https://common1.applnk.cn/vip/price ; https://shop.xiaokefu.com.cn/index/aiTool
- P11 https://www.xiaoduoai.com/help-center ; https://www.xiaoduoai.com/products/ai_customer_service_chatbot
- P12 https://www.zendesk.com/in/pricing/ （由/pricing重定向）
- P13 https://www.freshworks.com/freshdesk/pricing/
- P14 https://www.udesk.cn/v1/feature_km.html ; https://qianfanmarket.baidu.com/product/detail/37e4e051-b491-4335-856c-44709c15e77d
- P15 https://www.voiceflow.com/pricing
- P16 https://botpress.com/pricing
- P17 https://www.tidio.com/pricing/
- P18 https://www.meiqia.com/ （/pricing重定向，无价格数字）
- P19 https://www.e-netcloud.com/home/qiyu/onlinekefu ; https://www.qiyukf.net.cn/price/price.html （后者明确为合作伙伴）

采购页的ROI、用户数、效率和效果百分比只归属其厂商声明；本轮没有把它们当OpenDesk节省值或市场普遍统计。用户评论样本、竞品试用、实际结账、退款及地区税费均未验证。

深查补充来源：[Gorgias按方案的AI计费](https://www.gorgias.com/blog/ai-agent-pricing)；[Help Scout AI Drafts新旧套餐](https://docs.helpscout.com/article/1539-ai-drafts-pricing-billing)；[Tidio辅助销售定义](https://help.tidio.com/articles/analytics-section/)。具名客户结果与反证统一见[收入与深审](REVENUE-EVIDENCE.zh-CN.md)，不把客户关联销售当供应商软件收入或净增量。
