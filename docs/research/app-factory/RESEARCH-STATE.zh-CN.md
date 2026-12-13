# R2 状态与续接入口

> 任务：OD-APP-OPPORTUNITY-FACTORY-R2 · 更新：2026-12-13 · 分支：main  
> 状态：**PARTIAL_RESEARCH_DELIVERED / NOT_CLOSED**。本轮已读取 R1 六项基线、市场情报 JSON、旧机会账本入口及工程创建规范；完成公开市场抽查、10 个重点 ID 的差量证据注记、研发成本情景校准和商业实验方案。没有本地工作区/浏览器/商店后台/付费数据访问，因此未声称实测工时、真实用户转化、实际构建或发布。

## 1. R1 基线与完整性

- 原始派生机会库保持 **134 条 / 76 产品族 / 16 能力组**；稳定 opportunityId 不变。
- R1 市场情报文件实际包含 **17 条**记录（其中仅 9 条与原派生库有精确 ID 关联的历史口径，不把新增抽查冒充精确 join）。
- 原始账本仍是权威源：`docs/product/browser-extension-ecosystem/opportunity-register.json`；本 JSON 仍是派生视图。
- R1 原有 Top30 是研究队列，不是市场排名；R2 不将用户量、评分、竞品标价直接换算为 OpenDesk 市场份额或收入。
- R1 八维历史评分 78.5/100 保留，不覆盖、不重算成虚假高分。

## 2. R2 关键判断

1. **首选验证：OPP-022 网页剪藏完善**。类目需求强（Obsidian Web Clipper 约 1M、Glasp 约 500K、Notion Web Clipper 约 1M 商店展示用户），但竞争拥挤；只验证来源/时间/引用、图片离线完整、去重和 Markdown 互操作，不做泛化 AI 笔记平台。
2. **首选现有产品完善：OPP-024 TabShelf**。OneTab 约 2M、Session Buddy 约 1M、Tab Session Manager 约 100K 商店展示用户。市场成熟且免费替代强；差异必须是可靠恢复、项目上下文、数据可移植，不可把用户数当付费证据。
3. **低成本留存验证：AF-AI-PROMPT**。Text Blaze 明确有个人/团队付费（Pro 年付 $2.99/月、Business 年付 $6.99/用户/月），但只证明文本片段/团队协作的邻近付费，不证明 AI Prompt 产品付费。优先完善已有扩展，测试快捷调用与用户自定义动作。
4. **高客单价但高风险：AF-WORKFLOW**。Bardeen 公示 $10/$50 月费与 credits 计量；Dassi 市场快照显示约 200K 商店用户但无核实收入。应卖受控业务结果、审批、审计与可靠性，不卖无边界自动化。仅做授权试点。
5. **网页监控 OPP-028** 已有强付费类别证据：Distill 公开 2M+ 用户、起价 $15/月；Visualping Free 150 checks/5 pages、Personal $14/月。竞争和云检查成本均高；只验证垂直价格/库存/供应商变化工作流。
6. **卖家对账 OPP-083**：Link My Books/A2X 证明电商对账/会计集成有成熟预算，Link My Books 美国价格随订单量/渠道变化；但这不证明通用 CSV 工具有市场。必须先拿到合法脱敏真实文件与买方。
7. Page Modifier、AI Send Queue、Markdown Viewer、Bookmark Manager 归入已有产品完善/维护，不新建同类 App；先过功能与权限验收。

公开数据均是商店展示或厂商自报，不等于 MAU、留存、收入或 OpenDesk 可获得用户。完整出处与局限见 R2 商业验证报告。

## 3. 真实成本校准结论

GitHub 远端可读的项目结构、测试目录、历史证据目录和现有 workflow 说明了工程复杂度，但没有可核验的逐任务工时、真实维护工时、获客成本、生产故障频率。因此本轮将 R1 工程日数字重新标注为**规划估算**，不伪装成实测。

