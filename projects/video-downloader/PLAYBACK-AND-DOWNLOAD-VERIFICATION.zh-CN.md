# 视频播放与下载实测（2026-11-27）

本次使用 ego(lite) 中实际安装的「视频下载」侧栏 0.3.3 和日常 `dist/development`，验证单页检测、Chrome 下载回执和磁盘文件。

## PineShorts 第 1 集

[第 1 集](https://zh-hant02.pineshorts.com/watch/DSQQ19PAG)正常播放。浏览器收到两条 HTTP 200 的 HLS 媒体清单；各含 31 个 TS 分段及 `#EXT-X-ENDLIST`。两条均声明 `METHOD=AES-128`，未声明 `KEYFORMAT`。这是 HLS 分段加密；当前证据没有证明使用 DRM，也没有证明两条清单代表不同画质。侧栏将两项标为 `encrypted · 仅检测`，下载按钮禁用，未发起任务。没有读取密钥。

播放清单是分段索引。播放器可以按需获取并解码媒体，但缓冲区不保证包含整集，也不等同于已封装的文件。页面当前的 `blob:` 播放地址和解码后显示的画面都不能证明存在可导出的原始文件。

站点的可见入口有选集、分享、播放控制和「安装 PineShorts」。安装网站应用不等于导出视频：未找到该集的官方文件导出入口，也未证实应用内离线。[官方条款第 4 节](https://pineshorts.com/terms?language=en)限制绕过内容保护和未经授权复制或录制受保护内容。如需文件，可向 `support@pineshorts.com` 询问该集是否提供授权下载。

## 普通视频的保存结果

| 样片 | 侧栏与保存结果 | 磁盘校验 |
| --- | --- | --- |
| 项目自制 1 秒 MP4 | Chrome 下载完成 | 1,491 字节，与 `tests/fixtures/tiny.mp4` 逐字节一致 |
| [Big Buck Bunny](https://peach.blender.org/about/) 公开样片，848×480 非加密 HLS | 检测到 64 个 TS 分段，标为可下载；一次点击后显示进度，最终为 100% 和「Chrome 下载完成」 | MP4 为 66,427,121 字节、634.623209 秒，含 H.264 视频和 44.1 kHz AAC 音频；FFmpeg 严格解码全部音视频，退出码 `0` |

480p MP4 的本机留存：[big-buck-bunny-480p-hls.mp4](../../artifacts/video-downloader/test-media/big-buck-bunny-480p-hls.mp4)。这是 Chrome 下载后的合并结果，已与「下载」目录的原文件逐字节核对；SHA-256 为 `ee3e5a4236e496dc693d8da413bfa5ac0cb8b942962e9b53939eda34a5b1b909`。留存副本在 Git 忽略的本地目录，不进入扩展包。它可用于回放或直接 MP4 测试；复测 HLS 检测和分段下载仍需输入 HLS 源。

项目 [README](README.zh-CN.md) 中的历史测试也用了 Big Buck Bunny，当时用的是 320×184 档，与这里的 480p 留存是同一影片的不同档位。

同一旧版实测还有两个限制：多档主清单曾在检测阶段报「工具请求超时」，根因未确定；320×184 的 HE-AAC 子清单单独检测可成功，但旧版转 MP4 缺少所需的 AAC 配置信息，未保存文件。480p 的保存通过不覆盖这两种情况。

## 版本与后续

- **0.3.3**：本节真实侧栏和 Chrome 下载证据对应的已安装版本。
- **0.3.4**：`f855af08f` 已将识别数和可下载数分开，并提示加密原因；该版本没有改变下载能力。扩展中心能看到更新，但更新审阅未打开；本地项目路径返回 `E_DEV_PROVIDER_UNAVAILABLE`。未实测这个版本在侧栏运行。
- **0.4.0**：当前项目正式 JSON 已通过同源校验。该版增加保留源格式和可选 MP4；本轮未在实际 Chrome 侧栏安装该版，未用它复测上述两个失败。

后续批量流程：导入链接，逐条检测并给出不可下载的原因，用户勾选可下载项后串行保存。界面应分别显示未发现、已识别但不可下载、下载失败和已保存；若保存结果未知，先查询原任务，避免重复保存。

## 续测：0.4.0 界面、固定宿主和保存结果

**这集尚未下载。** 在已有 ego(lite)「视频下载」TaskSpace 53 中，现有侧栏仍显示 PineShorts 第 1 集的两项 HLS 已加密、不可下载，下载任务未开始。没有新授权线索，未重复检查播放页面或请求分段、密钥。[官方条款第 4、6 节](https://pineshorts.com/terms?language=en)限制绕过保护或未经授权复制，并规定通过官方提供的功能使用内容。下一步可向 `support@pineshorts.com` 索取该集原始文件、官方导出入口或授权下载链接；收到获准的文件后再核实集数、时长、首尾和音画，完整解码并提供本地路径。

源码为 `main` 的 `c47004286`。正式工具包 0.4.0 通过 `--check-project`（18,275 字节，SHA-256 `2d6bec53d5200fb8450cc41a4f417fa78f456bd102680dd1b415e8fb76a130e0`），与 `dist/development` 内的官方 JSON 字节一致。真实已安装侧栏显示 0.4.0；开发服务已连接，侧栏所报 revision 与磁盘清单一致（`7ff12e630477…`）。但该目录的固定 Host 产物没有当前源码的 `originalTs` 字段，实机也只出现旧的「封装并下载 MP4」。「开发 → 本地项目」中 Chrome Native 已连接，源码 Provider 返回 `E_DEV_PROVIDER_UNAVAILABLE`，「在侧栏调试」不可用。从现有「扩展」入口完成了检测复测；未重装或重启服务。

| 阶段 | 授权样片与自有夹具的结果 |
| --- | --- |
| 获取与解析清单 | Big Buck Bunny 公开样片的主清单在真实侧栏再次报「工具请求超时」。独立只读验证中，主清单与五个子清单均为 HTTP 200，串行约 2.6 秒读完并解析；五档均为完整非加密 TS VOD，各 64 段。未请求媒体分段。 |
| 定位超时 | 自有五档清单夹具使用当前 Host，将每个子清单响应延迟设为 1.75 秒。侧栏 Bridge 的 8 秒预算在第五个子清单回包前用完，Host 约 8.8 秒后仍能解析并返回五档。此路径在分段获取、封装及落盘之前；复现了等待时间不匹配，未确认真实浏览器中具体哪项耗时。 |
| 单档与轨道 | 同一公开样片的 320×184 HE-AAC 子清单在真实侧栏识别为 64 段完整点播。清单总时长 634.634 秒，首段 10 秒、尾段 4.634 秒；主清单声明 H.264 与 HE-AAC（`avc1.42000d`、`mp4a.40.5`）。这些是清单元数据；独立的历史完整解码证据见 [README](README.zh-CN.md)。当前固定 Host 不提供原格式保存，没有重复触发此前失败的单档 MP4 动作，本轮无新增下载文件。 |
| 封装与落盘 | 0.4.0 源码与正式包已有适配夹具证据：默认保存 TS、可选转封装 MP4，产物已解码。该证据使用 Chrome API 适配层。本机 0.4.0 界面与旧 Host 的组合尚未证明新保存路径可用；0.3.3 的 480p 实机文件继续沿用，不重复保存。 |

开源方案沿用已完成的本机 HTTP 实测：FFmpeg 8.1.2 保存带音频的自制 6 秒、三段非加密 HLS；yt-dlp 2026.07.04 批量保存同一测试的直链 MP4 与 HLS。三个输出均有 144 帧视频和音轨，完整解码通过；直链 MP4 与源文件逐字节一致。这只覆盖已授权样片，未证明支持 PineShorts 或 OpenDesk 扩展批量下载。

本轮补充诊断，没有更改业务源码、正式包或固定 Host。下一次实机验证需要由现有 watcher 安全更新固定 Host，再用同一入口确认默认保存 TS 和 Chrome 落盘。主清单检测应在侧栏等待预算内返回已核实结果，并明确提示未确认档位；改动受固定源码来源审查约束，未在本轮修改共享来源脚本。正式生产验收和全量测试仍延期。

## 授权 AES-128 HLS 分段下载开发实测

**授权样片的密文下载通过。** 本项目 [Node 开发入口](scripts/export-authorized-aes128.mjs) 用仓库自制 H.264/AAC TS 和临时密钥构造了三段 AES-128 VOD 夹具，通过本机 HTTP 实际传输。仅在测试适配器中将允许的 HTTPS 源映射到本机；源码没有开放本机地址或改变 Chrome 权限。该夹具验证分段传输、密钥匹配和落盘，未校验整条流的播放时间线。没有使用 PineShorts 的分段或密钥。

| 阶段 | 实测结果 |
| --- | --- |
| 获取 | 只请求授权单匹配的清单及其中 3 个分段，按媒体序号 308、309、310 获取。没有请求清单里的密钥地址；缺段 404、源站拒绝 403 停止任务。 |
| 校验 | 校验清单与各段密文的 SHA-256；用内容方独立提供的密钥在内存核对每段明文 SHA-256 和 TS 结构。媒体序号派生 IV、显式 IV 均通过。密文篡改、调序、错密钥、段数不符、DRM 或跨源均拒绝。 |
| 发布 | 逐字节读回 3 个原始密文文件（7,344、7,536、7,712 字节，共 22,592 字节），SHA-256 全部匹配。授权到期、下载途中删除授权单或在已暂存首段后发生传输及完整性失败，均没有发布目录，也没有留下暂存数据。 |

样片和[校验回执](../../artifacts/video-downloader/authorized-aes128/aes128-export-jNdA5e/receipt.json)保存在 Git 忽略的本机目录，只含密文和回执。临时密钥已随夹具清理。16 项授权导出测试和 3 项现有加密及 DRM 拒绝回归通过；没有改动 0.4.0 正式包或固定 Host，也没有验证真实侧栏的加密保存。合并、MP4、FFmpeg 及生产验收延期。**PineShorts 第 1 集尚未下载**；仍需内容方提供官方或明确授权的文件或导出来源。

## 2026-11-28 续测：本地成片与真实侧栏

本地开发入口现在会按媒体序号写入一个原格式 TS。每段密文与明文均核对 SHA-256；明文还须通过 TS 结构检查。完成后再次核对授权，才一起发布成片、原密文和回执。CLI 成功时输出实际文件路径、大小和 SHA-256；失败会清理暂存目录。该入口使用内容方独立提供的本地授权单与密钥；不会访问清单中的密钥地址，也不携带 Cookie 或跟随重定向。

| 范围 | 本次结果 |
| --- | --- |
| 自有 AES-128 · Node 导出 | 三个连续的自制 TS 分段，经本机 HTTP 传输密文，由同一个导出入口解密拼接。实读 [video.ts](../../artifacts/video-downloader/owned-aes128-export-oF1j5u/aes128-export-ybdUgJ/video.ts) 173,712 字节，SHA-256 `b83e9f0dc7ad9b2d473f9ac5268fecf35e393e5cc3f9277c580484c642d89ade`，与[导出回执](../../artifacts/video-downloader/owned-aes128-export-oF1j5u/aes128-export-ybdUgJ/receipt.json)一致。FFprobe：6.021333 秒，H.264 160×96（144 帧），AAC 单声道 48 kHz。FFmpeg 严格解码两轨至 `progress=end`，退出码 `0`，无错误输出。见[校验记录](../../artifacts/video-downloader/owned-aes128-export-oF1j5u/aes128-export-ybdUgJ/verification.txt)。 |
| 拒绝、失败与恢复 · Node 导出 | 缺失或无法识别的授权文件在网络请求前拒绝；DRM 清单在读取分段前拒绝。缺段 404、来源 403、错密钥、途中授权过期或移除均失败，没有成功回执、成片或残留暂存数据。撤权后收到新授权，必须再次发起才会生成一份完整成片。覆盖显式 IV 和媒体序号 IV 的 19 项测试通过。 |
| 自有 AES-128 · 实际 ego(lite) 窄侧栏 | TaskSpace 74 的 `/owned.html` 选中后，从「扩展 → 视频下载」打开 0.4.4。界面回显「已识别 1 个视频 · 没有可下载的视频」和「HLS 来源不受支持，无法下载」，无保存动作，进度为 0。这验证了 HLS 回环地址边界；该请求未到达清单加密分类。 |
| 普通 MP4 · 同一实机候选 | 切到同任务空间的 `/ordinary.html`，识别 1 个可下载项。点击一次「下载视频 1」后按钮变为禁用，最终显示「Chrome 下载完成」和 100%。`~/Downloads/opendesk-video-1795836448938.mp4` 为 1,491 字节，与仓库自有 `tiny.mp4` 逐字节一致，H.264 1 秒完整解码通过。SHA-256 `e65f28fac94a8c419de41a6c55318d42da89886163be85045fa22573aca0cb5e`。见[侧栏交互摘录](../../artifacts/video-downloader/owned-aes128-export-oF1j5u/aes128-export-ybdUgJ/sidebar-interaction.txt)。 |

- **源码与正式包**：现有 `main` 基线 `d594d59c4`；本次只改本地导出脚本、专属测试及本记录。项目目录的并行正式 JSON 为 0.5.3，SHA-256 `59b3237fc40b04b0d49b6a8cfb7f73f5c50509850bdf01d6eec77a53897df168`，本次未改、未安装。真正运行的工具标题显示 0.4.4；没有重新读取安装库摘要。
- **实机与 Host**：ego(lite) `0.6.3.17`、Chromium `156.0.8078.96`，扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`。侧栏「调试 → 本地开发服务」显示 `00579676af8ec4cb7ca664b7dc8522f954e6fb8ed6a0fc40b2c91db95cd78fa6`，与 `dist/development` 磁盘 revision 一致，固定 `ui/sidebar-tool-host.js` SHA-256 为 `be3feb378f4c530d0fca56c6c4d81fe506952beb46a99a02be2f82f84aa66122`。调试页显示「开发服务已连接」，但本机未观察到原 watcher 和预期端口监听；没有据此认定源码已热更新。
- **可信授权缺口**：[现有 Host 的 `media.start`](trusted/host.js#L293) 只接收候选 ID、清晰度 ID、输出格式和文件名，且 HLS 必须有已通过 [`validateVod`](trusted/stream.js#L84) 的清晰度。固定入口的 [owned tab proof](../../src/ui/sidebar-tools.js#L142) 只确认所属标签页、非无痕状态及证明有效期；它不包含内容授权。网站访问和工具安装授权也不授予内容导出权。接入须由既有可信入口持有独立授权和密钥，将授权与清单摘要及分段绑定，并在任务中复查有效期与撤销，保留原沙箱、任务状态和未知回执防重放。
- **实机前置与未测项**：还需可受审阅的独立授权入口，以及有权使用、可被候选正常访问的自有 HTTPS 样片。已有本地夹具的回环地址被 [HLS 来源规则](trusted/stream.js#L7) 拒绝；Node 测试中的回环映射只在测试进程内生效。授权 AES-128 保存、键盘焦点和忙时防重、成功回执、独立授权无法验证时的拒绝，以及缺段、错密钥、授权失效的失败与恢复均 `NOT_TESTED`。11 项普通保存、加密及 DRM、来源限制、撤权和未知回执的 Node 基线检查通过。
- **PineShorts**：本次只读复查了[官方条款](https://pineshorts.com/terms?language=en)与其可见支持入口，没有发现第 1 集的授权导出来源，未保存该集，也未请求其播放素材或密钥。

在仓库根目录可从零生成新样片；需要 Node.js、带 `libx264` 的 FFmpeg 和 FFprobe。测试不需要浏览器、第三方媒体、外部网络或预存密钥。

```sh
out=$(mktemp -d)
OPENDESK_AES128_TEST_OUTPUT="$out" node --test projects/video-downloader/tests/authorized-aes128-export.test.mjs
video=$(find "$out" -name video.ts -print)
shasum -a 256 "$video"
ffprobe -v error -count_frames -show_format -show_streams "$video"
ffmpeg -nostdin -v error -xerror -i "$video" -map 0:v:0 -map 0:a:0 -f null -
```

已有内容方明确授权的 HTTPS 源，可使用 `node projects/video-downloader/scripts/export-authorized-aes128.mjs --rights-confirmed <授权单.json> <本地16字节密钥> <输出目录>`。授权单采用 `authorized-aes128-export.v1`，包含 `manifestUrl`、`manifestSha256`、`expiresAtMs` 和按清单顺序排列的 `segments`（每条含 `encryptedSha256` 和 `plainSha256`）。此本地入口支持完整的点播 TS、同源分段、单个标准 AES-128 密钥，不用于 DRM 或未知权限来源。

同日另在 TaskSpace 75 复测拒绝路径，实读应用、工具 0.4.4、扩展 ID 和固定 Host revision 与普通 MP4 复测一致。自有回环网页通过 `preload=none` 和 CSP 禁止页面请求媒体；只由正常侧栏入口读取清单，不请求密钥、DRM 许可证或分段。[实机 AX 摘录](../../artifacts/video-downloader/owned-aes128-export-oF1j5u/aes128-export-ybdUgJ/sidebar-refusal-interaction.txt)与[本机夹具服务器](../../artifacts/video-downloader/owned-aes128-export-oF1j5u/aes128-export-ybdUgJ/sidebar-refusal-fixtures.mjs)均已留存。用 Node 运行夹具服务器可打印三个地址；依次在 ego(lite) 中打开并点「检测当前网页」，依赖候选已有的来源访问权限。

| 只读检测样本 | 真实侧栏结果 |
| --- | --- |
| [hls.js 的 AES-128 测试源](https://github.com/video-dev/streams)，未提供独立导出授权 | 「HLS · 29 段 · 视频流已加密，无法下载」。 |
| [PBS/Shaka Widevine 测试源](https://github.com/pbs/test-streams#shaka--angel-one-widevine-hls) | 「HLS · 15 段 · 视频受 DRM 保护，无法下载」。 |
| 已知测试域上的不存在清单（HTTP 404） | 「HLS 清单无法读取，请刷新播放器后重新检测」。验证了元数据读取失败时拒绝保存；没有模拟独立导出授权状态。 |

三个样本均无保存按钮，状态「未开始」，进度 0，未触发保存任务。


## 2026-11-28 续测：官方入口和开源保存方案

**PineShorts 第 1 集未保存。** 使用独立的 ego(lite) TaskSpace 复查了[官网公开入口](https://pineshorts.com/?language=en)和[条款第 4、6 节](https://pineshorts.com/terms?language=en)。官网公开展示在线播放、收藏和进度；页脚支持入口是客服邮箱。未找到该集可导出独立文件的功能、创作者入口或授权链接，也未能证实 App 内离线功能。历史播放证据只表明可以观看；即使有 App 内离线，也须另确认能否导出独立文件。本次未重新请求该集的清单、分段、密钥或许可证，未联系内容方；TaskSpace 已释放。

最低所需材料是权利方提供的第 1 集原文件（如 MP4）、该集官方文件下载入口，或明确允许导出这集的 HTTPS 媒体清单及对应授权材料。若后者是标准 AES-128，还需允许用于导出的密钥交付方式与完整性参考；网站播放凭据不在此列。公开客服邮箱为 `support@pineshorts.com`。

用上一节同一自有 6 秒样片的三段原始 TS（媒体序号 308–310）重新生成临时 HLS AES-128 密文，两种工具读取了同一组三段。本机夹具仅在回环监听，清单引用夹具自己控制的密钥入口；工具未发送 Cookie，密钥未随证据留存。这次验证的是单路 H.264/AAC 已复用进 TS 的完整点播。

| 工具 | 实测表现 | 适用条件 |
| --- | --- | --- |
| [FFmpeg 8.1.2](https://ffmpeg.org/ffmpeg-formats.html#hls-2) | `-c copy` 保存 MPEG-TS，不转码。中间段 404 时，带 `-xerror` 退出 183，但直接输出留下 61,476 字节的残片。错密钥时退出 183，无输出。 | 权利方的专用导出清单允许工具访问其中的密钥 URI。发布前先暂存并做完整性核对。 |
| [yt-dlp 2026.07.04](https://github.com/yt-dlp/yt-dlp#download-options) | 本机缺少 `pycryptodomex`，AES-128 实际委托 FFmpeg，成功文件与直接调用 FFmpeg 逐字节相同。即使设置 `--abort-on-unavailable-fragments`，中间段 404 时仍退出 0；残片时长 6.021333 秒、严格解码也通过，却只有 96 帧视频、189 帧音频，时间线缺约 2 秒。错密钥退出 1、无输出。 | 该开关在本机委托路径不具备完整性保证；未验证安装额外依赖后的原生 AES-128 下载路径。 |
| [N_m3u8DL-RE](https://github.com/nilaoda/N_m3u8DL-RE) | 此阶段仅核对官方文档中的本地密钥文件参数 `--custom-hls-key`，随后另行复验。 | 见下节的独立密钥实测和暂存脚本。 |

[暂存版 FFmpeg 脚本](../../artifacts/video-downloader/opensource-aes128-kjWzKw/save-authorized-hls.sh)使用 FFmpeg 保存 TS，以可信参考文件生成的两条解码 SHA-256 检查音画内容，再创建最终文件。缺段、错密钥、文件可解码但参考指纹不符三种运行均未留下最终文件或暂存目录。输出目录需已存在且支持硬链接，脚本不会覆盖同名文件。开放给保存工具的密钥 URI 必须由自有源或授权方提供。只收到独立本地密钥时，优先使用上节的现有 Node 导出入口；所需的授权单将清单和各段密文、明文摘要绑定，支持到期和撤销复查。若内容方直接提供原文件，使用官方文件入口即可。

在仓库根目录运行；需要 Bash、FFmpeg、Node.js 和 shasum。先对自有原文件或内容方的可信参考文件运行第一条命令，分别取 `0,v` 和 `1,a` 后的 SHA-256，作为第二条命令的两个参数。参考摘要不能用本次下载的文件自己生成。

```sh
ffmpeg -nostdin -v error -xerror -i "$trusted_reference_file" -map 0:v:0 -map 0:a:0 -f streamhash -hash sha256 -
bash artifacts/video-downloader/opensource-aes128-kjWzKw/save-authorized-hls.sh \
  "$owner_export_m3u8" "$destination_ts" "$video_sha256" "$audio_sha256"
```

[实测样片 TS](../../artifacts/video-downloader/opensource-aes128-kjWzKw/run-LfYKlb/staged-ffmpeg-ok.ts)为 **191,948 字节 / 6.021333 秒**，SHA-256 `d3ee58f3747b80b70e49cc3fc9ebebea5f1afbb49e3da55f08d60804ea01b467`。FFprobe 8.1.2 读出 MPEG-TS、H.264 160×96/24 fps 共 144 帧、AAC 48 kHz 单声道共 283 帧；逐帧时间戳无缺口。FFmpeg 8.1.2 严格解码双轨退出 0、无错误输出；两条解码摘要与原样片一致。由于重新封装，TS 文件本身与未重新封装的 173,712 字节 Node 输出摘要不同。

[原始验证回执](../../artifacts/video-downloader/opensource-aes128-kjWzKw/run-LfYKlb/evidence.json)包含实际命令、HTTP 请求路径、工具日志、文件大小和摘要、ffprobe、解码与时间戳结果。[本机复验脚本](../../artifacts/video-downloader/opensource-aes128-kjWzKw/verify-owned-fixture.mjs)只读取自有夹具，用过即关闭临时 HTTP 服务。可从仓库根目录运行：

```sh
node artifacts/video-downloader/opensource-aes128-kjWzKw/verify-owned-fixture.mjs \
  artifacts/video-downloader/owned-aes128-export-oF1j5u/aes128-export-ybdUgJ
```

这次没有改变 OpenDesk 产品源码、工具包或固定 Host；已有侧栏的授权 AES-128 保存仍未验证。

## 2026-11-28 续测：独立密钥与浏览器插件候选

PineShorts 第 1 集仍未保存，未使用该站点的会话或播放链。下面只验证同一自有三段 TS 样片：用一次性 AES-128 密钥重新加密，回环服务只提供清单和密文，清单里的密钥 URL 不提供密钥。工具从独立的 16 字节本地文件读取密钥；请求记录没有密钥 URL 请求或 Cookie。临时密钥和分片目录在复验后清理。

使用 [N_m3u8DL-RE v0.6.0-beta 官方发布](https://github.com/nilaoda/N_m3u8DL-RE/releases/tag/v0.6.0-beta)的 macOS arm64 文件；归档的 SHA-256 与 GitHub 相同：`ca181b7e8976564766c34e3cefe48fff409f58289ca970ade062668c01c53918`。可执行文件版本为 `0.6.0+df70f0b3da0c630bd413bf617e758051f6b64757`，仅解压到本次验证目录，未安装到系统。单路音画已复用的 MPEG-TS 点播可用 `--binary-merge true` 按原分片字节合并，无转码、无重新封装。

| 自有夹具场景 | 下载器（终端） | 暂存脚本 |
| --- | --- | --- |
| 3 段、正确独立密钥 | 退出 0，生成原字节 TS | 退出 0，目标目录只有成片 |
| 中间段 404 | 报分片校验失败（预期 3、实际 2）和 Failed，但退出 0；无成片，有两个临时 TS 分片 | 退出 1，目标目录为空 |
| 错密钥 | 报 AES padding 错误，退出 1；无成片，有临时密文分片 | 退出 1，目标目录为空 |
| 完整下载但与可信摘要不符 | 可生成成片 | 退出 1，目标目录为空 |

首次尝试通过管道捕获输出时，下载器在成功合并之后还触发了 Spectre.Console 进度异常，退出 1 并留下成片；因此暂存脚本要求终端。终端实测只在工具退出成功、存在非空 TS、字节 SHA-256 与可信参考一致且 FFmpeg 严格解码通过后交付。保存目录需已存在且支持硬链接；不会覆盖已有文件。这里的 SHA-256 应来自自有的源分片按序拼接结果或权利方提供的同一字节序列，不能用本次下载结果生成。若权利方允许工具访问清单声明的密钥 URL，上一节的 FFmpeg 脚本也已实测，可改用可信参考的音视频解码摘要。已有授权单和密文/明文分片摘要时，可以用上文的 Node 导出器复查到期和撤销。

终端中在仓库根目录运行，需要 Bash、Node.js、shasum 和 FFmpeg。`$owner_export_m3u8` 为内容方允许导出的单路音画复用 TS 媒体清单；`$owner_key_file` 为独立交付的 16 字节 AES-128 密钥文件。

```sh
bash artifacts/video-downloader/n-m3u8dl-re-owned-XkRBeV/save-authorized-ts.sh \
  artifacts/video-downloader/n-m3u8dl-re-owned-XkRBeV/N_m3u8DL-RE \
  "$owner_export_m3u8" "$owner_key_file" "$destination_ts" "$trusted_ts_sha256"
```

[样片成片](../../artifacts/video-downloader/n-m3u8dl-re-owned-XkRBeV/run-884uJ8/staged-ok/owned.ts)为 **173,712 字节 / 6.021333 秒**，SHA-256 `b83e9f0dc7ad9b2d473f9ac5268fecf35e393e5cc3f9277c580484c642d89ade`，与原样片逐字节相同。FFprobe 8.1.2 读出 MPEG-TS、H.264 160×96/24 fps 共 144 帧、AAC 48 kHz 单声道共 283 帧；两轨逐帧均无时间戳缺口。FFmpeg 8.1.2 严格全程解码退出 0，音视频解码摘要均和源一致。[原始回执](../../artifacts/video-downloader/n-m3u8dl-re-owned-XkRBeV/run-884uJ8/evidence.json)含命令、各请求及完整结果。[复验脚本](../../artifacts/video-downloader/n-m3u8dl-re-owned-XkRBeV/verify-independent-key.mjs)另需 Python 3 创建测试伪终端：

```sh
node artifacts/video-downloader/n-m3u8dl-re-owned-XkRBeV/verify-independent-key.mjs \
  artifacts/video-downloader/n-m3u8dl-re-owned-XkRBeV/N_m3u8DL-RE \
  artifacts/video-downloader/owned-aes128-export-oF1j5u/aes128-export-ybdUgJ
```

图形界面候选是开源 [HLS Downloader（puemos）](https://github.com/puemos/hls-downloader)。上游说明使用 FFmpeg.wasm 在本地合并，并列出 AES-128 TS/fMP4 的浏览器测试。本轮未安装插件，未验证其独立密钥输入或 PineShorts 兼容性；没有改 OpenDesk 产品或重新验收侧栏。

## 2026-11-28 续测：PineShorts 清单拒绝与正常视频下载

用 ego 打开用户给的第 1 集，播放器显示 152.57 秒，页面未找到提供文件的下载入口。网页播放上下文读取到完整 HLS VOD 清单，本次为 77 段，声明使用 AES-128。按扩展现有方式请求同一清单（省略 Cookie、不带 Referer、不跟随重定向）收到 HTTP 403；本机 FFmpeg 的直连也收到 HTTP 403。没有保存该集，也没有提取密钥或复制会话凭据。用户转述站点允许本地离线观看，实际保存仍需要可访问的官方文件或导出链接。

0.5.4 将 HLS 请求的 HTTP 401/403 单独标记为站点拒绝。以工具包界面和固定 Host 源码在 ego 回环夹具验证：清单 403 仅请求一次，不显示下载按钮，也不提交保存；普通 MP4 和未加密 HLS 均由浏览器实际落盘。MP4 为 1,491 字节、1.000 秒，HLS TS 为 7,332 字节、1.023 秒；两份文件与源逐字节一致，并通过 FFmpeg 全程解码。[ego 适配层回执](../../artifacts/video-downloader/access-denial-0.5.4/ego-evidence.json)。

随后在 Chrome for Testing 155.0.8059.39 的隔离配置中启动真实 OpenDesk 开发版（`dist/development`），从「扩展 → 审阅并安装 → 确认安装」安装 0.5.4 并打开真实侧栏。它将授权 MP4 样片保存到本机，界面显示「Chrome 下载完成」，Chrome 下载记录为 `complete`；文件为 1,491 字节，与源逐字节相同，FFprobe 确认 H.264 与 1.000 秒，FFmpeg 全程解码退出 0。[文件核验](../../artifacts/video-downloader/r1/verified-native-054-http403/file-verification.json)。

另一页使用公开 HTTP 测试服务的固定 403 端点。Chrome 确认站点权限存在，并在 OpenDesk 侧栏网络事件中捕获实际 HTTP 403；界面显示「网站拒绝了下载请求。请使用网站提供的下载入口，或向内容方获取下载链接。」页面没有可点击的下载按钮，也没有新增文件或下载记录。[拒绝截图](../../artifacts/video-downloader/r1/verified-native-054-http403/native-0.5.4-denial.png)和[浏览器原始事件](../../artifacts/video-downloader/r1/verified-native-054-http403/events.jsonl)。这是隔离配置的实际浏览器结果，日常 Chrome 配置未安装新版。

指定影片的验收仍待完成：必须通过 PineShorts 提供或明确允许的下载入口保存 D6SFJQTTB 第 1 集；本地文件须经 FFprobe 确认时长约 152.57 秒以及实际视频、音频轨，再以 FFmpeg 严格模式完整解码两轨。播放器时长和扩展的样片均不构成该集的本地文件证据。

系统 Chrome 实查：播放页显示第 1 集（`EFAF9TCWC`）、总时长 2:32。普通模式和网页全屏模式下，在播放画面上右键均只出现网页「存储为…」，没有「将视频另存为…」；「分享」打开系统分享菜单，没有文件导出。离线许可句子出现在系统 Chrome 的条款页中，但未能与站点原始响应核对；同一条款页第 4 节也明确限制录制受保护内容。本次未录屏、未保存影片。

## 2026-11-28 续测：HLS fMP4 字节范围

同一份自制 HTTPS 点播样片含一个固定初始化段和三个音画复用的 fMP4 分片，全部位于同一个 MP4 资源中。Chrome for Testing 156.0.8078.4 的两个独立配置均实际播放该样片，再通过「扩展 → 导入扩展 → 确认安装」安装同一个 0.5.4 工具包，打开真实侧栏并点击「检测当前网页」。

- **修前**：[原生侧栏事件](../../artifacts/video-downloader/r1/owned-range-before-import/events.jsonl)显示 HLS 已发现，但提示「清单结构暂不支持下载」，没有保存文件。该次使用日常输出的旧开发 revision `42356f9b84f1…`，固定 Host SHA-256 为 `7783609b77e9…`。
- **修后**：选中显示「自动合并分段，保存为 MP4」的 HLS 条目。初始化段和三个分片各返回 HTTP 206；保存前依清单顺序拼接。侧栏显示「Chrome 下载完成」，Chrome 记录为 `complete`、`exists: true`。[浏览器与解码回执](../../artifacts/video-downloader/r1/owned-range-after-isolated/events.jsonl)及[成片](../../artifacts/video-downloader/r1/owned-range-after-isolated/saved/Owned%20HLS%20Range%20VOD-2.mp4)。
- **文件**：161,276 字节，与源 MP4 逐字节相同，SHA-256 为 `e743cb8fb2d6d7eb3dd55185d41e8d0d8bc59bbe9bd56494071f0b562b8c09b0`。FFprobe 报容器 6.042399 秒，H.264 160×96、24 fps、144 帧，AAC LC 48 kHz 单声道、283 帧；两轨时长各约 6.021 秒。FFmpeg 严格解码两轨退出 0。

修后用旧开发输出的隔离副本，载入原 watcher 刚编译的固定 Host；侧栏读回 Host SHA-256 `040cea1986b94072d24e47d708e88c91a0c5f7f4daf551655f3cd09df2ec9d94`。该副本没有开发服务连接标记；核对时日常 `dist/development` 仍为旧 revision。未更换日常浏览器的安装或加载路径。[隔离构建记录](../../artifacts/video-downloader/r1/owned-range-candidate.json)。

定向检查覆盖范围解析、拒绝错误范围响应、站点权限、取消、授权导出及固定源码来源，80 项通过，1 项可选留存样片检查跳过。本次覆盖非加密且使用固定初始化段的 fMP4；未验证初始化段切换、独立音轨或加密下载。没有取得 PineShorts `E8HGJGHCK` 的官方或明确授权导出入口，也没有保存该集。

## 2026-11-28 续测：PineShorts DSQQ19PAG / E5KMCWVSV

在 ego(lite) 打开《寄宿媽媽閨蜜家》第 1 集。页面曾正常播放，进度到 0:36；之后站点显示「解鎖即可繼續觀看」并列出 VIP 与金币选项。播放页未发现下载或导出入口。测试停在该站点提示，未运行侧栏媒体检测，未发起下载，无文件可供解码；本集的清单格式、加密与 HTTP 状态均未验证。此结果与上面的自有样片及其他剧集分开。日常 `dist/development` 此时仍为旧 revision `42356f9b84f1…`，没有验证新版 Host 在日常浏览器中运行。
