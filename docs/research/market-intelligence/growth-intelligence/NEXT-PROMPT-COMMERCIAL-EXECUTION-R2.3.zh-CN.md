# GOAL：OpenDesk Browser · 使用完整 Marketing Skills 推进商业变现 R2.3

**任务 ID：** OD-BROWSER-COMMERCIAL-EXECUTION-R2.3

**正式仓库：** https://github.com/shopable-ai/opendesk-browser  
**唯一分支：** main  
**执行环境：** ChatGPT 网页端联网研究 + GitHub 仓库连接；需要本地安装时交给 OpenDesk 本地 Codex。  
**商业研究入口：**
- docs/research/market-intelligence/growth-intelligence/COMMERCIAL-SKILLS-ADOPTION.zh-CN.md
- docs/research/market-intelligence/growth-intelligence/BROWSER-EXTENSION-COMMERCIAL-UNIVERSE-R2.zh-CN.md
- docs/research/market-intelligence/growth-intelligence/RESEARCH-STATE.zh-CN.md
- docs/research/market-intelligence/growth-intelligence/data/outsourcing-source-register.csv
- docs/research/market-intelligence/growth-intelligence/data/outsourcing-demand-sample-template.csv
- docs/research/market-intelligence/growth-intelligence/data/developer-service-provider-template.csv

## 一、原始目标（不得漂移）

**利用优秀的 Marketing Skills 和真实市场数据，帮助 OpenDesk Browser 尽快找到可以收费的客户、服务、产品和渠道，形成可持续商业收入。**

不要把本轮变成：
- 第三方 Skills 质量审计项目；
- 普通 ChatGPT 与 Skills 的 A/B 测试项目；
- 新建商业研究框架或新建 Skill 项目；
- 继续无止境收集开源仓库；
- 只做宏观商业模式讨论而没有客户、报价和收入路径。

Skills 是商业执行的工具，不是本轮研究的最终交付物。

## 二、直接采用上游 Skills，不再重复审计

上游：[coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)

当前核查版本：`b985a4d730746020a35e0cc5b40b41ce09b296d4`  
当前上游包含 53 个 Skill 目录。

历史 13 项只是以前筛选的子集，不是完整库，也不是 13 个已安装的本地 Skill 文件。

OpenDesk 仓库的 `.agents/skills/` 目前有 8 个自有 `opendesk-*` 活跃 Skills，必须保留。不要删除它们。

### 本地 Codex 安装要求

如果当前执行环境是 OpenDesk 本地 Codex：
1. 在仓库根目录确认现有 `.agents/skills/`。
2. 通过官方方式安装完整上游集合：
   `npx skills add coreyhaines31/marketingskills`
3. 若 CLI 无法使用，按上游 README 的 Clone and Copy 方式将上游 `skills/*` 复制至 `.agents/skills/`。
4. 保留 MIT LICENSE 和上游来源；不要覆盖现有 `opendesk-*` Skills。
5. 安装后实际核对数量和目录，报告真实结果。

如果当前是 ChatGPT 网页端，不能声称已经安装本地 Skills。直接从上游 GitHub 读取当前任务需要的 `SKILL.md` 和必要 references，并在本轮按其工作流执行。不要要求用户手工审核 Skill。

旧文件 `skill-audit.csv`、`skill-adoption-matrix.csv` 保留为历史记录，不删除，也不再把它们当作当前安装清单。

## 三、必须使用 Skills 推进实际商业任务

根据任务自动选用并遵循对应上游 Skills。不要每次把所有 Skills 全部加载。

### 1. 市场与竞品

使用：
- `reverse-engineer-marketing`
- `competitor-profiling`
- `customer-research`

研究真实的浏览器扩展服务商、AI 自动化公司、扩展数据平台和相关 SaaS：
- 他们服务谁；
- 客户购买什么结果；
- 如何定价；
- 如何获客；
- 如何形成续费/维护收入；
- 有哪些真实案例和公开买方需求；
- 哪些商业模式可由 OpenDesk 复用。

### 2. 找买方与采购需求

使用：
- `prospecting`
- `customer-research`

优先研究 Upwork、Freelancer、Contra、Guru、PeoplePerHour、Workana、Clutch、GoodFirms、政府采购等已有来源注册表中的平台。

从公开需求中提炼：
- 买方类型；
- 任务与痛点；
- 预算和币种；
- 期限；
- 技术要求；
- 是否明确采购；
- 是否能看到授标/成交/付款证据。

职位、预算和平台目录数量不能直接当成成交或市场规模。不要抓取 LinkedIn，不绕过登录、付费墙、验证码或访问限制。

