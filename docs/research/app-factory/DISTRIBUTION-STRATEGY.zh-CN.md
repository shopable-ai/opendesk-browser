# 分发与政策专项初审

> 任务 OD-APP-OPPORTUNITY-FACTORY-R1 · 2026-11-29 · 架构基线 0a4f2c998f7a96a32c2188566fded8f029896f63；并行市场/Web Flow增量 261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd。静态审计和历史证据，未新运行浏览器、构建或发布。

官方：[Chrome quality](https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines/)、[spam FAQ](https://developer.chrome.com/docs/webstore/program-policies/spam-faq)、[MV3](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)、[Edge政策](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies)、[Edge发布](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)。单一狭窄用途，不得重复体验；Edge限制同功能同代码批量提交。MV3远程逻辑限制，隔离扩展API的iframe/sandbox和符合用途的Debugger/User Scripts有条件例外；仍需审查全部功能及用户数据。Edge如实声明远程代码。例外非审核通过。
|路线|价值|风险/决策|
|---|---|---|
|A宿主市场|长尾复用|宿主强权限、动态包、安装摩擦；公开用途专项门|
|B独立|自然搜索、单独卸载|重复体验、每产品权限维护；仅验证独立价值|
|C共享模块构建|代码测试复用|历史工厂移除；两个消费者才裁剪|
|D SaaS+扩展|企业团队付费|账号数据服务成本，买家后试点|
|E混合|研发分发解耦|推荐A验证→B/C独立用途→D商业化|
宿主all_urls/debugger/cookies/proxy逐权限说明用途，核对动态下载、固定字节、sandbox CSP、Bridge枚举、User Scripts范围、更新链与远程数据/代码分类。connect-src none不证明全链合规，商店状态未核。独立发行门：一句话用途、独立旅程、最少manifest、可审查固定代码、双端安装升级撤权卸载、隐私声明和用户确认、独立版本回滚、商店回执。禁空壳跳转、换站堆SKU，账号不能跨产品授权。发布前重核政策。
