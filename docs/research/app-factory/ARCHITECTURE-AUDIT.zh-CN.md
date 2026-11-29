# 真实仓库审计

> 任务 OD-APP-OPPORTUNITY-FACTORY-R1 · 2026-11-29 · 架构基线 0a4f2c998f7a96a32c2188566fded8f029896f63；并行市场/Web Flow增量 261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd。静态审计和历史证据，未新运行浏览器、构建或发布。

项目树未截断：38个目录；19个官方Sidebar Tool。目录、包、Catalog、真实验收不是同一口径。Manifest GrayDove 2.0.0、MV3、Chrome138+，all_urls/debugger/userScripts/cookies/proxy/DNR/downloads/offscreen/alarms；bookmarks/history/contextMenus/webRequest/nativeMessaging optional。不能原样复制到独立产品。[manifest.json](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/manifest.json)。脚本具build/pack/verify、app:update、build-sidebar-tool/program、官方工具和preview kit；packages仅opendesk-dev，历史Page QA工厂已移除：[docs/product/browser-extension-ecosystem/extension-factory-architecture.zh-CN.md](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/docs/product/browser-extension-ecosystem/extension-factory-architecture.zh-CN.md)。[src/sidebar-tools/recovery/account.js](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/src/sidebar-tools/recovery/account.js) current返回null，不能证明全仓无账号但通用同步未证。analytics collector默认consent:false，运营漏斗未测。

并行变更：[R12 parser](https://github.com/shopable-ai/opendesk-browser/blob/261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd/projects/webflow/src/task-intent-contract.js) 仅启用显式 returnMode:none；draft/send拒绝，不代表子对话回填已实现；测试文件变化未重跑。其他并行WebFlow及构建变化不计作本轮原生证据。

| 项目 | 文件 | 测试路径 | 预览 | 包 | 官方 | 初步证据 |
|---|---:|---:|---|---|---|---|
|adblock|29|1|有|有|是|包存在，运行待核|
|ai-benefits|23|3|有|未见|否|目录存在，实施待核|
|ai-insight|12|2|有|未见|否|目录存在，实施待核|
|ai-knowledge-answers|21|0|有|有|是|包存在，运行待核|
|ai-new-chat-window|20|4|有|有|是|包存在，运行待核|
|ai-proxy|801|37|有|有|否|包存在，运行待核|
|ai-reply-mindmap|123|58|有|未见|否|目录存在，实施待核|
|ai-scroll-navigation|54|21|有|有|否|包存在，运行待核|
|ai-send-queue|79|38|有|有|是|包存在，运行待核|
|ai-vip-share|88|33|有|有|是|包存在，运行待核|
|bookmark-manager|70|0|有|有|是|包存在，运行待核|
|browser-automation-lab|2|0|未见|未见|否|研究资料|
|browser-fingerprint|51|15|有|有|否|包存在，运行待核|
|cookie-editor|227|60|有|有|是|包存在，运行待核|
|free-copy|21|5|有|有|否|包存在，运行待核|
|job-auto-apply|15|5|有|未见|否|目录存在，实施待核|
|knowledge-inbox|11|3|有|未见|是|目录存在，实施待核|
|markdown-viewer|20|3|有|未见|否|历史双端临时文件PASS|
|markdown-workbench|7|1|未见|有|是|包存在，运行待核|
|mouse-gestures|28|10|有|有|否|包存在，运行待核|
|page-modifier|35|13|有|有|否|包/部分原生，撤权未闭合|
|prompt-shortcuts|45|6|有|有|是|包存在，运行待核|
|quick-notes-react|24|1|有|有|否|包存在，运行待核|
|quick-notes|9|1|未见|有|是|包存在，运行待核|
|reading-toc|36|5|有|有|是|包存在，运行待核|
|scrapyjs|375|91|未见|有|否|包存在，运行待核|
|slots-fairness|3|0|有|未见|否|预览资料|
|stay-focus|37|0|有|有|是|包存在，运行待核|
|subagent|86|4|未见|未见|否|目录存在，实施待核|
|tab-shelf|3|0|有|未见|否|离线预览候选|
|task-shop|15|2|未见|有|否|包存在，运行待核|
|time-review|27|1|有|未见|是|目录存在，实施待核|
|video-auto-skip|65|21|有|有|否|包存在，运行待核|
|video-downloader|39|17|未见|有|是|包存在，运行待核|
|video-speed-controller|29|7|有|有|是|历史原生，最新版未测|
|video-svip|31|7|有|有|是|包存在，运行待核|
|web-markdown-clipper|40|9|有|有|是|开发PASS，production未通过|
|webflow|280|73|有|有|是|包存在，运行待核|

测试路径不是用例/通过数，未含全部根测试。仅精读高复用消费者；E0假设/E1文件合同/E2源码/E3同候选自动化/E4同候选原生/E5发布运营。没有同版本原始证据不升级。39项目逐最新包SHA及真实验收待补。
