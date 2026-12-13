# R1-E 决策与代码审计摘要（2026-12-13）

## 当前结论
1. 项目方向正确，但必须把“市场数据事实”“市场机会判断”“商业验证”分层，避免将数据收集当商业目标。
2. Extension Tracker 是目前最合适的免费主数据集；Extmap是辅助研究工具，不可批量抓取/再分发。Chrome Web Store用于官方核验；评论另找合规样本。
3. R1-D已有代码和7项合成测试，不等于数据管道已运行。2026-12-13数据集仍未下载，Top1000仍未生成。
4. 先完成真实数据入库/质量验收，再进行R1-F的30个深度竞品与机会研究；不要在R1-E凑100条机会。
5. Growth Intelligence是客户/采购/销售/收入线，不是Market Intelligence的数据工程前置条件。若目标是第一笔客户收入，另走GI R2.4/R2.5。
6. OPP/EXP唯一账本继续沿用，不创建第二账本。

## 本轮最新证据
- Extension Tracker 2026-12-13 release候选：324,715扩展记录、1,467,232历史、886,805变更；coverage live313,756，官网首页313,753，3条差异待固定发布文件核对。
- 历史起点2026-09-26，到12-13共78天；90天历史未成熟。
- Copyfish历史页 [ID eenjdnjldapjajjofmldgmkjaienebbj](https://extensiontracker.com/extension/eenjdnjldapjajjofmldgmkjaienebbj) 的R1-C样本最后一条是11-26，已经过时。最新网页检索显示11-26/12-03/12-11的显示用户数均为500,000，12-11评分数1007；7天显示无变化，30天仍显示-100,000。网页不同缓存可能返回不同 last_checked，因此这是单品历史示例，不替代固定release文件。listing last updated 30 Sep 2026与tracker last checked 11 Dec 2026是不同概念。
- Extmap Free可人工查看市场；收入估算误差和关键词代理限制见 DATA-SOURCES。

## R1-D程序必须修订的点
- latest/index/data page/fixed manifest缓存版本冲突；
- 完整原始行重复/冲突检测；
- users/rating/rating_count分别匹配历史；
- exact / at-least / provider-reported增长分开；
- 增加2026-12-08新增的IAP及发布者、权限、Manifest等字段；
- 并列Top1000边界；
- 输出原子发布；
- canonical OPP/EXP全量精确ID映射；
- quality.json记录实际文件hash/bytes/row count/schema/versions；
- 分层交叉验证不少于100条并覆盖边界。
详见 R1-E 决策基线和执行提示词。

## R1-E 单一任务
在本地Codex真实网络环境下载并校验最新一致的Extension Tracker发布，建立私有DuckDB并生成Top1000/多维排行榜；公开仓库只存轻量、权利合规的派生结果。若网络或版本校验失败则停在PARTIAL，不能声称完成。

## 明确未做
本轮没有下载任何Parquet、没有安装DuckDB、没有运行真实数据管道、没有购买Extmap/Chrome-Stats、没有新增/修改OPP/EXP、没有启动定时任务。
