# R1-E 最新决策与接续状态 — 2026-12-13

**状态：** PLAN_READY / EXECUTION_NOT_RUN / PARTIAL / NOT_ACCEPTED。  
**下一入口：** [R1-E 决策基线](R1-E-DECISION-BASELINE.zh-CN.md) → [R1-E 本地 Codex 执行提示词](NEXT-PROMPT-MARKET-INTELLIGENCE-R1-E.zh-CN.md)。

- 本轮重新核对仓库 main：R1-D 脚本和7项合成测试已存在；真实 Parquet 下载、SHA校验、DuckDB解析、全量排行榜仍未完成。
- Extension Tracker 官网数据页已更新至2026-12-13：extensions 324,715行、history 1,467,232行、changes 886,805行；固定 coverage 的 live 313,756。首页另显示313,753，需以固定发布文件核对。
- 2026-12-13 release 仍只是网页上可见的发布候选；本轮未取得 Parquet 字节，未运行 DuckDB，未生成新排行榜。
- 历史从2026-09-26开始，截至12-13只有78天；90天基期不可用。
- 新增 Extmap 作为关键词/商业化辅助研究源：Free网页可人工使用；关键词是Edge建议代理而非Chrome搜索量；收入估算偏差大；条款禁止未经许可批量抓取/再分发/建设竞争数据库；不购买、不爬取。
- R1-D 程序需按决策基线修订：缓存版本一致性、完整行冲突检测、增长口径分层、字段扩展、current metric分开核对、并列边界、原子输出、canonical OPP映射、实际文件SHA写入quality。
- R1-E 唯一目标是本地真实下载、校验、入库和生成Top1000/多维榜；100机会、30深度竞品转为后续R1-F，不在本轮凑数。
- 本轮未新增/修改 canonical OPP/EXP，未购买服务，未启动自动采集，未修改浏览器扩展。
- 本轮不声称通过执行验收；必须由本地 Codex 按提示词运行。原 R1-D / R1-C / R1-B / R1-A 历史状态保留在下文。

---

# R1-D 最新执行状态 — 2026-11-30

PARTIAL / NOT_ACCEPTED。先读 [R1-D 执行记录](R1-D-EXECUTION.zh-CN.md)。官方 2026-11-29 latest、schema、coverage 网页内容已核；CodexPro/备用本机连接失败、容器 DNS 失败、DuckDB 未安装，3 个 Parquet 实际取得 0 字节，0/3 SHA 实际校验，0 行入库、无真实排行榜。已新增校验/计算/导出程序和7项合成测试（7/7），原 SQLite 引擎合成3扩展9窗口交叉验证通过；14个现有商店ID/16条现有OPP/GI引用索引已生成，未关联全量数据。下一步在网络可达环境安全同步并实际执行脚本；原始大文件和数据库不进Git。90日基期不足。未验收，不重复来源基础调查。

---

# Research State — 2026-11-29 / R1-C
状态 PARTIAL / NOT_ACCEPTED。先读 [R1-C 实证、开放数据和测试](R1-C-OPEN-DATA-AND-HISTORY.zh-CN.md)。R1原始目标不变。
- 新主路线 Extension Tracker CC BY 4.0，11月22日固定发布306857扩展/1117619历史/626028变化，已查清单和许可；DNS失败未下载全量、未取得Top1000。未购买服务。
- 新增9条 Copyfish 同ID带日期真实数值并实际转换、入库、计算7天变化；30/90基期null。6/6新增+9/9回归通过；仅标准化CSV，不是供应商原始字段适配。完整SHA验证、DuckDB及正式JSON Schema尚未完成。
- 17/100交接机会（10既有+7待去重）；新增2候选，3条原始评论已核；30深度竞品严格0/30、无真实收入/搜索量/留存。不得把供应商规模当已入库。
- R1-D 唯一首要任务：在网络可达环境获取固定发布manifest及真实Parquet文件、核SHA与许可，解析真实Top1000及历史；以实际结果更新覆盖/机会。未启用采集调度。不再重复已完成数据源基础调查。

