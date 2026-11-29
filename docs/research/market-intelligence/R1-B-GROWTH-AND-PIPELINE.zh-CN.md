# R1-B｜增长证据与离线数据层（2026-11-29）
状态 PARTIAL / NOT_ACCEPTED。不是Top1000，也不是产品立项。先读 R1-A 的 RESEARCH-STATE 历史记录。
## 本轮新增
- [Top500公开分页](https://www.chromeextensions.org/top/)、[2](https://www.chromeextensions.org/top/2/)、[3](https://www.chromeextensions.org/top/3/)、[4](https://www.chromeextensions.org/top/4/)、[5](https://www.chromeextensions.org/top/5/) 均已访问到2026-11-28榜单；只是验证网页可见范围，没有完整500行逐ID入库或批量复制许可。
- [Chrome-Stats第2页](https://chrome-stats.com/chrome/top?page=2) 实测显示 Pro/Premium 解锁，不能当免费全量入口。[CRX Stats](https://crxstats.com/) 新候选仅采集193354/399897 listings；[Ext Watch目录](https://extwatch.com/extensions) 311646 active、375百万级；覆盖口径不同。[Crawlora公开CSV控件](https://crawlora.net/datasets/chrome-web-store) 仅网页上看到 Download CSV，未获得可下载字节/真实key。没有购买、没有绕过限制。
- 本轮新增8条同源同日人工选取事实记录，详见 growth-observations.r1b.json；非随机样本、无全球排序承诺；provider reported delta 与自算delta分离。官方缓存/第三方日期不同；同名 Ambient Light 多个ID、Claude Usage Tracker 多个ID、Codex for Chrome ChatGPT Sidebar 为第三方名称不可认定OpenAI官方。仅逐ID核对。
- 6条机会增量（2既有OPP/4待去重候选），另外增强2既有OPP证据。共15条派生交接记录（10既有OPP+5候选），不修改canonical 84条OPP及8EXP。无真实收入/搜索量/留存；评论只是个案、第三方汇总不是亲自完成分层抽样。
## 本地数据层
Python 3.11+ SQLite stdlib，暂替缺失的DuckDB。离线输入授权确认、来源/日期/locale/口径/scope/basis分区、严格ID和类型、幂等/冲突拒绝、每行来源、第三方增量与精确同源7/30/90窗口分离、规模榜、低评分候选。scope只是声明不是覆盖认证。输入原文件仍须私下保存，规范化摘要SHA不等于原始字节SHA。数据库文件不入Git；未知locale不代表实际地区一致，后续需实核。没有自动网络采集、CSV适配、DuckDB/Parquet、全量或定时任务；旧Node CLI和完整JSON Schema验证仍未执行。本轮已通过9项Python单测，CLI真实8行导入/重复导入/报告成功，规范化digest f81225de190e9a63235eff59ed51cff3581589d40d07fd3480680fa39488eaf3。缺精确基期所以所有自行计算7/30/90增长null；第三方已报告值仍保留。测试在隔离Linux环境，非用户Mac（CodexPro连接失败）。原始LFS/样本下载DNS不可达，DuckDB/pyarrow未安装。
```sh
cd docs/research/market-intelligence
python3 test-snapshot-db.py
python3 snapshot-db.py --db /tmp/opendesk-mi-r1b.sqlite ingest growth-observations.r1b.json
python3 snapshot-db.py --db /tmp/opendesk-mi-r1b.sqlite report chromeextensions.org 2026-11-28 unknown store_reported_users selected-sample provider-display-post-oct2026
```
## 反证及优先研究
高增长不能等同自然流量；dassi +180k同时评分数-17；有道+300k评分数0，需复核基数与分发来源。FullPage Capture显示用户不变但7日新增评分530、30日909；可能与评级机制/评论活动相关；排名位置不等于搜索量。Ambient 2025-11最后更新仍增长，不能自动判定废弃；其功能受原生YouTube替代。Obsidian Web Clipper 免费开源和完整本地能力是强反例，不要凭Notion差评判断市场竞争不足。Auto Refresh Plus 定时/通知已有成熟竞品，避免只换皮。AI quota官方缓存100k属特定ID，未验证当前增长、收费和准确性。
## 下一轮
最优先获取授权CSV或用户自行配置免费Crawlora API key，不在聊天或仓库保存key；单页实测过滤/分页/日期/配额/权利，然后同日Top1000及历史。在无授权数据时，可以继续用公开小样本做新需求验证，不重跑已知paywall、LFS、DNS失败。30个深度竞品要独立取样、逐评论验证、收费/权限/留存；核查原有竞品台账后再扩100条机会。正式增量周期及调度待实测。
