# 从网页发起 Cookie JSON 导入

**网页使用 `opendesk.cookie-import.v1` 发起导入。** 用户点击「导入本页 Cookie」后，扩展自动读取本页 JSON，并路由到固定工具 `cookie-editor`。网页接入使用固定协议名，整个流程无需复制、粘贴或预填普通导入框。

## 两个入口怎么选

| 网页按钮 | 什么时候选 | 点击后会发生什么 |
| --- | --- | --- |
| **侧栏确认导入** | 第一次在这个网站导入，或想先核对来源和条数 | 打开 Cookie Editor 侧栏，显示网页来源和待导入条数。点侧栏的「确认导入」才开始写入。取消则本次导入零写入。即使本站已开启直导，这个按钮也会要求确认。结果在原网页和侧栏显示。 |
| **直接导入（一键导入）** | 已有本站 Cookie 写入授权，希望单击提交 | 「网页直接导入」默认开启。点一次即可提交，侧栏维持点击前的状态，结果在原网页显示。关闭本站直导后，这个按钮会提示直导已关闭。 |

两个入口都需要本站的 Cookie 写入授权，都读取网页提供的 JSON，只添加本页主机的 Cookie，并跳过同主机、同名、同路径的已有项。两个入口都能在网页看到核实写入和跳过的条数。网页提示可手动关闭，也会在约 5 秒后消失。 [本机测试页](http://127.0.0.1:8766/) · [手测步骤](QUICKSTART.zh-CN.md#网页-cookie-导入手测) · [两个入口的关键代码](#两个入口的关键代码)

如果手里已有 Cookie 文件或文本，可在 Cookie Editor 侧栏打开普通导入，选择文件或粘贴内容。那里的「覆盖已有 Cookie」适用于这次手动导入。 [手动导入和结果反馈](README.zh-CN.md#cookie-导入反馈2096)

## 网页导入流程

```mermaid
flowchart LR
    Click["点网页上的导入按钮"] --> Read["扩展读取本页 JSON"]
    Read --> Entry{"网页按钮"}
    Entry -->|侧栏确认导入| Pending["打开侧栏，核对网页来源和条数"]
    Pending -->|确认导入| Submit["提交前复核当前页面和授权"]
    Pending -->|取消| Cancel["零写入，原网页提示已取消"]
    Entry -->|直接导入| Direct{"已开启本站直导？"}
    Direct -->|已开启| Submit
    Direct -->|已关闭| Fail["零写入，原网页显示失败"]
    Submit --> Result["Chrome 写入并精确读回"]
    Result --> Page["原网页显示核实写入和跳过条数，可手动关闭或等约 5 秒"]
    Submit -->|拒绝| Fail
    Result -->|失败或未核实| Unknown["原网页提示失败或结果未知，先核对实际记录"]
```

Cookie 写入授权有效时，「网页直接导入」默认开启。开关按当前来源（协议、主机和端口）保存，对后续真实点击生效。关闭后，「直接导入」按钮会拒绝请求，通用「导入本页 Cookie」按钮会进入侧栏确认。写入授权可通过齿轮中的「Cookie 授权」开启或撤销。

网页收到的 `opened` 表示侧栏已打开。只有完整原生回执证明各项已核实或已跳过，才提示成功。

2026-12-16 已在实际 EGO Default Profile 验收当前开发版 `2.0.12`：默认确认、取消、显式免确认单击、跨主机整批拒绝及恢复均通过，成功读回为 `before / added`、核实 1 条／跳过 1 条。按用户选择移除了本任务候选，运行证据来自原开发扩展；实际已安装 Cookie Editor 为 `2.0.96`。 [实际身份、截图和短录屏](../../artifacts/cookie-editor-page-import/feedback-20261216/evidence-index.zh-CN.md) · [详细交互和时序图](WEB-IMPORT-INTERACTION.zh-CN.md) · [验收范围](WEB-IMPORT-ACCEPTANCE.zh-CN.md)

## 网页接入

在目标主机的 HTTPS 顶层页面加专用标记、按钮和 JSON。本机开发也支持 `http://localhost` 和 `http://127.0.0.1`。按钮属性值对应同一页面内唯一的 JSON 脚本 ID。

~~~html
<meta name="opendesk" content="opendesk.cookie-import.v1">
<button type="button" data-opendesk-cookie-import="preferences">导入本页 Cookie</button>
<script id="preferences" type="application/json">
  {"cookies":[{"name":"theme_preference","value":"dark","path":"/"}]}
</script>
~~~

若页面提供两个独立入口，可改用以下按钮。两者可以引用同一份 JSON。

~~~html
<button type="button" data-opendesk-cookie-import-panel="preferences">侧栏确认导入</button>
<button type="button" data-opendesk-cookie-import-direct="preferences">直接导入</button>
~~~

每个按钮声明一个导入属性。`-panel` 始终要求侧栏确认。`-direct` 保持侧栏状态，要求本站已有写入授权并已开启「网页直接导入」。关闭直导时收到 `direct-disabled`，缺少授权时收到 `unavailable`。显式入口的支持信号为 `opendesk.cookie-import.actions.v1`，扩展在应答发现请求时一并发送。原 `data-opendesk-cookie-import` 按钮继续随本站设置路由。

> 为避免向任意公网页面静默暴露扩展 ID 指纹，声明 `opendesk.cookie-import.v1` 不会在 DOM 注入 `<meta name="opendesk-id">`；过渡期仅在协议值完全匹配时兼容旧 `meta[name="opendesk-cookie-import"]`。同一页面也可同时声明多个 `<meta name="opendesk" content="...">` 协议标记。

1. 用户在网页点「导入本页 Cookie」。如果侧栏要求安装、启用或授予写入权限，先完成该步骤，再从原网页发起。
2. 侧栏确认模式下，核对来源和条数后点「确认导入」。采用网页直导时，网页点击即可提交。扩展在提交前复核当前网页和授权。取消、切页、换窗、原文档或地址变化使待提交的旧请求失效。
3. 原网页显示结果。经侧栏执行的导入也在侧栏保留回执。导入只为当前主机的普通 Cookie 存储区添加 host-only 项，跳过同主机、同名、同路径的已有记录。回执未知时，先在 Cookie Editor 核对实际记录。查重与写入是两次 Chrome 操作，最终以原生回读为准。导航后的新文档不会收到旧结果。

**输入。** 接受数组或只含 `cookies` 数组的对象，限 1–20 条及 8 KiB UTF-8。每条必填字符串 `name` 和 `value`，可选 `path`、`secure`、`sameSite`、`session` 及 Unix 秒单位的 `expirationDate`。显式填写 `domain`、`hostOnly`、`httpOnly` 时，值必须分别为当前主机名、`true`、`false`。无效、过期、重复身份、跨域、分区或指定存储区的项会使整批校验失败。文件和粘贴入口沿用各自格式。

**网页状态。** 按钮冒泡事件 `opendesk.cookie-import.status.v1` 的 `detail` 可能为 `loading`、`opened`、`busy`、`invalid`、`unavailable`、`direct-disabled`、`pending`、`success`、`cancelled`、`failed` 或 `unknown`。网页无需监听也能看到扩展提示。成功提示显示核实与跳过数量，约 5 秒后自动消失，也可点 × 关闭。经侧栏执行的导入同时保留侧栏回执。DOM 状态可被网页脚本改动，不能用作授权或身份凭据。

`opened` 表示侧栏已打开，`success` 表示写入已核实。网页可先在 `window` 监听无参数的 `opendesk.cookie-import.ready.v1`，再派发 `opendesk.cookie-import.discover.v1`，等就绪事件后启用导入按钮。可同时监听 `opendesk.cookie-import.receiver.v1` 检测扩展是否接入，其应答只有协议名。发现流程可省略。若侧栏模式尚在加载，首次点击会收到 `loading`，就绪后需重新点击。发现超时可提示检查 OpenDesk 开发包及站点访问权限。

网页直导遇到当前窗口的侧栏有未保存草稿或正在处理操作时保留草稿与 Cookie，原网页显示失败。处理完侧栏操作后可从原网页重新发起。若回执超时并显示结果未知，先在 Cookie Editor 核实实际记录。

JSON 对本页脚本可见，只填写站点允许公开的值。服务端生成 HTML 时，应在 JSON 中转义 `<`，防止提前结束脚本元素。 [权限、领取和写入时序](../../docs/architecture/browser-framework/web-to-extension.zh-CN.md#本页-cookie-json-怎样进入侧栏)

## 两个入口的关键代码

### 1. 按钮属性决定走哪条分支

8766 测试页的两个按钮分别带 `data-opendesk-cookie-import-panel="valid-sample"` 和 `data-opendesk-cookie-import-direct="valid-sample"`，指向同一个 JSON。内容脚本在 `onClick` 读取属性和 JSON 快照，把 `panel` 或 `direct` 作为 `action` 发给扩展后台。后台在 `handleCookiePageImportOpen` 根据下面两处条件选择路径。 [测试页按钮](tests/fixtures/cookie-import/index.html#L54) · [读取和发送请求](trusted/page-import-relay.js#L198) · [后台分流](trusted/page-import-relay.js#L500)

~~~js
const query=action==='mode',requestedBackground=action==='background'||action==='direct';
// …
const locator={windowId,tabId,issuedAt,background,requireConfirmation:action==='panel'};
~~~

### 2. 侧栏确认是在点击「确认导入」时提交

`panel` 分支调用 `api.sidePanel.open({windowId})`。后台领取 JSON 时，`requireConfirmation` 为真，所以跳过 `registerClaim`，侧栏收不到可自动提交的 `claimRef`。侧栏用 `requestBrowserClick` 显示确认框，用户确认后才由回调调用 `apply(event)`，随后提交 `browser.cookies.setMany`。取消时回报 `cancelled`。 [打开侧栏](trusted/page-import-relay.js#L562) · [强制确认条件](trusted/page-import-relay.js#L435) · [确认回调](../../src/ui/sidebar-tools.js#L1411) · [提交写入](../../src/ui/sidebar-tools.js#L1311)

~~~js
const review=requestBrowserClick({toolId:tool.id,title:'导入本页 Cookie',button:'确认导入',
  // …
  signal:reviewController.signal,run:event=>{cancelPageImportReview=null;return apply(event);}});
~~~

### 3. 直接导入是在后台校验后提交

`direct` 进入 `runCookiePageImportInBackground` 后提前返回，因此不会执行后面的 `api.sidePanel.open`。后台先核对本站授权和直导设置。拿不到写入授权时返回不可用，本站关闭直导时返回 `E_MODE`，内容脚本将其转为 `direct-disabled`。有效写入授权且无站点覆盖设置时，`cookiePageImportPreference` 默认返回 `mode: 'background'`。 [后台分支](trusted/page-import-relay.js#L552) · [默认规则](trusted/page-import-relay.js#L44) · [授权与模式检查](trusted/page-import-relay.js#L470)

~~~js
const source=await locator.sourcePromise;
if(!source)return 'E_ROUTE_UNAVAILABLE';
if(source.mode!=='background')return 'E_MODE';
~~~

通过检查后，后台从原网页领取 JSON 快照，执行 `runBackgroundPageImport`。它调用 `planCookiePageImport` 生成批次，再由 `executeInstalledCookie` 提交 `browser.cookies.setMany`。回执按原标签页和文档 ID 送回网页。 [后台写入](../../src/platform/chrome/context-menus.js#L929) · [网页回执](trusted/page-import-relay.js#L481)

### 4. 只添加、跳过已有项由共用写入代码执行

两条路径都用 `planCookiePageImport` 生成批次，每条记录设置 `ifAbsent: true`，批次设置 `skipConflicts: true`。写入前，Cookie Host 用域名、名称、路径和当前存储范围查重。已存在的记录产生 `E_COOKIE_CONFLICT`，由批次标记为 `skipped`。新增记录由 `cookies.js` 调用 Chrome 的 Cookie 写入接口，再精确回读确认。 [批次标记](trusted/page-import-plan.js#L57) · [写入前查重](../../src/platform/chrome/browser-cookie-host.js#L338) · [冲突跳过](../../src/platform/chrome/browser-cookie-host.js#L318) · [原生写入与回读](../../src/platform/chrome/cookies.js#L211)

## 时序提案

[JSON 单次传输与单击导入的设计记录](WEB-IMPORT-SEQUENCE.zh-CN.md)

## 本地 UI 验收条件

[启动测试页与关键 UI 通过条件](QUICKSTART.zh-CN.md#网页-cookie-导入手测) · [历史验收矩阵与原始证据](WEB-IMPORT-ACCEPTANCE.zh-CN.md)

## 历史记录

独立的本站偏好预览 v2 已退役。 [偏好预览退役与历史证据](../../docs/architecture/browser-framework/framework-reference.zh-CN.md#偏好预览的历史候选)
