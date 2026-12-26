# 提示词快捷栏和阅读目录为什么会出现不同的授权提示

**快捷栏复用 Browser 已获准加载的固定内容脚本。阅读目录的网页代码随应用独立更新，运行时还需要 Chrome 开放用户脚本能力。** 两者都能操作 DOM，差别在于网页代码由谁交付、在哪个范围运行。

以同一个 ChatGPT 页面为例。假设宿主已获准访问所有 HTTP(S) 网站，两个工具均已有效安装且启用。即使「允许运行用户脚本」关闭，快捷栏仍可能显示，阅读目录则可能提示“网页目录待开启”。另一个常见排查点是网站范围。当前阅读目录默认核对**整个 HTTP(S) 匹配范围**，如果只放行 ChatGPT，组合包的网站预检就可能失败。

这是按源码推演的例子。**尚未复现用户所说的“允许注入”弹窗**，不能据此认定用户当时缺少哪一项权限。也不能从快捷栏没有弹窗推断它跳过了安装或权限检查。

| 项目与仓库版本 | 网页代码从哪里来 | 首次需要什么 | 再次访问或调用时复用什么 |
| --- | --- | --- | --- |
| [提示词快捷按钮](../../../projects/prompt-shortcuts/tool.config.json)（下称快捷栏）1.1.30 | Browser 固定内容脚本，顶层文档的 `ISOLATED` 世界 | 宿主有实际网站访问权，已安装工具具备 `page.prompts`，工具和网页按钮开启，命中规则 | 符合条件时显示，内置站点无需再批一次。点击后复查目标，只追加草稿，不发送 |
| [阅读目录](../../../projects/reading-toc/tool.config.json) 1.1.22，网页修订 22 | 组合包 `page.module`，由 `chrome.userScripts` 在 `USER_SCRIPT` 世界运行 | 父应用安装和网页范围审阅、Chrome 网站访问。网页运行还需用户脚本开关及有效注册 | 复用同一安装的有效批准，每个匹配的新文档重新验明身份。关闭侧栏后仍可运行 |
| [BookFree](../../../projects/bookfree/extension/manifest.json) 1.1.0 | 独立 MV3 扩展，自有后台按需调用 `chrome.scripting.executeScript` | 它自己的 `scripting` 和目标 Amazon 站点的访问权 | 同一扩展按操作核对目标文档。没有继承 OpenDesk 授权，也不需要用户脚本开关 |

本文解释[网站权限与安装后可用规则](site-permission-onboarding.zh-CN.md)、[安装一次、运行时校验的合同](install-once-script-authorization-r3.zh-CN.md)和[应用内网页模块 API](../../api/sidebar-tool-page-module.zh-CN.md)。其中关于阅读目录的旧固定脚本示例按历史版本理解，当前路径以组合包和现行入口为准。

## 首次使用时，哪些授权已经发生

