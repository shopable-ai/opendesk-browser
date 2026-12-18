# Cookie Editor · 正式 Cookies SDK 安装工具

[使用与简单测试](QUICKSTART.zh-CN.md) · [网页导入时序图](../../docs/architecture/browser-framework/diagrams/cookie-page-import.svg) · [OpenDesk 框架全景](../../docs/architecture/browser-framework/README.md)

## 从网页发起本页 Cookie JSON 导入

Cookie 写入授权有效时，「网页直接导入」默认开启。在网页点「直接导入」一次即可提交。想核对来源和条数时，可选「侧栏确认导入」。两种方式都会跳过已有 Cookie，结果显示在原网页。 [两个入口怎么选](WEB-IMPORT.zh-CN.md#两个入口怎么选)

| 我想了解 | 从这里开始 |
| --- | --- |
| 怎么在本机手测两个入口、取消和拒绝 | [启动测试页与关键 UI 通过条件](QUICKSTART.zh-CN.md#网页-cookie-导入手测) |
| 如何给网站添加导入按钮 | [本页 JSON 示例与限制](WEB-IMPORT.zh-CN.md#网页接入)。这个入口无需扩展 ID。 |
| 怎么复测 A/B 导入和 Cookie 状态 | [A/B 手测指南](WEB-IMPORT-AB-QUICKSTART.zh-CN.md) |
| 为什么打开了却没有写入 | [流程与排查](../../docs/architecture/browser-framework/web-to-extension.zh-CN.md#常见问题) · [历史验收记录](WEB-IMPORT-ACCEPTANCE.zh-CN.md) |

## 当前项目入口（2026-11-08 目录迁移）

唯一源码 owner 为 `projects/cookie-editor/`；项目自有测试、依赖、预览和忽略产物一同迁移，旧目录不保留副本或符号链接。以下命令从仓库根运行：

```sh
npm run build --prefix projects/cookie-editor
node scripts/build-sidebar-tool.mjs projects/cookie-editor --check-project
```

当前[正式安装包](cookie-editor.opendesk-tool.json)为 **Cookie Editor 2.0.99**，SHA-256 `722f78ec0aa599f2031ae9c1b958d64378d1416f97eda97310ada5bf6e3734d9`。

2.0.98（SHA-256 `4233b444ae43f49eb1ba985f99706889e179592a20a93e84e73f9538cb46551a`）清理完成后自动更新列表，无需再点击「核对当前 Cookie」。隔离 Chrome for Testing 155.0.8059.39 的真实侧栏已验证正常清理、网站同时让 Cookie 过期和网站同时更新 Cookie 三种情况。

Chrome 网上应用店和浏览器受限页面会提示切换到要管理的网站。普通网页读取失败时可在提示中点击「重新检查」。ego 的 320 px 同源预览用模拟 SDK 验证了切站、首次授权和重试。

2.0.96 在隔离 Chrome for Testing 155.0.8059.39 的真实侧栏完成安装和专项验证。首次清理与到期精度修复需要包含对应修复的 OpenDesk Browser 构建，导入界面随工具包更新。

2026-11-08 迁移仅修正目录及有效引用，当时保留 `cookie-editor` / `2.0.68` 安装包（387842 字节，SHA-256 `94a5fc20b4ad4ffc329834d5504f9b2e9ad177a374db2b18043b590804c8f1b6`）。历史验收、账本及 evidence 中的原路径仍表示当时位置，不作为当前命令入口。

排查 Cookie 读写、导入或导出失败时，打开承载 **Cookie Editor** 的扩展窗口或侧栏的 DevTools，在 Console 选择工具的沙箱 iframe，筛选 **[Cookie Editor]**，然后复现问题。启用 Warnings 可查看失败和未确认结果；启用 Info 可查看成功导入和普通跳过的计数。导入诊断记录阶段、受限错误码、确认/跳过/失败/未知/未执行数量和跳过原因，不含 Cookie 名称、值或 URL。导出结果未确认时，可检查剪贴板或下载记录。

## 恢复 Netscape 导出（2.0.92）

「当前网站 → 导出 Cookie」提供 JSON、Cookie Header、Netscape 三种格式，均可复制或下载。Netscape 是 curl 等工具可以读取的 `cookies.txt` 格式，需要包含 Cookie 值。当前网站有分区 Cookie 时，请用 JSON；如果要保留 Cookie 值，也需要勾选「包含 Cookie 值」。[独立交互预览](preview/cookie-editor.html)仅使用虚构数据。

## Cookie 导入反馈（2.0.96）

选择文件或粘贴 JSON、Cookie Header、Netscape 时，默认勾选「覆盖已有 Cookie」。如要保留同身份的记录，提交前取消勾选。每次提交的结果通过一条共享通知显示，可手动关闭，也会在约 8 秒后消失。文件格式和输入问题仍在导入框内提示。

通知只显示简短结果；详细原因和计数可由开发者在 Console 查看。若一次写入无法确认，当前批次停止，也不会自动重发。当前工具会话内，重新提交含该记录的导入会被拒绝，其他记录仍可导入。回执只说明浏览器写入情况，网站是否接受登录由网站决定。

## 网页刷新时保留工作区（2.0.90）

网页刷新时，站点栏、标签、搜索和筛选仍可见。确认新文档期间，暂停显示旧网页的 Cookie 数据和操作；新文档就绪后自动恢复，等待过久可点「重新检查」。重新核对目标后，同一授权范围可恢复 Cookie 属性草稿。手输的 Cookie 值及原文档的写入确认不会恢复；换站后也不会显示旧站的数据。

提交导入后换页，原导入框关闭。只要工具实例仍在，结果仍可通过共享通知送达。已提交的操作不会自动重发。

当时的 2.0.90 候选独立复评 **98/100**。该历史候选在隔离 Chrome for Testing 155.0.8059.39 的真实侧栏通过 **10/10** 检查，覆盖慢刷新、键盘焦点、旧 Cookie 隔离、自动恢复、属性草稿和跨站切换。

## 清理本站 Cookie（2.0.98）

「清理本站 Cookie」默认包含当前已授权主机的 Host-only 和同域 Domain Cookie，覆盖所有路径、当前 Cookie 存储区内的普通 Cookie 及当前分区。父域、其他主机、存储区和分区的记录保留。取消勾选共享和分区选项后，只清理未分区的 Host-only Cookie。

- 确认前显示范围和数量。取消不会删除记录。确认仅对本次预览有效，撤权或预览过期时会停止清理。
- 浏览器返回完整结果后，底部显示清理条数和剩余数量，约 5 秒后自动消失。
- 如果清理中途网站也修改了 Cookie，浏览器可能无法确认删除条数。工具会自动重新读取原网页、存储区和分区的记录，显示清理范围已空或还剩多少条，不会再次删除。
- 切换网页或失去读取权限时，工具会保留待核实状态。回到原网页并恢复读取后，列表会随检查结果更新。

## Cookie 变化提醒（2.0.83）

Cookie 列表会自动同步。新增或更新时，对应行短暂高亮并显示标记和变化字段。

需要观察仅内容变化时，打开 Cookie 工具栏「… → 监听当前网站」。工具栏直接显示剩余秒数，点击方块可提前停止。结束后点同一个位置查看是否检测到变化，或选择「再次监听」。如有事件缺失或到期时仍有读取未完成，结果会提示记录不完整。

监听使用公开 `browser.cookies.observe`，只接收当前页面可用的非分区 Cookie 脱敏事件。元数据未变化时，对应行显示「内容或属性变化」。SDK 会话最长 30 秒，需明确点击才能开启下一轮。切换网站、产品页，打开编辑、导入或导出，撤权、隐藏文档或关闭工具都会停止监听。监听结果只在当前视图中临时保留。

在同源预览用虚构 SDK 检查了 320px 深色布局、开始、倒计时、提前停止、到期结束、结果、再次监听和 Escape 焦点恢复。新版正式包的 Chrome 安装与真实站点观察为 **NOT_TESTED**。可运行定向行为测试。

```sh
node --test projects/cookie-editor/tests/monitor-popover-ui.test.mjs projects/cookie-editor/tests/cookie-changes.test.mjs projects/cookie-editor/tests/navigation-draft-ui.test.mjs
```

早期变化提醒的检查范围与限制见 [2026-11-07 历史开发记录](evidence/live-changes-development-20261107.json)，不代表本次精简或当前已安装版本的证据。

## 团队账号分配与明确应用（2026-11-06，合成核心开发）

已增加原管理页的团队账号元数据发布、精确成员设备分配和撤销，以及原「企业」页的获授权列表、设备配对、加密领取和核对后应用。领取只进入私有账号库；应用必须另行确认。元数据、用量缓存、加密会话及 Cookie 效果回执分别处理，均不冒充第三方网站登录身份。

本轮闭环在专用合成入口验证：真实团队 HTTP、原 Relay、设备密钥/加密和原可信 AccountService；Chrome Cookie/Document、Foundation 持久化驱动及虚拟 HTTPS 传输为测试替身。两条不同会话可分别应用，未分配成员看不到账号且没有写入；旧版本、旧分配、撤权和未知结果停止后续动作。原已安装入口尚无团队可信 adapter，`teamClient` 缺失时明确禁用，不能把预览代理带入正式工具。真实 Chrome、公司部署及离线账号池仍未交付；没有扩大 SDK/Host 权限、构建或晋升正式包。

启动、实际操作和逐项证据见 [QUICKSTART 团队流程](QUICKSTART.zh-CN.md#团队账号核心流程2026-11-06合成开发)；协议与私有存储见[子模块说明](ai-account-usage/README.zh-CN.md#团队账号控制面2026-11-06核心开发)。本轮未提交、推送或覆盖并行账号切换改动。

## 企业服务引导（2026-11-06，核心开发）

同一业务 App 已完成「添加地址 → 保存并继续 → 明确配对 → 读取服务账号 → 按需关联 → 检查连接」开发闭环。删除重复滚动入口，静态席位/预算示例折叠；配对、会话、资源、关联、身份未核验与缓存状态分别展示。检查只读，刷新列表仅重读本地配置；读取失败保留配对与旧缓存，未知写入仍只查原回执。

可打开[同源码预览](http://127.0.0.1:43135/dev.html)；默认两条服务是虚构配置。Preview＋隔离 HTTP 已走通核心链及解绑/断开，后台确认合成设备和绑定撤销，旧授权返回 403；不证明真实 Chrome 或已安装包。UI/App 31 项与领域/SDK 驱动/隔离 HTTP 19 项定向检查通过，独立审查问题已修复。操作、T1–T10 与未测项见 [QUICKSTART](QUICKSTART.zh-CN.md)，文件范围与回执摘要见[本轮证据](evidence/service-core-development-20261106.json)。本轮未修改公共 SDK/Host/后端协议，未构建或晋升正式包，保留并行账号切换工作与真实未知操作；后文版本和 Chrome 记录各自保留历史边界。

## 最近应用账号与选中反馈 · 2.0.64（2026-11-06，核心开发）

用户最新实测确认：2.0.63 已能成功切换，不再报错；剩余问题是成功后仍显示「待核对／未确认」，卡片没有选中标记。这是用户反馈，未补造代理同候选双账号往返证据，也不追认历史未知操作。

本轮将「最近成功应用」与 `verifiedAccount` 的严格快照更新证据拆开：可信成功后顶部显示「最近已切换」和账号名称，唯一卡片显示「✓ 已应用」；切换中显示目标名称、忙碌状态并阻止重复点击。快照是否匹配与网站登录身份未自动验证作为次级说明；只有严格匹配证据允许原「更新快照」入口，恢复展示绝不增加保存权限或发出 Cookie 写入。

自动刷新换文档后，原 Host 的 `cookieAccount.status` 携带宿主捕获并重校验的当前文档，固定服务返回脱敏 `lastApplied`。服务只在当前 Worker 内暂存已完整确认的手动切换，绑定 Host、tab、Origin/Path、真实安装摘要/代际、授权来源/代际、Store/Partition 和账号版本；最多 48 项、15 分钟有效，不保存第二份 Cookie 日志，Worker 重启后不恢复历史。切换未知或失败、目标/授权/安装不符时退役旧展示，不自动重放。状态读取可在原授权下比较当前快照，但此回执仍仅供展示，不作为覆盖快照的资格。

**验证边界：** UI 回执与刷新恢复 28/28、真实 React 组件渲染 3/3、可信服务回读及失效保护 49/49、原 Host 捕获目标与拒绝伪造文档 1/1 通过。固定来源门禁与账号 Host／组件组合检查 103/103 通过；独立复核确认跨站／路径／空白页离开会清除历史，刷新同目标会保留展示，且更新快照资格绑定当前展示账号。经复核的固定服务 Git blob 为 `4703267b35a50933374368d289415ffaf2d38baf`，已同步唯一来源锁。候选使用原 React 编译与打包器，版本 2.0.64、权限不变；**本轮未晋升或安装**：并行企业服务任务正在写入同一 App、预览与样式，当前候选混有该任务的迭代输入，不能作为已冻结交付物。保留现有唯一正式包，不覆盖并行源码或输出。新版本正常侧栏切换及刷新保留仍为 `NOT_TESTED`；先前原生桌面占用期间未修改真实账号，随后释放本任务 UI 租约。ego 同源预览曾触发 `E_PREVIEW_REAL_SDK_PRESENT` 隔离保护，未绕过，不算浏览器 PASS。原生浏览器加载路径／ID／serve 指纹未重新确认；原唯一 watcher PID 33443/33463 只读确认仍运行，未启动第二个 Browser writer。production、完整往返、评分继续延期。

**2026-11-06 本轮修复（源码已验证，真实往返待测）：** 当前源码已证实两层时序混淆：通用 Driver 未保留完整匹配的原生 set 回执，账号服务又把之后的整站快照完全相等作为刷新前提。网站或其他合法调用在之后改变 Cookie，会抹去已见证的效果并误报未知。固定账号服务现使用内部 `setWithWitness`：完整匹配的原生返回对象可证明精确状态曾被观察到；空返回或同名其他 Path 仍必须通过原来的精确回读。公开 SDK `set` 保持严格当前回读。每步完整身份、Value 与属性、删除后的精确不存在、安装/授权/Store/Partition/Document 校验均保留；没有有效见证仍未知，不重发、不回滚。刷新前重新检查完整作用域，只请求原目标 tab。

新账号回执分别给出 `verification: cookie-effects`、`snapshotState: matches/differs` 和 `loginVerified: false`；后续快照变化不再阻止已见证操作的自动刷新，也不表示这些变化来自网站或本次请求。界面显示“已应用（非登录验证）”，快照不匹配时不建立当前匹配关联，不开放覆盖旧快照；旧请求的迟到回执和已退役页面不能获得新成功状态。最终读取本身失败时仍保守返回未知并停止刷新，不将读取异常当成普通快照差异；零步计划的 `changed: 0` 也不声称发生过写入。原未知操作仍为历史未知，保存记录与快照没有为测试改写。定向行为检查已复现旧失败并验证修复；当前包、服务连接及两个真实账号往返结果将在本节按实际证据更新。

**只读续查（2026-11-06，核心开发，尚未通过）：** 接手的单标签页网站个人资料菜单显示 `thinkido x 个人账户`；原侧栏仍显示「待核对／未确认」及 `E_OUTCOME_UNKNOWN`。在已授权扩展 DevTools 中仅对 `https://chatgpt.com` 账号快照和当前 Cookie 作脱敏只读比较：3 个保存账号仍在，当时取得 29 个精确身份；三个快照的有效行均有缺失或属性差异，其中登录 Cookie 分片的值没有任何一份与当时状态全部相等。此结果不证明保存会话服务器端失效，也不证明旧操作的目标、具体写入范围或回执；当时尚无两个有效保存会话的确认。该只读阶段未重新切换、写 Cookie、刷新网站、修改快照或重放旧请求。网站页面的 `cookieStore.set` 已核对为原生函数，未发现遗留的一次性包装。

**同日后续用户实测：** 用户确认 `thinkido`、`rain4` 为可登录的保存账号，并报告点击切换时出错、没有自动刷新，手动刷新后看到切换成功；针对点击 `thinkido` 后看到 `rain4` 的询问，用户表示“应该是的”，并明确先后顺序不是重点，重点是修复点击切换时报错。并行操作时，代理尝试点击专用窗口的 `rain4-cy`，但 UI 工具报告用户改变了 Chrome，不能确认该次点击是否已发送；随后专用窗口侧栏显示 `E_OUTCOME_UNKNOWN`、自动刷新开启，未刷新的网页菜单仍显示 `thinkido x 个人账户`。上述用户观察与专用窗口显示不能合并为同一操作回执；没有重发该未知请求，也不能据此确认所有 Cookie 已写入或自动刷新成功。当时构建连接正常不等于证明此次失败的具体原因；此后 watcher 已退出，见下文。

**后续只读复核：** 原侧栏仍显示未知结果，保存记录 revision 仍为 8；对两个账号的当前有效快照与 29 个精确 Cookie 身份做脱敏比较，`thinkido` 有 5 条缺失、17 条属性不同，`rain4-cy` 有 3 条缺失、7 条属性不同，两个账号各自的两个登录 Cookie 分片均未全部匹配当前值。比较只返回计数，不显示 Cookie 值；这不能反推出上次请求目标、是否实际发出或服务器端会话是否有效。没有重新切换、刷新或修改快照。

**回执链只读审查：** 单项 Cookie 精确回读、最终完整快照比较或后续授权/文档复核失败，都可能收敛为相同的 `E_OUTCOME_UNKNOWN`；测试替身已覆盖网站在回读间修改 Cookie 后停止刷新，但不能证明本次真实错误的来源。另发现沙箱 Bridge 对 `cookieAccount.switch` 的默认等待为 8 秒；隔离替身中请求发出后，超时原返回 `E_TOOL_TIMEOUT`，界面销毁原返回 `E_TOOL_DISPOSED`，均未标识写入结果未知。这是独立的安全缺陷，**不是**本次 `E_OUTCOME_UNKNOWN` 的已证实原因。已在 Bridge 最小修复该专用写操作的超时和关闭分类，保持原等待时间、权限、严格回读与不自动重发；新增两项回归先复现失败、修复后通过，相关 Bridge 测试文件 100/100 通过。后续追加的隔离回归确认，超时后旧请求的迟到成功回执不会完成新状态读取，相关 3 项检查通过。修复仅有源码与测试证据，尚未进入实际 Chrome 运行环境。

持续开发 watcher 曾在原 `dist/development` 恢复为唯一 writer；当时 Chrome 调试页显示扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、开发服务已连接，运行 revision `05b0f124a59c4115f969347234e108f4fba4ed2cfc69724919536bd21bf12721` 与磁盘 marker 一致，产物未发现旧临时诊断标记。**后续该 watcher PID 94815 因 Node 堆内存耗尽退出（exit 134），43119/43120 无监听；当前服务未连接。** 共享源码同时有并行 Web Flow 迁移，未知 Cookie 操作的结果仍未对账；为避免在该状态触发新的扩展重载，尚未重启构建。旧运行指纹不能证明现在已加载最新源码，也不能证明网站重新注入了 SDK。真实 A→B→A、操作回执、仅目标标签刷新和身份切回仍未通过；同一 CookieStore 的 ChatGPT 标签页共享登录 Cookie，不提供逐标签账号隔离。

**重载保护核对：** 当前工具把切换错误保存在页面内的 `accountNotice`，结束请求时清除 `accountBusy`；向宿主报告的编辑状态不包含该未知结果。开发重载检查会读取宿主的 dirty/busy 状态，因此不能依靠现有检查保证保留这条未核对的提示。此结论来自源码检查，不代表已经发生重载，也不证明旧请求的具体效果。

**共享构建边界：** 后续只读核查时，并行 Web Flow 任务仍在改动共享源码；其 `projects/webflow/trusted/chatgpt-bridge-page.js` 的实际 Git blob `42d1be7040f6eefff67174d082eeb9ce78660d91` 与 `scripts/bundle-provenance.mjs` 中的来源锁 `dfa3fc3f9c172e39e6d203bbbaddb2b435f57678` 不同。这是当时的并行工作状态，不代表该任务的最终结果；未修改来源锁、启动第二 writer 或重载扩展。恢复前需重查共享源码和原来的未知操作保护。

**真实账号切换进度（2026-11-05，核心开发，尚未通过）：** 真实侧栏为 **2.0.61**，保存账号仍为原有 3 个、自动刷新开启。本次接手时，网站个人资料菜单实际显示 `thinkido x 个人账户`，侧栏仍为「待核对／未确认」；这不能证明此前结果未知的切换已成功。**两个有效账号 A→B→A、可信写入与回读回执、仅目标标签页自动刷新、网站实际身份变化及切回的完整链仍未通过。** 本次没有再发起真实账号切换，没有修改保存快照或自动重放旧请求。

**已保留的源码修复：** 账号服务归一化已校验的 Partition 身份与字段顺序，旧快照省略的 `hasCrossSiteAncestor` 仍等同 `false`；严格验证全部保存行后，将已过期身份作为应不存在处理，不续期、不改 Session 或保存快照，全过期时零写入拒绝。通用 Cookie Driver 独立按完整身份回读，修正 Chrome `cookies.set` 因原 URL 与 literal Path 不匹配而返回空对象或同名其他 Path Cookie 的误判；不猜 Store，错误、缺失、重复、属性不符及撤权仍拒绝。固定账号服务已独立审查并锁定 Git blob `78b0a27a8984cfef41b53c8a18df1e40e2f2fbe5`。

**当前核心阻塞：** 上轮真实点击中，`_dd_s_v2` 在 set 后的精确回读已改变 Value 与到期时间，流程在自动刷新前返回 `E_OUTCOME_UNKNOWN`。本次在当前网站已加载的 `cdn/assets/226913.d4efcaca8e.js` 找到该会话持久化代码：监听 CookieStore change，并通过 `getAllAndSet` 调用 `cookieStore.set`；这是具体候选写入者，尚未获得此次覆盖的运行调用栈或匹配的原生 set 回执，不能断言已定位实际覆盖来源。独立设计审查确认必须区分「请求状态曾被原生完整见证」「后续快照相等」「网站登录身份」；目前保留严格回读，不按名称豁免、不将差异伪报 verified。本轮临时源码诊断已移除。

**运行状态与续测入口：** 接手时 Chrome 调试页显示原扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf` 与旧指纹 `a3ffec4fbd06`，磁盘产物仍含已从源码移除的旧诊断；原 watcher PID 35291 实际已不存在。经用户明确允许，已在原 `dist/development` 恢复唯一 `npm run dev`（本次启动 PID 82644，服务 `http://localhost:43119`）；未换加载目录、扩展 ID 或 Native 配对。此后 CUA 连接连续超时，重置后连应用清单也无法读取，**恢复服务后的 Chrome 连接、最终源码加载和真实切换均未验证**，不能沿用旧「已连接」证明新源码。新开的空白 ChatGPT 专用窗口保留，原窗口与标签页未刷新；最后一次页面 Console 调用栈诊断是否执行及其临时包装的恢复状态因超时未知（该诊断不主动写 Cookie，只原样转交网站已有调用，并在首次命中时自恢复）。续测先核对此窗口及运行版本，再从正常侧栏显式操作，不自动重试未决效果。

本轮移除诊断后，原 watcher 的磁盘输出 marker 为 `b7752e0650a1d3556c97e39d732e5d3a03838f0b288090695c73cdf77ed89ef8`，`sw.js` 已确认不含旧/本轮临时诊断；这是产物证据，不是 Chrome 已加载该指纹的证据。

**验证边界：** 上轮修复组合的六个定向 Node 文件 **226/226 PASS**、来源门禁 **10/10 PASS**，原日志 `/private/tmp/cookie-switch-targeted-20261105.txt`；包括本项目[账号回读回归](tests/account-switch-readback.test.mjs)。本轮仅做源码语法与 diff 检查，不重复旧测试、不以 Node PASS 代替真实链。本轮未新增业务修复、重打工具 JSON、提交或推送；production、全量 CI、评分及压力测试继续延期。

**安装包更新（2026-11-04）：** 已补编译当前 React/CSS 源码，沿用项目已声明的 **2.0.61**，将唯一正式 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json) 从 2.0.60 晋升为 2.0.61。包大小 352598 bytes，SHA-256 `21f3c714406cc7018820e99649a53305d376ebe840d25dd27c1dab92ce9bab58`；能力清单未变。原 Vite 构建、候选包与源码同源检查、导入及账号共享定向检查通过，`--check-project` 确认正式包一致。旧导入测试驱动已对齐原生 dialog 和现行单次确认流程，保留敏感值、可信确认、重复提交及未知结果保护；未修改产品业务源码。

本轮为 **PACKAGE_READY_INSTALL_NOT_TESTED**，没有执行 Chrome 安装、读取真实 Cookie 或重建 Browser。下文运行记录对应各自历史版本，不代表 2.0.61 已安装。

**Cookie 授权修正（2026-11-04，框架源码）：** Cookie 授权、已授权读写和账号服务复用实际安装身份与原可信授权，不再要求安装包版本、SHA 或来源记录匹配当前官方发行；旧版、本地审阅包及目录不可用不应因此要求「审阅新版」或重新导入。真实安装包绑定、能力、Chrome 权限、撤权和沙箱边界继续保留，规则见[统一权限合同](../../docs/architecture/browser-framework/site-permission-onboarding.zh-CN.md#已授权能力的重复确认边界2026-10-31)。此修正在 Browser 固定源码中，不需重新打工具 JSON；本轮未重载正在由其他任务验收的 Chrome，新源码运行效果仍为 `NOT_TESTED`。

**扩展内安装与运行（2026-11-01，开发阶段）：** 已按用户确认，在正常「扩展」Tab 将当前 Chrome 的 Cookie Editor 从 **2.0.55 更新为 2.0.60**，重新从列表打开后仍显示新版本。当前唯一正式包、临时候选与开发官方资源均为 339836 bytes，SHA-256 `0f7965d16e21f1715c4a85ddf3c23b74e33ca04a5ae64c4ba87adc626cf1147b`；本聊天未执行正式包晋升，也不声明完整晋升门禁通过。Chrome 实际加载本仓库 `dist/development`，原扩展 ID、Native 配对和既有 watcher 保持，调试页确认开发服务已连接。五个工作台 Tab 的显示与切换可用；未扩展验证各 Tab 的全部功能。

企业完整概览保留；原零服务时已在真实扩展内操作新增/取消、本机与公司独立草稿、缺失地址的字段错误、返回与 Escape 的未保存保护、继续编辑、放弃及焦点恢复。用户随后授权自行设计补测，现已用本项目原 `manage.mjs serve` 启动隔离的**空账号本机服务**，通过正常表单保存「本机额度服务（开发测试）」。当前实际为 **1 个配置、未连接、关联账号 0 个**，没有导入预览 mock 或虚构资源。真实扩展内的卡片、详情、详情返回焦点、返回概览焦点、刷新及重开持久化均通过；未连接时资源、绑定、设备管理、策略与断开操作禁用。该临时服务仅监听本机，供当前查看，不代表已连接或真实企业用量。

正式组件与 [43134 源码预览](http://127.0.0.1:43134/dev.html) 共用 App / CSS，无新 UI 缺陷，不另造组件。原相关检查 32/32、App 接线 1/1、源码预览交互 9/9 通过；本次已将 R134 测试 fixture 对齐当前生产批准的精确来源与静态依赖，六项检查 **6/6 PASS**，保留漂移、非法目标、路径及 symlink 拒绝，未改生产 pin 或校验。**真实账号连接、公司服务、旧数据迁移、Cookie 操作与正式验收仍未验证**。见[安装与运行历史证据](evidence/service-install-runtime-20261101.json)、[本次续接记录](evidence/service-test-followup-20261101.json)及[实际服务卡片截图](../../artifacts/cookie-service-react-runtime-20261101/followup/live-service-reopened.png)。下文 2.0.59 等记录保留各轮历史范围。

**服务列表与添加表单保留修正（2026-10-31，当前源码开发）：** [同一 43134 入口](http://127.0.0.1:43134/dev.html) 默认选择“两条虚构服务”场景，企业介绍后的「服务连接 · 2 个」进入原名称、地址、状态与关联数列表；预览实验台另有真正空列表场景。正式组件只消费 Domain 状态，虚构配置仅存在预览 Mock。详情、刷新、添加与取消往返保留列表，保存只追加一条未连接配置；返回同时恢复可见位置与焦点。恢复「此电脑上的服务／公司服务」和分别保留的名称、地址草稿；类型仅控制表单，不新增持久化字段或连接协议。页头、帮助与就近错误复用现有共享组件及 canonical 字段规则。见[本轮保留证据](evidence/service-list-preservation-20261031.json)。本轮未打包、安装、发布或改版本，现有 2.0.59 正式包不包含这些源码修正。

**列表继续对齐 HTML（2026-10-31）：** 保留两条预览服务和四项席位／预算／未接入静态资源。服务卡片补齐「此电脑／公司＋来源」、带图标状态、关联数量、详情／连接入口；已连接服务进入原设备管理动作，未知结果只核对原操作，旧连接进入详情核对。空列表展示单一「添加服务」主操作。样式仍使用原共享组件与 Tokens，未新增数据协议或依赖。[当前列表截图](../../artifacts/cookie-enterprise-react-list-20261031/final/list.png) · [定向证据](evidence/service-list-html-parity-20261031.json)。

**前轮页头记录：** [页头布局证据](evidence/service-header-layout-review-20261031.json)保留历史范围。该轮漏验默认列表数据、列表展示迁移和两类选择，不作为本轮功能保留结论，原 UI/UX 分数不继承。

**简单实测补充（2026-10-31，2.0.58 → 2.0.59）：** 两版均通过原安装器在日常 Chrome 更新，真实侧栏完成普通 HTTP 连接、读取资源/缓存、手动绑定、打开指定资源页、解绑及断开。2.0.59 实测普通 HTTP 请求不再逐次弹出 POST 审批，业务确认与打开新标签页许可仍保留。使用虚构数据，无真实 Cookie 或上游查询；两条连接最终均为侧栏「已断开／已解绑」、后台「设备已撤销」，窗口及服务保留。见[脱敏实测记录](evidence/service-http-simple-native-20261031.json)。以下原开发交付记录的 `NOT_TESTED` 保留各次交付时的历史含义；本次有限范围的后续实测不覆盖同配置重新配对、首次 Chrome 来源许可、真实额度及正式验收。

**接手复查（2026-10-31 19:44，北京时间）：** 正式包仍为相同 SHA-256 的 2.0.59，真实 Chrome 标题也显示 2.0.59；重开工具后两条测试记录保持「已断开／已解绑」，后台「重新读取状态」后两台设备均为「设备已撤销 · 授权代际 3」。资源页仍显示虚构资源及「暂无窗口」。Chrome 实际加载路径和 ID 未变，但调试页现为「开发输出暂不可用」，不再沿用上次「开发服务已连接」作为当前状态；未重启服务或构建。原完整流程证据仍有效，本次只补当前状态与查看入口，没有重新配对。逐项结果见[使用与简单测试](QUICKSTART.zh-CN.md)。

## 合并说明（2026-11-01）

保留本地 2.0.59 与远端 S3/展示拆分源码；本次仅合并，未重建、晋升或安装。下列版本、运行环境与验收结果均对应各自历史候选，不证明合并后源码已运行。

## 普通 HTTP 请求免逐次审批 · 2.0.59（2026-10-31）

已在日常 Chrome 的「企业 → 服务连接 → 确认解绑」看到框架再次要求允许 POST。外层 POST 是工具的普通服务 RPC；根因是公共 `browser.network.request` 被列入逐次手势/intent 审批，并非 Cookie Editor 业务又申请了 Cookie 权限。

本次框架复用安装批准的 `network` 能力和 Chrome 当前网站访问权限，GET/POST/PUT/DELETE 不再逐次审阅；仅确实缺少 Chrome 网站访问时才通过原可信点击申请。工具沿用公开 SDK，更新说明，不新增私有通道。配对、业务解绑确认、安装身份、危险请求头拒绝、凭据省略、手工重定向、请求前后撤权核对及未知写入不重放保持。Chrome 网站权限按主机生效，不提供端口级许可；业务仍固定使用保存的精确服务 Origin。

唯一正式包为 **2.0.59**，305489 bytes，SHA-256 `3dd3cdd1e9ebd40de4e052d8ba864e5c38e0a30f42aa6b41a71bc5271f96ee4c`。原 Vite 编译、64 项相关网络/Host/业务测试、8 项原打包门禁、显式晋升和 `--check-project` 同源检查通过；独立只读审查未发现必修问题。同源检查对应晋升时源码；随后其他任务开始调整添加服务表单，本包不包含该并行布局改动，本轮不重新打包覆盖它的输出。

**PACKAGE_READY_INSTALL_NOT_TESTED / NEW_BEHAVIOR_CHROME_NOT_TESTED：** 新版本未安装，原生 UI 锁由其他任务占用。继续复用 `dist/development` 的既有 `npm run dev` watcher（本轮观察 PID 11774），未重启或覆盖输出；本轮未重新实读 Chrome 加载路径、serve 连接及新框架行为。JSON 不包含框架代码。完整 SDK 生成检查另被既存五个 Registry-only 接口数量差异阻塞（fingerprint 三项、siteBudget 两项）；仅通过原生成器同步已有批准条目的网络元数据，未修改该无关差异，未声称全量检查通过。production 与评分未执行。

## 普通 HTTP 服务连接 · 2.0.58（2026-10-31）

当前核心开发入口是「企业 → 服务连接」：填写终端输出的精确服务来源地址，保存配置后再用 **Application pairing** 应用配对码明确连接。后台使用普通 `serve`，无需 `--native`、桌面服务登记或端口扫描。管理员配对链接与应用配对码分离；在已登录的管理页「Cookie 同步设置」可重新生成应用配对码。

连接后可按页读取已有资源和缓存用量，选择本站已保存账号并二次核对关联，打开对应资源/设备管理页，读取期望策略并显式接受所选元数据子集，再确认解绑和断开。关联始终为 `UNVERIFIED`，不证明同一登录身份；不会传输 Cookie、读取认证文件或刷新上游。后台保存期望策略不代表设备接受。

HTTP 业务在本项目 `app/domain/http-services.js`、`app/components/CookieHttpConnections.jsx` 与 `ai-account-usage/` 内，通过公开 `browser.network.request`、工具专属 `browser.storage.local`、`browser.tabs.create` 调用。通用宿主只补齐真实点击请求 Chrome 来源权限和“RPC 尚未提交”的精确错误边界，没有新增 Cookie HTTP 专用通道、Host 或安装器。旧 Native 连接在折叠记录中保留，关闭新增配置入口；旧可信实现暂留以核对历史状态，不宣称已完成整个遗留可信层拆除。

应用凭据只覆盖配对时冻结的资源、当前工具版本和 15 分钟会话，经工具专属 SDK 存储保存，不进入 React 状态或 URL；原有真实安装身份、哈希及撤权检查仍由宿主执行。上游 Token、管理员 Cookie 与 Native 进程秘密不交给应用。普通 HTTP 请求复用安装时批准的 `network` 能力与 Chrome 已有的网站访问权限，不再逐次弹出 POST 审阅；缺少 Chrome 来源权限时仍从可信点击按需申请。业务请求固定使用已保存服务的精确 Origin（含端口），Host 每次仍验证当前安装身份、能力与网站权限。版本变化不继承原会话。

配对回包丢失仅查原 `receiptKey / connectionId / operationId`，不重复创建设备；写入未知保留原操作并阻止重发。打开管理页任一阶段未知可明确归档，不再次打开；过期、版本失效或 DELETE 后仅可查回执的旧连接可明确归档再新配对。归档不表示远端已撤销，也不表示未知操作失败；原未知请求保留。资源/用量缓存仅保存在当前应用会话，持久化遵守原 8 KiB 单项限制，不扩容或清除旧 Cookie 账号数据。

新增能力为 `network`、`browser.storage`、`browser.tabs`，升级需在原可信安装器审阅；六个 Tab、Cookie/vault 原功能和旧记录保留。正式可导入文件仍唯一为 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json)，**2.0.58**、305459 bytes，SHA-256 `5a92289ff556f097068b9e85cbf5d6f43dc39e935c9a8e227cce014a4a625637`。

**证据：** 真实 HTTP 后端 + SDK 网络/存储驱动已完成配对（含丢失回包查询）、缓存读取、UNVERIFIED 关联、精确管理页目标、策略子集接受、解绑/断开；六 Tab 正式 App 渲染与定向安全/交互检查通过。此链使用合成资源，标签页创建为受控测试替身，不能证明真实扩展运行。包版本、哈希与命令见[本轮 HTTP 证据](evidence/service-http-core-20261031.json)。

**PACKAGE_READY_INSTALL_NOT_TESTED / SYSTEM_CHROME_NOT_TESTED：** 本轮原生 UI 锁被其他任务占用，未升级日常 Chrome 工具，实际加载路径、扩展 ID 与 serve 客户端连接未重新实读。沿用既有 `dist/development` watcher，不静态覆盖 Browser 输出。新包安装、真实 Chrome 来源授权/管理页打开、公司 HTTPS/SSO、真实额度、Cookie 上传/备份、持续同步、production 验收与评分均未由本轮证明。

## 历史 Native 核心开发结果 · 2.0.57（2026-10-31）

当前为**持续开发环境**：真实 Mac Chrome 加载本仓库 `dist/development`，扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，复用唯一 `npm run dev` watcher。已升级并配对支持 managed services 的完整签名 Native App。唯一正式包 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json) 为 **2.0.57**，264961 bytes，SHA-256 `829a3c7be21af15c09c6a8a12cf3842e19ff06595cd62e6de86c2b18d346b23b`；真实侧栏已读到该版本，原 Cookie 授权和保存账号可用。源码、安装与运行证据分开记录在[本轮原生证据](evidence/service-binding-native-20261031.json)。

| 用户操作 | 当前结果与边界 |
| --- | --- |
| 企业页添加本机配置 → 选择实际登记进程 → 连接 → 读取资源 | 已在真实 Chrome/Native/Node 链完成；配置不要求填写端口，不猜测后台地址 |
| 选择本站已保存账号与远端资源 → 保存草稿 → 明确绑定 | 已完成，状态 `BOUND / UNVERIFIED`；手动映射不证明同一登录身份 |
| 从关联打开对应管理页 | 已完成，页面只显示选定合成资源及缓存，刷新禁用；一次性 fragment 被消费并移除，不交给沙箱 |
| 终端配对 → 管理设置保存期望策略 | 已完成，保存后仍显示尚未接受，不代替设备授权 |
| Cookie 页读取、审阅并显式接受策略 → 解绑 → 断开 | 已完成；实际策略为 `ACCOUNT_METADATA / MANUAL / 7 天`，版本 1。解绑与断开有确认回执，账号快照保留 |

完整链证据对应已安装 **2.0.56**；随后 **2.0.57** 仅修正管理页打开后切站的迟到 UI 回执误报，原可信链不由工具包动态替换。最新可信修复后的升级重连、受限设备管理页打开与最终断开已在 2.0.57 实测；原账号关联保持断开，旧策略未自动继承。精确产物状态见本轮原生证据，旧截图不算新版本全量验收。

修复了沙箱表单提交无效、同一 Foundation 写事务内嵌套读取阻塞、Native JSON 对象键顺序导致正确绑定回执误判、无绑定过期连接无法显式重连，以及管理页成功打开后的旧站 UI 误报。可信来源锁须独立审阅精确 blob 后更新，准入目标和静态依赖限制保留。

企业页沿用原六 Tab、固定 `cookieAccount` Host、Foundation 存储和安装身份检查。账号关联绑定当前站点、账号版本与配置代际。更新后的显式重连只接续已确认断开的旧上下文，原回执留存，旧关联需重新建立；活动绑定、安装变化中的未知写入不得自动恢复或重放。管理页 URL 仅由固定 SW 校验并打开，不能进入 Tool DTO 或持久化存储。

本轮使用临时 Cookie、合成账号和虚构额度缓存，没有读取真实凭据或查询上游，也没有发送 Cookie。普通 `serve` 继续可独立于桌面程序运行，`--native` 为显式连接入口。公司 HTTPS/SSO、可信身份映射、真实额度、Cookie 备份/恢复/上传、持续同步、production 验收和评分均未由本次证明。早期[源码开发记录](evidence/service-binding-core-20261031.json)保留历史，不再代表当前安装状态。

## AI 账号额度模块：唯一业务归属与当前入口（2026-10-30）

Cookie Editor 是本组合功能的唯一项目 owner。额度管理的唯一源码已从 `services/ai-account-usage/` 收拢到 [`ai-account-usage/`](ai-account-usage/README.zh-CN.md)，业务测试在 [`tests/ai-account-usage/`](tests/ai-account-usage/)。原服务目录不再持有实现或转发入口。

| 位置 | 维护职责与执行边界 |
| --- | --- |
| `app/`、`src/root.html`、`tool.config.json` | 原六 Tab 沙箱 UI、Cookie Controller 与适配器；唯一正式 Tool JSON 仍是 Cookie Editor 自己的包 |
| `trusted/` | 固定编译的 Cookie 账号服务与可信存储，随 Browser 交付；动态工具包不能替换 |
| `ai-account-usage/*.mjs` | 独立本机 Node 采集、授权来源、历史和同源管理服务，不打入 Tool JSON、沙箱或 SW |
| `ai-account-usage/web/` | 正式 React 管理页及同源构建；`preview/` 是虚构数据生成物，旧证据仅证明各自历史候选 |
| `tests/ai-account-usage/` | 全部额度业务 Node 测试、旧设计原型测试和两条显式 Chromium 驱动；Node 自动发现不启动 Chromium |

从仓库根运行，复用现有本地依赖：

```sh
npm test --prefix projects/cookie-editor/ai-account-usage
npm run build:web --prefix projects/cookie-editor/ai-account-usage
npm start --prefix projects/cookie-editor/ai-account-usage
```

上面的 `npm start --prefix …/ai-account-usage` 命令仅开启本机管理服务并显示一次性连接链接，不查询上游。服务停止后会话失效；页面打开只读缓存，只有明确手动刷新才查询。代理、自定义授权配置、定向单项测试与独立 API 读回见[模块说明](ai-account-usage/README.zh-CN.md)。数据仍使用原 `~/.opendesk/ai-account-usage/`，认证文件不迁移、不复制。

**当前入口是「企业 → 服务连接」**：新连接使用上述普通 HTTP 地址及应用配对码；旧 Native 登记链是 2.0.57 的历史证据。显式关联本站已保存账号与实际资源后可打开受限管理页，手动关联仍为 `UNVERIFIED`。账号页尚无经过证明的自动身份映射或直接额度入口；保存 Cookie 或同名 alias 不构成 Codex 授权。独立终端配对入口继续可用，Cookie/Token/一次性配对秘密不经过沙箱。[缺口复现与后续边界](evidence/usage-entry-gap-20261030.md)、[本轮迁移与复核记录](evidence/usage-ownership-20261030.md)分别保留证据等级与未完成项。

## 远端 S3 与可信展示拆分历史

## 远端历史原生入口：2.0.57 已原位更新，产品流程由新 owner 接续（2026-10-31）

已核实 `e002aa308` 的唯一[原生证据 JSON](evidence/r31-s3-finish-20261030.json)：`s3FinishNativeEntry20261031.resume01a19164.nativeControlExecution20261031`，对应原始记录为 `artifacts/cookie-editor-r31/native-control-01a19164/progress.json`，记录时间 **2026-10-31 11:56:18 UTC**。原生 SidePanel 控制缺口已解除：原工具栏 → SidePanel → 原安装审阅 **2.0.56 → 2.0.57** 已确认，安装详情独立读回官方来源 `opendesk/cookie-editor` 和完整 SHA-256 `438871d3e393005d766a9c03117b25f9a7049ec3058099a96be96f94281a7601`，未卸载或清数据。下方旧 blocked、待安装和全部八项未测的叙述只保留为各自历史，不再作为当前入口结论。

该记录的环境是**持续开发**：期望目录为本仓库 `dist/development`，实际 UI 读回 extension ID `ljclbnojkhhgdpoaaggiihlmidgcoihi`、连接及完整应用 revision `ad9bed4dc7893a7d3aaeddeb7692c7f65b24cf5e12d4f81cf30e73ac89d8105c`，与当时磁盘136项指纹一致；**Chrome 实际物理加载路径仍 NOT_TESTED**。这是该原候选的证据，不证明当前磁盘、后续源码或本次 SW 展示拆分候选已在 Chrome 运行，也不是 production 验收。

原 A/B/test1 保留；A/B 白名单 ON、test1 OFF，自动切换及自动刷新 ON 已独立读回。虚构 B 值 `fiction-b-01a18c21` 仅作原 UI 只读核对，不等于 Cookie 恢复通过。**A 值独立确认、实际关闭侧栏的双向 A/B 切换与额外刷新、双机配对领取、独立保存、Cookie 恢复和真实网站登录仍 NOT_TESTED。**

产品/原生新 owner 为 `01a191d5-511b-7330-9643-f4aa4d5f4891`（local/main）。旧 owner `01a19164-c087-76d1-a47f-b1a90732d898` 的原始 Goal 回执实读 **paused**，不是 blocked/complete，也未自动迁移；其源码、Chrome、服务和输出操作已停止。全局输入已释放给 Scrapy `01a1915b`，不自动归新 Cookie owner；writer、服务和历史 unknown 围栏保持。取得真实输入窗口后，下一步由产品 owner 在原 UI 先独立确认 A 值，再明确恢复并核对 B，随后验证闭侧栏双向切换；不重复安装或代替 owner 操作环境。

## SW 职责精简：展示模型已退出后台（2026-10-31）

本轮是独立的架构源码任务，**不把上方原候选的安装/原生结果提升为本次拆分候选通过**。企业页原来的连接/关联状态合成、reasonCode、按钮显示和 capabilities 展示投影已从 `trusted/service-connections.js` / `trusted/service-session.js` 移出，集中为固定可信 UI 的 `trusted/service-view.js`。原 `cookieAccount` Host 调用它后，仍向已安装 App 返回原字段；App、正式 JSON、存储键/schema、权限与安装身份均未变化。

SW→可信 Host 只传版本化的最小事实 DTO：配置身份是否有效、账号版本是否匹配、租约/连接代际、可恢复性、脱敏绑定及原 pending 操作摘要。资源与策略在 SW 内就按有效身份/租约/pending 收口，私有 owner、Native 连接 ID、租约、完整账本、Cookie 和密钥不交给展示层。展示结果不回送为授权，Native dispatch 继续独立核验真实身份、配置/会话 revision、手势、权限与 unknown。

| 模块/职责 | 必要执行边界与当前处理 |
| --- | --- |
| `account-service.js` 导航自动切换、撤权与卸载入口 | 关闭侧栏后仍要接收浏览器事件，这些事件入口需后台；不能因此推导整份模块都必须 SW |
| `account-vault.js` 私有快照及写入核验 | 需可信权限和持久化；不因敏感就必须 SW。当前仍由原后台消费，未改数据合同 |
| `service-connections.js` | 名称/地址草稿和交互属普通 App；持久安装身份、连接代际、关联账号版本需可信核验。此次仅保留可信事实和原事务，展示合成已移出 |
| `service-session.js` | 真实 Native 租约、操作账本与响应核验需可信，但用户点击的连接/管理操作不天然要求 SW。当前仍复用原 SW Native client，展示合成已移出 |
| `service-view.js` | 纯展示投影，已仅由原固定 Sidebar Host 编译消费，SW 不再消费；仍随 Browser 发布，**不是应用包独立升级** |
| `account-share.js` | 邀请表单/流程选择属 App；管理秘密、权限/目标/网络结果核验需可信。手动分享不天然要求 SW，本轮未迁移其安全/生命周期边界 |
| `account-session-share.js` / `account-session-crypto.js` | 私有快照、设备密钥与加密需可信；并非加密算法必须 SW。当前固定后台实现保留，未向沙箱交付秘密 |
| `account-contract.js` / `app/domain/account-switch-url.js` | 纯合同可在各自世界消费，校验本身不授予权限；当前后台消费者仍固定编译 |
| `app/` 与 `ai-account-usage/` | UI、表单和普通模型已在 App；额度采集、历史统计与管理服务已在独立 Node，未被迁入 SW |

这是一次真实的 SW 展示职责减少，**没有移除现有 Vault/分享/Native 模块导入，没有完成账号后台独立升级**。原 `src/sw.js:12` 的账号服务注册仍存在。隔离 esbuild 账号组件对比为 284771 → 283620 B（压缩，减少 1151 B），新展示模块 2084 B、无依赖且不在账号组件实际编译图；这不是完整 SW/WXT 体积或 Browser 构建证据。

五份相关配置/会话/Host/实际 Node 业务适配器/UI 检查 **96 PASS**，包括两个先红后绿的事实 DTO 回归、unknown/过期前脱敏、伪造显示状态不能替代安装身份，以及真实 `createSidebarTools` Host 的返回兼容和内部事实不外传。固定来源/目标/漂移/symlink 检查 **10 PASS**；新模块只准进入 `ui/sidebar-tool-host.js`，SW 与其他目标继续拒绝。另1项原分享Host转发检查通过。仅 Node/隔离组件证据；完整 Browser 构建、serve 应用与 Chrome 原生结果均 `NOT_TESTED`。源码架构主观复评 **74/100**（前任务约70）；主要扣分仍是前台 Native/分享编排留在 SW、私有合同及固定 Browser 发布耦合，非独立专家或产品验收评分。执行范围及命令见[本轮工作记录](../../docs/framework/workstreams/cookie-editor-react-shared-ui-20261017.md#2026-10-31-增量sw-展示职责拆分)。

### 继续审查：剩余优化与已修依赖（2026-10-31）

本次修复了服务与账号仓库的不必要耦合：**没有本站账号关联时**，企业页读取状态、保存/改名/断开配置、手动 Native 连接、读取资源/策略和打开服务管理页，不再先读 Cookie 账号仓库。损坏的账号存储不再阻断这些服务操作，也不被修复或覆盖。创建关联、返回已有本站关联及打开关联资源仍读取真实账号并核对版本；账号损坏时继续拒绝，不把空账号列表当作授权。企业页本来就独立请求服务状态，账号读取失败不决定配置表单可用性；App 和正式 JSON 无需修改。

| 优先级与真实操作 | 当前归属、必要性及候选位置 | 保留的约束 | App 包能否独立升级、最小下一动作 |
| --- | --- | --- | --- |
| 1．配置服务、未关联时连接/打开管理页 | 配置草稿/流程已在 App；持久身份在 `service-connections.js`，手动会话在 SW。无需 Cookie 账号的分支已解除仓库依赖；不是执行世界迁移 | 原安装/连接 epoch、revision、Native 租约、原操作账本与 unknown 保护 | 本次改固定可信服务仍需 Browser 更新。先复用原入口验证此分支；有本站关联时仍依赖账号仓库 |
| 2．手动 Native 连接、资源/策略、管理页 | 操作需可信，未证明需要 SW 生命周期；但 `src/native-agent/transport.js → service-worker.js → managed-service-client.js` 的实际客户端只由 SW 持有。候选是已有固定可信 Host 的前台编排，不能直接把当前模块挪入 Host | 关闭文档后的原请求对账、SW 重启租约失效、撤权、精确管理目标及秘密不外传 | 当前仍需 Browser 发行。先核对可复用的前台传输/账本合同；本轮未发现同等入口，不新增桥。完全公开替代能力仍 `SDK_GAP_NOT_PROVEN` |
| 3．填写邀请、选择配置/会话分享 | 表单、模式和发送/接收流程已在 `app/components/CookieAccountSharing.jsx`；`account-share.js` / session-share 保留可信秘密和响应核验。普通交互继续在原 App 维护，无需重复迁出 | 管理秘密、设备私钥、快照、原网络效果账本、权限/目标/签名核验不交给沙箱 | 原 App 的表单/交互可以随包升级；新特权分享算法仍需 Browser。下一步仅随具体用户缺陷修改相应 owner，不为减 import 移走安全边界 |
| 4．连接名/地址、状态文案与展示 | 草稿和中文文案已在 App；持久配置与安装/连接/账号版本关联需可信，不因非秘密就交给 App 决定授权。`service-view.js` 只是固定 Host 的纯投影 | 展示结果不授予操作，旧 App 返回形状保持；未知结果不能被展示状态清除 | 草稿/文案可独立改包；现有事实→展示投影仍随 Browser。本轮保留一个投影，不继续增加固定适配层或第二模型；若转交 App，先解决真实旧消费者与包升级兼容 |

关闭侧栏后的导航自动切换、撤权/卸载和未知 Cookie 效果围栏仍需要后台事件/收尾。Vault 与加密本身只证明可信必要性；本次没有迁移它们、删除 SW 导入或实现特权后台独立升级。上一轮 1.1 KB 的组件差异及主观分数只保留为历史，不据此次小改累加评分。

新增四条账号仓库边界回归，其中两条正例先复现 `E_VAULT_CORRUPT` 后通过。受影响 Host/真实 Node 服务适配器与受限管理 HTTP 链 **15 PASS / 0 FAIL**，精确来源/目标/漂移守卫 **10 PASS / 0 FAIL**。只更新账号服务一个精确 pin，未放宽准入。真实 Chrome、Native Port、serve 发布/连接与完整 Browser 构建仍 `NOT_TESTED`；未安装/重载、提交或推送。

## 历史接续：原开发服务恢复时，原生更新尚待确认（2026-10-31，01a19164）

> 以下为当时记录；后续更新确认与旧 owner paused 状态以上方「当前原生入口」及同一 JSON 的 `nativeControlExecution20261031` 为准。

本任务初读 goal 为 null，已按用户要求创建无预算完整目标，创建后实读 active；**最新工具实读为 blocked（2026-10-31 10:21:06 UTC）**。同一原生 SidePanel 控制缺口已连续原始轮及两次自动续跑共三轮，没有新安装或详情读回回执；无依赖的环境恢复与接收机诊断已完成，按目标生命周期规则标记阻塞，未缩小目标或声称完成。此前任务的 blocked／paused 状态均未改动。最新证据在同一 [JSON](evidence/r31-s3-finish-20261030.json) 的 `s3FinishNativeEntry20261031.resume01a19164.latestGoalAudit`，原始开发就绪记录保留其当时 active 状态。此前 blocked 后曾实读恢复为 active，恢复来源未知；恢复后的第三轮同一缺口仍未解除，已重新按严格条件标记 blocked，最新回执见同节 `resumedGoalAudit`。

确认旧 writer PID73839 已退出、43119／43120 空闲，并与当前来源审计任务一次核对实际共享输入后，已恢复原 `npm run dev`，没有强制重载或清除 unknown 围栏。固定 `dist/development` 现为 **RUNNING**，writer PID12811，磁盘 revision `236bd2746e81c7dd4caea54be82d4c893ea47e4c281ce4ac4ab539153a85412e`，136 个产物指纹一致。唯一正式包仍为 2.0.57／245715 B／SHA-256 `438871d3e393005d766a9c03117b25f9a7049ec3058099a96be96f94281a7601`，新开发资源摘要一致；**Chrome 实际加载路径、serve 连接、应用 revision、安装版本及旧数据均 NOT_TESTED**，不能用本次服务恢复替代。

严格 SSH 只读核对接收机：仍为企业功能工作线的不同 2.0.57 包，`account-service.js` 未接 `sharePair/shareDeliver`，设备密钥源不存在；未改远端仓库、Profile 或扩展。原 Relay／TLS 未重启，证书 SAN／有效期检查通过，Chrome 信任未测。当前 Chrome 接口仍无原生 SidePanel 控制，尚无更新确认回执。下一条操作仍是在已准备的独立窗口打开原 SidePanel，通过原「扩展 → Cookie Editor → 审阅新版」确认更新并保留安装详情；若已经更新或结果未知，只先读回详情。**八项产品验收结果仍全部 NOT_TESTED，完整目标未完成。**

## 历史入口：独立窗口打开后，2.0.57 原位更新尚待执行（2026-10-31）

**当时目标状态：blocked（2026-10-31 09:05:35 UTC 实读）**。原生 SidePanel 控制缺口连续三轮未解除，仍无安装回执，按目标生命周期规则标记阻塞，未完成或缩小完整目标。此前已请求一次具体手工更新动作，不重复请求或安装；等待该结果或合法可控的原生入口。下文 active 是创建时历史状态；本节不覆盖上方已解除缺口的当前结论。

本任务 `01a19125-0a3e-7182-a77c-c44b378bc850` 初读 goal 为 null，已按用户要求创建无预算完整目标，实读 active；旧任务 paused 目标未迁移或改动。最新事实见唯一[证据 JSON](evidence/r31-s3-finish-20261030.json) 的 `s3FinishNativeEntry20261031`，原始记录为 `artifacts/cookie-editor-r31/current-entry-01a19125.json`。

已使用当前 Chrome Skill 官方窗口命令打开独立窗口，并在新标签页正常打开原 `http://127.0.0.1:43111/`。原服务 session `ea89e280-f720-48bb-9bcd-e3e43af1c2ad` 的 `seq=4` 是这次普通导航，不能算 A/B 切换或 SW 额外刷新。当前控制接口没有原生 SidePanel 操作入口，尚未执行原安装器更新审阅，不能声称 Chrome 已安装 2.0.57 或旧数据已读回。

本机唯一正式包仍是 **2.0.57 / 245715 B / SHA-256 `438871d3e393005d766a9c03117b25f9a7049ec3058099a96be96f94281a7601`**。固定 `dist/development` 的磁盘 revision 为 `cc24806c341794e9f5edeaa9f9495deac73e2ffd9888754dd9d6b70d609edb0e`，131 个指纹一致；原 writer PID73839 已不存在、43119/43120 无监听。这是保留的开发候选，实际加载路径、ID、serve 连接和 Chrome 应用 revision 均未核实。当前 Scrapling owner 已一次回告不持有 writer、无新增原生操作在途，但历史 AI unknown 的相关刷新围栏仍保留；本任务没有启动第二 writer、清围栏或重载。

两台真实 Mac 的原 HTTPS `/health` 再次通过，仅证明传输可达。证书 SAN 仍是 `192.168.30.104`，有效期至 **2026-10-31 19:56:54 UTC（北京时间 11 月 1 日 03:56:54）**，Chrome 信任未测。接收机 `mac96 → shopme.local / 192.168.30.5` 的 Native 响应连接正常、ID 为 `ccfcjegpkdlgbclopjmadlcjedelidmf`；其磁盘 Cookie Editor 同为 2.0.57，但为 **264961 B / SHA-256 `829a3c7be21af15c09c6a8a12cf3842e19ff06595cd62e6de86c2b18d346b23b`**，JS/CSS 与本机不同，README 当前属于企业服务／额度管理工作线，不能由同版本号推断 S3 已部署。未覆盖接收机仓库、Profile 或日常扩展。 随后只读追踪原 `src/sw.js → trusted/account-service.js`：接收端账号服务、App 和对应磁盘 SW／Host 均无 S3 配对／交付接线，SW 无设备密钥库及 ECDH；已确认不只是文件改名。接收端须保留企业功能并合入本次 S3 后部署，不能直接覆盖为发送端候选。

**原位更新、关闭侧栏 B→A、A→B、两方向自动刷新、双机配对领取、独立账号保存、Cookie 恢复读回和真实网站登录全部仍为 NOT_TESTED，完整目标未完成。** 下一条操作是在刚打开的新 Chrome 窗口，通过原 OpenDesk SidePanel「扩展 → Cookie Editor → 审阅新版」确认更新 2.0.57，并保留安装详情供核对；结果未知先读回，不能卸载清数据或重复安装。更新之后仍须分别验证可信 SW、旧 A/B／白名单／设置及两条真实主流程。

## 本任务目标与关键测试条件已设置（2026-10-30，01a18d05）

本接续任务按用户明确授权创建完整执行目标，创建后实读 **active**，无 token 预算；收到下述 writer 重启回执时再次实读为 **paused**，本任务未改写目标状态。旧任务的 blocked goal 没有迁移、暂停或完成。关键条件与逐项结果已写入唯一[证据 JSON](evidence/r31-s3-finish-20261030.json) 的 `s3FinishExecutionGoal20261030`：同候选原位安装并保留数据；侧栏实际关闭后的 A/B 双向自动切换、独立 Cookie 读回及额外刷新；双真实设备原分享入口配对、加密交付、独立账号保存、明确恢复及允许移交网站的独立登录。配置保存、Cookie 恢复与网站登录分别记录。

本轮实际解除一个更新入口阻塞：合并后旧 dev 进程缓存的目录校验持续失败，15 个输出已与旧 ready 指纹不符。新进程只读校验通过后，经原 owner 移交与云控释放，正常停止旧 writer，再运行原 `npm run dev`。固定 `dist/development` 已恢复 **RUNNING**，revision `aeaed3ff1f268c733c71d8666429045e1aff66c86be9d60a8f8d593d1896b21a`，130 个文件指纹一致；未改 Cookie 源码或正式包。2.0.56→2.0.57 的 ID、权限、依赖与运行声明一致，仅证明包元数据，不证明 Chrome 已更新。

随后已将同一 dev writer 的正常重启协调权移交视频任务，以载入其已验证的 `projects/` 监听修复。接收方回执：旧进程退出，新 node PID65804，日志 `artifacts/video-downloader/ui-core/dev-resumed.log` 已 RUNNING，完整 revision `967ea3877a191cbb1726471799304dc014d589fab10667ddf795a85894d30a30`；固定目录／ID／安全刷新栅栏保留。这是 owner 回执，Cookie 本轮未重复验证输出或 Chrome 实际应用；前一 revision 仅保留本轮恢复时范围。Cookie 不再启停或覆盖该输出，原 Relay／TLS／数据库未被此次移交触及。

原 Relay／TLS 使用原数据库和证书恢复，两台 Mac 的 HTTPS 健康检查通过，仅属传输准备；没有创建邀请、配对或领取，也没有发送 Cookie。Chrome HTTPS 导航超时后仍为空白页，未推断证书信任或绕过保护。当前公开驱动没有独立窗口／原生侧栏操作入口；下一步需在独立 Chrome 窗口打开原 OpenDesk SidePanel，经原安装器审阅并更新 2.0.57，然后核对实际 ID、加载路径、连接和应用 revision。**真实安装、侧栏关闭 A/B、双机恢复和网站登录仍为 NOT_TESTED，完整目标未完成。**

## 当前接续：S3 固定接线已落入，正式包 2.0.57 待原生更新（2026-10-30）

已将受审的设备绑定密钥、配对／加密交付、认证领取恢复和有界清理接入原可信 SW；共享 Host 只增加严格字段及原 Document 捕获，两个新助手以精确来源锁限制为 SW 使用。合并后的 `projects/` 路径和视频消费者保留，没有复制旧共享文件覆盖新功能。

原 `app:update` 自动 PATCH 并经候选门禁、原打包器晋升和同源核对，唯一正式包为 **2.0.57**，245715 B，SHA-256 `438871d3e393005d766a9c03117b25f9a7049ec3058099a96be96f94281a7601`，ID／权限不变。live 来源、发送授权与清理、React 组件及正式包检查分别通过；这些是 Node／包证据，**2.0.57 尚未在 Chrome 安装**。

快捷 URL 的普通根入口已修复：原共享服务的空 404 改为无脚本普通 HTML 后，本任务 Chrome 专用标签页可正常打开根页面，不再显示 `ERR_BLOCKED_BY_CLIENT`。这次没有账号片段或 Cookie 操作，不能算作关闭侧栏 A/B 或自动刷新通过。

旧开发服务缓存了合并前的工具路径规则，已在明确移交后正常停止；仅补齐阻塞启动的 AI VIP Share 原 Vite 产物，继续使用原 `npm run dev`、固定 `dist/development` 和原安全刷新栅栏。开发就绪及实际 Chrome 身份以唯一[证据 JSON](evidence/r31-s3-finish-20261030.json) 的 `s3MergedIntegrationContinuation20261030` 为准。当前驱动仅创建了专用标签页，独立窗口和侧栏控制入口尚未获得支持；关闭侧栏 A/B、双机 HTTPS 加密恢复与独立网站登录仍未完成，完整目标保持未完成。

## 最新接续：旧超额密钥可分批清理，离线来源锁已核对（2026-10-30）

同 owner 超过 768 条旧密钥时，清理现在每次最多删除 768 条并独立读回余量；有余项返回待继续状态，未知回执仍保留未知围栏。原卸载链在两种情况下都保留分享／账号引用，下一次明确清理可继续，其他 owner 不受影响。密钥 13 项、卸载保引用 2 项、最新助手 hook 30 项及精确来源 6 项分别通过；均为 Node／离线证据。

候选接线与精确 pin 尚未写入 live。落地前工作区发生外部 `origin/main` 合并，`scripts/bundle-provenance.mjs` 存在冲突且其他共享文件已改变；必须在合并后的文件上重放 Cookie 局部增量，不能整份复制旧候选。正式包仍为 2.0.56，关闭侧栏 A/B 与双机恢复／登录未完成。用户再次要求新任务继续，并允许新建独立 Chrome 窗口测试；本 owner 保存后停止写入。最新实据见唯一[证据 JSON](evidence/r31-s3-finish-20261030.json) 的 `s3BoundedCleanupContinuation20261030`。

## 最新接续：S3 离线恢复、容量与发送授权已修，按用户要求交接（2026-10-30）

错误发送指纹可在认证同一密文并完整比较回执后本地修正，事务冲突保留未知结果错误码。正常较大快照不再被元数据的 16 KB 限制拒收；会话领取仍有独立上限，超限不重领。新增设备密钥上限和原卸载链的精确 owner 清理，只有已完全结束的旧 owner 可回收配额，待保存及未知围栏保留。发送快照也按原完整域／Store／Partition 授权校验，并在发送前重核父域授权代际。

最新离线原分享分发 28 项、发送范围 6 项、卸载接线 1 项定向检查通过；其他日志及其输入变化限制已单列，不能宣称最新候选全量通过。最终增量独立审阅及精确来源 pin 尚未完成，接线仍在离线候选中，真实 SW 与正式包 2.0.56 未变。用户再次要求创建新任务继续，当前已停止新增业务，保存补丁与最新逐文件摘要。

共享 writer 迟到审计已确认此前有中间开发态发布，取代旧记录的“未证发布”结论；18:43 的源码恢复已完成，不重复回写。当前原生窗口归新 Scrapy owner，Cookie 保持离线。关闭侧栏 A/B 及双机加密恢复、网站登录尚未通过，完整目标未完成。最新记录见唯一[证据 JSON](evidence/r31-s3-finish-20261030.json) 的 `s3RecoveryContinuation20261030`。

## 最新接续：白名单已配置，快捷 URL 被 Chrome 屏蔽；S3 离线修复待接手（2026-10-30）

A/B 已保存，自动切换及刷新已开启，仅 A/B 在白名单，`test1` 未加入。侧栏关闭后首次打开 A 快捷 URL，Chrome 显示 `ERR_BLOCKED_BY_CLIENT`；没有重放，恢复标准 demo 后独立读回仍是 B 的虚构值。关闭侧栏快切及刷新未通过。

S3 新增设备绑定密钥、加密信封和配对／交付助手的开发候选。共享原生窗口发生冲突后，已将 share/service/分享界面三处 live 源恢复到已审 HEAD，接线和新 UI 保存为离线候选；正式包仍为 2.0.56，未重编或晋升。独立审查的两项 P2 已有 4 条红色复现，尚待修复，不能宣称当前测试全绿。用户要求新任务接续，具体源、补丁、检查范围及资源归属见[工作记录](../../docs/framework/workstreams/cookie-editor-r31-s3-finish-20261030.md)及唯一[证据 JSON](evidence/r31-s3-finish-20261030.json)的 `s3OfflineContinuation20261030`。

## 真实账号保存接续：A/B 已保存，关闭侧栏切换待验证（2026-10-30）

在已安装的 2.0.56 中，已明确保存 `R31-A-01a18c21` 与 `R31-B-01a18c21`，分别实见账号列表和当前快照「已核对」；列表从原有 1 条变为 3 条。B 仅修改此前创建的虚构 Cookie，原两条 Cookie 未编辑，未知来源的 `test1` 未改动。已明确开启「切换后自动刷新网页」并读回开启状态。

当前输入路径已分类：PID 输入报 AX code 2；无 PID 输入虽然报告执行成功，但普通网页输入框也未出现文字。改用普通页可见输入框加原生复制／粘贴，先核对账号名再明确保存，已完成两次保存；没有据此修改产品源码。历史 `test1` 的来源仍未知。白名单、关闭侧栏 URL 切换和独立 Cookie 值读回尚未完成，双机加密恢复仍受原密钥合同阻断。新增事实与截图摘要见同一[证据 JSON](evidence/r31-s3-finish-20261030.json) 的 `nativeAccountContinuation20261030`。

## 真实 Chrome 接续：2.0.56 已原位更新，A/B 尚未完成（2026-10-30）

在原持续开发SidePanel中，已从官方「审阅新版」将2.0.54原位更新至2.0.56；安装详情实见版本、官方来源和完整包SHA与本项目一致。正常tooltip的实际扩展ID及完整client revision也已匹配新磁盘候选 `ed52e7…`，实际加载路径仍未直接验证。当前站点授权及一条虚构Cookie创建已实际执行；**这只证明这些操作，不是关闭侧栏A/B快切或双机登录PASS**。

账号保存尚未获得可归属的A/B证据：输入驱动未呈现预期名称，未点击保存时页面却显示已保存的 `test1`，来源仍待分类，不能当作测试账号A或擅自删除。用户要求新任务继续，完整现场、输入归属与下一步保留在同一[工作记录](../../docs/framework/workstreams/cookie-editor-r31-s3-finish-20261030.md)及[证据JSON](evidence/r31-s3-finish-20261030.json)的 `nativeLocalContinuation20261030`；后续先解决当前输入步骤，不重复构建或重放未知操作。以下安装未测等记录保留其历史时间范围。

### 同日后台续修：重新授权后继续领取（UI 包仍为 2.0.56）

已复现并修复：领取 POST 发送前分享服务权限被撤销，原流程实际没有请求，却留下永久未知围栏。现在仅凭可信请求层的“尚未发送”回执保留未领取状态，用户重新授权并明确点击后重新核对邀请、复用原领取记录。若请求已发送、回执丢失或领取后才撤权，仍保留未知围栏，不再次领取。原 Relay 与实际服务17项检查通过；这是固定后台修复，不改 UI、权限或正式包字节，也没有自动重试或补发请求。真实 Chrome 仍待一致候选更新后验证。

## R3.1-S3 接续：邀请重开与手动恢复 · 2.0.56（2026-10-30）

本轮修复两个已先复现的业务缺口。配置领取保存后，重开原邀请会核对本机回执和对应账号，不再因远端名额用完或撤销而失去已保存状态；已删除账号明确报错，未知领取回执仍拒绝重试。待保存的配置继续支持显式完成本地保存，界面不把旧回执中的名额当成当前服务状态，也不重复领取。

自动切换曾在未知 Cookie 写入后永久阻止该 Tab 的其他快捷 URL，即使用户已手动切换并核对成功也无法恢复。现在仅在**同站手动切换完整验证成功**、原围栏仍一致及 Host/安装身份有效时标记恢复；旧 URL 保留防重放，其他网站、撤权、未知结果、存储失败或更新的围栏均不被解除。Cookie 的 Domain/Path/Store/Partition 校验继续沿原服务执行。

原更新器自动 PATCH、候选门禁、显式晋升及同源核对完成。唯一正式包 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json) 为 **2.0.56**，240710 B，SHA-256 `9bbf1cf7aab6afab95d3f9f63247064dbcdb6e36dac2976cb075abf25e34ab64`，ID／权限不变。两份可信源码经独立只读审查后精确重新锁定，仅进入 SW；没有目录白名单或新 Runtime。邀请/组件36项、账号及共享域96项、最后同站恢复7项、来源6项、React候选2项、原打包8项和正式同源2项检查分别通过（重叠检查不合计为独立总数）。

**PACKAGE_READY_INSTALL_NOT_TESTED / SYSTEM_CHROME_NOT_TESTED**。本轮只编译 Cookie React，未启动扩展构建或重启共享 watcher。JSON 不含可信 SW 修复，须与 Browser 固定后台更新配套；实际安装、关闭侧栏 A/B 快切与双机登录尚未验证。会话加密仍受原非导出设备私钥恢复合同阻断，未导出私钥或降级明文。完整目标未完成；最新分层事实见同一[证据 JSON](evidence/r31-s3-finish-20261030.json) 的 `recoveryContinuation20261030`。

以下 2.0.55 及更早记录保留各自历史范围。

## R3.1-S3 续跑：2.0.55 安装包已准备（2026-10-30，完整目标未完成）

唯一正式包现为 **2.0.55**，SHA-256 `70e398b10d40d1a93242f6dbc0d6d7d172faa9d2f6a1d236c7f43a576c91cb07`，包含当前配置分享入口。当前源码、Vite 编译回执与候选逐字节一致，原打包器 `--promote-from` 晋升后 `--check-project` 通过；先前延期的三条正式包同源检查也已通过。权限和依赖要求未变化。

本轮修正三条过时 Host 测试：等待异步包身份/授权完成、为设置场景提供有效目标与 Chrome 权限，并按现行合同允许未授权的非特权界面可见；额外证明该界面仍不能发出 Cookie 写入。三条定向检查通过，产品权限代码未修改；其他未变的业务/来源/打包证据复用，全共享 Host 的其他失败保留，不宣称全套 Node PASS。

**PACKAGE_READY_INSTALL_NOT_TESTED**：可经原「扩展」安装审阅流程更新，尚未安装或在真实 Chrome 验证。本机关闭侧栏 A/B URL 快切仍未测；会话分享仍拒绝 `E_SHARE_DEVICE_KEY_STORAGE_REQUIRED`，配置领取、Cookie 写入读回、网站登录三个结果继续分开。共享开发服务由云控 owner `01a18b96-4e45-7971-b993-28d6dde17f60` 协调，Browser 管理页拒绝与真实侧栏控制缺口未解除。本轮未运行扩展构建、未重启 watcher，未导出设备私钥。

以下保留晋升前的开发与阻断记录；当前包状态以上述同源晋升及同一证据 JSON 的最新追加为准。

## R3.1-S3 配置分享接线历史（2026-10-30，晋升前记录）

**同日续跑：** 已修正 Analytics 的 Reading TOC 旧导入，复核并更新五项仅修正相对导入深度的迁移源码锁；`projects/` 中未经精确审查的源码现在与 `examples/` 一样拒绝进入可信包，迁移不再意外绕过准入。定向迁移与保护检查 10/10、Analytics 导入图 1/1、Cookie 来源保护 6/6 通过。另一台真实 Mac 已用显式证书信任经 LAN HTTPS 从原 Relay 领取一份无 Cookie 测试配置（创建 201、领取 200、次数归零），默认未信任证书则校验拒绝。**这只证明双机 HTTPS API 传输**，没有修改系统／Chrome 信任，也没有经过 OpenDesk 接收 Host、Cookie 恢复或网站登录。已有开发 watcher（PID 62841）仍报目录合同错误、疑似使用迁移前缓存，且由其他任务持有，未擅自停止或启动第二个 writer；最新开发产物和原生验收仍待恢复。详细续跑证据已追加到下述同一证据文件。

**后续阻断核对：** watcher 已推进到 `preinstall-intent` 并暴露另一处 Reading TOC 旧导入，现已最小改为 `projects/reading-toc/trusted/existing-tabs.js`；语法和四项相对依赖解析通过。目录虽已有部分 SW，但仍缺 `manifest.json` 和开发发布指纹，不能视为完整可加载候选。原重启确认未获明确答复，没有停止其他任务服务。非导出私钥恢复阻断连续三轮未解除，目标仍未完成并等待所需协调；不重复宽回归或把 TLS API 领取提升为 OpenDesk／登录验收。

**接续资源更新（同日）：** 原 watcher 的恢复 owner `01a188d9-a03e-78d1-b1d7-ccc12b4a8817` 已明确通知就绪，PID 62841 未重启，仍是固定 `dist/development` 的唯一 writer；manifest、sidepanel 和开发发布指纹已恢复。Cookie owner 独立核对四个相关文件与指纹一致（revision `1d1737183db0b8afb6da5809e9bcace3f31a423dcea2d03e3666552c772385b8`），构建恢复等待已解除。**当前阻断转为真实 Chrome 入口**：控制工具明确拒绝接管已有 `chrome://extensions/` 标签页，实际 OpenDesk ID、加载路径和 dev client 连接仍未知，本轮未操作 Cookie 或绕过保护。下一步先取得可访问的真实工作台和身份/连接证据，再做关闭侧栏 A/B URL 快切。非导出密钥恢复合同未变化，会话分享继续 BLOCKED。接续事实已追加到同一证据 JSON；工作流见 [`cookie-editor-r31-s3-finish-20261030.md`](../../docs/framework/workstreams/cookie-editor-r31-s3-finish-20261030.md)。

当前开发源码为 **2.0.55**，目录内唯一正式包仍为 **2.0.54**，没有覆盖或晋升。正式包与当前源码检查明确失败；本次源码提交不能当作用户已安装、已更新或跨设备登录成功。

现有六 Tab 中「账号 → 更多操作 → 分享账号配置」已接入原 Relay：发送端输入真实可信 HTTPS 服务地址，创建配置邀请，查看真实 URL、到期时间、剩余领取数，复制、查询、撤销，并可重新查看已保存邀请。「账号 → 领取分享配置」支持粘贴邀请、检查网站和状态、保存独立 alias；空 Cookie 账号可分享，重名新增而不覆盖，原网站会话不变。接收页面需先打开邀请的网站。过期、撤销、安装身份、真实点击、Chrome 服务地址授权与未知结果继续拒绝；失败不自动重新领取。并发保存冲突只重新读取状态，已领取配置可由下一次明确点击继续本地保存。

这次**只接通配置**。设备会话分享明确返回 `E_SHARE_DEVICE_KEY_STORAGE_REQUIRED`：现有 Foundation `captureBackup` 对真实非导出 `CryptoKey` 拒绝 `E_VERSION / Unsupported backup value`，安全持久化与恢复合同尚未闭合。没有增加导出私钥、明文 Cookie 分享或第二套 Runtime。配置领取、Cookie 写入读回、网站真实登录分别记录，不能相互替代。

最终定向 Node 158/158、React 候选编译和候选来源检查通过；独立审查发现的撤权窗口、已删除账号假成功、容量消耗领取及冲突后旧 revision 已修复。共享 Host 初次回归仍有失败，其中三条 Cookie 测试在 HEAD 原 Host 对照同样失败；完整 SW 编译被 `src/analytics/host.js` 的 Reading TOC 旧路径阻断。Cookie 服务组件 121492 B **不是完整 SW 体积通过**。因此保留旧正式包，不以候选或组件检查替代正式晋升。

本机 Relay 曾在 `127.0.0.1:8713` 以开发 HTTP 启动并通过 `/health`，不是 LAN HTTPS。最新候选的 Mac Chrome 本机 A/B URL 切换、两 Profile、320/360/400/440/520px、200% 缩放、双设备 HTTPS、配对、会话恢复及网站登录均为 `NOT_TESTED`，不继承历史候选 PASS。本轮不评分，不宣称达到 95。证据、命令和下一步见 [`evidence/r31-s3-finish-20261030.json`](evidence/r31-s3-finish-20261030.json)。

## 远端企业服务工作线 · 原候选历史

以下为远端原候选的版本与验证记录。该历史合并保留 S3 与企业服务两条功能；当时本地正式包为 2.0.57，组合源码未重新编译、晋升或安装，不把下文原候选版本当作当前正式包身份。

## 服务连接与同步策略：当前开发边界（2026-10-31）

当前为**源码开发 / COMPILED_NOT_INSTALLED**，尚未完成「企业页 → 真实 Native 授权连接 → 对应管理页」闭环。未修改日常扩展加载目录、扩展 ID、Native 配对或已有 watcher；唯一正式 JSON 仍为下方的 2.0.54，不包含此次企业页增量。

| 用户操作 | 当前结果 |
| --- | --- |
| 企业页添加、改名、断开服务配置 | 已实现本地可信元数据存储；本机配置不填端口，公司配置仅接受精确 HTTPS origin。保存后明确显示未连接 |
| 从当前站点已保存账号建立关联 | 已实现本地草稿及固定可信消费者：连接后只选实际读取的 codex 资源，明确提交精确 origin/alias/version/Store/Partition；始终 `UNVERIFIED`，不会证明同一登录身份 |
| 企业页连接本机服务、打开对应管理页 | 已实现注册服务选择、手动连接、远端解绑/断开及固定 SW 内部消费限定管理页；仅当前 Host 协商并登记真实服务后可用；通用 Go 转发已有源码及进程验证。真实 Native 操作 `NOT_TESTED`，不猜端口、不向沙箱交付一次性链接 |
| 终端启动既有本机管理页 → Cookie 同步设置 | 普通 serve 无需 OpenDesk 即可启动，已用隔离假账号验证真实 CLI/一次性配对与浏览器设置页；后台保存只改变期望策略，未接入设备时显示空状态 |
| 可信进程协议与指定资源管理页 | 已实现 Node 适配器、设备/关联/策略状态合同和一次性资源会话；已用真实 Node HTTP、虚构设备和临时 Chromium 操作验证，不代表 Native 已接通 |

企业页仍沿用原六 Tab、原 `cookieAccount` Host、Foundation 存储与安装身份检查。账号关联绑定当前站点和账号版本；安装变化、断开、账号删除或版本变化不会继续显示有效关联。未确认写入只允许重新读取核对，不自动重试。管理页的未知期望策略保存保留原操作 ID 和正文，可查询原回执；用户明确留档后须 GET 核实当前版本并重新审阅，才能手动创建独立新操作。留档不代表原操作失败。

**本轮通用接线已完成源码与隔离进程验证：** Browser 复用原 Native Port 客户端，Node 复用显式启动的 socket provider 和业务适配器，OpenDesk `internal/browserbridge` 只增加通用登记、协商、UUID→单调 `req_N` 转发与退出清理。真实 Go/Node 进程经原认证 socket 跑通连接、资源、关联、期望策略/显式接受及受限管理会话；Chrome 的 Port、权限与安装身份仍为合成环境，因此真实企业页链继续 `NOT_TESTED`。此前固定 Cookie 消费者的 Foundation/手势/撤权证据继续保留，未更改可信来源 pin。旧 CLI/项目文件/AI 协议不代用服务通道，业务和凭据留在独立 Node 项目；不把沙箱字段直接作为认证证明。[通用协议与定向验证入口](../../native-agent/managed-services/README.md)。本轮在各仓库现有主分支（Browser `main`、OpenDesk `master`）工作并保留并行 socket 生命周期改动。公司 OAuth、DNS/SSRF 连接校验及真实公司部署继续未实现。

`trusted/service-session.js` 仅随固定 SW 编译，另存有界非秘密会话和原操作账本。远端写入同时核对本地配置 revision 与可信 sessionRevision，重新连接和远端读取后，旧确认必须重新审阅。消费者重启或 provider 变化不能凭持久状态恢复连接权限；未知写入仅查询原 GET 回执，不能重发。管理页 URL 在 SW 内验证精确已注册 origin、资源路径和一次性 fragment 后直接打开，不进入 Tool DTO 或存储。已确认断开后的重新连接仍须用户独立审阅和点击，使用新连接/操作身份；未知管理页打开只能明确留档，不冒充原操作失败。账号已过期的远端关联仍可明确解绑，确认撤销后才能移除本地记录。

本轮没有发送 Cookie、调用真实上游额度、自动轮询、增加 Chrome 权限或实现备份传输。同步只接受 `ACCOUNT_METADATA` / `USAGE_SUMMARY` 的手动策略状态；Cookie 备份、恢复和加密上传延期。运行入口和小型协议见[后端说明](ai-account-usage/README.zh-CN.md)；本次验证与未测项见[开发证据](evidence/service-binding-core-20261031.json)。旧设计评分只证明当时的设计审阅。

## AI 账号额度模块：唯一业务归属与当前入口（2026-10-30）

Cookie Editor 是本组合功能的唯一项目 owner。额度管理的唯一源码已从 `services/ai-account-usage/` 收拢到 [`ai-account-usage/`](ai-account-usage/README.zh-CN.md)，业务测试在 [`tests/ai-account-usage/`](tests/ai-account-usage/)。原服务目录不再持有实现或转发入口。

| 位置 | 维护职责与执行边界 |
| --- | --- |
| `app/`、`src/root.html`、`tool.config.json` | 原六 Tab 沙箱 UI、Cookie Controller 与适配器；唯一正式 Tool JSON 仍是 Cookie Editor 自己的包 |
| `trusted/` | 固定编译的 Cookie 账号服务与可信存储，随 Browser 交付；动态工具包不能替换 |
| `ai-account-usage/*.mjs` | 独立本机 Node 采集、授权来源、历史和同源管理服务，不打入 Tool JSON、沙箱或 SW |
| `ai-account-usage/web/` | 正式 React 管理页及同源构建；`preview/` 是虚构数据生成物，旧证据仅证明各自历史候选 |
| `tests/ai-account-usage/` | 全部额度业务 Node 测试、旧设计原型测试和两条显式 Chromium 驱动；Node 自动发现不启动 Chromium |

从仓库根运行，复用现有本地依赖：

```sh
npm test --prefix projects/cookie-editor/ai-account-usage
npm run build:web --prefix projects/cookie-editor/ai-account-usage
npm start --prefix projects/cookie-editor/ai-account-usage
```

上面的 `npm start --prefix …/ai-account-usage` 命令仅开启本机管理服务并显示一次性连接链接，不查询上游。服务停止后会话失效；页面打开只读缓存，只有明确手动刷新才查询。代理、自定义授权配置、定向单项测试与独立 API 读回见[模块说明](ai-account-usage/README.zh-CN.md)。数据仍使用原 `~/.opendesk/ai-account-usage/`，认证文件不迁移、不复制。

**正式账号入口尚未接通（NOT_IMPLEMENTED / SYSTEM_CHROME_NOT_TESTED）**：目前可用链是「本机启动命令 → 一次性配对 → 既有 React 管理页 → 已另行授权的 Codex alias → 缓存／手动刷新」。Cookie Editor「账号」页尚不能打开对应额度页；保存 Cookie 或同名 alias 不构成 Codex 授权和身份映射。原型额度图标不代表正式接线。缺少可信账号映射和管理会话发现时停止，不添加假成功入口，不经沙箱或账号按钮传递 Cookie/Token/配对秘密；现有本机终端的一次性配对链接保留原合同。[缺口复现与后续边界](evidence/usage-entry-gap-20261030.md)、[本轮迁移与复核记录](evidence/usage-ownership-20261030.md)分别保留证据等级与未完成项。

## 账号保存状态与分享配置排版 · 2.0.54（2026-10-29）
## 历史：账号保存状态与分享配置排版 · 2.0.54（2026-10-29）


新建或首次关联账号后，固定可信服务在保存成功后按原文档、授权和完整 Cookie 快照再核对一次。确认相同时，账号页顶部显示账号名和「当前快照（保存时已核对）」，列表显示「已核对」；空快照、页面变化、撤权、版本变化或无法核对时只保留保存结果，不猜测当前账号，也不声称网站已登录。状态仅限当前应用会话，普通账号元数据不能建立这项确认。

分享配置修复单选框继承通用输入框全宽样式导致的错位，统一标题留白、两种邀请方式、有效期与领取次数对齐；低频说明折叠展示，进入分享页聚焦标题，返回后恢复原账号操作焦点。真实分享服务仍未上线；同源交互预览使用虚构数据，不产生分享权限。

唯一正式包 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json) 为 **2.0.54**，SHA-256 `58a102a648c71321c9b4fad42bb744694e79b0d197eb686a1a8fe2dafb047b2d`，ID／权限列表不变。原 Vite 编译、15 项账号回执消费者测试、71 项可信账号服务测试、10 项受影响共享域／分区捕获回归、共享样式及编译来源漂移保护、8 项原打包门禁、候选晋升和源码一致性核对通过。同源 JSX + Mock SDK 已实际操作新建账号、两种邀请方式及返回焦点；本机截图为 `artifacts/cookie-account-ui/account-created.png` 和 `share-layout.png`。

可信服务 Git blob `2efe25ce9ac264bf3ac0e5bad1978375a9ef7280` 经独立只读审查后更新原固定来源锁。精确 SW 来源准入、其他目标拒绝、字节漂移及符号链接拒绝已定向核对；没有放宽固定来源规则。

**PACKAGE_READY_INSTALL_NOT_TESTED / SYSTEM_CHROME_NOT_TESTED**：本轮没有替换日常 `dist/development` 或安装本包；真实 Chrome 的加载路径、开发连接和新版本原入口尚未验证。新增状态核对属于随 Browser 固定编译的可信账号服务，仅更新 JSON 不会更新该服务。production、完整验收及评分继续延期；上述预览不作为原生证据。

## 网页状态解析与导航恢复 · 2.0.53（2026-10-29）

本轮按系统 Chrome 反馈修复核心状态链，未进入 production 验收或评分。已复现并修复三类源码缺陷：

- 共享目标解析器先检查加载状态，导致仍报告 loading/unloaded 的受限地址被误分类为 `E_DOCUMENT_UNRESOLVED`。现在先检查当前／待导航地址类型；受限页不查询主文档，也不产生可管理目标。
- 刷新进入 resolving/unavailable 后丢失事件筛选用的 Tab ID，后续导航通知可能被忽略；也未监听主文档完成事件。现在私有事件路由独立保留，并在活动标签切换时同步更新，防止旧标签后台导航取消新查询。事件只触发重新观察，准入仍须完整 URL、Origin、活动主文档及二次活动标签核验。
- Cookie 适配器的共享原因变量可被迟到旧请求覆盖。现在每次原子返回目标和原因，Controller 在代次核验后使用同次结果；旧网站 Cookie 回执不能恢复到新网站。

公共缺口已由 `tests/environment/current-page-target.test.mjs` 的失败用例证明：链路为 `src/ui/current-page-target.js → src/ui/sidebar-tools.js currentPage.info → app/adapters/browser-sdk.js → app/controller/cookie-controller.js → CookieEditorApp.jsx`。公开 `currentPage.info` 在不可用时不提供可操作目标，沙箱不能自行调用 Chrome 重新分类，因此仅在原共享解析器修复通用导航问题，没有增加 API、权限、Host 或单工具分支。

受限页仍只显示顶部说明卡片，六个产品 Tab 保留。未解析状态改为「暂时无法确认当前网页」，隐藏无效编辑区，只保留手动「重新检查」，不再显示「离线文件」。其他可恢复错误保留原有恢复入口；没有增加轮询重试或放宽文档绑定。

唯一正式包 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json)：**2.0.53**，SHA-256 `7aff388a393da03159a77ff90354d2411bab6b4ca6f7911f62ef938f63b71062`。应用原 Vite 编译通过，buildId `50d7021e1c3352b1e3838687b3219358606f4a8046fbd167ed7c06103555cbd4`；经原 `app:update`／打包器生成候选、门禁、显式晋升与源码一致性核对，ID／权限列表不变。

本轮最小验证：共享目标与导航 18/18、真实卡片组件渲染 3/3、Cookie Controller 62/62、适配器权限及分页隔离 4/4、受影响账号回执消费者 11/11、编译产物／来源漂移保护 2/2、原打包门禁 8/8 通过。新增竞态与分类用例先复现失败再修复。同源 JSX + Mock SDK 浏览器预览确认受限／无活动网页无操作按钮、未解析状态单一重查、正常工作区恢复、缺少权限时写入禁用；截图在本机 `artifacts/cookie-editor-page-state-20261029/restricted-card.png`，属于虚构数据证据。2.0.52 记录的三条无关历史静态断言未修改、未重跑，不计为本轮通过。

**PACKAGE_READY_INSTALL_NOT_TESTED / SYSTEM_CHROME_NOT_TESTED**：系统 Chrome 清单可见扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`；扩展页面此前被浏览器工具策略拒绝，本轮未绕过该限制。实际加载路径、Cookie 工具版本、开发服务连接及用户故障时的 URL／reasonCode 仍未实读，不能把上述源码复现当作该实例的运行时根因证明。未安装本包，未重编或替换日常 `dist/development`；工具 JSON 仅包含应用代码，共享解析器修复还须经原 Browser 开发更新生效。下一条未验证操作仍是：系统 Chrome 原入口核对身份后，打开受限页的 Cookie Editor，再切换普通 HTTP(S) 网站，确认卡片与真实工作区恢复、旧网站数据清除。production、全量回归及评分继续延期。

## 受限页面提示优化 · 2.0.52（2026-10-29）

Chrome 内部页、扩展页、隐身窗口及没有活动网页时，Cookie 页正文顶部仅显示一张提示卡片，不再附带「离线文件」按钮或整套禁用的 Cookie 编辑区。卡片复用共享样式，统一标题、正文换行与 12px 留白；普通网站、授权流程及可恢复错误原有操作保留。

唯一正式包 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json) 已通过原 Vite 编译、候选包门禁、显式晋升及源码一致性核对；版本 **2.0.52**，SHA-256 `aeb83b15cdabb3f070b60d2d58c4579a89cb164682e59a5d7b49bea7bf752042`。本轮只修改应用界面与包，不修改 Browser、SDK 或可信 Cookie 服务。

同源 JSX + Mock SDK 预览已检查受限页、无活动网页、正常列表恢复、权限缺失恢复操作和深浅色显示；源码/样式定向检查 18 项及打包门禁 8 项通过。原静态测试另有 3 条既有失败（导入区/导出区表达式缺少现有 `cookieReady` 条件、文件导入断言仍要求立即导入），已核对修改前 HEAD 同样不成立，本轮未改写这些断言。预览截图位于本机 `artifacts/cookie-editor-restricted-card-20261029/restricted-card.png`。

**PACKAGE_READY_INSTALL_NOT_TESTED**：浏览器安全策略拒绝读取 `chrome-extension://` 页面，本轮未安装或复测真实扩展页面。虚构数据预览不作为 Chrome 原生通过证据；下列 2.0.50 等记录仅证明各自历史候选。

## R2.8-LOCAL · 2.0.50 正式包与增量验收（2026-10-29）

原 R2.8 的六 Tab、极简授权弹窗与可信 Host 实现沿用 `93d6fba88`、`59345ab97`、`5d1fb2e1e`，未重新设计页面或修改已确认原型。此次仅对齐版本、通过原打包器晋升新包，并修正不再符合当前审阅流程的测试断言。

- 唯一正式包 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json)：**2.0.50**，225953 字节，SHA-256 `fe9ec22597abdc3309ef15211bc79cbe1df32be1d4188fd4945af97efc80865e`。`--check-project` 已确认与当前 React 源码／编译收据一致；ID 和权限列表未变。
- React 编译收据 buildId `32e3afe4a14772df4012b6f8800ae9847bc3f52212f140911316d09e3d267c05`；JS 144463 字节、CSS 60750 字节。工具包不包含可信 Host，Host 仍随 Browser 固定编译。
- 独立源码快照的 **production MV3 构建及原包验证 PASS**，最新 main 候选（源码 `abc56d3fd`，包含远端 `6bcaf4d67`）packageHash `c251e98e9f3086b9bbfe0ab5c4bfe39085adf22f4d5f61a3ecaf4f10da76612b`，117 个产物哈希全匹配。内置 Catalog 的 Cookie Editor 版本、大小、SHA 和包原文均匹配本次正式 JSON。可信账号四项来源 pin 全部匹配，未重置哈希或放宽来源校验。
- Mac CFT 155.0.8059.39 已从真实 Chrome 扩展菜单进入 production Side Panel，实读工具版本 2.0.50。首次弹窗后方六 Tab 可见；关闭后顶部显示小「授权」，企业页可浏览，Cookie 新建／导入／导出保持禁用；单击授权后自动恢复真实 Cookie 操作，无需另行启用或手动刷新。
- **本地原生核心流程 PASS**：虚构 Cookie 新建、编辑、重新读取及删除；JSON 导入预览／确认／值读回（最新候选）；下载文件逐字段核对（首次候选，未冒充新候选下载复验）；账号保存、重开持久化与可信切换回执。Host 撤权及 Chrome 网站访问开关关闭后，旧 Cookie 和值清除，六 Tab 保留且写入禁用。缺少 Chrome 权限时，一次点击只出现一个原生弹窗；拒绝、Escape 取消均不假成功，允许后自动恢复真实列表。切换 `127.0.0.1 → localhost` 后旧值消失，重开工具无需再次授权。
- **首次候选剪贴板补验 PASS**：首次 production 候选的新临时 Profile 中，原生复制／粘贴读回 `od_r28_clip_probe` 的完整真实 JSON，导入预览 1 条可导入、0 条跳过。显式点击文本区后正常；此前驱动焦点／其他文本异常保留为历史观察，未据此修改产品代码。2.0.45 已移除口令／锁定 UI，本轮不恢复旧设计；新存储、旧会话密钥迁移、锁定遗留密文保护定向 3/3 PASS，原生旧密文迁移未测。
- 最新 main 候选已在独立 Mac Chrome Profile 复验核心流程，扩展 ID `hkohjjlflpkfjagakmamniddcmljdmmd`、Host `c85fa694-5769-456d-a746-0761fca5e70e`。24 条带 UTC 时间的 [原生 AX 摘录](evidence/r28-latest-main-native-20261029.json) 分别关联授权、撤权、拒绝／取消、切站、真实 CRUD、复制／确认导入、账号保存／切换和实际加载路径。共享 Host 三项回归 3/3；远端 Fingerprint 新增的 Browser `debugger` 权限未用于 Cookie。新旧候选身份与下载证据分开保留。
- 最新候选独立八维评分平均 **94.5/100**（历史 91.5／93.625 保留），每维 ≥95 的目标仍未达成，未发现已证实的本轮核心交付阻断。 用户已明确选择「按本轮范围交付，保留评分差距」；本轮交付收尾，评分和未测项不改写。
- Node、MV3、来源审核和原生观察分别记录；官方目录全组另有无关 `quick-notes` 正式包与共享 CSS 不一致的断言失败，未修改该包或删除保护。

完整分层结果、资源归属、评分与剩余操作见 [R2.8 本地验收记录](evidence/r28-local-20261029.md)，结构化身份和原生观察转录见 [`evidence/r28-local-20261029.json`](evidence/r28-local-20261029.json)。原始构建／测试日志在本机 `artifacts/sidebar-tools/cookie-editor/r28-local/`；**PASS 仅限已记录的本地核心流程，不代表所有高级场景或全站正式验收通过**。

## 共享域账号快照与恢复修复（2026-10-29）

固定可信账号服务通用支持合法共享域 Cookie，例如在 `www.csdn.net` 保存包含 `.csdn.net` 的账号，保留原 Domain、literal Path、Store、Partition 及 HostOnly 属性。同名同 Path 的 HostOnly 与 Domain Cookie 分别保存和切换。复用已有全站完整管理授权，或当前站点与精确父域各自的管理授权，并核对 Chrome 权限；共享 Cookie 本身仍会影响使用它的其他子域会话。

保存会检查已授权父域的各 Path，不再要求该域先有匹配当前页面路径的 Cookie。域候选以 Chrome 返回的当前文档 schemeful site 为界，不猜“最后两级域名”，不将兄弟主机或其他 Partition 纳入快照。注销后即使所有实时 Cookie 已消失，也可恢复可信服务此前保存的账号；快照不提供新权限，仍须通过当前授权、Store、Partition 和原文档核验。

未分区与原生当前精确分区分别读取，避免 Chrome 默认查询只返回未分区 Cookie 而静默漏收；保留分区的 topLevelSite 与 hasCrossSiteAncestor。保存、切换和写入回读时重新检查安装及授权代际，缺失或变化时停止；未知写入不自动重试。精确删除按完整身份选取和回读，避免同名 Cookie 的原生单条选择或 URL 规范化阻挡合法操作。Cookie 值继续仅留在可信服务和 Foundation 存储。

本轮修复在 Browser 固定可信后台及原 Cookie 驱动；只导入工具 JSON 不会更新后台。**真实 CSDN / Chrome 扩展界面仍为 NOT_TESTED**：此前 Computer Use 安全策略已阻止访问扩展页面，本轮不绕过。源码、定向回归、独立审查、来源校验及产物状态见 [本轮工作记录](../../docs/framework/workstreams/cookie-editor-csdn-20261029-01a183bf.md)。并行 UI/工具包更新单独维护，不作为该后台修复已生效的证明。

## 当前核心增量：R2.6 · 2.0.46（2026-10-29）

按最新要求，本轮只完成账号核心闭环和相关增量验证。修复可信保存回执访问已脱敏 Cookie 数组的问题：计数在 Vault 内计算，React 只收到 `cookieCount`。预览复用正式 JSX，经原 Vite 流水线重建，生成字节与当前 HEAD 一致；未维护第二套 JSX。

唯一正式包为 **2.0.46**，223877 bytes，SHA-256 `255f1f5f793683c956229fb0914d6aa314e9b016ef9c0157a4bc43b3f97006fa`，已通过原打包器的候选、定向检查、晋升及 `PROJECT_PACKAGE_MATCH`。预览测试 28/28、账号/回执/Vault 41/41、来源保护 6/6、包定向 3/3、正式 JSON 1/1，以及 R2.6 Chromium + Mock SDK 3/3 通过。

真实 Mac CFT 155 加载原 `dist/development`，开发服务已连接，实际工具版本 2.0.46。新增“新账号 1 / 2”、顶部保存、不同 Cookie 快照切换与 Chrome 回读、无变化更新提示、非当前账号禁用更新、工具重开持久化、网站隔离及默认匿名分享未上线禁用均已实际执行。完整浏览器重启被启动器退出超时阻断，记 `NOT_TESTED`；专用进程已退出、Profile 已清理。原生故障注入、value-only 更新、production、全视觉/尺寸矩阵及八维评分延期。当前来源锁匹配，视觉仍有差异，不标视觉 PASS。

本轮命令、指纹、实测边界与本机截图索引见 [`evidence/r26-local-20261029.json`](evidence/r26-local-20261029.json)。以下旧版本只证明各自候选。

## 历史 2.0.45：移除本机加密仓库（2026-10-28 · 2.0.45）

按用户要求删除账号页的「本机加密仓库」、设置口令、解锁和锁定交互。现在点击「＋」后直接命名并保存当前网站账号，继续保留原有账号切换、重命名、更新、删除及权限校验；本轮未修改 HTML 原型。

账号快照使用已有 Foundation `frameworkKV`，仅由固定可信 Worker 访问，Cookie 值不写入 Sandbox 元数据或普通 `chrome.storage.local`。升级不删除旧密文：已有可信会话密钥可读取时自动迁移；否则保留原字节并明确提示未迁移，可重新保存当前网站账号。新流程不再创建口令或加密仓库。

唯一正式文件 [`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json) 为 **2.0.45**，SHA-256 `82158bf3a33fb8fd6f6661335ff2b8a9b07664a19cbc919fe54201f5e036ef96`。原 React 编译、候选包门禁、晋升及 `PROJECT_PACKAGE_MATCH` 通过；账号存储/切换、回执与界面定向测试通过。源码 Chromium + Mock SDK 已实际完成「首次点击＋ → 命名 → 保存」，页面无口令或仓库控件；本机证据为 `artifacts/cookie-editor-remove-vault-20261028/`。

**状态为 `PACKAGE_READY_INSTALL_NOT_TESTED`。** 可信账号存储同步修改了 Browser 固定代码，使用新流程还需更新对应 Browser 代码；仅导入 JSON 不代表可信代码已更新。本轮没有替换现有扩展、覆盖共享 dev 输出或执行真实 Chrome 安装复测。下面各版本原生证据仅对应原候选，不能升级为 2.0.45 PASS；production、全量验收及独立评分继续延期。

通用视觉审计器自检被现有原型来源锁拒绝：配置仍固定 `020adbf22005cba219af4ff27cd3f3e492978bed`，并行合入的原型为 `6d1eaace4113dc574b07f71c3faa2977c3e68041`。未改写锁或把该项记为通过；本轮无口令保存的独立 Chromium 用例不依赖该审计器，已通过。

## 历史可安装包与原生复测（2026-10-28 · 2.0.44）

当时的正式包 **2.0.44** 已在专用 CFT 155 中通过原官方审阅入口从 2.0.43 更新，并读到实际运行版本。六个页面已逐页截图核对主要布局；列表内联导入经「预览 → 确认 → 独立 Cookie 回读」通过。认可 HTML 保持原字节，工具 ID 和能力列表不变。唯一正式文件现已替换为顶部的 2.0.45。

本轮恢复企业、市场、定制和圈子的认可文案及换行，校准卡片、图标、间距和表单样式；保留账号示例、真实仓库状态和权限保护。当前为持续开发环境：加载本仓库 `dist/development`，扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，复用已有 dev watcher。仅操作移交的专用 Profile，不替换日常 Chrome。实际更新后仅通过原设置入口授权本地测试站点。

包为 **221911 字节**，SHA-256 `421bea2335b3d4c448873a604a5b0b212838a806db156de620567490644e51f1`；原打包器候选、8 项包门禁、晋升和最终 `PROJECT_PACKAGE_MATCH` 通过。布局/有效期 12 项、账号占位/可信回执 15 项定向测试通过。记录见 [`evidence/ui-native-2044-20261028.json`](evidence/ui-native-2044-20261028.json)。

**六页主要布局已可见核对，但完整视觉一致性仍为 `GAP`。** 单场景源码预览对照无执行错误、空图标或直接选择器结构/样式差异；通用 DOM 清单仍报告文字、图标、控件及几何/样式差异，不能把包成功或测试数量当成完全一致。原生账号完整切换流程复用下方 2.0.42 的历史证据，本轮未在 2.0.44 重配仓库复跑。production、全量回归和独立评分继续为 `NOT_TESTED` / `NOT_SCORED`，宽度缩放矩阵为 `OUT_OF_SCOPE`。

本机截图：`artifacts/cookie-editor-ui-01a18212/installed-2044-six-pages.png`；源码对照：同目录 `preview-current/report-light-380.json`。专用实例停留在 Cookie 页，保留一条虚构 Session Cookie；重启前的其他 Session Cookie 正常结束，不作为包数据丢失。以下旧版本记录仅证明各自候选，不代表当前正式包身份。

## 历史手动测试包（2026-10-28 · 2.0.43）

当时的正式包 **2.0.43** 包含下述账号/企业布局增量和内联导入实现。该版补齐 App 根容器白底，防止真实 Sandbox 透出灰底；导入样式同步为列表内联区，不再沿用底部 Sheet 定位。认可 HTML 保持原字节。该包先由 2.0.44 替换，当前文件见顶部 2.0.45。

当时的手动安装入口为 OpenDesk「扩展 → 更多操作 → 导入本地工具包」，核对 ID 和版本后确认更新；无需先卸载。仅刷新浏览器扩展不会自动替换已安装工具包；当前文件版本以顶部记录为准。

本次布局、导入预览/确认与可信意图定向检查 **23/23 PASS**，通用包门禁 **8/8 PASS**，正式 JSON 同源检查 `PROJECT_PACKAGE_MATCH`。包为 219938 字节，SHA-256 `31665bfdddd35db1c1e6c55d22c0d7ed086fd753b34bd94df13dac3c1c01ba26`。精简记录见 [`evidence/ui-package-2043-20261028.json`](evidence/ui-package-2043-20261028.json)。

**当时状态为 `PACKAGE_READY_INSTALL_NOT_TESTED`**：该交付时点 2.0.43 尚未实际导入 Chrome，六页视觉一致性尚未完成；下述 2.0.42 原生记录不升级为新包 PASS。后续先完成真实更新和同状态截图核对，再继续修复明显差异；production、完整矩阵和独立评分继续延期。

## 历史布局增量（2026-10-28 · 源码开发）

该轮目标是让账号和企业页恢复原交互 demo 的布局层次，保留无业务数据时的演示区域。实际业务继续限于 Cookie 与账号；企业、市场、定制、圈子保持静态介绍和本机交互占位，不接入企业后台、交易或社群服务。本节描述历史源码，其中仓库交互已由 2.0.45 删除；下面的 2.0.42 原生记录保留为此前候选的证据。

- 账号始终保留状态卡、自动刷新选项、已保存列表与会员区域。首次设置/解锁收进默认折叠的「本机加密仓库」，点击保存会展开并聚焦口令输入；至少 12 字符，提交或收起后清空输入，沿用原加密和授权链。
- 空数据时显示工作、个人、备用三行「账号示例」，明确标注非真实账号，所有示例操作禁用，不计入保存数量，也不传入真实快照回调。锁定且无法读取数量时显示「—」。有真实账号后以真实列表替换示例。
- 企业资源概览始终保留四行虚构资源、席位/预算数值和用量条，并显示「虚构示例 · 非实时」及未接入说明；不再因正式模式无后台数据而删去整块布局。定制、圈子保留原本机交互并补充占位说明。

当前通过既有 [源码预览](http://127.0.0.1:43134/dev.html) 与 [原 demo 对照](http://127.0.0.1:43134/a-b-dev.html) 检查，使用独立无扩展 CFT 154 和 Mock SDK，不读取真实 Cookie。账号空数据、首次保存展开与聚焦、企业四行资源和说明已可见核对。组件状态与原账号回执/导出授权的 15 项定向测试通过；JSX 编译及差异格式检查通过。

本机截图与结果位于 `artifacts/cookie-layout-01a18138/`。此前 source 检查中的导入文件断言仍预期旧的直接导入流程，与任务开始前已有的导入预览改动不一致，记录延期；该布局工作未改此并行流程或断言。该轮当时未打包，后续已纳入 2.0.43 手动测试包；最新安装更新及真实 Cookie 复测见上方 2.0.44 记录，production 和独立评分仍未执行。

## 历史核心开发与原生验证（2026-10-28 · 2.0.42）

**六页正式 React Sidebar App 已通过本轮核心原生流程。** 在本对话独立、可见的 CFT Profile 中，通过原安装审阅链从旧包更新到 **2.0.42**；使用实际 SDK / Host / Chrome Cookie，未使用 Mock。当前是持续开发环境，不是 production 验收或全站兼容结论。本节状态仅对应 2.0.42；当前候选以顶部记录为准。

### 安装身份与复测入口

- 唯一正式包：[`cookie-editor.opendesk-tool.json`](cookie-editor.opendesk-tool.json)，217608 字节，SHA-256 `d8a2b428bceaf6e5208bb7240268c6df2c81e90b13b30a50f00f2059477e7590`。实际安装详情及运行目录 Catalog 均匹配；工具 ID、能力列表不变。
- 当前编译回执 buildId：`5b2e1605dd09b2a93ebdb440241e25e19e1a8e27dd5d3c9a72b437dd48662880`。原 dev watcher 已按原 React 编译器更新产物；本轮复用该 writer，使用原打包器候选→定向门禁→`--promote-from`→`--check-project`，没有第二个 Browser build writer。
- CFT **155.0.8059.39**；专用 Profile：`/Users/shopme/.opendesk-browser/dev-profiles/cookie-core-01a17e8d-b047a7c92bda`，启动名 `cookie-core-01a17e8d`。本轮仅操作此实例，保留日常 Chrome、其他 Profile、现有 watcher 与测试服务器。
- Chrome 扩展详情实读加载目录为本仓库 `dist/development`，真实扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`。可信“调试→本地开发服务”实读已连接，观察时构建指纹 `dad9e5434729`；后续 dev 更新可改变指纹。
- 标准核心页面：`http://127.0.0.1:43111/demo-form.html`。所有 Cookie、名称与场景均为本轮虚构数据；没有读取个人 Profile 或真实站点登录信息。自动切换另使用同一测试服务器的根路径，以满足既有根 Fragment 合同。
- 结束时保留三个 `od_core_01a17e8d_*` 测试 Cookie、Core Alpha / Core Beta Renamed 两条加密快照；自动触发已关闭，仓库已锁定。测试口令仅适用于此虚构仓库：`fictional-cookie-core-01a17e8d`。

### 六页实测结果

| 页面 | 本轮真实用户操作 | 边界 |
| --- | --- | --- |
| Cookie | 列表、搜索、新建 Session、编辑值与相对有效期、取消不写、JSON 系统剪贴板导出、预览后确认导入、错误保留输入、预览取消、单条删除及 Host-only 清理、重开回读通过 | 新建/编辑/导出最初在 2.0.40 实测；导入确认在 2.0.41 实测；2.0.42 复测导入错误/预览/取消，且账号切换真实恢复三条 Cookie。未改动的流程复用同源证据；文件下载与其他格式未在本轮原生复测。 |
| 账号 | 保存两条快照、手动 Alpha/Beta 切换并独立回读 Cookie、重命名、临时快照更新与明确删除、锁定/错误口令/正确解锁、重开持久状态通过；空站点保存返回 `E_ACCOUNT_EMPTY`，名称与错误保留，跨页与 Escape 的继续编辑恢复焦点 | 已应用标识仅表示当前会话最近一次可信快照回执，不证明网站登录；外部仅值变化不一定能由元数据检测。修复后首次空仓库配置有 Node 回归，本轮未重置已配置原生仓库重复首次配置。 |
| 企业 | 无数据明确显示“尚未接入”，进入定制通过 | 真实企业、席位、用量、预算接口未接入。 |
| 市场 | 本地搜索、分类及账号管理、自动切换设置、Expiration 跳转通过；Expiration 未自动写入 | 无在线交易、共享账号或线上市场服务。 |
| 定制 | 选择方向、生成摘要、跨 Tab 保留通过；2.0.42 的可信复制成功，系统粘贴内容与摘要逐字一致 | 关闭或刷新不承诺持久化；没有自动发送、建单或配置商务联系方式。 |
| 圈子 | Telegram / Discord / 微信展开、切换、收起通过，明确显示待公布 | 真实邀请与联系方式未接入，未对外发送消息。 |

### 本轮修复及受影响保护

1. 导入增加“预览导入→确认导入”，预览只显示名称/域/路径与数量，不写 Cookie、不取得写入 intent。值不进入 React state；输入/文件/覆盖策略变化使预览失效，未知结果禁止重试。
2. Chrome storage 回读会重排对象键。加密仓库与自动切换栅栏改为完整字段值比较，仍拒绝缺失、额外、篡改和并发回执；保留冲突与未知结果拒绝。
3. 手动切换后在同一有效目标/epoch 同步元数据，保留可信已应用快照标识；切站、撤权、锁定、删除或可观察变化清除标识。仓库操作未知结果使用对应提示，不误称已写 Cookie。
4. 定制摘要与账号链接复用原有一次性导出授权；复制前后验证上下文，结束释放 intent，没有新增 SDK、Host、权限或安装路径。

原生自动切换：关闭时拒绝；只允许显式白名单；深路径拒绝；同一本地测试 Origin 的根 `/#od-account=...` 在最终可信代码中成功切到 Alpha，独立 Cookie 回读一致，栅栏回读为 `applied`。修复前未知请求没有自动重放，复测采用新明确请求。没有验证其他站点/SPA 适配。

原生撤权：可信设置撤销后，业务 Sandbox 隐藏且内容清空，读写入口不可用，实际 Cookie 不变；经原授权入口恢复后重新读取。执行世界仍是 manifest Sandbox，`chrome.runtime/cookies/permissions` 不可用，CSP `connect-src 'none'`；不是可信宿主内运行用户代码。定向 Node 回归继续覆盖权限预检拒绝、未知写入不重试和过期异步回执。

### 证据与未执行项

本机原始证据：`artifacts/cookie-editor-core-01a17e8d/results.json`、`installed-2042.png`、`import-preview-2042.png`、`final-cookie-2042.png`。可提交的精简身份及证据索引见 [`evidence/core-native-20261028.json`](evidence/core-native-20261028.json)。截图与临时包不提交。

相关回归：导入预览 9、仓库 30、账号 UI 回执/复制 10、可信切换及栅栏 10、定向 Controller/来源保护 7、包来源 3 项通过；语法、diff 与最终包同源检查通过。没有运行 Browser 全量构建、全套回归、production、跨浏览器/缩放宽度矩阵或独立评分；这些仍为 `NOT_TESTED` / `OUT_OF_SCOPE`，不影响本轮核心开发收尾。

正式源码仍在 `app/`，业务通过原 Controller / Adapter / SDK / Host / Authority。`preview/react/` 的 Mock 只用于 UI 预览，不能替代以上原生证据。2.0.40、2.0.41 是本轮被最终包替换的中间版本，工具目录只保留一个正式 JSON。此前“仅 dev、不打包/安装”的阶段记录已被本轮明确授权与实际更新取代；下文历史版本仅证明各自候选。

## 样式归属（2026-10-28）

应用主题、`--od-cookie-*` 色板与 `cookie-button--*` 专用变体保存在 `src/react.css` 的 `@scope (.cookie-editor-react)` 内，继续复用公共 `od-*` 控件。Cookie 权限界面的可信样式由本目录 `trusted/host.css` 持有，通过原可信 React 根固定引入；通用设计文件不再携带 Cookie 业务规则。

本次为源码拆分，浅深色与控件状态已进行浏览器计算样式对比。正式 JSON 保持原发行身份；源码迭代完成不表示已晋升或更新现有安装。

## 同版本发行身份漂移修复（2026-10-26）

Chrome for Testing 155 的已安装 2.0.39 摘要为 `892887021f7135301bf40e171197f1352923e7339b4fd71489bcb1ee0e0c5202`，但持续开发内置目录从当前共享 CSS 重新打包出同版本 `bd4767d5c94feb35f48083c9dbe4368f47e8a3f691ca0a5325ed910dc3e1efa8`。版本相同导致没有更新入口，可信 Host 的精确来源校验因此拒绝一键导出。

官方 Catalog 现通过已有 `packageFile` 读取本目录唯一正式 JSON，避免未晋升的开发编译改变发行身份。不修改正式包、安装记录、Host、站点权限或撤权检查。定向回归检查正式包与内置资源逐字节一致、开发 CSS/配置变化不影响发行、符号链接拒绝。原生复测结果见本轮 [工作记录](../../docs/framework/workstreams/cookie-editor-release-identity-20261026.md)。

共用打包器同时拒绝以相同或更低版本晋升不同字节；旧正式包损坏、身份不符时保留现场并拒绝覆盖。同一份包重复晋升仍正常通过，合法新版本与既有自动 PATCH 流程继续可用。

本轮持续开发环境原生结果：CFT 155 的 chatgpt.com 上，取消「包含 Cookie 值」后的 JSON 复制与下载均成功；下载文件 2617 字节、9 条记录且无 `value` 字段。未读取或导出 ChatGPT Cookie 值。CFT 156 加载的历史 production 快照缺少 `sidepanel.html`，当前入口被阻塞；CFT 149 的当前安装列表未见 Cookie Editor。用户确认第 4 个是日常 Chrome，其当前侧栏正审阅另一个工具的安装，保留该界面，未复测导出。不能宣称四个浏览器均通过；本轮不改写历史快照或其他任务。

## 2.0.39 导出故障定位与提示修复（2026-10-24）

系统 Chrome 的 2.0.35 在官方候选更新后，一键导出被 Host 以 `E_TOOL_RUNTIME_UNAVAILABLE` 拒绝；原界面把该错误隐藏为 `E_COOKIE_EXPORT`，取消“包含 Cookie 值”后也一样失败。现通过原可信安装器同 ID 更新至 **2.0.39**，能力列表不变。工具遇到发行身份不匹配时明确提示从扩展列表审阅更新；缺少真实点击、敏感值回执不完整、容量限制、取消和结果未知也分别给出处理方式，不显示 Host 异常正文。

导出仍必须先取得原有站点及授权代际绑定的一次性 Intent；身份、点击或授权拒绝时，不读取 Cookie 值、不尝试其他导出通道、不自动重试。JSON、Cookie Header 和无值 JSON 元数据的复制/下载经定向 Controller 测试覆盖，原分区 Cookie 的 Header 无损限制保留。未修改共享 Host、Authority 或权限模型。

唯一正式包为 `cookie-editor.opendesk-tool.json`，125893 字节，SHA-256 `892887021f7135301bf40e171197f1352923e7339b4fd71489bcb1ee0e0c5202`；经原打包器候选门禁、显式晋升及同源检查。系统 Chrome 已完成安装。旧授权记录仅包含 `https://chatgpt.com` 与 `http://127.0.0.1:43111`；用户随后明确同意新版的全站 Cookie 管理范围，当前真实入口已授权可用。2.0.38 为本轮已被 2.0.39 替换的中间安装版本，不保留第二份正式 JSON。

系统 Chrome 开发环境原生复测（扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，已连接既有开发服务；非 production 验收）：在 `http://127.0.0.1:43111/demo-form.html` 通过 Cookie Editor 新建 `opendesk_export_check=fixture-20261024`，JSON 与 Cookie Header 的包含值复制、下载均 **PASS**。复制内容粘贴至本地页面控件核对；JSON 可解析，下载文件显示完成且文件内容中的测试值一致。取消“包含 Cookie 值”后的 JSON 复制亦 **PASS**，可解析且没有 `value` 字段或测试值。未导出 ChatGPT 登录 Cookie；本轮创建的测试 Cookie 已通过原界面删除，既有本地 Cookie 保留。分区 Cookie、其他网站与 production 包未在本轮原生复测。

定向验证：

```sh
node --test tests/environment/cookie-editor-react-controller.test.mjs tests/environment/cookie-editor-export-intent.test.mjs tests/environment/cookie-editor-react-source.test.mjs
node --test --test-name-pattern 'canonical packer rejects|built React JSX' tests/environment/cookie-editor-react-build.test.mjs
node scripts/build-sidebar-tool.mjs examples/sidebar-tools/cookie-editor --check-project
```

## 2.0.37 一次完整授权：错误处理增量交付（2026-10-24）

继承 `dd8ae879` 及最新 `main` 的完整授权事务，不修改可信 Host：一次明确管理授权包含已声明的读取、敏感值、写入、观察和清理，旧部分授权由一次明确补全完成。敏感值继续默认遮蔽，不进入 React 快照或持久化 UI 状态。

本版移除 Controller 的“独立 Cookie Value 授权”旧提示，分别报告授权不完整、无效敏感值回执、Cookie 冲突、Chrome 权限失效、Store/Partition 不匹配。Chrome 权限失效会清除列表、待处理读取及预检；保存前失败不会写入，已发出的未知写入不重试。SDK 合同测试的离线 fetch fixture 同时修正为：可选远端发行不存在时返回 404，不再错误地把本地目录当成远端发行。

本轮交付快照由 `bbaeb75980d2055c2143a87cba04df601c788818` 加本轮增量组成，**92/92 Node 检查通过**，包括真实产品 Host/Authority 行为和 React 包同源检查。快照排除了任务开始前两处互相冲突的暂存改动（取消精确 Origin 检查、恢复二次 Values 授权断言）；这些并行改动原样保留，当前工作区 Host 测试仍有 **2 项失败**，不能宣称工作区全绿。

唯一正式 JSON 由现有 React 构建、候选门禁、`--promote-from` 与 `--check-project` 生成，版本 **2.0.37**，125194 字节，SHA-256 `33b7c7a5da576a2fbbbffa6b2b752ca73f43dd8185cce8a155539bb385b37da9`。工具 ID 和能力不变；上一个已提交正式包是 2.0.35，旧 2.0.36 仅为源码候选。既有官方包匹配/加载与篡改拒绝已验证，已安装包及 Browser 的发行目录没有被静默替换。

**Mac Chrome 安装、一次授权→编辑→保存→回读→刷新/重开仍为 NOT_TESTED**：本次浏览器工具拒绝读取 `chrome-extension:` 页面，未改用其他浏览器表面或 CDP 绕过。完整 CI、Browser 发行目录重建不在本轮执行。证据和七项独立保守评分见 [交付记录](evidence/one-consent-closeout-20261024.json)；本地 Codex 定向验收命令：

```sh
codex -C /Users/shopme/Documents/workspace/opendesk-browser "读取 examples/sidebar-tools/cookie-editor/evidence/one-consent-closeout-local-acceptance.txt，执行其中限定的本轮原生验收。"
```

## 2.0.36 源码候选：清理 Cookie 仅一次确认（2026-10-23）

**产品目标：** 对当前已授权 HTTP(S) 网站执行安全清理时，先由正式 React「清理本站 Cookie」预览真实 Host-only Cookie 数量；点击其中的「清理 N 条」后，直接使用现有 Browser Host 的精确、一次性操作批准，不再额外显示「确认本次 Cookie 操作」。绝不把删除确认简化成未授权执行。

**实施链路：** `CookieClearDialog` → `CookieEditorApp` → `createCookieController.executeClear` → `createCookieSdkAdapter.beginClearIntent` → 可信 Side Panel `cookieEditor.clear.begin`（真实用户点击，绑定工具安装身份、当前 Document、URL、`previewRef`、`expectedCount`、Cookie 授权代际）→ `browser.cookies.clearSite` → 现有 `browser.intent.confirm` 一次性 Host 回执 → 原生 Chrome 清理及结果校验。无第二个通用确认面板。新 Gate 不能重放，切站、授权撤销、取消或包变更会失效；结果未知时不会自动再执行。

**兼容边界：** 仅精确匹配官方发行的 **2.0.36 及以后** 可将已审阅的 React 清理弹窗作为唯一确认；更早的正式安装版本沿用原 Host 确认以维持可用性。自定义或来源不符的同 ID 安装包不得冒用官方单击特权，用户应从「扩展」中更新官方版本。单条 Cookie 删除、保存、导入、导出已有各自的可信 Intent，不得借此更改授权、Value 单独许可或 Native Store/Partition 限制。

**交付状态：** `tool.config.json` 和 React 包已升级至 **2.0.36**；CI 将基于同源 React 构建候选，经 Node、Host、Chromium 门禁通过后才晋升为可安装的 `cookie-editor.opendesk-tool.json`。在 CI 和 Mac 真实 Chrome 安装/升级验收得到确切证据之前，分别标记 `PENDING` 与 `NOT_TESTED`，不能将源码提交当作完成升级。

**定向回归：**

```bash
node --test tests/environment/cookie-editor-clear-intent.test.mjs tests/environment/sidebar-tools-host.test.mjs tests/environment/cookie-editor-react-controller.test.mjs
node --test examples/sidebar-tools/cookie-editor/preview/react/preview.test.mjs
node --check src/ui/sidebar-tools.js
node --check src/ui/sidebar-tools/cookie-clear-intent.js
```

## 历史安装包 2.0.33（2026-10-23）

由 main 提交 `eec9e83a74c73ca2baf42a35d33ec98728018d1e` 的正式 React 源码，经仓库既有 Vite 构建和规范打包器生成同源候选，版本 **2.0.33**，JSON SHA-256 `6c669c3d6fb6d715e247b242bf16cbfa0a4b998f3924e67b43528f271cd0d13d`。本次明确晋升此候选为唯一正式安装 JSON，未手工修改生成的 CSS/JS。

导出采用 JSON / Cookie Header Popover 及敏感值独立开关。搜索栏位于操作工具栏上方，窄侧边栏中 Popover 不再遮挡搜索输入；查询、列表和编辑草稿仍保持。首次授权继续使用现有可信 Host 单按钮授权、持久状态读回和敏感值独立授权。

代码与安装包的正式 CI、Chromium 门禁必须在本次晋升后重新执行；历史通过的检查不自动算作新版本 PASS。真实 Mac Chrome 安装、升级与用户数据保留未取得本包证据前为 **NOT_TESTED**。

## 历史安装包 2.0.31（2026-10-22）

唯一正式 JSON 已同步当前共享设计 CSS，版本为 **2.0.31**，SHA-256 `899046b569b5f6d9f3b2f84d99e78c880d316fcececb1488452fc24902199cfb`。本次保持工具 ID、能力、HTML 和业务 JS 不变；旧 2.0.30 JSON 的 CSS 与当前源码存在漂移，现由原编译器和打包器重新构建，经定向包/设计测试后晋升，`--check-project` 同源检查通过。

请通过原可信安装器审阅同 ID 更新，保留数据；不要先卸载。在 Chrome 156.0.8078.4 的独立 production Profile，经原可信安装器完成 **2.0.30 → 2.0.31** 审阅升级，并核对安装版本、授权后的真实 Cookie 空态和工作区几何。Browser 候选 SHA-256 为 `642430bddfa2ec8cb087174f625652a3b831934a9b228de54e588b2160c1a092`；原始记录在本机 `artifacts/sidebar-full-height-r13-local-closeout/package-native-closeout/`。此限定结果为 PASS，旧版非空数据保留和完整尺寸/业务验收仍为 `NOT_TESTED`。以下 2.0.30 原生记录仅证明旧候选，不能沿用为新包 PASS。

## 2.0.30 dev 交付记录（2026-10-20，R5.30.3）

当时唯一安装包为 **2.0.30 / opendesk.sidebar-tool.v2**，使用 `opendesk.react-ui.v1`。正式入口 `app/entries/official.jsx` 与离线预览共用 `app/CookieEditorApp.jsx`，完整保留现有列表、原位编辑、导入导出与离线工作区；该轮没有重建预览或重设计界面。

首次在可信设置点击「允许管理所有网站 Cookie」，明确批准 HTTP/HTTPS 范围，之后切站复用授权。该范围仅授予精确匹配官方目录及来源记录的安装包，绑定版本、包摘要、安装代际和 Store；旧单站授权不会自动升级，其他工具不能继承，也不会自动枚举全部网站 Cookie。撤权同时清除本工具旧单站授权。

导出继续使用原 React 工作区。复制、下载在原点击期间取得一次性 Intent，仍经 Host 精确确认操作与回执，不再重复显示「允许本次导出」。只读加载或写入前预检遇到切站时安全取消并重新读取；只有实际写入或导出已经发出才保留未知结果警告，连续事件不能清除该警告，也不会重放操作。

持续开发仍加载 `dist/development`，ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，复用已有 `npm run dev`。**watcher 不会自动替换已安装工具**：通过「扩展 → Cookie Editor 管理 → 审阅新版 → 确认更新」同 ID 升级。真实 Mac Chrome 测试 Profile 已从 2.0.29 更新到 2.0.30，包 SHA-256 为 `52a78930efae167db0d2482332f9a84e879b19fad81e61bdcbe1fdc653885ac3`；A/B/C 及同域切换无需点重新读取，原位保存重开、工作区导出、单击复制下载、撤权清空均通过。同 Profile 重启后包摘要和授权代际不变，无需重新授权或手动重读；测试 Cookie 已清理。[定向证据](../../docs/framework/workstreams/evidence/cookie-editor-r5303-20261020/result.json) 分别记录 Node、开发连接及原生操作。用户个人 Chrome 的本次工具升级、最终 production 候选及完整发布验收仍为 `NOT_TESTED`。

## 历史版本说明

以下保留旧版入口和验证记录；其中 2.0.23、2.0.29 等版本及其逐站授权说明不覆盖当前 2.0.30。2.0.29 曾在日常 Chrome 完成更新与核心读写；该历史事实不证明本次个人 Chrome 已升级。

**入口：** Side Panel「扩展」→ **Cookie Editor → 打开**。首次安装浏览器扩展时，可信离线目录自动预装工具包，不运行工具代码、不自动授权 Cookie 网站；旧 Profile 未安装时，直接在「扩展」列表点击「安装」进行可信审阅，然后打开。也可将本目录源码打包为 JSON 后手动导入。默认中文，官方目录为 `installationPolicy: preinstalled`；工具包 **2.0.23 / opendesk.sidebar-tool.v2**。**历史 2.0.4 隔离 CFT 候选**曾通过真实发现、安装、授权、读取、编辑、新建、保存回读和精确删除；该记录仅适用于当时的工具包。**当前 2.0.23 在用户系统 Chrome 的升级及导入仍为 NOT_TESTED**；不能将历史截图、回执或分数延用为当前版本的 PASS/95+。所有 Cookie 修改均从已安装工具 UI 发起。

## 手动导入报错与安装版本（2.0.23）

系统 Chrome 可能仍安装 2.0.19：它会因一条过期记录拒绝整份输入，还保留真实导入 10 条限制，并统一显示 `E_COOKIE_IMPORT`。更新扩展的 `dist/development` **不会自动更新已安装工具或当前 iframe**。在「扩展」中通过原有官方候选的「更新」，或「更多操作 → 导入本地工具包」选择本目录唯一 JSON，核对同 ID `cookie-editor`、版本 **2.0.23** 后确认更新，再主动打开；不要卸载或清数据。更新前保留自己的输入，不能从目录版本推断当前运行版本。

新版逐条区分可导入、过期和无效记录；过期跳过，不改变有效期。预检失败分别指出存储区查询、分区查询、回执校验或已有 Cookie 查询，并保留已知安全错误码（例如 `E_COOKIE_STORE`、`E_COOKIE_PARTITION`、`E_SITE_GRANT_REQUIRED`）；未知错误码回退 `E_COOKIE_IMPORT`，不会显示 Host 异常正文。原输入和格式保留，可在同一输入框修改后重新预览，失败预检不会写 Cookie。不要为排错删除 Store/Partition 或扩大权限。

此前“当前 OpenDesk Browser 尚不支持批量 Cookie 写入”来自当前沙箱公开 SDK 缺少 `cookies.setMany` 的检查，位于写入请求之前。**2.0.23 自动选择已有公开写入接口**：支持 `setMany` 时保持自动分批、每批可信确认；缺少它但支持 `set` 时逐条导入，每条仍需在 OpenDesk 可信窗口确认并回读。界面提前说明确认次数，用户无需判断 iframe 实现；仅两种写入接口均缺失时提示刷新扩展。工具 JSON 与 Chrome 扩展脚本仍分别更新，不从磁盘包版本推断活动文档版本。

两种路径都保留原 Store/Partition 和有效期，遇到拒绝、坏回执、未知结果或目标/授权变化立即停止，不重放剩余记录；批量调用已经发出后不会切换为逐条写入。失败保留原文，需先核对实际 Cookie 后重新预览。日常开发的安全刷新也可能因任务、原生请求或工具未保存输入而延后，不跳过这些保护。

## 快速开始：使用已安装扩展，或编译本地 JSON

**路径 A：使用内置官方工具，不需要单独编译本工具。** 全新 OpenDesk Browser 安装自动预装 Cookie Editor：Side Panel →「扩展」→ Cookie Editor → **打开**；首次使用在工具可信「设置」中独立批准网站和所需 Cookie 权限。对于已有 Chrome Profile，更新版本、重启、访问「扩展」或主动卸载后不会强制补装；如果未安装，会作为默认可见的可信预装候选，选择 **安装 → 审阅能力 → 确认安装 → 打开**。工具安装不运行 Cookie 代码，也不自动批准任何网站。若正在运行的旧版扩展缺少官方候选，仍须让原 `dist/development` 开发构建正确更新；修改 GitHub 源码并不会自动更新已加载的扩展。

**路径 B：安装本地正在开发的版本（推荐用于修改 UI、JS、CSS）。** Node.js 要求 **≥22.12.0**；在仓库根目录运行：

```bash
npm ci --ignore-scripts --no-audit --no-fund  # 初次准备依赖；已有依赖可省略
# 先构建忽略目录下的稳定临时候选，不覆盖根目录的可安装包
node scripts/build-sidebar-tool.mjs projects/cookie-editor \
  --out artifacts/sidebar-tools/cookie-editor/candidate.opendesk-tool.json
# 执行本工具的专项 Node、存储、权限和包测试；只有受影响测试 PASS 后才能晋升
node --test tests/environment/cookie-editor-ui.test.mjs
node scripts/build-sidebar-tool.mjs projects/cookie-editor \
  --promote-from artifacts/sidebar-tools/cookie-editor/candidate.opendesk-tool.json
node scripts/build-sidebar-tool.mjs projects/cookie-editor --check-project
```

**项目目录已附带可直接导入的 `cookie-editor.opendesk-tool.json`。** 克隆或下载该目录的开发者不需要 Node.js 就能安装测试。它是从 `tool.config.json` 和 `src/` 通过原打包器生成的可移植快照；修改源码后先编译临时候选，完成受影响测试，再按上述 `--promote-from` 显式晋升并将唯一正式包和源码同步提交；失败不覆盖旧正式包，`--check-project` 会检查当前生成字节与提交包一致。不要手工编辑生成的 JSON。

然后在当前 Chrome 的 OpenDesk Side Panel →「扩展」→ **更多操作 → 导入本地工具包**，选择目录内的 `cookie-editor.opendesk-tool.json`（或原 `artifacts/` 输出文件） → 核对 ID `cookie-editor`、版本、文件来源和 Cookies 敏感能力 → **确认安装/更新** → 在已安装列表中点击 **打开**。如果原有同 ID 工具已经安装，应走“更新”而不是先卸载（卸载会清除工具本地数据及授权）。每次改完本工具的 `src/...` 后重新执行上述打包并**明确导入确认**；正式发布更新时同步评审并提高 `tool.config.json` 版本。导入动作本身不运行代码，也不自动授予某个网站的 Cookie 访问权限。

**两个 JSON 的区别：** `tool.config.json` 是构建配置，不能直接导入；`cookie-editor.opendesk-tool.json` 才是可直接安装的发布包。后者由原有 `scripts/build-sidebar-tool.mjs` 生成，`artifacts/sidebar-tools/<id>/<version>/` 是保留的本机输出。随项目提交的预生成 JSON **不是第二份业务源码**，所有修改应从 `src/` 重新打包，自动一致性测试能防止包与代码漂移。该工具是 **OpenDesk Sidebar App**，不是能通过 `chrome://extensions`「加载已解压的扩展程序」直接安装的 Chrome Manifest 扩展。

**什么时候才需要更新整个 OpenDesk Browser？** 日常开发复用既有 `npm run dev` watcher 和固定 `dist/development/`，核对 Chrome 实际加载路径、扩展 ID 及「调试」中的开发连接/构建指纹；不要另起静态构建覆盖 watcher。工具包仍需按同 ID 正式更新。**只有本目录 UI/JS/CSS 变化时，不需要重编整个扩展**。验证真实 Cookie 读写前先打开普通 HTTP(S) 网站，并在已安装工具的可信「设置」明确授权管理所有网站 Cookie；不要把“工具已安装”误当作“已经有 Cookie 权限”。

用于不安装的只读预览：`node scripts/stage-sidebar-tool.mjs projects/cookie-editor`。它会生成 `STAGED_NOT_INSTALLED` 快照，**不能**替代正式安装、授权或真实 Chrome 验收。

## 用户能完成什么

1. 在实际 Chrome 打开要管理的网站 → 首次点击「允许管理所有网站 Cookie」。以后读取、保存、导入复用已批准范围，可一键撤销；安装或选择网址不自动授权。Host 继续核对 Chrome 网站权限与每次操作身份。
2. `OpenDeskSDK.browser.cookies.getAll({url})` 读取真实 Chrome Cookie 元数据，显示 Cookie 名称、Domain/Path、Secure/HttpOnly/SameSite、Session/Expiration、Store/Partition。真实值默认隐藏；必须包含 `values` 授权才可按需显示或导出。
3. `cookies.set/remove` 实际新增、编辑、精确删除；原位操作通过真实点击绑定的 Host Intent 验证，原生回读和结果未知不自动重试。Name 可直接修改，并按先新建核验再精确删除旧名称执行（非原子）。未改动的隐藏 Value 仅在获准敏感值权限后临时读取保留；也可主动提供新 Value。未授权时绝不静默写空值。
4. `clearSite` 只清理选定主机的 Host-only Cookie、批准的 Store/Partition、最多 50 条。先生成含 **60 秒、一次性 `previewRef`** 的预览；清理前核对精确 Cookie 身份集合，数量相同而内容改变也拒绝。实际删除仍需可信点击；Worker 重启、撤权会使旧预览不可用。
5. `observe.start/getStatus/read/stop` 手动启动最长 15 秒的有界脱敏变化观察，携带 cursor/gap。事件不传 Cookie 值。
6. 文本或文件可自动识别 JSON 数组、带 `cookies` 的对象、单条记录、名称值字典、Cookie Header 和 Netscape。支持 UTF-8 BOM、`Cookie:` 前缀、分号/换行及值中的等号。预览逐条列出新增、覆盖、过期及无效原因，确认时仅写可导入项并明确统计跳过数；错误后保留原文供修改。JSON 导出可直接回导。真实导出 JSON 默认含值，复制或下载仍需已有敏感值授权与本次最终确认；仅导出属性放在「更多选项」。

### 2.0.20–2.0.23 导入范围

- 真实导入没有每批 10 条、预览 500 条、离线工作区 200 条等用户条数限制；系统自动分批，用户无需拆文件。原文与离线规范数据采用独立的 8 MiB 暂定内存保护预算，超限明确提示并保留输入，不截断。它不是 Chrome Cookie 数量上限。
- 优先使用公开 `cookies.setMany`，系统按 SDK 单请求 12,000 字节合同保留余量，自动分为不超过 11,500 字节 / 50 条且同 Store/Partition 的批次，用户无需拆文件；每批一次可信操作确认。当前 SDK 只有 `cookies.set` 时使用该已有接口逐条导入、逐条可信确认，不因缺少批量 facade 而拒绝整个导入。
- 列表与导入预检使用公开 `cookies.getAllPage` 自动读取全部页；每页按响应字节预算裁切，游标绑定同一快照，数据变化则要求刷新，不拼接不同快照。旧扩展缺少分页接口时仅能使用原单次读取。导出仍受现有公共剪贴板/文本下载 150,000 字节合同约束，不能把该传输预算用于限制导入。
- 每条复用现有 Cookie Service 的写入与 Chrome 原生精确回读。保留有效记录的值、安全属性、路径、过期时间及分区；缺省 Domain/Path/Store 依当前站点和格式语义补齐。显式外域、其他 Store/Partition、重复身份均显示为无效，不改写身份。已过期记录跳过，不延长过期时间或改成会话 Cookie。
- 批次遇到失败或未知结果立即停止，显示已确认数量和原始记录序号，保留原文，不自动重试。预览后发生过期则要求重新预览。

## 唯一架构及授权边界

```text
已安装的普通 Sidebar Tool (不可信 sandbox)
  → OpenDeskSDK.browser.cookies.*
  → 原 Sidebar Tool Bridge
  → Side Panel 真实安装身份/包摘要/Install Epoch/用户明确授权范围
  → 原 Browser Dispatcher / Host
  → 原 createTrustedCookieHost / createCookieService
  → Chrome Native Cookies API
```

任何声明 Cookie Capability 的普通已安装工具都使用同一受信工具设置入口，不因 Cookie Editor 官方来源获得 BUILTIN_TRUSTED 特权。Host 校验真实 Sender、Chrome Cookies + Host Permission、明确 Origin、Store、Partition、Capability、版本/包摘要/Epoch；Page SDK、开发预览和跨工具不得继承授权。敏感值只在当前用户请求中临时显示，不自动写入工具 Storage、草稿、遥测或云端。

**旧内置可信 Cookie 管理 UI 尚保留。** `browser.cookies.approve/execute` 只供历史可信 UI 内部防重放使用，不是工具 SDK；正式 Cookie Editor 在真实 Chrome 通过正反向与生命周期验收后再迁移和去除重复产品入口，避免现有原生 Cookie 功能倒退。

## 验收（真实结果与缺口）

| 项目 | 当前等级 |
| --- | --- |
| 11 项公开 SDK、Schema、Host 与 Tool Capability | SOURCE_WIRED |
| 真实读/值/写/删/清理/观察的 UI 调用 | SOURCE_WIRED |
| V8 JavaScript 语法检查 | PASS（仅语法，不是功能或 Chrome） |
| Cookie/SDK Node 专项测试 | **2.0.6 CI 148/148 PASS**（[原始运行](https://github.com/shopable-ai/opendesk-browser/actions/runs/38566962748)）；旧版通过记录按旧候选保留 |
| 官方工具打包、Check | **2.0.6 CI PASS**；工具包 SHA-256 `4c33f88df17b92331dba197cc4c63535940e6117647267458a7fc1024b5284e9`（CI 候选，不是 Mac 已安装包） |
| Build、Build:dev、Verify | **2.0.6 CI PASS**（未替换或验收 Mac 日常扩展） |
| 完整 npm test | **2.0.6 CI FAIL：2418 PASS / 1 FAIL / 9 SKIP（共 2428）**；唯一失败为旧 Time Review R1.5.1 静态断言，不属于 Cookie Editor；不删除/降低断言 |
| Mac Chrome 安装、真实授权、核心操作/导入导出/清理/观察/撤权/启停/卸载/升级 | **2.0.6 NOT_TESTED**。历史 2.0.4 隔离 CFT 核心流程为 PASS_SCOPED，但不能升级为本版结论 |
| 宽度与 Zoom | **2.0.6 NOT_TESTED**：300/320/360/420/520 CSS px、Side Panel 自身 Zoom、明暗模式均需同包原生截图；旧版 360 px 记录仅供历史参考 |
| 八项产品级专家评分 | NOT_SCORED |

可在真实 Mac 工作区运行：

```bash
node --test tests/environment/browser-sdk-r9-installed-cookies.test.mjs tests/environment/browser-sdk-r7-trusted-cookies.test.mjs tests/environment/browser-sdk-r8-cookies.test.mjs tests/environment/cookie-editor-ui.test.mjs
node scripts/build-sidebar-tool.mjs examples/sidebar-tools/cookie-editor --out artifacts/sidebar-tools/cookie-editor/candidate.opendesk-tool.json
node scripts/build-official-tools.mjs --out artifacts/official-tools-release
npm run check && npm test && npm run build && npm run build:dev && npm run verify
```

测试只使用虚构 Cookie。运行命令及真实 Chrome GUI/CFT 证据必须绑定对应源码输入、工具包 SHA-256 和扩展构建 Hash；不能用 DevTools 直接调用 `chrome.cookies` 冒充用户安装路径验收。R2/R2.1 历史阻塞与组件冒烟保留在原工作流中，不替代 2.0.4 的同候选原生报告。

R3.3 新候选：授权变化后经已有 Bridge 自动检查当前网站；拒绝与读取失败显示独立状态；未完成 Host 操作期间锁定网站与模式控件；普通确认不再采用危险操作红色样式。正式产品默认不进入离线工作区。历史 1.0.0 官方发行仍是离线包，已安装用户必须在「发现工具」明确升级；不能静默同版本替换。

2026-10-14：上述核心旅程、导入导出、清理、观察、升级和生命周期已取得隔离 CFT 的限定原生证据；宽度、Side Panel 自身 Zoom、真实跨 Store/Partition、F3/ZIP 等缺口与全仓 FAIL 继续保留。当前核心、Path 隔离及部分重命名绑定身份保护修复后的候选；未受影响项保留前一候选身份限定复用。本轮原始证据和 Git/CI 状态见原工作流 `r33Local` 与 [续接提示词](../../docs/framework/prompts/cookie-editor-r33l-core-first-handoff-20261014.zh-CN.txt)。

## R4.3 视觉基准与 2.0.7 源码归属（2026-10-15）

- **已确认的原版 HTML：** `preview/cookie-editor-r4.3-preview.html`，保持已评审的独立 HTML/CSS/JS 原文（模拟数据、无真实 Chrome 授权）。不得把模拟 Cookie 或演示脚本打进 Sandbox 安装包。
- **正式产品：** `src/index.html`、`src/style.css`、`src/main.js`。R4.3 紧凑 Cookie 列表、原位单条编辑、常显导入/导出/新建、展开筛选和导入/导出表单；Browser SDK、Host 原生读写、权限及撤权按已有合同执行。
- **可安装包：** `cookie-editor.opendesk-tool.json` 经既有 packer 的 canonical schema/serializer 与当前 `src/` 一致，版本 2.0.7（历史 R4.3 版本）。`preview/` 不属于发布包。
- **授权边界：** 模拟 HTML 的“允许查看与编辑”不等于真实 Chrome 授权；正式首次授权须经可信工具设置/Host 的真实用户手势。Sandbox 不自行申请或伪造 Cookie 权限。
- **分级验收：** Node、CI、安装包一致性与 Mac Chrome 原生各自记录。2.0.7 无同候选原生证据前标记 `NATIVE_NOT_TESTED`。

## R4.4 源码对齐与验收边界（2026-10-15）

- 黄金原版：`preview/cookie-editor-r4.3-preview.html`；Git Blob `7a129f509814805ab78827eaccbc77a64b20010f`。不得改写、打包模拟数据或复制原型实验台。
- 正式产品：`src/index.html`、`src/style.css`、`src/main.js`。已对齐列表标题右侧高频导入/导出/新建、紧凑名称和 Domain/Path、轻量筛选按钮、原位单条编辑、折叠高级属性、编辑内敏感值显示和精确删除、行内导入导出。宿主已经提供返回/标题/设置，因此不在 Sandbox 内复制演示页首。
- 权限安全：仅真实 Browser SDK/可信 Host 的 Chrome Cookie 读取、写入与删除；网站权限在可信设置中一次明确授权，覆盖本包声明的读取（含敏感值）、写入、观察与清理；可一键撤销。撤权、网站改变、列表失效时立即清除显示出的敏感值；未知写入结果不自动重试；重命名仍先核验写入新名再精确删除旧名。
- 构建规则：先构建忽略的候选，跑完定向测试，再执行当前脚本的 `--promote-from`，最后 `--check-project` 校验源包字节完全一致。不可手工覆盖可安装包。
- 验收状态：R4.4 新候选的 `NODE_NOT_TESTED`、`NATIVE_NOT_TESTED`、`CI_NOT_VERIFIED` 在对应真实执行或 CI 证据建立前始终有效；早期工具包截图或模拟事件不作为通过证据。

### R4.4.1 384px 栅格兼容补丁（2.0.9）

- 修正 R4.4 筛选按钮组沿用了旧四列 Grid 布局的问题：主筛选按钮独占一行，附加排序使用下一行右对齐；确保 384px Side Panel 不挤压控件。
- 这次仅调整正式 CSS、更新三段式版本、重新生成官方安装包及定向断言；黄金预览仍保留原始 Blob，Cookie Host/SDK 业务逻辑不变。
- 2.0.9 仍需真实 Node/CI 和 Chrome 原生截屏验收后才能声明最终通过。

### R4.5 空白草稿误报修复（2.0.10，2026-10-16）

- 新建/编辑时记录字段快照；仅实际变更时发出 dirty。撤销修改后自动 clean；无需因为打开窗口、聚焦、选择导入格式等动作提示未保存。
- 已有 Cookie 未修改就点击保存会关闭编辑面板，不向 Chrome 发起写入或敏感值授权；对敏感值字段，未触碰空白代表保留旧值；明确编辑后清空代表写入空值，且必须触发未保存提醒。
- 预览 R4.3 保持视觉布局，仅修改草稿检测。原始文件保留在 Git 历史。
- 提交的安装包版本 2.0.10，使用同一工具 ID。验收命令：`node --test tests/environment/cookie-editor-r43-parity.test.mjs tests/environment/cookie-editor-ui.test.mjs` 和 `node scripts/build-sidebar-tool.mjs examples/sidebar-tools/cookie-editor --check-project`。
- 当前仅为源码与候选包修改，Mac Chrome 已安装文件不会自动覆盖；须明确更新安装包，真实 Chrome 验收仍为 NOT_TESTED。

### R4.5.1 兼容性闭环（2.0.11，2026-10-16）

- 保留 Chrome Cookies SDK 既有显式写入空字符串契约；被遮蔽的值输入框仅在未编辑时才代表保留原值。编辑后清空是明确写入空值，必须显示未保存状态。
- 导出 MIME 类型继续由 `browserTextDownloadUrl` 公共 SDK 实现，CI 测试验证正式宿主调用及 JSON 文件的真实 MIME 映射，不再断言旧宿主文件中必须存在 MIME 常量。
- 与 R4.5 相同，未做 Mac 已安装工具与真实网站 Cookie 原生验收。版本 2.0.11 需通过手动更新同 ID 安装包验证。

### R4.8 复制与下载（2.0.12，2026-10-16）

- 正式 Chrome Cookie 导出区仅显示「复制」「下载」两个主要按钮，顶部关闭仍可取消；预览同名操作同步，320px 起使用两列布局。
- 两者共用授权范围与序列化；默认 JSON 元数据不含值且无法恢复，含值备份每次最终确认，读取走独立敏感值授权。
- 复制复用 `OpenDeskSDK.browser.clipboard.writeText`，下载复用 `OpenDeskSDK.browser.downloads.text`；错误不回显不可信 SDK 文本，跨网站及授权变化时废弃旧异步结果。
- GitHub 源码与静态校验不等于本机 Node 测试或真实 Chrome 验收，安装后必须在 Mac 进行原生验证。

### R4.8.1 双按钮精简布局（2.0.13，2026-10-16）

- 正式导出区域与 HTML 预览只保留并列的「复制」「下载」两个操作按钮，不增加按钮下方逐项功能说明；小宽度下均分空间。
- 导出格式说明、敏感 Cookie 值读取授权与最终操作确认仍沿用原有机制，不新增提示弹窗或业务接口。
- 以 DOM 静态回归断言守护按钮数量、名称与无附属说明；真实 Mac Chrome 安装仍需单独验收。


## R4.10 · 正式 UI 迁移与 SDK 约束（2026-10-16）

- R4.9.2 获用户确认的紧凑列表、原位唯一编辑器、左 Label / 右 Input、Value 右侧显示按钮和行内放弃提示，已迁入现有原生 JS Sandbox；**没有**迁移 preview 的虚构 Cookie、授权或 Blob 下载实现。
- 正式导出默认选 JSON 含值备份；「更多选项」可以改成无值属性清单。每次敏感复制/下载均先进行可信确认，随后独立通过 `OpenDeskSDK.browser.cookies.*` 请求本网站已授权 Value，才调用正式 `browser.clipboard.writeText` / `browser.downloads.text`。
- 真实导入继续使用同一解析/预检/Store-Partition 身份保护/逐条 Host 确认路径；格式默认为自动识别，低频手动指定收于折叠项。
- React 19 预览 CI [38895344576](https://github.com/shopable-ai/opendesk-browser/actions/runs/38895344576) PASS，但压缩后 UI JS **219999 / 220000** 代码单元、离线 HTML 317263 字节，还不包括正式业务；故正式 UI 使用原生 JS。该 CI 不能证明正式安装。
- R4.8「默认仅属性」属于历史方案，**不是**当前正式产品合同。正式 JSON 默认包括经本次授权读取的可导出 Cookie 值；不具有未经授权的全浏览器备份能力。
- Node / CI / 同源包体积 / Native Chrome 的验收状态须以 2.0.16 同一提交的实际执行结果为准；未执行不得沿用旧版本 PASS。

### R4.10.1 · SDK 错误回执脱敏加固（2.0.16，2026-10-16）

- 正式 Cookie 保存/重命名、删除、清理、观察、导入预检/部分成功，以及离线剪贴板/下载异常，不再向 UI 直接回显 SDK/Host 的未经脱敏错误字符串或代码；仅显示已知代码与受控提示。
- 新增 3 项虚构 Cookie 值的异常回执测试，检查草稿保留及意外敏感值不进入状态文本。已批准 R4.9.2 界面和公开 SDK 调用不改动。
- 最新 Mac Chrome 安装、同 ID 升级、系统剪贴板及宽度/缩放矩阵仍为 NOT_TESTED，必须取得同一候选原生证据。

### R4.10.3 · 已核实删除后的编辑器收尾（2.0.17）

- 本机真实 Chrome 复现：精确删除已由 Native 回读确认，紧凑列表清空，但旧编辑器仍显示失效草稿。
- 仅在 Host 返回 `removed: true / verified: true` 且目标仍有效时，调用现有编辑器清理；取消、未知结果和目标变化仍保留原有安全处理。
- 原 R4.9.2 UI、工具 ID、SDK、权限及安装合同保持原状。最终同候选测试与原始 Native 回执见本轮 `cookie-editor-r4103-local-mac-01a14571` 工作记录；旧 2.0.16 证据不提升为本版 PASS。

### R4.10.3 · 2.0.19 安全回归

Store 绑定后重复身份在写入前拒绝；隐藏已编辑值时同步清除旧值显示；切站 UNKNOWN 提示保留到人工核对；关闭导入或选择新文件会作废旧的异步读取。5 个行为回归先复现后修复。2.0.17 的真实 Mac CRUD 13/13、历史 2.0.15 同 ID 升级 9/9 与导入导出逐项回执保留在本地工作流，不能替代本版本原生验收。

R4.10.3 文件读取回归补充：普通文件 input/change 冒泡不会取消本次读取；关闭、修改文本或选择新文件仍使旧异步结果失效。2.0.18 候选因冒泡回归拒收，其构建证据不代表产品验收；2.0.19 原生验收待绑定当前候选。

### 当前网站一次授权

在可信设置中点击一次「允许管理本站 Cookie」，即可复用本工具声明的网站权限，不再逐项点击授权按钮。授权后同一位置提供「撤销本站授权」。只作用于当前网站和当前安装身份；删除与敏感导出仍保留操作确认。常规验收聚焦真实写入、文件导入和原生回读，不反复执行授权边界矩阵。

本轮本地验收：Chrome for Testing 155.0.8059.39 的 production 候选（源码 `6087d273`）已通过同一 Profile 的 9/9 项短流程：正式安装、当前网站一次授权、保存、macOS 文件选择器 JSON 导入、原生回读、精确清理及撤权。production/development、verify、check 均通过。按用户要求停止反复授权矩阵；完整导出、升级、宽度/缩放和十维 95+ 未在此候选重新验收，不标为 PASS。
