# R1-D 全量市场数据：执行记录及验收缺口

任务：OD-MARKET-INTELLIGENCE-R1-D；2026-11-30。状态 **PARTIAL / NOT_ACCEPTED**。起始 main da399a75db45f11f8b2ad47331f5e77eeecf719f。未新建扩展、未更改 canonical OPP register、未购服务、未修改 Mac 本地工作区。

## 1. 实际发布核查

2026-11-29 01:00:13 UTC 发布。来源：
- https://extensiontracker.com/data/
- https://data.extensiontracker.com/latest.json （网页读取到发布清单内容，未取得原始字节）
- https://data.extensiontracker.com/2026-11-29/manifest.json （固定地址，网页读取失败）
- https://data.extensiontracker.com/2026-11-29/SCHEMA.md （网页读到字段定义，未读实际 Parquet schema）
- https://data.extensiontracker.com/2026-11-29/coverage-2026-11-29.json （网页读到覆盖统计）

数据署名：Extension Tracker (https://extensiontracker.com), CC BY 4.0。允许商业使用数据事实，开发者写作文本不在数据许可范围。仅拟提交少量ID和数值、方法与执行证据；原始字节及数据库保存到仓库之外。

| 文件 | 官方期望行数 | 官方期望字节 | 官方期望 SHA-256 | 实际校验 |
| --- | ---: | ---: | --- | --- |
| extensions-2026-11-29.parquet | 312469 | 103217267 | c245e9f3bb999b7f9d0d350a47c599e4ce7a1418ed66ed3ab0f93ec33318ce01 | NOT_RUN |
| history-2026-11-29.parquet | 1223647 | 9941597 | 351573424179eed0ad0afa36981b64e4cc674d353662e1d42929582482e37bec | NOT_RUN |
| changes-2026-11-29.parquet | 707552 | 20391945 | 55b9288b3fa151ff592b8861810387c6e9fa8b28797eaf61af14e8089aad399f | NOT_RUN |
| coverage-2026-11-29.json | n/a | 1573 | 419fb0e5ab5f12651bfd080eeb2a5e1cd47accfd25188df087e32c54becab1c4 | NOT_RUN |
| SCHEMA.md | n/a | 11884 | 78c7eb5ffa3e3752fed068e8d106b7e6308030df5ad2591ff81797414a799003 | NOT_RUN |

官方统计 303351 live、8164 removed、762 unlisted、192 hidden；265261 ranked；422968 total items 包括其它类型；withdrawn=0。以上不是本轮入库结果。三份 Parquet 期望合计 133550809 字节，实际取得 0 字节、实际读取 0 行、文件 SHA-256 通过 0/3（未运行，不是校验失败）。历史最早 2026-09-26，因此该发布不具备90日基准。

## 2. 真实执行日志（摘录）

- GitHub main / 两份 RESEARCH-STATE / DATA-SOURCES / snapshot-db.py / opportunities.json / growth-intelligence/data/product-cases.csv 已读取。远程起始 SHA 与请求一致。
- CodexPro open_workspace 指定 Mac 路径：UNAVAILABLE: Error code: UNAVAILABLE; Error: McpServerError: Connection failed. 无法执行本地 git status/fetch/merge，不改变本地工作树。
- 备用 OpenDesk Desktop 状态：UNAVAILABLE: Error code: UNAVAILABLE; Error: McpServerError: MCP SSE probe returned 429 from openai.org.
- 执行容器：data.extensiontracker.com、extensiontracker.com、github.com DNS 均返回 gaierror(-3, 'Temporary failure in name resolution')。指定 Mac 路径不存在于容器。
- curl --connect-timeout 5 --max-time 10 -fLsS https://data.extensiontracker.com/latest.json -o /tmp/od-et-manifest.json：curl: (6) Could not resolve host: data.extensiontracker.com；exit=6。
- 网页读取三份 Parquet：均为 (400) Unsupported content-type: application/vnd.apache.parquet。固定 manifest URL 未能读取；latest.json 网页可读。备用文件下载 latest.json、history Parquet 均失败；没有取得二进制。
- 执行容器 DuckDB/PyArrow 不可用；python extension-tracker-r1d.py --cache /tmp/od-market-intelligence-r1d-cache --output /tmp/od-market-intelligence-r1d-output：ModuleNotFoundError: No module named 'duckdb'；exit=1。未生成任何排名或质量结果。

## 3. 本轮增量代码

- [extension-tracker-r1d.py](extension-tracker-r1d.py)：读取 latest、固定 manifest、核对条目与许可；下载三个 Parquet、coverage、schema 到仓库外；逐文件大小和SHA校验；DuckDB 读取、校验行数/字段/覆盖、按 ID/日期对分析字段去重、拒绝冲突；检查缺失/孤立历史记录；按实际观测日精确匹配独立增长窗口；复用 snapshot-db.py 作最多20个有匹配观测的扩展的 SQLite 独立计算交叉验证；输出受限排行榜及质量报告。DuckDB 与实际下载集成尚未验证。
- [test-extension-tracker-r1d.py](test-extension-tracker-r1d.py)：合成数据对共享排名 SQL 及校验、链接函数做 SQLite/标准库单元测试。
- [r1d-existing-id-map.json](r1d-existing-id-map.json)：真实读取既有 opportunities.json 及 product-cases.csv，按32字母商店 ID 取14个扩展、16条去重引用。未合并任何真实市场数据；GI相邻OPP关系仅表示既有研究引用；未确认ID的案例不按产品名推测。不是新机会账本。

## 4. 实际测试报告

在当前 Linux 执行容器运行：

```text
python test-extension-tracker-r1d.py
test_all_rankings ... ok
test_bytes ... ok
test_current_mismatch ... ok
test_exact_day ... ok
test_exact_id_mapping ... ok
test_manifest ... ok
test_zero_base ... ok
Ran 7 tests in 0.007s
OK
python -m py_compile extension-tracker-r1d.py test-extension-tracker-r1d.py
git hash-object extension-tracker-r1d.py test-extension-tracker-r1d.py
a099b0a3ff673465e195dd5c86ffac4fadef310e
28f3e4e2cc47c32843354f02ab24fc3628af29af
existing SQLite engine cross-check synthetic fixture: {'extensions': 3, 'windows': 9}
```

SQLite 交叉计算用原仓库 snapshot-db.py，Git blob cd096ca60a9441b9fb190fb08e11afc52267f9ca（容器重建文件 hash 与远程一致）。上述7个测试及额外3扩展9窗口交叉验证只覆盖合成输入；不存在真实Parquet、DuckDB SQL运行、完整市场回归或Mac验收。原R1-C 15项测试本轮未重跑。

## 5. 计算口径与输出契约

只在 provider 的 live 扩展集合排名；不是同步同日测量的全球活跃排行。data_as_of 逐条保留（大扩展每周、小扩展每月检查）；7/30/90窗口按 UTC 实际观测日相减，history 同ID同日当前用户数一致才计算，并且只用精确基期，不取最近日期，不使用 provider 汇总增长字段。缺失=null/CSV空，零基数增长百分比=null。正增长榜与负增长不混淆，百分比榜最低基数100；用户规模并列共享排名，ID作为稳定顺序。所有榜最多1000行；并列第1000名可能截断。新品：发布日期距当前观测日不超过30天，不用 first_seen 冒充首发；低分：>=100000用户、评分(0,3.5]、>=100评分数；未维护候选：>=1000用户、最后版本更新距发布日>=365日、观测不旧于31日。上述阈值为本轮研究默认值，不是用户明确指定的标准。长期未更新只是线索，不代表弃维护；用户量不代表活跃、付费或收入。真实付费意愿仍依赖独立商业验证。

计划输出（当前均不存在，只有真实验证完成才复制到 docs/research/market-intelligence/rankings/<release>/）：

- users-top1000.csv
- growth-{7,30,90}d-{absolute,percent}.csv
- new-products-30d.csv
- new-growth-{7,30,90}d.csv
- low-rating.csv
- stale-365d.csv
- market-evidence-links.csv
- quality.json（完成标记；含实际文件验证、缺失及覆盖、计数、schema、独立SQLite复核和排名行数）

90天缺少基期时只生成空表头与缺失统计（真实运行后），不能生成虚假行。实际报告暂未生成。运行前确保工作区干净或采用保留修改的安全同步，不 reset/clean/force。使用 Python 3.11+、经批准的独立 venv 安装 DuckDB 后运行：

```sh
cd /Users/shopme/Documents/workspace/opendesk-browser
python3 docs/research/market-intelligence/test-extension-tracker-r1d.py
# 已安装 duckdb 的 Python 3.11+ 环境；两个路径必须位于仓库外
python3 docs/research/market-intelligence/extension-tracker-r1d.py \
  --cache "$HOME/Library/Caches/opendesk-market-intelligence" \
  --output "$HOME/Library/Application Support/OpenDesk/market-intelligence/r1d-run"
```

运行输出目录必须不存在，避免覆盖以前的结果。若命令失败，保留真实stderr及exit code，不复制部分结果；先修复真实输入/DuckDB问题再重试。复核排名文件、分布、许可和质量，通过后只暂存轻量报告。禁止把原始文件、DB、凭证提交。后续只推进以上未完成的执行项，不重复R1-A/B/C数据源调查。

最终状态：PARTIAL / NOT_ACCEPTED。真实下载/哈希/Parquet解析/排行/市场数据关联/本地同步全部未完成；本轮可验收仅为基线、清单内容、实现、合成测试、既有ID关联。商业研发排序不得据此宣布已由全量数据验证。
