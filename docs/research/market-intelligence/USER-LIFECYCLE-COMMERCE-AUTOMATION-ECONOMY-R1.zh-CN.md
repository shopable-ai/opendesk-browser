# OpenDesk · User Lifecycle Commerce & Automation Economy R1

> 任务 ID：OPENDESK-USER-LIFECYCLE-COMMERCE-AUTOMATION-ECONOMY-R1  
> 研究日期：2026-12-08  
> 状态：STRATEGIC_MODEL_DEFINED / REPOSITORY_SOURCE_AUDIT_PARTIAL / MARKET_EVIDENCE_INITIAL / COMMERCIAL_VALIDATION_NOT_STARTED  
> 归属：既有 U1–U4；主要落在 U3，并由 U1/U2/U4 提供能力。**不新增第五大产品宇宙。**  
> 本文是 R1 研究基线，不是产品开发授权、市场规模报告、收入证明或已完成商业能力声明。

## 0. 核心结论

OpenDesk 值得探索的不是“在浏览器里塞更多广告”，而是形成一个**用户生命周期商业与自动化网络**：在用户主动表达需求、执行任务或进入消费决策时，帮助其识别问题、比较供给、完成经授权的任务、取得可核验结果，并在确有价值时连接交易与后续服务。

商业闭环：

`用户场景/意图 → 需求识别 → 商品/服务/自动化供给匹配 → 用户决策与授权 → 三端任务执行/交易履约 → 结果回执 → 后续需求/复购/维护`

关键原则：

1. **需求先于推荐，结果先于收费，信任先于变现。**
2. 商品消费网络与自动化任务经济是两类价值路径，可以交叉但不可混为一笔收入。
3. Browser / Desktop / Mobile 是执行触点，不是自动拥有用户跨设备画像或跨站读取权。
4. 工程复用只能降低交付成本，不能证明需求、付费意愿、留存或 CAC。
5. 所有收入按交易/任务/客户 cohort 去重，以贡献毛利而非 GMV、点击、安装数或脚本数量判断。
6. 本轮不修改 canonical `opportunity-register.json`（84 OPP）和 `commercial-experiments.json`（8 EXP）；新方向先映射、去重和补证，不另造机会账本。

## 1. 战略架构：四大产品宇宙映射

| 既有宇宙 | 在本商业网络中的责任 | 本轮不应误认为已具备 |
|---|---|---|
| U1 平台基础设施 | 身份与授权、Catalog、安装/更新、Controller、RunHost、任务调度、云控、结果回执、审计、安全和数据治理 | 完整支付、订单、商户结算、全平台用户画像、通用跨端执行 |
| U2 应用产品 | 面向个人/创作者/开发者/卖家的工具、脚本、Program、Workflow、SaaS 和行业应用 | 所有脚本都有购买者；所有网页动作都可合法自动化 |
| U3 流量与商业化 | 需求发现、目录分发、推荐、赞助、联盟、交易、订阅、任务收费、归因与贡献毛利 | 静默广告注入、浏览数据售卖、自动 affiliate cookie、已实现广告交易网络 |
| U4 服务与企业 | 需求诊断、实施、集成、私有部署、站点适配、维护、SLA、企业工作流和采购合同 | 尚未验证的企业采购、SLA 能力或可规模化交付团队 |

商业生态总图 R2 已将 OpenDesk 的商业生态拆为 13 个稳定 L1（E01–E13），本任务应作为 E03 用户需求、E04 产品供给、E05 交付运营、E07 推荐分发、E08 交易、E09 生命周期、E10 自动化平台、E11 治理、E12 经济性、E13 组合战略的跨域研究，不另建一级宇宙。

## 2. 用户生命周期网络：三张核心图谱

### 2.1 用户需求图谱（Need Graph）

核心对象：用户角色、任务/JTBD、触发事件、问题、约束、频率、紧急程度、预算/付款人、替代方案、已解决状态、下一步需求。

关系类型：
- `TRIGGERED_BY`：需求由某事件触发。
- `PART_OF`：需求属于更大的目标/旅程。
- `BLOCKED_BY`：被权限、知识、预算、时间或工具阻断。
- `REPEATS`：周期性重复。
- `FOLLOWS`：一个任务完成后自然出现下一个任务。
- `SUBSTITUTES_FOR`：当前替代方案。
- `PAID_BY`：实际预算持有人。
- `EVIDENCED_BY`：访谈、用户请求、采购、工单或公开资料。

