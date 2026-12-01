# GOAL：OpenDesk Browser · TabShelf R1.4 — 原生右键入口、正式交互预览 HTML 与真实收纳业务端到端实现

**任务 ID：** `OD-TAB-SHELF-R1.4-PREVIEW-TO-PRODUCTION`  
**正式仓库：** https://github.com/shopable-ai/opendesk-browser  
**唯一分支：** `main`  
**本地工作区：** `/Users/shopme/Documents/workspace/opendesk-browser`  
**正式产品：** TabShelf / 标签收纳  
**项目 ID：** `tab-shelf`  
**唯一业务 owner：** `projects/tab-depot/`  
**核心交互预览：** `projects/tab-depot/preview/index.html`  
**任务性质：** 已确认的浏览器原生菜单 POC → 正式交互预览 → 实际浏览器预览验收 → 固定可信宿主接入 → Sidebar Tool 业务实现 → Chrome 实测 → 交付。

---

## 0. 本轮到底要完成什么（不得偏题）

用户已经下载并加载独立 POC ZIP，**亲自确认 Chrome 浏览器顶部标签栏右键菜单成功出现自定义菜单项**。因此：

- 原生 `contexts: ["tab"]` 菜单“能够出现”这一点已获得用户实际验证反馈，不要再把“重新做一个独立 POC”当作本轮主要任务。
- 将该证据标记为 `USER_CONFIRMED_CHROME_TAB_CONTEXT_MENU_VISIBLE`，不是 Codex 独立执行的 `CHROME_RUNTIME_PASS`。
- 用户尚未明确报告多选、右键未选中标签页、Side Panel 自动打开和收纳业务已经通过；这些仍需分别核实。
- 不要重复实现 POC；不要把 POC 的独立 Manifest 当作 OpenDesk 正式 Manifest。
- 不要只修改需求文档或只给新计划。

**本轮最终目标是把 TabShelf 做成真正可使用的 OpenDesk Sidebar Tool：**

1. 用户在浏览器顶部标签页右键，出现一个 TabShelf 原生菜单入口。
2. 点击菜单后，直接打开当前窗口的 OpenDesk Side Panel，并把本次右键目标、当前窗口及原生多选上下文安全交给 TabShelf。
3. 用户可以收纳当前窗口全部、左侧所有、右侧所有、原生多选网页或当前网页。
4. 用户选择新主题或追加到已有主题；不要求原网页预先加入 Chrome Group。
5. 默认仅保存；用户明确选择并确认后才允许保存并关闭。
6. 主题列表采用统一行高，点击主题原位展开查看网页，不强制进入独立详情页。
7. 恢复时默认普通标签页打开；用户可选将恢复的网页创建为同名 Chrome 原生 Group。
8. 交互预览 HTML 必须先完成、实际点击验收并提交，再按该预览实现正式代码；正式 UI 不得偏离已经验收的交互合同。
9. 完成实际代码、定向测试、构建及真实 Chrome 验收；未能实测的项目明确标记，不虚构完成。

**这是“预览先行、代码随后、同一任务端到端交付”，不是再次只做 POC，也不是只交付 HTML。**

## 1. 仓库与并行工作保护

严格读取并执行：

- `AGENTS.md`
- `.agents/skills/opendesk-ui-preview/SKILL.md`
- `.agents/skills/opendesk-sidebar-tool-dev/SKILL.md`
- `docs/api/sidebar-preview-kit.zh-CN.md`
- `docs/api/sidebar-tool-development.zh-CN.md`
- `docs/api/sidebar-tools.zh-CN.md`
- `docs/api/browser-sdk.zh-CN.md`
- `docs/architecture/extension-project-layout.zh-CN.md`
- `docs/architecture/sidebar-tool-navigation-contract-r1.zh-CN.md`
- `projects/tab-depot/REQUIREMENTS.zh-CN.md`
- `projects/tab-depot/experiments/tab-context-menu-poc/README.zh-CN.md`
- `projects/tab-depot/experiments/tab-context-menu-poc/POC_STATUS.txt`
- 当前正式 `manifest.json`、Side Panel Host、Service Worker、Browser SDK Registry、相关 Host/Authority/权限测试。

执行规则：

- 先核对本地工作区、分支、HEAD、远端 main、git status、未提交差异和目标文件归属。
- 只允许在现有 `main` 分支实施；不创建分支、worktree 或 PR。
- 不覆盖、不清理、不回滚其他 Agent 或用户的未提交工作。
- 如果目标文件有并行编辑，先识别 owner 和重叠范围；不冲突的工作继续。
- 不使用破坏性 reset/clean、强推或未经核实的覆盖。
- 只修改 TabShelf 及其必需的固定可信宿主接线；不顺手重构其他扩展。
- 每个阶段形成可复核 Git diff、测试结果和提交；预览阶段先提交，正式实现阶段再提交。
- 如果远端 main 在执行期间前进，先核对并安全续接，不丢失任何并行提交。

