# 市场分析（R1 第一阶段，2026-11-29）

实际处理575历史候选（119个≥100万、359个≥10万、481个≥1万；用户最少152；18分类），15条AI历史明细。来源范围偏向分类推荐；对照11月28日公开榜，早期分类样本遗漏 McAfee/Google Drive Launcher 等大体量项目；因此不能外推全市场排名。详见 sample-summary.json。ChromeExtensions.org 11月28日称前10合计963M、占用户数合计32%，这里是重复计数的 listing reach，不是人数或流量。该站说明 rating 口径在2026年10月变化，Session Buddy 同名同ID不同时间/地区页面3.3 vs4.7；OneTab 3.8 vs4.4，不能判为真实差评恶化，需同地区同源追踪。Crawlora 市场页面的文字称3个百万产品而表格349，内部不一致需独立核验。

## 20 个真实搜索专题的第一轮需求地图（非深度研究、非搜索量）

来源 [专题榜](https://www.chromeextensions.org/best/)（2026-11-28；商店查询返回的产品集合，存在重叠）。以下仅列主题和任务，不复制专题全量数据：全页截图、屏幕录制、音量增强、网页暗色、视频速度、画中画、图像保存、合法视频保存、自动刷新、网页结构化导出、文本转语音、语音转文字、颜色提取、JSON格式化、二维码、网页翻译、网页高亮、书签管理、Cookie授权调试、网页自动化。另优先对比标签会话、AI对话管理。需求的市场存在性有公开产品/专题，具体痛点、频次、可维护成本和付费证据未逐项建立。标签管理另见 [66产品竞品研究](https://taboverview.com/compare/chrome-tab-manager-report-2026)，作者是竞争方，11月8日称66个≥1万、32个一年未更新；不能直接据此立项。

优先调查（非立项排序）：截图/网页摘录/标签会话/文本模板/授权表格导出。音量控制和暗色是获客候选；免费强竞品和浏览器原生替代是反证。购物历史价存在付费/联盟生态但数据成本及合规比简单UI更重要。AI扩展存在高增长信号，权限与品牌导流需要扣除；Claude 11月28日24M、30日+4M、评级3.6，来源 [第三方详情](https://www.chromeextensions.org/claude/)；品牌产品不等于独立工具自然增长。AI评论汇总为平台模型生成，需逐条核查。

前一轮已有84 OPP、8 EXP、24领域和22家价目历史证据，详见 ../../product/browser-extension-ecosystem/README.zh-CN.md 与 competitor-research.zh-CN.md；不重复建产品台账或把旧验证计划升级为已验证。当前交接只增量9条证据，未满足100/30目标。

## R1-B 增长信号
同源11-28：Ambient light for YouTube 2M/30d+1M；有道400k/+300k；Ace300k/+200k；dassi200k/+180k。评分变化与用户档位变化分开；FullPage Capture 用户200k不变但30d +909 ratings；Auto Refresh Plus 1M不变但+714 ratings。以上8选定样本非全市场，详见 growth-observations.r1b.json。机会方向：视频轻量增强、用量透明、跨AI比较、网页翻译、长截图、网页变化提醒、受控自动化；不是立项。Obsidian 1M用户且免费开源，本地Markdown和模板是剪藏强反例。见 R1-B-GROWTH-AND-PIPELINE.zh-CN.md。

## R1-C 真实历史
Copyfish 2026-11-19 60万→11-26 50万；7日显示用户-10万/-16.67%，评分数-2；30/90精确基期均null。数据舍入及地域未知，不代表流失。新发现免费授权全量周发布但未下载，Top1000仍未获得。详见 R1-C-OPEN-DATA-AND-HISTORY.zh-CN.md。
