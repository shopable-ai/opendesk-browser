# GOAL：GrayDove · Web Flow R1.1 — 安装即用：第一个 ChatGPT 任务真实跑通
任务 ID：OD-WEBFLOW-CORE-RUNTIME-R1.1-DEFAULT-READY
仓库：https://github.com/shopable-ai/opendesk-browser
唯一分支：main；本地：/Users/shopme/Documents/workspace/opendesk-browser；产品唯一 owner：projects/webflow/
已有设计提交：588837e5b31be45fb7b676bfeb8c0da8e3ab649f。以当前最新 main 与实际运行版本为准。

## 1. 原始目标：解决什么用户问题（不可漂移）
用户安装 GrayDove 后，不应再寻找、下载或安装 Web Flow，也不应先打开侧栏才能启动核心运行环境。打开 ChatGPT 后，扩展应及时监听用户新提交的请求及完整助手回复，识别任务候选，经过可信审阅与授权后可靠执行，并保存完整结果，按照原 R12.1 契约完成不回填、草稿回填或自动发送回填。
长远目标还包括：安装/启动尽快就绪，后台休眠与页面刷新可恢复，每个关键环节有真实诊断证据，异常能定位到具体环节及原因，最终真实验收及性能对比支持综合评分≥95/100。
默认提供、默认启用不等于默认执行授权。Chrome 权限、既有可信审阅、用户停用/撤权、原任务身份与 UNKNOWN 安全围栏必须保留。

## 2. 本轮唯一可见结果（R1.1）
全新安装 GrayDove → 不另装 Web Flow、不先打开侧栏 → 打开 ChatGPT 正常提交一条独立任务 → 扩展发现完整助手候选 → 用户通过现有可信界面批准 → 创建一个独立 B 对话 → 原 Durable Result 保存真实随机标记结果。
首个正向用例使用现有 chatgpt.conversation.create 与 send:true、returnMode:none，不向原 A 回填。用原批准入口，不创建新的授权机制。记录实际安装/注册、基础 Runtime、页面 Content Script、Observer、任务绑定、候选、ACK、原 Run、原 Result 的独立证据。若现行 Task 安装合同仍要求单独审阅或站点未授权，保留合法入口并如实标明哪一环未达到目标，不以绕过授权制造 PASS。

## 3. 已完成与禁止重复项
已有源码审计、核心交付设计、状态机、诊断设计、测试矩阵及 S1–S12 规划均已提交，设计初评90.5；本专题尚未真实产品验收。R12.1 三种回填业务已有实现及历史测试证据，保留原未验收项及执行卡，不重新开发。
先读根/项目 AGENTS、README、docs/product-contract.zh-CN.md、docs/execution-plan.zh-CN.md 及本目录 ARCHITECTURE-AUDIT、CORE-RUNTIME-DESIGN、ACCEPTANCE-MATRIX；只审计基线以后与本轮有关的差量。检查原执行卡与真实测试记录：已有通过且包/代码/环境证据仍适用的项直接复用；只复测未通过、未验证、相关实现变化或证据失效的项。不要复制旧报告、重复创建目录、重做已完成功能。