不得将“浏览了某网页”“打开某商品页”直接解释成购买意图；已知需求、上下文推断和模型预测必须分别标记。

### 2.2 商品与服务供给图谱（Supply Graph）

核心对象：商品 SKU、软件/订阅、课程、书籍、API、专业服务、商家/供应商、价格/地区/可用性、授权许可、交付质量、退款政策。

关系类型：
- `COMPLEMENTS`：互补商品（锅具→清洁用品/厨具收纳）。
- `SUBSTITUTES`：替代商品（不同品牌、免费资源与付费课程）。
- `BUNDLES_WITH`：适合组合销售。
- `UPGRADES_TO`：升级路径。
- `REQUIRES`：使用前置条件（域名→主机→部署）。
- `RENEWS_AS`：续费/耗材/复购关系。
- `SOLD_BY`、`FULFILLED_BY`、`LICENSED_BY`：销售、履约和授权主体。
- `SUPPORTED_BY`：配套服务或维护。

不能仅凭共购相关性认定互补关系。Amazon Science 的 P-Companion 研究明确讨论了“共同购买不必然代表互补”，并研究多样化互补商品推荐；因此必须结合联合使用目的、商品属性和用户任务验证，而非只做 co-purchase 统计。

### 2.3 消费与交易关系图谱（Commerce Graph）

核心对象：用户主动意图、推荐曝光、点击、报价、订单、付款、退款、履约、任务结果、续费、佣金、成本、结算。

关系类型：
- `INTENT_FOR`、`RECOMMENDED`、`COMPARED`、`SELECTED`。
- `ORDERED`、`PAID`、`REFUNDED`、`FULFILLED`。
- `TASK_REQUESTED`、`AUTHORIZED`、`EXECUTED`、`VERIFIED`。
- `ATTRIBUTED_TO`、`COMMISSION_EARNED`、`SETTLED_TO`。
- `REPEAT_PURCHASE`、`SUBSCRIPTION_RENEWAL`。

同一交易必须有稳定交易/订单身份；推荐点击、订单创建、付款、履约和佣金分别计数，不得互相代替。

### 2.4 用户旅程示例

| 用户情境 | 已知需求 | 可匹配供给 | 自动化价值 | 合法收入路径 |
|---|---|---|---|---|
| 买锅具 | 用户明确购买/已购锅具 | 配套厨具、清洁、收纳、食材、料理课程 | 规格比较、清单、保养提醒 | 明示联盟、商家合作、用户购买 |
| 学 Python | 用户主动询问学习路径 | 免费教程、书、课程、IDE、AI 工具 | 学习计划、资料整理、代码练习环境 | 课程/软件联盟、专业工具订阅 |
| 网站开发 | 用户明确建站任务 | 域名、主机、模板、API、测试、部署 | 项目脚手架、配置检查、部署步骤 | 软件分销、实施、维护、SaaS |
| 创作者发布 | 用户主动准备发布内容 | 素材工具、字幕、排期、分析服务 | 多平台适配、排期、发布后报表 | 创作者 SaaS、团队席位、实施 |
| 电商经营 | 卖家授权提供 SKU/订单数据 | Listing 工具、库存/ERP、物流、客服 | SKU 检查、订单对账、异常提醒 | 席位、按量、维护合同 |
| 企业流程 | 采购者确认重复流程与预算 | CRM/ERP/RPA/集成服务 | 多系统录入、审批、回执和审计 | 实施费、维护费、席位、企业合同 |

## 3. 自动化任务经济：机会分类

评价自动化任务不能只问“能不能自动点击”，必须同时验证任务频率、失败损失、付款人、替代支出、授权来源、完成质量、异常恢复和支持成本。