## 2. 已确认的官方 API 与现有 OpenDesk 架构事实

### 2.1 Chrome 原生标签栏右键菜单

官方接口是真实存在的：

```js
chrome.contextMenus.create({
  id: "opendesk.tabshelf.collect",
  title: "TabShelf · 收纳标签页",
  contexts: ["tab"]
});
```

Chrome 150 起支持 `contexts: ["tab"]`。POC 的单一菜单项已经由用户在真实浏览器中确认成功出现。

官方文档：

- https://developer.chrome.com/docs/extensions/whats-new?hl=en
- https://developer.chrome.com/docs/extensions/reference/api/contextMenus
- https://developer.chrome.com/docs/extensions/reference/api/tabs
- https://developer.chrome.com/docs/extensions/reference/api/sidePanel
- https://developer.chrome.com/docs/extensions/reference/api/permissions
- https://developer.chrome.com/docs/extensions/reference/api/commands
- https://developer.chrome.com/docs/extensions/reference/api/tabGroups

注意：Chrome 150 早期版本曾有多个 `tab` context 菜单项的崩溃问题，Chromium issue 514442561 记录在 150.0.7861.0 验证修复。首版只创建**一个顶层菜单项**，范围选择放在侧栏，不先创建多级菜单或多个顶层 tab 菜单。

### 2.2 现有 OpenDesk 代码不是空白，需要复用并明确边界

当前仓库已存在：

- 根 `manifest.json` 的 `minimum_chrome_version` 为 138。
- `contextMenus` 已位于 `optional_permissions`。
- `tabs` 和 `sidePanel` 已是现有权限。
- 根 Manifest 当前没有 `commands` 字段；仍须搜索其他构建入口及项目是否已消费 commands。
- `src/platform/chrome/context-menus.js`、`src/entrypoints/context-menus.js` 已有受信任菜单 Host。
- 现有 Browser SDK 的 `browser.contextMenu.*` 主要是网站正文中的 `page/selection/link` 菜单合同；它依赖真实网页 contextmenu、Page Relay、documentId、Origin/site grant 和页面 launch ticket。
- 现有 `browser.tabs.create/activateOwned/getOwned/listOwned/removeOwned` 仅操作本工具创建并持有的 opaque TabRef；`listOwned` 不是查询当前窗口全部标签页，`removeOwned` 不能用来关闭用户原本打开的任意标签页。
- 现有 `browser.sidePanel.openSelf` 是工具内部真实用户点击的可信打开流程，不等于原生标签栏菜单事件的入口。
- 现有 Side Panel 工具运行在 opaque-origin sandbox，不能直接调用 `chrome.*`；可信 Side Panel Host / 固定 Background 才能执行原生能力。
- 现有菜单 Host 已有“在 contextMenus.onClicked 用户手势中先同步调用 sidePanel.open、之后才进行异步工作”的模式，可以作为架构参考。

**必须遵守的边界：**

1. 不得简单地把 `"tab"` 加进现有第三方 Sidebar Tool 的 `contributes.contextMenus.contexts` 白名单，就宣称 TabShelf 已接通。当前通用 page 菜单的文档身份/网站授权/selection ticket 语义与浏览器标签栏 tab context 不同。
2. 不得把 tab strip 菜单伪装成网页正文菜单；不得依赖 Page Relay 的 contextmenu 事件来推断标签栏目标。
3. 不得使用不存在的 `info.selectedTabs`、`tab.selectedTabs` 等字段。
4. `contextMenus.onClicked(info, tab)` 的 `tab` 是右键发生位置的目标 Tab。多选集合必须使用真实查询：
   `chrome.tabs.query({windowId: tab.windowId, highlighted: true})`。
5. 使用 `Tab.highlighted`，不使用已弃用的 `selected`。
6. 不得把现有 TabRef-owned Browser SDK API 用于任意用户标签页。
7. 不得把 `chrome.*`、任意 tabId 或原生 Host 对象暴露给动态 Sidebar Tool 沙箱。
8. 不得将 TabShelf 特定业务判断塞进通用 Browser SDK，除非先证明是跨工具通用缺口并经过独立接口/权限审查。

**预期安全方向：** TabShelf UI 继续作为正常 Sidebar Tool；需要读取/保存/关闭用户任意标签页的能力，由 `projects/tab-depot/trusted/` 中的 TabShelf 专属受审服务实现，并通过现有固定 Host / Service Worker 入口作最小接线。具体接线位置必须先审计真实调用链，再决定最小改动；不预先假定某个函数或 API 已存在。

