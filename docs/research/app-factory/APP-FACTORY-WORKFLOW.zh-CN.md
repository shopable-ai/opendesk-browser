# Factory：编排原工作流

> 任务 OD-APP-OPPORTUNITY-FACTORY-R1 · 2026-11-29 · 架构基线 0a4f2c998f7a96a32c2188566fded8f029896f63；并行市场/Web Flow增量 261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd。静态审计和历史证据，未新运行浏览器、构建或发布。

唯一工程入口[.agents/workflows/extension-creation.md](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/.agents/workflows/extension-creation.md)与[.agents/skills/README.md](https://github.com/shopable-ai/opendesk-browser/blob/0a4f2c998f7a96a32c2188566fded8f029896f63/.agents/skills/README.md)，原文端到端自动化入口尚未实装。只补市场前门/运营后门，不替换F/S/A、SDK、Host、打包器或Skill。
|阶段|输入→输出|门禁|
|---|---|---|
|机会|ID证据→用户job/风险|去重|
|验证|访谈→频率预算退出门|无证据不开发|
|设计|原目标→REQUIREMENTS/F-S-A/方案|原workflow|
|预览|需求→可点击HTML/证据|原ui-preview非安装|
|编码|公开SDK→原owner增量|sidebar-tool-dev/script-authoring/trusted-feature；通用缺口先证明|
|测试打包|源码→候选SHA|--out/测试/--promote-from/--check-project|
|真实验收|固定候选→双端回执|权限升级unknown；独立owner|
|发行|合格候选→市场/商店/云|原发布Skill/政策批准|
|运营|同意事件/访谈→留存毛利支持|最少化数据|
|反馈|失败→回归/继续合并淘汰|影响闭包|
模板字段：opportunityId、原始goal、用户/触发/结果/非目标、owner、公开SDK方法权限、F/S/A、MVP风险、预览、SHA、回执、指标预算退出。复用HTML/React/Vue starter、现行目录合同、tokens/i18n/通知/Chat；不强迁旧工具。两真实消费者后才公共抽象。多Agent分市场产品/工程/安全反方/验收，读固定基线交证据；本轮无独立专家不伪称。失败分类AUTH_SCOPE/STALE_DOCUMENT/UNKNOWN_EFFECT/DATA_CONFLICT/CANDIDATE_DRIFT/POLICY_BLOCK/USER_VALUE_MISSING，记录复现、owner、修复、SHA、原始回执，复用现有错题库。
