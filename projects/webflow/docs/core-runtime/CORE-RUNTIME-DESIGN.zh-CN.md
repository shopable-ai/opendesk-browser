# Web Flow 核心内置、快速就绪与诊断设计 R1

> **2026-12-03 阅读入口更新：** 用户认可的新版核心技术架构、真实业务执行链、一次任务事件时间线及源码导航保存在[真实业务与源码工程地图](BUSINESS-SOURCE-ARCHITECTURE.zh-CN.md)。先阅读该业务地图，再按需阅读本文的运行与事件设计。本文保留原运行/诊断合同，不以新版导航图冒充生产实现或正式验收。其他应用可复用[通用审计方法](../../../../docs/architecture/business-source-architecture-method.zh-CN.md)。

设计候选，非现有实现。源码依据见 [审计](ARCHITECTURE-AUDIT.zh-CN.md)，测试、评分见 [验收矩阵](ACCEPTANCE-MATRIX.zh-CN.md)。原需求及进度仍由原产品合同、执行计划维护；本专题不覆盖 R12.1。
## 1. 关键架构决策
选择产品交付强绑定、运行实现模块化、核心本地早初始化、非关键 UI 按需加载；不采用全量合并加载、远程下载核心代码、首次打开 UI 才初始化、长期保持 Worker 活跃、第二套 Installer/Registry/Authority/Scheduler/RunHost。Standard/Developer 同一核心行为，仅诊断详略与测试工具差异。Web Flow 的核心生命周期不替代任务安装/审批；保留 Native Messaging optional、Chrome 权限与用户撤权。
五层独立证据：L1 包内资源（构建哈希/路径）；L2 注册（可信读回）；L3 Runtime（配置、Foundation、消息、必要依赖健康）；L4 目标页面（tab/frame/document、Content Script、Observer 回执）；L5 业务任务（原候选、授权、run/result、页面证据）。L5 成功不能倒推其他层可靠。
默认新装：本地 bundled catalog → 原安装器 → 核心注册/读回 → 必要 Task 供应/原 Authority 校验 → Runtime health。建议 core delivery policy（非既有字段）：delivery=bundled, defaultEnabled=true, bootstrap=eager-core, ui=on-demand, updates=host-managed, execution=explicit approval。将本地 Web Flow 注册从无关远程描述与通用预装串行等待分离；复用现有锁/事务/市场日志，不绕过安装审阅。只有通过原安全/安装合同的固定 ChatGPT Task 0.2.2 可默认供应；若原批准语义无法分离，先提出并验收最小可信策略，禁止偷设自动授权。旧/本地合法安装允许按已审阅 identity 使用，不强制当前官方目录匹配。
升级：缺失区分 never-provisioned、意外缺失、明确卸载、停用、撤权、正在执行。只修复可证实的缺失；不覆盖用户旧包、授权/epoch、历史 tombstone 或 UNKNOWN。新版本默认供应与旧用户升级分别测试。旧 run 固定版本和结果，不能用新包替换原身份。
## 2. 生命周期与状态机
Worker 在同步入口注册必要 listeners；核心配置/本地资源/原账本按依赖并行，初始化 single-flight，跨 wake 由持久原事务幂等；事件到达时 readiness gate，保留未完成候选的可核对身份；不可执行未授权任务。页面监听与核心后台初始化并行，非关键 UI 不参与就绪门禁。
安装/升级/唤醒 → BUNDLE_AVAILABLE → REGISTER_STARTED → REGISTERED → BOOTSTRAP_STARTED → CONFIG_READY → DEPENDENCIES_READY → RUNTIME_INITIALIZED → HEALTH_CHECK_STARTED → HEALTH_CHECK_PASSED → READY。每阶段仅真实证据生成事件；不强求所有唤醒都重走安装。NOT_AVAILABLE/BUNDLED/REGISTERING/INITIALIZING/CHECKING/READY/DEGRADED/FAILED/RECOVERING 与独立 DISABLED；正常 Worker 休眠是连接状态不是 FAILED。单项能力区分 baseRuntimeReady 与 taskCapabilityReady；核心必需任务未注册时总体 DEGRADED，不展示全局 READY。
目标页面独立：NOT_TARGET/PERMISSION_REQUIRED/WAITING_CONTENT/CONTENT_READY/WAITING_OBSERVER/OBSERVING/STALE/ERROR；按 tabId+frameId+documentId+route generation 管理，不用单一绿色灯。任务状态为对原 Authority 投影：OBSERVED → MATCHED → AWAITING_APPROVAL → ADMITTED → QUEUED → RUNNING → VERIFYING → COMPLETED；REJECTED/FAILED/CANCELLED/INTERRUPTED/OUTCOME_UNKNOWN 为明确分支，不创第二状态权威。
恢复：瞬态存储失败有限退避重试；Worker 唤醒从原持久账本重建；已开目标页在有效权限下受控补注入或提示刷新；SPA/BFCache/刷新释放旧 document/route，防重复实例；权限撤回立即 fence；版本/摘要错误禁止错误执行；UNKNOWN 仅查询原 request/run/result，不自动补跑；存储损坏保留证据、人工恢复。健康检查通过真实非副作用能力 probe/注册读回，不实际运行外部任务。optional Native、非目标站、未自动授权不等于核心故障。宿主 UI 不依赖 Web Flow Runtime 成功。
## 3. 关键性能路径
先真实记录基线再改动，不能从源码推定速度。定义起止：Install-to-Ready=onInstalled入口→核心健康通过；Update-to-Ready=update入口→迁移健康；Cold-Start-to-Ready=worker冷启动→就绪；Warm-Start-to-Ready=已存在环境接收→可处理；Page-to-Observer-Ready=可测文档进入→真实注册回执；UI-to-Interactive=打开→主要操作可用；Trigger-to-ACK=候选发出→持久ACK；Trigger-to-Workflow=触发→原Run真实启动，单列人工审阅耗时；Workflow Execution=run启动→业务独立验收完成，另列持久化/交付时间。
分环境记录 commit、包SHA、edition、Chrome版本、设备/CPU/内存/OS、网络、冷暖定义、样本分布、失败与超时；同条件 p50/p95，建议每场景50次以上优先100，样本不足透明披露。单调时钟测本地，跨上下文用因果、接收时间与时钟原点。商店下载时长不归扩展内部指标；未测值一律 NOT_TESTED；依据真实基线设预算、复测回归及诊断开销。最小早期提交见证可以评估 document_start，重型桥/UI 仍按 DOM 需求启动；保留防历史/回填触发，不以早启动换越权。
## 4. 事件协议（设计候选）
诊断是原权威的只读投影，与 webflow.task.intent.v2 完全分离。事件必备 eventId、correlationId、workflowRunId(未分配null)、bootId、timestamp、sequence、producerId、source、stage、eventName、status、severity、tabId/frameId/documentRef、durationMs、errorCode/errorMessage、payloadSummary、extensionVersion、protocolVersion。生产者内递增序号、后台接收序及关联 parent/causationId；不依赖时钟推全局顺序。可信后台分配或核验来源，网页自报状态不能授权。候选前相关 ID 按本轮见证，绑定原 request/run/result 后继续关联；失败不伪造 runId。
事件字典（按原路径确定真实产生点）：
- EXTENSION_INSTALL_DETECTED、EXTENSION_INITIALIZED、SERVICE_WORKER_STARTED、EXTENSION_ERROR。
- WORKFLOW_BUNDLE_AVAILABLE/MISSING、WORKFLOW_REGISTER_STARTED/REGISTERED/REGISTER_FAILED、WORKFLOW_BOOTSTRAP_STARTED、WORKFLOW_CONFIG_READY、WORKFLOW_DEPENDENCIES_READY/DEPENDENCY_FAILED、WORKFLOW_RUNTIME_INITIALIZED/INIT_FAILED、WORKFLOW_HEALTH_CHECK_STARTED/PASSED/FAILED、WORKFLOW_READY/DEGRADED、WORKFLOW_RECOVERY_STARTED/COMPLETED/FAILED。斜线为同前缀变体，实际协议采用完整名。
- TARGET_TAB_DETECTED、TARGET_PAGE_VALIDATED/UNSUPPORTED/NAVIGATED；CONTENT_SCRIPT_INJECTION_REQUESTED（仅实际主动注入）、CONTENT_SCRIPT_READY/INITIALIZATION_FAILED/READY_TIMEOUT；OBSERVER_INITIALIZED/ATTACHED/DETACHED/FAILED、RESPONSE_CANDIDATE_DETECTED、RESPONSE_COMPLETED。
- FORMAT_MATCH_STARTED/MATCHED/NOT_MATCHED（正常非候选不记 ERROR；普通回复不逐条持久化）、TRIGGER_EMITTED/DEDUPLICATED；MESSAGE_SENT/RECEIVED/ACKNOWLEDGED/TIMEOUT/FAILED。
- WORKFLOW_EVENT_RECEIVED、WORKFLOW_APPROVAL_REQUIRED/ADMITTED/REJECTED、WORKFLOW_QUEUED/STARTED、WORKFLOW_STEP_STARTED/COMPLETED/FAILED、RESULT_PERSISTED/VERIFIED、WORKFLOW_COMPLETED/FAILED、OUTCOME_UNKNOWN；UI_STATUS_UPDATED、UI_RESULT_RENDERED、UI_UPDATE_FAILED。业务结果保存与回填 not-required/drafted/sent 分开。
埋点复用审计中对应文件：entrypoints/background、sw、default-preinstall、tasks/service、content-runtime、chatgpt-task-discovery、chatgpt-bridge-page、task-intent-contract、web-task-ingress、trigger-gate、background-adapter、authority、CurrentTask、main.js。不要为埋点另建执行器或复制 Task DB。
可靠性：接收 ACK(持久原 ledger) ≠ 批准 ≠ 调度/真实运行 ≠ 业务结果验证。超时查询原 requestId；同 ID 同内容复用原结果，同 ID 异内容拒绝；只对可证实未产生副作用的操作安全重试；未知结果禁止盲目重发；真实撤权生效，关闭侧栏不停止核心。外部网页无法承诺普适 exactly-once，靠原身份、幂等键、业务读回和 UNKNOWN fence。
存储：实时健康快照 + 有界脱敏诊断事件 + 原业务账本三层。初始候选预算5000条/4MiB/7天，三者任一达到限制即安全淘汰；错误/关键事件优先，有丢弃计数、写入失败显式降级；批量写入、Worker 唤醒恢复；不得让诊断阻断或授权业务。禁止完整提示词/对话/结果、Cookie/Token/key、原始 URL query、原始 DOM/stack；白名单枚举与脱敏错误；本地默认，不上传。日志清理不删原授权/Task/结果账本。需证明侧栏关闭时必要事件仍保留。
## 5. UI 信息架构
候选比较：放设置不易找到；概览全量过载；记录混淆业务历史和技术诊断；推荐 Web Flow 内增加第4页诊断，保持宿主顶层导航、现有运行与授权。概览=能否使用；脚本=可用任务；记录=业务结果；诊断=为何不运行。禁止重复统计或第五页。
概览只显示内置/启用、核心 Runtime、当前页、监听、任务可执行性/审阅、最近健康与结果、未解异常入口。故障时宿主最小提示仍可访问。
诊断上方紧凑状态：扩展/注册、Runtime、当前 Tab、Content/Observer、Trigger、Scheduler、最近结果；错误优先显示原因及合法下一步。时间线按一次 correlationId 查看；列表展示时间、事件、级别；详情展开来源/阶段/ID/耗时/error/upstream/downstream；筛选级别/阶段/事件，搜索、复制、导出脱敏 JSON、清理（不影响业务）、单次执行全链。Standard 基础全链及导出，Developer 可按需详细协议/受控测试注入；核心一致。
320/380 宽度、4语言、长错误折行、键盘 Tab/箭头/焦点、虚拟或分页列表（按实测选择）、连续日志有界刷新、关闭重开读回。保留原三页行为，诊断操作不授予任务权限。交互示例（模拟，不是真实事件）：核心已注册/base Runtime ready/ChatGPT Observer 正常/目标 Task 未注册 → 总体 DEGRADED → 检查安装绑定而非重发候选。本专题已有独立交互 HTML 候选（见文末最新实施顺序）；正式 UI 实施仍需按真实框架数据接入并做 Chrome 验证，不创建第二个产品。
## 6. 反方审计
P0 否决：默认启用扩权、历史回复/返回结果递归触发、丢ACK重发、第二执行权威、静默升级授权、虚假READY、敏感日志。P1：远程非核心依赖、DOM高频扫描、日志写入竞争、正常休眠误报、无宿主入口、edition分叉、旧版本被错误拒绝。P2：UI过度设计。所有风险须有对应负例；单个事件/单次最终成功不能证明整链。优先完成核心默认可用，再快速就绪/恢复、诊断事件、UI与最终验收。