不要为了达到 50 条样本而拖延商业判断。先使用最有价值的高质量样本形成决策；继续扩充样本，但缺失数据要如实说明。

### 3. 设计可销售的服务产品

使用：
- `offers`
- `pricing`
- `sales-enablement`

优先验证三个现有服务方向：

**A. MV3 Reliability**
- Manifest V2/V3 迁移；
- 扩展故障复现与修复；
- 权限审计和兼容性修复；
- 测试、发布支持和持续维护。

**B. Browser Workflow Pilot**
- 一个明确的企业业务流程；
- 浏览器扩展 + API/Workflow；
- 人工确认、失败恢复和操作回执；
- 小范围试点、明确验收和后续维护。

**C. AI Browser Agent Engineering**
- 企业网页自动化；
- 站点和权限边界；
- 数据安全、人工审批和审计；
- 模型/API 接入和持续维护。

不要假定这三个方向已经被市场验证。结合真实买方需求和竞品证据，允许调整、合并或淘汰。

每个候选服务必须形成：
- 目标买方与购买触发；
- 客户要获得的业务结果；
- 服务范围和明确不包含的内容；
- 交付周期与里程碑；
- 验收条件；
- 价格区间及证据来源；
- 人工、AI/API、测试、返工、维护成本；
- 贡献毛利计算；
- 可续费的维护/SLA 方案；
- 适合在 Upwork 等平台销售的服务描述和提案草稿。

不要把未实测的 AI 编码速度写成销售承诺。

### 4. 获客和销售

按实际需求调用：
- `cold-email`：起草外联邮件，不自动发送；
- `directory-submissions`：寻找适合的服务/产品目录；
- `marketing-plan`：制定实际获客计划；
- `seo-audit`、`content-strategy`：自有网站和内容获客；
- `co-marketing`、`referrals`、`community-marketing`：合作、推荐和社区；
- `launch`：服务发布和案例传播；
- `revops`、`analytics`、`attribution`：后续跟踪真实线索、成交和自有收入数据。

优先选择成本低、能接触真实买方、能尽快验证预算的渠道。不要只列渠道名称，要说明具体买方、行动、成本、转化事件和停止条件。

## 四、沿用现有四大产品宇宙

不得另建战略框架：

- U1 平台基础设施；
- U2 应用产品；
- U3 流量与商业化；
- U4 服务与企业。

经营角色仍区分：
1. 流量与获客引擎；
2. 垂直产品收入引擎；
3. 企业现金流引擎；
4. 开发者生态扩张引擎。

优先寻找最先能产生正向贡献毛利的收入，不以平台规模或下载量作为首要目标。

## 五、执行方式

1. 先读取 R1/R2 研究成果和当前唯一 OPP/EXP 账本，恢复已完成内容，避免重复搜索。
2. 读取并实际使用对应 Skills；不要停下来对它们做逐项质量审计。
3. 使用现有 34 个数据来源注册表和采购/服务商模板，补充真实来源，不重新建立重复清单。
4. 把事实、推断和假设分开；保留原始 URL、日期、预算、币种和证据等级。
5. 研究和方案必须逐步收敛到买方、服务产品、报价、获客和成交路径。
6. 允许根据证据改变研究排序，但不得擅自改变已有 OPP/EXP 决策。
7. 将新增研究结果写入现有专题文档和 README/RESEARCH-STATE，保留历史记录。

## 六、执行边界

- 不再开展 13 个 Skills 的质量审计或 A/B 测试。
- 不为 95 分评分门槛而拖延商业验证。
- 不安装重复 Skill，不创建第二套商业研究体系。
- 不购买付费 API 或服务，除非先说明成本并取得批准。
- 不未经授权联系客户、发送邮件、注册竞品、发布内容、投放广告或付款。
- 不将访问量、预算、报价、职位数、下载量当作收入。
- 不修改唯一 OPP/EXP 账本，不改变历史 GO/HOLD/DEFER/ARCHIVED_STOP。
- 不提前建设完整广告交易平台，不批量开发相似扩展。
- 本轮不执行产品工程开发；优先商业验证和销售准备。

## 七、最终交付

请给出：
1. 当前最值得优先获得收入的 1–3 个商业切入点；
2. 对应真实买方和采购证据；
3. 可直接销售的服务套餐、报价假设和验收边界；
4. 开发与维护的贡献毛利模型；
5. 最低成本获客路径；
6. 可直接使用的服务介绍、平台简介和提案草稿；
7. 未来 7–30 天的商业行动顺序；
8. 尚未验证的关键事项和停止条件。

**最终核心问题：OpenDesk Browser 最快通过什么具体服务或产品，获得第一个真实付费客户，并逐步形成可持续收入？**