### 2.3 兼容与权限

- 不提高 OpenDesk 全局最低 Chrome 版本 138。
- Tab strip 菜单只有 Chrome 150+ 实际接受 `contexts: ["tab"]` 时才启用；通过真实 `contextMenus.create` callback / `runtime.lastError` 判断，不用 UA 字符串猜测能力。
- `contextMenus` 是 optional permission。用户在 TabShelf 中明确启用该功能时，复用现有可信权限申请流程；若确实缺少合法入口，再实现最小固定可信点击入口。不得在安装时静默请求权限。
- 用户拒绝权限、浏览器不支持、菜单注册失败时，TabShelf 其他本地功能仍可用；显示简短原因，并保留侧栏手动收纳入口。
- 不得为了 TabShelf 修改所有用户的扩展权限或新增 `<all_urls>`。
- Edge 的 `tab` context 支持必须独立验证；不得仅因 Edge 基于 Chromium 就宣布通过。

## 3. Phase A：先完成正式交互预览 HTML（必须先于正式业务代码）

### 3.1 正式交付物

必须先创建或更新：

`projects/tab-depot/preview/index.html`

并同步：

`projects/tab-depot/REQUIREMENTS.zh-CN.md`

使用正式 `opendesk-ui-preview` Skill 和 `scripts/sidebar-preview-kit.mjs` 生成器。先用唯一新输出目录执行：

```sh
node scripts/sidebar-preview-kit.mjs create --out artifacts/sidebar-preview-kit/tab-shelf-r14 --title "标签收纳"
```

只在生成预览允许编辑的应用区和 `/* DESIGN_APP_BEHAVIOR */` 标记之后修改工具模拟逻辑；保留正式浅色宿主、真实导航/工具栏、CSP、Tokens、共享 CSS、源身份与受保护区域。不得另造第二套设计系统、不得手改共享宿主 CSS、不得添加 CDN、外部字体、远程图片、第三方 UI 依赖、inline style 或 inline event handler。

正式生成器产物经过交互完善和 `check` 后，将**完全相同的已检查 HTML 字节**作为 `projects/tab-depot/preview/index.html`，再次运行：

```sh
node scripts/sidebar-preview-kit.mjs check projects/tab-depot/preview/index.html
```

同时保留生成器的 manifest、components、prompt 等证据。若生成器失败，先修复真实环境/输入问题；不能用手写近似模板冒充正式生成器产物，也不能降低 checker 门槛。

### 3.2 预览中必须完整体验的用户路径

**浏览器外部模拟区（明确标记为 Mock，不属于正式工具 UI）：**

- 显示一排模拟浏览器标签页。
- 支持 Command/Ctrl 多选与 Shift 连续选择的模拟。
- 支持在某个模拟标签页上右键，显示一个模拟原生菜单项「TabShelf · 收纳标签页」。
- 点击后模拟原生菜单回调并打开侧栏预览，传入右键目标、windowId、index、highlighted 集合。
- 支持模拟右键已选中标签页、右键未选中标签页两种情况。
- 支持模拟 Chrome 150+ 可用、旧版本不支持、optional permission 未授权/拒绝等状态。
- 必须明确写明：HTML 中的浏览器菜单是视觉/行为 Mock，不是真正 Chrome 原生菜单；原生菜单真实出现已由用户的 POC 验证，后续由实际 Chrome 验收。

**正式工具区域（侧栏业务 UI）：**

1. 首屏不重复 TabShelf 标题、宿主返回按钮或宿主工具名称。
2. 顶部提供紧凑的「收纳当前窗口 · N」主入口及范围选择。
3. 范围必须有：当前窗口全部、左侧所有、右侧所有、原生选中页、当前页。
4. 左右侧范围以用户右键的标签页为锚点，明确说明不包含锚点本身。
5. 显示本次收纳的真实模拟来源和数量；如果右键目标不在 highlighted 集合，不能悄悄把不一致的旧多选集合当作目标。
6. 可选择新主题或追加到已有主题；追加时默认选择当前主题；没有主题时提供明确的新建入口。
7. 当前页收纳不是首页的主要按钮；通常应追加到已有主题或由最近使用主题提供默认值，不要为单页操作自动创建大量主题。
8. 默认「仅保存」；「保存并关闭」必须二次确认，明确列出保存、关闭、保留、跳过数量。
9. 固定标签页、重复 URL、不支持恢复的页面、页面已变化、未保存成功的页面均不得被关闭。
10. 模拟写入失败、部分写入失败、结果未知、读取失败、恢复失败、Chrome 不支持和权限拒绝。
11. 未知结果不自动重放关闭；必须有核对结果入口。
12. 搜索主题、新建、重命名、删除主题；删除只删 TabShelf 记录，不关闭浏览器标签页。