## 4. 关键任务（按用户操作和因果依赖执行）
T01 复现用户第一次使用：用获准隔离 Chrome 配置安装真实当前候选，先不打开侧栏；检查能否自动注册、默认启用及监听。保存最早失败点、当前包SHA/extension ID/Task identity、真实起止时间。原有证据能复用就不重复；无法实测明确 BLOCKED/NOT_TESTED，继续能验证的源码工作。
T02 修复应用自动注册及启动：针对 official-tools/catalog.json、src/sidebar-tools/{preinstall-intent,default-preinstall,official-catalog}.js、src/entrypoints/preinstall-intent.js 核实真实阻塞；使用本地可信资源、原安装事务和锁，使核心不等待无关在线发行描述及非核心应用预装。测试全新安装、无外网核心就绪、升级与意外缺失、主动停用/卸载/撤权。不得覆盖用户旧包、历史 tombstone 或已审阅授权。
T03 修复首个任务不能执行的问题：核查 src/platform/tasks/{builtin-releases,service}.js。现有 ChatGPT 0.2.2 曾为 catalog-only，需要明确原任务注册与授权合同；在原权威内默认供应经过审核的必要任务资源及可合法完成的注册，不让用户另找包；新批准仍走可信入口。Baidu 1.1.5/1.1.6 pin 差异只按已复现兼容缺陷修，不强制合法旧/本地包匹配当前市场。不能安全免除的额外审阅应明确提示，不伪造安装或扩大授权。
T04 证明页面与后台独立就绪：针对 src/sw.js、src/entrypoints/chatgpt-fixed-bridge.js、src/page-events/chatgpt-runtime.js 及原 bridge/discovery 接口，最小化增加或复用真实就绪回执，分开判定资源、注册、base Runtime、必要 Task、当前 document、Content Script、Observer。同步绑定事件入口，隔离非必要 UI；早期监听先测 document_idle，不以历史扫描替代 native submission witness。保留原 Authority、RunHost、Scheduler、Installer；框架变更先说明真实 SDK 缺口、owner 及最小影响范围。
T05 用真实任务闭环验证修复：重复本轮唯一可见结果，确认一条候选、一条原任务、一个 B、完整真实结果；有效批准与权限、重复候选/ACK、撤权及未知副作用负例不退化。执行与本轮相关的 A/B/C/E 及必要 F/G/H 矩阵子项，先说明验证何种行为。记录同条件优化前后安装/启动/监听 p50/p95、样本数、失败/超时、设备/Chrome/包身份；样本不足如实标注，不编造预算或时长。已有有效基线可复用。

## 5. 本轮结束条件及后续批次边界
只有真实 Chrome 新装、核心自动注册/默认启用、侧栏关闭时监听可用、首个获准任务及结果真实成功、受影响安全负例不退化，才可宣布 R1.1 主流程通过。没有真实环境/账号/批准、性能基线或证据不足时明确缺口，不以源码或 Node PASS 代替。性能最终达标由完整正式验收决定。
本轮只做安装即用、必要任务供应及最小就绪证据，不做完整健康恢复体系、全量诊断事件平台、第四页 UI 或全量 R12.1 回归。R1.2 专注健康状态与休眠/页面恢复；R1.3 专注事件/诊断链路；R1.4 专注诊断 UI、320/380px 与最终正式验收。后续按实际剩余缺口调整，不能机械复制本轮任务。
使用原 dev watcher 与既有验收配置，不覆盖并行输出，不新建分支/worktree/Runner/Authority/Task DB。按原打包门禁晋升真实候选，失败不覆盖正式包。保留现有运行、用户数据及权限。

## 6. 交付与评分
直接实施、测试、修复；仅提交本轮相关差量到 main 并读回。把实际修改、提交、用户操作通过情况、原始证据等级和下一未完成项写入原 execution-plan 的本专题卡，不覆盖 R12.1。报告格式：①解决了什么用户问题；②具体哪些操作已可用；③仍卡在哪一步与证据；④本轮文件/commit；⑤真实测试与性能；⑥分项评分和未达标原因；⑦下一轮唯一未完成目标与提示词。
R1.1 分项独立评分：默认安装/任务供应、首次就绪/监听、实际执行、升级/恢复保护、安全防重放、证据及性能。每项100分，同权算术平均，引用证据、列扣分；未测项保持不可评定，禁止用高分替代。整体产品沿 ACCEPTANCE-MATRIX 十维等权平均及 P0 否决，真实最终评分≥95才能宣布整体验收；本轮不得冒充最终通过。若核心功能已经有有效证据通过，只执行缺失的测试、修复及验收，不重做业务；若仍失败，下一提示只延续真实未完成操作、原目标与对应证据，不复制已完成 T01–T05。