## R1.1 可观测性闭环补强（2026-11-30）

本节优先于 R1 原第 4、5 节中较粗略的事件字段与 Edition/UI 描述。它是实现合同候选，不代表当前生产代码已具备这些能力。

### 1. 设计边界：三平面，单一业务权威

- **业务权威平面：** 原 Web Task Trigger Ledger、Foundation Authority、Controller、RunHost、Durable Result 与原交付回执。它们决定候选、授权、执行、结果和交付事实。
- **诊断事件平面：** 只记录已发生的观察、状态转换、失败和耗时；可以丢失或清理，但绝不能授权、派发、重放、取消或改变业务状态。
- **诊断投影平面：** 由可信宿主生成 Standard 健康摘要与 Developer 事件查询结果；沙箱只渲染经校验的只读投影。

禁止：
- 第二套 request/run/result/approval 数据库或第二 Runner/Authority。
- 把页面 DOM 属性、Content Script 自报、console 输出或 UI 文案当作后台持久事实。
- 让日志写入成功成为任务执行前置条件。
- 通过诊断按钮重新发送候选、批准任务、重跑 UNKNOWN 或覆盖人工草稿。
- 以“日志里有 RUNNING”替代原 Controller Run 证据。

### 2. 端到端事件阶段合同

每个阶段都必须定义：产生者、事件名、可信等级、关联身份、成功证据、失败原因、用户可采取的下一步。事件名是稳定枚举，不把变化的 URL、错误正文或用户文本拼进事件名。