**主题列表：**

- 采用主题行原位展开，不把独立详情页作为默认路径。
- 默认同一时间只展开一个主题。
- 点击主题行或箭头展开；折叠时保持紧凑。
- 展开后默认展示前 5 个网页，可继续展开剩余网页。
- 网页显示图标占位、标题和域名；默认不显示冗长完整 URL。
- 点击网页标题可恢复单个网页；提供打开全部。
- 管理模式下才显示多选、全选、批量恢复、删除、排序等批量操作。
- 支持单条上下移动、移除；主题重命名和删除。
- 不要在正常浏览态常驻大量复选框、编辑、删除按钮。
- 所有同级主题行、网页行、展开操作行使用统一 40px 行高；同一层级 padding/gap 一致；禁止某几行因图标按钮、标题换行或状态文案产生不同高度。
- 长标题/长域名使用省略或换行策略，不得撑破 320–400px。

**恢复：**

- 默认恢复为普通标签页，不要求使用 Chrome Group。
- 单个、选中部分、整个主题均可恢复。
- 默认恢复到当前窗口。
- 当前窗口已经存在相同 URL 时默认跳过并显示数量；单页可明确选择仍然打开。
- 部分创建失败不影响其他页面；失败记录保留。
- 提供可选「恢复为浏览器分组」：将本次成功恢复的标签页创建为同名 Chrome Group；不支持或失败时保留普通标签页并清晰反馈。
- 保存网页时不要求原网页属于 Chrome Group；已存在原生分组只是标签页的当前组织状态，不是 TabShelf 保存前置条件。

**快捷键说明：**

- 预览中提供紧凑的快捷键说明入口。
- 显示「快捷键由 OpenDesk 全局 commands 统一管理，可在 chrome://extensions/shortcuts 配置」。
- Ctrl/Command + Shift + 方向键可作为候选设计展示，但标记为待真实平台冲突验证，不得假装已经绑定。
- 未配置的快捷键必须显示「未设置」，不能展示虚构的实际生效状态。
- 优先考虑一个「打开 TabShelf 收纳面板」快捷键，再由侧栏选择范围；四个方向快捷键只有在全局名额、OS 冲突和现有消费者审计通过后才启用。

### 3.3 预览验收

必须用真实离线 Chromium/Playwright 对最终 HTML 字节执行交互，不只检查源码或截图：

- 右键 Mock → 收纳面板打开。
- 原生多选/当前页/左右侧/窗口全部的范围和数量。
- 新主题、追加已有主题、默认最近主题。
- 仅保存、保存并关闭确认、取消。
- 固定、重复、不支持、页面变化、写入失败/未知时保护。
- 主题展开/收起、查看剩余、单页恢复、批量恢复、排序、管理模式、删除。
- 普通标签页恢复与恢复为分组。
- 快捷键帮助、未配置状态。
- 320/360/400px 和 PC 预览布局。
- 键盘、Escape、焦点恢复、状态播报。
- 无外部网络请求、无控制台异常、无横向溢出。

先完成预览 HTML、检查器、交互测试、截图和自评，再**先提交预览阶段**。在正式代码实现前，最终报告中必须给出已提交的 HTML 路径和可直接打开的 GitHub 文件链接。不得以聊天代码、图片或另一个下载包代替正式 HTML。

## 4. Phase B：正式实现前的架构审计（不可跳过，但不得重复大规模研究）

基于最新 main 的实际源码，写出一份短小、可核验的实现决策，至少回答：

1. 现有 `src/platform/chrome/context-menus.js` / `src/entrypoints/context-menus.js` 能复用什么？
2. 现有 Browser SDK page context menu 为什么不能直接等同 tab-strip context？
3. 现有 `browser.tabs.*` 为什么不能用来枚举/关闭任意用户标签页？
4. `sidePanel.open` 的真实用户手势调用位置在哪里？如何保证在第一个 await 前调用？
5. 当前 Host 如何验证 Sidebar Tool 安装身份、包摘要、启停、撤权代际？
6. TabShelf 的专属可信服务放在哪个固定入口最小接线？
7. 菜单点击的请求上下文怎样安全传递给刚打开的 Side Panel，如何解决“侧栏先加载、请求数据后写入”的竞态？
8. Service Worker 休眠/重启后如何恢复或让过期请求安全失效？
9. 关闭任意用户标签页需要哪个专属受审操作？为何不能调用 `removeOwned`？
10. 本机数据使用现有哪一个工具隔离存储合同、ETag/CAS 和读回验证？

