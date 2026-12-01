# TabShelf R1.1 · 标签收纳交互设计与离线预览

任务：OD-TAB-SHELF-UI-PREVIEW-R1.1  
状态：**PREVIEW_CANDIDATE / OFFLINE_INTERACTION_VERIFIED / FORMAL_KIT_AND_REVIEW_GATE_PENDING**  
研究基线 main：87baf7eb68ca40aedec03a753c4f18e00f895a8c  
继承：[Tab Workspace R1 需求基线](../../docs/product/tab-workspace/REQUIREMENTS.zh-CN.md)。产品 ID 固定 tab-shelf。

## 目标与范围

收纳网页 → 组织主题 → 保存并关闭 → 按需恢复。独立 Sidebar Tool，扁平主题，默认本地优先、恢复到当前窗口；不做书签、完整会话、跨设备同步、多级目录、AI 分类。本轮仅设计预览，不接入真实 SDK、不安装或发布，不改公共框架。后续持久化须由受信宿主提供安全能力，不能把本页 Mock 当作正式存储或授权。

## 方案选择

概念阶段模型对三个方案按相同六维度主观比较（不是独立专家，也不是三套 HTML 实测）：

| 方案 | 效率 | 密度 | 学习成本 | 扩展性 | 安全性 | 窄栏适配 | 平均 |
|---|---:|---:|---:|---:|---:|---:|---:|
| A 主题优先 | 90 | 94 | 94 | 93 | 92 | 95 | 93.0 |
| B 当前窗口优先 | 89 | 83 | 86 | 89 | 93 | 81 | 86.8 |
| C 主题+快捷收纳 | 95 | 95 | 95 | 94 | 95 | 96 | 95.0 |

选择 C：无需切换到另一个标签页列表才知道保存入口，也不会把当前窗口几十页复制进首页。每个收纳范围直接进入一个保存面板。默认仅保存；危险的保存并关闭需显式选择及确认。A 缺少即时收纳的可发现性；B 把短期浏览器状态凌驾于持久主题目标。

## 交互决策（已落入候选）

- 首页：当前页／选中页 N／当前窗口 N 三入口，原生多选存在时突出选中页；搜索及新建图标，单行主题列表（名称、页数、恢复全部、更多）。初始五主题 8/12/6/15/3 页。空态及搜索无结果不同。
- 收纳：统一选择新主题/已有主题；在主题详情追加当前页时默认指向该主题。新主题名称可编辑，追加不覆盖。普通保存无阻断确认，保存并关闭才进入危险确认。显示保存、关闭、保留和跳过数量；固定、已重复、不可恢复页面保留原页。零可保存项禁止提交关闭。
- 详情：独立子视图，复用宿主返回位置；名称与域名双行，单独打开按钮、选择框及更多。全选/选中恢复/全主题恢复；更多支持上下移、删除、已打开页面明确选择仍然打开。主题重命名/删除；删除只删收纳记录，不关原页。
- 数据安全：按目标主题内精确 URL 去重，非 http(s) 跳过。正常保存先更新 Mock 存储、独立读回后再按原 ID/URL/固定状态关闭；固定始终保留。部分保存失败保守地保留所有原页；写入失败不改数据不关页；未知结果锁定写操作，核对读回但不重放关闭；模拟页面变化时放弃保存关闭。恢复跳过当前窗口已存在 URL，支持单项明确重复打开；部分恢复失败继续其他项、报告失败标题，不删记录。
- 所有操作在单一内存模型内，无真实浏览器标签页、账号、存储、网络请求。外部实验台模拟原生选择、当前页、宽度、初始/长列表及一次性故障。刷新或重置丢弃模拟数据。宽侧栏与 760px PC 候选共用业务模型；PC 采用单列放宽，未创建真实 app.html 路由。
- 迭代：实际截图核对后将首页双行压为单行，详情移除标题与图标重复打开操作，修正保存影响摘要换行，完善选择半选、原生选择模拟、未知结果独立读回、键盘宿主页签和恢复焦点。

## 可复现证据

候选：[preview/index.html](preview/index.html)  
测试：[preview/test_preview.py](preview/test_preview.py)  
候选 SHA-256：0aaf82625b83101e3203d41422a543fddbd554092bfad01639fd307b3ae3d7e2  
候选 Git blob SHA：f068a9e2ff3fefc5ead09397f5016c95bb82ba97

