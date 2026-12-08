# GOAL：现有工程资产 × 自动化产业需求匹配与合法商业机会排序 R1

任务 ID：CROSS-PLATFORM-AUTOMATION-ASSET-FIT-AND-OPPORTUNITY-R1  
前置输入：第一阶段《灰色产业、平台规则边缘经济与自动化服务生态独立研究 R1》  
应用项目：shopable-ai/opendesk-browser 及用户现有相关项目  
分支：各项目当前正式分支；禁止擅自修改业务代码或机会账本。

## 0. 本轮唯一目标

把第一阶段独立产业研究的结果，与用户现有工程资产进行匹配，找出**合法、可交付、有真实买方和付费证据、最可能尽快形成收入**的服务和产品机会。

不要重新研究整个产业，不要因为某个领域看起来利润高就推荐，不要把所有想法都立项。

核心问题：

1. 哪些需求有真实买方和预算？
2. 哪些需求与现有项目能力匹配？
3. 哪些可通过 Browser、Desktop、Mobile、Crawler、AI 或 Web/API 组合交付？
4. 哪些能在 7–30 天内准备销售或完成小试点？
5. 哪些能形成维护、订阅、授权、分销或产品化收入？
6. 哪些方向应明确排除？

## 1. 必须先恢复现有商业目标和资产地图

先读 OpenDesk Browser 仓库：
- `docs/research/market-intelligence/README.md`
- `docs/research/market-intelligence/growth-intelligence/COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md`
- `docs/research/market-intelligence/growth-intelligence/BUSINESS-PORTFOLIO-AND-CAPABILITY-MAP-R1.zh-CN.md`
- `docs/research/market-intelligence/growth-intelligence/RESEARCH-STATE.zh-CN.md`
- `docs/research/market-intelligence/growth-intelligence/data/outsourcing-source-register.csv`
- `docs/research/market-intelligence/growth-intelligence/data/outsourcing-demand-sample-template.csv`
- `docs/research/market-intelligence/growth-intelligence/data/developer-service-provider-template.csv`
- `docs/research/market-intelligence/growth-intelligence/NEXT-PROMPT-COMMERCIAL-DEMAND-MINING-R2.5.zh-CN.md`

读取第一阶段研究报告，作为产业需求与风险输入。第一阶段未完成时，不得伪称已经获得完整产业地图；可对已有证据做有限匹配并明确缺口。

## 2. 现有项目资产范围

以下是用户提供的资产方向，必须核实仓库、分支、README、核心代码和真实验收，不得只凭名称推断能力。

### 三大自动化平台
1. OpenDesk Browser：`shopable-ai/opendesk-browser`，浏览器扩展、网页脚本、Side Panel、Workflow、网页自动化。
2. OpenDesk Desktop：`shopable-ai/opendesk`，桌面自动化运行时、本地 JS 脚本、窗口/鼠标/键盘/截图/OCR/文件、原生 UI、HTTP/MCP 触发。
3. Todo-Use / Mobile：用户定义的手机自动化方向。必须核实其真实仓库、README、包名、运行能力；不可直接将 `shopable-ai/todo-user`（其 README 主要为时间清单）认定为 Todo-Use。

### 其他候选资产
- Shopable Station：`shopable-ai/shopable-station`，Next.js 多站点、YAML、i18n、文档/博客系统。
- Document-to-Markdown Workflow：`shopable-ai/document-to-markdown-workflow`，PDF/EPUB/TXT/DOCX/HTML 转换和修复工作流。
- Voice Input：`shopable-ai/voice-input`，语音输入、转写、纠错及跨设备投递方向。
- AI Proxy：`shopable-ai/ai-proxy`，代理管理工具及可选网络/API 服务方向。
- TimeReview：`shopable-ai/timebank-log-go`，桌面活动时间追踪与时间统计。
- Todo：`shopable-ai/todo-user`，时间清单项目；不要与 Todo-Use 手机自动化混同。
- Pay Person：`shopable-ai/pay-person`，收款通知和商户工作流方向。
- ScrapyJs：`shopable-ai/scrapyJsChrome`，爬虫/网页数据采集相关资产，须核实许可与实际能力。
- BigApp：用户提及的项目/框架名，当前仓库归属待确认。
- GreyDove：OpenDesk Browser 对外品牌，不作为另一个独立仓库重复计数。

可以补充其他已确认仓库，但必须说明证据和归属。

## 3. 需求匹配范围

从第一阶段研究中筛选需求，并补充核查近期公开买方采购：

