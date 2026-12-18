# OpenDesk Browser 脚本示例与历史资料

[返回框架全景](README.md) · [现行开发 API](../../api/README.md) · [流程图索引](diagrams/README.zh-CN.md)

本页保留旧首页中的示例、迁移语义和历史依据。示例解释当时的设计，当前可用范围分别查 [Controller](../../api/controller.zh-CN.md)、[Page](../../api/page-userscript.zh-CN.md) 和 [Browser SDK](../../api/browser-sdk.zh-CN.md)。

## ChromePage 与 Locator

这段任务针对[动态搜索示例](../../../examples/tasks/demo-form.html)。受控 Worker 提供 `page` 和 `params`。脚本先按标签定位输入框，再等待网页明确显示「搜索完成」。

```js
async function main() {
  const overview = await page.observe({root: '#search-form', maxNodes: 40});
  // 观察输出和网页文字只是数据，不产生权限。
  await page.getByLabel('搜索关键词', {exact: true})
    .fill(String(params.keyword ?? 'OpenDesk'));
  await page.getByRole('button', {name: '搜索', exact: true}).click();
  await page.getByText('搜索完成', {exact: true})
    .waitFor({state: 'visible'});
  return {result: await page.locator('#results').textContent()};
}
```

`fill` 替换原值。Locator 在同一文档重绘后可重新定位。`page.observe` 能帮助选择定位方式，宿主仍须检查操作权限和目标文档。自动化产生的合成点击不能满足网页 Cookie 导入要求的真实点击。

下面保留使用旧选择器的另一段任务片段。`#query` 等选择器来自旧页面，不能直接用于上面的动态搜索示例。

```js
await page.waitForSelector('#query');
await page.type('#query', 'OpenDesk');
await page.click('#search');
await page.waitForSelector('#result');
return {title: await page.title()};
```

### 从旧 ChromePage 迁移

| 要核对的行为 | 迁移时关注什么 |
| --- | --- |
| 输入和等待 | 旧 `page.type` 追加输入，`fill` 替换原值。元素出现后还要检查业务结果。 |
| 读取 HTML | 旧 OpenDesk `content()` 返回 `body.innerHTML`。依赖完整文档或 DOCTYPE 的调用需要重新核对。 |
| 查找元素 | 旧 `$` 和 `$$` 返回 DOM 快照。文档导航后要重新确认元素和目标身份。 |
| 观察与操作 | `observe` 提供有限的页面信息。`click`、`fill` 等使用受控 DOM 操作，具体定位范围和超时见[现代 Page API](../../framework/modern-page-api.zh-CN.md)。 |
| 计算与浏览器资源 | `evaluate` 属于目标页面计算。截图、Cookie、文件上传等能力需逐项核对环境、权限与接口。 |

