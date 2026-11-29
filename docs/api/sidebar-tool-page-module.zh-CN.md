# 应用内网页模块（开发试点）

适用于一个 Sidebar 应用同时提供网站内 UI 的场景。网页业务放在应用项目内，由同一个工具 JSON 更新；它在 `USER_SCRIPT` world 执行，不获得可信 Side Panel、Content Script 或 Background 的权限。阅读目录是首个消费者。

## 包与构建

在原 v2 `tool.config.json` 中声明 `page.module` 与 `pageModule: {"revision": 1}`。同目录 `package.json` 使用现有 `opendesk.project.v1` 的 `page-userscript` 项目，ID 为 `app.<工具 ID>`，版本与工具一致，入口指向项目内 ESM。网页规则支持已审阅的 `matches` / `excludeMatches`、顶层、`USER_SCRIPT`；`runAt` 默认为 `document_idle`，需要 DOM 完成后尽早可用的模块可以声明 `document_end`。正式安装暂不支持 `document_start`。

`document_end` 的固定 bootstrap 在 DOM 完成时触发；通过原安装、权限、文档和源码校验后，框架的世界隔离探测与实际模块注入均使用 Chrome `userScripts.execute({injectImmediately:true})`，避免后续步骤重新等待默认 idle。它不跳过校验，也不保证早于页面 load 完成。更改 `runAt` 属原安装 scope 的执行时机变化，沿原更新审阅处理，不直接改写旧安装记录。旧 `document_idle` 包保持原时机。此能力需要包含相应通用启动修复的 Browser；仅更新工具 JSON 不能替换旧 Browser 的固定代码。

若导入 `document_end` 包时仍提示“Page 模块只支持顶层 document_idle / USER_SCRIPT”，说明该校验入口仍在使用旧合同。保留原包及数据，先通过现有安全更新核对 Browser 已应用 revision，再重新打开导入界面；不要反复升工具版本或手改 JSON 时机及哈希。安装器与 Worker 的运行合同现包含 Page 的 `runAt`、顶层范围和执行世界，规则不同会在审阅前报告运行版本不一致；两端都旧时仍须先更新 Browser，不能以磁盘编译成功代替运行生效。

原 `scripts/build-sidebar-tool.mjs` 调用原项目编译器及 Page 安装包构建器，将完整 `opendesk.page-install.v1` 嵌入工具包 `pageModule` 字段。无需另发第二个 Page JSON。源码、规则、版本与摘要都受原候选、晋升和同源检查约束。

安装审阅同时展示网页自动运行范围。确认安装复用原 Chrome 权限手势和 Installed Page Authority；不新增通用启用步骤。网页模块与父应用的包摘要、安装代际绑定。关闭侧栏不停止网页模块；应用停用、卸载、替换以及网站权限撤销会停止相应实例并请求受管清理。结果未知时先核查，不自动重放安装或业务操作。

更新时分别确认旧授权/原生注册撤销与旧网页 DOM 清理。前者明确完成后，复用原清理记录归档即可安装新模块，旧网页待清理不再阻断安装；只有新模块与父应用身份的最终回执确认后才显示成功，并提示保存内容后刷新相关旧网页。原生撤销未确认或旧运行端未提供分离回执时仍保守阻断。旧网页保留原文档执行隔离，不能重放旧源码或在未知旧实例上运行新版；清理观察只处理旧安装，不改变新安装或同父代主动停用状态。框架不自动刷新网页。

需要按文档取得 Chrome 网站访问权限的模块，可在 `tool.config.json` 的 `pageModule` 中声明 `siteAccess: "per-document"`。`matches` 与 `excludeMatches` 仍限制安装审阅和执行范围；此模式允许在 Chrome 已授权且匹配的文档执行，无须取得整个匹配范围的 Chrome 网站访问权限。仅绑定 `app.<父工具 ID>` 的组合包可用；独立 Page 包、含 Page Task 委托或帧资源的模块不能使用。省略该字段保留原访问模式和包字节。该字段纳入 Page 安装包与父工具包的摘要；启用或移除该模式须增加 Page `revision`，并按原流程审阅更新。

## 作者迭代与更新生效

业务 owner 是应用自身项目。以阅读目录为例，侧栏入口是 `projects/reading-toc/src/main.js`，网页入口是同项目 `src/page/main.js`，由 `package.json` 声明；共享算法的历史目录名 `trusted/` 不改变 USER_SCRIPT 的权限。侧栏 UI 日常迭代复用「开发 → 本地项目 → 在侧栏调试」及原快照 watcher；组合包内网页模块的正式更新使用上述原打包器、候选检查和晋升，再经「扩展 → 导入」组合审阅。侧栏预览不证明已安装网页模块已更新。

