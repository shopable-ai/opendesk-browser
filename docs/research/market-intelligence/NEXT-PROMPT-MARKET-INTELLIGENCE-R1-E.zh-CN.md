# GOAL：OpenDesk Market Intelligence R1-E — Extension Tracker 最新全量数据真实获取、质量审计与 Top1000 排行榜落地

**任务 ID：** `OD-MARKET-INTELLIGENCE-R1-E-DATA-INGESTION-AND-QUALITY`  
**正式仓库：** `shopable-ai/opendesk-browser`  
**唯一分支：** `main`  
**执行环境：** 本地 Codex，必须在用户正式仓库工作区执行；不要假设 ChatGPT 网页端能访问本机文件或下载二进制。  
**本轮性质：** 历史成果恢复 → 代码审计与必要修复 → 官方发布核验 → 真实数据下载 → SHA/Schema/覆盖校验 → DuckDB 分析 → Top1000 与多维排行榜 → 真实数据交叉验证 → 轻量结果回写仓库。  
**状态初始值：** PARTIAL / NOT_ACCEPTED。不能预先声称完成。

---

## 一、唯一核心目标

**把已经设计但尚未真正运行成功的 R1-D 数据流程，推进到真实、可复现的 Extension Tracker 市场数据下载、校验、DuckDB 分析和 Top1000 排行榜交付。**

本轮不是继续泛泛搜索数据源，不是重新设计整个市场情报系统，不是扩展创意生成，也不是建设仪表盘。

已知官方最新候选发布是 2026-12-13，但执行时必须动态确认当时的最新一致版本，不得硬编码旧日期。

## 二、先恢复历史事实，不要重复造方案

开始先核对当前工作区是否真的是 `shopable-ai/opendesk-browser`：
- `git remote -v`
- `git branch --show-current`
- `git rev-parse HEAD`
- `git status --short`

若工作区有未提交改动，先列明并保护；禁止 `git reset --hard`、`git clean -fd`、强制切换分支、覆盖用户文件、force push。若当前不是目标仓库，停止并说明，不要自行搜索/猜测另一个目录。

必须读取：
1. `docs/research/market-intelligence/README.md`
2. `RESEARCH-STATE.zh-CN.md`
3. `R1-D-EXECUTION.zh-CN.md`
4. `R1-E-DECISION-BASELINE.zh-CN.md`
5. `extension-tracker-r1d.py`
6. `test-extension-tracker-r1d.py`
7. `snapshot-db.py`、`test-snapshot-db.py`
8. `DATA-SOURCES.zh-CN.md`、`DATA-DICTIONARY.zh-CN.md`、`MARKET-RANKINGS.zh-CN.md`
9. `opportunities.json`、`opportunities.schema.json`
10. `growth-intelligence/README.md`（只读，确认与商业获客研究的职责边界）
11. `growth-intelligence/data/product-cases.csv`
12. `docs/product/browser-extension-ecosystem/opportunity-register.json`
13. `docs/product/browser-extension-ecosystem/commercial-experiments.json`

先形成一张“已有资产 / 已实测 / 未实测 / 当前缺口”表。R1-D 的7项测试仅为合成数据测试；此前真实 Parquet 实际取得0字节、0行入库、0次SHA验证。不得把这些测试写成全量数据验收。

## 三、数据来源与权限边界

### 主数据源：Extension Tracker

- 数据下载页：`https://extensiontracker.com/data/`
- 固定发布索引：`https://data.extensiontracker.com/index.json`
- 动态发布描述：`https://data.extensiontracker.com/latest.json`
- 固定日期 manifest：`https://data.extensiontracker.com/YYYY-MM-DD/manifest.json`
- Schema：`https://data.extensiontracker.com/YYYY-MM-DD/SCHEMA.md`
- 方法论：`https://extensiontracker.com/methodology`
- 条款：`https://extensiontracker.com/terms`