| 阶段 | 关键事件 | 产生者与成功证据 |
|---|---|---|
| 包与注册 | WORKFLOW_BUNDLE_AVAILABLE、WORKFLOW_BUNDLE_MISSING、WORKFLOW_REGISTER_STARTED、WORKFLOW_REGISTERED、WORKFLOW_REGISTER_FAILED | 宿主读取包资源、原安装器事务及可信读回 |
| 后台运行时 | SERVICE_WORKER_STARTED、FOUNDATION_READY、FOUNDATION_INIT_FAILED、WORKFLOW_RUNTIME_READY、WORKFLOW_RUNTIME_DEGRADED | 可信 Service Worker / Foundation；Worker 睡眠不是失败 |
| 目标页 | TARGET_TAB_DETECTED、TARGET_PAGE_VALIDATED、TARGET_PAGE_NOT_SUPPORTED、TARGET_PERMISSION_REQUIRED、TARGET_DOCUMENT_CHANGED | Chrome tabs/webNavigation/permissions 与可信 sender 核验 |
| Content Script | CONTENT_SCRIPT_READY、CONTENT_SCRIPT_INIT_FAILED、CONTENT_SCRIPT_READY_TIMEOUT | 固定扩展入口实际初始化回执；不能用 manifest 声明代替运行回执 |
| Observer | OBSERVER_ATTACH_STARTED、OBSERVER_ATTACHED、OBSERVER_ATTACH_FAILED、OBSERVER_DETACHED、OBSERVER_STALE | 真实 Observer 实例完成 attach/dispose；只记录状态变化，不逐条记录 DOM Mutation |
| 原生提交见证 | SUBMISSION_WITNESSED、SUBMISSION_REJECTED、SUBMISSION_CANCELLED | 可信用户 click/Enter 见证及原页面适配器状态 |
| 回复发现 | RESPONSE_DISCOVERY_STARTED、RESPONSE_INCOMPLETE、RESPONSE_COMPLETED、CANDIDATE_DETECTED、CANDIDATE_DEDUPLICATED | 原发现器对同一用户消息、路由、唯一新助手回复和完整性检查 |
| 协议 | FORMAT_MATCH_STARTED、FORMAT_MATCHED、FORMAT_NOT_MATCHED、FORMAT_REJECTED | 原解析器的真实返回；普通聊天不是错误，不逐条记录完整文本 |
| Bridge | BRIDGE_MESSAGE_SENT、BRIDGE_MESSAGE_RECEIVED、BRIDGE_MESSAGE_TIMEOUT、BRIDGE_MESSAGE_FAILED | Content Script 的发送回执与 Worker 实际接收；两者不能合并 |
| 来源/任务核验 | SOURCE_VALIDATED、SOURCE_REJECTED、TASK_SCOPE_VALIDATED、TASK_SCOPE_REJECTED | 可信后台从 Chrome MessageSender 和原安装/权限事实核验 |
| Ledger / ACK | LEDGER_PERSIST_STARTED、LEDGER_PERSISTED、LEDGER_PERSIST_FAILED、ACK_RETURNED、ACK_LOST | 原 Ledger 写入与读回；持久化之前不得发出“已接收”成功事件 |
| 审批 | APPROVAL_REQUIRED、APPROVAL_GRANTED、APPROVAL_REJECTED、APPROVAL_REVOKED | 原可信授权状态；诊断层只投影，不自行批准 |
| 执行 | RUN_QUEUED、RUN_STARTED、RUN_STEP_STARTED、RUN_STEP_COMPLETED、RUN_STEP_FAILED | 仅由原 Authority / Controller / RunHost 的真实状态产生 |
| 结果 | RESULT_PERSIST_STARTED、RESULT_PERSISTED、RESULT_VERIFIED、RESULT_UNKNOWN | 原 Result 存储与独立读回；缺失或冲突必须保留 UNKNOWN |
| 交付 | DELIVERY_NOT_REQUIRED、DELIVERY_DRAFTED、DELIVERY_REQUESTED、DELIVERY_CONFIRMED、DELIVERY_REJECTED、DELIVERY_UNKNOWN | 原 none/draft/send 合同与真实回执；不能将“准备发送”显示为“已发送” |
| 生命周期 | DOCUMENT_NAVIGATED、OBSERVER_DISPOSED、WORKER_RECOVERY_STARTED、WORKER_RECOVERY_COMPLETED、WORKER_RECOVERY_FAILED | Chrome 生命周期事件及原状态恢复结果 |

