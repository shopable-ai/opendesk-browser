# 五类验证队列（非正式市场排名）

> 任务 OD-APP-OPPORTUNITY-FACTORY-R1 · 2026-11-29 · 架构基线 0a4f2c998f7a96a32c2188566fded8f029896f63；并行市场/Web Flow增量 261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd。静态审计和历史证据，未新运行浏览器、构建或发布。

缺市场完整快照、用户成本证据，以下是定性实验顺序；产品族去重，同一产品跨榜不重复研发，正式Top待分数验证。

## 流量型20

|次序|需求|ID|产品族|证据|
|---:|---|---|---|---|
|1|研究标签会话保存|OPP-024|tab-shelf|MARKET_INTELLIGENCE_JOINED|
|2|HTML5媒体倍速|AF-MEDIA-SPEED|video-speed-controller|TARGETED_REFERENCE|
|3|引用溯源网页剪藏|OPP-022|web-markdown-clipper|MARKET_INTELLIGENCE_JOINED|
|4|AI提示词快捷输入|AF-AI-PROMPT|prompt-shortcuts|TARGETED_REFERENCE|
|5|本地Markdown实时渲染|AF-MD-LIVE|markdown-viewer|TARGETED_REFERENCE|
|6|AI长对话按轮定位|AF-AI-NAV|ai-scroll-navigation|PENDING|
|7|AI长任务发送队列|AF-AI-QUEUE|ai-send-queue|PENDING|
|8|网页章节目录定位|AF-READ-TOC|reading-toc|PENDING|
|9|鼠标手势导航|AF-GESTURE|mouse-gestures|PENDING|
|10|网站专注时段限额|AF-FOCUS|stay-focus|PENDING|
|11|书签去重迁移|AF-TAB-BOOKMARK|bookmark-manager|PENDING|
|12|标准网页选区复制|AF-COPY|free-copy|PENDING|
|13|片头片尾连续播放|AF-MEDIA-SKIP|video-auto-skip|PENDING|
|14|网页无障碍阅读模式|OPP-054|reader-mode|MARKET_INTELLIGENCE_JOINED|
|15|划词词典及生词本|OPP-051|dictionary-study|HISTORICAL_REFERENCE_ONLY|
|16|Markdown编辑转换|AF-MD-WORK|markdown-workbench|PENDING|
|17|JSON/XML结构检索|AF-DEV-JSON|structured-data-viewer|PENDING|
|18|视频画中画|AF-MEDIA-PIP|media-pip|PENDING|
|19|本地网站用时回顾|AF-TIME-REVIEW|time-review|PENDING|
|20|本地网页文字替换|AF-PAGE-REPLACE|page-modifier|PENDING|

## 商业型20

|次序|需求|ID|产品族|证据|
|---:|---|---|---|---|
|1|自然语言触发固定任务|AF-WORKFLOW|webflow|PENDING|
|2|多平台指标对账|OPP-083|reconciliation-workbench|HISTORICAL_REFERENCE_ONLY|
|3|来源网页更新观察|OPP-028|web-monitor|TARGETED_REFERENCE|
|4|商品 Listing 完整性清单|OPP-015|seller-listing-qa|HISTORICAL_REFERENCE_ONLY|
|5|平台费用与毛利试算|OPP-018|seller-economics|HISTORICAL_REFERENCE_ONLY|
|6|工单与客户动作面板|OPP-037|support-workbench|HISTORICAL_REFERENCE_ONLY|
|7|CRM 页面上下文笔记|OPP-036|crm-workbench|HISTORICAL_REFERENCE_ONLY|
|8|审批与操作审计|OPP-060|enterprise-audit|HISTORICAL_REFERENCE_ONLY|
|9|Web Vitals 解释面板|OPP-076|web-performance|HISTORICAL_REFERENCE_ONLY|
|10|API 请求差异对照|OPP-005|network-qa|TARGETED_REFERENCE|
|11|AI提示词快捷输入|AF-AI-PROMPT|prompt-shortcuts|TARGETED_REFERENCE|
|12|AI长任务发送队列|AF-AI-QUEUE|ai-send-queue|PENDING|
|13|网页字段提取映射|AF-WORKFLOW-DATA|scrapyjs|PENDING|
|14|页面元标签即时审计|OPP-071|seo-inspector|HISTORICAL_REFERENCE_ONLY|
|15|提示词与输出版本比较|OPP-027|ai-prompt-eval|HISTORICAL_REFERENCE_ONLY|
|16|敏感字段发送提醒|OPP-061|sensitive-send-guard|HISTORICAL_REFERENCE_ONLY|
|17|开发站点环境标识|AF-DEV-ENV|environment-guard|PENDING|
|18|网页敏感字段遮罩|AF-TEAM-RED|privacy-screen|PENDING|
|19|引用溯源网页剪藏|OPP-022|web-markdown-clipper|MARKET_INTELLIGENCE_JOINED|
|20|知识收件箱归类|AF-KNOWLEDGE|knowledge-inbox|PENDING|

