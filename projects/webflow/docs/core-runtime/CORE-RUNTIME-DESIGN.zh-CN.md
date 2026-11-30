# Web Flow 核心内置、快速就绪与诊断设计 R1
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
320/380 宽度、4语言、长错误折行、键盘 Tab/箭头/焦点、虚拟或分页列表（按实测选择）、连续日志有界刷新、关闭重开读回。保留原三页行为，诊断操作不授予任务权限。交互示例（模拟，不是真实事件）：核心已注册/base Runtime ready/ChatGPT Observer 正常/目标 Task 未注册 → 总体 DEGRADED → 检查安装绑定而非重发候选。原对话交互预览未保存为产品 HTML；下一轮 UI 实施需提供正式可交互候选并做 Chrome 验证，不在本次文档提交中创建第二个产品。
## 6. 反方审计
P0 否决：默认启用扩权、历史回复/返回结果递归触发、丢ACK重发、第二执行权威、静默升级授权、虚假READY、敏感日志。P1：远程非核心依赖、DOM高频扫描、日志写入竞争、正常休眠误报、无宿主入口、edition分叉、旧版本被错误拒绝。P2：UI过度设计。所有风险须有对应负例；单个事件/单次最终成功不能证明整链。优先完成核心默认可用，再快速就绪/恢复、诊断事件、UI与最终验收。