失败事件使用对应阶段的稳定错误码；不为每个错误动态创建新的事件名。普通非候选回复、无目标页、正常休眠、用户主动停用和无权限场景必须与程序故障区分。

### 3. Trace 与 Event 数据合同

建议采用轻量、与 OpenTelemetry 概念兼容的数据模型；只借鉴 TraceId/SpanId、事件时间、观察时间、Severity、EventName 和因果关系，不引入完整 OTel SDK、Collector 或远程遥测。

每条事件的最小字段：

| 字段 | 语义 |
|---|---|
| schemaVersion | 诊断事件 Schema 版本 |
| eventId | 单条事件唯一 ID |
| traceId | 一次真实原生提交/候选链的关联 ID；即 correlationId |
| spanId / parentSpanId | 当前阶段操作与父阶段关系 |
| causationEventId | 直接导致本事件的上游事件，可空 |
| eventName / stage | 稳定事件名与阶段枚举 |
| severity / outcome | 严重程度与结果分开；例如 INFO + REJECTED 不等于系统故障 |
| producerId / producerEpoch / producerSequence | 产生者、生命周期代次、产生者内递增序号 |
| occurredAt / observedAt | 事件发生时间与可信收集端观察时间 |
| durationMs | 仅在同一执行上下文/单调时钟中计算的耗时 |
| sourceRef | tabId、frameId、documentId、routeGeneration；由可信后台绑定，不接受页面 payload 自报作为权威 |
| requestId / runId / resultId | 仅在原 Ledger / Authority 已分配后引用；不得由诊断层生成 |
| buildIdentity | extensionVersion、edition、buildFingerprint、toolVersion、protocolVersion |
| errorCode / safeMessage / nextActionCode | 可公开错误码、脱敏摘要和下一步动作枚举 |
| attributes | 严格白名单的枚举、计数和非敏感标记 |