在 Linux Chromium 144.0.7559.96 + Playwright 的 offline context 中，用 set_content 载入同一候选 HTML 字节，实际点击、输入、键盘、状态断言和截图复核。测试脚本参数可指定截图与结果输出目录；例如：

```sh
python projects/tab-shelf/preview/test_preview.py /tmp/tab-shelf-preview-evidence
```

依赖本地 Python Playwright 与可用 Chromium（环境变量 CHROMIUM_EXECUTABLE 可选），不为项目添加 UI 依赖。脚本返回 0=全部通过、1=失败、2=环境阻塞；网络隔离与 file URL 分开记录。

| 验收 | 结果 | 证据 |
|---|---|---|
| UI-01 | PASS（行为，不含真实用户理解测试） | 五主题、空态、新建 |
| UI-02/03/04 | PASS | 当前页、原生模拟多选、窗口收纳 |
| UI-05/06/07 | PASS | 新建、追加、默认仅保存、取消、确认及后果计数 |
| UI-08/09 | PASS | 固定保留；部分/写入失败、未知、页面变化均不关闭 |
| UI-10/11/12 | PASS | 单/选/全恢复、部分失败；重命名、单/批量删除、排序、重复跳过 |
| UI-13/14/15 | PASS | 320/360/400px 与 PC 候选无横溢出断言；唯一宿主标题/返回；100 长标题记录 |
| UI-16/17 | PASS（定向行为） | Escape/焦点恢复；搜索、取消删除、宿主列表往返 |
| UI-18（无网络部分） | PASS | 观察到零非 file 请求、无脚本异常 |
| UI-18（直接 file URL） | BLOCKED | 环境策略 ERR_BLOCKED_BY_ADMINISTRATOR；不绕过、不冒充已打开 |
| EXTRA-01 | PASS | 模拟单选、固定当前页、全部选择、重复明确打开、宿主方向键 |

最终实际执行 19 条断言分组通过、0 失败、1 阻塞（含 UI-18 拆分及 EXTRA）。按原 UI-01～18 编号，17 项定向行为通过、1 项部分通过/阻塞；未做真人易用性、完整屏幕阅读器/对比度审计。截图检视基于此候选。离线行为不是正式 Chrome/Edge 安装验收。

## 规范差异与评审

已读取仓库根规则、预览 Skill、开发 Skill/规范、当前 canonical tokens、组件及宿主规则。环境不能运行仓库内生成器：本地 workspace connector 连接失败；容器无法拉取 GitHub，缺少生成器依赖 cheerio/acorn/esbuild。因此候选内联当前 canonical light token 及共享控件规则子集，宿主布局/导航为近似实现，另外包含工具原型布局 CSS；**不是 sidebar-preview-kit create 的原样生成物，也未通过其 check**。未声称 SOURCE_HTML_INLINE、SOURCE_PARITY_PASS 或 STATIC_CONTRACT_ONLY PASS。后续应以正式生成器生成完整壳，再将候选业务交互迁入允许编辑区，按 checker 和同候选真实点击回归；不得通过篡改锁或降低门槛补证。

以下为同一模型基于最终可运行 HTML、实际 Chromium 行为与截图的八视角自评，不是独立评审：

| 角色 | 分数 | 扣分原因／改进方向 |
|---|---:|---|
| 产品 | 95 | 无真人初次理解证据；检验主题语义 |
| UI | 92 | canonical 子集而非正式生成壳；完成套件迁移与主题一致性 |
| UX | 94 | 确认需额外一步；补充分支焦点、失败恢复用户测试 |
| 浏览器工作流 | 94 | 原生选择/关闭仅模拟；本轮不得升级成真实 SDK 验收 |
| 信息架构 | 95 | 单列组织清楚；PC 尚未验证大集合主从视图价值 |
| 可访问性 | 91 | 键盘定向通过；缺屏幕阅读器、完整对比及菜单导航审核 |
| 数据安全与异常 | 95 | Mock 负例通过；未验证真实存储、竞争条件和原生副作用 |
| 反方 | 92 | 正式 kit 与直接文件打开未验证；独立评审缺失 |
| 平均 | **93.5** | 算术平均，未达到 95 且并非每项 ≥95 |

