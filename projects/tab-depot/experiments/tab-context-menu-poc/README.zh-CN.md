# TabShelf · 原生标签栏右键菜单 POC

**目的：** 用最小、独立的 Manifest V3 扩展，验证 Chrome 是否允许扩展把自定义菜单项添加到浏览器顶部标签栏的原生右键菜单，并读取右键所在窗口的多选标签页。

**状态：** `USER_CONFIRMED_CHROME_TAB_CONTEXT_MENU_VISIBLE / MULTI_SELECTION_NOT_TESTED / SIDE_PANEL_NOT_TESTED / EDGE_NOT_TESTED`

这不是 TabShelf 正式功能，也不保存、关闭、移动或分组任何真实标签页。

## 官方接口核对

依据 Chrome 官方文档：

- Chrome 150 起，`chrome.contextMenus` 支持 `contexts: ["tab"]`，菜单出现在浏览器标签栏的标签页右键菜单中。
- `contexts: ["action"]` 是扩展工具栏图标的右键菜单，不是标签栏菜单。
- `contexts: ["all"]` 明确不包含 `tab`；必须使用 `contexts: ["tab"]`。
- `contextMenus.onClicked` 的正式回调签名为 `(info, tab)`。`tab` 表示右键菜单发生位置的标签页；本 POC 不假设存在 `info.selectedTabs`、`tab.selectedTabs` 等未在 API 中声明的字段。
- 多选标签页 ID 通过正式的 `chrome.tabs.query({ windowId: tab.windowId, highlighted: true })` 读取。Chrome 更新说明提到多选标签页场景；本 POC 同时记录右键目标 Tab 和查询到的 highlighted 集合，避免依赖未声明的数组字段。
- `Tab.highlighted` 是当前 API 字段；旧 `selected` 字段已弃用。
- POC 只读取 `id / windowId / index / active / highlighted / pinned / groupId`，不读取 URL、标题或 favicon，因此不声明宽泛的 `tabs` 权限。
- `sidePanel.open({ windowId })` 也可在用户触发的 context-menu 点击事件中调用，但本 POC 故意不接入 Side Panel，以便先单独验证原生菜单注册和点击回调。

官方资料：

1. https://developer.chrome.com/docs/extensions/whats-new?hl=en
2. https://developer.chrome.com/docs/extensions/reference/api/contextMenus
3. https://developer.chrome.com/docs/extensions/reference/api/tabs
4. https://developer.chrome.com/docs/extensions/reference/api/sidePanel
5. https://developer.chrome.com/docs/extensions/reference/api/permissions
6. https://groups.google.com/a/chromium.org/g/chromium-extensions/c/RReE8dtY4Ok/m/hOQaYDNYAwAJ

注意：Chromium Extensions 团队的 2026-05-18 讨论明确指出，新的 `tab` context 不支持用 `documentUrlPatterns` 过滤文档；不要把网页匹配过滤字段误当成标签栏菜单的筛选条件。

## 权限与兼容性

- 最低版本：Chrome 150。
- 权限仅有 `contextMenus` 和 `storage`。
- 本 POC 是独立加载的测试扩展，不修改 OpenDesk Browser 的根 `manifest.json`。
- OpenDesk Browser 当前根 Manifest 最低 Chrome 版本为 138，且 `contextMenus` 是 optional permission。正式接入不能直接把整个产品最低版本提高到 150；应在用户明确启用该功能并授予 optional permission 后尝试注册 `tab` context，注册失败则保留侧栏/扩展图标入口。
- 可选权限必须从明确的用户手势中调用 `chrome.permissions.request({ permissions: ["contextMenus"] })`；用户拒绝时不注册菜单、不影响其他本地功能。
- 不使用未经本次运行环境验证的运行时枚举常量；按官方 ContextType 字符串传入 `"tab"`，并以 create callback / `runtime.lastError` 记录真实注册结果。

## 加载与验证

1. 解压 POC 文件夹。
2. 在 Chrome 150+ 打开 `chrome://extensions`。
3. 打开右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择本目录。
5. 打开多个普通网页标签页。
6. 按住 Ctrl（macOS 通常使用 Command）点击多个标签页，形成多选。
7. 在其中一个已选中的标签页上点击右键。
8. 选择「TabShelf POC · 测试标签栏右键菜单」。
9. POC 会打开结果页，展示右键目标 Tab 和同一窗口 `highlighted: true` 查询结果。
10. 再做对照：保持多个标签页被选中，改为右键一个未选中的标签页，观察浏览器是否改变选中集合。

也可以点击扩展工具栏图标打开结果页，查看菜单注册状态或最近一次结果。

## 通过标准

- `registration.supported === true`：浏览器成功接受 `contexts: ["tab"]` 菜单项注册。
- 右键普通标签页时，原生标签栏菜单中能看到 POC 菜单项。
- 点击后打开结果页，`clickedTab` 的 ID/index 对应右键目标标签页。
- 多选场景下，`highlightedTabs` 与浏览器当时实际保留的多选集合一致。
- 不发生标签页关闭、移动、分组或网页内容注入。

## 当前验证边界

已完成 JavaScript 语法检查和 Manifest JSON 解析。当前执行环境无法连接用户本机 Chrome / Desktop Runtime，因此**尚未在 Chrome 150+ 实际加载或点击**。不能把静态检查说成浏览器通过。Chrome Canary / Stable 的实际菜单显示、多选保留行为，以及 Edge 兼容性都仍需真实浏览器验证。

## 2026-11-30 · 用户实际加载 POC 的补充反馈

用户已下载此 POC ZIP 并在其浏览器中实际加载，反馈**浏览器顶部标签栏成功出现自定义右键菜单项**。此记录来源为用户实际操作反馈，证据级别为 `USER_CONFIRMED_CHROME_TAB_CONTEXT_MENU_VISIBLE`；本仓库未取得该次浏览器的版本号、截图、控制台记录或本机自动化回执，因此不冒充 Codex 独立 `CHROME_RUNTIME_PASS`。

该反馈只确认菜单可见/注册这一点，不自动证明：

- 原生多选 highlighted 集合与 UI 完全一致；
- 右键未选中标签页时多选集合的变化；
- Side Panel 能从菜单点击直接打开；
- 标签范围解析、保存、关闭、恢复或 Chrome Group；
- Edge 兼容性。

后续 TabShelf R1.4 应直接进入“正式交互预览 HTML → 真实预览验收 → 正式 Sidebar Tool 与固定可信 Host 实现”，不再重复制作独立菜单 POC。未有用户或 Codex 实测证据的项目仍保持 `NOT_TESTED`。