**架构决策要求：**

- TabShelf 是 Sidebar Tool，业务 UI 使用现有 `OpenDeskTool.request` / 已批准 SDK；沙箱不能直接使用 `chrome.*`。
- 若现有公开 SDK 没有“用户任意标签页快照/收纳/关闭”的能力，不得把它谎称成已支持。
- 新增能力优先作为 TabShelf 专属固定可信服务，不开放通用 `tabs.queryAll`、`tabs.removeAny` 或任意 tabId API 给所有工具。
- 若必须改 `src/`，记录缺失的公开能力、可复现缺口、跨工具价值、最小接口/权限/测试和安全影响；只做必要接线，不重构 Browser SDK。
- 不复用现有 page-context launch ticket 的 documentId/site-selection 语义来存 tab-strip 请求；建立独立、短期、一次性、带请求 ID 的 TabShelf launch context。
- 点击原生菜单后必须在事件回调内**同步直接调用** `chrome.sidePanel.open({windowId: tab.windowId})` 或经官方合同验证的精确 tab/window 目标；在此调用之前不得 await 权限、存储、工具安装或标签页查询。
- Side Panel 请求交付要处理时序竞态：侧栏先加载、后台后写入；用有界 pending/ready 握手或等效方案。请求应绑定 windowId、clickedTabId、tab 索引、highlighted IDs、创建时间、唯一 requestId、工具安装身份/版本/包摘要/撤权代际，并在短 TTL 后过期、单次消费。
- 不允许请求串到其他窗口、其他工具实例、重装后的新工具或下一个用户。
- 不使用 `contextMenus.removeAll()`；菜单注册只创建/更新/移除自己唯一的 ID，不能删除其他 OpenDesk 工具菜单。
- 仍只注册一个 TabShelf 顶层 `contexts: ["tab"]` 菜单项；不要先做多个菜单项。
- 权限申请必须复用现有可信点击与 optional permission 合同；用户拒绝后侧栏手动入口仍可用。

### 4.1 原生多选与范围解析规则

使用真实 `tab` 事件参数作为右键锚点：

