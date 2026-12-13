# R3 应用市场内部合同

以下都是扩展拥有的源码内部 API，不是公网 API。

官方源码登记为仓库根 `official-tools/catalog.json`；扩展内同名路径是构建生成的发行清单。`src/sidebar-tools/official-catalog.js` 读取、校验固定发行资源；`src/marketplace/catalog.js` 的 `officialMarketApps` 派生展示，`OFFICIAL_COLLECTIONS`、`getOfficialCollection` 管理固定套装，不再重复维护当前工具版本。完整字段见 [官方 Catalog](official-tools-catalog.zh-CN.md)。市场数据不授予安装或网站权限。

安装共享服务：src/ui/sidebar-tools/installation.js，导出 admittedSidebarToolPackages、sameSidebarToolPackage、compareToolVersions、getInstalledSidebarTools、installReviewedSidebarTool、reconcileMarketOperation。安装调用需传入 api、lockManager、candidate、baseline、reviewApproved=true；市场另传 marketId、sha256、operationId。原工具 registry 仍是唯一的已安装事实，市场来源映射只是辅助审计记录。回执未知不能自动重放。

扩展页路由：ui/marketplace.html#/apps/opendesk/reading-toc/versions/1.0.2，以及 #/collections/reading-kit/revisions/1、#/my。安装审阅只获取随包 JSON，校验发布清单中的 SHA-256，并调用原工具能力验证及安装服务。

迁移格式：opendesk.market.transfer.v1，字段严格限定为 format 和 apps，每项只能有 marketId、version，版本须与扩展内官方发行一致。未知字段、网络脚本、Token、Cookie、站点授权、Note 正文、Native 配对和路径都拒绝。导入仅选择待审阅应用。

R5 网站通过受限 `onMessageExternal` 连接 OpenDesk Browser。普通安装交由 OpenDesk 可信界面审阅。网站必须匹配构建中配置的 Origin 和扩展 ID，生产通道依赖四项核验输入。具体字段、sender、限流及恢复见 [R5 网站合同](../architecture/browser-framework/app-market-website-r5.zh-CN.md)。

## 应用详情链接