## R1-B 历史状态
# Research State — 2026-11-29 / R1-B
状态 PARTIAL / NOT_ACCEPTED。R1原目标不变，先读 [R1-B完整增量与测试](R1-B-GROWTH-AND-PIPELINE.zh-CN.md)，然后查旧R1-A历史。
## 当前累计实际结果
- 575历史候选及15历史AI明细已实际读取和统计（R1-A），10个选择性产品观测；R1-B另取得8条同源同日选样实际入库、3个官方缓存竞品线索。不能相加冒充当前市场排名。
- Top500五页已验证网页范围，未完整导入；Top1000未取得。20需求领域初筛；机会交接15/100（10既有OPP证据+5待去重候选）；30深度竞品0/30严格完成，另做了多品初核，评论抽样尚不合格。没有搜索量、真实付费、收入或留存。
- 新增SQLite离线入库/报告程序，9/9单测，真实8行CLI导入、重放幂等、报告正确，第三方报告值和精确基期分离。DuckDB/Parquet、自动化采集、旧Node CLI完整验证、JSON Schema正式校验未完成。本轮无付费、无本地Mac访问、无后台运行。原数据库未上传，用户Mac CodexPro连接失败。
- 本轮研究自评（非独立真人评审）：市场84、数据工程83、增长73、商业化71、竞争情报75、扩展78、反方审计87；平均78.71/100；不达95。
## R1-C 首要工作
1. 先验证许可与用户自行配置的免费API key，或者合法CSV原文件；不要在聊天或Git写key。单页实测后按日期及覆盖获取完整当前Top1000；免费日配额跨日需隔离，不能冒充同日。若不能取得，继续增量小样本，不重复paywall/LFS/DNS错误。
2. 将授权原始输入转标准快照；安装DuckDB/Parquet前先验证真实CSV字段、转换、缺失及权限。当前SQLite可重放，报告范围与输入一致。补原始字节SHA、正式schema validator、CSV适配、精确基期、同源地区一致性、失败恢复及全量测试。
3. 以84条canonical OPP和现有历史22家价格、8 EXP为基准；15条交接不是新账本。逐条取独立评论和官网、价格、权限、关键词/搜索量证据，扩到100条且30个深度竞品。优先新增长方向，不重复R1-A/B数据源基础调查。无需SDK审计和正式扩展开发。
4. 合法数据来源稳定后实施采集调度（日/周），目前未启用。
## R1-A 历史（旧状态）
# Research State — 2026-11-29 / R1-A

状态：PARTIAL / NOT_ACCEPTED，研究目标未关闭。已检查 GitHub main 的 docs/product/browser-extension-ecosystem（84条 canonical OPP、8 EXP、24领域、历史22家价格证据），原 docs/research 不存在；新目录为外部证据层。不变更现有产品/SDK。

## 本轮事实、验收
- 多轮检索：数据商/开放数据库 → GitHub真实文件 → 官方商店和计数口径 → 代表竞品与个案 → API成本/反证。未做30深度竞品完整评论抽样。
- 575条（2026-07-21）已读并在 JS 运行真实去重、计数、排序，575有效唯一 ID，评分数缺3，18分类，119≥百万。15条（2026-07-14）AI CSV已读，非39k明细。实际输入见 sample-summary.json 的固定提交和blob；本仓库仅派生统计。代码纯函数与实际运行一致，额外 Node CLI 包装尚未在本地 Node 进程独立执行，正式JSON Schema验证未执行（仅实际断言）。
- 当前Top1000：0条完整同日全市场排序数据。已读取第三方公开榜第一分页100行、10个选择性观测；不能与575相加当作唯一当前TopN。20主题初筛，不是20深度市场；9证据交接（8旧OPP+1候选），30深度竞品0/30完成，10个初核，两个公开付费价格明确；无真实收入、搜索量、活跃用户。
- 阻塞：CSV web 不支持 text/csv；运行容器 DNS 无外网；Git LFS原件未取得；Crawlora缺API key/授权未核；付费服务未购买；数据许可/自动化条款未完全核查。评分计算变化与地区缓存冲突、Crawlora文字与表格冲突、分类发现偏差是反方审计发现。
- 自评（非独立真人专家）：市场80、数据工程79、增长65、商业化70、竞争情报70、扩展75、反方审计84；平均74.71/100，未达95，不能通过。

