# TabDepot · 标签仓｜市场研究 R1

- 任务 ID：OD-TABDEPOT-MARKET-INTELLIGENCE-R1
- 研究截止：2026-12-01
- 品牌候选：TabDepot · 标签仓
- 当前项目目录：[projects/tab-depot/](../../../projects/tab-depot/README.zh-CN.md)；研究基线使用 `projects/tab-shelf/`。
- 状态：阶段性研究基线；不宣布市场研究完成
- 本轮代码变更：无，仅新增研究文档

## 核心结论

1. Chrome Web Store 至少有 66 个商店用户数达到 10,000 的标签管理条目；第三方逐项盘点称其展示数合计约 560 万。该数是跨产品安装量之和，不是独立用户、MAU、DAU 或市场份额。
2. OneTab 2.x 已有文件夹、批量选择、搜索、拖动和付费端到端加密云同步。Tabox、Tab Manager Plus、Tab Session Manager、TabXpert、Tabs Outliner 等也覆盖大量原 TabShelf 功能。
3. Chrome、Firefox、Edge、Safari 原生能力持续扩张：保存标签组、垂直标签、休眠、标签搜索、原生 AI 主题组织等正在压缩普通扩展的差异化空间。
4. “目录收纳”不是壁垒。唯一值得验证的是：能否把临时收纳做成低认知负担、保存成功后才关闭、可撤销、能准确恢复顺序/窗口/标签组的本地优先流程。
5. 建议有条件继续一个范围严格的 MVP；暂不批准 AI、账号、云同步、团队协作、知识库和复杂时间线。
6. 本轮加权评分 88.0/100，未达到 95。缺少代表性用户访谈、完整评价语料、竞品安装任务测试、Chrome 活跃数据、收入和付费转化证据。

## 十份交付物

1. [市场全景报告](01-market-landscape.zh-CN.md)
2. [全球竞品及用户规模数据表](02-competitor-database.zh-CN.md)
3. [核心竞品功能对比矩阵](03-feature-matrix.zh-CN.md)
4. [用户评价与真实痛点分析](04-user-reviews-pain-points.zh-CN.md)
5. [用户画像与使用场景](05-personas-use-cases.zh-CN.md)
6. [竞争缺口与商业机会](06-market-gaps-commercial-opportunities.zh-CN.md)
7. [TabDepot 产品定位及差异化](07-tabdepot-positioning.zh-CN.md)
8. [MVP 功能优先级与研发路线图](08-mvp-priorities-roadmap.zh-CN.md)
9. [商业模式与推广运营](09-business-model-growth.zh-CN.md)
10. [专家评分与反方审计](10-expert-score-opposition-audit.zh-CN.md)

另有：[研究状态与任务树](RESEARCH-STATE.zh-CN.md) · [来源索引](SOURCES.zh-CN.md)

## 指标口径

- Chrome Web Store：商店展示的圆整用户数，作为安装量级；不是 MAU/DAU。
- Firefox Add-ons：Mozilla API 的 average_daily_users 是平均每日用户，属于活跃使用指标，不能与 Chrome 安装数直接相加。
- Edge：商店安装数/第三方抓取数，不是 DAU。
- Safari：App Store 通常不公开下载量，评分数只是弱代理。
- 不推算竞品收入、付费用户、留存率、MAU、DAU 或市场份额。

## 仓库基线

研究时 main 基线：f92108712cb5097861d44889aca866c6cef38abd。已读 TabShelf R1.5.1 测试报告：静态检查 18/18 PASS，真实浏览器测试 NOT_TESTED。已检查的 projects/tab-shelf/ 主要包含需求、执行提示词和 HTML 交互预览，未发现正式扩展 manifest、service worker 或生产源码交付。本轮不修改业务代码、目录和项目 ID。