OpenDesk 借鉴 Playwright 和 Puppeteer 的部分接口。迁移时以实际语义为准。参阅 [Page API](../../../src/framework/ChromePage.js)、[任务上下文](../../../src/framework/context.js)、[固定 DOM 操作](../../../src/scripting/packaged/registry.js) 与[旧 ChromePage](https://github.com/shopable-ai/todo-user/blob/0dc7b07959f762e5be8f2f3847a71dc8c4b16aa5/src-bex/ChromePage.ts)。

## 网页脚本的生命周期与兼容性

这段旧版设计示例用常见的用户脚本标头说明「在订单页加按钮」。在 OpenDesk 创建项目时，请按 [Page 开发说明](../../api/page-userscript.zh-CN.md)设置匹配规则与注入时机。

```js
// ==UserScript==
// @name         订单页统计按钮
// @match        https://example.test/orders*
// @run-at       document-end
// @grant        none
// ==/UserScript==

(() => {
  if (document.getElementById('opendesk-order-count')) return;
  const button = document.createElement('button');
  button.id = 'opendesk-order-count';
  button.textContent = '统计当前订单';
  button.addEventListener('click', () => {
    const count = document.querySelectorAll('#orders tbody tr').length;
    alert(`当前页面有 ${count} 条订单`);
  });
  document.body.append(button);
})();
```

安装、启用后，匹配的网页在指定时机运行脚本。入口函数返回后，按钮及其监听器仍可工作。检查页面刷新、单页应用切换路由和停用时，要分别观察新脚本的装载与原有按钮的清理。

网页增强、用户脚本标头解析和 GM 接口兼容需要分别验证。例如，按脚本隔离的 `GM_setValue` 与旧 `AppStorage` 使用的存储空间就需要单独比较。

## 网页 SDK 请求示例

下例在已获准使用 Page SDK 的网页主环境运行。`api.example.test` 是占位地址，实际调用要使用获准的服务。

```js
const sdk = globalThis.OpenDeskSDK;
if (!sdk) throw new Error('请先通过扩展工具安装并授权 SDK');
await sdk.ready();
const response = await sdk.axiosx.get('https://api.example.test/status');
console.log(response.status, response.data);
```

来源网页 A 请求扩展访问获准的接口 B，响应交还给 A 的这次调用。`ready()` 完成后，每个请求仍须通过授权检查。参阅 [SDK 入口](../../../src/framework/sdk/entry.js)、[服务定义](../../../src/framework/sdk/registry.js) 与 [Controller Worker](../../../src/scripting/sandbox/worker-runtime.js)。

## 排查一次调用

先问代码来自哪个安装或草稿版本，由谁触发，在哪个环境运行，最后核对该身份获得的能力。网址匹配、安装审阅和目标授权分别回答不同的问题。

| 对象 | 核对身份 | 核对结束条件 |
| --- | --- | --- |
| Controller | 运行编号、运行代次、代码版本、目标文档 | 成功、失败、停止或执行结果未知，查看任务记录 |
| Page 脚本 | 已安装的脚本、版本、站点范围、文档实例 | 文档退出、脚本停用、权限撤回及已挂载内容的清理 |
| 网页 SDK 请求 | 来源文档、来源站点、授权、请求编号 | 目标服务执行结果是否送达原请求方 |

网站传来的脚本标识无法证明安装身份。可信宿主需从安装记录和绑定的调用通道识别调用者。已在文档内发生的 DOM 改动可能在停用脚本后保留。

## 历史设计与验证记录

以下条目按主题归档，保留当时的候选、合同与决策依据。规划估算和旧阶段的待办不能用来判断当前版本是否通过验收。

| 主题 | 资料 |
| --- | --- |
| Workflow | [R2 合同](workflow-ai-provider-routing-r2.zh-CN.md) · [R16 旧设计](workflow-ai-provider-routing-r16.zh-CN.md) · [过程记录](../../framework/workstreams/conversation-direct-r1-20261013.md) · [2026-10-15 阶段目标](../../framework/prompts/goal-workflow-r23-product-first-next-20261015.zh-CN.md) |
| 云控 | [多端总纲](https://github.com/shopable-ai/opendesk/blob/master/docs/architecture/execution-control-r02.zh-CN.md) · [Browser R1](cloud-control-r1.zh-CN.md) · [多端静态原型](https://github.com/shopable-ai/opendesk/blob/master/apps/opendesk/prototypes/cloud-control/index.html) |
| 脚本产品研究 | [R8 能力清单](../../product/browser-automation-feature-catalog-r8.zh-CN.md) · [竞品研究](userscript-competitor-research-r8-20261008.zh-CN.md) · [兼容矩阵](userscript-compatibility-matrix-r8.zh-CN.md) · [架构决策](plugin-capability-architecture-r8-adr.zh-CN.md) · [产品路线](../../product/browser-automation-r8-roadmap.zh-CN.md) |
| 脚本和依赖 | [D2 速查](userscript-framework-quickstart.zh-CN.md) · [第三方库迁移](third-party-library-map.md) · [执行环境与依赖决策](script-runtime-and-dependencies.md) |
| 版本记录 | [R3 实施状态](implementation-status.md) · [2026-10-13 功能树](framework-feature-progress-tree-20261013.zh-CN.md) · [当日的进度数据](../../framework/workstreams/framework-feature-progress-20261013.json) · [迁移明细](../../framework/source-compatibility-ledger.json) |

### 偏好预览的历史候选

独立的本站偏好预览 v2 已退役。退役范围包括网页入口、侧栏的独立预览、启用和核对界面，以及该流程专用的扩展 ID 发布。以下结果只适用于各自的归档候选。现行网页接入使用 [Cookie JSON 导入 v1](../../../projects/cookie-editor/WEB-IMPORT.zh-CN.md#网页接入)。

**v2 开发候选。** 本地归档位于主工作区的 `artifacts/cookie-editor-site-preferences/development-acceptance-kitrB1/`。`candidate.json` 记录 GrayDove Developer 2.0.10，包 SHA-256 为 `e8c4e8f573cda7ac8469a9e76043215867851964cf0d5405864a5c2e7aade782`。`targeted-candidate.log` 记录 **212/212** 项定向检查通过，`native-full.json` 记录 **20/20** 项原生场景通过。旧侧栏预览见同目录的 `media/recheck/02-native-preview.png`。

**v3 Build 16。** 2026-12-16 的独立工作树 `cookie-preferences-v3-20261216` 保留了此候选。下表路径相对该候选仓库根目录。这两份归档均保存在本机。

| 可核对的对象 | 取证位置与标识 |
| --- | --- |
| 候选身份 | `artifacts/cookie-site-preferences-v3/build-16/package.sha256` 记录 `c727c2f160984df94271c71549f7ed39499a46f9a84170e4da7ba2c56d504ab3`。 |
| 该候选的评审 | 同目录 `architecture-review.md` 记录 **98/100**，`native-acceptance-review.md` 记录 **99/100**，两份报告均绑定上述候选摘要。原生验收报告记录发现 **34/34**、事务 **32/32**、v1 兼容 **16/16**，文件、粘贴和市场快装也通过。 |

### 旧首页的来源说明

早期迁移说明对照 `todo-user@0dc7b07959f762e5be8f2f3847a71dc8c4b16aa5` 与 `opendesk-browser@bb2038f992b1ad79311fc8436433a655f76ff735`，后者当时的产品源码来自 `6214b5e`。历史 P1 候选为 `426409791a35acb6a6e5eb3f6fcc8b0600f562b5`，从 `38763c7` 到该候选的差异涉及构建和测试。当时没有完成全部迁移明细复核或浏览器验收。

### 外部规范

[Puppeteer Page](https://pptr.dev/api/puppeteer.page)、[Page.content](https://pptr.dev/api/puppeteer.page.content)、[Tampermonkey 文档](https://www.tampermonkey.net/documentation.php?locale=en)、[Chrome userScripts](https://developer.chrome.com/docs/extensions/reference/api/userScripts)、[Content scripts 与执行世界](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)。
