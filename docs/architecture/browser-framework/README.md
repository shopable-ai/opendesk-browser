# OpenDesk Browser：浏览器自动化与网页用户脚本框架

> **Shared AI Conversation R2.1 新增权威入口：** 框架共享 AI Chat 的所有权、消费者 Lease 与 Native thread 隔离，以 [Shared AI Conversation R2.1 正式架构合同](shared-ai-conversation-r2.zh-CN.md) 为唯一依据。Workflow Provider R2 仍负责其专用传输和执行协议；旧文中的“唯一 AI Provider 合同”只适用于 Workflow，不代表 WorkflowView 拥有书签、Prompt Shortcuts 或「我的」的 Provider。R2.1 的源码接通不等于 Chrome/Native/安装验收。


> **Workflow R2.3（2026-10-15）当前产品优先入口**：先读[唯一 R2 正式合同第 13 节：核心目标、任务树、进度口径与下一步](workflow-ai-provider-routing-r2.zh-CN.md)，再看[同一工作账本](../../framework/workstreams/conversation-direct-r1-20261013.md)的最新证据；[下一轮可复制执行 GOAL](../../framework/prompts/goal-workflow-r23-product-first-next-20261015.zh-CN.md)。约 52% 是风险加权**规划估算**，不等于产品验收；P0 真实网页业务结果和 AI-free Run×2 优先，HTTP 不阻塞主线。

> **Workflow R2.1（2026-10-15）唯一当前 AI Provider/本机 Codex/HTTP 架构合同：**[正式 R2 技术设计与实施状态](workflow-ai-provider-routing-r2.zh-CN.md)。本设计解释 Send → 当前网页观察 → 统一 Provider → 原 Compiler/RunHost → 业务回执 → 可选 Save/无模型复跑；区分 SOURCE_WIRED、NOT_VERIFIED 和产品验收。保留 [R16 历史基线](workflow-ai-provider-routing-r16.zh-CN.md)，但其旧“采用建议再执行”不代表当前 UX。Go HTTP Gateway 源码已在 Native Host 内复用原 Codex Manager，Browser HTTP 配对/Origin/入口仍未完成。

> **从用户需求快速了解框架：**[9 个功能领域与 8 条端到端用户场景](capability-domains.zh-CN.md)（特别包含旧版网页 UI → 固定 Controller Task 的安全迁移缺口）。先看用途/入口/执行世界，再通过旧新图解、唯一 API 合同和真实验收回执追踪状态。

> **2026-10-13 当前框架总览入口**：[四层框架功能树与进度树](framework-feature-progress-tree-20261013.zh-CN.md) · [可机器读取的子系统与任务进度 JSON](../../framework/workstreams/framework-feature-progress-20261013.json)。按 Controller / Page / Browser SDK / Cookies / Scheduled / Cloud / Native / 市场区分“源码、组件、包、原生和最终放行”；本页后面的早期阶段快照不应当作当前全局完成率。

> **准备实现浏览器云控**　从[六个关键环节、框架职责和首个里程碑](cloud-control-r5.2-complete-function-tree.zh-CN.md)看起，再按模块查阅 R5.2 功能明细。