- 快速安装使用固定版本详情路径 `/apps/opendesk/<id>/versions/<version>/?install=1`。OpenDesk Browser 核对发行摘要并调用原安装器。Markdown 工作台安装完成后，原安装页保持在当前标签。浏览器的 OpenDesk 侧边栏已打开时，工作台会自动显示在其中。侧边栏关闭时，在安装页点击「在侧边栏打开」，由这次点击授权 Chrome 展开侧边栏。Markdown 工作台链接支持 `&open=1` 请求侧边栏展示和 `&open=0` 仅安装。重复访问会核对已有安装。回执中断时可核对原事务。与内置发行版本不同或需要额外能力时进入原安装审阅。
- 扩展作者在包中声明 `quickSettings` 后，详情页会生成 `/apps/opendesk/<id>/versions/<version>/#configure=<setting-id>:<option-id>`。打开链接会选中该选项，点击确认后保存至已安装、已启用的匹配发行。应用在下次读取该设置时生效。声明格式见 [扩展作者接入指南](sidebar-tool-development.zh-CN.md#市场快速设置)。
- 网页剪藏现有的 `#configure=yaml` 和 `#configure=footer` 继续适用于匹配的内置发行。打开链接会预填来源格式，点击确认可保存。已打开的剪藏界面下次打开时读取新格式。
- 两个入口均校验已配置市场来源、顶层活动文档、固定版本和 SHA-256。快捷安装复用原安装事务。快速设置以当前安装包的声明为准，在原工具锁下写入并读回该工具的私有数据。宿主接受的发行身份来自匹配内置目录或原审阅安装记录。

## 批次协调 API（R3.1）

`src/marketplace/batch.js` 定义 `MARKET_BATCH_STORE`、`readMarketBatch`、`createMarketBatch`、`marketBatchUnresolved`、`reconcileQueuedAfterInterruption`、`withMarketBatchLock`。它只解析和序列化官方固定成员的状态与 operationId，不导入或执行包、不分发权限、不接触笔记正文或 Cookie。

`withMarketBatchLock` 使用 `navigator.locks.request('opendesk.market:batch',{ifAvailable:true},...)`；无法取得独占锁必须返回 `E_BATCH_ACTIVE`，不得在别的市场标签页重复派发。批次存在未决状态时须先恢复核对；`queued` 中断后变为 `interrupted`，`committing` 或 `outcome-unknown` 只读真实安装记录，不能自动重试。确认失败项可由用户重新预检形成新的操作 ID。

R4.5 的 `createMarketBatch(collection, rows, {releases})` 接收已校验 Catalog 派生的当前发行；只有版本匹配的 `ready` / `skip` 成员可进入新批次。`blocked` 行保存原套装的固定版本。历史 journal 只校验受限字段及 `opendesk/<toolId>` 身份语法，以便候选移除后仍能读取旧记录；历史身份不提供资源地址或安装权，恢复和提交仍须核对当前可信固定发行。


## 固定版本、来源和恢复

审核保存固定 release；单装和批装在提交时再次复核同一原始包，不能将缓存候选当作仍可用的发行资源。提交期间禁用确认与取消，避免宣称取消后实际仍安装。缺少旧来源记录的升级需明确确认来源替换；已有冲突来源拒绝，新增能力继续审阅。

`reading-kit` revision 1 固定引用 quick-notes v1.1.1。当前源码发行已到 v1.1.5，因此这个固定成员显示“当前扩展未提供此固定版本”，不能完成该 revision 的全部安装；其他可用成员仍按逐项预检结果处理。不得原地修改旧 revision 或用当前版本确认旧事务。用户可单独安装当前版本；更新套装须新增明确 revision。

恢复结果必须绑定操作记录中的 toolId、marketId、version 与规范化包字节 SHA-256。不同版本、同版本不同内容或缺少固定发行包都不能把旧未知事务标成成功。未知结果不会自动重试。安装数据库继续只有原工具 registry，Catalog 不存用户状态。

## R4.9 Sidebar 入口与市场独立布局（2026-10-11）

- 工具 Tab 的「工具」标题固定在左；右侧为等尺寸 Storefront「打开应用市场」与文件导入图标，不再把两个文字按钮用 `space-between` 分散到整个标题行。已安装网页工具的刷新入口也采用图标；按钮保留原 DOM ID、事件、`title`、`aria-label` 和键盘焦点。
- 完整市场仍通过 `chrome.tabs.create` 打开 `ui/marketplace.html` 新标签页，而不是嵌入窄 Side Panel。完整市场（`src/marketplace/marketplace.html`）只复用无页面滚动副作用的 `design-tokens.css`；不再加载 `design-system.css`（后者为 Side Panel 设定 `html,body{overflow:hidden}`）。对应资源引用校验同步更新 `scripts/verify-package.mjs`。
- 市场 `marketplace.css` 独立管理可滚动文档、最大 1280px 居中容器、弹性导航、固定最小卡宽的自适应网格、详情 900px 以下单栏、520px 以下紧凑排版和浅/深色主题。套装表格仅在自己的容器内部横向滚动，避免整页水平溢出。
- 切换市场 hash 路由时更新导航 `aria-current="page"`，聚焦 `#market-root` 并滚动到顶部；安装审阅、固定版本、工具权限、来源/事务校验、离线资源行为不变。
- 静态回归：`node --test tests/environment/marketplace-layout-r49.test.mjs`；仍需在真实扩展标签页按 320/360/520/768/1280px 和 125%/200% 缩放验证横向溢出、详情、键盘可访问性及暗色模式。静态测试不代表真实 Chrome Native 验收。