关联规则：
- 原生提交见证时创建一次 traceId；若 Content Script 提供 traceId，后台必须校验格式并绑定真实 sender 的 tab/frame/document，traceId 本身没有任何授权意义。
- 后台首次收到事件但没有有效 traceId 时，可以从可信后台创建新 trace，并标记“前序页面阶段缺失”，不能伪装成完整链。
- requestId 只能来自原 Trigger Ledger；runId/resultId 只能来自原 Authority。诊断事件通过引用绑定它们。
- 同一个 trace 内允许多个 span；每个 producerEpoch 内 sequence 单调递增。Worker 重启生成新 epoch，不重置或覆盖旧事件。
- 跨 Content Script、Service Worker、Offscreen 的 wall-clock 时间不能直接作为严格全局顺序；使用 parentSpanId、causationEventId、producerSequence 与 observedAt 恢复因果顺序。
- durationMs 只能用同一上下文的单调时钟计算；禁止直接相减不同上下文的 performance.now()。
- 同一 requestId 的同内容重试继续引用原业务身份；不同内容冲突仍由原 Ledger 拒绝，诊断层不改变防重规则。
- 缺失事件、sequence gap、事件被限流/淘汰时，trace 标记 PARTIAL，不显示完整链或绿色成功。

### 4. 可信边界与事件采集

- Content Script 是页面观察者，不是业务授权者。网页 DOM、MAIN world、站点事件、AI 回复内容均为不可信输入。
- Content Script 可以报告“观察到提交/回复/Observer 状态”等事实，但后台必须从 Chrome MessageSender 重新绑定 tabId、frameId、documentId、URL、documentLifecycle 和权限。
- 页面 payload 不得自报“已持久化、已批准、已执行、已完成、已发送”。这些事件只能由可信后台在原 Ledger/Authority 回执后产生。
- 诊断消息只接受有限协议版本、有限事件名、有限字段、有限大小、有限速率；未知事件拒绝或计数，不允许任意对象直写存储。
- 日志不是安全边界。诊断通道即使被伪造，也不能触发任务执行。
- 事件埋点优先放在现有函数边界，不复制业务逻辑、不新增第二个状态机；每个埋点都必须能指出对应源码函数与原权威证据。

### 5. 持久化、丢失与 Worker 生命周期

- 逻辑上分为：实时健康快照、诊断事件环形记录、原业务账本三类；物理上必须复用唯一 Foundation/IndexedDB owner，不得另开第二个数据库 owner。
- 诊断事件与业务 Ledger 使用不同逻辑 store/namespace、权限和清理入口；清理诊断不能删除 request、approval、Run、Result、UNKNOWN 或授权撤销栅栏。
- 延续 R1 的初始预算候选：最多 5000 条、4 MiB、7 天，三者任一达到即执行有界淘汰。该预算是待基线验证的初始参数，不是实测容量承诺。
- 关键里程碑和错误优先于高频 DEBUG；高频 MutationObserver、轮询周期、重复状态不得逐条落盘，使用计数、采样和状态变化事件。
- 保留 droppedCount、firstDroppedAt、lastWriteError、sequenceGapCount 与 traceCompleteness。淘汰或写入失败后，UI 必须提示“诊断记录不完整”，不能伪造全链。
- 诊断存储写入失败时，业务流程继续按原业务合同运行；诊断状态转为 DIAGNOSTICS_DEGRADED，丢失计数增加。不能因日志故障绕过原安全校验，也不能因此虚报业务成功。
- MV3 Worker 是可休眠/重建上下文；关键状态必须持久化，不能依赖全局变量，也不能用长连接/心跳强行保持 Worker 常驻。Worker 每次启动记录新 epoch；正常休眠不是 ERROR。
- 侧栏关闭后，必要诊断事件仍应可从本地持久记录读取；不能要求用户保持诊断页打开才能采集。