官方数据 CC BY 4.0，商业复用必须署名：
`Data: Extension Tracker (extensiontracker.com), CC BY 4.0.`

但开发者撰写的扩展名称、摘要、商标、图标等不在该数据许可范围。原始数据和私有数据库放在仓库之外；公开派生数据优先使用 extension ID、数值、日期、分类、权限事实和来源链接，不批量发布名称/描述/开发者联系信息。

### 发布版本核验必须 fail closed

网页端截至2026-12-13看到 2026-12-13 发布，文件规模：
- extensions Parquet：324,715 行，约107.8 MB；
- history Parquet：1,467,232 行，约10.9 MB；
- changes Parquet：886,805 行，约25.9 MB；
- other-items CSV.gz：112,946 行，约4.3 MB；
- coverage JSON约1.6 KB，SCHEMA约12.2 KB。

coverage 固定发布中 extension 状态 live 313,756、removed 9,766、unlisted 940、hidden 253；官网首页另显示313,753 live。此差异必须记录，以固定发布 manifest + coverage + 实际文件为准。

**已知检索缓存风险：** 网页工具对 latest.json 的一次读取仍返回 2026-11-29，而数据下载页已显示 2026-12-13。这可能只是工具缓存，不得据此断言供应商数据有错。你必须在本地：
1. 用带 `Cache-Control: no-cache`、`Pragma: no-cache` 的 HTTP 请求读取 latest.json；
2. 读取 index.json；
3. 从数据页确认最新日期；
4. 读取该日期固定 manifest；
5. 对比日期、文件名、URL、bytes、rows、SHA；
6. 记录 HTTP Date/Age/ETag/Last-Modified（若有）。
若来源仍不一致，停止下载/分析并记录响应证据，不要猜版本。

只需下载并分析 extensions/history/changes Parquet、coverage JSON、SCHEMA.md；other-items 不是扩展主榜的必需文件。若 Parquet 下载或解析确实不可用，可评估同一 release 的官方 CSV.gz，但必须重新核验对应 manifest SHA/字节/行数，不能混用不同 release。

### 辅助来源：Extmap

Extmap 免费网页可以人工查询市场、增长和关键词；不得爬取/批量下载/构建竞争数据库。Starter $9、Pro $19 仅作公开价格记录，不得购买。关键词热度使用 Edge 搜索建议代理，非 Chrome 官方搜索量；关键词用户数是包含该词的扩展用户合计，不是搜索量。收入估算有较大误差（供应商披露一半与已知收入相差超过2.4倍），只能作估算，不得写成 verified revenue。

本轮不需要再次研究其他数据源，不买任何服务，不请求/保存付费 API Key。

## 四、先审计并修正 R1-D 程序，再下载

必须逐项审查 `extension-tracker-r1d.py`，修复必要问题并增加真实可运行的测试。至少覆盖：

1. **完整 Schema：** 读取本次 release 的实际 SCHEMA；纳入 publisher_id、business_name、is_trader、manifest_version、permissions、host_permissions、optional_permissions、content_script_matches、pkg_status、esb_allowlist、google_flag、in_app_purchases、users_gained_7d/30d、rank_overall/rank_category、size、first_seen、last_seen、data_as_of、last_checked_at 等字段。注意 in_app_purchases 从2026-12-08起才读取；旧空值是 UNKNOWN，不是 false。
2. **ID 完整性：** 在投影/去重之前，按完整原始记录检查ID唯一性；相同完整行可去重并计数；同 ID 的重要字段冲突必须 fail closed，不能因 SELECT DISTINCT 投影而静默吞掉权限/发布者/收费字段差异。
3. **当前值核验：** users、rating、rating_count 分别与同 ID + data_as_of 的 history 记录核对；不要只检查 users 却将同一个 current_match 用于全部指标。
4. **增长计算分层：**
   - exact 7/30/90：只有精确基期存在才计算；
   - at-least 7/30/90：对每条扩展选择不晚于其当前 data_as_of-N 的最近有效观测，输出真实 elapsed_days，不伪装成精确N天；
   - provider-reported users_gained_7d/30d：独立保存，明确它是供应商口径。
   三类数据分开字段和榜单。基期为0时百分比为null；缺失为null。Chrome 用户数可能舍入，所有变化称“商店显示用户数变化”，不推断精确新增/流失人数。