- `clickedTab`：`contextMenus.onClicked(info, tab)` 第二参数。
- `highlightedTabs`：`chrome.tabs.query({windowId: tab.windowId, highlighted: true})) 的实际回执。
- 不得用 `info.selectedTabs`、`tab.selectedTabs` 或网页 DOM 推测。

先在用户实际 Chrome 中核对：

- 右键已选中标签页时，highlighted 集合是否保留。
- 多选状态下右键未选中标签页时，Chrome 实际怎样改变 highlighted 集合。
- 点击菜单后查询结果是否仍与实际 UI 一致。
- 同窗口与其他窗口是否隔离。

业务安全规则：

- 当前页范围始终指向右键目标。
- 左侧/右侧范围始终以右键目标 `index` 为锚点，并明确不含锚点。
- 当前窗口全部仅包含该 `windowId`。
- 原生选中范围只有在右键目标确实属于当前 highlighted 集合且实测语义可靠时才直接使用全部集合。
- 若右键目标不在 highlighted 集合，或浏览器行为无法可靠确认，不得静默收纳旧的多选集合；默认回退到右键目标单页，并在 UI 提示“右键目标不在当前多选中，请重新选择”。
- 收纳快照按真实 Tab ID 和 windowId 建立，不按标题/URL 猜测身份。

### 4.2 标签页分类和保护

至少区分：

- 普通可恢复 HTTP(S) 网页。
- 固定标签页。
- 当前窗口已存在的重复 URL。
- Chrome/Edge 内部页、扩展页、DevTools、受限页。
- 文件 URL（若支持，必须核实用户的 file access 和 tabs.create 实际行为；否则明确跳过且保留）。
- 空白页或无效 URL。
- 页面在收纳期间导航/关闭/替换。
- 已属于原生 Chrome Group 的标签页。

不得把无法可靠恢复的内部页加入关闭候选。固定标签页默认只保存元数据或跳过，绝不自动关闭。原生 Group 是可选元数据，不是 TabShelf 主题的替代物。

## 5. Phase C：正式 Sidebar Tool 和受信任业务代码

正式业务 owner 固定为 `projects/tab-depot/`，按实际规范创建最小结构，不复制 POC 为生产工具：

- `tool.config.json`
- `README.zh-CN.md`
- `src/index.html`
- `src/main.js`
- `src/style.css`
- 必要的 `trusted/` 固定受审服务
- `tests/` 项目定向测试
- `preview/index.html` 正式可点击预览
- 必要的验收记录与决策文档

必须使用正式工具 ID `tab-shelf`，不得创建同 ID 第二份 owner。版本号按仓库当前工具配置规范选择，不复用虚构旧版本。

### 5.1 右键入口

- 用户主动开启 TabShelf「标签栏右键菜单」功能。
- 若 `contextMenus` 权限已授予，不重复请求；若未授予，从现有可信 UI 点击入口申请。
- 用户同意且 Chrome 接受 `contexts: ["tab"]` 后注册唯一菜单项「TabShelf · 收纳标签页」。
- 点击菜单后直接打开对应窗口的 Side Panel，并安全传递本次 launch context。
- 用户停用 TabShelf、卸载、撤权或取消菜单功能时，只移除自己的菜单项和自己的 pending ticket。
- Chrome <150、API 不支持或注册失败时，显示兼容性状态，保留扩展中心/侧栏手动收纳入口；不得影响其他 OpenDesk 功能。

### 5.2 收纳面板

侧栏收到 launch context 后预填范围：

- 右键目标是 highlighted 多选中的成员且多选数量大于 1：默认选中页。
- 否则默认当前页。
- 用户可以切换当前窗口全部、左侧、右侧、选中、当前页。
- 侧栏显示锚点标签页标题、目标数量、固定/重复/不支持数量。
- 选择新主题或已有主题；默认最近使用主题；用户可以改选。
- 默认仅保存；保存并关闭必须二次确认。

### 5.3 本地主题数据

本地优先，不登录、不上传、不云同步。

按现有工具隔离存储、schema、ETag/CAS、大小限制和迁移合同实现。建议数据模型（以实际规范调整）：

```ts
type TabShelfData = {
  schemaVersion: 1;
  revision: number;
  lastUsedTopicId: string | null;
  topics: Array<{
    id: string;
    name: string;
    createdAt: number;
    updatedAt: number;
    tabs: Array<{
      id: string;
      url: string;
      title: string;
      domain: string;
      originalIndex: number;
      pinned: boolean;
      originalGroup?: { title: string; color?: string } | null;
      savedAt: number;
    }>;
  }>;
};
```

- 精确 URL 去重，默认只在目标主题内去重；同 URL 可存在于不同主题。
- 保留网页顺序。
- 标题和域名只用于 UI；默认不显示完整 URL。
- 不保存网页正文、Cookie、登录凭据、浏览记录或账号信息。
- 记录数/字节数遵循现有 Sidebar Tool 存储上限。
- 写入必须 CAS；写入后独立读回并校验主题 ID、URL、顺序和条目数。
- 写入失败、结果未知或读回不一致时禁止关闭原标签页。

### 5.4 保存并关闭的安全事务

必须实现受信任的两阶段保护：

1. UI 明确选择「保存并关闭」，显示保存、关闭、保留、跳过数量。
2. 用户二次确认。
3. Host 核验 launch request 仍有效、工具身份未变、原 Tab ID/Window ID 仍存在。
4. 先完成主题持久化写入和独立读回确认。
5. 再逐个核验待关闭的原标签页：ID、windowId、URL、index/目标快照、pinned 状态没有发生不允许的变化。
6. 只关闭确认保存成功且当前仍匹配的非固定、可恢复网页。
7. 页面变化、固定、重复、不可恢复或任何验证失败的页面保留，并报告原因。
8. 部分关闭失败时逐项报告；未知结果不自动重试，不得通过重新点击造成重复关闭。
9. 任何存储写入失败、unknown 或 readback 不一致，关闭数量必须为 0。

禁止把保存成功 Toast、Chrome API 调用 Promise resolve 或本地 UI 更新当作持久化成功证据。

### 5.5 恢复和原生分组

- 默认普通标签页恢复到当前窗口；批量恢复不强制改变当前活动标签页。
- 单页恢复可激活新标签页；批量恢复默认后台创建并保持用户当前焦点。
- 当前窗口已有相同 URL 默认跳过；显示跳过数。
- 一个网页恢复失败不能阻断其他网页。
- 用户可主动选择「恢复为浏览器分组」；只对本次成功创建的 Tab IDs 调用官方 `chrome.tabs.group({tabIds})`，再用 `chrome.tabGroups.update(groupId,{title: topic.name, color: ...})` 设置同名分组。
- 分组失败时已创建网页仍保留为普通标签页，不删除主题记录、不重复创建。
- 不要求保存前存在 Chrome Group；用户不使用 Group 也能完整使用 TabShelf。
- 恢复时不自动覆盖现有 Group，不移动不相关标签页。

### 5.6 快捷键

- 先审计仓库所有现有 `commands` 使用者和最终 Manifest 合并方式。
- Chrome commands 是整个 OpenDesk 扩展共享资源，不是 TabShelf 独占四个名额。
- 不得直接假设 Ctrl+Shift+Left/Right/Up/Down 在 macOS、Windows、Linux 都可用。
- 优先实现一个「打开 TabShelf 收纳面板」命令；如四个方向快捷键没有冲突且剩余名额允许，再评估：
  - Left：收纳右键锚点左侧所有标签页
  - Right：收纳右键锚点右侧所有标签页
  - Up：收纳原生选中标签页
  - Down：收纳当前窗口全部标签页
- 实际键位必须遵循 Chrome `commands` manifest schema、平台映射和用户快捷键设置；Mac Ctrl/Command/MacCtrl 语义必须分别验证。
- 用户可在 `chrome://extensions/shortcuts` 修改；工具只能读取并显示实际生效绑定，不能声称能任意修改用户快捷键。
- 若冲突或名额不足，保留一个打开面板命令或不启用快捷键，核心右键和侧栏功能不能被阻断。

