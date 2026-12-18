# OpenDesk 应用市场网页直装

**43136 提供标准生产市场。** Markdown 工作台当前正式应用包为 **1.0.8**。已加载支持网页安装的标准 GrayDove 后，打开固定链接即可发起快装。首次使用请先在同一浏览器个人资料中启用 GrayDove 并允许其访问市场。已装过同一发行时，可从网页打开原工作台。 [1.0.8 快装链接][quick-install]

GrayDove **2.0.14** 是已和 43136 生产入口核对的本地标准生产候选。浏览器若未检测到接收端，请核对当前资料中启用的 GrayDove 版本及站点访问权限。普通详情页可以发起侧边栏安装审阅，连接失败时也可以下载固定版本 JSON 手动导入。 [普通详情页][detail] · [安装帮助][install-help]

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
- **生产**使用 `OPENDESK_MARKET_BUILD_MODE=production` 构建静态站点，浏览器端使用标准生产扩展。43136 是当前生产站点的网络地址。

保留上一份完整站点快照作为生产重建输入，以继承历史固定版本及下载。

```bash
out=$(mktemp -d)
cp -R "$approved_site" "$out/site"
OPENDESK_MARKET_BUILD_MODE=production OPENDESK_MARKET_SITE_OUTPUT="$out/site" npm run build:market-site
```

部署后用 `npm run verify:market-entry -- production "$fixed_release_url" "$extension_dir"` 对读实际网页和生产扩展目录。43136 的 LaunchAgent 调用 `scripts/serve-market-site.mjs --snapshot` 提供已构建的生产快照。 [生产发版检查表](../release/greydove/RELEASE-CHECKLIST.zh-CN.md#网页安装入口交付)

旧配套快照及原生回执留作历史记录。 [旧版 43136 验收](../framework/workstreams/market-lan-recovery-01a2839e.md)