5. **状态与范围：** 主用户榜仅对 status=live；hidden/missing/unlisted/removed/pending 单独统计。Google flags 是 Google 的标记，不是本研究安全判决。
6. **排名：** Top1000边界并列项全部保留，或输出 tie_truncated=true 和边界用户数。所有榜单保存筛选阈值和公式。
7. **输出原子性：** 先写全新临时目录，所有文件与质量检查通过后原子发布；失败保留隔离日志/部分文件，不覆盖历史成功结果，也不能因残留目录阻断安全重试。
8. **质量文件：** quality.json 同时保存 manifest期望值和实际 bytes/SHA256、行数、schema、coverage、状态分布、data_as_of新鲜度、缺失、重复、冲突、孤立历史、增长覆盖、交叉验证样本、Python/DuckDB/脚本版本和Git commit。
9. **ID关联：** 精确ID关联 Market Intelligence opportunities.json、Growth Intelligence product-cases.csv、完整 canonical opportunity-register.json 和 commercial-experiments.json。只做ID匹配，不用名称猜测；不得新增/改写 OPP/EXP。
10. **边界测试：** 零基数、用户档位不变、当前值不匹配、并列排名、缺字段、冲突ID、隐藏/下架、未来日期、缺少90天基期、失败下载/重试、已有输出目录、原子发布失败等。

不要求重写整个程序；优先修复真实缺陷，保持小改动和可追溯 diff。

## 五、真实执行流程

### P0：环境准备
- 使用本地当前仓库和 Python 3.11+。
- 若缺 DuckDB，只在仓库外创建独立 venv 并安装必要包；不得改系统 Python。
- 记录依赖版本。
- 检查磁盘空间。原始文件总量约145 MB，额外留出数据库/临时空间。
- cache 和 output 必须在仓库之外，例如用户目录下的 Cache/Application Support；路径执行前先核实。
- 不把 .venv、原始 Parquet、CSV.gz、DuckDB 数据库、API Key 或缓存提交到Git。

### P1：获取并验证固定发布
- 从已核对的 latest/index/fixed manifest 确定 release。
- 下载 extensions/history/changes Parquet、coverage、SCHEMA。
- 使用 .part 临时文件、流式SHA256、字节上限和 manifest 比对；通过后原子改名。
- 不盲目无限重试；主方式失败后最多一次合理备用方式。保留真实 stderr/exit code。
- 验证行数、列名/类型、ID、status、日期、coverage 一致性。
- 如果文件下载/哈希/Schema任一不通过，不生成排行榜。

### P2：真实 DuckDB 分析
- 实际读取 Parquet，不使用合成数据替代。
- 主榜：live extensions 按 users DESC，保留并列排名。
- 生成至少：
  1. users-top1000；
  2. growth-7d-absolute / percent（exact与at-least分开）；
  3. growth-30d-absolute / percent（exact与at-least分开）；
  4. growth-90d（基期不足则空表头+NOT_AVAILABLE统计）；
  5. new-products-30d（用 published_at，不用 first_seen 冒充首发）；
  6. new-growth；
  7. low-rating（阈值和最低评分数公开）；
  8. stale-365d（只代表长期未更新候选，不等于放弃维护）；
  9. negative-growth / declining（负向变化榜）；
  10. permissions / IAP / status signals。
- 额外生成 category concentration（top1/top3/top10 share）、publisher portfolio/unknown 统计；合计用户数必须称“扩展用户数合计”，不可称独立人数。
- permissions 是请求能力，不是恶意证据；in_app_purchases 是商店付费标记，不是实际收入。
- 检查每条记录的 data_as_of 年龄分布，报告陈旧数据占比。