### 6. 健康状态模型：Ready、Alive、Observed、Completed 不混用

每个范围分别记录：
- Runtime：包资源、注册、Foundation、必要依赖。
- Target：是否目标站、当前 tab/document、权限和路由代次。
- Content：Content Script 是否实际初始化。
- Observer：是否已 attach、最近观察时间、是否 stale。
- Discovery：是否有原生提交见证、是否等待完整回复、是否形成候选。
- Bridge：消息发送、接收、超时。
- Admission：原 Ledger 是否持久化、是否待审批/已批准/拒绝。
- Execution：原 Run 状态。
- Result：原 Durable Result 状态。
- Delivery：none/draft/send 的真实交付状态。

统一状态枚举建议：
- NOT_APPLICABLE：当前没有目标页或该阶段不适用。
- NOT_CHECKED：尚未取得证据。
- WAITING：正常等待事件/完整回复。
- READY：该层具备所需能力且有真实读回。
- DEGRADED：部分能力不可用但宿主仍可访问。
- BLOCKED：权限、安装、授权或任务状态阻止。
- FAILED：有确定失败证据。
- STALE：上次证据已被导航、刷新或超时失效。
- UNKNOWN：副作用或持久结果无法确认。
- DISABLED：用户主动停用，不能显示为程序错误。

总体状态取所有适用关键层的最差状态；没有 ChatGPT 页面时显示 NOT_APPLICABLE，而不是“Observer 正常”。Worker 休眠不作为失败；没有新消息也不能推断 Observer 失效。健康状态必须包含 observedAt、evidenceRef、staleAfter、reasonCode、nextActionCode。

### 7. Web Flow 内部 UI 与 Edition 合同

- Standard：保留现有「概览 / 脚本 / 记录」三主页；概览显示简化健康摘要、当前目标页状态、必要阻断原因和合法下一步，不展示原始协议/详细事件。
- Developer：在现有三主页之后增加第四个主选项卡「诊断」。帮助、设置继续作为辅助路由，不替代主 Tab。
- 诊断页首屏显示分层健康状态；主体显示按 traceId 过滤的事件时间线；详情展示阶段、产生者、eventId、traceId、requestId/runId/resultId、时间、耗时、错误码、上游/下游因果关系和下一步。
- 支持阶段/级别/事件名/traceId/requestId 筛选、搜索白名单字段、复制当前事件、导出脱敏 JSON、清理诊断记录。清理操作必须明确只清诊断，不影响业务账本。
- 空态必须区分：没有目标页、Observer 未就绪、没有发生新提交、没有匹配候选、没有事件、记录被淘汰、诊断存储失败。
- 诊断 UI 只读；不提供“重发、重试执行、批准、解除 UNKNOWN、自动发送”按钮。可以提供跳转到原可信设置/授权入口。
- 320/360/400 CSS px、长错误折行、长事件列表有界渲染、键盘导航、焦点可见、明暗主题均需实际测试。
- 顶层 Browser 的 debug/app-debug 与 Web Flow 的诊断页必须保持独立，不能互相替代。

Edition 实现前置：
- scripts/browser-editions-r245.mjs 当前 Developer 只额外包含 PAGE_BROWSER_PRIVATE_FILES 编译资源，没有 Web Flow 诊断功能 gate。
- 必须由可信宿主/构建身份提供不可由沙箱伪造的 edition 标识；不能仅凭 tool.config.json、环境变量或前端常量决定是否显示开发诊断。
- Developer 版完整诊断不意味着默认允许任意测试注入。注入只允许专门 dev/test 构建、隔离 Profile、显式开启且有清理保证；正式 Developer 包默认只读。
- Standard 包必须通过构建产物和真实安装 UI 测试证明不包含开发诊断入口与敏感字段。

### 8. 沙箱与可信宿主的 SDK 缺口

当前 tool.config.json 没有诊断读取 capability；Web Flow 沙箱不能直接访问 chrome.runtime、Service Worker、Foundation 或 IndexedDB 私有对象。

设计候选是一个受信、只读、按 Web Flow scope 限域的公开 SDK 投影接口，例如：
- diagnostics.snapshot({ scope: "webflow" })：读取当前健康摘要和数据完整性状态。
- diagnostics.query({ scope: "webflow", traceId, requestId, stage, severity, cursor, limit })：游标分页读取脱敏事件。
- diagnostics.clear({ scope: "webflow", before })：仅清理诊断记录，必须有明确用户确认及独立权限边界。

