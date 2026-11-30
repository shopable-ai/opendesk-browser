# 视频会员 · Video SVIP R0.4A（GitHub 源码候选）

> 当前源码同源包为 **0.3.4**。本轮真实侧栏仍为 **0.3.2**，自有样片及缩放按下述预览路径验证。

## 0.3.4 本地核心验证（2026-12-01）

- 「原站观看」使用可键盘聚焦的按钮。现有可信侧栏在打开前重核用户点击、安装、活动文档、识别版本和网站权限，目的地取自新读取的官方视频地址。应用包能力列表保持原有三项。使用此按钮需要含对应固定宿主和 Bridge 的开发构建。
- Chrome 专用测试 Profile 的 0.3.2 在未登录 B 站页识别《凡人修仙传》第 196 集，站内选集后更新至第 197 集。当时沙箱里的原站链接未开出标签页。开发服务已连接，固定宿主产物仍是旧版；0.3.4 的真实安装和开页尚未验证。
- 同源预览验证了同 URL 换片、迟到识别、撤权、停止和主动恢复。本机日期在旧安装态已有保存、关开读回和删除记录，本轮预览验证了保存失败保留草稿。自有样片有视频帧和时间前进，主样片 404 只回退一次。切页后暂停并卸载源，迟到回调没有改动新页面。
- 本轮验证覆盖 320、360、520 px 及实际 Chrome 200% 缩放。键盘走查两页签、原站按钮、复制、停止、重新识别和保存。截图及浏览器读回位于本机 `artifacts/sidebar-tools/video-svip/r034-evidence/`。
- [0.3.4 安装包](video-svip.opendesk-tool.json) 已从候选晋升并通过 `--check-project`，46,459 字节，SHA-256 `b8e9ba652e40719b84a60d7b51720da9c40d5c27e9083976ceae45844836a7fc`。

## 0.3.3 等待活动文档

网页尚未确认时，侧栏显示「等待当前网页加载」，并清除旧的打开和复制入口；确认新文档后恢复。定向 Node 回归通过。[video-svip.opendesk-tool.json](video-svip.opendesk-tool.json) 已晋升并通过 `--check-project`，42,520 字节，SHA-256 `9f5cb7a9bdc9960b266a837cc80825469005c779b3dc00b2e6f402c5db419feb`。新包也同步了已在 `main` 的 HTML、CSS 和来源逻辑，权限不变；未安装到 Chrome 或验证本版播放行为。

## 当前可执行的功能增量（不是设计稿）

- `src/main.js` 中新增来源注册表（稳定 ID、重复拒绝、UNKNOWN）、准入排序及限次回退协调器。来源类型：官方入口 / 授权自有媒体 / 仅渠道信息 / 不可用；官方链接可打开 **不等于** 用户有权益或视频已播放。
- 原有可信 Host 的 `videoSVIP.inspect/watch/stop`、SPA 失效、原站分享链接、`memberships` + `ifMatch` 完整保留；不新增 Host、Runtime 或视频站点权限。
- `src/index.html` 与 `preview/index.html` 共享精确一致的产品主结构，复用相同 `src/main.js` / `src/style.css`。观看区显示推荐来源、理由、候选切换、状态和独立自有视频元素读回。
- **仅预览/开发场景**通过固定 `demoMode` 和预览路径双重门控接入 `projects/video-downloader/tests/fixtures/tiny.mp4`（合法自生成 1 秒 MP4）及故意不存在的失败 URL；验证媒体错误、视频帧和 `currentTime` 增长。正式平台界面只有原站链接，不接入 VIP 解析线路。
- 自有播放器限定单实例、用户点击启动、等待有界、明确失败最多一次回退；未知/被浏览器手势拒绝不会自动连环重试。Stop、SPA、关闭取消旧操作；不影响原站视频。
- Node 回归文件：`tests/environment/video-svip-source-r04a.test.mjs`；真实 Chrome 自动点击测试：`tests/browser/video-svip-r04a.mjs`（独立可选命令，需要 Chromium + 已安装的 npm 依赖）。GitHub Actions 验证配置：`.github/workflows/video-svip-r04a.yml`。**是否真正 PASS 必须依据 CI/浏览器日志，不能依据源码存在判断。**

