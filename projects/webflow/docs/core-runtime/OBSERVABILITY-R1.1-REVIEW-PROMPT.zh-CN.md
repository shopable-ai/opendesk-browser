# GOAL：GreyDove / OpenDesk Browser — Web Flow Observability & Diagnostics R1.1 独立审计与方案收敛

任务 ID：OD-WEBFLOW-OBSERVABILITY-R1.1-DESIGN-CLOSURE

仓库：https://github.com/shopable-ai/opendesk-browser  
唯一分支：main  
唯一业务 owner：projects/webflow/  
目标：在现有 R1 核心运行体系设计上完成独立反方审计、补齐缺口，使“Workflow 运行可观测性、事件诊断系统与关键 UI 测试体系”达到可审查、可实施、可验收的设计质量 ≥95/100。

## 一、用户真正要解决的问题

用户在 ChatGPT 网页发送请求后，期待固定格式的助手回复触发 GreyDove 的 Web Flow。当前故障难以定位，因为无法清楚区分：

- 扩展是否已安装、核心应用是否注册、Service Worker 是否完成必要初始化；
- ChatGPT 目标页是否被正确识别；
- Content Script 是否真正注入并初始化；
- MutationObserver / 轮询是否真正 attach 到当前 document；
- 用户是否产生真实提交见证；
- 新助手回复是否完整、是否形成唯一候选；
- 协议是否匹配；
- 页面消息是否发送、Service Worker 是否接收；
- 来源、document、任务安装和权限是否通过核验；
- 原 Trigger Ledger 是否持久化、ACK 是否返回；
- 原授权是否允许准入；
- 原 Run/Result 是否真实存在、持久化和读回；
- 原聊天是否按 none/draft/send 合同正确交付。

目标不是“多打印几条 console”，而是能从一个 trace 精确定位链路在哪个边界停止、为什么停止、证据是否完整、用户下一步能做什么。

## 二、先恢复仓库事实，禁止重新从零设计

先读取最新 main，再阅读：

1. AGENTS.md
2. projects/webflow/AGENTS.md
3. projects/webflow/README.md
4. projects/webflow/docs/product-contract.zh-CN.md
5. projects/webflow/docs/execution-plan.zh-CN.md
6. projects/webflow/docs/core-runtime/ARCHITECTURE-AUDIT.zh-CN.md
7. projects/webflow/docs/core-runtime/CORE-RUNTIME-DESIGN.zh-CN.md
8. projects/webflow/docs/core-runtime/ACCEPTANCE-MATRIX.zh-CN.md
9. 本文件

此前已有源码审计和设计候选，不能复制一份新的大报告。先核对最新 main 与审计基线的差异；只有相关生产源码发生变化时才重新审计对应段落。

## 三、已知基线与需要独立核实的事实

以下为当前已保存的审计线索，必须重新从真实源码核实，不能盲目相信：

- ChatGPT 固定 Content Script → chatgpt-bridge-page → MutationObserver / 轮询 → 原生提交见证 → chatgpt-task-discovery → 协议解析 → Runtime Messaging → src/sw.js → webTaskIngress → chatgpt-background-adapter → 原 Trigger Ledger → 原 Foundation / Controller / RunHost → Durable Result → 原文档定向交付。
- chatgpt-task-discovery 的局部状态历史不是持久诊断事件流。
- Web Flow 主导航目前是概览、脚本、记录三页；帮助和设置是辅助路由。
- 宿主顶层 debug/app-debug 与 Web Flow 内部诊断不是同一入口。
- tool.config.json 当前没有公开诊断读取 capability；沙箱不能直接访问 chrome.runtime、Foundation 或内部数据库。
- src/sw.js 中的 telemetry sidecar 注释、installAnalyticsHost 和业务分析投影都不能单独证明已有完整 Workflow Diagnostics。
- scripts/browser-editions-r245.mjs 当前 Developer/Standard 的构建差异不等于已经实现 Web Flow 诊断 Edition gate。
- 原 Ledger、Foundation Authority、Controller、RunHost、Durable Result、UNKNOWN、none/draft/send 合同必须继续作为唯一业务权威。

任何事实如果源码不支持，必须纠正文档。

## 四、本轮任务：只完成设计审计，不实施生产代码

### S1：差量源码审计

- 核对最新 main commit SHA。
- 对比现有审计基线，定位相关源文件变化。
- 阅读关键函数的实际调用关系，而不是只看文件名。
- 产出 source-to-event coverage map：每个事件明确 producer、函数、真实证据、信任级别和错误出口。
- 特别确认 Observer attach、原生提交见证、完整回复、候选解析、消息发送/接收、Ledger 持久化、ACK、批准、Run、Result、交付分别在哪里发生。

### S2：架构反方审查

重点审查：

- 是否把 DOM 变化误认为用户提交；
- 是否把助手回复完整误认为协议匹配；
- 是否把消息发送成功误认为后台接收；
- 是否把 ACK 误认为批准或执行；
- 是否把 Run 完成误认为 Result 已持久化；
- 是否把诊断日志当成业务权威；
- 是否会因 Worker 休眠、导航、BFCache、多 Tab、权限撤回而丢失或串线；
- 是否存在第二套 Ledger/Runner/Authority；
- 是否能识别 trace 缺失、事件丢失、时钟偏差和存储失败；
- 是否有高频 MutationObserver/轮询导致的日志风暴；
- 是否会泄露 ChatGPT 提示词、回复、URL、Cookie、Token 或原始 DOM。