1. **Chrome 网站访问。** 安装或更新 Browser 时，[根清单](../../../manifest.json)声明 `host_permissions: ["<all_urls>"]`、`scripting` 和 `userScripts`。Chrome 可以限制实际网站访问，内部页等受限目标仍不可用。这些扩展级能力属于宿主，侧栏沙箱不能直接调用。
2. **OpenDesk 安装审阅。** 手动导入或市场安装时，在原审阅界面核对来源、版本、能力和自动运行范围。取消就不提交。另有默认预装路径，[目录](../../../official-tools/catalog.json)把两者都标为 `preinstalled`。全新安装且没有旧记录时，[Worker](../../../src/entrypoints/preinstall-intent.js)可创建[预装记录](../../../src/sidebar-tools/preinstall-intent.js#L23)。[预装器](../../../src/sidebar-tools/default-preinstall.js#L185)按计划调用同一安装器，无需用户逐包确认。快捷栏可由 Worker 完成预装，目录须等[接入 Page 服务的宿主](../../../src/ui/sidebar-tools.js#L5557)接手，缺网站权限时保留待处理状态。已有用户记录或宿主升级不能据此推定两者都已预装。
3. **OpenDesk 运行授权。** 安装器记录真实工具包，宿主另存启停状态。未写停用记录时默认启用，损坏记录拒绝准入。动态模块还要有与父包绑定的 Page 授权。每次检查当前身份和授权是否有效，不新增通用“启用”步骤，也不要求与最新市场发行版本或摘要相同。
4. **Chrome 用户脚本开关。** 这是 Chrome 138+ 针对当前浏览器扩展的设置，适用于该扩展的动态用户脚本。清单声明和站点许可都不能代开。已打开时其他已获批模块可复用这个开关，各自的安装授权和网站范围仍要独立核验。
5. **业务动作。** 自动展示快捷栏不授权发送消息，目录自动索引也不触发主动跳转。点击快捷按钮或章节已经表达本次意图。敏感操作仍按[统一确认合同](confirmation-and-feedback.zh-CN.md)审阅目标和后果，普通确认框不能授予 Chrome 或宿主权限。

**什么时候才请求 Chrome 网站权限？** [安装器](../../../src/ui/sidebar-tools/installation.js#L50)按包计算权限。[本地审阅](../../../src/ui/sidebar-tools.js#L5802)与[市场审阅](../../../src/marketplace/install.js#L192)复用 [`createChromePermissionConsent`](../../../src/platform/chrome/permission-gate.js#L74)。`prepare` 用 `permissions.contains` 逐项预查，[确认点击](../../../src/ui/sidebar-tools.js#L6578)中的 `confirm` 只对缺项同步发起 `permissions.request`，已齐全则只复查。用户拒绝后返回 `E_PERMISSION`「未授予新增访问范围；原安装保持不变」。观察结果失效时重新检查。日常访问、切换标签和读取目录都不应自动弹权限申请。

## 谁把控件放进网页

### 快捷栏由 Browser 固定代码挂载

1. [清单中的内容脚本](../../../manifest.json#L140)在获准的 HTTP(S) 文档以 `document_start`、`all_frames: true`、`ISOLATED` 加载 `agents/page-relay.js`。[WXT](../../../wxt.config.mjs#L85)按[固定输出映射](../../../scripts/build-contract.mjs#L103)生成该入口。[入口源码](../../../src/entrypoints/page-relay.js)静态导入 `initPromptShortcuts`，防止同文档重复初始化，并且只在顶层调用它。脚本开始加载和按钮可见是两个时点。
2. [`refresh`](../../../projects/prompt-shortcuts/trusted/page.js#L902)读取安装表、启停表、工具数据等。[网页策略](../../../projects/prompt-shortcuts/trusted/policy.js#L13)确认安装表中的 `prompt-shortcuts` 通过包校验、声明 `page.prompts`，且[未停用](../../../src/ui/sidebar-tools/lifecycle.js#L47)。旧 `prompt-sites.v1` 记录不参与 `allowedPromptSite` 的决定。
3. `https://chatgpt.com` 按精确 Origin 走内置分支。其余页面由 [`siteFor` 和 `builtinSite`](../../../projects/prompt-shortcuts/trusted/model.js#L160)先找同 Origin、路径边界匹配的最长自定义规则，命中停用规则即拒绝。没有匹配规则才回退到 Claude、DeepSeek、Gemini 的指定路径。其他站点需[验证并保存](../../../projects/prompt-shortcuts/src/main.js#L692)容器与编辑器选择器。这些规则是数据，不能扩张 Chrome 网站权限。
4. `webButtons` 开启后，[渲染函数](../../../projects/prompt-shortcuts/trusted/page.js#L829)创建 `data-opendesk-prompts` 节点和 closed Shadow DOM，按页面布局挂载。内置页面即使没有可用提示词也可保留侧栏入口。[`insert`](../../../projects/prompt-shortcuts/trusted/page.js#L717)只响应可信点击，重读安装、规则和正文，检查 URL、唯一编辑器、焦点及输入法状态，以 `insertText` 追加内容并读回。目标变化则停止，写入结果未知不重试。

**侧栏单独校验可信组件。** [`admitsTrustedPrompt`](../../../src/ui/trusted-prompt-admission.js)供[可信侧栏组件](../../../src/ui/sidebar-tools.js#L1912)使用，通过[通用安装校验](../../../src/ui/sidebar-tools/installation.js#L100)核对同包、`storage.local`、启停和预期安装代际。`TRUSTED_PROMPT_VERSION` 标记固定组件源码。网页端有自己的 `allowedPromptSite`，虽监听代际变化，却没有在该函数内比较 `expectedEpoch`。

包内动态 JS 仍受沙箱限制，[网站配置请求](../../../src/ui/sidebar-tools.js#L4464)由宿主绑定当前文档，只返回受限结果。Shadow DOM 用于隔开样式，不能给包内 JS 提权。右键菜单所需的可选 `contextMenus` 也与网页按钮分开处理。

### 阅读目录由应用包交付网页模块

- **安装。** [项目规则](../../../projects/reading-toc/package.json)指定 `app.reading-toc`、顶层、`document_idle`、`USER_SCRIPT`，匹配 `http://*/*` 和 `https://*/*`，无排除项。包声明 `page.module`、`storage.local`、`currentPage.read`，未设 `siteAccess: "per-document"`。[预检](../../../src/scripting/user-scripts/installed-programs.js#L2356)及运行时的 [`requireSiteGrant`](../../../src/scripting/user-scripts/installed-programs.js#L519)因此按完整匹配范围检查。读取当前页标题和地址的能力不能替代网页模块授权。
- **登记。** [组合安装器](../../../src/ui/sidebar-tools/installation.js#L1092)先同步旧模块，再调用 `importAppPage`。[父应用绑定](../../../src/scripting/user-scripts/app-page-contract.js#L21)使用 `toolId + packageHash + installEpoch`。[Page 授权](../../../src/scripting/user-scripts/page-install-authorization.js)另校验安装 ID、授权代次（`generation`）、状态与规则。此包授权的网页能力是 `page.dom`，`networkOrigins` 为空，不附送宿主 HTTP、Cookie 或 Native 权限。安装成功、Chrome 已注册、当前文档已运行要分别取证。
- **启动。** [注册逻辑](../../../src/scripting/user-scripts/installed-programs.js#L1082)通过 `userScripts.register` 注册[引导脚本](../../../src/scripting/user-scripts/installed-programs.js#L628)。收到消息后，[Page 授权服务](../../../src/scripting/user-scripts/installed-programs.js#L1447)核验发送者、顶层文档、URL、父包、授权及固定源码，再由 [`executeInstalled`](../../../src/scripting/user-scripts/preview.js#L570)向精确文档调用 `userScripts.execute`。同一版本在同一文档的已准入记录防止重复执行。
- **显示与交互。** [网页入口](../../../projects/reading-toc/src/page/main.js)创建隐藏的生命周期节点。[目录引擎](../../../projects/reading-toc/src/page/engine.js#L158)通过 `OpenDeskAppPage.readContext()` 复核授权和偏好，建立索引并按需创建[悬浮目录](../../../projects/reading-toc/trusted/view.js#L116)。侧栏经 [`page.request`](../../../src/ui/sidebar-tools.js#L4383)请求快照或定位章节，[宿主](../../../src/scripting/user-scripts/installed-programs.js#L2799)要求同一会话和文档的唯一有效实例。动态包不能选择别的标签或提交任意代码让宿主执行。

**历史分界。** 旧 [`page.toc` 策略](../../../projects/reading-toc/trusted/policy.js#L60)配合[固定目录脚本](../../../projects/reading-toc/trusted/page.js#L214)，内置阅读目录在未主动停用的适用站点默认可用，其他工具需各自的明确站点许可。当前 relay 已无该目录初始化调用。[升级逻辑](../../../src/ui/sidebar-tools/legacy-reading-toc-upgrade.js#L35)迁移停用、隐藏、位置及折叠偏好。[迁移记录](../../../projects/reading-toc/DYNAMIC-PILOT.zh-CN.md)解释了为什么旧权限表仍提到固定脚本。复用 `trusted/view.js` 的算法和视图不改变当前模块的执行世界。

### BookFree 使用自己的浏览器扩展权限

核对时旧 `Kindle-EGO/bookfree` 已是指向 [`projects/bookfree/`](../../../projects/bookfree/) 的符号链接。该项目清单只列 `https://www.amazon.com/*` 与 `https://www.amazon.co.jp/*`，无静态 `content_scripts` 或 `userScripts`。[自有 Worker](../../../projects/bookfree/extension/worker.js)加载 [`kindle/background.js`](../../../projects/bookfree/extension/kindle/background.js#L231)，`frameOf` 确认顶层文档，`execute` 以 `tabId + documentIds` 在 `ISOLATED` 世界调用随包函数 `kindlePage`，只取匹配顶层文档的回执。缺访问权或文档失效时不能认定执行成功，例如[预览分支](../../../projects/bookfree/extension/kindle/background.js#L292)将读取失败归为 `unavailable`，该状态不能单独证明撤权。目录迁移没有为它授予 OpenDesk 权限。

## 再次访问时，怎样判断要不要请用户操作

1. 确认扩展身份、实际安装版本、启停状态和目标 URL。快捷栏查固定脚本与规则，BookFree 查本次按需执行回执。
2. 对组合应用，用父包摘要、安装代际、修订号和源码摘要匹配[宿主返回的运行类型与状态](../../../src/scripting/user-scripts/installed-programs.js#L198)。只对确认走 `user-script` 的模块排查用户脚本开关。
3. 检查网站范围和授权状态，再查注册及当前文档实例。已满足则直接使用。出现提示时，按下表区分界面说明、权限申请和故障恢复。

| 看到的提示或回执 | 触发条件 | 最小处理 |
| --- | --- | --- |
| 「网页模块化注入」「需站点授权」 | [市场能力说明](../../../src/market-site/presentation.mjs#L42)是静态文案，快捷栏也有相同的范围标签 | 查看实际授权。标签本身不会申请权限 |
| “确认时检查网站访问权限，缺少时由 Chrome 请求授权。” | [市场审阅页的网页运行范围](../../../src/ui/react/tabs/tool-host.tsx#L505)列出需要核对的来源 | 先看范围。只有点击确认且确有缺项，宿主才会发起申请，是否显示原生提示由 Chrome 决定 |
| “Chrome 已关闭「允许用户脚本」” 和 “也可先安装，开启前只有侧栏可用。” | [市场审阅提示](../../../src/ui/react/tabs/tool-host.tsx#L54)区分已开、关闭和未确认。首次安装通过包和站点预检且没有待撤销的旧注册时，可保存 `waiting-user-scripts`、`ready: false` | 暂不打开就保留侧栏。需要网页功能时，由用户在该扩展的 Chrome 详情手动开启。未确认先[只读检测](../../../src/scripting/user-scripts/native-access.js)，不把所有 API 错误都报成关闭 |
| “网页目录待开启。请通过侧栏的「网页功能帮助」检查 Chrome 是否允许用户脚本，再刷新阅读目录。” | 侧栏请求返回 `E_APP_PAGE_ACTIVATION_REQUIRED` 或 `E_USER_SCRIPTS_UNAVAILABLE` | 通过「扩展 → 更多 → 网页功能帮助」查看。开关已开时，[检查网页功能](../../../src/ui/extension-center.js#L344)或正常刷新目录可核对并补注册同一有效安装。若为 `activation-unconfirmed`，只核对已有注册，禁止重复提交 |
| “当前网页访问受限。请检查扩展的网站访问权限，再刷新阅读目录。” | `E_PERMISSION` 或 `E_SITE_GRANT_REQUIRED`。可能缺整个匹配范围，也可能是目标网页受限、URL 不匹配或授权已暂停 | 核对站点、范围和授权状态。只在用户主动恢复时申请缺项。切换用户脚本开关不会补授网站访问 |
| “当前网页尚未连接到目录模块。请先保存网页内容并等当前操作结束，再刷新网页。” | `E_APP_PAGE_RELOAD_REQUIRED`，或 `E_APP_PAGE_NOT_READY` 且连续失败计数超过 3。旧文档可能错过注册时机，或只剩旧会话记录 | 保存后手动刷新目标网页，以新文档的挂载或快照为准，无需为此扩大权限 |
| “网页模块尚未安装完整或已变化。” | `E_APP_PAGE_OWNER` 或 `E_PAGE_INSTALLATION` | 核对父包和安装代际。相同包经明确审阅可选「核对并恢复网页模块」，[只为已证实缺失的模块补装](../../../src/ui/sidebar-tools/installation.js#L825)。已有记录先验证，未知结果不重装 |
| “请先开启「允许用户脚本」，以核对旧版网页功能已撤销” | 更新预检返回 `E_APP_PAGE_REVOCATION_REQUIRES_USER_SCRIPTS`，旧原生注册可能存在且当前无法核实 | [保留所选包并暂停更新](../../../src/ui/sidebar-tools.js#L6286)。用户开启后再主动重试，旧注册撤销未确认前不替换 |

阅读目录的[错误分支](../../../projects/reading-toc/src/main.js#L192)与[中文文案](../../../projects/reading-toc/locales.json#L60)可逐项对应。遇到上述需恢复的快照错误会暂停定时轮询。[宿主帮助链接](../../../src/ui/sidebar-tools.js#L4405)只针对两种激活错误。开关已开不保证 Chrome 已注册脚本，注册成功也不保证当前网页已经运行。

### 没有提示但控件消失，或用户刚刚撤权

- **先查应用设置。** 快捷栏关闭 `webButtons`、工具停用、卸载或规则失效会触发[停止和移除节点](../../../projects/prompt-shortcuts/trusted/page.js#L114)。阅读目录的[偏好](../../../projects/reading-toc/src/page/settings.js)按 Origin 或 Origin 加路径匹配。`blockedOrigins`、`disabledPages` 停止索引，`hiddenSites`、`hiddenPages` 仅隐藏浮层，侧栏仍可查目录。恢复显示不需要重授 Chrome 权限。
- **再查运行条件。** 关闭用户脚本开关时，已核验且授权仍有效的注册可显示为 `paused-user-scripts`。真实站点撤权则由 [Worker](../../../src/sw.js#L144) 通知 [`revokePermissions`](../../../src/scripting/user-scripts/installed-programs.js#L1203)。当前阅读目录受影响的活动授权会变为 `suspended`，轮换令牌、递增授权代次并尝试撤销注册、清理旧实例。父应用停用、卸载或替换也要[同步停止旧模块](../../../src/scripting/user-scripts/installed-programs.js#L2532)。桥读取失败时目录引擎释放资源，清理尚未确认不能报成功。
- **按真实状态恢复。** 网站重新获准后，[`checkAppPage`](../../../src/scripting/user-scripts/installed-programs.js#L2506) 只为仍有效的授权补注册。`suspended` 需要用户明确恢复并核对新回执，不能靠刷新或开关自动恢复。不要把独立 Page 的恢复按钮直接套到组合包上。用户主动停用应用后再[恢复应用](../../../src/ui/sidebar-tools/installation.js#L194)会绑定新的安装代际，仍须通过原权限校验。
- **区分新旧网页。** 快捷栏的 `refresh` 和 `insert` 没有逐次调用 Chrome 的 `permissions.contains`。网站访问受限会影响新文档注入，已打开页面里的旧按钮何时失效或移除仍需实测。

## 给其他扩展开发者的选择建议

- **只要侧栏，或只在用户发起任务时操作网页**，先用现有沙箱 SDK 或受控任务。无需为显示侧栏引入常驻网页脚本。
- **网页代码需要随应用独立安装、编辑或升级**，使用组合包 `page.module` 或独立 Page Program。尽量缩小 `matches`。若允许只在 Chrome 已授权的文档工作，组合包可评估 [`siteAccess: "per-document"`](../../api/sidebar-tool-page-module.zh-CN.md)。它能省去安装时申请整个匹配范围，仍需真实文档授权和用户脚本开关。仅限绑定父应用、无 Page Task 委托和帧资源的模块，切换模式要递增修订并重新审阅。当前阅读目录**没有启用**这一选项。
- **由 Browser 团队审计、允许随 Browser 发版的固定网页功能**，可评估复用现有内容脚本，限制站点、frame、消息和操作。这条路径无需用户脚本开关，修改网页代码要更新 Browser，单换工具 JSON 不生效。工具 ID、官方标签、复制 `page.prompts` 或改目录名都不能把动态包升级为可信代码。独立 MV3 扩展可在自己的权限范围内按需执行固定函数。
- **减少误导和重复确认。** [快捷栏的安装说明](../../../src/ui/sidebar-tools.js#L572)只提 ChatGPT，可与四站适配及自定义规则对齐。市场的「需站点授权」可分开标明“应用声明的范围”和“Chrome 当前缺少的权限”。目录可把“网页注册结果待核对”与“开关已关闭”分别引导到检查和设置。复用原安装器和权限记录，不另存永久“已授权”布尔值，不静默扩权，不重放结果未知的操作。

## 证据和待验证项

- **本次源码核对（2026-12-26）** 以工作树为准，交叉核对了[快捷栏包](../../../projects/prompt-shortcuts/prompt-shortcuts.opendesk-tool.json)和[阅读目录包](../../../projects/reading-toc/reading-toc.opendesk-tool.json)的版本与声明。仓库 JSON 无法证明本机实际安装或已加载的版本。
- **可复核的现有测试** 覆盖[快捷栏无第二次站点确认与停用](../../../tests/environment/prompt-shortcuts-r14-page.test.mjs#L604)、[只请求缺项](../../../tests/environment/permission-gate.test.mjs#L9)、[延迟注册和撤权](../../../tests/environment/app-page-deferred-activation.test.mjs#L504)、[页面与安装身份](../../../tests/environment/app-page-programs.test.mjs#L514)和[目录提示与停止轮询](../../../projects/reading-toc/tests/dynamic-page.test.mjs#L329)。本次只核对源码和断言，未运行测试或构建。
- **历史实测** [动态试点记录](../../../projects/reading-toc/DYNAMIC-PILOT.zh-CN.md)曾验证旧候选在相同 Browser 下独立更新和刷新后运行。
- **本机待验证** 本次未操作浏览器、修改授权或执行借还。在当前工具和宿主源码中未定位到“允许注入”这四个字连用的提示。要归因具体弹窗，还需同一次操作的入口和提示原文、扩展及工具版本、目标站点、Chrome 网站访问和开关状态、Page 授权及注册回执，以及该文档是否已启动。尚无这些证据，无法判定是否发生了重复申请。