### P3：独立复核
- 用确定性分层样本至少100个扩展，覆盖头部/中位/长尾、新品、低评分、增长正负、缺失和边界。
- 由独立计算路径复算增长和排名；比较结果，任何不一致必须解释或修复。
- 重新运行全部单测和真实集成测试。
- 不能以7个旧合成测试通过替代真实集成验收。

### P4：输出和回写
原始数据/数据库全部放仓库外。仓库只保存必要的轻量派生文件和证据：
- `rankings/<release>/quality.json`
- `users-top1000.csv`
- 各增长/新品/低评分/长期未更新榜
- `category-concentration.csv`
- `market-evidence-links.csv`
- `R1-E-EXECUTION-REPORT.zh-CN.md`

CSV尽量只包含 extension ID、用户数、评分、评分数、分类、版本、日期、权限等必要事实和来源链接；不批量导出开发者名称、描述、图标、联系信息或完整评论。注明 Extension Tracker CC BY 4.0 署名。

只在真实运行、质量报告完整、测试通过后更新 README、DATA-SOURCES、DATA-DICTIONARY、MARKET-RANKINGS 和 RESEARCH-STATE。所有历史状态保留，不覆盖旧 R1-D 记录。

## 六、本轮明确不做

- 不重复搜索已有数据源基础功能或重写完整商业战略。
- 不购买 Chrome-Stats、Extmap、Ext Watch 或其他付费数据服务。
- 不批量抓取 Extmap，不绕过登录、付费墙、API额度或网站限制。
- 不自动下载/批量导出评论；评论数据许可未核验前仅可做有限公开页面研究。
- 不创建新的 OPP/EXP 账本，不按扩展名称猜ID。
- 不强求本轮完成100条机会和30个深度竞品；这属于后续 R1-F。
- 不建设仪表盘、不开发新的浏览器扩展、不启动定时任务。
- 不把用户量、关键词代理、付费标记或收入估算写成活跃、搜索量、真实收入或用户付费。

## 七、专家审计与验收

执行前后分别进行多角色审查：
- 市场研究：统计范围与排行榜是否能支持市场判断；
- 数据工程：来源、哈希、Schema、去重、历史窗口和复现；
- 增长研究：增长/关键词代理是否被正确解释；
- 商业化：收费证据与估算收入是否分离；
- 浏览器扩展：权限、状态、版本和商店规则；
- 数据许可/隐私：CC BY、第三方名称/文本、评论与个人信息；
- 反方审计：缓存、缺失、幸存者偏差、品牌导流、企业部署、舍入和排名并列。

采用100分制，分项分数取算术平均。分数必须由实际证据支持，不能为了达到95分而抬分。关键数据完整性、许可、来源、真实运行任一阻断则 NOT_ACCEPTED，无论平均分多少。

## 八、最终交付必须回答

1. 本次使用的确切 release 日期是什么？为何确认它是最新一致版本？
2. 实际下载了哪些文件？每个文件实际字节、SHA256、行数、Schema是否通过？
3. 实际入库多少扩展、历史和变更记录？状态分布和缺失率如何？
4. 生成了哪些真实排行榜？Top1000有多少条？并列边界如何处理？
5. 7/30/90 exact、at-least、provider-reported 各有多少有效记录？哪些仍不可用？
6. 独立复核多少条？差异和修复是什么？
7. 哪些已有 OPP/EXP 通过精确 ID 获得新证据？不新增第二账本。
8. 实际修改/新增了哪些文件？commit SHA 和测试证据是什么？
9. 哪些事项仍阻塞？下一阶段 R1-F 最值得做什么？

**最终状态只能是 ACCEPTED 或 PARTIAL / NOT_ACCEPTED。** 如果网络、许可、依赖或环境阻塞，停止在真实边界，记录准确错误，不虚构数据、不把计划写成完成。