结论：已完成可实际点击的设计候选和离线回归，可用于产品反馈；正式 R1.1 交互设计 gate 未通过，不批准进入正式实现验收或安装包阶段。没有新建其他框架、分支或 PR。


## 2026-11-30 · 原生标签栏右键菜单官方接口核验与最小 POC

### 结论

**Chrome 官方存在真实接口：`chrome.contextMenus` 的 `tab` context，从 Chrome 150 起可把扩展菜单项加入浏览器顶部标签栏的原生右键菜单。** 不是网页内容右键菜单，也不是扩展工具栏图标右键菜单。

官方资料：

- Chrome 150 更新说明：https://developer.chrome.com/docs/extensions/whats-new?hl=en
- Context Menus API：https://developer.chrome.com/docs/extensions/reference/api/contextMenus
- Tabs API：https://developer.chrome.com/docs/extensions/reference/api/tabs
- Side Panel API：https://developer.chrome.com/docs/extensions/reference/api/sidePanel
- Permissions API：https://developer.chrome.com/docs/extensions/reference/api/permissions
- Chromium Extensions 团队关于 tab context 的说明与限制：https://groups.google.com/a/chromium.org/g/chromium-extensions/c/RReE8dtY4Ok/m/hOQaYDNYAwAJ

### 正确 API 与边界

```js
chrome.contextMenus.create({
  id: "tabshelf-tab-menu",
  title: "TabShelf · 收纳标签页",
  contexts: ["tab"]
});
```

关键区别：

1. `contexts: ["tab"]` 才是浏览器标签栏中的标签页右键菜单。
2. `contexts: ["action"]` 指扩展工具栏图标右键菜单，不是标签栏。
3. `contexts: ["all"]` 不包含 `tab`，不能用它代替。
4. `contextMenus.onClicked` 的公开签名是 `(info, tab)`，其中 `tab` 是右键目标 Tab；不能臆造 `info.selectedTabs` 或 `tab.selectedTabs`。
5. 多选集合使用真实 Tabs API 查询：`chrome.tabs.query({ windowId: tab.windowId, highlighted: true })`。读取 `highlighted`，不要继续依赖已弃用的 `selected`。
6. `tabs` 权限主要控制 URL、title、favIconUrl 等敏感字段；本 POC 只读取 ID、index、windowId、highlighted、pinned 等非敏感字段，不额外申请 `tabs` 权限。
7. 新的 `tab` context 不应使用 `documentUrlPatterns` 过滤网页 URL；这是标签栏 UI 上的菜单，不是网页文档上下文。
8. Chrome 官方 Side Panel 文档明确允许在用户触发的 context-menu 事件中调用 `chrome.sidePanel.open({ windowId })`。但先单独证明菜单可见与回调有效，再把打开侧栏接入第二阶段。

### OpenDesk 当前兼容性事实

本次读取的根 `manifest.json`：

- `minimum_chrome_version` 当前为 138。
- `tabs` 是现有必需权限。
- `contextMenus` 位于 `optional_permissions`，不是默认已授权。

因此正式产品不应把根扩展最低版本直接提高到 150，也不能假定菜单权限已授权。正确路线是：在 TabShelf 设置/引导中由用户主动启用；通过用户手势调用 `chrome.permissions.request({ permissions: ["contextMenus"] })`；获准后再尝试注册 `contexts: ["tab"])。注册失败或浏览器版本不支持时，保留侧栏/扩展图标入口，不影响其他功能。

### 最小验证扩展

新增独立 POC：[`experiments/tab-context-menu-poc/`](experiments/tab-context-menu-poc/README.zh-CN.md)。

它只有一个顶层菜单项，不创建子菜单、不保存、不关闭、不移动、不分组真实标签页。点击后记录右键目标 Tab，并查询同一窗口当前 highlighted 标签页。仅使用 `contextMenus` 与 `storage` 权限，最低 Chrome 150。

验证方法：Chrome 150+ 的 `chrome://extensions` → 开发者模式 → 加载已解压的 POC 目录；多选标签页后在其中一个已选标签上右键，点击 POC 项；检查结果页的右键目标与 highlighted 列表；再对未选中标签页做对照测试。