## 6. 正式代码测试与真实浏览器验收

### 6.1 自动化测试

根据实际改动选择必要测试，不默认全仓无关测试。至少覆盖：

- Tab Context Menu 注册/更新/撤销/权限拒绝/旧版本失败。
- 唯一菜单 ID，不调用 removeAll，不删除其他工具菜单。
- onClicked 目标 Tab 和 windowId。
- highlighted 查询与右键目标一致/不一致两类行为。
- 左右侧 index 边界、当前窗口隔离。
- Side Panel 打开必须同步发生在真实用户菜单回调中。
- launch ticket 单次消费、TTL、跨窗口/跨工具/撤权/重装拒绝。
- Service Worker 休眠/重启与侧栏先加载的竞态。
- 工具安装/启用/禁用/卸载/版本更新/包摘要/撤权代际。
- 存储 CAS、写入失败、unknown、读回不一致。
- pinned、duplicate、unsupported、changed tab 不关闭。
- 保存成功后只关闭准确的原 Tab IDs。
- 部分关闭失败、unknown 不自动重试。
- 单页/部分/全部恢复、重复 URL 跳过、部分失败。
- 普通恢复和创建同名原生 Group。
- Edge/Chrome 兼容回退。
- 快捷键声明、现有 commands 名额与映射。
- Sandbox 不能直接访问 chrome.*；Host 不接受伪造 tabId、toolId、packageHash、windowId 或 requestId。

### 6.2 必须运行的验证

- TabShelf 项目定向 Node tests。
- 正式 Preview Kit create/check。
- 预览最终 HTML 的离线 Chromium 交互测试。
- 正式 Sidebar Tool 的打包/配置校验。
- 相关固定 Host / Service Worker / 权限测试。
- 仓库 `npm run check`、`npm run build`、`npm run build:dev`、`npm run verify`（若触及对应构建入口，按 AGENTS/Skill 选择实际需要的命令）。
- 真实 Chrome 150+ 原生菜单→Side Panel→范围选择→保存→恢复链路。
- Edge 单独验证；没有真实 Edge 环境就标记 NOT_TESTED。

不要用 HTML Mock、Playwright DOM、模拟 Chrome API、单元测试或构建成功替代真实浏览器验收。

### 6.3 真实 Chrome 验收矩阵

| ID | 验收 |
|---|---|
| NATIVE-01 | 已确认的 tab 右键菜单仍可见，且只有一个 TabShelf 顶层入口 |
| NATIVE-02 | 用户点击菜单后当前窗口 Side Panel 真实打开 |
| NATIVE-03 | 右键目标 Tab ID / index / windowId 正确 |
| NATIVE-04 | 原生多选 highlighted 集合正确，右键未选中目标时按安全回退规则处理 |
| NATIVE-05 | 当前窗口、左侧、右侧、选中、当前页五种范围准确 |
| NATIVE-06 | 权限拒绝/撤权/Chrome 不支持时手动侧栏入口仍可用 |
| NATIVE-07 | 新建主题、追加已有主题、仅保存真实持久化 |
| NATIVE-08 | 保存并关闭确认后，只关闭准确保存且仍匹配的非固定标签页 |
| NATIVE-09 | 写入失败/unknown/页面变化时没有误关闭 |
| NATIVE-10 | 主题原位展开、查看网页、排序、删除、恢复单页/部分/全部 |
| NATIVE-11 | 普通恢复与恢复为同名原生 Group |
| NATIVE-12 | Service Worker 重启、Side Panel 关闭重开、窗口切换时无串单 |
| NATIVE-13 | 320/360/400px 侧栏真实显示无横向溢出，列表行高统一 |
| NATIVE-14 | 快捷键仅显示真实生效配置，不覆盖 OS/Chrome 快捷键 |
| NATIVE-15 | Edge 实际验证（无设备时 NOT_TESTED） |

