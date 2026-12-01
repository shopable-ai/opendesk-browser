# 扩展核心验收样本

这份清单供日常 AGo 持续开发环境复测。身份、版本、入口和站点权限以本轮实际安装和 UI 所见为准。执行及通过条件见 [扩展核心 UI 验收](extension-core-ui-smoke.zh-CN.md)。

| 样本 | 实际入口 | 观察结果 |
| --- | --- | --- |
| 视频倍速 · Sidebar App · `app:video-speed-controller`，上次实读 v1.2.4 | 「扩展 → 视频倍速 → 打开」 | 应用控件可操作。当前页同一个正在播放的 HTML5 视频实际从 1× 调到 1.5×，再恢复到 1×。应用回显与网页独立读回一致。 |
| 视频倍速 · 同一已安装 App 的管理详情 | 优先使用当前可见的可信管理入口。已知路线是本地开发市场的对应产品版本页 → 同窗侧栏「扩展 → 筛选和管理扩展 → 查找当前网页的应用 → 查看已安装应用」 | 管理详情首页有应用名、返回扩展列表和首页管理控件。关闭并重开原生侧栏后恢复该首页。 |
| AI 对话滚动导航 · Page 网页增强 · `page:opendesk.ai-scroll-navigation` | 「扩展 → AI 对话滚动导航 → 网站与权限」 | 同窗关开后恢复该 Page 的管理详情首页。复测时记录它在本轮是否可用。 |

视频倍速的唯一业务项目和权限说明见 [产品 README](../../../projects/video-speed-controller/README.zh-CN.md)。上次详情测试使用 `http://127.0.0.1:43132/apps/opendesk/video-speed-controller/versions/1.2.4/`。开跑前按实载环境重查，按需复用仓库的 `npm run dev:market`。页面应识别为与当前安装匹配的产品，发现卡应显示「已安装」。

## 视频倍速测试页

复用项目的 [真实 HTML5 视频测试页](../../../projects/video-speed-controller/evidence/fixture.mjs) 的 `/single` 路由。优先复用已确认的测试服务和运动测试媒体。本轮需要启动服务时，在仓库根目录执行以下命令，并先确认端口归属和空闲情况。

```sh
mkdir -p artifacts/video-speed-ui-smoke
ffmpeg -hide_banner -loglevel error -f lavfi -i testsrc2=size=640x360:rate=30 -t 90 -c:v libvpx-vp9 -b:v 250k -an -n artifacts/video-speed-ui-smoke/clock.webm
node projects/video-speed-controller/evidence/fixture.mjs artifacts/video-speed-ui-smoke/clock.webm 43233
```

在受测窗口打开 `http://127.0.0.1:43233/single`，点击「播放 primary」。观察「独立网页读回」里的视频 ID、`playbackRate`、`paused` 和推进的 `currentTime`。也可用支持的只读页面接口独立核对同一节点。「测量真实播放 2 秒」只在固定倍速、连续播放且未跨循环点时采样。测试页实现和历史命令见 [视频倍速原生测试记录](../../../projects/video-speed-controller/evidence/mac-chrome-r1.1.md)。

若当前浏览器对测试 origin 的访问状态使夹具无法使用，先记录可见原因，或改用已获访问且能独立读回同一播放器的受控 HTTP(S) 页面。应用预览页只用于查看界面。新增对照 App 时记录它的实际安装 ID、版本、可见入口和应产生的业务效果。