| 任务域 | 典型付费任务 | 购买者/预算方 | 值得验证的交付单位 |
|---|---|---|---|
| 个人效率 | 跨网站信息收集、文件整理、重复表单、个人知识流 | 个人/自由职业者 | 成功任务、月度额度、Pro |
| 学习与知识 | 资料整理、练习生成、课程笔记、引用校验 | 学习者/教育机构/团队 | 课程包、学习工作流、席位 |
| 创作者运营 | 内容适配、字幕、排期、发布、审核队列、报表 | 创作者/MCN/代理商 | 账号/席位/渠道数、月订阅 |
| 开发者运营 | Issue/PR 分类、CI 监控、发布清单、文档同步 | 开发团队/开源组织 | 仓库数、席位、任务执行量 |
| 电商运营 | Listing/SKU 检查、订单/退款核对、库存同步 | 卖家/品牌/代理运营 | 店铺/席位/订单量/维护 |
| 销售与 CRM | 线索清洗、CRM 更新、跟进提醒、报价资料准备 | 销售主管/企业 | 席位、有效记录、集成项目 |
| 客服 | 工单分类、知识检索、草拟回复、质检、升级 | 客服负责人/企业 | 工单量、席位、质量审核 |
| 财务与采购 | 发票/订单核对、费用分类、采购审批资料 | 财务/采购负责人 | 月度单据量、组织席位、实施 |
| IT/运维 | 账号/设备巡检、工单、配置、例行检查 | IT 主管/MSP | 设备/终端/工作流、SLA |
| 法务/合规 | 合同条款提取、到期提醒、证据包准备 | 法务/合规团队 | 文档量、审阅席位、项目费 |
| 人力资源 | JD 比较、候选流程状态整理、入职任务 | HR/招聘团队 | 席位、职位量、集成 |
| 旅行/生活服务 | 行程整理、价格比较、预订资料准备 | 个人/旅行服务商 | 每次规划、服务费/联盟 |

### 3.1 机会初筛原则

高优先级特征：
- 每周多次或每日重复；
- 任务跨多个系统、人工复制粘贴多；
- 失败有可量化时间/资金/合规损失；
- 有明确预算持有人；
- 可用官方 API、用户导出文件或用户可见 UI 授权完成；
- 结果可校验、失败可恢复；
- 维护成本能由合同/订阅覆盖。

低优先级/淘汰特征：
- 仅“方便”但低频、低损失；
- 没有购买者或付费替代；
- 依赖破解、账号共享、规避付费或平台操纵；
- UI 频繁变化且无法计价维护；
- 需要大量人工兜底但没有服务毛利；
- 结果无法验证或失败风险过高。

## 4. 三端、云控和执行架构的商业职责

| 端/能力 | 最适合的任务 | 边界 |
|---|---|---|
| Browser / GreyDove | DOM、页面上下文、用户可见交互、网页脚本、网页表单、Side Panel | 不等于所有网站都允许自动化；受 Chrome API、网站规则和用户授权限制 |
| Desktop / OpenDesk | 桌面窗口、鼠标键盘、截图/OCR、原生应用和跨应用流程 | 必须有清晰设备授权、前台/后台可见性、停止与异常恢复 |
| Mobile / Todo-Use | 手机界面、触摸、移动应用、移动端确认 | 本轮未确认 Todo-Use 仓库与能力；不可将其写成已集成 |
| Cloud Control | 已安装任务的远程调度、任务请求、设备配对、授权校验、执行状态、结果回执 | 不能把云控误当任意源码执行器；离线、未知结果、撤权、并发和设备占用必须处理 |
| Script / Program / Workflow | 把重复任务封装成可审阅、版本固定、可复用的商品 | 源码/构建/导入不等于安装、真实执行或安全审核 |
| Catalog / Marketplace | 发现、审核状态、版本、安装和供给分发 | 目录存在不等于支付、结算或开发者分成已实现 |

### 4.1 云控既有架构承接

继续沿用用户提供的既有架构语义：

`Provider → Cloud Service → Task Catalog / Authority → RunHost → Result / Stop / Receipt`

优先调用已安装 Task/Program 和已有 Controller / RunHost / Workflow；远程任务只能引用固定身份、版本、Hash、安装身份、权限和目标范围。未知执行结果必须进入对账/恢复，而不是重复执行；Stop 必须能围栏化阻止后续副作用。优先已安装脚本远程调用，其次经审核的固定版本安装。**任意远程源码执行不作为默认路径。**

## 5. 源码审计：当前 main 可确认与不可确认的边界

审计来源：GitHub `shopable-ai/opendesk-browser` 的 `main`；2026-12-08 读取。目录与源码存在不代表本地 Mac/真实 Chrome/生产服务已通过验收。

