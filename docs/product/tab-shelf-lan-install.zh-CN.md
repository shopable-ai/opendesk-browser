# 在局域网安装 TabDepot v1.0.8

将电脑接入同一局域网，用桌面 Chrome Canary 打开 [TabDepot v1.0.8 固定页](http://192.168.28.244:43135/apps/opendesk/tab-shelf/versions/1.0.8/)。TabDepot 的应用 ID 是 `tab-shelf`，安装后从 GrayDove 侧栏的「扩展」列表打开。当前 43135 是临时验收入口，预计于北京时间 2026-12-15 00:42 停止。如页面已关闭，请继续使用随本说明交付、经摘要核对的 JSON 导入，或由维护者重新开放已验证的快照。

## 已装 Chrome Web Store 版 GrayDove

Mac24Dev 的 Canary 161.0.8217.0 装有 GrayDove 2.0.11，扩展 ID 为 `nclbdhaenlgemeljnnieohoaneebplod`。这版没有启用市场网页消息入口。点击「安装到浏览器」返回 `E_NO_RECEIVER`，发生在网页向扩展交接时，尚未进入固定包下载、侧栏审阅和安装。当前商店同条目更新查询返回 `noupdate`。

1. 在固定页点「下载此版本应用包」，也可使用维护者单独提供的同一份 JSON。文件为 2,822 字节。用终端运行 `shasum -a 256 文件路径`，与维护者通过独立可信渠道提供的摘要比较。此次已核对的 SHA-256 为 `10dd562a528153dd14910711628b229f22ebe63ad84b4009a92f1801ed9e5862`。Mac24Dev 的 `~/Downloads/tab-depot-1.0.8.opendesk-tool.json` 是同一份文件。 [下载固定版本应用包](http://192.168.28.244:43135/releases/opendesk/tab-shelf/1.0.8/package.opendesk-tool.json)
2. 在浏览器工具栏打开 **GrayDove**，进入「扩展 → 更多 → 导入扩展…」，在文件选择器中选刚核对的 `.opendesk-tool.json`。
3. 在 GrayDove 侧栏核对 **TabDepot v1.0.8** 和标签页收纳能力 `tabs.shelf`，再点「确认安装」。回「扩展」列表打开 TabDepot。若打算验收，建议在这次专用测试资料中先取消一次确认列表无新增，再重开导入，确认安装并重启 Canary 读回版本。

本轮已核对商店扩展及下载文件，2.0.11 的人工文件选择、审阅、安装和重启读回等待操作者完成。如果导入菜单缺失、报告不兼容或审阅内容有出入，请记下 GrayDove 版本和实际提示，再使用下方配套路径。

## 用配套 GrayDove 从网页发起审阅

1. 下载 [43135 的 TabDepot 配套 ZIP](http://192.168.28.244:43135/downloads/GrayDove-TabDepot-LAN-43135.zip)，核对维护者提供的 SHA-256 `3e5390fd8f16eb7385c1c6ed0808860fa1cf167685c4795f831a131427937d78`，再解压。ZIP 内有 `extension` 文件夹。
2. 在独立 Canary 测试资料打开 `chrome://extensions`，开启「开发者模式」，选择「加载已解压的扩展程序」，选中含 `manifest.json` 的 `extension` 文件夹。核对 GrayDove 2.0.10、已启用、ID 为 `gakeomoobkknhdoidflopfipgkplbkcf`。该 ID 由配套包的 Manifest 公钥固定。
3. 在同一测试资料打开 [原 43135 固定页](http://192.168.28.244:43135/apps/opendesk/tab-shelf/versions/1.0.8/)，点「安装到浏览器」。在 GrayDove 侧栏核对 TabDepot v1.0.8、高级信息中的完整来源 `http://192.168.28.244:43135`、摘要和 `tabs.shelf`，再点「确认安装」。随后在侧栏「扩展」中打开 TabDepot。

若页面提示找不到接收扩展，检查当前 Canary 资料、扩展 ID 与启用状态。若提示来源不符，恢复精确的协议、IP、端口和固定页。如果网络地址已改变，请向维护者获取与新地址配套的站点、包和摘要。旧的 43135 ZIP 依赖当时的解压目录生成 ID。43136 是 Markdown 工作台的入口。

维护者负责提供可从局域网访问的固定页和配套 ZIP，并独立分发两个摘要。若迁移 43135，持有旧端口的维护者可提供原路径迁移页，列出新固定地址、匹配的配套 ZIP 和同一发行摘要。端口关闭时，浏览器只能显示连接错误，既有用户需要通过维护者发布的说明获得新链接。

[逐项验收与社区配对目标](../framework/workstreams/tab-shelf-lan-acceptance-20261214.md)
