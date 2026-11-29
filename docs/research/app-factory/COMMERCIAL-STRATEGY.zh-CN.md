# 商业与增长

> 任务 OD-APP-OPPORTUNITY-FACTORY-R1 · 2026-11-29 · 架构基线 0a4f2c998f7a96a32c2188566fded8f029896f63；并行市场/Web Flow增量 261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd。静态审计和历史证据，未新运行浏览器、构建或发布。

继承[docs/product/browser-extension-ecosystem/README.zh-CN.md](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/docs/product/browser-extension-ecosystem/README.zh-CN.md)：A图文首次结果EXP-003、B找预算买家EXP-001、C合法CSV EXP-005。新增流量对照不覆盖旧优先级。市场协作9条：[MI evidence](https://github.com/shopable-ai/opendesk-browser/blob/261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd/docs/research/market-intelligence/opportunities.json)；OneTab 200万、Session Buddy 100万商店展示量（非MAU），Notion Web Clipper 100万展示量，其他见JSON。补充交叉证据：
- OPP-022 Obsidian免费本地剪藏、高亮、模板 https://obsidian.md/help/web-clipper
- OPP-028 Distill免费及$15/$35月付档，非收入 https://distill.io/pricing/
- OPP-005 Requestly公开HTTP调试与模拟 https://requestly.com/products/http-interceptor/
- OPP-019 Text Blaze个人Pro $2.99/月、Business $6.99/人/月（年付） https://blaze.today/plans/
- AF-MEDIA-SPEED 商店展示300万用户，非MAU https://chromewebstore.google.com/detail/video-speed-controller/nffaoalbilbmmfgbnbgppjihopabppdk
- AF-MD-LIVE 同类Markdown Viewer公开实时重载；非代表市场 https://chromewebstore.google.com/detail/markdown-viewer/ebjpbhdmamfighbdiagddohfmpodbbnd
- AF-AI-PROMPT Text Blaze邻近通用片段工具收费，不证明AI付费 https://blaze.today/plans/

免费本地→首次价值→D7复用→可选协作/批量/同步或企业流程。不强制登录，明示字段、服务端租户、退出撤下，禁止未经同意采集正文/凭据。收入情景非预测：月收入=MAU×转化×价格；贡献=收入×(1-变动费率)-固定运营（未扣初始研发/税）。USD。

|情景|MAU|转化|客单|收入|变动费率|固定运营|月贡献|
|---|---:|---:|---:|---:|---:|---:|---:|
|保守|1000|1%|4|40|25%|300|-270|
|基准|10000|2%|5|1000|20%|600|200|
|乐观|50000|4%|6|12000|20%|2000|7600|
基准盈亏MAU=7500；加2000初始研发12月摊销约9584。CAC/税/退款另算。企业单独算成交与支持成本。最小同意事件eligible_install/first_value/repeat_value/error_class/paid，测激活、D7/D30、退款、支持时间；两轮无复用/预算买家暂停，保留导出与安全更新。不得刷榜、自动营销或未授权流量变现。真实收入/CAC/MAU未知。