以上名称是接口设计候选，不是当前已存在 API。下一轮必须先阅读公开 SDK、工具 sender 验证和 Foundation storage contract，证明没有可复用的公开接口，再决定是否新增通用能力。禁止沙箱直接 import 宿主私有模块、访问内部数据库或绕过 sender 验证。Standard 只能取得简化健康投影；Developer 才能读取详细事件投影。

### 9. 隐私与性能门禁

- 默认本地采集，不上传遥测，不把 ChatGPT 提示词、完整回复、结果正文、Cookie、Token、密钥、原始 DOM、原始 stack、URL query/hash 写入诊断记录。
- URL 默认仅保留 allowlisted origin/站点类型；documentId、tabId 仅在本机诊断存储中使用，导出时按策略脱敏或映射为短期别名。
- payloadSummary 只允许固定枚举、计数、长度和非敏感摘要；不得保存可还原的用户文本。
- 错误消息必须白名单或模板化；异常对象不得直接 JSON.stringify 后落盘。
- 导出由用户主动触发，先显示将包含的字段；导出 JSON 通过 Schema 校验并经过同一脱敏器。
- 先测无诊断基线，再测启用诊断的候选；同一 Chrome、设备、页面、数据和场景比较 CPU、内存、事件写入延迟、存储增长、Observer 延迟、候选漏检/重复和业务耗时 p50/p95。
- 不为满足性能指标而删除关键失败证据；超限时先降低 DEBUG 采样，不得丢失唯一的安全/授权/结果 UNKNOWN 事件而不留下 gap 记录。
- 诊断开销预算依据真实基线确定；未测时保持 NOT_TESTED，不虚构百分比。

### 10. 实施依赖顺序

1. 最新 main 差量审计，完成 source-to-event coverage map。
2. 核验公开 SDK、Foundation storage、工具 sender 和 Edition gate；确认最小公开只读接口。
3. 固定事件 Schema、事件字典、可信来源与 trace 关联规则。
4. 在原链路边界埋点，不改变原业务协议、Ledger、Authority、Runner 或授权。
5. 复用唯一 Foundation storage owner，增加独立诊断逻辑 store/投影和有界淘汰。
6. 实现 Developer 诊断页与 Standard 健康摘要。
7. 先做单元/集成/模拟 Chrome，再做隔离真实 Chrome 和真实 ChatGPT 流程验收。
8. 记录原包与候选包性能对比、脱敏导出、失败注入和反方审计。

### 11. 参考标准