更新会使父包摘要/代际不同的旧实例失效并清理；正常刷新匹配且已授权的文章后核对新模块。应用包可以更新网页算法、观察器、目录视图、样式和业务设置，不必重建 Browser。修改通用桥、Authority、安装器或固定可信入口则仍需 Browser 安全更新；`dist/development` 已编译、开发服务已连接、Browser 已应用 revision、当前文档已运行新代码是四项独立证据。编译失败或安全栅栏延后时，保留当前实例与任务，不强制重载。

离线发行目录只描述身份、版本、能力及完整包的大小/摘要，复用包校验器的元数据规则，不携带虚构 Page 源码。加载时仍核对真实包字节和全部字段，安装时验证 Page 源码/包摘要及权限；目录元数据通过不等于安装授权。已安装应用的正常运行不依赖官方 Catalog 的版本、SHA 或来源记录匹配。

## 应用网页 API

仅成功安装并通过父应用身份验证的 USER_SCRIPT 实例获得 `globalThis.OpenDeskAppPage`：

```js
const bridge = globalThis.OpenDeskAppPage;
const context = await bridge.readContext(); // 当前语言、应用目录与私有数据
const stopRequests = bridge.onRequest(async ({operation, payload}) => {
  // 应用自行校验领域操作与参数；框架已经固定父应用和目标文档。
  if (operation === 'toc.snapshot') return readOwnOutline(payload);
  throw new Error('Unsupported operation');
});
const {value, etag} = await bridge.storage.get({key: 'preferences', withEtag: true});
await bridge.storage.set({key: 'preferences', value: {...value, hiddenSites: []}, ifMatch: etag});
```

私有存储需要同时声明 `storage.local`，与 Sidebar 的 `storage.get/set` 使用同一命名空间、锁和 CAS 令牌。限额仍为单项 8 KiB、总计 32 KiB、32 个键；冲突时重读并重新应用本次字段变更，不覆盖其他窗口的新值。API 不允许读取宿主或其他应用的存储。

每次 `storage.get` 本身核对当前真实文档、父应用安装身份和有效授权，并在返回前再次检查。只需要某项私有设置的操作可以直接调用它，不必先调用 `readContext`；后者用于确实需要语言、目录或完整数据的场景。不能把旧读取结果当作新的操作授权，撤权、停用及文档变化的拒绝仍须处理。

`onRequest` 的处理器可以等待自己的 `storage.set` 完成后再返回；宿主不跨请求派发持有同一工具存储锁。应用仍须检查回执，未知写入不自动重放。

网页入口继续使用公开 `@opendesk/ui` 的 `createPageUI`，在 `onDispose` 中清理自身监听器、观察器、计时器和自建 DOM。桥授权失败后停止工作；不循环重放失败的导航或写入。

## Sidebar 请求

```js
await OpenDeskTool.request('page.request', {
  operation: 'toc.snapshot',
  payload: {refresh: true}
});
```

需要已安装的 `page.module`。宿主从真实当前网页捕获文档身份，再验证父包、安装代际、原生注册与该文档的唯一执行实例；动态应用不能自选其他应用、标签页、world 或注入任意代码。应用仍负责快照修订、领域参数及业务取消语义。

当前文档仅有旧浏览器会话的执行记录时，`page.request` 返回 `E_APP_PAGE_RELOAD_REQUIRED`。应用应停止无效轮询并提示保存草稿、等待当前操作结束后正常刷新网页；不能复用旧桥或在原文档自动重放模块。刷新后的请求重新捕获新文档并验证当前实例。该错误不代表需要重新安装或扩大权限；其他缺失、重复实例和未知执行结果仍保留原拒绝保护。

同文档 hash / `history` 变化后，Page 桥每次用真实 frame/document 的当前 URL 重新校验范围，并要求 sender 同源；保留同一文档不等于放宽网站规则。Sidebar 已捕获的目标仍要求精确 URL，请求前后地址、文档或安装变化会拒绝旧回包。新请求应重新捕获当前目标。

本合同不授权任意网络、Native、Controller 或后台业务。不提供第二套 Host、Registry、安装器或动态可信代码入口。真实 Browser 固定基线下的应用独立更新证据见[阅读目录试点记录](../../projects/reading-toc/DYNAMIC-PILOT.zh-CN.md)。
