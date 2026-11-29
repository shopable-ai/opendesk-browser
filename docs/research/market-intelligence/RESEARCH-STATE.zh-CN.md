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