| 能力 | 当前证据 | 状态 | 结论 |
|---|---|---|---|
| 四大产品宇宙、商业生态 13 个 L1 | `COMMERCIAL-ECOSYSTEM-MAP-R1` 与 R2 Audit | VERIFIED（文档基线） | 保留现有架构 |
| 唯一 OPP/EXP 账本 | `opportunity-register.json`、`commercial-experiments.json` 在现有研究中明确为 84 OPP/8 EXP | VERIFIED（文件存在/治理声明） | 本轮不修改 |
| Browser Program / User Script | README、Program/Script Skill、`installed-programs.js` 等 | IMPLEMENTED_NOT_VERIFIED | 有注册/卸载/启动对账等源码，不代表完整真实 Chrome 生命周期已验收 |
| Controller / RunHost | `src/run-host.js` 定义 `createRunHost`、Controller admission 和执行能力 | IMPLEMENTED_NOT_VERIFIED | 源码存在；不得由此声称所有任务和站点均已可用 |
| Cloud Service | `src/cloud-control/service.js` 含 cloudNext/cloudResolve、授权、安装 Task 身份和版本/Hash 校验、传输/撤权/恢复逻辑 | IMPLEMENTED_NOT_VERIFIED | 具备相当具体的实现，不代表云 Provider、生产部署和端到端真实设备验收完成 |
| Cloud Runner | `src/cloud-control/runner.js` 复用同一 RunHost；支持 app-service、cloud request、web task 轮转与 settlement | IMPLEMENTED_NOT_VERIFIED | 调度循环源码存在；真实调度 SLA/跨设备生产稳定性未证实 |
| Cloud 历史与结果 | `history-index.js`、`durable-outcome.js`、`receipt-digest.js` | IMPLEMENTED_NOT_VERIFIED | 有原存储投影、持久化结果核验等代码；完整用户可见回执闭环仍需端到端验收 |
| 云端任意源码安装/执行 | README 与 MV3 远程代码边界；代码设计要求固定身份与授权 | UNSUPPORTED（作为默认商业承诺） | 不将任意源码远程执行作为默认能力 |
| 真实支付/订单/退款/佣金/开发者分成 | `app-market-commercial-model-r1` 明确 `IMPLEMENTATION_NOT_STARTED / PAID_VALIDATION_NOT_TESTED` | PLANNED | 没有真实支付和结算证据 |
| 真实推荐系统/消费图谱 | 现有商业研究包含推荐、联盟与生命周期研究，但未发现真实生产推荐/交易系统证据 | PLANNED | 本轮提出概念模型，不宣称已上线 |
| OpenDesk Desktop | 不在本仓库的 Browser main 中作为当前实现完整审计 | UNSUPPORTED（本仓库审计范围） | 需独立桌面仓库审计 |
| Todo-Use Mobile | 未确认确切仓库、包名与当前实现 | UNSUPPORTED（本轮证据范围） | 待定位仓库后审计；不能将其标为已集成 |

**重要解释：** README 中的历史工程阶段说明与后续具体源码必须分别读取。当前存在 `createRunHost` 与 cloud runner 不能自动推翻真实 Chrome/产品级验收要求；`IMPLEMENTED_NOT_VERIFIED` 是正确状态，不升级为 VERIFIED。

## 6. 竞争案例与市场信号（公开资料初筛）

本节的公开价格/功能是供应商页面或第三方文章在检索日的公开信息，不代表收入、用户数、留存、利润或 OpenDesk 可复制的转化率。

| 案例 | 公开可见模式/证据 | 对 OpenDesk 的启示 | 证据限制 |
|---|---|---|---|
| Zapier | 2026 自动化工具比较文章列出 10,000+ integrations，付费计划约 $19.99/月起 | 大量 API 集成与任务量计费能形成通用自动化产品 | Zapier 自有文章；非审计收入证据 |
| Make | 同一比较列出可视化工作流，约 $12/月起 | 可视化编排、分支和执行量是成熟付费维度 | 第三方汇总，需官方定价二次确认 |
| Power Automate | 同一比较列出桌面流与微软生态，约 $15/用户/月起 | 桌面 RPA 与办公生态集成是明确产品方向 | 第三方汇总；具体地区/套餐有差异 |
| n8n | 自托管 Community Edition + 托管计划约 $20/月起 | 自托管、数据控制、开发者生态可形成双路线 | 价格/功能随版本变动 |
| UiPath | RPA/企业自动化产品，第三方比较约 $25/月起 | 企业采购更看治理、可靠性、部署与审计，而非单纯点击能力 | 第三方文章不代表企业合同均价 |
| Hootsuite | 官网展示 Essentials $69、Standard $99、Professional $199、Advanced $399 等月度价位（页面展示价格，具体账期/席位以官网为准） | 内容排期、协作、统一收件箱、报表、团队治理可成为持续订阅 | 官网标价不是实际 ARPA/收入 |
| Buffer | 2026 比较资料显示约 $5/月/渠道起 | 创作者/小团队可按渠道数定价 | 第三方比较，需官方核价 |
| GitHub Marketplace | 官方文档支持免费、固定费、按单位计价；付费 App 要求 verified publisher | 开发者工具可在工作流生态中被发现和购买，且计价与身份治理明确 | Marketplace 规则不是 OpenDesk 可直接复用的结算能力 |
| Amazon Science P-Companion | 研究多样化互补商品推荐，并指出共同购买不必然等于互补 | 消费链推荐需建模联合需求和多样性，不能只按共购排序 | 研究论文不是 Amazon 内部商业指标披露 |
| Open-source Mobile Agents | DroidRun/Mobilerun、minitap-ai/mobile-use、OpenPhoneUse 等公开项目展示移动端 GUI Agent 能力 | Mobile 是桌面/浏览器之外的重要执行面；Todo-Use 必须以自身源码对照差距 | GitHub stars/forks 不代表收入、商业可用性或稳定性 |