- 简单本地工具：2–5 工程日初版；0.1–0.4 工程日/月维护。
- 中等浏览器工具：5–12 工程日；0.3–1 工程日/月。
- 跨站/自动化：12–30+ 工程日；1–4 工程日/月。
- 云服务/多租户：20–60+ 工程日；2–8+ 工程日/月，另计基础设施、客服、合规。
- 上述不包含市场访谈、视觉设计、商店审核等待、外部 API 费用；不可据此推断实际开发速度。模型与规模情景见 `COST-MODEL-R2.zh-CN.md`。

## 4. 公共能力投资裁决

**本轮不批准平台级重构。** 只允许有明确消费者的局部修补：

- TabShelf + Bookmark Manager：先实测原生 tabs/bookmarks、容量、CAS/读回、导入导出；未证实瓶颈前不扩存储 SDK。
- Web Clipper + Page Modifier：站点权限范围、按站撤权、SPA 清理/撤销优先；只在两个真实消费者均受阻时交公共 Authority owner。
- Workflow + AI Queue：共享任务身份、暂停/取消、unknown 防重放和审计；不得为了抽象而抽象。
- 两个独立用途的独立构建/权限裁剪需求尚未证明，C11/C14 不立项。
- 账号同步、遥测、远程代码分发不默认可用；先做授权/隐私/商店政策核查。

## 5. 八维评分

R2 不足以产生可信的新独立专家评分。保留 R1 历史 78.5/100 作为历史自审基线；R2 当前状态为 **NOT SCORED / NOT CLOSED**。缺少用户实测、工时账本、运行验收和独立反方评审，不能为了达到 95 而人为加分。

## 6. 已完成 / 未完成

已完成：
- R1 关键文件和市场情报读取；稳定 ID 保留。
- 对 10 个重点机会追加 `r2Assessment`，不改原评分、不改机会数量。
- 完成市场证据与商业实验方案、成本情景模型、公共能力投资门槛。
- 新增研发与分发合规审查清单。

未完成：
- 本地 Mac 工作区/浏览器的真实构建、安装和端到端测试。
- 每个复杂度样本的实际工时与维护记录抽取；当前只能给估算区间。
- 真实用户访谈、试用、留存、付费意愿与 CAC。
- Chrome/Edge 商店政策的正式逐条法律/政策审查；独立扩展最小权限包实际构建。
- 八维独立评审和 95 分验收。

## 7. 下一轮续接

执行 `OD-APP-OPPORTUNITY-FACTORY-R3`：
1. 只选择 OPP-022、OPP-024、AF-AI-PROMPT 三项做 7 天可观测用户实验，不同时开发 10 个产品。
2. 从本地 Git/Issue/PR/测试回执恢复 4 个样本真实工时：简单（Reading TOC 或 Free Copy）、中等（TabShelf/Clipper）、跨站（Web Flow）、云服务（AI Proxy/Cloud Control）。按实际记录填日志，无日志保持 null。
3. 运行最新 Chrome/Edge 构建与最小权限验证；逐方法核对 SDK/Host 授权与撤权。
4. 访谈卖家/企业买家前，先获取合法脱敏数据样本和预算拥有者。
5. 只有实验达到预注册门槛才转正式开发；否则明确停止或继续发现。


## 8. 跨研究战略对齐（2026-12-13）

新增 [STRATEGIC-ALIGNMENT-R2.zh-CN.md](STRATEGIC-ALIGNMENT-R2.zh-CN.md)，用于对齐 U1–U4、Growth Intelligence R2.4、唯一 OPP/EXP、17 条市场证据、TabDepot 与 AI Knowledge Answers 产品 owner。特别区分 U4 商业现金流优先与 U2 三项 7 天产品实验；两者是不同轨道，不相互覆盖。

数据核对补充：Market Intelligence 当前 17 条；与 134 条派生机会存在 11 个精确 ID 重合，但 App Factory JSON 目前只持久化 9 个 marketIntelligenceId，OPP-028/OPP-059 两个精确重合待补关联。canonical commercialPriorityDecision 当前列出 EXP-005/EXP-007，而实验文件若干 EXP 标记 priority=NOW 但 stage 仍 PROPOSED、所有关键 gate 未测试；R3 须先解决 owner/状态映射，不擅自修改账本或联系客户。