## 低成本高价值20

|次序|需求|ID|产品族|证据|
|---:|---|---|---|---|
|1|本地Markdown实时渲染|AF-MD-LIVE|markdown-viewer|TARGETED_REFERENCE|
|2|AI长对话按轮定位|AF-AI-NAV|ai-scroll-navigation|PENDING|
|3|网页章节目录定位|AF-READ-TOC|reading-toc|PENDING|
|4|JSON/XML结构检索|AF-DEV-JSON|structured-data-viewer|PENDING|
|5|AI提示词快捷输入|AF-AI-PROMPT|prompt-shortcuts|TARGETED_REFERENCE|
|6|Markdown编辑转换|AF-MD-WORK|markdown-workbench|PENDING|
|7|网页上下文临时笔记|AF-NOTES|quick-notes|PENDING|
|8|HTML5媒体倍速|AF-MEDIA-SPEED|video-speed-controller|TARGETED_REFERENCE|
|9|标准网页选区复制|AF-COPY|free-copy|PENDING|
|10|UTM 链接生成校验|OPP-030|utm-builder|HISTORICAL_REFERENCE_ONLY|
|11|研究标签会话保存|OPP-024|tab-shelf|MARKET_INTELLIGENCE_JOINED|
|12|书签去重迁移|AF-TAB-BOOKMARK|bookmark-manager|PENDING|
|13|鼠标手势导航|AF-GESTURE|mouse-gestures|PENDING|
|14|引用溯源网页剪藏|OPP-022|web-markdown-clipper|MARKET_INTELLIGENCE_JOINED|
|15|本地网页文字替换|AF-PAGE-REPLACE|page-modifier|PENDING|
|16|划词词典及生词本|OPP-051|dictionary-study|HISTORICAL_REFERENCE_ONLY|
|17|本地网站用时回顾|AF-TIME-REVIEW|time-review|PENDING|
|18|网站专注时段限额|AF-FOCUS|stay-focus|PENDING|
|19|DOM 定位器检查|OPP-001|developer-page-inspection|HISTORICAL_REFERENCE_ONLY|
|20|视频时间点笔记|AF-MEDIA-BOOKMARK|video-notes|PENDING|

## 高复用20

|次序|需求|ID|产品族|证据|
|---:|---|---|---|---|
|1|引用溯源网页剪藏|OPP-022|web-markdown-clipper|MARKET_INTELLIGENCE_JOINED|
|2|AI提示词快捷输入|AF-AI-PROMPT|prompt-shortcuts|TARGETED_REFERENCE|
|3|自然语言触发固定任务|AF-WORKFLOW|webflow|PENDING|
|4|AI长任务发送队列|AF-AI-QUEUE|ai-send-queue|PENDING|
|5|本地网页文字替换|AF-PAGE-REPLACE|page-modifier|PENDING|
|6|研究标签会话保存|OPP-024|tab-shelf|MARKET_INTELLIGENCE_JOINED|
|7|网页章节目录定位|AF-READ-TOC|reading-toc|PENDING|
|8|网页上下文临时笔记|AF-NOTES|quick-notes|PENDING|
|9|书签去重迁移|AF-TAB-BOOKMARK|bookmark-manager|PENDING|
|10|Markdown编辑转换|AF-MD-WORK|markdown-workbench|PENDING|
|11|本地Markdown实时渲染|AF-MD-LIVE|markdown-viewer|TARGETED_REFERENCE|
|12|网页字段提取映射|AF-WORKFLOW-DATA|scrapyjs|PENDING|
|13|知识收件箱归类|AF-KNOWLEDGE|knowledge-inbox|PENDING|
|14|HTML5媒体倍速|AF-MEDIA-SPEED|video-speed-controller|TARGETED_REFERENCE|
|15|片头片尾连续播放|AF-MEDIA-SKIP|video-auto-skip|PENDING|
|16|来源网页更新观察|OPP-028|web-monitor|TARGETED_REFERENCE|
|17|多平台指标对账|OPP-083|reconciliation-workbench|HISTORICAL_REFERENCE_ONLY|
|18|JSON/XML结构检索|AF-DEV-JSON|structured-data-viewer|PENDING|
|19|页面元标签即时审计|OPP-071|seo-inspector|HISTORICAL_REFERENCE_ONLY|
|20|DOM 定位器检查|OPP-001|developer-page-inspection|HISTORICAL_REFERENCE_ONLY|

