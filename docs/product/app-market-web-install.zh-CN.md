# OpenDesk 应用市场网页直装

**公开应用市场通过 HTTPS 提供网页安装。** Markdown 工作台当前固定发行是 **1.0.8**。在同一浏览器个人资料启用支持网页安装的标准 GrayDove，并允许扩展访问市场后，打开固定链接即可发起快装。已装过同一发行时，可从网页打开原工作台。

EGO `prod` 实际安装的商店版 GrayDove **2.0.14** 关闭了网页安装。此前通过的 2.0.14 解包候选启用了该功能，两份制品的版本号相同。商店版需要通过原商品更新到启用了网页安装的生产包。更新前可下载固定版本 JSON，在 GrayDove 侧边栏手动导入。

本机 `43136` 提供局域网验收入口。正式 HTTPS 地址和线上复测结果在部署后登记。 [1.0.8 局域网快装][quick-install] · [普通详情页][detail] · [安装帮助][install-help]

[quick-install]: http://192.168.28.244:43136/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1
[detail]: http://192.168.28.244:43136/apps/opendesk/markdown-workbench/versions/1.0.8/
[install-help]: http://192.168.28.244:43136/how-to-install/

## 查看页面 Meta

查看源代码，在 `<head>` 中可以找到以下声明。

```html
<meta name="opendesk" content="opendesk.market.intent.v1">
```

在开发者工具「元素」面板展开 `<head>`。启用的 GrayDove 会回填 `<meta name="opendesk-id">`，其 `content` 为当前扩展的真实 ID。自动安装还会核对内置发行的应用、固定版本和摘要。其他发行通过侧边栏审阅。 [发现与交接源码](../../src/market-site/client.js)

## 开发与生产

从 OpenDesk Browser 主仓库的 `main` 维护代码。市场页面位于 `src/market-site/`，Markdown 工作台正式源码位于 `projects/markdown-workbench/`。 [市场页面](../../src/market-site/) · [Markdown 工作台](../../projects/markdown-workbench/)

- **开发**使用 `npm run dev:market`，默认监听 `http://127.0.0.1:43132`，与 `dist/development` 一起验证。
- **生产**使用标准生产扩展和 HTTPS 静态站点。用 `OPENDESK_MARKET_SITE_ORIGIN` 指定实际公开地址，生成站点通道、canonical 和站点地图。扩展在当前网页发现接收端，生产包可以配对不同部署地址。

保留上一份完整站点快照作为生产重建输入，以继承历史固定版本及下载。

```bash
out=$(mktemp -d)
cp -R "$approved_site" "$out/site"
OPENDESK_MARKET_BUILD_MODE=production OPENDESK_MARKET_SITE_ORIGIN="$public_https_origin" \
  OPENDESK_MARKET_SITE_OUTPUT="$out/site" npm run build:market-site
```

部署后用 `npm run verify:market-entry -- production "$fixed_release_url" "$extension_dir"` 对读实际 HTTPS 网页和生产扩展目录。候选阶段使用最终 ZIP 的解包目录，商店更新后使用 EGO `prod` 实际加载的商店扩展目录，再检查网页与侧栏。 [生产发版检查表](../release/greydove/RELEASE-CHECKLIST.zh-CN.md#网页安装入口交付)

## 本机和局域网使用

局域网市场提供[连播助手](http://192.168.28.244:43136/apps/opendesk/video-auto-skip/)。这个项目单独上架，不预装。首次构建或更新连播助手时，给原市场构建命令传入 `OPENDESK_MARKET_PROJECTS='["projects/video-auto-skip"]'`。更新时同时沿用完整的上一版站点快照，保留已核验的固定版本和历史下载。仅复用旧快照会沿用旧包。

首页、分类和搜索结果都不显示「允许用户脚本」提示或帮助链接。点击应用名称进入详情，只有需要用户脚本的应用才在安装区提供这条帮助。更新后，在用户实际访问的地址刷新首页，分别用桌面和窄屏检查全部分类、搜索与清空搜索。搜索「连播助手」和「联播助手」应指向同一应用，详情里的帮助链接应定位到安装帮助的对应段落。

连播助手等带动态网页脚本的应用需要在侧边栏审阅。若 Chrome 未开启「允许用户脚本」，点「打开扩展设置」，在当前 GrayDove 详情中手动开启，再回原侧栏点「重新检测」。这个开关对整个扩展生效，网站访问仍按原流程单独核对。也可先完成安装，稍后点「检查网页功能」。若已关闭审阅，在「扩展 → 更多 → 网页功能帮助」继续。确认脚本已注册后，保存内容并刷新已打开的播放页。

连播助手从 1.3.0 起支持已授权网站上可直接识别的 HTML5 点播视频。普通网页按当前视频保存设置。「自动下一集」默认关闭，开启后仅在播完且有唯一明确的同源下一集链接时尝试跳转。iYF 仍由网站切集。详见[跨站播放说明](../../projects/video-auto-skip/README.zh-CN.md#130-跨站播放)。

安装帮助中的「打开 GrayDove 扩展设置」会在新标签页打开当前连接扩展的详情，保留原指南和位置，不改变开关。只有唯一接收者明确支持该操作时才显示链接；旧版本显示对应扩展的完整地址，需复制到浏览器地址栏打开。商店版 2.0.16 尚无这项网页操作，需随扩展更新加入；仅更新网页不能使旧版支持一键打开。未连接或检测到多份 GrayDove 时，页面提示先恢复连接或只启用一份，不猜测目标。

同一份生产站点快照可以在不同地址和端口运行。在本机打开回环地址，在局域网其他电脑打开服务电脑的内网地址。每台访问电脑的桌面 Chrome 资料都需要启用支持网页安装的 GrayDove。

```bash
# 本机访问
node scripts/serve-market-site.mjs --snapshot "$site_dir" --listen http://127.0.0.1:8080

# 局域网访问。把地址替换为运行服务的电脑的内网 IP
node scripts/serve-market-site.mjs --snapshot "$site_dir" --listen http://192.168.28.244:9000
```

端口可使用当前机器上可用且浏览器允许的端口。省略端口表示 HTTP 80。IPv6 地址使用 `http://[::1]:8080` 或可达的 ULA 地址。在对应地址后加 `/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1` 验收。公网入口继续使用 HTTPS。

旧配套快照及原生回执留作历史记录。 [旧版 43136 验收](../framework/workstreams/market-lan-recovery-01a2839e.md)
