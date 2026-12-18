# 网页怎样发起 Cookie JSON 导入

[框架全景](README.md) · [导入时序图](diagrams/cookie-page-import.svg) · [接入示例](../../../projects/cookie-editor/WEB-IMPORT.zh-CN.md) · [验收记录](../../../projects/cookie-editor/WEB-IMPORT-ACCEPTANCE.zh-CN.md)

**要导入本页 Cookie JSON，网页不用填写或查询扩展 ID。** 用户点击网页按钮后，扩展读取本页数据并打开侧栏。已经安装、启用 Cookie Editor 并授予写入权限时，用户在侧栏确认一次即可。最终结果看侧栏。

| 网页要做什么 | 网页静态声明 | 扩展如何回应与安全边界 |
| --- | --- | --- |
| [导入本页 Cookie JSON](#本页-cookie-json-怎样进入侧栏) | `<meta name="opendesk" content="opendesk.cookie-import.v1">` | 隔离脚本直接接收真实点击；不向任意公网页广播 `opendesk-id` 指纹。可选发现事件只返回协议名。 |
| [局域网与官方应用市场快装](../../product/app-market-web-install.zh-CN.md) | `<meta name="opendesk" content="opendesk.market.intent.v1">` | 仅在获准市场 Origin 的 `<head>` 注入 `<meta name="opendesk-id" content="<runtime.id>">`，经受控事件桥验证连接与交接。 |

同一页面可声明一个或多个 `<meta name="opendesk" content="...">`；过渡期仅在协议值完全匹配时兼容旧 `meta[name="opendesk-market"]` 与 `meta[name="opendesk-cookie-import"]`。

两个入口统一通过[平台网页发现](../../../src/platform/web-intent/page-discovery.js)、[平台受控事件桥](../../../src/platform/web-intent/page-bridge.js)与[隔离脚本入口](../../../src/entrypoints/page-relay.js)装配，业务策略分别留在[市场协议策略](../../../src/marketplace/market-web-intent.js)与[Cookie 导入中继](../../../projects/cookie-editor/trusted/page-import-relay.js)。它们按协议分级隔离权限与指纹，不能互换标记或凭标签名提权。

## 本页 Cookie JSON 怎样进入侧栏

![导入时序。网页点击后，隔离脚本暂存原文并请求打开侧栏。可信侧栏经后台一次性领取，用户确认后才提交，结果只返回侧栏。](diagrams/cookie-page-import.svg)

### 网页提供什么

在目标主机的 HTTPS 顶层页面放置以下内容。本机开发还支持 HTTP 的 `localhost` 和 `127.0.0.1`。按钮上的 `prefs` 指向同一页面内唯一的 JSON 元素。这个名称由网站选择，与扩展 ID 无关。

~~~html
<head>
  <meta name="opendesk" content="opendesk.cookie-import.v1">
</head>
<body>
  <button type="button" data-opendesk-cookie-import="prefs">导入本页 Cookie</button>
  <script id="prefs" type="application/json">
    {"cookies":[{"name":"theme_preference","value":"dark","path":"/"}]}
  </script>
</body>
~~~

页面脚本可以读取 DOM 内的内容。这里只放可以公开的偏好，切勿嵌入登录凭证或会话令牌。动态生成 HTML 时要转义 JSON 中的 `<`，避免提前结束脚本元素。

### 从点击到回执

1. **取快照。** [隔离脚本](../../../projects/cookie-editor/trusted/page-import-relay.js)检查浏览器产生的点击、专用标记、按钮和 JSON 元素。扩展在原文档的隔离环境暂存点击时的文本，最多等待领取 30 秒。这个时限针对领取，不能据此推算确认框会显示多久。
2. **打开侧栏。** `open` 消息携带请求 ID 和预期网址。[后台](../../../src/sw.js)核验来源，打开相应窗口的原生侧栏。会话存储只保存[导航信息](../../../src/ui/sidebar-tools/panel-tool-intent.js)，包括请求、窗口、标签页、文档身份和地址摘要，里面没有 Cookie JSON。网页收到 `opened` 后应提示「请在 OpenDesk 侧栏查看」。
3. **先检查能否审阅。** [侧栏宿主](../../../src/ui/tool-shell.js)处理导航。[可信审阅界面](../../../src/ui/sidebar-tools.js)先检查 Cookie Editor 已安装并启用，再复核来源文档、地址和未保存草稿。未安装或停用时，流程在领取前结束。
4. **一次性领取。** 侧栏发送 `claim`。后台核对原生侧栏、窗口、活动标签页、原文档、地址摘要与有效期，再用 `take` 向该文档读取一次原文。后台重启后，单靠会话中的导航记录无法领取。**写权检查在申请领取之后**，所以补完授权要重新点击网页按钮。
5. **审阅整批数据。** 站点写权和 Chrome 权限通过后，[导入校验](../../../projects/cookie-editor/trusted/page-import-plan.js)接受数组或只含 `cookies` 数组的对象，限 1–20 条、8 KiB UTF-8。目标限当前主机和普通 Cookie 存储区。跨主机、指定分区或存储区、重复身份、过期记录或无效字段会导致整批拒绝。通过后显示来源和条数，用户可以取消。

### 点一次确认后，谁批准写入

| 负责方 | 实际动作 |
| --- | --- |
| [可信侧栏](../../../src/ui/sidebar-tools/cookie-import-intent.js) | 核验真实点击和用户激活，复核窗口焦点、原文档、写权与有效期。把本次导入绑定到调用者和原文档，网页导入结束时撤销。 |
| [扩展后台](../../../src/platform/chrome/context-menus.js) | 为 `browser.cookies.setMany` 的确切参数签发一次性审批引用 `approvalRef`，绑定安装包、工具实例、授权版本和文档。执行时取出并删除引用，重新核对上述条件。此步骤无需用户再点一次。 |
| [Cookie 服务](../../../src/platform/chrome/browser-cookie-host.js) | 逐条查重，跳过发现的同主机、同名、同路径已有记录。写入后按 Chrome 读回结果计数，最终回执只显示在侧栏。 |

网址中的端口用于检查来源。Cookie 按主机和路径等条件生效，同一主机的其他端口也可能使用它。窗口失焦后停止发起新写入。已交给 Chrome 的一条在文档与权限仍有效时继续核对。

例如，页面提供三条记录，其中两条已存在。确认框可以显示「3 条」，完成后侧栏显示「已核实写入 1 条，跳过已有 2 条」。**整批校验通过后，写入仍可能只完成一部分。** 查重和写入是两次 Chrome 操作，并发修改存在时间差。失效或回执不明时先核对实际记录，已写入的项不会自动回滚。

## 常见问题

| 看到的情况 | 怎么判断与处理 |
| --- | --- |
| 网页导入按钮无响应 | 检查 HTTPS 或本机地址、顶层页面、专用标记、按钮类型、JSON 元素 ID 和扩展站点访问权限。 |
| 侧栏开了却没有确认框 | `opened` 仅说明打开和路由步骤。查看侧栏提示，先完成安装、启用或写入授权，处理未保存草稿，再从原网页重新发起。切页、换窗或领取超时后旧请求不能继续。 |
| 网页想显示最终成功条数 | 网页状态事件只用于连接与打开提示。请用户在可信侧栏查看核实数和跳过数。 |
| 已确认但没有确定回执 | 先在 Cookie Editor 内核对实际记录。不要自动重发。 |

[网页接入字段与事件](../../../projects/cookie-editor/WEB-IMPORT.zh-CN.md#网页接入) · [本地 UI 验收条件与实测记录](../../../projects/cookie-editor/WEB-IMPORT-ACCEPTANCE.zh-CN.md#网页-cookie-json-导入-v1) · [平台网页发现](../../../src/platform/web-intent/page-discovery.js) · [市场协议策略](../../../src/marketplace/market-web-intent.js)
