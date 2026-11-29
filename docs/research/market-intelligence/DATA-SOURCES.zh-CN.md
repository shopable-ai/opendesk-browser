# 数据来源与路线（2026-11-29）

| 来源 | 实测/公开口径 | 更新/历史 | 成本与许可 | 当前决策 |
|---|---|---|---|---|
| [Google CWS](https://chromewebstore.google.com/) | 官方单品页面和 [Popular](https://chromewebstore.google.com/top-charts/popular)；Popular 不是用户数排序；[管理 API](https://developer.chrome.com/docs/webstore/api) 非市场查询 API | 单品更新时间，竞品全量历史不可直接得 | 免费网页；批量抓取条款待审 | 校验精确 ID、权限、评分、更新时间 |
| [Chrome-Stats](https://chrome-stats.com/chrome/raw-data) | 50+ 字段、mini CSV、评论、关键词/分类榜 | 日快照；Premium 三年 | [价格](https://chrome-stats.com/pricing) 免费 100 API/月、7 天历史；Premium 49.99 USD/月（当日促销 42.49），10000 API/日，完整导出；二次分发待确认 | 首选商业基准；免费 [CSV样本](https://static.chrome-stats.com/sample-raw-stats.csv) web 不支持 CSV，容器 DNS 失败，未取得 |
| [ChromeExtensions.org](https://www.chromeextensions.org/about/) | 声称 314153 live，263015 removed；[Top500](https://www.chromeextensions.org/top/) 读到第一分页 100 行；[69专题](https://www.chromeextensions.org/best/) | 每日；历史约3年；含7/30天和关键词 | 公共页免费；API、导出、批量许可未证实 | 人工证据筛查，不镜像原始库 |
| [Ext Watch](https://extwatch.com/developers) | 约311k live；26 endpoints，单次最多50条 | 日采；版本/权限/历史/评论 | API 149 USD/月起；[全量许可](https://extwatch.com/developers/data-licence) 4000 USD/月起，年付，重分发另约 | 不购买 |
| [ExtScope](https://www.extscope.org/) | 声称329972 extensions，18分类 | 7日榜；真实覆盖和历史待验证 | API、价格、许可未知 | 付费信号探索，不把 paid label 当收入 |
| [HexDigest](https://chrome-extensions.hexdigest.com/data/) | 341444 listing，283724 有用户数；CSV/JSONL/Parquet | 日更新声称，页面末次 11-10 | 499 USD 一次性报价；声称商业复用，合同和更新期限待核实 | 暂不购买 |
| [Crawlora](https://crawlora.net/datasets/chrome-web-store) | 461481 混合记录，356364 扩展；不能混合主题、legacy apps | 搜索、变化、7/30/90 汇总接口，逐条历史待测 | [search](https://crawlora.net/playground/datasets-chrome-extensions-search) 1 credit/返回条，最多100；免费月2000、日500；[价格](https://crawlora.net/docs/datasets/datasets-chrome-extensions-item) $9/月20000 credits；需key，使用条款和再分发待核 | 首选免费 API 实测，尚无 key/未调用 |
| [Ext Ops](https://extops.dev/extensions/methodology) | 声称385196 listings，非扩展纯集合 | 日两次，公开历史90日 | 价格、出口、许可未知 | 备选交叉验证 |
| [HughParry](https://github.com/HughParry/chrome-extension-identifier/blob/57038598d9169f911fdc3fa0cf58d1ffd199118f/data/top-600.json) | 实际读575行/603候选/18分类，7月21日 | 单次旧快照 | 项目MIT软件许可；上游店铺文本/数据再分发权未确认 | 实跑清洗，不提交全量 |
| [Crawlora AI](https://github.com/Crawlora-org/ai-browser-extensions-data/blob/4469194db8d6370e8cc2a45959be69afb9d0bb6a/data/top-extensions.csv) | 实际读15明细，另有39241关键词集合汇总，不是39241明细 | 2026-07-14 | CC BY 4.0，署名 Crawlora | AI历史证据；不把关键词集合当纯AI市场 |
| [LikoHD](https://github.com/LikoHD/chrome-extentions-list) | GitHub 返回 Mini CSV LFS 指针，原文件17637022字节；脚本仅复制本地桌面CSV；根目录无LICENSE文件 | 文件名20250105 | README声称MIT，来源和权利未核 | 未取得原文件，避免分发 |
| [bored-engineer](https://github.com/bored-engineer/chrome-extensions) | README说明2025-04-15最后完整manifest；后续主要ID | 日发现ID | 数据许可待确认 | 仅作为发现/历史技术参考 |
| [DeepKlarity](https://huggingface.co/datasets/deepklarity/top_chrome_extensions) | 声称4138行，2024-10，Apache-2.0标签；未下载 | 旧 | 上游字段含联系信息；不得写公开仓库 | 仅历史候选 |

API 自建计划：Crawlora search?item_type=extension&status=active&sort=users_desc&page_size=100&page=1。1000条理论1000 credits，免费日上限500，需至少两日；分页跨日可能排序变化，必须保存每页 asOf/total/重复/缺口；不能声称同日全球榜。单一同日优先选择授权快照 CSV。7/30/90日同源连续快照，不能把汇总 metrics 当逐条历史。所有价格均未付费；未核准自动爬取和原始数据再分发。

方案：免费网页人工+授权开放样本 → 免费API小样本验证 → 如需同日全量及历史评估 Chrome-Stats Premium；后续 DuckDB/Parquet 本地快照、增量与缓存。暂不建独立后台，保留网络错误和许可阻塞。研究论文 [Hsu et al. 2024](https://arxiv.org/abs/2406.12710) 使用历史 ChromeStats 数据说明生命周期/维护问题；[GenAI安全研究2025](https://arxiv.org/abs/2512.10029) 提醒AI扩展权限/冒名风险，不能把论文历史比例当2026现况。

## R1-B 2026-11-29 增量
ChromeExtensions.org 第2—5页可访问（11-28同日标记）；仅验证范围，不称已下载500行。Chrome-Stats [第2页](https://chrome-stats.com/chrome/top?page=2) 实际付费门，不再尝试免费翻页。CRX Stats https://crxstats.com/ 声称193354/399897条，部分覆盖，不替代主库。Crawlora公开页面有CSV按钮但未拿到字节，API key仍缺；Ext Watch商业许可表明确不允许自助计划转售或建立竞争数据集（https://extwatch.com/developers/data-licence）。见 R1-B-GROWTH-AND-PIPELINE.zh-CN.md。

## R1-C 路线更新
[Extension Tracker](https://extensiontracker.com/data/) 成为优先全量路线：每周官方文件、CC BY 4.0（须署名；第三方内容不自动授权）、11月22日固定发布306857条扩展和1117619条历史观测；清单已核、实际下载因DNS失败。ExtensionDB $9买断历史候选、PluginStats、Extension Downloader列为备选，均未购买/实际导出。详见 R1-C-OPEN-DATA-AND-HISTORY.zh-CN.md。