**当前状态：** POC 源码已创建；Node `--check` 的两个 JS 文件语法检查通过，Manifest JSON 解析通过。当前桌面连接返回 429 / 本地 Codex 工作区连接失败，无法访问用户本机 Chrome，因此 Chrome 150+ 的实际菜单显示、多选行为、Edge 兼容性仍为 `NOT_TESTED`。静态检查不等于浏览器验收。

POC 不包含快捷键、Side Panel 打开或 TabShelf 保存/关闭逻辑。先确认原生标签栏菜单与真实目标选择成立，再接入正式收纳业务。

## 2026-11-30 · R1.4 预览先行与正式业务实现入口

用户已实际加载独立 POC，并确认 Chrome 顶部标签栏自定义右键菜单项成功出现。该事实记录为 `USER_CONFIRMED_CHROME_TAB_CONTEXT_MENU_VISIBLE`，不代表多选、Side Panel 打开、标签范围、关闭、恢复或 Edge 已通过。

**下一阶段不再重复 POC。** 唯一目标是先完成并提交正式 `preview/index.html`，实际离线浏览器交互验收后，再按同一交互合同实现正式 Sidebar Tool 与固定受信任 Host 服务。完整任务合同见 [R1.4 Codex Preview-to-Production Prompt](CODEX-R1.4-PREVIEW-IMPLEMENTATION-PROMPT.zh-CN.md)。

重要现有架构边界：

- 当前 `browser.contextMenu.*` 是网页正文 `page/selection/link` 菜单路径，不等同浏览器标签栏 `tab` context；不得简单扩展现有第三方菜单 schema 并复用网页 documentId/selection ticket。
- 当前 `browser.tabs.*Owned` 只操作工具持有的 TabRef，不可用来枚举或关闭用户原有标签页。
- TabShelf UI 继续处于 Sidebar Tool sandbox；任意用户标签页的快照/保存/关闭必须通过 TabShelf 专属固定受审 Host 服务，不向通用动态工具开放任意 tabId/Chrome API。
- `contextMenus` 当前是根 Manifest optional permission，最低 Chrome 版本为 138。不得把全局最低版本提高到 150；按用户明确启用、真实权限、tab-context 注册结果及兼容回退处理。
- 只保留一个顶层 tab 菜单项；侧栏内选择当前窗口、左侧、右侧、原生多选或当前页。
- 保存默认不关闭；关闭前必须持久化写入、独立读回、重新核验原 Tab ID/URL/windowId/pinned 状态。写入失败/unknown 时关闭数量必须为 0。
- 恢复默认普通标签页；恢复为同名原生 Chrome Group 是用户主动选择，不是保存前置条件。

## 2026-12-01 · 右上角设置与右键收纳后的动作

- 右上角齿轮进入「设置」子页。右键菜单授权与启停、「收纳并关闭当前窗口」及「收纳并关闭全部普通窗口」均在此处。返回目录后保留展开状态。
- 首次使用默认启用右键菜单。已有 Chrome 权限且版本支持时自动注册，权限缺失时在设置中由用户点击授权。已保存的停用或旧版菜单状态沿用原记录。
- 「右键收纳后打开空白标签页」默认开启并保存在本机。开启时，先确认收纳写入，再在右键所在窗口激活一个空白标签，然后关闭符合条件的原标签。关闭时跳过创建标签和窗口，仍先确认写入并逐项复核原标签；最后一页关闭时允许 Chrome 正常关闭该窗口。侧栏设置里的两个主动关闭入口继续使用原有新工作窗口流程。
- 验证两种状态均可查看同一批次及实际保存和关闭数量。关闭开关、重新打开 TabShelf 或重启后台后，选择应保持生效。默认打开空白标签时，建页或结果未知应保留原标签。

## 未来待办 · 右键收纳后的官方落地页

- [ ] 设计可替代空白标签页的指定官方页面。复用「右键收纳后打开空白标签页」开关的用户选择，关闭时跳过落地页。
- [ ] 规划落地页内容，包括本次已收纳数量等简要结果、进入 TabShelf 查看或恢复的入口，以及明确标识的广告或推广区。由扩展本机呈现收纳摘要，避免把标签标题、网址或收纳历史传给远程页面或广告服务。
- [ ] 明确页面加载失败、离线及广告不可用时的降级方式。验证落地页不可用时仍可在 TabShelf 查看已保存的批次，且不会重复执行收纳或关闭。