## R1-B 接续优先任务（避免重复）
1. 先读本状态及 sample-summary.json 和 canonical register；不重新调研已有数据源基础功能。获得用户自行申请免费 Crawlora key/授权，或者合法 Chrome-Stats CSV；验证单页20行、类型过滤、排序/空值、日配额、权限、数据时间/许可；明确同日一致性再取得Top1000，跨日标记偏差。可用已获许可的本地文件作为输入。
2. 本地重放：下载固定提交 [HughParry样本](https://github.com/HughParry/chrome-extension-identifier/blob/57038598d9169f911fdc3fa0cf58d1ffd199118f/data/top-600.json)，在许可允许的私有目录保存，执行 node analyze-snapshot.mjs INPUT SUMMARY [PRIVATE_RANK]；核blob 8f54fe5d615572331b3c7ecd38f877dfe6623425；正式测试 CLI 和 schema。不要把原始文件或私人数据加Git。按本字典将快照以 Parquet/DuckDB 按 source/date 分区。
3. 逐日/周快照与同口径7/30/90指标；缺数据保留null。先验证来源，再扩到100机会；现有84 OPP只能补证据，待核独立需求由原账本分配；逐一核竞品价格/评论/搜索位与用户任务。对重点领域30深度竞品使用分层评论抽样和至少一个官方功能/价格证据。
4. 每周核采集完整性和变化，每月更新市场机会映射、每季度复审收费/维护/政策；无日程或后台任务已启用。不得隐式消费付费额度、复制受限数据库、指纹探测用户浏览器或把品牌安装数当自然获客。


## 2026-12-08 · Growth Intelligence 商业主线入口

- 商业变现主线已集中在子目录 `growth-intelligence/`，请优先读其 [README](growth-intelligence/README.md) 和 [R2.4 商业目标导航](growth-intelligence/COMMERCIAL-NORTH-STAR-AND-NEXT-EXECUTION-R2.4.zh-CN.md)。
- 本目录原有 R1-A/R1-B/R1-C/R1-D 状态主要是浏览器扩展市场数据集、Parquet、Top1000 和数据源校验任务；这些不是 U4 首单销售的前置条件。
- 新增本目录总入口 [README.md](README.md)，区分市场数据工程任务与 Growth Intelligence 商业获客任务，避免后续对话误入旧任务。


## 2026-12-08｜Commercial Ecosystem R2.2-A：E03 用户需求与价值发现

**状态：** 专业研究框架已建立；项目级市场验证未完成。  
**成果：** [COMMERCIAL-ECOSYSTEM-E03-USER-NEED-VALUE-DISCOVERY-R2.2-A.zh-CN.md](./COMMERCIAL-ECOSYSTEM-E03-USER-NEED-VALUE-DISCOVERY-R2.2-A.zh-CN.md)。  
**Owner：** 九个 L2 均指定唯一主 Owner；E03.03/E03.05 辅助领域不再作为第二 Owner；E03.06 归商业模式 U10，营销 D09 负责测量方法。  
**VizTell 回写：** MKT-PB-002 至 MKT-PB-005 深化；新增 MKT-PB-007；扩展商业模式 U10；新增社会运行规则的信任/隐私/控制研究。  
**未完成：** 真实 OpenDesk 用户样本、项目级实际付款/续费证据、正式 SOP Benchmark。未修改 OPP/EXP。


## 2026-12-08｜User Lifecycle Commerce & Automation Network R2.2：商业模式与免费资源网络

**状态：** 商业模式框架已写入 main 并读回；真实市场和单位经济验证未完成。

**正式文档：** [USER-LIFECYCLE-COMMERCE-NETWORK-R2.2.zh-CN.md](./USER-LIFECYCLE-COMMERCE-NETWORK-R2.2.zh-CN.md)

**本轮新增：**
- 以 CEO/投资人视角，将商业模式和收入来源放在文档最前面。
- 扩展十二个业务方向：会员权益与充值、软件/AI/API 分销、商品生命周期、广告与流量分发、免费任务与奖励经济、CreatorOps、云端自动化托管、定制开发与企业服务、应用市场、服务撮合、资源网络、学生/开发者身份权益。
- 补充免费扩展、Web、Mobile、Desktop、脚本和任务奖励等获客与资源交换模式。
- 单独明确视频会员、官方家庭/多人套餐、授权充值和礼品卡；未经授权的账号共享和凭证转售不作为正常业务。
- 保留点赞、粉丝、评论和发帖自动化的市场需求，但将虚假互动与真实 CreatorOps 服务分开。
- 补充设备、网络、带宽和分布式测试资源的商业可能性；移动代理池列为高风险、待法律与运营商合同核查，不作为默认路线。
- 补充学生优惠和开发者权益聚合；Claude 相关业务只考虑官方合作、正式转售、API 集成和企业服务，不做虚假身份、代做 KYC 或地区限制规避。
- 更新 Chrome Web Store、YouTube、Anthropic 和 GitHub Education 的官方政策/权益来源链接。

**架构关系：**
- R2.2 补充商业模式，不替代 R2.1 已建立的六阶段架构。
- 继续沿用 U1–U4，不新增第五大产品宇宙。
- 不修改 OPP/EXP 唯一账本，不重新设计云控内部架构，不授权工程开发。

**未完成：**
- 会员和软件分销的真实授权供应商、地区、价格、佣金、结算和售后核验。
- 免费任务的广告主付款、用户奖励、反作弊和贡献毛利验证。
- CreatorOps 与云端自动化的真实付费客户和交付成本。
- 浏览器扩展、Web、Mobile、Desktop 的真实 CAC、激活率和生命周期数据。
- 分布式设备/网络资源服务的法律、运营商合同、用户补偿和滥用治理。
- 学生权益合作、真实资格验证和供应商结算。


## 2026-12-08｜User Lifecycle Commerce R2.3：整体商业模式、利润池与单位经济模型

**状态：** 整体商业经营模型已建立并写入 main；情景模型已计算；真实市场和单位经济验证未完成。

**正式主文档：** [USER-LIFECYCLE-COMMERCE-NETWORK-R2.3-INTEGRATED-BUSINESS-MODEL.zh-CN.md](./USER-LIFECYCLE-COMMERCE-NETWORK-R2.3-INTEGRATED-BUSINESS-MODEL.zh-CN.md)

**R2.3 与前序版本的关系：**
- R2.1 继续作为用户需求理解、决策授权、自动化履约和结果反馈的六阶段业务主干。
- R2.2 继续作为十二类商业机会、会员权益、免费任务、CreatorOps、资源网络和身份权益的明细资产。
- R2.3 是 CEO/投资人优先阅读的整合主文档，负责整体经营架构、四个利润引擎、利润池、单位经济、战略优先级和 OPP/EXP 映射。
- 不新增第五大产品宇宙，不修改 U1–U4，不修改 OPP/EXP 唯一账本，不重新设计云控内部架构。

**本轮完成：**
- 将十二类业务归并为四个利润引擎：交易利润、流量利润、订阅利润、服务利润。
- 将五层经营架构映射到既有六阶段商业闭环。
- 明确获客和需求发现通常是成本中心，主要利润池位于交易、订阅、履约和生命周期复购。
- 建立交易佣金、会员分销、自动化订阅、有效线索、任务奖励、企业服务的单笔贡献模型。
- 建立每 1,000 名安装用户、12 个月的保守/基准/乐观三种情景。
- 基准情景假设：平台收入 ¥5,430，可变成本 ¥1,538，贡献毛利 ¥3,892；每安装用户贡献毛利 ¥3.89。以上均为模型假设，不是实际业绩。
- 在 CAC ¥1 和 ¥7 两种假设下测算获客后贡献余额，并明确固定费用尚未扣除。
- 对 ¥200/安装用户生命周期贡献毛利目标进行数量级差距分析；当前基准和乐观情景均未达到该目标。
- 将企业定制项目独立计算，避免把少数 B2B 大单混入普通消费者 cohort。
- 映射既有 EXP-001、003、005、007 等实验入口；未修改机会和实验账本。

**公开参考来源：**
- Amazon Associates 官方佣金表：具体商品类别佣金不同，部分为 0%。
- Google AdSense 官方收入分成：发布者收入不等于广告主总支出。
- High Alpha 2025 SaaS Benchmark：早期 SaaS 软件毛利率中位数约 74%（ARR < US$1M）。
- Benchmarkit 2024 B2B SaaS Benchmark：专业服务毛利率参考约 20%–35%。
- 这些是外部行业参考，不是 OpenDesk 的实际利润率。

**关键未完成：**
- 获取真实会员供应商报价、授权合同、佣金和结算数据。
- 取得真实商品订单、退款和有效联盟佣金。
- 取得自动化订阅的真实付费、续费、AI/云成本和客服成本。
- 取得任务经济的真实广告主付款、用户奖励、欺诈和验证成本。
- 取得真实 CAC、激活、留存和 cohort 数据。
- 对 1,000 用户情景模型进行敏感性分析和独立复核。
- 将所有示例假设替换为真实 OpenDesk 数据后，才能判断 ¥200 LTV 目标是否可行。

**状态纪律：** R2.3 是已完成的战略模型草案，不是已验证商业计划；不宣称示例利润已实现，不因模型数字自动创建产品或工程任务。


## 2026-12-09｜User Lifecycle Commerce R2.3-R1.1：原始六阶段商业模型校准

**正式主文档：** [USER-LIFECYCLE-COMMERCE-NETWORK-R2.3-INTEGRATED-BUSINESS-MODEL.zh-CN.md](./USER-LIFECYCLE-COMMERCE-NETWORK-R2.3-INTEGRATED-BUSINESS-MODEL.zh-CN.md)

**状态：** MODEL_REINTEGRATED / PUBLIC_CASES_VERIFIED / OPEN_DESK_UNIT_ECONOMICS_NOT_VALIDATED。

**本轮整合：**
- 恢复原始商业经营六阶段为唯一主框架：用户获取、需求发现、供需匹配、价值创造、交易与履约、收益与生命周期延续。
- 保留 R2.1 六阶段为用户服务与执行视角，明确一对多映射及共享事实边界，不创建平行商业数据库。
- 重写 CEO 结论、七类用户完整生命周期案例、十类收入机会映射、单笔利润公式、CAC/LTV/回本周期与 12/24/36 月 cohort 定义。
- 加入多边市场冷启动顺序：单一需求、人工供给、付费试点、真实履约、重复需求产品化、再扩大市场。
- 补充 Vinted、Upwork、Amazon Associates、Google AdSense、Digital Turbine/Fyber、Awin、Shopify App Store、GitHub Education 等公开商业机制案例。
- 继续沿用 U1–U4；不修改 OPP/EXP 唯一账本，不进入工程开发，不重新设计云控内部架构。
- 将原 R2.3 中未经 OpenDesk 实证校准的 1,000 用户情景参数降级为历史假设，不再把 ¥3.89/安装或 ¥24.45/安装作为经营基准。

**关键未验证：**
- OpenDesk 各渠道安装/激活/商业活跃 CAC、真实交易/佣金/订阅/项目回款、退款、AI/云/客服成本、续费留存和 cohort LTV 均为 UNKNOWN。
- ¥1 CAC 与 ¥200 生命周期价值仍是研究目标；¥200 的收入、贡献毛利、扣 CAC 后贡献或用户净利益口径尚需经营决策明确。
- 全球案例只证明外部商业机制存在，不证明 OpenDesk 拥有相同市场份额、佣金、流量或利润。

**治理：** OPP/EXP 文件未修改；U1–U4 未修改；无工程开发或新产品立项授权。


## 2026-12-09｜User Lifecycle Commerce R2.3-R1.1：总框架前置与需求发现校准

**正式主文档：** [USER-LIFECYCLE-COMMERCE-NETWORK-R2.3-INTEGRATED-BUSINESS-MODEL.zh-CN.md](./USER-LIFECYCLE-COMMERCE-NETWORK-R2.3-INTEGRATED-BUSINESS-MODEL.zh-CN.md)

**本轮修订：**
- 将“用户生命周期商业闭环”前置到文档最顶部，先展示六阶段主框架、循环关系、三类收入引擎和关键边界，再进入详细研究。
- 将第二阶段明确为“用户生命周期与需求发现”，固定六个观察维度：用户角色、用户关系生命周期、当前场景、用户意图、消费/任务阶段、潜在与后续需求。
- 明确用户关系生命周期与某次商品/服务的消费阶段是不同维度，不能混为一个阶段字段。
- 校准普通信息展示、广告、优惠、导购点击与 Agent 代理执行的边界：用户自主查看/点击/跳转/购买不需要被描述为每次都要授予 Agent 执行授权；读取受限数据、个性化处理、跨站处理和代理执行仍须按适用权限、告知、选择、同意及法律/平台政策分别处理。
- 将流量广告、商品交易、产品服务作为三类收入引擎分类，不另建商业阶段。
- 保留 R2.1 执行视角、R2.2 商业机会明细、U1–U4 和 OPP/EXP 唯一账本边界。

**状态：** FRAMEWORK_REPOSITIONED / DISCOVERY_DIMENSIONS_DEFINED / OPEN_DESK_UNIT_ECONOMICS_NOT_VALIDATED。此修订是商业框架与概念边界校准，不代表实际收入或转化已经验证。