## 7. 商业机会评分：初筛排序，不是市场验证分

使用用户指定的 8 个维度和权重。当前为专家先验的**研究优先级估计**，不是付费意愿事实。缺少采购访谈和真实使用数据时，不应给出 95+ 或声称已验证。

| 机会 | 需求/付费 20 | 生命周期 15 | CAC 10 | 自动化 15 | 现有复用 10 | 维护成本 10 | 合规信任 10 | 规模化 10 | 初筛判断 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B2B 固定流程实施+维护 | 15 | 12 | 5 | 13 | 8 | 5 | 7 | 7 | 72/100 |
| 电商卖家 Listing/SKU/订单核对 | 15 | 12 | 6 | 12 | 8 | 5 | 6 | 7 | 71/100 |
| 创作者合规发布/排期/报表 | 13 | 12 | 7 | 13 | 7 | 7 | 7 | 8 | 74/100 |
| 开发者 GitHub 工作流维护 | 13 | 11 | 7 | 13 | 8 | 7 | 8 | 8 | 75/100 |
| 个人跨网站自动化 Pro | 10 | 8 | 6 | 12 | 8 | 7 | 7 | 8 | 66/100 |
| 用户意图商品互补推荐 | 10 | 13 | 5 | 8 | 5 | 7 | 5 | 9 | 62/100 |
| 脚本作者发行/托管/更新 | 9 | 10 | 6 | 9 | 8 | 5 | 8 | 7 | 62/100 |
| 激励广告/Offerwall | 8 | 7 | 5 | 3 | 3 | 6 | 4 | 7 | 43/100 |

评分只用于安排研究次序，不能覆盖硬门。对商品推荐而言，最大阻断不是推荐算法，而是可用且合法的需求信号、供给数据、商业合同、准确性和用户信任；对 B2B 自动化而言，最大阻断是买方预算、站点维护、实施/支持成本和真实验收。

## 8. 当前建议优先验证的五个商业实验

**以下五项仅作为建议实验候选，不创建/改写 OPP 或 EXP。** 正式实验前需查现有账本 ID，完成去重、证据门与明确批准。

1. **企业重复网页流程：固定范围付费试点。** 找 5–10 个真实运营/IT 预算持有人，观察一个高频、低风险、授权明确的网页/多系统任务；先人工交付/小范围部署，验证付费定金、实施小时、异常率和月度维护意愿。优先 B2B 现金流路径。
2. **电商卖家 Listing/SKU/订单异常核对。** 只用卖家自有后台授权或官方导出 CSV；从一次性字段完整性、SKU 差异、退款/库存对账切入；记录真实错误发现价值、复核耗时和周频次。不得先建广域爬虫 SaaS。
3. **开发者 GitHub 仓库维护工作流。** 从用户主动连接授权仓库开始，提供 Issue/PR 摘要、CI 状态、发布 checklist、文档提醒和人工确认的维护任务；使用 GitHub 官方 API/权限，按仓库/席位收费假设访谈。
4. **创作者合规发布与运营辅助。** 做素材整理、多平台格式适配、排期、发布前检查、真实评论分类/人工回复建议和报表；优先官方 API/授权集成。禁止虚假点赞、收藏、Stars、评论、评价、刷量和规避平台限制。
5. **需求触发的互补商品/服务推荐。** 仅在用户主动表达需求、选择商品或打开明确工具时展示可解释推荐；比较互补品、替代品、免费选项、正规低价替代和配套服务；先人工规则与真实点击/购买回执，不先训练全域画像模型。

