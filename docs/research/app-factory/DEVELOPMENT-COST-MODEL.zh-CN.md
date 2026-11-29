# 规模化成本情景

> 任务 OD-APP-OPPORTUNITY-FACTORY-R1 · 2026-11-29 · 架构基线 0a4f2c998f7a96a32c2188566fded8f029896f63；并行市场/Web Flow增量 261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd。静态审计和历史证据，未新运行浏览器、构建或发布。

实际复杂度样本（文件/测试路径非历史工时）：
|样本|文件/测试路径|证据|
|---|---|---|
|tab-shelf|3/0|[离线预览，非SDK](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/projects/tab-shelf/REQUIREMENTS.zh-CN.md)|
|markdown-viewer|20/3|[Node11/11，双端各23临时文件PASS，原件未测](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/projects/markdown-viewer/ACCEPTANCE-R1.1.zh-CN.md)|
|page-modifier|35/13|[核心及重启PASS，保留站撤权FAIL](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/projects/page-modifier/TEST-ACCEPTANCE.zh-CN.md)|
|web-markdown-clipper|40/9|[43/43定向，开发PASS，production未闭合](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/projects/web-markdown-clipper/ACCEPTANCE-R1.11-MAC.md)|
|webflow|280/73|[跨站复杂样本，未逐项审计](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/projects/webflow/README.md)|
|ai-proxy|801/37|[权限复杂样本，未逐项审计](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/projects/ai-proxy/README.zh-CN.md)|

真实人工/AI工时、费用及维护日志缺失；不得由提交时间虚构。工程日规划先验（含需求/UI/代码/测试/发布和多语言；审核等待、运营支持另计）：
|类别|需求/UI/实现/测试/发布中位|初始范围|月维护日|
|---|---|---|---|
|简单|.5/.5/1/1/.5|2–6|.1–.4|
|中等|1/1/3/3/1|6–15|.3–1|
|跨站|2/2/8/6/2|12–35|1–3|
|云服务|3/2/12/8/3|18–50|2–5|
|高维护|3/2/12/10/3|20–60|3–8|
组合50%简单30%中等15%跨站5%云，均值8.85、范围5.5–15.25日；维护.39–1.2日/月，另加15–35%共享回归储备。不重复扣复用。高维护替代会增加成本。
|数量|初始工程日含储备|每月维护日|20日/月维护FTE|
|---:|---:|---:|---:|
|10|64–206|4.5–16.2|0.2–0.8|
|50|317–1030|22.4–81.0|1.1–4.0|
|100|633–2059|44.8–162.0|2.2–8.1|
|300|1898–6177|134.5–486.0|6.7–24.3|
不是实测或人数预测。成本=人工日费率+模型+设备+云+支持+运营。R2每类至少3真实样本记录工时、模型费、复用、重试、SHA、验收、两周维护，修正先验。