## 最短 Demo 操作

从仓库根目录使用 HTTP 服务加载 `projects/video-svip/preview/index.html`（或在允许本地资源访问的开发环境打开）。选择左侧「R0.4A · 授权播放」的「真实媒体播放」→ 点击右侧「播放授权测试媒体」。真实浏览器应读取自制视频的 `loadeddata / playing / timeupdate` 等事件，并要求帧与时间变化后才写 `PLAYING_VERIFIED`。选择「失败 → 备用媒体」可触发真实资源错误；若备用的自动播放被浏览器要求新用户手势，应手动点选来源 B，**不得把被拒绝视作成功**。

`tiny.mp4` 只有 1 秒，**绝不报告连续 15 秒播放成功**。预览里的腾讯、B 站等识别场景仍是模拟 Host 数据，不能替代实际网站的 Chrome 验收。全部证据及未测试等级见 `R0.4A-EVIDENCE.zh-CN.md`。

---

## R0.3.2 基线（dev 核心流程已验证，保留原记录）

正式展示名称：**视频会员**；品牌副名称：**SVIP**（仅品牌识别，不代表已提供超高级会员权益）。

正式产品源码：projects/video-svip/。独立 Side Panel 应用，复用 OpenDesk Host 与 Storage；官方目录采用 optional 安装。

## 原始目标
用户进入视频网站 → 识别页面 → 优先原站播放 → 遇到故障时提供明确恢复指引 → 后续在获得内容/渠道授权后接入稳定备援来源 → 管理合法会员权益/家庭席位 → 提供经授权的会员推广入口。

参考：https://github.com/88lin/video_vip 。只借鉴 SPA 识别、异步请求取消、状态展示与线路故障处理思路，不移植原项目 GPL-3.0 代码、未经授权的 VIP 解析源或原播放器劫持行为。

## 6 环节，3 期实施
1. 页面识别：P0 站点/标题/URL；P1 剧集准确识别。
2. 观看：P0 原站官方入口与影片链接分享；P1 页内播放诊断。
3. 异常恢复：P0 用户指引；P1 带独立验证的故障判断。
4. 备用线路：P2 仅接入合法授权内容，超时重试、健康度与断路器。
5. 会员：P0 本机手工登记有效期；P2 平台允许的 OAuth/API 或家庭席位邀请，不交换账号密码/Cookie。
6. 交易：P2 签约后的官方折扣、透明分销披露及商业指标，不预先开放虚假支付。

R0.3 在现有 currentPage.read、storage.local 基础上增加固定只读 `page.videoContext`，只允许经批准的官方 Video SVIP 与同一活动 Document 使用。无需改 SW/Runtime，也不修改网站播放器；不绕过 DRM/会员付费限制。

## 交互
观看/会员两个标签，优先展示活动页面影片、当前集数、状态、识别依据、原站观看、重新识别和 Stop。`preview/index.html` 加载同一份 `src/main.js` 和 `src/style.css`，模拟同 URL 换片、只有总集数、非视频页、权限错误及本机会员记录。预览数据并非真实播放证明。

## 数据和限制
只读取已授权活动网页的有限 DOM 标题、选中集数、页面版本与 URL；用户主动点击分享才复制脱敏链接；本机会员数据仅包含平台 id 与自填到期日期，使用 etag + ifMatch 防并发覆盖，不保存 Cookie、凭据、令牌、视频流 URL 或支付信息。
未经提供商许可，不销售他人会员权益、不代理共享个人账户、不使用未授权的盗播线路。

## 当前开发状态（2026-10-30）

在原 `dist/development`、已连接的 `npm run dev` 和独立 `Video SVIP R031 Accept` Profile 中，已通过官方安装链从 0.3.1 升级至 0.3.2，权限范围未变化、旧会员记录保留。真实操作证据见 [dev 记录](evidence/r032-dev-core-20261030.json)；[旧生产候选记录](evidence/r031-real-sites-20261030.json)独立保留，不作为本次 production 验收。