## 7. 八专家评审与评分门槛

先完成 HTML 和真实业务，再评分。八个视角分别给 100 分：

1. 产品经理
2. UI 视觉设计专家
3. UX 交互设计专家
4. 浏览器工作流专家
5. 信息架构专家
6. 可访问性专家
7. 数据安全与异常交互专家
8. 反方评审专家

综合分为八项算术平均值，不是累加。正式设计与实现候选的目标：

- 每个维度均 ≥95。
- 综合平均 ≥95。
- 任何安全、误关闭、错误目标选择、伪造权限、跨窗口串扰问题均为阻断项，不可被平均分抵消。
- 每位专家必须指出实际页面/代码/测试中的缺陷、扣分原因和修复建议。
- 若只是模型多角色自评，必须明确写“模型自评”，不能冒充独立真人专家。
- 分数必须基于同一最终 HTML/源码 SHA、实际交互和测试证据；旧版本高分不能继承。
- 未达到 95 时继续迭代，不能通过删掉难测功能或降低验收标准提分。

## 8. 提交顺序与交付文件

### Preview 阶段先提交

- `projects/tab-depot/preview/index.html`
- `projects/tab-depot/REQUIREMENTS.zh-CN.md`
- 必要的 preview 测试脚本/截图/报告

完成 Preview Kit checker、实际离线浏览器交互测试和评审后，先提交 main。最终报告中给出可直接打开的 GitHub HTML 链接。这个阶段不等待用户重新描述需求，不重复旧 POC。

### Production 阶段随后实施并提交

- `projects/tab-depot/tool.config.json`
- `projects/tab-depot/README.zh-CN.md`
- `projects/tab-depot/src/index.html`
- `projects/tab-depot/src/main.js`
- `projects/tab-depot/src/style.css`
- 必要的 `projects/tab-depot/trusted/*`
- 必要的最小固定 Host / SW 接线文件
- `projects/tab-depot/tests/*`
- 更新后的 `REQUIREMENTS.zh-CN.md`
- 真实 Chrome 测试记录和截图/回执

不要将独立 POC 的 Manifest/Service Worker 直接复制进正式扩展。不要创建第二个 TabShelf owner。不要擅自发布 Chrome Web Store/Edge Add-ons，不要在未经审阅下静默安装正式包。

## 9. 最终报告必须回答

1. 用户确认的 POC 哪个事实已通过？哪些仍未测试？
2. 正式交互预览 HTML 是否已先完成、提交、可直接打开？
3. 最终采用什么右键/快捷键/侧栏操作方式？
4. 用户怎样收纳当前窗口、左侧、右侧、选中和当前页？
5. 主题为什么采用原位展开？行高和列表间距怎样统一？
6. 保存与关闭如何保证不误关？
7. 普通恢复和原生分组恢复如何选择？
8. 哪些正式业务代码已经实现，分别在哪些文件？
9. 现有 Browser SDK/Host 复用了什么？新增的 TabShelf 专属可信服务是什么？为何没有错误扩展通用 API？
10. 自动化测试、Preview Kit、Build、真实 Chrome、Edge 分别通过/失败/阻塞/未测多少？
11. 八维评分及算术平均是多少？是否全部 ≥95？
12. GitHub main 的预览提交 SHA 和正式实现提交 SHA 分别是什么？
13. 是否满足正式 TabShelf 功能验收？还有哪些真实设备/兼容性未完成？

### 终止条件

只有以下全部成立，才允许报告“TabShelf R1.4 本轮完成”：

- 正式交互预览 HTML 已提交且可实际打开、点击、离线运行。
- 预览和正式业务采用同一交互合同，核心流程没有漂移。
- 正式 Sidebar Tool 源码与必要的固定可信宿主服务已实现。
- 保存、关闭、恢复、分组、权限与异常保护的定向测试通过。
- 真实 Chrome 原生右键→Side Panel→真实标签页收纳/恢复完成验收。
- 关键安全负例无失败，所有未测项如实列出。
- 八维评审目标达到；如独立专家不可用，明确标注模型自评。
- main 提交与读回核验完成。

若真实 Chrome/Edge 环境受阻，不得伪称完整原生通过；继续完成可独立完成的预览、源码、Node/构建工作，并明确剩余阻塞。不得以“下一步计划”代替本轮已经授权的实际交付。