- 合规网页数据采集、竞品监测、商品/公开目录数据处理；
- 企业浏览器、桌面、手机自动化；
- 电商商家运营、订单/库存/客服/售后辅助；
- 合规账号与设备管理、授权 QA 和自动化测试；
- 企业 AI 工作流、客服辅助、文档和数据处理；
- 企业建站、多语言升级、站群维护；
- 电子书、PDF/EPUB/文档转换与知识加工；
- 时间统计、工时核算、团队任务管理；
- API/CRM/ERP/支付/商户系统集成；
- 软件维护、旧项目救援、白标/OEM、代理商分包；
- 会员、SaaS、API 和数字服务的官方授权分销/联盟。

需求必须来自可核验的公开采购、正式报价、客户案例、产品付费、授权合作或其他可信证据。职位/预算/报价不等于成交。

## 4. 机会筛选与评分

先做硬性风险门，再做商业评分。

### 硬性排除
排除以以下行为为核心交付目的的机会：
- CAPTCHA 绕过、批量虚假注册、账号农场、盗号或凭证滥用；
- 水军、刷量、刷单、假评论、虚假点赞/观看、操纵热榜；
- 垃圾邮件/私信/TG 群发、规避平台发送限制；
- 以规避封禁为目的的指纹伪装、反机器人规避；
- 未授权数据获取、个人信息倒卖、支付欺诈、盗版和非法代充；
- 其他违法、欺骗或侵害第三方权益的业务。

可保留对应的合法替代需求：授权账号管理、反欺诈、QA、设备隔离测试、官方 API 内容排期、真实客服辅助、公开数据合规采集和安全治理。

### 100 分商业评分建议
- 真实买方与需求证据：20 分；
- 预算/支付意愿证据：15 分；
- 现有工程资产匹配：20 分；
- 7–30 天内获得首单的可能性：15 分；
- 交付成本与贡献毛利潜力：10 分；
- 维护/复购/订阅潜力：10 分；
- 可复用和产品化潜力：10 分。

法律、平台政策、安全、声誉和数据风险不通过加分抵消：存在不可接受风险即硬性排除；可控风险必须列明缓解措施和剩余风险。

评分必须有证据和理由，不可只凭主观感觉。未知项要扣分或标记待验证，不得用高分掩盖缺证。

## 5. 每个入围机会必须输出

- 机会名称与产业分类；
- 买方/使用者/付款者；
- 具体任务和购买触发；
- 原始需求证据、URL、日期、预算、币种、采购阶段；
- 对应现有仓库、目录、模块和验收证据；
- Browser/Desktop/Mobile/Crawler/AI/Web/API 的合理组合；
- 还缺少的工程能力、第三方服务、资质或授权；
- 建议交付方式：项目服务、维护、白标、授权产品、订阅或联盟；
- 报价假设及对标依据；
- 人工、API、云、测试、平台、返工、支持成本；
- 贡献毛利情景模型；
- 交付周期、里程碑和验收条件；
- 法律/平台/隐私/安全/声誉风险；
- 维护和复购路径；
- 是否值得产品化及其重复需求证据；
- 下一步最低成本验证动作和停止条件。

## 6. 最终收敛

不要输出几十个没有决策价值的机会。

最终交付：
1. Top 10 合法可研究商业机会；
2. Top 5 最值得争取的真实买方需求；
3. Top 3 最适合现有项目资产的收入方向；
4. 最可能在 7–30 天内获得首单的 1–2 个服务套餐；
5. 应当暂缓或排除的方向及原因；
6. Browser/Desktop/Mobile 三端各自的商业定位和适合组合的场景；
7. 其他项目资产的商业优先级；
8. 报价、成本、贡献毛利和维护模型；
9. 可供人工审核的提案/服务介绍；
10. 未来 7–30 天行动顺序。

## 7. 研究和工程边界

- 不做产品工程开发；
- 不联系客户、不发送提案、不注册、不购买、不投广告，除非用户另行明确批准；
- 不购买付费 API 或服务；
- 不修改唯一 OPP/EXP 账本，不改变历史 GO/HOLD/DEFER/ARCHIVED_STOP；
- 不将研究排序直接变成产品立项；
- 不把所有需求强行包装成浏览器扩展；
- 不声称尚未验收的项目能力已经可生产交付；
- 不提供违规行为操作教程、规避方法或代码；
- 事实、推断、假设和未知分开。

## 8. 保存要求

第二阶段结果保存到 OpenDesk Browser 现有：
`docs/research/market-intelligence/growth-intelligence/`

优先增量更新已有资产地图、研究状态和 README；只有确有必要才新增专题报告与数据文件。不要新建第二套机会账本，不重复复制第一阶段全部研究。

## 9. 最终判断问题

**在所有已研究的产业需求中，哪些合法需求最适合利用用户现有 Browser、Desktop、Mobile、Crawler、AI 和其他项目资产快速交付，并最可能产生真实现金收入及后续复购？**