- 腾讯原指定页面读回「仙逆 / 第164集」，标题与集数可信度均为 high；B 站原番剧页面读回「凡人修仙传 / 第196、197集」，真实选集自动更新。
- Stop 后选集不会恢复监听，明确点击重新识别才恢复；网站权限撤回后旧结果清空并显示权限不足，恢复原权限后手动识别成功。撤权操作在 0.3.1 dev 实测，0.3.2 只改会员草稿状态与固定版本，未重复该权限操作。
- 会员日期保存、关闭重开读回、删除已实测。0.3.2 修复保存成功后返回列表仍误报“未保存内容”；未知写入与保存期间新编辑继续保留草稿保护，不自动重放。
- 定向测试：`node --test tests/environment/video-svip.test.mjs tests/environment/video-svip-ui-r03.test.mjs projects/video-svip/tests/*.test.mjs`，41/41 PASS。正式 JSON 经原打包器候选、测试、晋升与 `--check-project` 同源核对。
- 日常继续使用已有 watcher；不要全量构建或替换 Chrome 加载目录。现有 watcher 未监听 `projects/` 的官方发行输入，本次通过触发原 Catalog 输入让其同步，并在无草稿/任务时刷新测试实例的旧资源缓存；未修改 watcher，后续独立修复。
- production、新海外站点、同 URL 换片与延迟旧响应的原生竞态、全 iframe、完整播放/付费权益均未作本轮正式验收；宽度和缩放专项 OUT_OF_SCOPE。播放诊断、备用线路、付费与好友席位仍 NOT_IMPLEMENTED / NOT_TESTED，不进入 R0.4。

## 命名与扩展商店搜索说明

- 扩展中心正式展示名称为「视频会员」，品牌副名称为「SVIP」。
- 正式 app id = video-svip（从旧实验 id video-pass 调整；老安装不能原地自动升级），用户搜索使用展示名及准确功能描述，不因改名而生成第二套目录或安装身份。
- 当前功能不是付费视频解锁工具，不应将「全网 SVIP 免费解锁」「去除会员限制」「百分百可用」作为搜索文案。
- 后续确实完成授权播放或会员合作服务后，才能在产品名称、页面及商店介绍中描述相应真实能力。

## R0.2 命名和演进决策（本版本）
- 唯一正式产品 ID：video-svip；用户看到的名称：视频会员；副品牌 Video SVIP。
- 源码已经重定位；禁止再创建 video-pass 的平行业务目录。
- 原参考脚本源码分析与可复用技术边界：REFERENCE-ANALYSIS.zh-CN.md。
- 差量功能顺序与验收：ROADMAP.zh-CN.md。
- 历史安装/本机数据保护：MIGRATION.zh-CN.md。
- 产品 ID 变化 **不是无损升级**：如已安装 video-pass，必须先检查和备份其 membership 记录，新产品的真正迁移当前仍为 NOT_IMPLEMENTED。
- R0.2 仅完成源码、名称与计划收敛，不声称已实现视频解析、首帧读取、授权备用源或好友共享。

## R0.3 增量与实测状态（不能把源码实现等同 Chrome 验收）

- `trusted/` 内新增固定 DOM inspect、SPA 事件 watch、官方 SHA/代际准入，Host 使用真实 DocumentId 绑定与二次读回；页面内容事件只触发重新检查。
- 五个国内平台 + YouTube + Netflix 为**待实站验证的适配配置**，本地 HTTP Fixture 单独使用 loopback 域名，不以国外站点猜测为 PASS。
- 有界 DOM 读取可输出 `recognized` / `needs-confirmation` / `unrecognized` / `unsupported` / `changing`；集数若无法确定只能是 `unknown`。
- 旧 `memberships` 数据结构、存储 key、条件写入保留；不会读取/搬移旧 `video-pass` 数据或继承旧授权。
- 本地验收步骤与证据等级请见 `R0.3-ACCEPTANCE.zh-CN.md`。本次只收尾 dev 核心流程；R0.3 的完整正式验收仍未完成。
