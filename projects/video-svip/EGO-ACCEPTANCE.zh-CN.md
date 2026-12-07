# 视频会员 0.3.13 · 开源对照与 Ego 验收

验收日期为 2026-12-07。目标是在同一个候选包上证明官方视频识别与观看入口、到期记录和有授权的样片恢复流程。[候选安装包](video-svip.opendesk-tool.json)

## 开源参考对照

仓库直接审计的开源参考为 `88lin/video_vip` 3.2.11，保存的 `video_vip.user.js` blob 为 `5dde2ff052355e1620684bf2ec9d356c9598c7bd`。以下按源码审计记录逐项核对 OpenDesk 的独立实现。[上游项目](https://github.com/88lin/video_vip) · [源码审计](REFERENCE-ANALYSIS.zh-CN.md)

| 仓库承诺的行为 | 当前实现与证据 |
| --- | --- |
| 站点适配、片名与当前集识别 | 已实现。固定站点规则按当前文档识别，从站点选择器、页面元数据和 URL 等信号交叉核对，并显示识别依据。Ego 读回腾讯《仙逆》第 169 集和 B 站《凡人修仙传》第 196、197 集。 [适配规则](trusted/policy.js) · [识别与监听](trusted/host.js) |
| SPA 更新、过期结果失效和显式恢复 | 已实现。监听同页变化并重新核对活动文档，清除过期入口。Ego 验证同一 B 站文档换集、停后保持暂停、明确重新识别后恢复。 [可信 Host](trusted/host.js) · [界面状态](src/main.js) |
| 手动选择、稳定来源 ID、超时和清理 | 已实现。来源使用稳定的 `sourceId`，受控播放保留用户选择，以操作版本和 AbortSignal 取消旧操作。自动回退限明确失败后一次。Ego 同源预览验证主样片、备用样片和停止清理。 [来源与播放状态](src/main.js) · [样片入口](preview/index.html) |
| 真实视频帧和时间进展读回 | 样片已实现并验证。受控播放器独立读回帧数、尺寸和播放时间。原生侧栏实测的是官方剧集单次正确开页。真实官方播放器健康状态和已获得观看权益的独立读回待验证。 [受控播放器](src/main.js) · [官方开页](trusted/host.js) |
| 授权目录候选匹配与选集、商业备用源和会员权益 | 等待可审阅的授权来源、平台接口及合作证据。当前可用入口为官方剧集和本机手工到期登记。原站负责播放和权益校验。 [来源路线图](ROADMAP.zh-CN.md) |

## 关键 UI 通过条件

| 操作 | 通过条件 |
| --- | --- |
| 扩展中心导入并确认更新 | 审阅显示 0.3.12 → 0.3.13，权限无变化。原生侧栏读回唯一 ID、版本、安装代际和候选内容一致性。 |
| 打开腾讯、B 站官方剧集 | 侧栏分别显示《仙逆》第 169 集、《凡人修仙传》第 196 集。一次点击只新开一个对应官方标签。 |
| B 站站内换集、停止、恢复 | 同一文档从第 196 集切到 197 集。键盘停止后禁用原站入口，切回第 196 集仍保持停止，显式重新识别后恢复。 |
| 到期记录 | 设备本地日以日期排序显示已过期、今天到期、明天到期。切平台时保留草稿，取消后加载新平台的记录，未登记时显示空白。键盘编辑聚焦日期框。保存后重开侧栏读回记录，移除测试数据并检查原记录。 |
| 窄侧栏 | 320 CSS px 下两页签与关键控件在视口内，键盘焦点可见。记录原生视口与测试覆盖值。 |
| 同源预览授权样片 | 有视频帧且时间前进才通过。源 A 明确失败时只回退一次至 B。停止后视频暂停且源卸载。 |

## Ego 实测结果

本轮使用 Ego 原生侧栏连接已有 `dist/development` 持续开发环境。「调试」读回「开发服务已连接」。测试开始与结束的宿主和文档 revision 均为 `b51b46f1328f34d7dc048e25a3f58c2fa51db7411dc151111595f0a9dbf9bc5e`。[宿主读回](../../artifacts/sidebar-tools/video-svip/ego-20261207/bootstrap-2026-12-06T16-09-35-066Z.json)

| 验收项 | 结果与原始证据 |
| --- | --- |
| 可信更新与包身份 | 通过。「扩展」审阅显示 0.3.12 → 0.3.13，权限无变化，确认后显示更新成功。原生读回唯一安装 `video-svip`、版本 `0.3.13`、安装代际 `3b0cc7cf-8523-4e4c-896d-1de0b6de3f4e`，内容与候选逐项一致。候选 55,958 字节，SHA-256 为 `14cabb1dbb78f46a01a0f09fa41fdd4566138dbc1175f7e629bd30c98a4286da`。 [审阅](../../artifacts/sidebar-tools/video-svip/ego-20261207/ego-0313-install-review.json) · [更新回执](../../artifacts/sidebar-tools/video-svip/ego-20261207/ego-0313-install-result.json) · [安装读回](../../artifacts/sidebar-tools/video-svip/ego-20261207/bootstrap-2026-12-06T16-09-35-066Z.json) |
| 官方识别与单次正确开页 | 通过。腾讯《仙逆》第 169 集和 B 站《凡人修仙传》第 196 集分别只产生一个对应剧集的官方标签页。B 站实测文档使用 `/zh-Hans/bangumi/play/`，普通路径独立直达仍待验证。 [剧集、开页事件与 URL](../../artifacts/sidebar-tools/video-svip/ego-20261207/core-2026-12-06T16-10-05-310Z.json) |
| 同页换集、停止和恢复 | 通过。原标签内 196 → 197 的文档 `timeOrigin` 相同。键盘停止后原站按钮禁用，197 → 196 仍处于停止状态。「重新识别」后读回第 196 集并恢复原站按钮。 [同页导航与焦点](../../artifacts/sidebar-tools/video-svip/ego-20261207/navigation-2026-12-06T16-11-05-729Z.json) |
| 到期记录 | 通过。未保存时切平台保留腾讯草稿，取消后切至 B 站读回空日期。键盘点按「编辑」后聚焦腾讯的日期框。重开侧栏的新文档读回按本地日期排序的 12 月 6、7、8 日记录，分别显示「已过期」「今天到期」「明天到期」。三条测试记录已删除，清理前后均为零条原有记录。 [表单与存储读回](../../artifacts/sidebar-tools/video-svip/ego-20261207/membership013-2026-12-06T16-11-36-368Z.json) · [到期状态截图](../../artifacts/sidebar-tools/video-svip/ego-20261207/membership013-2026-12-06T16-11-36-368Z-membership-records.png) |
| 窄侧栏 | 通过。原生面板实测 360 CSS px。同一原生面板模拟 320 CSS px 时，两页签及表单控件无横向溢出，键盘可切换页签。补测在识别完成时验证观看区四个按钮的完整边界与点击命中，并实际点击「原站观看」，产生一个正确的剧集标签。清除模拟后读回 360 CSS px。 [页签与横向边界](../../artifacts/sidebar-tools/video-svip/ego-20261207/width-320-emulated-2026-12-06T16-12-23-967Z.json) · [识别后按钮命中与开页](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/width-ready-recheck-2026-12-06T16-21-36-491Z.json) |
| 同源预览授权样片 | 通过。自制样片主来源一次成功，读回 32×32、2 帧、播放位置约 0.26 秒。明确失败场景中来源 A 无法加载，唯一一次回退到 B 出画，合计两次尝试，读回 2 帧、约 0.29 秒。停止后 `paused=true`、`src=null`、时间归零。 [自制样片](../video-downloader/tests/fixtures/tiny.mp4) · [独立播放读回](../../artifacts/sidebar-tools/video-svip/ego-20261207/authorized-media.json) |

117 项视频会员定向测试通过，安装包通过打包器 `--check-project` 同源校验。本轮 Ego 实测没有复现需要修改产品源码的缺陷。共享侧栏套件另有 1 项页头样式断言失败，已在当前 `HEAD` 确认同样的断言不满足。

验收证据保存在本机 `artifacts/sidebar-tools/video-svip/ego-20261207/`，文件名时间戳使用 UTC。Ego 任务空间与测试标签已释放。正式发布、合作渠道及权益校验保留独立验收。 [任务空间清理回执](../../artifacts/sidebar-tools/video-svip/ego-20261207/task-space-release.json)

## 反方审计与补测

独立审查检查了原始脚本的通过条件、实际输入和记录清理。旧到期脚本的保留入口缺少该轮场景注册，日期录入用了合成事件。旧 320 px 截图拍到活动文档切换后的加载状态。以下补测使用同一候选包及同一宿主 revision，逐项复核真实用户动作。

- **同页自动换集**。脚本先等侧栏自动读到第 197 集，在活动网页保持不变时截图，再执行停止。切回第 196 集后连续五次读回保持停止，点击「重新识别」后恢复。两个剧集的 `timeOrigin` 相同。旧脚本中的刷新发生在自动识别之后，用于准备键盘焦点。 [可执行补测](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/native-visual-witness.mjs) · [补测读回](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/native-visual-witness-2026-12-06T16-26-45-043Z.json) · [自动识别第 197 集截图](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/native-visual-witness-2026-12-06T16-26-45-043Z-episode-197-automatic.png)
- **模拟 320 CSS px 的已识别观看页**。截图与同一活动网页的状态读回一致。观看区四个按钮均通过命中核对，点击「原站观看」只开一个第 196 集标签。按钮文字在此宽度折为两行，完整可读。 [窄侧栏截图](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/native-visual-witness-2026-12-06T16-26-45-043Z-width-320-recognized.png)
- **到期记录真实键盘输入**。Tab 到日期框后用方向键录入 B 站测试日期，读回 `input.isTrusted=true`。保存后重开，两个文档的 `timeOrigin` 不同，日期一致。Tab 到记录的「编辑」并按 Enter，焦点回到日期框。删除测试记录，再开侧栏核对列表与基线一致。旧草稿用例覆盖切站后保留草稿和取消后读回空日期。目标平台已有日期时的草稿切换与测试中途故障后的自动清理，本轮保留为待测。 [可执行补测](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/membership-keyboard-recheck.mjs) · [输入、重开与清理读回](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/membership-keyboard-recheck-2026-12-06T16-22-48-880Z.json) · [日期框焦点截图](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/membership-keyboard-recheck-2026-12-06T16-22-48-880Z-trusted-keyboard-edit.png)
- **样片回退与停止**。原路实际点按，DOM 读回主样片一次成功、明确失败后第二次尝试出画，两次成功均读到 2 帧且时间超过 0.3 秒。停止后相隔 500 ms 的两次读取均为暂停、无 `src` 属性、零帧、时间归零、`NETWORK_EMPTY` 和 `HAVE_NOTHING`。Chromium 的 `currentSrc` 仍保留最后选择的 URL。 [补测脚本](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/playback-recheck.mjs) · [播放及停播两次读回](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/authorized-playback-recheck.json) · [停止截图](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/authorized-playback-stopped.png)

补测使用的 Ego 任务空间和预览服务已释放。 [任务空间清理回执](../../artifacts/sidebar-tools/video-svip/ego-20261207/audit/task-space-release.json)
