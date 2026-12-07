# 网站广告分析与过滤工作流

适用于广告拦截扩展收到的新站点、漏拦、误拦和网站改版报告。先在真实页面复现，再定位引发广告的那一层，只改能解释实测现象的最小范围。AdBlock 的现有实现入口见[项目 README](README.zh-CN.md#真实产品与安全边界)。

## 1. 用 ego 建立基线

1. 先运行 `ego-browser skill`。为本次调查使用一个 TaskSpace，记录目标 URL、触发动作、当前站点过滤状态。视频还要记录剧集、线路、正片时长和倍速。需要对照无过滤状态时，使用测试站点的例外或已有调试入口，结束后恢复本次临时变动。
2. 执行能复现广告的最短用户操作，记录触发前、出现时和消失后。检查是同页元素、新标签还是播放器内的变化。DOM 观察广告节点、容器和 iframe。Network 记录广告请求的发起站点、路径、资源类型和状态，并保留一个需要正常加载的对照资源。
3. 遇到视频中插，从触发点前连续播放，记录 `currentTime`、`duration`、`currentSrc` 是否变更，以及 `seeking`、`seeked`、`emptied`、`loadedmetadata`、`playing` 的顺序。广告结束后再从触发点前自然播放一次；然后用刷新后的新文档核对状态是否重置。等启动续播和播放器自己的定位完成再开始比较。

## 2. 根据触发来源选择最小改动

| 观察结果 | 临时验证与可复用入口 |
| --- | --- |
| 能定位独立广告请求 | 在 DevTools 对精确请求做一次临时阻断，比对正常脚本、封面、搜索或正片。证明范围后，沿用 [Chrome DNR 规则](trusted/rules.js)，尽量限发起站点、精确域名或路径及资源类型。 |
| 只需隐藏同页浮层、横幅或广告占位 | 临时隐藏单一候选节点，检查匹配数量、关闭按钮、滚动和底层点击。适用时用现有元素选择器或[站点 CSS](trusted/cosmetic.js)。广告请求和可见元素分别验证。 |
| 播放器在某时刻倒计时、暂停或切换广告流 | 从触发时的媒体事件追到实际加载的脚本，寻找调度入口、点位清单、已播标记和返回正片的逻辑。在 ego 的网页主世界先只读核对实例和字段，然后在同一测试页只改一个有证据的状态。 |
| 观察到广告画面，但播放器表面保持同源、同片长 | 继续检查实际播放列表和片段，区分同一 `blob:` 下的动态插入与已嵌进片源的画面。若证明嵌入片源，才评估明确的片段边界或画面指纹，并核对跳过范围内是否含正片。 |

定方案前先查公开规则及成熟扩展的实际版本、列表和过滤模式。用同一个可复现广告点分别核对请求、隐藏和页面脚本命中，确认哪一层足以达到用户可见结果。[IYF 的公开规则与对照顺序](PLAYER-MIDROLL.zh-CN.md#成熟扩展的-iyf-规则与选型顺序)

同一广告可能同时包含网络请求和 DOM 占位。按需分别验证阻断请求和隐藏占位。查阅公开过滤器、发行说明或源代码时，记录相关规则、适用范围和版本，并在当前站点独立复现。

播放器私有对象实验可用 ego 的 `page.evaluate()`，或在 OpenDesk「开发」中用 Controller 的 `page.evaluateExpression()` 进入网页 MAIN。OpenDesk 普通 `page.evaluate()` 和已安装网页增强使用隔离的 USER_SCRIPT 世界。实验有效后，先查 AdBlock 现有 DNR 和可信 ISOLATED 页面层是否能满足。确需 MAIN 执行时，将最小方案与站点范围交给可信功能维护者，沿现有开关、站点例外、权限与撤销流程评估。[执行世界说明](../../docs/architecture/browser-framework/current-and-target-framework.md)

## 3. 做对照并记录结果

- **基线**：同一目标、同一触发动作能重现，保留实际时间、请求、DOM 或播放器变更。
- **候选**：一次应用一个改动。核对广告消失，同时观察原操作可用。视频从触发前自然播放到原广告窗口之后，确认正常速度、进度连续、无意外换源或暂停。站点用占位元素显示广告时，另查页面可见性与可操作性。
- **恢复**：撤除临时修改后复跑。已播标记留在内存的播放器要用新文档建立干净基线。产品接入时，对照总开关、本站例外和实际受影响的权限或撤销行为。若期望跨刷新、切集或换源生效，就各跑一条对应的用户路径。
- **归档**：把可复用结论写入本项目。至少记日期、脱敏 URL、复现步骤、触发证据、规则范围、误拦对照和恢复结果。原始 HAR、截图和候选脚本留在忽略的 artifacts 目录，归档前剔除令牌、签名参数和账号信息。分别注明网页实验、扩展实跑与正式安装中实际验证的范围。

## 竞品与公开规则线索 · 2026-12-05

用户数取自当日 Chrome 应用商店页面，为商店展示的约数。爱壹帆第 201 集的实际覆盖需用相同播放条件验证。

| 扩展 | Chrome 商店用户数 | 调查用途 |
| --- | ---: | --- |
| AdGuard AdBlocker | 约 1700 万 | MV3 版本在包内预构建过滤规则。AdGuard 中国过滤器已有爱壹帆插播调度线索，优先核对商店安装版是否收录、默认启用及实际命中。[Chrome 商店](https://chromewebstore.google.com/detail/adguard-adblocker/bgnkhhnnamicmpeenaelnjfhikgbkllg) · [AdGuard MV3 说明](https://kb.adguard.com/kb/adguard-browser-extension/mv3-version/) |
| uBlock Origin Lite | 约 2300 万 | 将规则集和页面脚本随包交付。Basic 模式提供请求过滤，启用元素隐藏和页面脚本时还要核对过滤模式与站点访问授权。[Chrome 商店](https://chromewebstore.google.com/detail/ublock-origin-lite/ddkjiahejlhfcafbddmgiahcphecmpfh) · [uBO Lite FAQ](https://github.com/uBlockOrigin/uBOL-home/wiki/Frequently-asked-questions-(FAQ)) |
| AdBlock | 约 6500 万 | 补充实播对照候选。[Chrome 商店](https://chromewebstore.google.com/detail/adblock/gighmmpiobklfepjocnamgkkbiglidom) |
| Adblock Plus | 约 4000 万 | 支持按站点应用经过审核的脚本规则，可作为页面脚本机制的对照。[Chrome 商店](https://chromewebstore.google.com/detail/adblock-plus-free-ad-bloc/cfhdojbkjhnklbpkdaibdccddilifddb) · [ABP 脚本规则说明](https://help.adblockplus.org/adblock-plus-help-center/snippet-filters-tutorial) |
| Ghostery | 约 200 万 | 补充实播对照候选。[Chrome 商店](https://chromewebstore.google.com/detail/ghostery/mlomiejdfkolichcflejclcbmpeaniij) |
| AdBlocker Ultimate | 约 200 万 | 补充实播对照候选。[Chrome 商店](https://chromewebstore.google.com/detail/adblocker-ultimate/ohahllgiabjaoigichmmfljhkcfikeof) |

uAssets 的历史报告涉及完整版 uBlock Origin，维护者建议启用 AdGuard Chinese。查询时完整版的 Chrome 商店页面未显示用户数。Chrome 首轮对照使用 uBlock Origin Lite，单独记录其版本、默认模式和授权。[uAssets #31286](https://github.com/uBlockOrigin/uAssets/issues/31286) · [完整版 Chrome 商店页](https://chromewebstore.google.com/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm)

AdGuard 中国过滤器提供针对插播调用的页面脚本，EasyList China 提供请求规则与例外。下文记录公开列表版本、发行包核对、单规则命中和完整扩展实播的当前状态。[AdGuard 中国过滤器](https://filters.adtidy.org/extension/chromium/filters/224.txt) · [EasyList China](https://easylist-downloads.adblockplus.org/easylistchina.txt) · [爱壹帆规则细节与方案选型](PLAYER-MIDROLL.zh-CN.md#成熟扩展的-iyf-规则与选型顺序)

## 已验证案例

### 爱壹帆播放器中插 · 2026-12-05

测试对象为《凡人修仙传》第 201 集。正片时长为 1243.563 秒。当前站点脚本中，`getTimeDefine()` 生成该片的中插点 621 秒。正片时间更新传入 `pgmp.needToShow()`，命中后先把 `pointToshow[].played` 标为 `true`，再进入倒计时。ego 测到约 621.4 秒触发，随后媒体换源，广告片长 19.77 秒，结束后回到正片约 627 秒。[播放页](https://www.iyf.tv/play/O3MkOSlztbO?id=fanqXazJzVZ) · [已观察的站点调度代码](https://www.iyf.tv/app/main.5b6877971949f837209d.js)

回拖至 617 秒并自然播到 630 秒，已播标记保持为 `true`，没有重复触发。刷新后同一中插点恢复为 `false`，验证了标记随当前页播放器实例重建。实验通过 `aa-videoplayer` 的 Angular 组件定位已就绪的正片和调度器，在倒计时开始前将待播点标为已播。按站点实时点位处理，硬编码时间或 Angular 数组下标会在换片或改版后失效。

标记后首次定位被站点自己的续播定位覆盖，等稳定后重新从 617 秒起播。正片以 1 倍速跨过 621 秒，持续到 656.10 秒，观察到 0 次广告界面、0 次广告触发、0 次媒体源变化。证据范围为 ego 网页实验，OpenDesk 原生侧栏、跨剧集及 AdBlock 正式过滤规则均未验证。本机原始回执为 `artifacts/iyf-midroll/ego-script-result.json`。[AdBlock IYF 中插机制、产品接入与验收规格](PLAYER-MIDROLL.zh-CN.md#iyf-中插机制与原型证据)

#### 重跑方法与当前片源

本轮网页实播复用 ego Lite 0.6.4.28 的同一 TaskSpace，以独立新文档加载同一 URL、同一集和站点默认线路。用正片时长 1243.563 秒、应用脚本 `main.5b6877971949f837209d.js`、正片调度器和文档内的媒体序号核对对象。等待站点续播稳定并确认 cue 初始为 `false`，将进度定位到 617 秒，seek 完成后以 1× 自然越过 621 秒，直到原片进度至少 656 秒。采样间隔 250 毫秒，并单列 seek、缓冲、暂停、媒体元数据和换源事件。每组只有表中的实验干预，TaskSpace 共用 ego Profile。独立无扩展 Chrome 组另见下表。

| 新文档组 | 命中与首个调度样本 | 实际媒体结果 |
| --- | --- | --- |
| 无实验规则 | 初始 cue 未消费，621.55 秒进入调度。 | 同一 video 换到时长 19.77 秒的广告源，再换回原片约 627 秒，播到 656.02 秒。此组提供本轮实际触发证据。[基线时序](../../artifacts/iyf-midroll/round-2026-12-05/ego-baseline.json) |
| 仅 EasyList China 的实际匹配请求 | CDP 单独阻断 `ppt.iyf.tv/play/o`，同一请求 ID 为 XHR 和 `loadingFailed/inspector`。621.68 秒仍进入调度。另一个 `/c/d` XHR 返回 200。 | 仍换到 19.77 秒广告，约 627 秒回原片，再到 656.07 秒。[命中和媒体时序](../../artifacts/iyf-midroll/round-2026-12-05/ego-xhr-only.json) |
| 仅过点后的请求 | 单独阻断 `ppt.iyf.tv/c/d`，同一请求 ID 有 XHR 和 `loadingFailed/inspector`。621.65 秒已进入调度。 | 仍换到广告，再回 1243.563 秒正片，并达到 656.06 秒。该请求与插播同窗，阻断结果排除其为维持正片连续的充分条件。[命中和媒体时序](../../artifacts/iyf-midroll/round-2026-12-05/ego-ad-request-only.json) |
| 仅候选 CSS 隐藏 | 本轮只注入针对站点广告节点的隐藏 CSS，621.69 秒仍进入调度。监听按选择器记录可见节点，无法覆盖广告画面内的内容。 | 同一 video 仍切到 19.77 秒广告源，再回正片播到 656.05 秒。[CSS 对照时序](../../artifacts/iyf-midroll/round-2026-12-05/ego-cosmetic-only.json) |
| 仅固定 AdGuard scriptlet | 用 `@adguard/scriptlets` 2.6.0 在 document-start 只运行 `abort-on-stack-trace`，参数为 `Object.prototype.pgmp`、`invokeInterstitial`，仅作用于顶层 `https://www.iyf.tv/play/…`。上游调试钩子记录一次匹配，cue 在结束时仍为未消费。 | 同一 video、同一播放源、原片时长 1243.563 秒，1× 到 656.02 秒。过点前后样本为 620.95 → 621.20 → 621.45 → 621.70 秒。seek 时有一次 waiting，seek 完成后零广告事件、广告换源、候选广告 UI 或非预期 seek。[命中与媒体时序](../../artifacts/iyf-midroll/round-2026-12-05/ego-scriptlet-only.json) |
| 专用 cue 前置标记，交接实验 | 新文档有未消费点，APP 尚在原片时只标记 621 秒点。 | 同一源与 video 连续到 656.10 秒，无广告事件或换源。重跑需要新文档。[原始回执](../../artifacts/iyf-midroll/ego-script-result.json) |

两个网络实验使用 CDP 阻断已观察到的精确 URL，Network 埋点核实资源类型及命中。列表中的 `/a/` 本次未观察到相关 XHR。前两条 XHR 证据仅支持当前命中路径和当前片源。脚本实验没有写 cue，因此一次真实拦截和 cue 未消费可用于区分调度拦截与专用标记。CSS 实验的广告进入依据为媒体和调度状态，录屏级的广告 UI 对照仍待补充。

#### 隔离 Chrome 扩展对照

这轮隔离对照使用 Chrome for Testing 158.0.8127.107，每组新建临时 Profile，仅加载本组扩展。同期网页实验在 ego 的共享 Profile 运行。Chrome 访问同一 IYF 播放 URL 时，在 HTML 播放器和媒体加载前收到 Cloudflare `403` 安全验证页。关闭组未触发，因此这些扩展组均无有效 IYF 实播对照。扩展设置和包收录结果可独立读回。产品加载目录、扩展 ID、权限和副作用证据按每次实际运行记录。测试未复制其他 Profile 的 Cookie 或站点验证状态。

OpenDesk 已有安装及过滤设置读回。中插设置反馈、当前播放器接入和规则命中、关闭及撤权后的停止行为、正片连续播放仍按候选验收表分别留证。[设置目标与入口](PLAYER-MIDROLL.zh-CN.md#设置目标与入口) · [推荐方案验收表](PLAYER-MIDROLL.zh-CN.md#推荐方案验收表)

| 组别 | 版本、权限与配置读回 | 实播状态 |
| --- | --- | --- |
| 无扩展 | CFT，独立 Profile，扩展关闭。 | 403，页面未创建播放器。[浏览器记录](../../artifacts/iyf-midroll/round-2026-12-05/baseline.json) |
| 当前 OpenDesk | 从现有 `dist/development` 读取临时快照并加载 `artifacts/iyf-midroll/round-2026-12-05/opendesk`，GrayDove Developer 2.0.8，扩展 ID `aglbhlnihfebppnodnmhnklmmijdefff`。Chrome DNR 与站点访问权限有效，经原生 SIDE_PANEL 审阅安装后，读回 AdBlock 1.2.6、全局开启、例外为空、DNR 规则 741000/741199。随后在过滤列表里打开已安装工具超时，watcher 连接未确认。 | 403。当前 AdBlock 生效组待验证。[浏览器记录](../../artifacts/iyf-midroll/round-2026-12-05/opendesk.json) |
| uBO Lite 默认 | 上游 Chromium MV3 发行包 2026.1204.2038。读回 IYF 访问已获准，Optimal（模式 2），首次读回 `chn-0` 未启用，默认规则及脚本有注册。初始化启用的区域规则可能受扩展启动时机和环境语言影响。 | 403。IYF 实际规则命中和广告结果待验证。[浏览器记录](../../artifacts/iyf-midroll/round-2026-12-05/ubol-default.json) |
| uBO Lite 中文 | 同版本，经扩展设置消息启用并读回 `chn-0`，IYF Complete（模式 3）、站点访问有效。此轮配置前读回已包含 `chn-0`。 | 403。规则收录和注册证据已取得，实际页面 dispatch、栈命中与连续播放待验证。[浏览器记录](../../artifacts/iyf-midroll/round-2026-12-05/ubol-zh.json) |
| AdGuard MV3 默认 | 上游 Chromium MV3 包 5.6.2.9。独立 Profile 初次读回 Chrome 网站访问有效，DNR 已启用 `ruleset_2`，中文 `ruleset_224` 未启用。 | 403。默认配置实播待验证。[浏览器记录](../../artifacts/iyf-midroll/round-2026-12-05/adguard-default.json) |
| AdGuard MV3 中文 | 同版本，站点访问有效。通过选项页的原设置消息申请开启过滤器 224。请求在观察窗口内仍待决，Chrome 前后都只读到 `ruleset_2`。 | 403。中文列表开启及有效命中均待验证。[浏览器记录](../../artifacts/iyf-midroll/round-2026-12-05/adguard-zh.json) |

后续有效对照从可正常直达 IYF 的授权隔离浏览器开始。同一浏览器版本、同一线路每组先核对权限及列表读回，所有组都用新文档和可配对的关闭样本。uBO Lite 官方发行 ZIP 与 GitHub 公布的 SHA-256 一致，测试用解包加载版本，Chrome 商店安装版仍待读回。uBO Lite 模式随实际授权变化，模式名称及默认值按当轮设置页及权限确认。[uBO Lite 发行页](https://github.com/uBlockOrigin/uBOL-home/releases/tag/2026.1204.2038)

#### EGO 开发版安装与设置 · 2026-12-05

本轮使用 EGO Lite 0.6.4.28 运行实例，Chromium 158.0.8127.89。EGO 中启用的 GrayDove Developer 2.0.8 实际加载 `dist/development`，ID 为 `ccfcjegpkdlgbclopjmadlcjedelidmf`。「调试 → 本地开发服务」读回已连接，已应用 revision 为 `30bb5cf086f1a5d50faa49059c285cc77fc680447fb4509778a5c0089caed185`，与磁盘构建清单一致。原 watcher 持续运行。Chrome 显示网站访问为「在所有网站上」，实读 IYF Origin 与 `declarativeNetRequestWithHostAccess` 均已授权。[扩展详情](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/extension-details.txt) · [候选及权限读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/playback-tab-settings.json) · [最终运行读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/final-runtime.json)

TaskSpace 68 管理本轮标签，沿用默认 Profile。EGO SDK 支持新建空间时选择已存在的 Profile。本轮开发扩展的 native context 可见同一 Profile 的其他侧栏，TaskSpace 本身不隔离扩展安装、DNR 或站点权限。安装保留在当前 EGO 开发 Profile，Chrome 权限沿用该 Profile 的已批准配置。

| 检查 | 结果 | 可复核证据 |
| --- | --- | --- |
| 原生侧栏审阅与包身份 | **通过**。在原生 `SIDE_PANEL` 从「扩展 → 可安装 / 更新」搜索并打开广告拦截详情。审阅显示 OpenDesk 官方发行、v1.2.6 和广告过滤权限。可信点击确认后出现「已安装『广告拦截』，可直接打开使用」，安装记录读回 `adblock@1.2.6`。首次打开后读取到已批准包 SHA-256 `9588e747ec8997b49d50d61eda6815f5f1054b32ebd1091d0d1f97884ea6067e`，与仓库安装包及当前内置目录一致。 | [安装审阅](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/install-review.json) · [安装回执](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/installed.json) · [运行状态](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/playback-tab-settings.json) |
| 全局保护 | **通过**。用空格关闭，本站开关禁用，自有 DNR 规则清空。再用空格开启，两条规则 `741000`、`741199` 恢复。侧栏分别显示 Chrome 已确认关闭和开启。 | [全局开关及读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/global-controls.json) |
| 当前网站、只读刷新及恢复 | **通过**。Tab 将可见焦点移到「当前网站广告过滤」，空格只产生一次已保存状态变化。精确例外为 `www.iyf.tv`，Chrome 多出 `741001`。点击「刷新状态」时观察到零次状态写入。从「工具设置 → 广告拦截设置 → 管理网站例外」按空格恢复，收到带原 hostname 的确认，例外清空且 `741001` 移除。 | [例外与键盘](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/site-disable.json) · [恢复及刷新](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/site-restore-refresh.json) |
| 恢复后的焦点 | **失败**。恢复移除最后一条例外后，焦点退回沙箱正文，父侧栏的焦点仍在 iframe。工具没有将焦点落到有明确名称的下一处控件。 | [恢复后的焦点读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/site-restore-refresh.json) |
| 侧栏重开及同 URL 刷新 | **通过**。原生侧栏生成新文档并读回保护开启、本站过滤开启。刷新 IYF 后顶层文档时间戳变化，设置与 DNR 保持，观察到零次状态写入。 | [原生侧栏重开与新播放文档](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/reopen-and-reload.json) |
| 失败、未知及切页迟到的设置回执 | **通过（Node）**。用已安装包的 React 脚本模拟 `E_ADBLOCK_SITE_CHANGED` 和 `E_OUTCOME_UNKNOWN`，界面保留上次确认值，给出可读错误与通知，重复键入和只读刷新均不重放写入。已有设置定向测试覆盖迟到回执及权限丢失，4 项通过。旧超时套件另有 9 项失败，涉及测试夹具缺少 `sandboxToolMessages`、提取函数语法错误及旧源码断言。真实浏览器的失败和未知回执待验证。 | [安装包反馈用例](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/packaged-feedback-node.txt) · [定向用例汇总](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/existing-node-tests.txt) |
| IYF 播放页与中插 | **播放入口通过，中插待验证**。第 201 集返回 HTTP 200，1× 播放 1243.563 秒正片，刷新后仍能取得正片。同 revision 的安装中，AdBlock 只有 DNR 和隔离世界的元素隐藏入口，没有 IYF 固定 MAIN 规则或播放器接入、命中回执。本轮没有开展产品 617–656 秒的开关组实播。 | [播放及设置快照](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/reopen-and-reload.json) · [接入缺口和完成条件](PLAYER-MIDROLL.zh-CN.md#ego-开发版验收状态) |

本轮结束后已释放 TaskSpace 68，复查其余空间仍在，原 watcher 仍监听。当前开发 Profile 留有审阅安装的 AdBlock 1.2.6，全局保护开启、例外为空。[空间释放回执](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/taskspace-release.json) · [最终运行读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/final-runtime.json)

#### EGO 开发候选续测 · 2026-12-05

在原 watcher 和同一 GrayDove Developer 扩展身份下，TaskSpace 71 用于原生侧栏和第 201 集实播。测得固定代码候选已应用 revision `57f28281bc98fac314d3694942d79cf9518c778be73055ba38ece118aa88e15d`，审阅安装的 AdBlock 1.2.6 包 SHA-256 为 `7de77b65fc80059de0e049bc7f2d730c595b993caf2b6c22fce7f95fece949e7`。后续焦点候选单独构建，待原生审阅与运行身份复核。[开发服务](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/candidate-development-service.json) · [安装读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/candidate-install-readback.json)

| 检查 | 状态与证据 |
| --- | --- |
| 开启组自动中插拦截 | **前一开发 revision 已实测，最新修复待复跑**。进播放页前原生侧栏已关闭。第 201 集从 617 秒以 1× 播至 656.024265 秒，158 个样本保持同一 1243.563 秒正片及同一源，广告调度为零。当前文档的 GrayDove 隔离世界读回本播放器在 621.206638 秒命中 621 秒点位。 [实播轨迹](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/real-playback-on.json) · [可信命中](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/on-runtime-receipt.json) · [文档连续性](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/on-document-continuity.json) |
| 同授权关闭对照 | **待验证**。同线路、同授权及同候选的新文档仍需取得首次调度、广告媒体以及返回正片至 656 秒的连续记录。前文的关闭组属于独立网页实验。 |
| 最后一条例外恢复后的焦点 | **旧版失败，修复候选待原生复验**。空格成功恢复并读回例外为空，焦点落到沙箱正文。新候选的 DOM 用例通过，覆盖待决期间留在原行、重复激活只提交一次及列表清空后移焦到具名的只读刷新键。 [旧版焦点](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/focus-baseline-after-space.json) · [定向 Node](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/current-core-node.txt) |
| 等待、拒绝、未知、迟到 | **原生待验证**。当前 DOM 定向用例有等待、重复激活和旧目标迟到反馈，前一轮另有包脚本的明确拒绝和未知证据。续接时原生侧栏读回为隐藏、视口为零，这次读回只作为环境诊断。 [原生绑定与设置](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/native-resume-7CD5.json) · [定向 Node](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/current-core-node.txt) |
| 当前播放器回执失效 | **定向 Node 通过，原生待验证**。复现了同 URL 更换视频节点后仍可读旧命中，以及待决续租超过时限后仍显示旧回执。修复后读取回执时核对媒体节点、源、正片时长及租约。同页切集或换播放器后的迟到回执不会覆盖新实例。 [修复前用例](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/receipt-current-media-baseline.txt) · [修复后用例](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/receipt-current-media-fixed.txt) |
| 同候选截图与逐张复审 | **待验证**。等同一候选原生行为及配对实播通过后保存原生截图，逐张重开复审布局、文案、状态、反馈及键盘焦点。 |

后台定向用例 14 项通过。只读刷新不会初始化或写入 DNR，也不会改写损坏的授权。后台生命周期处理负责清除失效规则，文档失效后的写入结果仍报告未知。续测最后已核对当前保护为开启、例外为空、规则为 741000 与 741199、Chrome 站点许可为 true，本次续接未更改这些设置。 [后台定向用例](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/current-native-contract-node.txt) · [设置读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/native-resume-7CD5.json)

原 watcher 的增量构建曾因缓存旧审阅哈希而拒绝产出 Page Relay。用 WXT 配置时间戳触发同一 watcher 重读配置，配置文件摘要保持一致。新磁盘 revision 为 `fa0240ba3708ffee65848c2f6ff7fffafd1590789cd3e7c768117e7310e94e9f`，Page Relay 的文件摘要与发布清单一致，source map 与修复源码逐字一致。EGO 应用该 revision 和焦点候选安装仍待可见侧栏读回。 [旧产物核对](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/receipt-watcher-readback.json) · [新产物核对](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/receipt-watcher-published.json)

最后一次可读原生侧栏为隐藏且视口为 0×0。桌面 UI 锁已释放，TaskSpace 71 仍由用户控制，等待切回本任务窗口并打开原生侧栏。开发验收目标保持未完成。 [最后原生读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/final-native-preflight.json) · [EGO 控制交接](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/native-control-handoff.json)

### 关键 UI 当前候选的验收记录

2026-12-05 17:53（北京时间）复查 TaskSpace 71。EGO 中的任务标签在 Chrome 窗口 1114147857。可见的 360×681 原生侧栏未能绑定到任务窗口，另一个侧栏 URL 对应窗号 1114147861 的普通标签。已通过 EGO 将空间控制还给用户。当前候选的原生操作尚未开始。 [本轮 EGO 窗口与侧栏读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/handoff-preflight.json)

| 当前身份 | 实读状态 |
| --- | --- |
| 持续开发环境 | 原 watcher 仍在。沿用 `dist/development` 和 GrayDove `ccfcjegpkdlgbclopjmadlcjedelidmf`。 |
| EGO 已应用 revision | 待从任务原生侧栏的「调试 → 本地开发服务」读回。交接磁盘发布为 `fa0240ba3708`。本轮复读 watcher 磁盘清单为 `3583b2710e3927e027d6bc6a8d63211330cf70091c5226e9caf2edff50df3a3d`，Page Relay 摘要仍与交接记录一致。 [交接发布](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/receipt-watcher-published.json) · [本轮磁盘读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/handoff-disk-readback.json) |
| 已安装包 SHA-256 | 待从本次运行实读。已对焦点候选运行 `sidebarToolPackageHash`。AdBlock 1.2.6 的规范化预期摘要为 `9839f7d4f85632ab408ec9acad7d8d82a1d1e2be4cbca7bd9873f6ffeb46cae8`，该候选的文件字节 SHA-256 同值。安装记录的 ID、版本和规范化摘要须同时一致。 [焦点候选](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/adblock-focus-candidate.opendesk-tool.json) · [规范化与验证](../../src/ui/sidebar-tools/package.js) |
| Chrome 权限、设置和 DNR | 本轮原生待验证。前次读回为 IYF 访问已授权、全局开、例外为空、自有规则 741000/741199。 [前次状态](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/final-native-preflight.json) |

设置由「全局保护」控制当前 Profile，由「当前网站广告过滤」增删当前精确 hostname 的例外，「管理网站例外」允许逐条恢复。全局关闭时本站开关禁用。IYF 固定中插规则使用这两个开关和当前 Chrome 授权。「重新读取 Chrome 广告过滤状态」只读。独立开关及 cue 写入按备选留存。 [完整设置合同](PLAYER-MIDROLL.zh-CN.md#设置目标与入口) · [可执行测试表](PLAYER-MIDROLL.zh-CN.md#推荐方案验收表)

每续跑一行按表附原始记录链接。旧版原生与 Node 证据见前两轮记录。下表为当前焦点候选的状态。 本轮复跑的 12 个定向 Node 用例已通过。 [本轮 Node 输出](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/handoff-targeted-node.txt)

| 用例 | 当前原生判定 | 已有可复核证据 |
| --- | --- | --- |
| UI-01 到 UI-04 · 三种键盘顺序、全局和本站保存 | 待验证 | 前版全局和本站保存有 Chrome 读回。当前候选尚需逐键顺序、AX、焦点和 R/S/D。 [全局](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/global-controls.json) · [加例外](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/site-disable.json) |
| UI-05 / UI-06 · 最后一条恢复及只读键盘刷新 | 待验证 | 旧版原生焦点落正文，焦点修复候选 Node 有恢复后焦点、重复激活及只读调用证据。 [原生旧版](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/focus-baseline-after-space.json) · [定向 Node](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/current-core-node.txt) |
| UI-07–09 · 重开、同 URL 刷新、逐条恢复范围 | 待验证 | 前版有重开和同 URL 刷新读回。列表与本站开关两条恢复路径均须核对保留其他例外，另测全局关闭时恢复。 [前版读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/reopen-and-reload.json) |
| UI-F1–F4 · 等待、拒绝、未知及 A/B 迟到 | 待验证 | 现有证据为 Node。原生可控入口、请求及持久/规则写入计数均待核对。 [Node 界面](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev/packaged-feedback-node.txt) · [Node 后台](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/current-native-contract-node.txt) |

| 完整开发验收门槛 | 当前判定及仍需的证据 |
| --- | --- |
| 1. 原生关键 UI | 待验证。按上表记录同候选真实操作与原生受控故障。 |
| 2. 第 201 集配对实播 | 待验证。前版开启组可信命中 621.206638 秒、同正片同源 1× 至 656.024265 秒。关闭组只有网页历史实验，仍需与开启组用同候选、同线路、同授权的新文档取得首次实际中插及返回正片证据。 [前版可信命中](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/on-runtime-receipt.json) · [播放轨迹](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/real-playback-on.json) |
| 3. 播放器生命周期 | 待验证。需原生证明冷启动、同 URL 新文档、同页切集、换播放器、过晚接入、关闭或撤权，以及迟到结果归属。已有定向 Node 见续测记录。 |
| 4. 同候选原生截图与复审 | 待验证。前面三项同候选通过后，保存全局开关、本站禁用、例外列表、最后一条恢复焦点、重开读回和已验证的拒绝与未知截图。逐张重开审查可见性、裁切、反馈与焦点，保存截图及复审结论。 |

原生证据记录字段包括用例 ID、时间、EGO 空间及窗口、Chrome 标签和文档 ID、原目标和动作、EGO 已应用 revision、已安装包 SHA-256、安装与配置代次、权限、设置和完整自有 DNR 读回、R/S/D 与原始链接、可见反馈、焦点与 AX，及最终判定。原生受控故障另附触发方法、施加点、恢复方法和计数读回。每张截图对应同一身份和用例，并记录重开后的可见性、裁切、反馈、焦点和复审结论。

本轮证据使用交接目录中的 `handoff-` 前缀。原生续跑从窗口与可见侧栏归属开始。应用 revision 和安装身份实读后，按用例 ID 关联动作、读回、截图和清理结果。现阶段无新增产品设置或权限写入。 [EGO 预检](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/handoff-preflight.json) · [磁盘核对](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/handoff-disk-readback.json) · [Node 输出](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/handoff-targeted-node.txt)

清理时先比对现值、本任务最后一次确认写入和起始基线。只恢复仍能归属于本任务的变更。同一设置或权限已被并行更新、或归属仍不明时保留现值并记录差异。复读已恢复字段、权限及自有规则，将清理复核链接加入用例索引。

验收提示词保留逐版内容和独立评分。 [v1 初稿](UI-ACCEPTANCE-PROMPT-v1.zh-CN.md) · [v2 修订稿](UI-ACCEPTANCE-PROMPT-v2.zh-CN.md) · [独立评审](UI-ACCEPTANCE-REVIEWS.zh-CN.md)

#### 接手后的原生入口复查 · 2026-12-05

18:26–18:28（北京时间），EGO TaskSpace 71 的活动标签是 Chrome 窗口 `1114147857` 中的 `p1`，仍在《凡人修仙传》第 202 集。两次目标枚举均未发现 GrayDove 侧栏文档，尝试只读连接后台也未取得有效会话。已执行 EGO `handOff`。续跑需要用户在这个标签所在窗口通过 GrayDove 工具栏按钮打开原生侧栏。接手后先确认该窗口的可见 `SIDE_PANEL` 和非零视口，再进入「调试 → 本地开发服务」。 [首次枚举](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/receiver-01-binding.json) · [交还与任务标签](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/receiver-03-control.json)

现有 `npm run dev` 继续服务 `dist/development`。磁盘清单 revision 为 `3583b2710e3927e027d6bc6a8d63211330cf70091c5226e9caf2edff50df3a3d`，Page Relay 文件摘要与清单一致。AdBlock 1.2.6 预期包的文件与规范化 SHA-256 均为 `9839f7d4f85632ab408ec9acad7d8d82a1d1e2be4cbca7bd9873f6ffeb46cae8`。EGO 已应用 revision、实际安装摘要、Chrome 权限和起始设置仍待实读。接手后未提交设置、安装或权限变更，R/S/D 无原生测量。四项门槛保持待验证。 [本轮磁盘和候选读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/receiver-04-disk-candidate.json)

18:38（北京时间），目标启动后复查同一窗口、标签和播放页。目标枚举仍无 GrayDove 侧栏文档，已再次执行 EGO `handOff`。 [目标启动后的原生入口复查](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/goal-01-binding-1796467088596.json)

18:39 和 18:40（北京时间），EGO 两次实读 TaskSpace 71 仍由用户控制。下一步是在窗口 `1114147857` 的爱壹帆标签打开 GrayDove 原生侧栏，并交回该空间。当前候选四项验收仍待验证。 [18:39 控制权读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/goal-02-binding-1796467168098.json) · [18:40 控制权读回](../../artifacts/iyf-midroll/round-2026-12-05/ego-dev-01a2455b/goal-03-binding-1796467211186.json)

#### 公开列表与包内规则归因

- AdGuard Chrome MV3 上游 ZIP 标签 `v5.6.2`，包内版本 `5.6.2.9`，完整 SHA-256 与 GitHub 公布的 `14f69d78d0f80973d9dfc62d03218898ee3cc1f340605d4fff730a822a3faa6e` 一致。包内 `ruleset_224` 含 IYF 栈匹配规则，及 DNR 规则 `2000580938`、`1830723215` 和例外 `1346119848`。验证来源为上游发行包，Chrome 商店装载版本待读回。[AdGuard MV3 发行页](https://github.com/AdguardTeam/AdguardBrowserExtension/releases/tag/v5.6.2)
- AdGuard Chinese Filter Chromium 列表 224，版本 `2.1.70.82`，更新于 `2026-12-05T02:10:34Z`，SHA-256 `1e29146f9c895e50129bab937b9779cb2f921d287971c7ad72e25e91459b779b`。第 785 行的栈匹配方法已单规则命中。第 787–788 行的 `remove-class publicplay` 和 `ShouldLoadAds` 属其他候选，本次单规则通过无需启用它们。规则仓库声明 GPL-3.0。实验使用的 `@adguard/scriptlets` 2.6.0 声明 GPL-3.0。[列表 224](https://filters.adtidy.org/extension/chromium/filters/224.txt) · [AdGuard 规则许可](https://github.com/AdguardTeam/AdguardFilters/blob/master/LICENSE) · [scriptlet 发行](https://www.npmjs.com/package/@adguard/scriptlets/v/2.6.0)
- EasyList China 版本 `202612050622`，SHA-256 `8fe7288fa459b4b58bb083832655ed68033df1a630d90327de0deee89e6f09f5`。两条 XHR 规则覆盖 `||iyf.tv/a/` 和 `||iyf.tv/play/`，另有 `@@/ads.js$domain=iyf.tv`。安装时应保留资源类型、发起域及允许规则的语义。EasyList 官方许可页说明可选 GPL v3 或 CC BY-SA 3.0。[列表](https://easylist-downloads.adblockplus.org/easylistchina.txt) · [EasyList 许可](https://easylist.to/pages/licence.html)
- uBO Lite 2026.1204.2038 包内 `chn-0` 名为 AdGuard Chinese。`rulesets/main/chn-0.json` 含两条 IYF XHR 规则及 `/ads.js` 例外，`rulesets/scripting/scriptlet/main/chn-0.js` 含 IYF 分派及 `Object.prototype.pgmp`、`invokeInterstitial` 参数。扩展可能同时启用多条脚本或样式，本次用上游 AdGuard 实现隔离出可解释播放结果的一条规则。uAssets 议题的完整版扩展与 Lite 的发行版本分别记录。[uBO Lite 发行包](https://github.com/uBlockOrigin/uBOL-home/releases/tag/2026.1204.2038) · [uAssets #31286](https://github.com/uBlockOrigin/uAssets/issues/31286)

### Google IMA 独立广告请求机制（本次对照不完整） · 2026-12-05

在官方 IMA HTML5 Simple Demo 用新文档分别点击 Play，第二轮临时阻断示例源指定的 `pubads.g.doubleclick.net/gampad/ads` 路径。两轮都加载 IMA SDK 和独立的 `stock.mp4` 正片媒体，正片返回 206 并播放到 5 秒。两个广告容器 video 都未前进，顶层 Network 记录也未捕获实际 VAST 请求或阻断。此样本复核到独立 SDK、广告请求入口和正片资源，广告阻断效果无有效基线。可用跨 frame 的实际 VAST 请求和广告开始事件补齐。现有证据不外推 IYF 规则的支持范围。[Google IMA 示例](https://googleads.github.io/googleads-ima-html5/simple/) · [双组记录](../../artifacts/iyf-midroll/round-2026-12-05/ego-ima.json)

### JavBus 请求与占位 · 2026-10-21 及 2026-12-05

现有规则对 JavBus 发起的指定图片路径做 DNR 拦截，并用站点 CSS 隐藏 `.ad-box`。历史检查验证 12 个广告图片未加载、30 个正常封面加载，开启本站例外或关闭全局过滤后广告加载恢复。此例可复用其发起站点范围、正常资源对照和例外恢复验证。[项目验证记录](README.zh-CN.md#真实产品与安全边界)

本轮复核真实首页，只变更图片路径过滤。无临时规则时 12/12 广告图、30/30 封面加载。精确阻断 `/forum/data/attachment/forum/ads/` 后，12 个图片请求均有 `loadingFailed/inspector`，广告图 0/12、正常封面 30/30，两个容器仍在。此样本验证精确网络拦截可解决该图片资源，DOM 容器需由独立样式处理，IYF 的调度规则覆盖仍以第 201 集为限。[新一轮图片计数及命中](../../artifacts/iyf-midroll/round-2026-12-05/ego-image-site.json)