## 综合30

|次序|需求|ID|产品族|证据|
|---:|---|---|---|---|
|1|引用溯源网页剪藏|OPP-022|web-markdown-clipper|MARKET_INTELLIGENCE_JOINED|
|2|研究标签会话保存|OPP-024|tab-shelf|MARKET_INTELLIGENCE_JOINED|
|3|HTML5媒体倍速|AF-MEDIA-SPEED|video-speed-controller|TARGETED_REFERENCE|
|4|本地Markdown实时渲染|AF-MD-LIVE|markdown-viewer|TARGETED_REFERENCE|
|5|AI提示词快捷输入|AF-AI-PROMPT|prompt-shortcuts|TARGETED_REFERENCE|
|6|本地网页文字替换|AF-PAGE-REPLACE|page-modifier|PENDING|
|7|自然语言触发固定任务|AF-WORKFLOW|webflow|PENDING|
|8|AI长任务发送队列|AF-AI-QUEUE|ai-send-queue|PENDING|
|9|来源网页更新观察|OPP-028|web-monitor|TARGETED_REFERENCE|
|10|多平台指标对账|OPP-083|reconciliation-workbench|HISTORICAL_REFERENCE_ONLY|
|11|AI长对话按轮定位|AF-AI-NAV|ai-scroll-navigation|PENDING|
|12|网页章节目录定位|AF-READ-TOC|reading-toc|PENDING|
|13|书签去重迁移|AF-TAB-BOOKMARK|bookmark-manager|PENDING|
|14|知识收件箱归类|AF-KNOWLEDGE|knowledge-inbox|PENDING|
|15|网页字段提取映射|AF-WORKFLOW-DATA|scrapyjs|PENDING|
|16|商品 Listing 完整性清单|OPP-015|seller-listing-qa|HISTORICAL_REFERENCE_ONLY|
|17|平台费用与毛利试算|OPP-018|seller-economics|HISTORICAL_REFERENCE_ONLY|
|18|工单与客户动作面板|OPP-037|support-workbench|HISTORICAL_REFERENCE_ONLY|
|19|CRM 页面上下文笔记|OPP-036|crm-workbench|HISTORICAL_REFERENCE_ONLY|
|20|审批与操作审计|OPP-060|enterprise-audit|HISTORICAL_REFERENCE_ONLY|
|21|片头片尾连续播放|AF-MEDIA-SKIP|video-auto-skip|PENDING|
|22|鼠标手势导航|AF-GESTURE|mouse-gestures|PENDING|
|23|网站专注时段限额|AF-FOCUS|stay-focus|PENDING|
|24|JSON/XML结构检索|AF-DEV-JSON|structured-data-viewer|PENDING|
|25|页面元标签即时审计|OPP-071|seo-inspector|HISTORICAL_REFERENCE_ONLY|
|26|Markdown编辑转换|AF-MD-WORK|markdown-workbench|PENDING|
|27|划词词典及生词本|OPP-051|dictionary-study|HISTORICAL_REFERENCE_ONLY|
|28|DOM 定位器检查|OPP-001|developer-page-inspection|HISTORICAL_REFERENCE_ONLY|
|29|开发站点环境标识|AF-DEV-ENV|environment-guard|PENDING|
|30|敏感字段发送提醒|OPP-061|sensitive-send-guard|HISTORICAL_REFERENCE_ONLY|

先验证10、不同时开工10，保持A图文/B买家/C合法CSV。其他待市场与owner确认，核心闭环后扩张。