- Chrome MV3 Worker 生命周期与持久化要求：[Service worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle/)；[Migrate to service workers](https://developer.chrome.com/docs/extensions/develop/migrate/to-service-workers/)。
- Chrome Content Script 与消息安全：[Content scripts](https://developer.chrome.com/docs/extensions/reference/manifest/content-scripts)；[Stay secure](https://developer.chrome.com/docs/extensions/develop/security-privacy/stay-secure)；[Message passing](https://developer.chrome.com/docs/extensions/develop/concepts/messaging)。
- Trace/Log 数据模型参考：[OpenTelemetry Logs Data Model](https://opentelemetry.io/docs/specs/otel/logs/data-model/)；[OpenTelemetry Trace Data Model](https://opentelemetry.io/docs/specs/otel/trace/data-model/)。

采用标准的数据语义，不代表引入对应 SDK、Collector、云端服务或第三方遥测。

## 核心默认可用实施顺序（框架先行，2026-11-30）
用户最新要求优先完善真实底层框架；不是重写整套宿主，也不是先在界面增加状态或日志。本节针对 R1.1-DEFAULT-READY 实施批次；前述 Observability R1.1 补强与独立设计复核卡继续保留，详细诊断以该合同为准，不重复造一份事件 Schema。
| 顺序 | 框架职责与复用点 | 必须产生的可验证事实 |
|---|---|---|
| F1 核心交付与注册 | 官方目录、原安装事务与锁；核心本地资源与无关远程更新解耦；必要任务供应遵守原审阅合同 | 新装、升级时独立注册读回、实际应用/Task identity；不破坏停用/撤权 |
| F2 启动与就绪协调 | SW 同步事件入口、原 Foundation 初始化、single-flight；非关键 UI 不参与 | 当前 boot 的真实 ready/degraded/failure，侧栏关闭也可验证；必要任务未注册不得总体 READY |
| F3 页面监听 | 静态 ChatGPT 入口、原 adapter、native submission witness、Observer、当前文档身份；必要时受控补注入 | CONTENT_READY 与 OBSERVER_ATTACHED 独立回执；历史回复不能成为新请求 |
| F4 任务接入与可靠执行 | 原 webTaskIngress、Trigger Ledger、Task Authority、RunHost、Durable Result | 原候选、消息发送/接收、来源/Task核验、原 Ledger 持久 ACK、可信批准、原 run/result 与业务读回；未授权不派发、UNKNOWN 只读核对 |
| F5 最小诊断读取证据 | 从以上真实生产者投影状态及关键故障；不另建业务账本；仅经可信读取接口 | UI 未打开时可核对最小健康快照和失败阶段，明确来源与证据，不用模拟值 |
最小读取语义：core health 含应用注册、baseRuntime、taskCapability、bootId、checkedAt、failureReason；page health 含 tabId/frameId/documentRef、permission、content、observer、checkedAt；request evidence 含 traceId、原 candidate/request/run/result 身份、既有权威状态及必要 ACK。优先组合现有 SDK/可信读取路径；必要新增接口遵守前述 diagnostics.snapshot/query 合同、可信 Edition 和 tool scope，禁止再建立同义 API。原权威写入/授权只能走原路径。健康和诊断读操作不创建任务。SDK gap 未证实时不重构框架。
R1.1 只补首个真实任务所需 F1–F5 最小缺口；R1.2 完整恢复、R1.3 全链路诊断事件及有界存储、R1.4 UI/最终验收。已有有效原生证据的环节不重复改动；只处理实际剩余阻塞，保留 R12.1 与 Observability 独立执行卡。
### 独立交互设计预览
[core-runtime-diagnostics-r1.html](../../preview/core-runtime-diagnostics-r1.html) 为本专题独立静态候选，不覆盖原 preview/index.html，不是正式 UI 源码。Git blob SHA aa44bfbec8808897b4be1b0d72443ed00ef32d3c。
Standard 保留概览/脚本/记录三页与简明状态，Developer 增加第四页诊断；预览可切换版本（仅模拟，不代表可信 Edition gate）。故障原因优先，12 个运行环节按需展开，事件时间线最新在前，支持级别/阶段/链路筛选、搜索、详情、复制、导出和二次确认清理。外部场景选择、宽度控制只属于预览工具，不进入正式产品侧栏。脚本/记录页只模拟状态，不替换原功能。预览事件是代表性示例，不是完整事件 Schema/生产采集链。
实际检查：Linux Debian 13 Chromium 144.0.7559.96 / Playwright，使用 page.set_content 载入精确 HTML（环境策略阻止 file:// 导航，不声称已直接打开 file URL）。11 种场景 × 320/380px × Developer 4 页及 Standard 3 页，共 154 个布局组合，无横向溢出、无 pageerror；版本切换、Standard 不显示诊断入口、键盘 Tab 页切换、筛选、搜索、链路选择、详情展开、JSON 下载及内容、二次清理不改变业务状态、重置、正常及 UNKNOWN 记录检查通过。系统剪贴板复制未实测。仅模拟 HTML 证据，不是已安装扩展、真实 ChatGPT、性能基线、真实 Edition gate 或正式 UI 验收。360/400px、明暗主题、完整键盘/焦点、长列表性能等正式矩阵仍待测。

### 原页面增量整合预览（用户反馈：诊断页约85分，2026-11-30）
用户认可诊断新增页面基本方向，但指出独立预览未叠加原页面，担心丢失功能；85/100 是用户对上一版诊断页的主观评分，不是验收结果。当前主预览为 [preview/index.html](../../preview/index.html)，基于原三页、宿主栏、运行授权、设置和任务抽屉增量新增 Developer 诊断；Standard 隐藏诊断入口。原 index 基线 07623b0a35b7de5bc0b210df7ca534267cab5f4d（blob 96e94ee0bca225dd75346cbb874c364c545efc1a），新 blob 98de892e330402b2766e5a3a06bd7a26a0cd58df；[独立旧预览](../../preview/core-runtime-diagnostics-r1.html) 仅作历史对照，禁止用它替换原应用。
诊断页首屏优先明确失败原因与处理建议，紧凑 Runtime、页面监听、任务三项摘要；14 段运行链路按需展开，分别展示消息发送/接收、任务绑定、持久 ACK、执行批准、结果核验；事件时间线、搜索、级别/阶段/关联筛选、详情、复制、导出与确认清理。诊断场景与版本切换仅位于预览工具区，不是正式 UI 控制。保留原320/360/400px并增加380px预览入口。诊断清理不得修改业务记录/授权。
验证：JS 语法通过；从 runRecord 到 render 之前原有业务函数逐字节保留；JS 模拟 DOM 中原概览/脚本/记录/设置四页的正文渲染与原版本一致；展开旧 UNKNOWN、原运行抽屉、保存准备不执行、单次确认、14 种诊断场景、搜索与错误/关联筛选、取消与确认清理、清理不改变原请求/记录、Edition 切换和返回原记录均通过。未取得该整合文件的真实 Chromium 布局/截图、完整键盘焦点、系统剪贴板及文件下载实测，保持 NOT_TESTED；上一独立 HTML 的154组合结果不转用于本候选。未修改生产代码及正式包；不自评达到95，等待用户重新评审及真实浏览器验证。下一轮仍以 F1–F5 框架先行为准；UI 正式实施时在原页面上增量接入，不重建原三页。