每项实验必须记录：使用者、付款人、当前替代、真实频次、单次耗时/损失、授权与政策依据、首次成功率、异常恢复、复用周期、真实付款、退款、支持工时和贡献毛利。

## 9. 用户生命周期贡献毛利模型

按 cohort 和事件级唯一标识计算。建议定义：

`Cohort CM = 自营净收入 + 第三方净佣金 + 自动化任务净收入 + 企业服务净收入 - 支付/退款/拒付 - 云与模型成本 - 任务执行可变成本 - 可变客服/维护成本 - 激励成本`

另单列固定研发、平台运营、法务、销售和管理成本，计算产品/公司层经营贡献。不可把 GMV、订单额、平台抽佣、作者分成和供应商收入全部算作 OpenDesk 收入。

用户分层应按**行为与付费事实**而非人口画像：
- 一次性用户：仅安装/一次任务；不假设后续价值。
- 普通免费用户：有自然重复使用但无付费。
- 高频免费用户：带来使用成本，也可能有口碑价值；必须测算服务成本。
- 自愿激励用户：只计真实净广告/问卷/奖励收入与奖励成本。
- 购物消费用户：按已核验成交、净佣金、退款和复购贡献计。
- 专业工具用户：按真实 Pro/订阅净收入和可变服务成本计。
- 自动化服务用户：按任务费/脚本订阅减运行、维护、失败补偿计。
- 企业客户：按合同到账、实施、席位、SLA、售前和维护全成本计。

三种情景不预填虚构数字：
- 保守：只计已到账净收入；未观测复购/转化按 0；全部可变成本按已知上界。
- 中性：用真实 cohort 中位数转化、留存、任务量和成本；样本不足时标记 NOT_MEASURED。
- 乐观：使用观测置信区间上沿，但不将点击、意向或预测成交当收入。

至少记录事件：`acquired`、`activated`、`task_started`、`task_completed_verified`、`recommendation_shown`、`outbound_clicked`、`order_confirmed`、`payment_confirmed`、`refund_confirmed`、`subscription_renewed`、`support_minutes`。只保留完成指标所需的最少数据；不采集网页正文、Cookie、私人会话或浏览历史用于广告定向。交易事件以商户/支付方权威回执为准，客户端事件不能自证付款。

## 10. 合规与信任硬门

- Chrome Web Store Limited Use 限制扩展数据用途：仅为披露的单一用途收集/使用必要数据；浏览活动只能在明确披露的用户功能所需范围使用；禁止将浏览数据用于个性化广告或出售给数据商。
- Affiliate 必须在商店页、产品 UI 和安装前显著披露；每次插入联盟链接/代码/Cookie 前需要相关用户操作，并提供当下直接透明利益（如真实折扣、返现或捐赠）。不得静默替换原联盟码。
- MV3 对远程逻辑执行严格限制；只有文档明确允许的 API 范围可例外（如 User Scripts API 的限定用法），不能把远程 JS 注入有 Chrome 权限的 Host/SW。
- 任何支付、购买、发布、发送消息、删除、资金或账户敏感操作必须由用户明确授权，并按风险设计确认、停止和回执。
- 拒绝虚假互动、刷量、假评价、垃圾消息、账号滥用、操纵排名、破解付费服务、未授权账号共享、规避平台限制和未经许可的内容传播。
- 用户真实内容发布、排期、分析、客服草拟、人工审批和官方 API 集成仍是合法的自动化市场，不因拒绝虚假互动而放弃整个 CreatorOps 市场。

## 11. 90 天推进路线

