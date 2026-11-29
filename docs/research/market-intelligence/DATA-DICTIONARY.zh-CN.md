# 字段口径 v1

实体：platform+extensionId（32 a-p），observations 主键为 sourceId+extensionId+observedDate+locale+metricDefinition（同键冲突隔离）；原始文件 SHA、来源许可、采集时刻、数据时刻、采集策略版本、样本集合、地区、分页记录分离。名称/官网/商店链接/开发者/原始分类与实际需求分类是实体字段，不按同名合并。users=商店展示用户数（可舍入，非累计安装、DAU、MAU 或独立人）；官方 [metrics](https://developer.chrome.com/docs/webstore/metrics) 说明用户统计不判断使用活动。rating 平均分与 ratingCount 评分数不同于 writtenReviewCount。updatedOn、firstSeen、publishedOn 不互换。排名记录 keyword+locale+surface+asOf+position；关键词位置不是搜索量/流量/转化。7/30/90d 同源同口径变化，无基期则 null；用户档位不变不证明无增长。公开价格、收费功能、付费客户、实际收入各自独立。permissions/hostPermissions/隐私声明仅按已核信息保存；未取得为 null，不表示无权限。所有未取得字段 null；网页缓存日期未知不冒充研究日。评级冲突原样保留，不能平均。禁止将跨扩展用户和相加解释为独立人群。完整原始数据不上公开 Git；只保存来源、校验和派生摘要与小量事实。

## R1-B 离线快照契约
growth-observations.r1b.json 为 schemaVersion 1.0.0 的手工事实样本；source/day/locale/metric/scope/basis 分区，scope=selected-sample，basis=provider-display-post-oct2026，locale未知。每条保留sourceURL；providerReportedChanges为来源提供的变化，绝不能替代本地真实基期计算的growth7/30/90。精确日期匹配且同来源/地区/口径/scope/basis才计算，基期0百分比null。rightsNote与authorizedLocalUse是操作人确认的本地研究用途声明，不是第三方许可证明。sha256为规范化入库内容摘要；原文件另留。

## R1-C CSV 转换
仅接受标准化 day,id,name,users,rating,ratingCount,sourceURL 严格列；授权元数据明确、未知数值留空转null；每日期生成JSON并附 inputFileSha256，现有数据库未持久化此字段。供应商Parquet/CSV原始字段适配待真实下载后实测。Extension Tracker发布日期与data_as_of不得混淆。
