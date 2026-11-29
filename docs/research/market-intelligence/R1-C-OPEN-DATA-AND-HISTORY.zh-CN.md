# R1-C：开放全量数据源、真实历史及低评分机会（2026-11-29）

状态 PARTIAL / NOT_ACCEPTED。以数据可复现为先，不因新发现数据源宣称已获取全量。

## 1. 数据源路线变更

优先 [Extension Tracker 官方数据页](https://extensiontracker.com/data/)；数据自身许可 CC BY 4.0，商业复用须署名 “Data: Extension Tracker (extensiontracker.com), CC BY 4.0”；开发者原创描述、商标等第三方内容不自动获授权，须另行评估。使用官方文件下载，不抓取大量网页。方法和字段以发布方实际文档为准。

已核11月22日固定发布清单及覆盖：306857 extension records（298675 live、164 hidden、7339 removed、679 unlisted），1117619 history records，626028 change records。扩展 Parquet 约100.7 MB、CSV.gz约114.5 MB、历史 Parquet约9.5 MB、变化 Parquet约18 MB。每周发布，热门通常每周、其他通常每月，单条 data_as_of 不等于发布日期。历史起点2026-09-26；90日精确基期未达到。latest.json 检索缓存显示2026-10-11，不能声称11月22日是绝对最新；11月29日固定发布未核到。容器尝试真实获取失败：[Errno -3] Temporary failure in name resolution；未下载任何全量压缩文件，未核实文件SHA内容，未入库Top1000。无付费。

下一次网络可达时从官方 data 页面确认固定发布、下载manifest及其指定文件，保存原始字节SHA256并对照公布哈希、许可和覆盖统计；Parquet本地过滤 live、有效32位ID、非空users，按 users DESC/id 排序；输出Top1000及每条 data_as_of、release日期、实际地域、缺失/陈旧度、覆盖率。不把混合观测日称为同日全市场；同口径7/30/90精确历史优先，供应商窗口指标单独存储（其窗口为至少相应天数，不等于精确基期）。记录和清除重复ID；不提交大文件或第三方受限内容；CSV字段需适配，DuckDB/Parquet尚未部署。先完成真实取数，不先付费。

另发现 [ExtensionDB](https://extensiondb.store/) 单市场9美元/全市场29美元，公开数据日期2026-09-21；其后台禁止自动抓取、再分发及共享账号。非当前增长基准。[PluginStats](https://www.pluginstats.com/marketplaces/chrome/most-installed) 公开排名，授权导出未核。[Extension Downloader](https://extensiondownloader.com/raw-data-export) 登录导出，元数据最多100项/评论最多10000条；未实测下载。以上不购买。

## 2. 实际数据与运行

来源 [Copyfish 历史页](https://extensiontracker.com/extension/eenjdnjldapjajjofmldgmkjaienebbj)，Data: Extension Tracker (extensiontracker.com), CC BY 4.0（仅发布者自身数据；手工摘录9条数值，未复制描述等第三方内容）。样本文件 history-sample.r1c.csv，原始本地CSV SHA256 201f9bf2841862be406d6706cdccacf62acc80995db7a09461c14012a51eb3bb；地域未知，非原始供应商导出。11月19日600000→11月26日500000，7日显示用户变化 -100000/-16.6667%，评分数1007→1005即-2；精确30/90天基期缺失，均null；公开用户量可能舍入，不代表真实流失或活跃。10月1日显示700000。第三方增长摘要不代替独立计算。

实际运行：Python normalize-csv.py 转换9个日期JSON，SQLite入库/幂等/报告验证，CSV元数据授权显式确认，严格头字段和数字转换、输入SHA256、冲突输出拒绝、空值null；不是对未知供应商CSV自动适配。原始SHA在转换结果JSON，不在现有数据库的元数据表；后续补完整持久化。运行 6/6 新单测 + 9/9 既有回归（容器 Python）。没有运行旧Node CLI及正式机会JSON Schema validator，机会交接只核ID唯一和引用。

```sh
python3 test-normalize-csv.py
python3 test-snapshot-db.py
python3 normalize-csv.py history-sample.r1c.csv history-sample.r1c.meta.json /tmp/od-mi-r1c-normalized
# 使用 snapshot-db.py --help 的 ingest/report 命令逐个日期导入及报告
```

## 3. 真实低评分机会（非立项）

- [Search and Replace](https://www.chromeextensions.org/search-and-replace/)，ID bldchfkhmnkoimaciljpilanilmbnofo：11月28日显示6万用户/2.7星/406评分，30日用户显示0变化、评分数-2；replace词位置1为供应商观测、非搜索量。公开版本3.0.0（2026-09-21），免费、MV3；权限 activeTab/storage/notifications/scripting/sidePanel，host http及https 全站，须关注最小授权。实际打开[官方商店](https://chromewebstore.google.com/detail/search-and-replace/bldchfkhmnkoimaciljpilanilmbnofo)的三条原始评论：2026-01-12称重复表单输入省时；2026-08-19识别词但未替换；2023-12-18 WordPress编辑器兼容个案。正负并存，不能概括发生率或认定v3仍有缺陷。新增候选 MI-CAND-context-text-replace，和Page Modifier及OPP-034/059待去重。
- Copyfish：OCR任务存在，新增 MI-CAND-image-text-ocr，需求缺口和商业化尚需评论/试用；不能由下降推导机会规模。
- [CSS Peeper](https://chromewebstore.google.com/detail/css-peeper/mbnbehikldjhnfehhnaidhjhoofhpehk)：官方缓存40万用户、2.6星、477评分，提供设计属性/颜色/素材等功能；[官方价格入口](https://csspeeper.com/) 可见订阅，实际低分原因未核，暂不增加正式机会条目。

本轮2条候选、累计17条市场交接证据（10既有OPP+7待去重）；原canonical 84 OPP保持不变。严格30深度竞品仍0/30；未系统抽样评价或安装复现、真实收入、搜索量、留存未取得。

## 4. 下一阶段 R1-D 单一关键任务

优先让 Extension Tracker 官方下载在网络可达的本地环境真实完成：固定清单与SHA、实际解析Parquet、覆盖与缺失报告、Top1000及历史关联；成功后更新市场分层和需求研究。无必要先购买数据库/API。失败保留真实错误，不循环写方案，不把样本冒充全量。不启动未经验证的后台采集。