| 时间 | 研究/行动 | 验收产物 | 停止条件 |
|---|---|---|---|
| 第 1–2 周 | 只读审计 Browser/Cloud/Task/Program/Workflow；定位 Desktop 与 Todo-Use 仓库；核对 OPP/EXP 去重 | 当前 main 能力矩阵、真实证据清单、三端差距 | 无法证明端到端时不写“已实现” |
| 第 3–4 周 | 访谈 5–10 个企业/卖家/开发者/创作者买方；记录真实任务、预算、替代和采购周期 | JTBD 证据卡、买方角色、任务频次和采购线索 | 无明确预算方或任务重复性则降级 |
| 第 5–6 周 | 选择一个固定范围 B2B 试点和一个文件驱动电商试点；人工/半自动交付 | 试点报价、验收标准、成本记录、用户授权 | 站点权限不明或维护成本不可控则停止 |
| 第 7–8 周 | 验证开发者与 CreatorOps 工作流；优先官方 API 与人工确认 | 真实重复使用、失败恢复、每次任务成本 | 只能靠虚假互动/越权执行则拒绝 |
| 第 9–10 周 | 需求触发推荐小实验；人工整理供给目录，披露商业关系 | 推荐相关性、用户接受/拒绝、商户真实成交证据 | 无真实用户收益或推荐干扰信任则停止 |
| 第 11–12 周 | Cohort 贡献毛利、CAC、留存、维护成本复盘；决策 GO/PIVOT/STOP | 五实验比较、单位经济模型、下一季度决策 | 真实贡献毛利持续为负则缩小/停止 |

## 12. 明确不做清单

1. 不新增第五大产品宇宙或平行 OPP/EXP 账本。
2. 不将用户浏览记录、私人会话、Cookie 或派生画像出售或用于个性化广告。
3. 不静默植入/替换广告、联盟 Cookie、推广链接。
4. 不提供虚假点赞、收藏、GitHub Stars、评论、评价或刷量。
5. 不把任意远程源码执行作为云控默认商业模式。
6. 不在没有买家证据前建设完整广告交易网络、支付分账网络或全域推荐模型。
7. 不先开发大量低价值脚本；先验证一个任务的付费和复用。
8. 不把 Todo-Use 的名称当成已审计的移动端能力。
9. 不以安装量、星标、点击、GMV、口头意愿或专家评分替代净收入与贡献毛利。
10. 不把任何未验证状态升级为 VERIFIED。

## 13. R1 结论与下一阶段

**当前最合理的商业组合不是单一收入方式，而是分层组合：**
- 获客层：免费、单一且高价值的任务工具/脚本；
- 激活层：用户第一次自主完成并看到可核验结果；
- 专业层：Pro、脚本订阅、按次/按量自动化；
- 企业层：固定范围实施、集成、站点适配与维护；
- 交易层：需求明确时的商品/软件/课程/服务推荐与透明联盟/分销；
- 生态层：经过审核的开发者供给、版本治理和未来交易服务。

**建议优先顺序：先验证 B2B 固定流程实施/维护与电商文件核对的付款人和毛利；并行验证开发者 GitHub 维护与 CreatorOps；商品生命周期推荐先做低成本、用户主动触发的人工供给匹配，不先建设全域画像。**

本轮已建立研究框架和初步公开竞品证据；真实客户访谈、支付、CAC、留存、订单、生产推荐、Desktop/Todo-Use 当前源码审计仍未完成。下一阶段必须先补齐三端仓库证据和市场采购证据，再决定是否进入商业实验。

## 14. 公开来源（检索日期：2026-12-08）

- Chrome Web Store Program Policies / Limited Use：<https://developer.chrome.com/docs/webstore/program-policies/policies>
- Chrome Web Store Affiliate Ads：<https://developer.chrome.com/docs/webstore/program-policies/affiliate-ads>
- Chrome Web Store MV3 requirements：<https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements>
- Zapier 2026 task automation comparison：<https://zapier.com/blog/task-automation-tools/>
- Hootsuite plans：<https://www.hootsuite.com/plans>
- Buffer 2026 social scheduling comparison：<https://buffer.com/resources/social-media-scheduling-tools/>
- GitHub Marketplace pricing plans：<https://docs.github.com/en/apps/github-marketplace/selling-your-app-on-github-marketplace/pricing-plans-for-github-marketplace-apps>
- GitHub Marketplace overview：<https://docs.github.com/en/apps/github-marketplace/github-marketplace-overview/about-github-marketplace-for-apps>
- Amazon Science, P-Companion：<https://assets.amazon.science/d5/16/3f7809974a899a11bacdadefdf24/p-companion-a-principled-framework-for-diversified-complementary-product-recommendation.pdf>
- DroidRun/Mobilerun：<https://github.com/droidrun/mobilerun>
- minitap-ai/mobile-use：<https://github.com/minitap-ai/mobile-use>
- OpenPhoneUse：<https://github.com/joungminsung/OpenPhoneUse>