> **跨端云控归档入口（2026-10-11）**：Browser 只是 OpenDesk 多端 Execution Control 的一个 Executor。先读 [OpenDesk R0.2 Browser / Desktop / Mobile 总纲](https://github.com/shopable-ai/opendesk/blob/master/docs/architecture/execution-control-r02.zh-CN.md)，再读 [Browser Cloud Control R1 实施基线](cloud-control-r1.zh-CN.md)。[多端 HTML 静态原型](https://github.com/shopable-ai/opendesk/blob/master/apps/opendesk/prototypes/cloud-control/index.html) 存放于 OpenDesk 主仓库，不能当作已连通的 Socket 或运行证据。不要把 Browser Task v1/RunHost 直接提升为 Desktop 或 Mobile 的通用运行时。


> **R8 2026-10-09 研究/规划入口**：要查“功能是否值得做、做在哪一阶段、当前已有源码”先读 [R8 能力总清单（188 项 / 14 模块）](../../product/browser-automation-feature-catalog-r8.zh-CN.md)；要查竞品和 ScriptCat 源码看 [R8 竞品研究](userscript-competitor-research-r8-20261008.zh-CN.md)；GM API 与元数据语义看 [兼容矩阵](userscript-compatibility-matrix-r8.zh-CN.md)；信任边界看 [R8 ADR](plugin-capability-architecture-r8-adr.zh-CN.md)；实施范围和 R8.1 实际交付看 [产品路线](../../product/browser-automation-r8-roadmap.zh-CN.md)。R8 是**研究/规划**，不代表 Page 持久安装、GM 兼容或原生 Chrome 验收已经完成。


> **最新阅读入口**：[D2 一页架构和验收状态](userscript-framework-quickstart.zh-CN.md)。本页保留框架纵览与旧 API 迁移语义；D1 已接通依赖锁及页面预览，但不能当作 Chrome 原生验收或正式 Page 安装。

> 2026-10-05，架构定位修订。首先解释框架的浏览器能力与运行模型，再解释内部层次。
> LEGACY 是旧源码事实，CURRENT 是固定版本的实现事实，TARGET 是设计建议。设计写入不等于功能实现、独立审查通过或浏览器验收通过；本文不改变产品授权、执行 owner 或原有测试状态。

> **2026-10-10 Native Host Go 候选**：OpenDesk 已新增不依赖 Node.js 的原生 Chrome Native Messaging Host 入口与 CLI。普通用户新安装方式、兼容与正式迁移条件见[Go Provider R1 接入与验收](native-host-go-provider-r1.zh-CN.md)；真实 Chrome / 现有 Node 安装切换未验收前，旧默认 provider 不变。

> **2026-10-21 AdBlock / Stay Focus 最新业务解耦审计入口**：[Sidebar Tool 与 Browser Host 解耦合同](sidebar-tool-host-decoupling.zh-CN.md)。按 L1 源码归属、L2 宿主编译依赖、L3 声明式策略独立升级、L4 后台算法升级分别读结论；不要用目录搬迁或 JSON UI 更新冒充完全解耦。

> **Sidebar Tool 自动更新与运行时安全（2026-12-07）**。R0 已完成固定 main 的源码审计，涵盖 Worker、签名发行、安装事务、运行授权、分阶段实施和网页笔记 Demo。下一步为 R1 每应用更新偏好，产品实现与真实 Chrome 验收待执行。 [R0 源码审计与实施提示词](sidebar-tool-auto-update-r0-source-audit.zh-CN.md) · [R1 产品架构合同](sidebar-tool-auto-update-and-runtime-security-r1.zh-CN.md)

## 1. 一句话定位

**OpenDesk Browser 是以浏览器扩展为运行载体的浏览器自动化与网页用户脚本框架：新 Controller 任务优先使用 Playwright 风格的受限现代 Page/Locator API，同时保留历史 Puppeteer 风格 ChromePage 方法；页面 USER_SCRIPT 在网页内增强 DOM，两者共享受控浏览器与宿主服务。**

在产品层，它既可以承载油猴类脚本管理器，也可以承载浏览器自动化工作台。二者不是两个独立底座，也不意味着已经完整兼容 Tampermonkey 或 Puppeteer。

“保存脚本”和“请求一次 HTTP”不是足够完整的框架划分：前者是资产管理动作，后者是共享能力调用；它们没有说明程序如何操作浏览器，也遗漏了页面内用户脚本的运行与生命周期。

## 2. 核心模型：两类脚本运行方式，共享浏览器能力

```text
OpenDesk Browser：浏览器自动化 / 网页增强
│
├─ 产品与入口
│   脚本库、编辑/导入、启用/停用、匹配规则、工具栏、页面按钮、调试
│
├─ 控制脚本运行方式：从页面之外驱动浏览器
│   JavaScript 控制程序
│     → ChromePage / ChromeElement / Keyboard
│     → 定位、点击、输入、导航、等待、读取、页面计算
│     → 明确的 tab / frame / document
│   当前对应：Controller / RunHost / 固定操作与受控 userScripts 执行
│
├─ 页面用户脚本运行方式：在网页内部增强网页
│   已安装、启用并获准的脚本
│     → 匹配网址与注入时机，或手动触发
│     → 页面执行环境中的 document / DOM / 事件
│     → 增加按钮、修改界面、填写表单、监听页面变化
│   当前只存在部分机制与旧业务注入；完整通用管理闭环尚未证明
│
├─ 共享服务能力
│   HTTP、持久/会话存储、通知、资源、下载与所需浏览器服务
│   → axiosx / AppStorage / AppLocal 等 API 外观
│   → Page SDK 也可以供获准的普通网页业务程序调用
│
└─ 共同可信底座
    脚本版本与身份、来源和目标授权、消息协议、平台适配、运行状态与结果
```

这是逻辑职责图，不是要求每条调用按所有方框顺序执行。页面用户脚本可以直接访问其文档的 DOM；不应强迫它绕到后台再通过 ChromePage 操作同一个 DOM。需要扩展特权的请求才进入对应服务准入路径。

页面 SDK 是能力入口，不是第三种脚本运行环境。扩展工具、网页按钮、F12 是触发位置，也不是三套运行引擎。脚本不使用 HTTP 或存储时，仍然可以是完整的浏览器自动化或网页增强功能。

## 3. ChromePage：现代 Locator 为新任务默认，旧 API 继续兼容

**新 Controller 自动化脚本**使用受限的 Playwright 风格 API，但不运行 Playwright，也不提供可信键鼠。以下任务适用于仓库的 `examples/tasks/demo-form.html`，由受控 Worker 注入 `page` 和 `params`：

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

`fill` **覆盖**原值，Locator 在同一文档 DOM 重绘后重新定位；实际操作经原有 Controller/Authority/Native Driver/ISOLATED Page Session。观察结果可用于选取 Locator，但不能替代提交前的权限和精确文档核验。

**旧版兼容示例**继续支持原 Puppeteer 风格方法，已发行的旧任务不自动迁移：

```js
await page.waitForSelector('#query');
await page.type('#query', 'OpenDesk');
await page.click('#search');
await page.waitForSelector('#result');
return {title: await page.title()};
```

旧 `page.type` 会追加输入，不会像新 `fill` 一样替换。元素出现也不代表业务完成，应按目标网页的真实状态与值等待并判断。

| 能力族 | 代表接口 | 要保留的语义 |
|---|---|---|
| 现代语义定位与表单 | locator、getByRole、getByLabel、getByText、getByTestId、fill | 当前文档中的受限 Locator / 明确非可信的 DOM 操作 |
| 观察与等待 | observe、Locator.waitFor | 精简语义信息及有期限的条件等待，不是浏览器原生 AX Tree |
| 页面与导航 | title、content、url、goto、reload | 对明确网页读取或导航 |
| 元素定位与读取 | $、$$、ChromeElement、snapshot | 明确快照与可操作对象的差别 |
| 交互 | click、type、Keyboard | 动作对象、返回值、等待与失败定义明确 |
| 等待 | waitForSelector、waitForFunction、waitForTimeout | 明确条件、超时、取消与文档失效 |
| 页面计算 | evaluate、$eval、$$eval | 在指定页面执行用户定义计算，而非高权限后台任意执行 |
| 浏览器资源 | screenshot、cookies、uploadFile 等 | 单项声明支持范围、权限和平台限制 |

**基于 Puppeteer 接口模型封装，不等于底层使用 Puppeteer 包或完整复刻其行为。**旧 `ChromePage.ts` 的 `_execute` 直接调用旧 Chrome API 或 WebView；不能仅因接口同名就声称使用 Puppeteer 执行引擎。

例如 Puppeteer 的 `Page.content()` 返回含 DOCTYPE 的完整 HTML，旧 OpenDesk `content()` 返回 body.innerHTML；旧 $/$$ 为 DOM 快照而非 Puppeteer live ElementHandle。迁移应记录这些差异，不静默破坏旧消费者。当前项目已实现明确受限的现代 Locator 子集，不能据此声称完整 Playwright/Puppeteer 兼容；可用角色、定位规则、等待、观察预算和不支持能力，以[现代 Page API 开发文档](../../framework/modern-page-api.zh-CN.md)及源码为准。

Page 的绑定是浏览器上下文与受控目标，而不是当前活动标签的别名。可信导航可以更新 Page 的当前 document 身份；旧 document 的元素和在途操作不能因此自动得到新文档的权限。

源码：[Page API](../../../src/framework/ChromePage.js)、[Run context](../../../src/framework/context.js)、[固定 DOM 操作](../../../src/scripting/packaged/registry.js)、[旧 ChromePage](https://github.com/shopable-ai/todo-user/blob/0dc7b07959f762e5be8f2f3847a71dc8c4b16aa5/src-bex/ChromePage.ts)。

## 4. 油猴类产品能力：不是只有“能运行一段 JS”

下面是标准用户脚本风格的**语义示例**。它展示目标产品体验，不代表当前 OpenDesk 已实现该元数据解析或 GM 兼容。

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

完整语义是：安装并启用 → 打开匹配网页 → 在指定时机运行 → 网页出现按钮 → 点击时执行本页逻辑。脚本初始函数返回后，按钮和事件仍可存在；不能按一次短 RPC 已完成就认为页面脚本生命周期结束。

油猴类最小产品闭环应明确：脚本安装/保存与版本、启停、URL 匹配/排除、注入时机、frame 范围、执行世界、每文档实例、防重复注入、日志与错误，以及升级和卸载后的行为。

自动匹配执行必须基于预先批准的脚本与站点范围，不要求每次刷新都重新点运行，也不允许匹配规则本身自动授予特权。SPA 路由变化与完整文档导航须分开定义，不能默认每次路由变化重注入。

### 三项不同承诺

- **油猴类使用体验**：安装脚本后在匹配网页运行、增强网页。
- **用户脚本格式/GM API 兼容**：@match、@run-at、GM.* 等逐项合同与兼容测试。
- **完整生态兼容**：现有第三方脚本、依赖、更新与执行世界行为的兼容。

第一项可以作为产品目标；第二、三项不能由第一项推导。GM_setValue 的按脚本存储与 AppStorage 的历史命名空间也不能只换函数名。

## 5. 服务语义：为自动化、用户脚本和网页集成提供能力

在当前已安装并获准 Page SDK 的网页主世界中：

```js
const sdk = globalThis.OpenDeskSDK;
if (!sdk) throw new Error('请先通过扩展工具安装并授权 SDK');
await sdk.ready();
const response = await sdk.axiosx.get('https://api.example.test/status');
console.log(response.status, response.data);
```

URL 为占位示例，须替换为获准的测试地址。语义是“来源网页 A 请求扩展访问获准接口 B，结果返回 A 的这次调用”。ready 可能复用 Hello，不能代替本次授权检查。

Controller 内也能使用服务外观，但其身份和命名空间由运行上下文决定。页面用户脚本将来可以获得对应的受控服务适配；不能通过把 MAIN 世界的 Page SDK 直接暴露给所有脚本，就宣称完成按脚本隔离。

[SDK entry](../../../src/framework/sdk/entry.js)、[服务合同](../../../src/framework/sdk/registry.js)、[Controller Worker](../../../src/scripting/sandbox/worker-runtime.js)。

## 6. 四个必须独立记录的维度

| 维度 | 可选情况 | 不能混淆 |
|---|---|---|
| 程序来源 | 保存、导入、可信工具临时调试 | 有临时脚本需求不等于普通网页可提交后台任意代码；运行前冻结输入 |
| 触发方式 | 手动、页面按钮、网址匹配、事件 | 自动匹配不等于自动授权；F12 不额外授予后台权限 |
| 执行环境 | Controller Worker、页面 USER_SCRIPT、明确批准的 MAIN | 有 document 的页面脚本不能被强制塞入无 DOM 的 Worker |
| 能力范围 | DOM、ChromePage、HTTP、存储、通知等 | API 存在不等于当前身份有权调用 |

来源文档 A、自动化目标文档 T、网络目标 origin B 也是不同对象。@match 指定脚本适用网页；network target 指定可请求哪里；二者都不代替实际 tab/frame/document 的校验。

## 7. 共同底座，不同生命周期与信任边界

| 对象 | 身份与生命周期 |
|---|---|
| Controller 任务 | run + epoch + 固定代码版本 + 目标；成功、失败、停止、未知效果及资源回收 |
| 页面用户脚本 | 可信 script identity + revision + 文档实例；装载、活动、停用与文档退出 |
| Page SDK 请求 | 原始来源文档 + grant + request/digest；请求结果与交付检查 |

CURRENT Page SDK 使用来源文档/origin 授权，不是脚本级授权。TARGET 用户脚本的可信身份必须由安装/准入与绑定通道证明，不能相信网页消息里的 scriptId；MAIN 世界共享代码也不具有天然的脚本间隔离。

统一持久化、协议、authority 和 driver，不意味着所有脚本都占用同一个长任务 slot、使用同一存储键空间或处于同一个执行世界。页面内直接 DOM 修改不经过每次后台准入，不能宣称获得与受控 ChromePage 命令相同的逐动作日志或强制停止能力。

禁止高权限扩展上下文任意 eval，不等于禁止用户提供的 JavaScript。用户脚本能力通过符合平台要求的 userScripts 等受控路径承接。unregister 不能被解释为撤销已发生的页面效果；页面脚本停用必须分别描述未来注入、特权服务拒绝和已运行页面逻辑的清理限制。

## 8. 当前状态与下一步

| 主线 | 当前证据 | 后续决定 |
|---|---|---|
| Puppeteer 风格 Automation | ChromePage、context、Controller、固定操作、页面计算路径已存在 | 保留并按旧语义/目标文档/真实效果验收 |
| 页面用户脚本 | 旧项目有页面应用脚本注入；新项目有 userScripts 页面计算机制 | 不能算完整管理器；应补设计与独立用户链验证，不隐去此核心范围 |
| Page SDK / services | 独立 SDK 与后台服务已实现；P1 候选有 A/B 批准 UI | 完成同包真实调用验证，不等于用户脚本产品已完成 |
| 网页按钮启动完整任务 | 旧 raw executeScript 有启动意图，但没有可靠整段结果协议 | 保留场景，通过受限脚本引用与现有运行管理承接 |

先完成正在推进的 P1 授权/服务链及 ChromePage 对照验证，不与其产品写入竞争。随后以“安装一个只修改 DOM 的脚本 → 匹配网页自动装载 → 刷新与停用”证明页面用户脚本闭环，再验证它使用受控服务和按脚本隔离；不自动开启新阶段产品实现。

## 9. 文档与证据入口

| 文档 | 作用 |
|---|---|
| 本 README | 浏览器框架定位、两类脚本运行模型、语义调用 |
| [Legacy](legacy-src-bex-framework.md) | 旧 ChromePage、服务桥、脚本启动与页面注入事实 |
| [CURRENT / TARGET](current-and-target-framework.md) | 现有组件、目标边界、状态 owner、验收切片 |
| [迁移地图](legacy-to-target-map.md) | 旧能力逐项决定；不能把限定拒绝算作正向迁移成功 |
| [第三方库迁移双表](third-party-library-map.md) | Legacy 加载环境、旧/新用户功能迁移、证据分层和 UNKNOWN |
| [页面脚本与依赖决策](script-runtime-and-dependencies.md) | R3 决策 ID、USER_SCRIPT world、安全/依赖/停止边界 |
| [R3 实施状态](implementation-status.md) | 最新 R3 独立候选的真实实现、未通过事项与交接 |

有效 Contracts/Invariants 仍由已批准合同与源码 schema 负责；[机器账本](../../framework/source-compatibility-ledger.json) 保留迁移 ID；tests/evidence 负责真实验证。首页修订不删除来源事实、不将候选自动批准为产品合同。

固定来源：Legacy `todo-user@0dc7b07959f762e5be8f2f3847a71dc8c4b16aa5`；主线文档修订前 `opendesk-browser@bb2038f992b1ad79311fc8436433a655f76ff735`（产品源码来自此前 6214b5e）；本轮观察到 P1 候选 `426409791a35acb6a6e5eb3f6fcc8b0600f562b5`。38763c7 到该候选的后续差异为构建/测试相关，不能据此增加本轮原生 PASS。本轮未全读大型 ledger，未执行浏览器验收。

官方依据：[Puppeteer Page](https://pptr.dev/api/puppeteer.page)、[Page.content](https://pptr.dev/api/puppeteer.page.content)、[Tampermonkey 文档](https://www.tampermonkey.net/documentation.php?locale=en)、[Chrome userScripts](https://developer.chrome.com/docs/extensions/reference/api/userScripts)、[Content scripts 与执行世界](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)。
