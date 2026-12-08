# Sidebar Tool 自动更新与运行时安全 R0 源码审计

任务 **OD-SIDEBAR-TOOL-AUTO-UPDATE-R0-SOURCE-AUDIT**，2026-12-07（北京时间）。范围为「扩展」中的 Sidebar Tool 应用。产品决策与 R1–R5 的阶段定义沿用现有合同。 [架构合同](sidebar-tool-auto-update-and-runtime-security-r1.zh-CN.md) · [框架索引](README.md)

## 1. 结论与证据基线

**推荐方案 D 分阶段落地。** R1 保存每应用偏好，R2 增加单一 Worker 调度，R3 用方案 C 的严格准入完成网页笔记同源自动应用，R4 为现有敏感 HTTP 路径增加可信运行授权。复用现有发行索引、下载验证、安装事务、Registry 和扩展详情。首个可自动应用候选只接受版本和纯文本产品描述变化，覆盖面随可验证的行为证据扩大。

| 最高优先级 | 工程阻塞 | 影响 |
|---|---|---|
| P0-1 | 生产在线来源和公钥未配置，内置首装凭据不足以证明在线同源 | 仓库默认产物无法走真实生产签名更新。已有官方预装需明确建立可信在线来源。 [生产通道](../../../src/marketplace/channel-config.json#L4) · [信任根](../../../src/marketplace/update-config.js#L4) · [首装](../../../src/sidebar-tools/default-preinstall.js#L185) |
| P0-2 | 缺少可信自动准入、跨窗口活动互斥和完整的提交恢复证据 | Worker 目前只发现候选。提交后关闭旧界面的机制无法保护正在编辑的窗口。含外部副作用的恢复证据也有缺口。 [人工准入](../../../src/ui/sidebar-tools/installation.js#L636) · [跨窗口变更](../../../src/ui/sidebar-tools.js#L5032) · [恢复](../../../src/ui/sidebar-tools/installation.js#L508) |
| P0-3 | capability 差异不足以证明行为等价，通用 HTTP 缺应用级接收方授权 | 相同能力的新版可能改变数据访问、用途或传输目标。签名核验和执行前的敏感操作授权需分别成立。 [候选差异](../../../src/platform/chrome/update-notice-service.js#L194) · [HTTP 前端](../../../src/ui/sidebar-tools.js#L3428) · [HTTP Worker](../../../src/platform/chrome/context-menus.js#L1126) |

- **源码基线。** 路径 /Users/shopme/Documents/workspace/opendesk-browser，仓库 git@github.com:shopable-ai/opendesk-browser.git，分支 main。GitHub 直查、本地 HEAD 和 origin/main 均为 d4860368884bd8f48c148cfe888fd54f0cea4f9a，分歧为 0/0。R1 文档正文的较早 SHA 属历史观察。以下源码行号以本次固定提交为准。 [GitHub 固定提交](https://github.com/shopable-ai/opendesk-browser/tree/d4860368884bd8f48c148cfe888fd54f0cea4f9a)
- **收尾复查。** GitHub main 前进到 66173a84bdd4086c3c0503627598b5314363b9c0，本地 HEAD 仍为上述审计提交，分歧为 0/4。只获取 Git 对象，检查四个增量提交仅触及四份产品策略及市场研究文档。本次审计源码、测试、接续合同和架构索引无远端增量，固定源码结论适用于这次远端复查。 [GitHub 增量](https://github.com/shopable-ai/opendesk-browser/compare/d4860368884bd8f48c148cfe888fd54f0cea4f9a...66173a84bdd4086c3c0503627598b5314363b9c0)
- **工作区基线。** 开始时有 29 个已跟踪修改、3 个未跟踪文件，包含 Worker、Broker、Sidebar Host、扩展列表及样式和并行项目。使用 Git 对象追踪已提交源码，保留并行工作。市场实施账本已有历史证据，本报告放入用户指定的架构目录，由同目录索引引用。 [市场工作账本](../../framework/workstreams/app-market-r5.md)
- **执行状态。** 本轮核对源码和已有用例，完成独立子审与反方复核。新增方案均为设计。单元／集成执行、扩展构建、真实 Chrome／Native、生产正式通道、两个 Demo 和真实数据读回均为 **NOT_TESTED**。历史 Chrome 回执只计入对应历史候选。Chrome 官方文档直连及本地代理均超时，生命周期建议依据仓库源码和最低版本合同，官方参考链接留供实施复核。 [历史真实 Chrome 证据](../../framework/workstreams/app-market-r5.md)

## 2. 实际链路和自动更新现状

### 2.1 发现、人工提交与恢复

```mermaid
flowchart TD
    SC[官方源目录与固定包] --> BC[内置 Catalog 和 SHA]
    BC --> BP[可信首装意图或官方包审阅]
    RE[版本化 descriptor 和包] --> IX[离线密钥签发稳定渠道完整索引]
    IX --> SW[现有 MV3 Worker 发现服务]
    EV[Worker 装载、启动、安装、存储事件与可信列表请求] --> SW
    SW --> CACHE[签名、时效、高水位、发行身份核验]
    CACHE --> INV[Registry、来源、启停、原事务对账]
    INV --> UI[列表候选、角标及符合条件的提醒]
    UI --> DL[真实点击、fresh 核验和固定包下载]
    RE --> DL
    DL --> RV[可信更新审阅]
    RV --> IN[同一 Installer 和共享锁]
    BP --> IN
    IN --> TX[原市场日志及 Registry 和安装代际提交]
    TX --> RB[包、代际、来源和事务读回]
    TX --> RC[按原 operationId 核对未知结果并按证据收尾]
    RB --> INV
```

内置 Catalog 来自构建期发行资源。仓库另有 Stay Focus 专用的远端描述符及固定身份校验。 [Background](../../../src/entrypoints/background.js#L5) · [Worker](../../../src/sw.js#L39) · [官方目录](../../../src/sidebar-tools/official-catalog.js#L213) · [官方源目录](../../../official-tools/catalog.json#L1)

| 能力 | 判定 | 源码与证据边界 |
|---|---|---|
| Worker 批量发现与回读 | **已实现源码** | Worker 装载注册监听和初始核对。onStartup、onInstalled、相关 storage 变化和可信 UI list/fresh 触发。一次读取索引和本地安装快照，按工具取最高版本，核对来源、停用、事务及能力。更高的撤回／Host 依赖版保留原因。applied 需当前安装包、来源及 succeeded 日志。发现覆盖配置发行源中与已安装工具匹配的项。 [候选](../../../src/platform/chrome/update-notice-service.js#L148) · [监听](../../../src/platform/chrome/update-notice-service.js#L563) |
| 跨唤醒与定期检查 | **部分实现** | 本地索引高水位和通知状态可重读。内存去重、失败和过期 timer 随 Worker 生命周期重建，timer 只用于失效展示。Manifest 已有 alarms，任务、云控和管理策略等已有消费者。Worker 和更新服务无 Sidebar Tool 更新 Alarm 创建或消费。Chrome 扩展本体的 onUpdateAvailable 有独立提醒。 [Manifest](../../../manifest.json#L8) · [过期计时](../../../src/platform/chrome/update-notice-service.js#L41) · [任务 Alarm](../../../src/sw.js#L328) · [管理策略](../../../src/platform/chrome/managed-site-lifecycle.js#L16) |
| 签名、固定发行与包下载 | **已实现源码** | Ed25519 使用构建信任根。索引要求稳定渠道、完整快照、签发与失效时间（最长 24 小时）及大小上限。持久高水位拒绝回退、同序号异内容和同版本身份漂移。304 只能复用有效缓存。分发固定 Origin／路径、拒绝重定向、省略凭证、限时限大小。签名 descriptor 与 HTTP descriptor 比对，下载验原始字节 SHA-256、规范包、工具 ID／版本、能力与运行要求。 [索引合同](../../../src/marketplace/update-index.js#L84) · [高水位](../../../src/marketplace/update-discovery.js#L83) · [下载](../../../src/marketplace/distribution.js#L10) · [包复核](../../../src/marketplace/update-client.js#L78) |
| 生产在线启动与官方来源 | **因配置缺失无法运行** | production Origin、扩展 ID、获取链接均为空，内置更新签名公钥为空对象。开发通道声明 loopback，仍需隔离测试构建注入匹配 ID 和测试公钥。旧内置首装凭据通常含 marketId、版本、SHA。在线同源还需 sourceId、kind、channel、origin 与旧包读回。正式已部署产物及密钥轮换状态证据不足。 [配置](../../../src/marketplace/channel-config.json#L4) · [加载器](../../../src/marketplace/update-config.js#L7) · [构建配置](../../../scripts/market-channel.mjs) · [首装](../../../src/sidebar-tools/default-preinstall.js#L185) |
| 现有手动更新 | **已实现源码** | React 投影绑定 Worker 记录与已安装身份。真实行内动作再做 fresh 核验，调用原审阅。行内支持内置 Catalog 尚无的在线版。详情和菜单部分路径仍需 row.update／row.release，纯在线候选可能缺详情入口。细指针可见性、键盘焦点及当前运行版本为 NOT_TESTED。 [行投影](../../../src/ui/extension-center-model.js#L284) · [点击](../../../src/ui/react/tabs/tools.tsx#L98) · [可信重验](../../../src/ui/tool-shell.js#L241) · [详情／菜单](../../../src/ui/extension-center.js#L1034) · [现行通知合同](update-notification-r1.zh-CN.md) |
| 每应用开关、自动安装与行为准入 | **仅有设计，功能尚未实现** | 当前差异集中在 capability、来源和基础兼容。缺定期应用检查、确定性行为规则、每应用偏好、可信自动 Installer 准入和跨宿主编辑互斥。提醒状态、应用启停、预装政策各有独立语义。 [候选状态](../../../src/platform/chrome/update-notice-service.js#L194) · [人工 Installer](../../../src/ui/sidebar-tools/installation.js#L636) · [阶段设计](sidebar-tool-auto-update-and-runtime-security-r1.zh-CN.md) |

### 2.2 Installer、旧数据和 UNKNOWN

1. 侧栏审阅、市场可信审阅页和固定首装均调用现有 Installer。首装有自身可信意图。Installer 校验候选，先取每应用锁再取 Catalog 锁。在线更新在首条事务写入前再取更新索引锁复核快照。人工路径支持显式审阅来源替换，市场换包要求版本严格递增。 [侧栏调用](../../../src/ui/sidebar-tools.js#L5821) · [市场调用](../../../src/marketplace/install.js#L98) · [首装入口](../../../src/entrypoints/preinstall-intent.js#L8) · [锁与基线](../../../src/ui/sidebar-tools/installation.js#L636) · [版本限制](../../../src/ui/sidebar-tools/installation.js#L834)
2. 原事务写 reviewed／committing，提交包与新代际并逐键读回，写来源，完成特定模块或站点授权迁移，再写 succeeded。普通同 ID 升级沿用私有数据命名空间与启停记录。initialData 只在首次安装且键为空时写入。同字节 noop 不换代，实际换包轮换代际，旧实例失去特权。已知提交前失败保留旧包。跨多键与浏览器效果无法保证全程原子，提交后不明应显示待核对。 [命名空间](../../../src/ui/sidebar-tools/package.js#L14) · [多键读回](../../../src/ui/sidebar-tools/installation.js#L476) · [原日志](../../../src/ui/sidebar-tools/installation.js#L888) · [提交和收尾](../../../src/ui/sidebar-tools/installation.js#L1023)
3. Cookie 能力集合相同且旧记录身份匹配时可重绑授权。菜单存在旧动作全批准后接纳新增动作的分支。受管站点有专用同源范围迁移，LocalTasks 换代可撤销旧凭证，旧 Reading TOC／Stay Focus 有专用迁移。首轮自动应用排除这些路径。停用、卸载清理中、撤权未决延后。 [站点范围迁移](../../../src/ui/sidebar-tools/installation.js#L854) · [菜单与 Cookie](../../../src/ui/sidebar-tools/installation.js#L968) · [LocalTasks](../../../src/ui/sidebar-tools/installation.js#L1024)
4. reconcileMarketOperation 只读查原 operationId 的包、SHA、代际、来源和适用 Page 回执。recoverMarketOperation 受锁保护，只在证据充分时补原来源、原日志限定迁移和终态，无再次写包或导入 Page。恢复成功判定没有逐项重查所有可能同批提交的辅助授权／配置键。静态审计确认该核对缺口，真实部分持久化结果待测。后台默认只读对账，未知时保留原事务，使用既有可信恢复入口收尾。 [恢复路径](../../../src/ui/sidebar-tools/installation.js#L508) · [丢 ACK 用例](../../../tests/environment/app-market-r3.test.mjs#L198)
5. 当前人工审阅核对所在侧栏的 dirty／saving，停放实例也可保护。其他窗口换包时 storage 监听在提交后才介入。后台应用应在提交前与所有可信承载窗口互斥。应用自报 clean、Worker 重启后的空内存、提交后关闭窗口都无法证明可安全换包。 [人工末端核对](../../../src/marketplace/install.js#L98) · [现有 UI 栅栏](../../../src/ui/sidebar-tools.js#L6955) · [换包监听](../../../src/ui/sidebar-tools.js#L5032)

## 3. 运行时权限与敏感操作

### 3.1 执行链

```mermaid
flowchart TD
    P[安装包与能力白名单] --> I[已安装包和代际校验]
    I --> F[运行在 opaque origin 的 Sidebar Tool sandbox iframe]
    F --> B[OpenDeskTool 和 v2 SDK Bridge]
    B --> H[可信侧栏或独立应用页 Host]
    H --> L[受限信息和工具私有存储]
    L --> LS[Chrome storage.local 或当前页投影]
    H --> A[Worker Browser Host 与各专用 Authority]
    A --> G[真实 Sender、包、代际、能力、目标及适用授权]
    G --> D[固定 driver 或可信 UI 交付]
    D --> API[Chrome API、受控 HTTP 或固定服务]
    F -.-> S[浏览器原生沙箱和 CSP 约束下的 DOM 与文件选择]
```

包校验器维护 v1/v2 能力白名单。可信 Host 挂载 sandbox.html 并装入包。普通消息校验 opaque origin、窗口、实例和协议，敏感入口还可用闭包私有 MessagePort 和可信手势。Chrome Browser Host 再验实际 sender，读已安装包哈希、版本、启停状态和安装代际，只调用固定操作绑定。Foundation 中的 Page、Task 或专用 Authority 只承接已授权的委托。固定可信产品 UI 与沙箱入口须分别取证。声明一个名称无需假设具备原生权限。 [包声明](../../../src/ui/sidebar-tools/package.js#L11) · [沙箱](../../../src/sidebar-tools/sandbox.html#L1) · [Bridge](../../../src/sidebar-tools/bridge.js#L211) · [挂载](../../../src/ui/sidebar-tools.js#L2310) · [收包](../../../src/ui/sidebar-tools.js#L4453) · [Worker Host 入口](../../../src/entrypoints/context-menus.js#L1) · [执行校验](../../../src/platform/chrome/context-menus.js#L1009) · [有限绑定](../../../src/platform/chrome/context-menus.js#L595)

### 3.2 能力、执行点与覆盖缺口

| 操作或数据 | 真实执行链 | 当前授权与差距 |
|---|---|---|
| Cookie 元数据、敏感值、写入、清理、观察 | browser.cookies.* → Browser Host → authorizedCookie → Browser Cookie driver → chrome.cookies。values 与 write/clear 等能力独立，现场核对 origin、store、partition、grant epoch 和 Chrome 权限，写入和观察使用相应真实确认或专用准入。 | **已有可信强制授权。** 默认读取投影省略值。Cookie Editor 有可信全站流程。人工同源换包现可重绑旧授权，自动准入须独立验证用途、范围和外发行为。 [授权](../../../src/platform/chrome/context-menus.js#L429) · [驱动](../../../src/platform/chrome/browser-cookie-host.js#L349) · [迁移](../../../src/ui/sidebar-tools/installation.js#L968) |
| 密钥、认证数据与本机服务 | Cookie 账号同步由固定可信服务执行。LocalTasks 配对文件由可信页处理，固定适配检查端点、归属、凭证。Native managed service 另查连接和 Provider 代际。Cookie Editor 的另一条 HTTP 服务分支在工具私有空间持有应用会话并可提交给该服务。 | **分支各有自己的信任边界。** 通用 HTTP 省略 Chrome 隐式凭证，应用自有会话数据仍可能进入请求。配对和真实凭证读回未测。需要保护的服务凭证宜由已有可信服务持有并输出有限投影。 [Cookie 账号](../../../projects/cookie-editor/trusted/account-service.js#L204) · [LocalTasks](../../../src/platform/host/local-tasks.js#L31) · [Native](../../../src/native-agent/managed-service-client.js#L41) · [应用会话](../../../projects/cookie-editor/app/domain/http-services.js#L66) |
| 当前页、正文、书签、历史、截图、隐私元数据 | currentPage.read → currentPage.info → 当前页标题和 URL。page.clip／page.capture 等专用路径再校验目标文档和范围。浏览器书签、历史、截图和自有标签网络观察有独立 Host／driver，历史限可信入口，截图交付受可信侧控制。 | **混合。** 标题与 URL 当前基于能力／当前上下文读取，页面正文与其他能力适用各自的范围与真实手势检查。向外发送这些数据需单独授权。 [当前页投影](../../../src/ui/sidebar-tools.js#L2662) · [剪藏](../../../src/ui/sidebar-tools.js#L4348) · [书签](../../../src/platform/chrome/context-menus.js#L579) · [历史](../../../src/platform/chrome/history.js#L81) · [截图／观察](../../../src/platform/chrome/context-menus.js#L1188) |
| 应用私有数据 | storage.get/set → 可信 Host → 按 tool ID 隔离的 chrome.storage.local，检查代际、配额、锁和可选 ETag。v2 browser.storage 同样由 Worker 的固定别名转入 scoped driver。 | **已有强制所有权**，工具可按资格直接读取自己的数据，其中可能含用户笔记或文件派生内容。包声明未描述数据用途和外发范围。 [普通存储](../../../src/ui/sidebar-tools.js#L4386) · [Worker 绑定](../../../src/platform/chrome/context-menus.js#L616) · [存储写入](../../../src/ui/sidebar-tools/storage-state.js#L50) |
| 通用网络 browser.network.request 与 AI | network → 可信 Host（缺 Chrome 权限时请求）→ Worker verifyBrowserOwner → network driver → fetch，或受控 transport。当前以请求 URL 推导 approvedOrigin。HTTP 限时和回包大小、省略隐式凭证、限制头部、手动处理跳转。ai.generate 另有自己的可信确认和 Provider。 | **部分强制。** HTTP 有身份和 Chrome 权限约束，缺少应用、目的地、操作及数据用途联合授权。Manifest 已声明广泛 host 权限，当前实际放行仍依 Chrome 设置。受控 HTTP 与 AI 属两条外发路径。 [前端 HTTP](../../../src/ui/sidebar-tools.js#L3428) · [Worker HTTP](../../../src/platform/chrome/context-menus.js#L1126) · [实际请求](../../../src/platform/chrome/network.js#L60) · [AI](../../../src/ui/sidebar-tools.js#L2728) · [Host 权限](../../../manifest.json#L36) |
| 文件选择、导入、上传与 Native 文件 | 文件输入或拖放由用户提供 File。Cookie Editor UI 可在沙箱暂存并解析选中文件，写入 Cookie 另经 Host。所查通用 Sidebar Host 未见任意磁盘读写、文件枚举或通用上传 RPC。固定授权任务和专用 Native / 本机服务另走原入口。 | **存在用户介导的直接能力。** 文件选择提供本地读取资格或数据，后续出站须单独检查。通用 HTTP 的请求体可载入应用已拥有的内容，因此需要最终执行点授权。 [文件导入 UI](../../../projects/cookie-editor/app/components/CookieImport.jsx#L118) · [导入准入](../../../src/ui/sidebar-tools.js#L2952) · [公开能力合同](../../api/sidebar-tools.zh-CN.md) |
| 剪贴板与下载 | user.export 下文本复制/下载走一次性意图及可信 UI，后者调用 chrome.downloads.download。v2 的 browser.downloads.download 也用 user.export，经 Worker scoped driver 核验 URL、站点和调用者，返回自有 DownloadRef。 | **混合。** 文本导出有可信授权与大小/文件名限制。URL 下载虽为高风险，却缺独立手势要求。用户允许导出纯文本不足以授权后台 URL 下载。Chrome 处理远端重定向、凭证及最终落盘的事实为 NOT_TESTED。 [操作合同](../../../src/framework/sdk/browser-contract.js#L27) · [可信导出](../../../src/ui/sidebar-tools.js#L3786) · [URL 下载驱动](../../../src/platform/chrome/browser-downloads.js#L75) |
| 任务、计划、标签与浏览器设置 | tasks.open 导航。tasks.run/controllers.run 用既有固定目标和 Task Authority。计划、标签、代理等操作经 Browser operation registry、Chrome 权限与对应 driver。部分要求一次性意图，部分凭已安装能力和限定 owner。 | **按操作执行强制。** capability 是安装资格的一层。子任务、后台调度、固定一方服务和第三方沙箱的路由应逐项跟踪，首轮自动应用排除这些敏感执行路径及执行配置变化。 [公开任务合同](../../api/sidebar-tools.zh-CN.md) · [操作注册表](../../../src/framework/sdk/browser-contract.js) · [一次性意图](../../../src/platform/chrome/context-menus.js#L1136) |

### 3.3 沙箱内直接能力和可信提示的覆盖

- **源码高置信度。** Manifest 注册沙箱并限制 sandbox allow-scripts，页面还叠加更紧 CSP，connect-src none，外部脚本／资源、子嵌套和表单受限。工具可操作自己的 DOM 和内存，读取用户已选文件，并接触 Host 已释放的数据。应用 iframe 没有可信扩展 API 身份。 [Manifest](../../../manifest.json#L61) · [页面 CSP](../../../src/sidebar-tools/sandbox.html#L1)
- **导航边界尚待原生证明。** 宿主对已初始化 iframe 的下一次 load 关闭旧实例，属于事后观察。源码无法证明全部自导航、链接和浏览器原生行为均在目标请求发出前被拦住。真实 Chrome 应使用无敏感数据的隔离测试接收端，观察连接、导航、表单、资源、弹窗及浏览器下载边界。若仍会产生未预期出站，先限制该执行边界，再扩大自动更新包范围。CSP 对直连的限制也无法覆盖合法 Host 传输已交给应用的数据。 [宿主导航](../../../src/ui/sidebar-tools.js#L2310) · [Chrome 沙箱](https://developer.chrome.com/docs/extensions/reference/manifest/sandbox)
- **界面确认与执行凭据。** 通用 ui.confirm 的结果是业务选择回执。敏感操作使用固定 Host 的授权信息、原真实 Chrome 手势和最终 driver 复核。缺少统一授权的 HTTP、URL 下载等按工程缺口登记。请求是否造成真实副作用依执行回执和接收端证据判定。 [普通确认](../../../src/ui/sidebar-tools.js#L4776) · [可信确认入口](../../../src/ui/sidebar-tools.js#L1135) · [意图消费](../../../src/platform/chrome/context-menus.js#L1136)

## 4. 最小自动更新合同

### 4.1 来源、版本与确定性行为准入

一次自动应用需要同时满足下表。用户开关是一项输入，每次尝试仍重验其他条件。风险暂停只影响自动应用，已合法审阅安装的应用继续按原运行合同使用。

| 条件 | 首轮判定与失败动作 |
|---|---|
| 同一可信官方来源 | 旧包、旧代际和原 provenance 完整，marketId、sourceId、kind、channel、精确 Origin 匹配。候选由该通道当前允许的构建信任根签发。内置目录、本地同 ID、缺记录或来源漂移进入用户来源审阅。R3 Demo 使用真实签名审阅建立旧版 pin。 |
| 签名、包字节、版本 | 复用索引签名、时效、高水位、固定 descriptor、SHA-256、规范字节和包身份规则，只接收严格更高且仍 published 的 package 发行。禁止同版本换包、回退、自动选用被更高撤回候选遮蔽的版本。签名、摘要或身份不符直接拒绝该候选。 |
| 能力、敏感权限与数据流 | 首轮只批准明确登记的网页笔记旧基线，比较本机已安装规范包和候选规范包。只允许 version 和按纯文本渲染的 description 变化。JS、HTML、CSS、依赖、资源、能力、可执行声明、运行版本及其余规范字段完全一致。未知字段及任何超范围差异转人工审阅。版本的 PATCH 段、发行文案、开发者承诺或 AI 分数均不足以放行。 |
| Host 与数据 | 验证候选对应实际 Browser/SDK 包合同。首轮两包均为无 Page 模块、固定 Controller、后台、站点策略和权限迁移的网页笔记，存储读写和 ETag 逻辑完全一致，升级不触发 schema 迁移或 bootstrap 数据写入。新增迁移需原事务内独立证明或转审阅。 |
| 安装和活跃状态 | 偏好已开启、应用有效且启用、无待清理或未决撤权、无同应用 UNKNOWN、同宿主活动锁可取得。提交前再查原 Registry、来源、实际代际、偏好修订及当前索引。任一身份漂移停下重查。 |

判定回执绑定规则版本、旧摘要、新摘要、来源、签名快照序号与 payload SHA、结果和原因。私有数据、凭证、草稿和网络请求体不进入回执。后续可扩展经过校验的非执行资产差异及机器证据，未知行为继续走已有审阅。站点授权只在原合同已明确定义且核实等效时延续。首轮不移植敏感授予。

### 4.2 单一调度、提交锁和重启

- **调度。** 由现有更新服务同步注册一个专用 Alarm 消费者，Worker 装载时先核查并在缺失或配置不符时补建。启动／Alarm 只提供唤醒，合并同时检查。初始间隔建议 12 小时，受索引有效期、续签 SLA、可容忍发布延迟和实际网络成本约束。到期走 fresh 网络核验，不能被未过期缓存短路。用户显式刷新沿用可信入口。离线、429/503 用有上限的退避及抖动，支持的 Retry-After 受限使用。正常返回以签名缓存和服务时效为准。睡眠或关机跨过多个周期时合并为一轮，禁止补跑每个周期。告警和 retry 时间应可跨 Worker 重启读取。源码基线最低 Chrome 138，验收覆盖该版本及当前稳定版，避免依赖更晚版本的持久化字段。 [现有发现缓存](../../../src/marketplace/update-discovery.js#L164) · [Chrome Alarms](https://developer.chrome.com/docs/extensions/reference/api/alarms) · [Worker 生命周期](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)
- **活动互斥。** 推荐每应用复用扩展 Origin 的 Web Locks 实现可信宿主持有的共享活动锁。侧栏、独立页及停放实例在挂载或恢复前取得共享锁并重验包/代际，待 Host 卸载且在途工作结清再释放。更新尝试取非等待的排他活动锁，失败即 deferred。活动锁在原 tool → catalog → 更新索引锁之前取得。应用运行中的普通存储写仍用原 tool 锁。新宿主等锁后重验，使提交和编辑无法交叉进入。上下文失联、未知保存、受支持性未知均延后。Chrome 跨 Worker/页面锁释放和 suspension 行为需同候选实测。 [当前跨窗口监听](../../../src/ui/sidebar-tools.js#L5032)
- **提交。** 锁外发现、下载、计算比对。Worker 内部可信入口把经封闭校验的准入证明交给原 Installer。UI、市场网页、沙箱消息均不能传入自动准入标记，人工入口仍要求原真实审阅和消耗路径。自动日志在原 ledger 表达授权模式、规则与原 operationId，阶段字段不伪造人工 reviewed。原事务首写前及实际 Registry 提交边界重新核对当前发布状态，提交边界持更新索引锁覆盖最后读回和原包写入。期间无网络 RPC。偏好写入与 Installer 共用每应用锁，明确顺序并验证无锁逆序。已被接受的撤回在 Registry 提交前生效。提交完成后的撤回走现有治理/后续操作，禁止隐式降级。 [现有索引栅栏](../../../src/ui/sidebar-tools/installation.js#L645) · [首条日志](../../../src/ui/sidebar-tools/installation.js#L899) · [Registry 写入](../../../src/ui/sidebar-tools/installation.js#L1023)
- **恢复。** 同一工具跨时间只允许一条未决原事务。竞争触发合并，先按日志查原 operationId。已确认的临时下载失败可重查。明确的提交前失败保留旧版本和数据。崩溃、丢 ACK 和部分持久化进入原事务核对。只读查版本、原始身份、代际、来源及受影响键，证据足够时使用原受锁收尾路径。检查在首写前、首写后未换包、包写已落地、来源写后未终态等切点。任一点证据不足时保持 UNKNOWN，保留用户手动恢复入口。 [现有恢复](../../../src/ui/sidebar-tools/installation.js#L508)
- **生产供给。** 原 CI 晋升的是制品，部署需让固定版本包与 descriptor 可读回，再由独立 release key 签发快照，按单调 sequence 原子切换渠道指针。最长 24 小时的索引即使无新版本也要续签。当前实现首先用公钥配置验旧 envelope，轮换要保留受控的历史验签能力并明确区分可签发新快照的 key。Origin 换址需信任迁移。历史容量达到 4096/单快照 256 可阻断含新版本的撤回快照，生产前评估生命周期，测试容量迁移与原高水位不丢失。网站初装有未绑定在线签名索引的 descriptor 路径，生产若对外承诺统一签名发行，应在该路径取得同一快照证明。制品执行仍遵循产品 MV3 与 Web Store 审核合同，签名本身不决定商店合规。 [发布顺序](app-market-website-r5.zh-CN.md) · [签名脚本](../../../scripts/sign-market-update-index.mjs) · [轮换与容量](../../../src/marketplace/update-discovery.js#L55) · [市场审阅](../../../src/marketplace/install.js#L98) · [Chrome MV3 要求](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)

### 4.3 偏好和状态模型

| 状态数据／层 | 存储建议与语义 |
|---|---|
| 用户偏好 | 建议独立可信 Chrome storage.local 键 opendesk.sidebar-tools.auto-update-preferences.v1。每 tool ID 存显式 on/off、写入修订及对应来源谱系。缺记录表示默认。仅同源可信基线且支持该更新策略的官方安装有效默认开。第三方首期默认关，显式 on 仍受支持范围约束。显式关跨正常升级、Worker 重启和工具停启保留，换源不承接旧 on 的资格。卸载按实例清理，明确同来源重装如何保留 off。建议保留 off 到用户主动更改。包、iframe、提醒字段和普通市场消息无写入权限。损坏和未知时显示无法核对，后台暂停此应用自动应用。 |
| 检查状态 | 单一 Worker 持久化最近真实联网尝试、成功时点、下一次可检查时间及退避。来源事实仍读现有 verified-index 高水位。只存调度最小字段。短期运行通过单飞合并，不需独立应用数据库。 |
| 候选和执行 | 现有通知记录继续表达 available/review_required 等。自动投影单列 candidate、eligible、deferred、review_required、blocked、installing、unknown、applied。deferred 有活动/停用/退避等原因，blocked 有来源核验失败/兼容不足等原因。installing、unknown、applied 以原 operationId、真实包和来源读回为准。无可信候选时清除旧可执行投影，保留必要失败原因。 |
| 用户入口 | 现有应用详情显示「自动更新」及有效状态。行内和详情共享同一份已核验候选，显示当前版、候选版、来源、精确差异或延后原因，保留人工审阅和原角标。沿用共享状态/Toast，11 月 30 日已移除的独立历史与提醒设置不恢复。 [现行通知合同 §9](update-notification-r1.zh-CN.md) |

### 4.4 运行时授权合同

R4 建议从真实存在的 browser.network.request 开始，为首个敏感接收方数据提交闭环增加可信授权。可信 Host 以已规范化的实际操作生成说明，显示调用应用、当前版本、数据类别、方法、精确 Origin、用途、后果和授权有效期，避免显示凭证和正文。首轮只支持「仅本次允许」和「拒绝」。发送任意应用字节时，应用自报无敏感数据不能降低权限要求。首个 Demo 使用 Host 可识别的数据类型和合成测试笔记，经批准的测试接收端有可核对回执。真实的 Chrome optional 权限仍由 Chrome 处理。

复用现有 requestBrowserClick、严格 sender 核验和一次性 intent 通道。意图绑定 Profile、tool ID、当前包 SHA、install epoch、host/tool 实例、规范化操作、参数摘要、数据类、精确目标及短期到期时间。可信动作签发，Worker 原子消费，实际传输前复核当前应用、授予、目标和权限。拒绝、过期、关闭、换代、撤权或目的地变化及时断开待决请求。允许一次后重复参数也需新授权。已经提交且结果未知时仅核对原请求/回执。后续若引入持续授权，新增可查看、撤销、有期限的精确范围，比对新版本用途再决定延续。网络重定向和其他外发通道各自完成强制边界后再扩大覆盖。 [原可信动作入口](../../../src/ui/sidebar-tools.js#L1135) · [Worker 意图消费](../../../src/platform/chrome/context-menus.js#L1136) · [driver 最终请求](../../../src/platform/chrome/network.js#L60)


## 5. 独立复核、反方审计与方案评分

复核由四个独立 Codex 子审分别负责安装与一致性、运行时安全、产品/QA、MV3/供应链，主审复读关键路径并整合。以下反例均为静态设计推演，置信度针对源代码，实际故障和 Chrome 行为依矩阵执行。

| 独立视角／反方问题 | 证据与结论 | 修正后准入 |
|---|---|---|
| **MV3 与 Service Worker**。定期唤醒会发现新发行吗？ | 高。启动普通 reconcile 可命中未过期缓存，内存 timer 也会随 Worker 停止。 [发现服务](../../../src/marketplace/update-discovery.js#L164) | 唤醒时读持久节流状态，到期触发 fresh。测试睡眠、进程重启、缺 Alarm 及重复触发。 |
| **平台权限架构**。开关是否扩大原授权？是否存在绕过 Host 的出站边界？ | 高。HTTP 只依安装级 network 和当前 Chrome 权限。自导航的 Host 检测发生在 load，实际网络前置阻断待测。Cookie 与菜单保留还有各自的范围问题。 [HTTP](../../../src/platform/chrome/context-menus.js#L1126) · [导航](../../../src/ui/sidebar-tools.js#L2310) | 首轮双包执行面完全一致，排除复杂授权与迁移。R4 在实际传输前绑定可信一次授权，原生沙箱边界单独验证。 |
| **安装与一致性**。Worker 重启会重复安装吗？ | 高。原 journal 支持读回与收尾，现有快照检查止于首条日志前，部分辅助键恢复缺覆盖。 [首写](../../../src/ui/sidebar-tools/installation.js#L899) · [恢复](../../../src/ui/sidebar-tools/installation.js#L508) | 实际 Registry 边界重验撤回与偏好。每工具单一未决事务、同一 ID 对账。只读不明保持 UNKNOWN。 |
| **产品与用户授权**。跨窗口是否覆盖草稿？详情是否看得到差异？ | 高。当前人工保护在所在侧栏，其他窗口提交后才监听。详情与在线行内候选有不对称。生产场景可见性待测。 [监听](../../../src/ui/sidebar-tools.js#L5069) · [详情入口](../../../src/ui/extension-center.js#L1034) | 活动期间保守延后，原详情呈现同候选和原因，开关与手动更新独立。 |
| **QA**。版本数字能证明同源、数据保留或实际完成吗？ | 高。旧测试证明有限场景，核对实际包、来源、代际、原事务及应用读回才有端到端证据。 [原签名集成用例](../../../tests/environment/market-update-discovery.test.mjs#L193) | 正负链路分 Profile。记录网络、字节、Registry、日志、UI 和真实存储结果，分开标示历史、Node、真实 Chrome 和生产通道。 |
| **市场运营与供应链**。来源漂移、同版本换包、人工瓶颈及 AI 过度依赖？ | 高。已有高水位与同版本保护，缺生产密钥，轮换和撤回有容量与可用性条件。人工签字无法证明提交时无编辑，AI 无法证明授权和发布快照当前性。 [高水位](../../../src/marketplace/update-discovery.js#L83) · [运营合同](sidebar-tool-auto-update-and-runtime-security-r1.zh-CN.md) | 机器验证普通发行，资格不明进入用户审阅，个别证据事件进入治理。R5 后续可提供可回溯分析，首轮流程不依赖 AI 或人工逐版签字。 |

评分为修正后方案设计判断。各维度 1–5，5 表示工程/维护成本最低或相应能力最强。权重为工程成本 10%、安全 40%、体验 15%、维护 10%、兼容 10%、扩展 15%，匹配用户把安全边界和长期分阶段推进放在首位的目标。总分是各维权重乘评分/5，实施实测成绩为 NOT_TESTED。

| 排名／方案 | 工程 | 安全 | 体验 | 维护 | 兼容 | 扩展 | 加权 | 主要扣分 |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| 1 · D，C + 可信运行时敏感授权 | 2 | 5 | 4 | 3 | 3 | 5 | **83** | 需要改 Host/driver 并在 Chrome 验原生交互，新增确认可能打断敏感流程。原 consumers 需要按实际调用分步迁移。 |
| 2 · C，统一调度 + 可信发行基线 + 风险变化检测 | 3 | 4 | 5 | 4 | 4 | 4 | **81** | 可交付窄范围自动应用，但不能处理已安装应用在运行时的新接收方授权。需维护行为合同和密钥生命周期。 |
| 3 · B，统一调度 + 每应用策略 | 4 | 2 | 4 | 4 | 4 | 3 | **61** | 定时发现体验改善。没有双包风险基线时，“符合条件自动安装”无法可靠执行。 |
| 4 · A，只增加每应用开关 | 5 | 2 | 2 | 5 | 5 | 1 | **55** | 成本最低且偏好可测试，用户仍需手动检查和更新。开关单独交付时要说明实际生效阶段。 |

D 复用 OpenDesk 已经具备的 Worker、发行核验、Installer、可信 UI 和 scoped drivers，在 R3 先获得方案 C 的可验证收益。R4 的成本集中于明确敏感操作和真实执行时点，逐 API 交付能限制对兼容性的影响。发布者、用户安装审阅、运行时用户和平台治理各持其本来决定。

## 6. 分阶段文件清单

路径按本次 main 定位。「新」为拟议文件。保持原 Registry、来源、通知和操作日志为各自事实 owner。R1–R4 按顺序实施和取证，R0 只交付文档。

| 阶段 | 预计修改或新增 | 各文件职责 |
|---|---|---|
| **R1 · 偏好** | 新 src/sidebar-tools/auto-update-preferences.js · src/platform/chrome/update-notice-service.js · src/ui/extension-center.js · src/ui/react/tabs/tools.tsx · src/ui/extension-center-localization.js · 新 tests/environment/sidebar-tool-auto-update-preferences.test.mjs · tests/environment/update-notice-ui.test.mjs | 新模块只读写可信偏好、来源谱系和修订。Worker 提供同一可信 RPC 入口。详情读取和保存带版本/来源/代际的目标，展示可靠回执。测试默认、显式关闭、旧 Profile 同源升级保留、目标变化、损坏、隔离 sender 与手动入口。R1 开关文案说明自动应用尚未启用。 |
| **R2 · 调度发现** | 新 src/platform/chrome/sidebar-tool-update-scheduler.js · src/platform/chrome/update-notice-service.js · tests/environment/update-notice-service.test.mjs · 新 tests/environment/sidebar-tool-update-scheduler.test.mjs | 原 Worker 初始化时挂单一调度器，沿用当前 discovery 实例与状态投影。持久化冷启动检查、退避、fresh 核验和去抖。不改变当前 manifest 的 alarms 声明。 |
| **R3 · 同源自动应用** | src/marketplace/update-client.js · 新 src/sidebar-tools/auto-update-admission.js · 原 src/ui/sidebar-tools/installation.js · src/platform/chrome/update-notice-service.js · 新 src/sidebar-tools/update-activity.js · src/ui/sidebar-tools.js · src/ui/extension-center-model.js · src/ui/extension-center.js · tests/environment/market-update-admission-audit.test.mjs · tests/environment/extension-inline-update-r4.test.mjs · 新 tests/environment/sidebar-tool-auto-update-install.test.mjs · 新 tests/framework/sidebar-tool-auto-update-native.test.mjs | 拆出同一下载/验证逻辑的 Worker 可调用部分，保留人工 client。新增封闭准入规则、可信活动锁与原日志自动模式。Installer 共用原提交及恢复。详情与行内消费同一候选。定向验证撤回切点、活动锁、丢 ACK、来源和版本身份、两个宿主及数据业务读回。 |
| **R3 · Demo 制品和生产配置** | Demo fixture 放 projects/quick-notes/tests/fixtures/auto-update/（新）。测试渠道复用 scripts/build-official-tools.mjs、scripts/market-release-snapshots.mjs、scripts/build-market-site.mjs、scripts/sign-market-update-index.mjs。生产配置落 src/marketplace/update-config.js、src/marketplace/channel-config.json，仅在真实发布批准、信任根和 Origin 齐备后。 | 测试包与公钥绑定隔离构建。若未来晋升正式包，在原 owner 修改 projects/quick-notes/tool.config.json、projects/quick-notes/quick-notes.opendesk-tool.json 和原发行快照。生产发布前另核对 src/marketplace/install.js 的网站首次安装是否绑定签名证明，按已批准发布范围修订。 |
| **R4 · 运行授权** | src/ui/sidebar-tools.js · src/platform/chrome/context-menus.js · src/platform/chrome/network.js · src/framework/sdk/browser-contract.js · docs/api/sidebar-tools.zh-CN.md · 新 tests/environment/sidebar-tool-network-consent.test.mjs · 扩充 tests/framework/sidebar-tool-auto-update-native.test.mjs 和 Demo fixture | 原可信点击/单次 intent 中绑定精确接收方与数据类别。Worker 在真实 transport 前消费和复核。按消费者逐步扩大，保留既有强制授权与已审阅旧包的运行资格。真实端到端验证先覆盖受控的网页笔记发送链。 |
| **R5 · 明确延期** | 当前无需增加文件 | AI 仅产生可复核证据。平台投诉、人工安全工作台、全 API 扫描与新信任系统由后续范围决定。 |

## 7. 首个官方端到端 Demo 与验收矩阵

### 7.1 工具与两个版本演进

选官方 **网页笔记 quick-notes**。固定提交的官方源目录标记 preinstalled，配置 v1、1.1.12，能力为 storage.local、currentPage.read、tasks.open。应用实际读 notes 与 ETag，兼容旧 note，保存后条件清理旧记录。原宿主在应用命名空间写入并读回。保存、重新打开、跨窗口和重启都可从真实入口检查。 [官方目录](../../../official-tools/catalog.json#L26) · [工具配置](../../../projects/quick-notes/tool.config.json#L1) · [笔记读写](../../../projects/quick-notes/src/main.js#L189) · [Host 存储](../../../src/ui/sidebar-tools.js#L4386)

1. **安全更新。** 用独立 CFT/Profile 和候选扩展 ID、隔离测试公钥及固定 HTTP 开发 Origin。从内置预装开始，通过现有行内审阅安装第一个严格递增的在线签名版本，明确审阅来源变化。这一版作为自动应用的旧基线，安装后读回完整在线 provenance。保存两条合成笔记，再记录数据摘要和版本。发布严格递增的候选，只改版本与纯文本描述，固定包和 descriptor 先可读取，再签名更新索引。关闭应用与管理页，等待真正 Alarm 触发，核对期间没有审阅或安装动作。先读回版本、SHA、来源、换代和原事务成功，再从详情确认版本及描述，从工具确认旧笔记及后续编辑、保存和重启读回。
2. **需审阅更新。** 使用独立场景，从同源基线发布 v2 候选，加入 network 能力以及显式的「发送所选测试笔记」操作，其他数据逻辑和命名空间兼容。后台发现且暂停自动应用，详情展示新的运行要求、外发动作、数据类别和测试接收方。用户沿原可信更新审阅完成升级，此刻接收端仍应是零请求。实际尝试发送时走 R4 可信授权。拒绝时零请求，同意一次时收到唯一匹配的合成记录。真实 Chrome 测试与生产发布使用各自渠道和凭据。

### 7.2 测试矩阵

以下均为后续需要执行的证据，本轮统一 **NOT_TESTED**。

| ID | 场景 | 观察与断言 | 证据层 |
|---|---|---|---|
| AU-01 | 同来源签名旧版 → 发布安全新版 → 用户无点击 → Alarm 检查 → 自动应用 | 捕获真实索引请求、序号和包字节 SHA。Registry 版本和 SHA 新、来源同、installEpoch 只变一次、原 op 成功，可信 UI 显示新版。关闭侧栏仍完成。 | HTTP 集成 + 真实 Chrome |
| AU-02 | 数据延续和下一次编辑 | 同命名空间笔记 ID、文本、关联页及顺序一致。业务 UI 读回。继续条件保存，重启后再次读回全部记录。日志只保留合成数据摘要。 | 真实 Chrome + 数据读回 |
| AU-03 | 开关关闭、旧 Profile、本地同 ID、停用/重启 | 关闭持久，后台仍发现，真实手动审阅可用。非在线 pin、本地包、停用与清理中均无自动事务。合法已安装旧版本仍可打开。 | 单元 + 真实 Chrome |
| AU-04 | Worker 初启、睡眠、Alarm 消失、缓存未过期、重启并发 | 缺失 Alarm 补建。到期访问网络。多个唤醒合并到一次检查。离线、429/503 和 304 的状态可解释。不影响旧应用。 | 集成 + 真实 Chrome 138/稳定版 |
| AU-05 | 签名／SHA／包尺寸／身份错误、同版换包、Origin 换址、过期或回放 | 快照或候选拒绝，同源不漂移，旧 Registry/SHA、授权与数据无改变。Origin 变化导向来源审阅。被撤回发行无法消费旧审阅。 | 签名及事务集成 |
| AU-06 | 两个窗口、停放草稿、保存未结、刚开始打开 | 安装延期，现有编辑保持可用。关闭或结清，再等合格检查完成一次。覆盖独立页和 Side Panel 的竞争。 | 集成 + 真实 Chrome |
| AU-07 | 检查后撤回、修改开关、启动手动与后台竞争 | Registry 写前读到当前快照与偏好。已撤回或关闭时不换包。产生竞争时以原共享锁和原事务唯一结算。 | 切点集成 + 真实 Chrome |
| AU-08 | Worker 在日志前后、Registry 写后 / ACK 不明时终止 | 读原 operationId、包、代际、来源。无第二次 Registry 写入或业务效果。无法确认时保持 UNKNOWN。测试明确提交前失败与部分写入。 | 故障注入 + 真实 Chrome |
| AU-09 | 增加能力/数据接收方 | 只出现待审阅和具体差异。取消保持旧包，再由真实可信点击升级，安装本身零外发。 | 集成 + 真实 Chrome |
| AU-10 | 更新后拒绝、允许一次、过期、撤权、换代、重复与跨应用 | 拒绝零请求。仅精确授权可产生一次测试接收回执。过期或撤销后无后续请求。已发 UNKNOWN 按原请求核对。 | Host 集成 + 接收端计数 + 真实 Chrome |
| AU-11 | 沙箱和原生边界 | 用合成数据及隔离 HTTP endpoint 检查 CSP、导航、文件选择、弹窗和下载边界。真实允许和拒绝均有可观察回执。 | 真实 Chrome |
| AU-12 | 正式线上通道 | 核对独立发布候选的扩展 ID、正式 Origin、信任根、签名快照续签、SHA、回执和原生数据读回。此项需已配置正式渠道和相应发布授权。 | 生产通道 |

现有市场集成覆盖真实本地 HTTP 加模拟 Chrome API 的人工路径及首条事务日志前撤回。历史真实 Chrome 有网页笔记手动升级和业务读回。它们适合作为驱动和回归基线。首个自动应用真正成功以同候选 AU-01 与 AU-02 联合为准，AU-03 至 AU-11 给出对应拒绝、并发和授权证据，AU-12 单独记。 [签名人工路径](../../../tests/environment/market-update-discovery.test.mjs#L193) · [撤回](../../../tests/environment/market-update-admission-audit.test.mjs#L93) · [历史实机用例](../../../tests/framework/app-market-r3-native.test.mjs#L846)

## 8. 可复制的 Codex R1 实施提示词

```text
在 /Users/shopme/Documents/workspace/opendesk-browser 的现有 main 完成 Sidebar Tool 自动更新 R1（每应用自动更新偏好）。GitHub 仓库为 shopable-ai/opendesk-browser。开始实查 origin/main、HEAD、远端和全部未提交改动，保护并行文件、服务和输出。R0 上次固定证据为 d4860368884bd8f48c148cfe888fd54f0cea4f9a，以本轮重查为准。

完整读取 docs/architecture/browser-framework/sidebar-tool-auto-update-and-runtime-security-r1.zh-CN.md 和 docs/architecture/browser-framework/sidebar-tool-auto-update-r0-source-audit.zh-CN.md。按审计第 4.3、6 节，复用信任来源及原可信更新 RPC，在现有「扩展 → 应用详情」交付独立 Auto Update 偏好。每应用存显式 on/off、修订和来源谱系。官方安装仅在来源 pin 与可信、已支持的基线成立时有效默认开启。继续保留显式关闭、已有数据、原启停及手动更新。第三方、旧内置、来源不明、记录损坏及 UNKNOWN 按原审阅和失败语义处理。写入只接受原可信宿主当前安装身份，在每应用现有锁下重读并回执。关闭后仍可查看和审阅更新。详情说明自动应用尚未交付。

优先检查真实详情入口、现有行内更新与旧 Profile，最小改动后验证读写、重启保留、显式关闭覆盖默认、不同来源不串用、目标代际变化拒绝、坏存储/未知回执、关闭后手动审阅、键盘及状态回执。使用现有 dev watcher 和目标宿主，专项 Chrome 证据依原扩展测试合同。区分源码、测试、构建、真实 Chrome、生产配置和实际数据状态，缺项标 NOT_TESTED。

完成标准是可信详情持久化结果可读回且不影响原手动更新。停在 R1。R2 Alarm、R3 Installer 自动事务和测试签名 Demo、R4 运行时敏感授权、R5 AI 均按审计顺序后续独立交付。保留原 Installer、Registry、签名/来源及手动审阅合同，范围仅 Sidebar Tool。历史提醒设置面板、Page Program 和 Controller Task 不纳入。把实际文件、运行命令、受影响行为、结果与未验证项写入本工作流证据。工作区冲突按文件协调，不创建其他分支、worktree 或 PR。
```
