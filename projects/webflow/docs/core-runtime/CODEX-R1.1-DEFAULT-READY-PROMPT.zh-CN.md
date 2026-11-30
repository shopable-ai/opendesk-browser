# GOAL：GrayDove / OpenDesk Browser · Web Flow Core Runtime R1.1 — 核心默认可用与真实启动基线
任务 ID：OD-WEBFLOW-CORE-RUNTIME-R1.1-DEFAULT-READY
正式仓库 https://github.com/shopable-ai/opendesk-browser；唯一分支 main；本地 /Users/shopme/Documents/workspace/opendesk-browser；产品 owner projects/webflow/。真实审计基线 6852cc5cc123ff400bf07d5674c193f225ded19f。以新对话读到的最新 main 为准。
## 原始目标（不得漂移）
用户安装 GrayDove 后，无须另外安装 Web Flow；核心随包提供、默认启用、尽早就绪、不依赖侧栏打开、可恢复、可观察、可独立验收。完整业务为 ChatGPT 用户请求→完整助手候选→格式识别→后台持久确认→可信批准→原任务执行→原Durable Result→按 none/draft/send 精确交付。核心默认可用≠自动批准。最终真实证据支持综合≥95。
## 恢复而非重复
先读 AGENTS.md、projects/webflow/AGENTS.md、README、docs/product-contract.zh-CN.md、docs/execution-plan.zh-CN.md 的 R12.1 卡，以及本目录 ARCHITECTURE-AUDIT、CORE-RUNTIME-DESIGN、ACCEPTANCE-MATRIX。原 S1 主要代码审计及 S2–S12 设计已完成，不重新写一份全量研究报告。不新建产品、Runner、Scheduler、Authority、Installer或数据库；不重做 R12.1 none/draft/send。保留独立并行工作、真实授权、原任务/历史/UNKNOWN、合法旧/本地包、现有扩展身份；只提交本任务差量，不强推/新分支/worktree。
## 本轮第一条用户操作
在真实全新 Chrome 测试配置安装当前实际候选（无额外应用安装、侧栏保持关闭），打开 ChatGPT，独立检查核心注册、默认启用、监听与必要 ChatGPT 任务身份。已有允许的测试配置/工具优先；不覆盖日常 dist/development watcher、不抢并行资源。先复现原始问题，保存构建身份、日志与原生证据，并尽可能测量原包就绪基线。无法运行真实 Chrome 则明确 BLOCKED/NOT_TESTED，继续可验证的源码修复及定向测试，不编造原生证据。
## 仅本批关键任务
1. 差量核对最新源码。定位 official-tools/catalog.json、src/sidebar-tools/{preinstall-intent,default-preinstall,official-catalog}.js、src/entrypoints/preinstall-intent.js、src/platform/tasks/{builtin-releases,service}.js、src/sw.js、src/entrypoints/chatgpt-fixed-bridge.js、src/page-events/chatgpt-runtime.js。确认 Web Flow 1.0.1/当前实际版本、默认Task与委托pin、真实安装identity。只查和本轮相关的变更。
2. 解决核心注册关键路径：优先复用原安装器、锁与事务，使用本地可信资源，不等待无关在线目录/非核心预装。针对全新安装、升级、意外缺失及用户主动停用/卸载/撤权分别定义可验证行为。以 Chrome 已授权能力为限；不扩大权限，不覆盖原已审阅包或历史 tombstone。
3. 处理 ChatGPT 0.2.2 catalog-only 与默认可用目标的矛盾。先明确原 Task 安装/审批合同：可默认供应经审计资源及必要注册，但不能自动生成扩大权限的 grant；若原合同不允许免独立审阅，保持合法审阅入口并准确记录默认业务可用尚未达成的阻塞，不能通过降级校验制造PASS。Baidu 1.1.5/1.1.6 pin 差异只按真实兼容缺陷修，不能强制所有已审阅包匹配当前市场。R12.1 精确模式、安全负例不退化。
4. 建立最小真实就绪证据（资源、注册、base Runtime、Task capability、当前document/Observer分别读回），事件入口同步绑定，核心初始化与非关键UI隔离；早期监听先测现有 document_idle，保留 native witness，不能扫历史替代。最小修改，优先在原入口/原 owner；平台改动先说明公开 SDK 缺口、最小范围与影响。
5. 先执行相关 A01–A06、B01–B05、C01–C07、E01–E07 的必要子集与受影响安全负例；真实 ChatGPT 只用获准测试账号、明确审批和随机marker，无真实批准不执行。记录原包和候选同条件 p50/p95、样本/失败、构建身份、环境，先以真实基线定预算，最终全量性能与UI验收留下一批。优先跑通主流程；不无差别全量重构/重测。
## 输出及收尾
本地修改后按根 AGENTS 使用现有 dev 入口、针对性测试；实际受影响包按原打包器和门禁晋升，候选未通过不覆盖正式包。能够安全提交 main 时，仅提交本轮差量并读回；将实际修改文件、commit、证据级别、完成/未完成、下一条真实用户操作登记原 execution-plan（新增专题进展，不覆盖 R12.1 卡）；若仅云端可写源码而不能实际测试，明确候选状态。
本轮不开发第四页诊断的完整UI、不新增全量日志平台；先证明核心默认可用、获得真实启动基线。下一批按真实剩余阻塞推进 S5/S6，然后 S7/S8 UI及最终正式验收。评分按 ACCEPTANCE-MATRIX 十维等权平均，列出证据与扣分，P0否决；上一轮90.5仅设计自评，当前不能保证95。只有最终真实证据≥95且无P0，才可称产品验收通过。若未完成，给一个只含下一未完成操作与原目标的接续提示词，不复制本轮已完成任务。