### S3：可信 SDK 与 Edition 设计

必须阅读公开 SDK、工具 sender 验证、Foundation storage 和 Edition 构建合同。

- 证明现有公开接口是否能安全读取诊断数据；
- 如果不存在，提出最小通用、只读、按 Web Flow scope 限域的公开 API；
- 禁止沙箱直接 import 宿主私有模块或访问内部 IndexedDB；
- 诊断 UI 的 Edition 必须由可信宿主提供，不能依赖前端常量或可修改配置；
- Standard 保留三主页和简化健康摘要；
- Developer 在 Web Flow 内增加第四个“诊断”主选项卡；
- 顶层 Browser Debug 不得替代 Web Flow 诊断；
- 测试注入只允许隔离 dev/test 构建，不得默认开放给正式 Developer 包。

### S4：事件模型与存储设计

完善：

- 稳定事件字典；
- traceId / spanId / parentSpanId / causationEventId；
- producerEpoch / producerSequence；
- occurredAt / observedAt / durationMs；
- Chrome sender 绑定的 tabId / frameId / documentId / routeGeneration；
- 原 requestId / runId / resultId 的引用方式；
- severity、outcome、errorCode、nextActionCode；
- 事件完整性、丢弃计数、sequence gap、PARTIAL trace；
- 关键事件与高频 DEBUG 的不同保留策略；
- 唯一 Foundation storage owner 下的独立诊断逻辑 store；
- 诊断存储失败不阻断原业务；
- 本地存储、脱敏、保留、导出和清理策略。

不得引入完整 OTel SDK、Collector 或云端遥测，除非能证明必要性；优先采用兼容的轻量数据语义。

### S5：UI/UX 方案

完成 Developer 诊断页的信息架构、交互状态、空态、错误态、事件时间线、详情、筛选、搜索、复制、脱敏导出和清理。

必须能回答：
- 当前目标页是否识别；
- Content Script 是否存在；
- Observer 是否 attach；
- 是否见到真实提交；
- 是否收到完整回复；
- 是否匹配协议；
- 消息是否到后台；
- 是否持久化并 ACK；
- 是否等待审批或被拒绝；
- 是否启动原 Run；
- Result 是否持久化和读回；
- 是否正确交付；
- 当前故障发生在哪一步。

所有诊断 UI 操作只读，不得重发、批准、执行或解除 UNKNOWN。

### S6：测试与评分

- 审核现有测试，不重复开发已有覆盖。
- 补充 O/J/P 事件链、API、Edition、隐私、生命周期和性能矩阵。
- 明确 L1 Node、L2 原接口集成、L3 真实安装 Chrome、L4 真实 ChatGPT 端到端的证据边界。
- 设计真实故障注入，但只能在授权隔离 Profile。
- 用 10 个维度评分；每项附源码或测试证据、扣分理由和未测项。
- 目标设计评分 ≥95/100；任何 P0 缺陷未关闭时不得宣布达到目标。
- 不能把模拟专家桌面评审写成外部独立专家签署；不能把设计分数写成产品验收分数。

## 五、文档更新范围

优先更新现有文件，不新建重复架构：

- ARCHITECTURE-AUDIT.zh-CN.md：真实源码链路、证据边界、缺口。
- CORE-RUNTIME-DESIGN.zh-CN.md：最终事件合同、信任模型、存储、健康状态、SDK/Edition、诊断 UI。
- ACCEPTANCE-MATRIX.zh-CN.md：O/J/P 测试矩阵、评分与门禁。
- execution-plan.zh-CN.md：只更新当前专题进度与下一步，不覆盖 R12.1 及其他并行执行卡。

如果确实需要新文档，先说明现有文件为何不能承载，避免拆出多份重复真相。

## 六、执行边界

本轮仅审计和文档设计：

- 不修改生产代码；
- 不更改 manifest、权限、Task、Ledger、Authority、Runner；
- 不修改 R12.1 none/draft/send；
- 不创建第二个执行器或数据库 owner；
- 不创建新分支/worktree，按项目合同使用 main；
- 不覆盖其他项目和并行提交；
- 文档变更只写本专题相关文件。

如发现必须修改生产代码才能验证的内容，标记为 BLOCKED / NOT_TESTED，并设计下一批最小实施步骤，不假装已经验证。

## 七、完成标准与最终交付

最终交付必须包括：

1. 最新 main commit SHA 和差量审计范围。
2. 精确事件链与源码映射。
3. 已证实、推断、未验证三类事实。
4. 关键架构决策与被否决的替代方案。
5. 诊断事件 Schema 和完整事件字典。
6. SDK/Edition 最小公开接口设计。
7. Standard/Developer UI 差异与交互说明。
8. 安全、隐私、性能和存储风险清单。
9. 完整 O/J/P 测试矩阵与 L1–L4 证据标准。
10. 10 维评分表、P0 清单、未测项和下一阶段依赖。
11. 文档 commit SHA 与文件链接。
12. 一个独立的下一阶段实施提示词：按最小批次接入真实事件、可信 API、诊断存储和 UI；不得一次性重写框架。

**最终目标：设计方案可独立审查、可逐阶段实施、可用真实事件定位故障；设计评分至少 95/100。未取得真实 Chrome/ChatGPT 证据前，产品验收必须保持 NOT_ACCEPTED。**