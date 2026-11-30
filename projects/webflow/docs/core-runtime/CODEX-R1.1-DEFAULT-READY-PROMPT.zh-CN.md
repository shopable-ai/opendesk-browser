# GOAL：GrayDove · Web Flow R1.1 — 框架先行，安装即用，第一个任务真实跑通
任务 ID：OD-WEBFLOW-CORE-RUNTIME-R1.1-DEFAULT-READY
仓库：https://github.com/shopable-ai/opendesk-browser
唯一分支：main；本地：/Users/shopme/Documents/workspace/opendesk-browser；唯一产品 owner：projects/webflow/
设计基线：588837e5b31be45fb7b676bfeb8c0da8e3ab649f；以实际最新 main 和已安装候选身份为准。

## 1. 原始目标（不可漂移）
GrayDove 安装后 Web Flow 自动提供并默认启用，不另装应用、不依赖侧栏启动；ChatGPT 正常提交新请求并返回完整助手响应时，扩展及时发现、识别候选、持久接收，经可信授权后通过原 Task Authority 可靠执行，保存完整 Durable Result，并依 R12.1 的 none/draft/send 合同交付。任一关键环节失败能够独立验证、定位与恢复。最终真实 Chrome 与性能证据支持专家综合评分≥95/100。
默认启用不是执行授权；保留 Chrome 权限、用户停用/撤权、安装及任务身份、防重放与 UNKNOWN 围栏。

## 2. 已完成（禁止跨对话重复）
真实仓库主要源码审计、内置交付/生命周期/状态机/事件协议/测试矩阵与 S1–S12 设计已经提交；并行 Observability R1.1 补强及独立评审入口已保存，R12.1 三种回填业务已有实现，历史验证及未验收项见原执行卡，不重新开发。已有交互预览在原主入口 projects/webflow/preview/index.html 上增量整合诊断；原三页及业务交互保留，JS 模拟 DOM 回归已通过，整合候选真实 Chromium 布局待测。原独立 preview/core-runtime-diagnostics-r1.html 只作历史参考，其154个布局组合不能替代整合预览验收；用户上一版诊断评分约85，不重复设计原有 UI。当前产品仍 NOT_ACCEPTED；设计与模拟预览不等于产品验收。
先读根与项目 AGENTS、README、原产品合同和执行计划；本目录 ARCHITECTURE-AUDIT.zh-CN.md、CORE-RUNTIME-DESIGN.zh-CN.md（特别文末框架先行合同及 R1.1 Observability 补强）、ACCEPTANCE-MATRIX.zh-CN.md。核对基线以来相关差量及已有证据，仅针对未通过、未验证、实现变化或证据失效的事项继续。不得再写全量架构报告或将独立 Observability 设计复核任务混入本批实施。

## 3. 本轮优先级：真实底层框架，不是 UI
先使用获准测试配置复现最短业务：全新安装→不另装 Web Flow、不先打开侧栏→打开 ChatGPT→检查核心注册、监听和 Task 身份→真实用户提交任务→扩展发现完整候选→原可信入口批准→一个独立 B 对话实际返回唯一随机 marker→原 Durable Result 保存完整回答，send:true、returnMode:none，不回填 A。保存原候选的版本、构建、运行身份、失败点和可获得的时间基线。
若已有同条件有效证据则复用。若缺少真实环境/账号/批准，明确 BLOCKED/NOT_TESTED，继续有证据的源码修复，不假报运行结果。
按以下依赖实施（不扩大为整套平台重写）：
F1 核心交付与自动注册。沿 official-tools/catalog.json、src/sidebar-tools/{preinstall-intent,default-preinstall,official-catalog}.js、src/entrypoints/preinstall-intent.js 复用原可信本地资源、安装事务与锁；消除无关在线发行描述和非核心预装阻塞。新装、升级、异常缺失与用户主动停用/卸载/撤权独立判定。核查 src/platform/tasks/{builtin-releases,service}.js 的 ChatGPT 0.2.2 catalog-only；供应已审核的必要 Task，不能偷偷授予执行权限；需独立安装审阅时保持原合法入口及准确提示。百度 pin 差异仅按已证实兼容缺陷修，不强制合法旧/本地包对齐市场。
F2 Runtime 初始化及就绪门禁。复用 src/sw.js 与现有 Foundation；同步注册事件入口、单次并发初始化、依赖故障隔离，非关键 UI 延迟加载。分别读回应用注册、baseRuntime、必要 Task 状态、当前 boot、最近健康/错误；必要 Task 未就绪不得总体 READY。正常 SW 休眠非故障，不维持永久 Worker。
F3 页面监听独立就绪。复用 src/entrypoints/chatgpt-fixed-bridge.js、src/page-events/chatgpt-runtime.js、原 discovery/Observer；先测 document_idle，只有真实漏监听才调整关键路径。按当前文档身份确认 Content Script 与 Observer，不以扫历史消息替代 native submission witness。刷新/重复初始化的直接受影响保护必须验证。
F4 任务消息及执行链。复用原 webTaskIngress、Trigger Ledger、Task Authority、RunHost、Durable Result；区分发送/接收、来源/Task 核验、原 Ledger 持久 ACK、可信批准、原 run/result；消息超时查询原请求、未知副作用禁止盲目重试；保留 R12.1 业务逻辑及权限。
F5 最小诊断读取接口。优先复用已有 SDK/可信读取路径，补首个任务所需真实健康状态和失败阶段，区分核心、页面、请求证据。必要接口遵守已保存的 diagnostics.snapshot/query 语义及可信 Edition/scope，不另造同义接口。不得为 UI 造假状态、不另建诊断业务账本或第二 Runner/Installer/Scheduler/Authority。平台改动先记录真实公共能力缺口、最小 owner 范围和受影响契约；没有缺口不重构。
以上每项以实际失败/缺证据为驱动，最小改动后立刻定向验证。不是要求所有路径一律重写。先解决当前操作的最早阻塞，再继续下一环节。

## 4. 本轮验收与结束条件
按 A/B/C/E 与必要 F/G/H 定向矩阵测试受影响行为；真实安装后核心注册、默认启用、侧栏关闭时监听、首个明确批准任务实际执行与完整持久结果均应独立有证据。确认没有重复创建/派发/执行、授权退化或覆盖历史 UNKNOWN。
同设备同 Chrome 同场景尽可能测量原包与候选的安装/启动/Observer 就绪 p50/p95，记录样本数、失败/超时、包摘要和环境；无实测标 NOT_TESTED。完整性能达标属于最终阶段。
使用原 dev watcher 和获准隔离配置，不覆盖并行输出；按原打包/晋升门禁处理候选，失败不覆盖正式包。只改相关范围并提交 main，读回 commit；不创建新分支/worktree。
不在本轮开发正式诊断 UI、全量日志平台或重做现有脚本/记录。预览只是 UI 参考和状态语义校验；Standard 三页、Developer 四页，正式 Edition gate 后续按补强合同实现。R1.2 专注完整健康/恢复，R1.3 完整诊断事件，R1.4 正式 UI 与最终验收。只在前一批次必要条件满足后进入下一批，后续以实际剩余缺口为准。

## 5. 交付、评分和接续
以用户可理解方式输出：原本解决什么问题；哪项实际操作可用；卡在哪一环及证据；具体改了哪些文件/逻辑；真实验证、性能数据与 commit；哪些仍未完成。
R1.1 六项独立评分（各满分100）：默认交付与 Task 供应、Runtime 就绪与隔离、页面监听、持久消息及实际执行、兼容恢复与权限安全、验证与性能证据；按算术平均而非累加。评分必须引用证据、列扣分，未测不虚报。整体验收仍按 ACCEPTANCE-MATRIX 十维等权评分及 P0 否决，真实证据支持≥95才可称产品验收达标。
把已完成/未完成、真实证据及下一条用户操作更新原 execution-plan 本专题卡，不覆盖 R12.1 或 Observability 专项。若本轮实现已完成，只补未通过的本地测试、修复与验收；若未完成，新的提示词只保留原始目标、实际剩余阻塞、证据引用和验收条件，不跨对话重复已完成项。
