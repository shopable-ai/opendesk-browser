# OpenDesk Browser · 更新提醒统一合同 R1.1（含跨标签提醒与按钮状态机）

状态：**更新通知中心代码已选择性写入 main；定向 CI、正式生产构建与真实 Chrome 安装验收按最新提交核验，当前不可视为正式发行。**  
日期：2026-11-09  
示范消费者：`projects/prompt-shortcuts/`（Prompt Shortcuts）  
可点击演示：`projects/prompt-shortcuts/preview/index.html`，增强脚本 `preview/update-notification-demo.js`。  
权威现有合同：`AGENTS.md`、`docs/api/official-tools-catalog.zh-CN.md`、`docs/architecture/extension-project-layout.zh-CN.md`、`.agents/skills/opendesk-extension-runtime/SKILL.md`、`.agents/skills/opendesk-extension-ui/SKILL.md`。本文件不取代这些合同。

## 1. 用户目标与边界

- 用户操作：浏览器/已安装工具出现新版本后，用户能在真实应用内看见轻量消息、阅读真正可信的更新说明；需要人工审阅的包能沿原入口审阅并更新，不跳转到一个无关营销页。
- **三种不同对象**：Chrome 扩展本体（Chrome 管理更新）、OpenDesk Sidebar Tool（工具包经过现有审阅安装器）、独立 Page Program / Controller Task（各自安装授权合同）；三者不得混用安装状态或更新按钮。
- **二类事件**：`available`（可信版本候选，尚未安装）与 `applied`（通过安装事件/回执证明已更新）。另有 `pending_browser_apply`、`review_required`、`attention`、`unknown` 等状态。
- **双重拆分**：检测/核验/安装是“可信运行时”职责，通知展示、偏好、已读/稍后是“UI/用户体验”职责；消息点击不能直接改变安装授权。
- 本轮预览中的 v1.1.21、v1.2.0、Browser v1.9.4 等均为模拟数据，**不是已发现真实发行版本**。

## 2. 用户交互（推荐默认值）

### 2.1 默认三个入口

1. **站点 Toast**：仅在已授权、已支持且允许页面消息的目标网站显示一次不打断工作的非模态轻提示。建议靠近可视边缘，不遮挡原网站输入框、提交按钮、付款和安全提示；关闭即消失。文案为“提示词快捷按钮有新版本 · 查看更新 / 稍后”，**不说“已更新”**，除非确实收到 applied 证据。
2. **OpenDesk Side Panel 更新条**：仅有未读/待处理事件时，在可信宿主公共 UI 底部提供单行小条，形如 `NEW 提示词快捷按钮有更新    查看`；不固定向每个 Tool 的沙箱 UI 注入同款私有控件。不增加一级 Tab，不覆盖既有新建、导入、AI/更多操作或设置。
3. **详情 / 历史**：侧栏内打开唯一详情视图，包含名字、旧版→新版、发布日期（若可信源提供）、具体变化、权限差异、安装所需确认、来源与失败原因。保留回退/关闭焦点；所有历史记录在同一“扩展”管理入口，而非单个工具各造一套中心。

### 2.2 方案对比与明确取舍

本节的评分是**设计评审推演**，不是当前产品验收分数；各项独立满分 100，综合分取算术平均，不累加。用户看见的是**一种统一通知**，但按入口实际包含几种候选方案：

| 方案 | UX 低打扰 | 更新发现率 | 安全可控 | 跨标签可管理 | 框架可复用 | 平均 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A. 所有网站直接弹 Toast | 89 | 87 | 92 | 93 | 89 | 90.0 |
| B. 只在侧栏显示 NEW / 更新中心 | 92 | 78 | 96 | 94 | 94 | 90.8 |
| C. 升级后弹新标签 / 模态更新日志 | 68 | 87 | 58 | 67 | 72 | 70.4 |
| **D. 受控 Toast + 持久 NEW / 更新中心** | **96** | **95** | **96** | **96** | **97** | **96.0** |

**选择 D。** A 的问题是用户打开 10 个网页可能弹 10 次；B 太容易看不到重要的新版本；C 打断正在进行的对话、输入与任务。D 用一次很轻的 Toast 告知，其他时候只展示可信宿主的更新入口，不新增一级导航。

Toast 是非模态、小体积、可主动关闭的网页 UI，不是强迫确认的 Dialog。**绝不每更新一个工具就启动独立浏览器窗口。**

### 2.3 最小的通知交互规则（用户能理解的语义）

默认策略：\`toast+inbox\`；也可选 \`inbox-only\` 和 \`silent\`（静默仍可手动打开“扩展 → 更新记录”）。允许对已明确验证的工具按需覆盖显示偏好；全局静默优先于工具局部打开。提醒**不等于安装**，安装、来源与权限按既有合同处理。

| 用户动作 | 立即发生什么 | 其他页面 / 下一次打开 | 更新中心是否保留 |
| --- | --- | --- | --- |
| 不做任何操作 | Toast 在约 **12 秒**后收起；悬浮、键盘焦点或辅助交互期间暂停计时 | 该版本默认不在其他标签页继续重复弹；**没有点击稍后不自动生成第二次提醒** | 是，未读 NEW |
| 点击右上 \`×\` / \`关闭\` | 立即关闭当前 Toast，同一候选版本不再自动弹 | 其他页面同步收起；下一版本可以新提醒 | 是，仍标未读 / 待更新 |
| 点击 \`稍后\`（第一次） | 立即关闭；记录 \`snoozeUntil=现在+24小时\` | 24 小时内打开任意数量的网页都不弹；**24 小时后首次满足安全条件时，仅可再弹一次** | 是 |
| 第二次 Toast 再选 \`稍后\` | 界面改用 \`不再弹出\` 表达达到上限；不再产生第三次 Toast | 此候选进入仅入口提醒，不再自动弹 | 是 |
| 点击 \`查看更新\` | 关闭 Toast、进入可信 Side Panel 详情（无权时只给出合法入口）；标记已查看 | 其他页面不再弹当前版本 | 是，NEW 变为 \`待更新\`，详情/审阅入口仍在 |
| 点击 \`审阅并更新\` | **只打开已有可信安装器审阅页**，需要用户进一步确认；提示不能自动安装 | 安装器取消/权限拒绝/失败不重弹 Toast；保留待处理或错误状态 | 是 |
| 安装器已确认且真实回执验证成功 | \`available\` 失效、记录 \`applied\`；工具本身不再显示“待更新” | 不因自己刚刚手动安装而再弹一个“已更新” Toast | 进入更新历史 |
| 点击 \`忽略本版本\` | 关闭该版本的 Toast 与主动 NEW 提醒（不卸载/不禁用旧版本） | 相同版本不再弹；**更高可信版本**可重新提醒 | 历史 / 已忽略列表可找回 |
| 点击其他提示词按钮、网页普通按钮、切换网站 Tab | **不视为同意、拒绝、稍后或安装**；按钮按原业务执行 | 仅当前 Toast 的自然显示计时/页面可见性变化；跨页全局次数不增加 | 是 |
| 关闭浏览器、重启、切换 Chrome 标签页 | 当前 Toast 可能消失；如果展示已确认，次数持久保留 | 不重置已提示次数或“稍后”截止时间；更换 Chrome Profile 分开计数 | 是 |
| 关闭“网页通知”设置 | 当前网页 Toast 立即隐藏，后续不再主动弹 | 只改变展示渠道，不影响任何 Chrome/Tool 自动或手动更新 | 是 |

**推荐用“稍后”而不是“跳过安装”：**稍后只意味着延后再次提醒；关闭 × 不代表已阅读；忽略本版本只作用于当前可信发行身份，手动查看始终可用。

有可点击操作的 Toast 尽量不在指针悬浮、键盘焦点、屏幕阅读器正在操作时自动关闭；在短暂显示结束后，详情仍保留在可信更新中心。页面内 Toast 的 \`role=status\` 不要抢焦点，快捷键 Esc 仅关闭当前有焦点的通知。

### 2.4 多网页 / 多标签 / 多窗口提醒频控（最终建议）

**计数范围 = 同一 Chrome Profile 中、同一个可信候选发行的所有标签页、窗口和 Side Panel，共享一份状态。**不要在每个网站的 \`localStorage\` 保存各自的提醒次数。正常与隐身窗口需遵循 Chrome 数据隔离 / 用户设置，默认不对隐身网页弹更新提示。

- **每个可信候选版本：默认 1 次主动网页 Toast；用户明确点 \`稍后\` 才允许第 2 次；硬上限 2 次。**普通切页、刷新、新建标签、浏览器重启都不重置该上限。
- **每个 Profile 同一时刻最多 1 个 Toast。**有 3 项新版时合并为 \`3 项扩展有更新\` 一条 Toast；Side Panel 逐项审阅，不能合并权限确认。
- **全局建议 24 小时内最多 1 条新打开的更新 Toast。**如果有其他新版本排队，更新中心先显示；下一个合适时机最多展示聚合摘要。用户点击更新中心手动查看不受此限。
- 第一次 \`稍后\` 后记录 \(snoozeUntil=点击时刻+24小时\)，在此之前打开 10、20 或 100 个网页都不会出现第二条。超过截止时间不会后台自行抢焦点，只有**下一个可见且安全的已授权页面**才可能展示第 2 次。
- **看过更新详情就不再主动弹该候选**，但应用“待更新”状态保留，直到真实确认成功或用户明确忽略。恢复按钮 \`重新提醒\` 只由可信设置中明确操作，不由网页内容触发。
- 页面 A 已展示时，页面 B/C/D 不能争用重复 Toast；A 切后台后可隐藏，B 不“接力重弹”。如果 A 在真正渲染前崩溃、未确认已展示，租约到期可让另一安全页面显示一次；不能误计为已展示。
- 同一工具先 \`available\` 后 \`applied\`：只产生一个当前状态，不同时挂“待更新”和“已更新”；手动安装完成后只更新历史。不同扩展更新可合并摘要，**不同源/权限/包仍逐项处理**。
- 工具被停用/卸载、站点授权被撤销、无可靠官方候选、安装结果 UNKNOWN 时，页面 Toast 不再主动展示该工具的“可立即安装”消息；可信管理页显示对应的准确状态与恢复指引。

**实例（示意）：**

| 时刻 | 用户操作 | 页面 A | 页面 B | 全局显示次数 |
| --- | --- | --- | --- | ---: |
| 周一 10:00 | 打开 ChatGPT，首个可安全展示的页面获得通知 | 显示 Toast | 无 | 1 |
| 周一 10:01 | 同时打开 DeepSeek、Gemini | 若仍显示则仅 A 显示 | 不重复弹 | 1 |
| 周一 10:02 | 在 A 点击 \`稍后\` | 收起 | 同步收起 | 1 |
| 周一 18:00 | 再开多个网页 | 不弹，Side Panel 仍有 NEW | 不弹 | 1 |
| 周二 10:03 | 新开受支持网站且未超全局频控 | 可在唯一页面重弹 | 不重复弹 | 2 |
| 周二 10:04 | 用户点 \`不再弹出\` | 收起 | 不再弹 | 2 |
| 周三 14:00 | 发现更高的可信新版本 | 依**新版本身份**重新计算 | 同一个 Profile 最多一处 | 新版本从 0 起 |

以上为**推荐配置、尚未接入真实 Chrome**，不是声称 Chrome 已具备此功能。默认频率后续可配置，但须限在用户可见的可信偏好页，不允许网页 JavaScript 自己改写。

### 2.5 后台一致性：避免多标签竞争、错误次数及重放

\`NoticeState\`（拟议内部数据结构，**非已存在 SDK**）最少保存：

\`\`\`json
{
  "schema": "opendesk.updateNoticeState.v1",
  "releaseKey": "<type + id + verified version + source identity + package fingerprint + event stage>",
  "status": "unseen",
  "impressionCount": 0,
  "nextEligibleAt": null,
  "seenAt": null,
  "viewedAt": null,
  "dismissedAt": null,
  "ignored": false,
  "activeClaim": null
}
\`\`\`

状态并非直接存原始网页数据。关键转换：

\`\`\`text
UNSEEN
  ├─ [可信校验 + 用户可见/空闲 + 全局额度 + 唯一租约] → CLAIMED
  │      ├─ [确实展示并确认] → SHOWN(count=1)
  │      └─ [页面失联/未成功展示] → 租约超时 → UNSEEN
  ├─ [点击“查看”] → VIEWED（只保留 Inbox）
SHOWN
  ├─ [× / 12 秒自然消失] → DISMISSED（当前版本不再主动弹）
  ├─ [稍后且次数=1] → SNOOZED(until=+24h)
  ├─ [查看详情] → VIEWED
  └─ [忽略本版本] → IGNORED
SNOOZED
  └─ [24h 后 + 可见安全页面 + 同 Profile 全局频控] → CLAIMED → SHOWN(count=2)
SHOWN(count=2) └─ [任何退出 / 稍后 / 超时] → DISMISSED（不再第三次弹）
UNSEEN / DISMISSED / VIEWED / IGNORED
  └─ [经过原安装器且确实成功] → APPLIED（原候选失效；历史可见）
所有状态 └─ [撤销/卸载/发行失效/来源冲突] → SUPPRESSED 或 ATTENTION
\`\`\`

- **唯一权威写入者必须是当前已授权的可信宿主/后台协调器**；页面只请求可显示的摘要，不准凭任意网站事件改变版本计数或安装状态。
- 多标签先向单一可信入口请求 \`claim\`；需要存储锁、短期租约、对应 \`releaseKey\`、\`tabId/documentId\` 绑定，**收到真实 visible ACK 后才增加计数**；租约超时释放且必须再次核验候选仍有效。
- \`chrome.storage.local\` 可保存最小的偏好/计数与状态，而不是靠 Service Worker 全局变量；**简单先读再写不能保证多窗口原子性**。复用现有 Web Lock/事务或单 Owner 串行入口，选实际源码可用能力，不能只靠模拟代码宣称没有重复提示。
- 使用后台原有消息协议与主动推送/拉取更新 UI，受信任 \`storage.onChanged\` 等同步可用时利用；MV3 Worker 可休眠，提醒恢复依据**持久化时间与下一次可见资格检查**，不为 24h 规则长驻进程或每分钟轮询。
- 有时钟跳变、存储写入未知、两页面几乎同时请求、同版本不同内容包、更新应用在 Toast 显示过程中等情况，采用“**不多弹/不自动安装**”的安全降级；未知写入只读对账，不发新 requestId 重试原安装事务。
- \`ReleaseKey\` 包含可信发行与事件阶段，不得因同版本的未经审阅 SHA 替换制造“新版本”；已忽略的更高可信版本可独立重启次数，旧版本静默仍保持。
- 浏览器 \`runtime.onInstalled\` 只在 \`reason === 'update'\` 且核验本体状态时用于“已更新”说明，不因本机 \`npm run dev\` 热加载声称发布了新版；\`onUpdateAvailable\` 只是待应用，不为显示 Toast 强制 \`runtime.reload()\`。

### 2.6 何时不要弹出

默认只有：用户开启网页提醒 + 扩展本身可用 + 当前是已授权/支持的安全页面 + 可见窗口 + 没有输入法组合、重要编辑/提交、全屏、支付、安全授权或持续任务阻塞 + 全局预算允许，才可短暂展示。

- 网页提示文字不含提示词正文、个人会话、Cookie、原始 URL 参数、远端可执行 HTML；更新说明取可信来源并按纯文本显示。
- 用户正在打字、输入法 IME、拖拽、提交、网页调用活动时**只推迟展示**，不抢焦点。若 12 秒内没有安全时机，保持更新中心提醒，不反复强行尝试。
- 无网站权限、授权被撤销、关闭网页快捷按钮、敏感 Origin、隐身模式默认禁止网页 Toast；这些状态不影响用户在可信侧栏手动查看。
- Toast 的关闭不运行任务、不刷新网页、不取消输入、不触发安装、不覆盖既有 Prompt Shortcuts “仅插入草稿不发送”规则。

### 2.7 可验收场景（对应真实用户操作）

1. 同一个发布版本，打开 ChatGPT / DeepSeek / Gemini 三标签：**只一个 Toast**；刷新、关闭/重开浏览器后不再弹。
2. 点击 \`×\`：所有标签同步消失，侧栏 NEW 仍在；新标签不再弹同版本。
3. 点击 \`稍后\`：推进模拟时间 23h59m，任何标签都不弹；24h 后唯一安全页面弹第二次；第三次永远不弹。
4. 点击 \`查看更新\`：保留侧栏“待更新”，关闭详情后不再弹；继续使用原 Prompt 插入按钮不受影响。
5. 进入安装审阅但取消：无真实安装结果，不标“已更新”，不再二次主动打断；新版可从更新记录继续审阅。
6. 审阅权限新增：旧工具与数据保留，必须真实用户确认；权限拒绝不造成静默授权。
7. 多个新版本同时：只展示一条聚合 Toast；详情分身份逐条处理，来源不明的不显示可安装状态。
8. 两个窗口几乎同时请求：只有一个成功 claim；page crash 前无 visible ACK 可恢复资格；ACK 后计数单次。
9. 后台 Worker 休眠、重启、浏览器重启：偏好、\`snoozeUntil\`、次数仍能对账；无重复更新窗口。
10. 工具停用/网站撤权/安装事务 UNKNOWN/目录离线：不显示虚假的“已更新”或“点一下安装成功”。
11. 同一候选已忽略后更高可信版本发布：只新版本重新开始计数；旧版保持静默。
12. 单个提示词按钮/其他网页按钮可照常使用；Toast 不读取、发送或修改草稿。


### 2.8 \`ui.notify\` 与更新提醒的实现边界（2026-11-09）

仓库此前已经有可信 React \`ToolToast\` 与内部 \`view.showToast(message)\`，**但没有向 Sidebar Tool 公开 \`ui.notify\`**；\`browser.notifications.create\` 在公开 SDK 文档中明确为 \`NOT_EXPOSED\`，且含系统通知含义，不宜用来实现普通工具内提示。

本轮最小代码实现 **\`OpenDeskTool.ui.notify({message})\`**，复用现有 Side Panel \`ToolToast\`。详见 \`docs/api/sidebar-tools.zh-CN.md\`、\`src/sidebar-tools/ui-notice.js\`、\`src/sidebar-tools/bridge.js\`、\`src/ui/sidebar-tools.js\`。它只允许 1–160 字符纯文本和每实例每分钟 3 次，宿主验证同一个活动安装实例 / 启停 / 包版本 / 撤权代次 / 可见性，不能注入网页、打开窗口、请求权限或运行安装器。**工具自报的“更新已完成”文字不能变成可信更新事件。**

必须继续实施的独立基础能力：

- \`UpdateNoticeCoordinator\`：接收**可信** Browser 本体 \`runtime.onInstalled\` / \`onUpdateAvailable\` 和已经核验的官方工具候选 / 安装回执，产生只读版本事件。
- \`UpdateNoticeStateStore\`：在同 Profile 的原可信数据所有权下保持 releaseKey、\`impressionCount\`、\`snoozeUntil\`、\`viewed/ignored\`，使用原可用串行/锁机制，跨多标签先 claim 后 visible ACK，避免刷新/重启重复通知。
- \`UpdateNoticeSlot\`：在可信 Side Panel / PC 框架共享 UI 中显示 NEW、详情/历史、稍后/忽略；升级动作**必须调用原 \`installReviewedSidebarTool\`**，不得复用 \`ui.notify\` 当作已安装回执。
- \`PageUpdateToast\`：仅由可信宿主在**已授权且支持**的目标网站选择安全时机显示，不能由普通动态工具控制；默认一次，明确首次“稍后”后 24 小时可第二次，最多两次。

**验收分级**：\`OpenDeskTool.ui.notify\` 为已写入源码（SOURCE_IMPLEMENTED），对应测试源码已加入，Node/真实 Chrome/production 结果分别记录；本轮并未把持久化框架更新中心接入真实 Chrome，不能声明全系统更新提醒已完成。

## 3. 事件来源、证据与状态判定

| 对象 | 可信事件 / 数据 | 可宣称状态 | 禁止推断 |
| --- | --- | --- | --- |
| Chrome 扩展本体 | `chrome.runtime.onInstalled` 的 `reason=update` 与 `previousVersion`、当前 manifest；`onUpdateAvailable` 作为待应用信号 | 已更新 / 待应用 | 不根据网页版本号或下载消息声称完成；不为提醒强制 `runtime.reload` |
| Sidebar Tool 官方发行 | 固定可信发行清单、安装记录、版本比较与包完整性核验 | 有待审阅新版 / 安装审阅中 / 已完成 | 不能仅以官方 Catalog 里存在新版本就说已装；不能用版本号免除 hash、来源、能力审阅 |
| 本地或第三方 Tool | 与其原受信任安装来源合同匹配的版本候选；否则“来源未知” | 可审阅候选 / 无可靠候选 | 不可信 GitHub、网页 DOM、iframe 自称最新版可驱动安装 |
| Page Program / Controller Task | 原有各类身份、来源、冻结包与授权状态 | 仅依据其原安装合同显示 | 不自动把 Sidebar Tool 更新语义推广到任务或脚本 |
| 恢复或回执未知 | 安装/写入/读回对账证据 | 待核对 / 未知 | 不假装成功，不换 ID 重放，不把消息关闭触发重试 |

**绝不引入“必须匹配最新官方 Catalog 版本才能继续运行”的门禁。** 已审阅旧版、合法本地包、缺失官方目录时仍应依原合同正常运行。可用性与“是否有推荐更新”是两个不同判断。

推荐内部只读通知事件（字段示意，**尚非已实现公开 API**）：

```json
{
  "schema": "opendesk.updateNotice.v1",
  "entity": { "kind": "sidebar-tool", "id": "prompt-shortcuts" },
  "event": "available",
  "fromVersion": "1.1.20",
  "toVersion": "1.1.21",
  "candidateFingerprint": "trusted-release-fingerprint",
  "requiresReview": true,
  "changes": ["示例：改善输入框适配"],
  "capabilityDelta": [],
  "source": "verified-official-catalog"
}
```

通知去重键使用 Profile + 实体类型 + 稳定 ID + 候选版本 + 源/包指纹 + 事件阶段；同 ID 不同来源不合并为已批准升级。生命周期状态变更 `available → applied` 时覆盖旧消息，不同时显示“待安装”和“已安装”。

## 4. 技术职责与最小复用

**不要先造第二套 Installer、Store、Registry、Background SW、外部更新服务或 iframe 特权桥。**

- `UpdateNoticeCoordinator`（**拟议内部服务**）：从已经可信的安装/发行/Chrome 更新事件汇总只读状态；用原 Storage/生命周期持久化事件去重与通知偏好；MV3 Worker 休眠/重启后能重读状态，不依赖内存定时器或页面常驻。
- `UpdateNoticeSlot`（**拟议可信宿主 UI**）：在现有 React/Side Panel 根树消费只读通知信息，渲染统一 NEW 条、聚合视图与详情。尽量复用既有 design tokens、按钮、布局与导航，不让 Tool iframe 自己实现可信安装入口。
- `PageUpdateToast`（**拟议已授权网页增强层**）：仅与可信宿主通信并读一个低敏的“消息展示许可/摘要”，使用 Shadow DOM/隔离 CSS，限制在已支持/授权网站；不注入用户选择器数据、私密提示词、授权凭证或未审核的远端 HTML。绝不作为 Chrome 其它网站跨域通知的全局脚本。
- `ReviewUpdate`：在可信用户点击后跳转/调用**已有的** `src/ui/sidebar-tools/installation.js` 审阅、版本、包完整性、权限、旧数据/未知状态处理流程。任何新版申请的新增能力、来源替换、需要的原生权限都维持显式审批。
- 不得因为弹窗影响正在运行的 Controller / User Script / Web Flow / Native 请求；Chrome 本体更新由原安全重载围栏决定，提示只读展示，不要求强制刷新会话。

只有在**至少两个真实消费者**验证同一具体需求、现有宿主 props/slots 不够时，才考虑导出可选公共 SDK。开发版的源码热加载不是用户正式发行更新，不应弹“发布了新版本”。

## 5. 打扰控制、可访问性与隐私

- 只在网页可见、页面就绪、用户不处于 IME 组合、重要输入、全屏或高风险操作时显示；可退化为侧栏静态 NEW。对密码、支付、银行、授权弹窗和 Chrome 受限页不插入通知。
- 每个可信版本默认仅首次一个 Toast；仅在用户明确点击首次“稍后”时按 §2.4 允许一次延迟提醒，**最多两次**；跨标签去重、跨进程持久化，关闭/已读/忽略同步到所有可见入口。离线或目录不可达不反复提示“已更新”。
- 普通通知 `role=status`，不抢焦点、无自动打开新标签；详情打开时显式焦点管理，Esc/关闭恢复焦点。键盘、触屏、深色、200% 缩放与 320/360/400/440px 宽度须按实际候选测试。
- 网站内容不成为执行指令：所有来自网页的字符串文本转义显示，禁止插入不可信 HTML 或外部代码；“更新内容”文案也不能请求权限或调用安装器。
- 只保存版本、已读/稍后/忽略与偏好，不采集提示词正文、站点个人资料、历史会话数据；无需远端遥测。

## 6. 分期与最短验收闭环

**R1-Preview（已做；跨标签频控为本轮设计目标，未证明真实后台）**：将独立更新通知演示脚本插入 `projects/prompt-shortcuts/preview/index.html`；展示“可更新、已更新、待应用、需新增权限、聚合、无更新”状态、点击详情、稍后、忽略及三档提醒偏好。仅为交互模拟；所有版本演示数据不代表发行存在。

**R2-Trusted Read-only（待实施）**：核对真正已安装版本与官方候选；显示 Side Panel NEW、详情与历史；Chrome 安装事件落到宿主；验证关闭重开、多个窗口、旧版可用性。无新增权限。

**R3-Reviewed Update（待实施）**：详情“审阅并更新”只进入原可信 Installer。确认前旧版和数据仍可用；成功需真实安装/读回回执；拒绝、来源变化、能力变化、写回未知、旧候选过期都有明确状态；禁止静默升级或重放。

**R4-Page Toast / Preferences（待实施）**：先 Prompt Shortcuts 和另一个实际获准 Page/Tool 消费者，验证站点授权、跨 Tab 去重与无干扰，再抽象通用 Slot；增加用户偏好与聚合通知。

定向测试至少覆盖：同版本无提醒；新版可审阅但尚未安装；确认成功/取消/权限扩大/来源替换/回执未知；Browser `onInstalled` 已更新与 `onUpdateAvailable` 待应用；工具停用/卸载；多标签去重；离线、弹窗关闭重开、服务 Worker 休眠；敏感网页/无权限不注入；草稿/IME/未完成任务不打扰；原有 Prompt Shortcuts 提示词保存/插入与页面规则无退化。

**验收口径**：可点击预览和静态语法检查不等于真实 Chrome/正式包/本机工具更新验收。实施完毕按绑定同一候选的定向 Node、Chromium 与真实 Chrome 证据分别声明 PASS/FAIL/NOT_TESTED；不能提前宣称 95 分以上产品验收。

## 7. R1.2 源码增量与真实验收边界（2026-11-10）

本节为现有文档的增量，非第二套设计或安装器。源代码必须经本机 Node 和真实安装 Chrome 验证后才能宣称生产完成。

### 7.1 实现路径

- `src/platform/chrome/update-notice-state.js`：原 Chrome Profile 的统一持久状态、发行 SHA 与版本身份、短租约、可见 ACK 计数、两次上限、24h 稍后、关闭/查看/忽略、全局与工具偏好。
- `src/platform/chrome/update-notice-service.js`：由 **原 `src/sw.js`** 初始化，使用原 Catalog、Tool Registry、Source/Operation Ledger、Chrome storage 和已使用的 Verified Write / Web Lock。UNKNOWN 不自动重试安装。
- `src/platform/chrome/update-notice-page.js`：Worker 固定函数的 ISOLATED DOM-only Toast。初期支持 ChatGPT、DeepSeek、Gemini 的确定 Origin，必须同时核验 Chrome 主机权限、真实 documentId、已安装启用工具及工具站点授权，普通页面与 iframe 不获可信通知或安装权限。
- `src/ui/react/components/update-notice.tsx` 及 CSS：现有 React Shell 统一入口，Side Panel 与 app.html 共用记录、偏好和更新详情，不加一级 Tab。
- `src/ui/tool-shell.js`：点审阅前重新比对内置发行 id/version/sha256/source，然后委托 **已有** `sidebarTools.openOfficialReview`，继续由原安装器确认来源、能力、权限与回执。点击详情绝不是安装。

### 7.2 状态/失败/当前范围

- `available` / `review_required` 是待审阅，`pending_browser_apply` 属 Chrome 本体待应用；只有原安装事务成功且安装、来源摘要读回一致，或 Chrome 实际 `onInstalled(reason=update)`，才可进入 `applied`。其他为 `unknown`，不宣传安装完成。
- 每可信候选首次只允许一个网页 Toast，用户显式「稍后」才在 24h 后允许第二次；跨标签 Worker 串行 claim，页面 DOM 可见后才 ACK 计数。刷新、Worker 休眠、浏览器重启不重置计数。
- 仅使用已有受信任官方 Tool Catalog 作为候选源；未为任意第三方包、Controller Task 或 Page Program 虚构新版本，也不额外新增后台、Registry、安装权限。
- 任何忽略仅隐藏本版本提醒，不停用或卸载；用户在更新历史仍可手动进入原审阅。工具自身 `ui.notify` 仍限工具内纯文本，不可伪造发行。

### 7.3 待执行验收

- 源码回归：`node --test tests/environment/sidebar-tool-ui-notice.test.mjs tests/environment/update-notice-state.test.mjs` 及现有 Host 相关定向用例。
- 原仓库构建：`npm run check`、`npm run build`；跨标签、安装/拒权/撤权、浏览器重启、权限变更、IME/焦点的真实 Chrome 证据另行独立记录。
- 本轮本地 CodexPro 工作区连接 `UNAVAILABLE`；没有真实执行项目一律写 `NOT_TESTED`。六维真实产品评分 `NOT_SCORED`；本节不能用于宣称最终产品已经通过。


## 8. 2026-11-11 主分支差量整合说明

PR #78 中未进入 `main` 的更新候选状态、Web Toast、原 MV3 Worker 连接、React Side Panel/PC 页面入口及定向测试已进行选择性整合；`src/ui/react/extension-center-ownership.js` 原已在 `main` 且与分支 Git Blob 相同，不做重复替换。持续复用原官方目录/Installer/`ui.notify` 合同，不放宽 AI Proxy 可信来源锁、签名、SHA、权限或浏览器 CSP。当前完成的是源码整合而非真实 Chrome 安装验收；CI 实际结果必须绑定相应 main HEAD。


2026-11-11 当前 GitHub Actions 结果（commit `610f1d31`，run [42863092448](https://github.com/shopable-ai/opendesk-browser/actions/runs/42863092448)）：更新通知相关 Node 21/21 PASS，原 Host 定向 1/1 PASS，`npm run check` PASS；`npm run build` FAIL，原因是独立并行 WebFlow 任务 JSON 被 `opendesk-fixed-sw` 来源门禁拦截（`projects/webflow/tasks/chatgpt.conversation.create.v1.opendesk-task.json`），未放宽门禁。真实 Mac/已安装 Chrome NOT_TESTED。主分支代码合入 ≠ 正式发行已验收。


## R2 框架级入口修订（2026-11-11，最终以最新 main/CI 回执为准）
//
本次改造仅调整可信框架 UI 与 Chrome Action 投影，不新增发行、安装或权限状态源。
工具栏 Chrome Action：0 隐藏，1–9 实际数，10+ 显示 9+；点击继续执行原 sw.js 点击行为。
Side Panel：现有「扩展」Tab 内联相同数字；扩展列表工具栏提供「更新中心」入口，取代右下角 fixed 文字。
PC app.html：在原 ToolHost 上方提供同一个更新中心，不使用第二个状态管理器。
actionableCount：可信清单中 status=available/review_required、未忽略、按 toolId 去重的扩展工具数；已查看仍计入。
unreadCount：其中未查看的数量；只用于提示未读，不表示待安装总数。newCount 保留旧兼容字段。
badgeCount：actionableCount 中提醒偏好不为 silent 的工具数，仍按 toolId 去重。
browserPendingCount：Chrome 本体 pending_browser_apply；单独列在「浏览器」，永远不纳入工具安装角标。
偏好：silent 不弹 Toast 且不显示数字，但更新中心仍可手动访问；inbox-only 有数字而不弹 Toast；
toast+inbox 两者均有；全局静默优先于每工具偏好。
核验：Service Worker 在每次可信 state 写回、核验成功/失败、启动时串行同步 chrome.action；
未核验、失败或写回结果未知，隐藏数字。历史可读，但审阅安装入口禁用。
更新中心只调用已有的「标记已读」「稍后」「忽略」和原安装器审阅回调；
用户查看详情不是安装成功；新增权限仍由原 Installer 授权。
验收边界：Node、npm run check、生产构建和实际 Chrome/Native 验收分别报告，不互相代替。
**注意：本节取代上方 R1 的固定底部通知条入口建议；旧 R1 文字为历史设计背景。**

## R2.1 2026-11-12：更新中心子页与工具关联网页提醒

**性质：确定后续实现范围、证据与防重复开发约束；不是宣布下列业务已实现或 Chrome 验收通过。** 既有 R1 文档的底部永久更新条设计已被 R2 的角标与更新中心替代；临时网页 Toast 不等于原永久更新文字。

### 已实施

- 既有代码提交 c9e020c、React 回归 850c6be；Chrome Action Badge、Side Panel 角标、Worker 更新状态、React 更新入口及原可信审阅器已存在。
- 2026-11-12 提交 d23e37c800eef2952bb1c05db382adb1fe154fe2：仅将更新按钮原循环箭头替换为下载箭头与托盘 SVG，GitHub 源码读回已核实；未改行为，也未取得真实 Chrome 的构建/外观验收证据。
- 原 OpenDeskTool.ui.notify / ui.notify.open/update/dismiss 为已安装 Sidebar Tool 在自己的 Side Panel 或 PC Host 显示纯文本通知的既有 R1.2 API。页面临时更新 Toast 由原可信 Worker 注入，与此 API 不是同一职责。不可将普通工具 Toast 当成可信发行事件、安装成功回执或网页注入权限。
- 旧 Prompt Shortcuts preview/update-notification-demo.js 的底部演示条只属于 Mock；现有 src/platform/chrome/update-notice-page.js 是可关闭的临时网页通知，不能因清除旧永久文字而删除。

### UI 交互选型（仍待代码实现）

- **Side Panel：现有「扩展」Tab 内二级子页面**，点击「更新中心」后进入完整内容区，「← 返回扩展」返回原列表。保留一级导航和原 ToolHost/草稿、未决操作与焦点返回合同，不创建新一级 Tab 或第二 React Root。
- 更新中心正文：待更新、历史、OpenDesk 本体、提醒设置。显示名称、版本、可信来源、逐版本更新说明（没有则明说未提供）、新增能力/权限与状态。来源不可验证/离线时不能报告「已是最新版」。
- **PC app.html：复用同一 UpdateCenterPage 内容和控制器**；按既有宽屏布局决定是否呈现在工作区或右侧抽屉，但绝不新建并列更新源和安装器。下拉浮层不适合长列表和 280–420px 的 Side Panel；原权限审阅弹窗仍由原 Installer 独占。
- 「更新中心」入口是导航，「检查更新」才是执行检查的次级操作。0 项或静默时入口仍可打开历史/设置。安装按钮只进入原可信安装器；查看/标记已读不能扣减待处理数。HTML Mock 用于体验测试，不充当真实安装或网页通知证据。
- 当前 src/ui/react/components/update-notice.tsx 的 UpdateNoticeSlot 仍以 position:absolute 的非模态浮层实现，**二级子页面尚未实施**。

### 网页更新提醒的 P0 真实缺口（待修复）

当前 src/platform/chrome/update-notice-service.js 的 siteAllowed(origin) 只检查 ChatGPT、DeepSeek、Gemini 等白名单、Chrome Host 权限，以及 reading-toc 或 prompt-shortcuts 中任一个已被允许；而 checkToast() 通过 claimUpdateToast() 从**全部**待处理 Sidebar Tool 发行中选择候选，没有把每个候选 toolId 与当前网站实际运行/获准的同一个工具身份绑定。

因此，现有源码存在**相关网站上展示无关工具更新**的风险。来源白名单并不等于工具与页面相关；尚未取得此问题在 Chrome 发生的实机证明，不能将风险说成实机已复现。

必须满足的补丁验收：
1. 全局 badgeCount 仍显示所有有效待处理工具；网页 PageToastCandidates = 可信待处理候选 ∩ 与当前页面真正相关、已安装、已启用、已获准并在当前 document 运行的 toolId。不能因为阅读目录获准就显示另一个工具的更新。
2. 只有 Side Panel/PC 界面的工具仅在更新中心与角标提示；无网站权限、工具停用/卸载、实例不活跃、来源未知、隐身或敏感页面禁止网页 Toast。
3. claim / ACK / view / snooze / ignore / Worker 恢复与撤权隐藏均需重新绑定 releaseKey、toolId、tabId、documentId、可信授权和活跃实例。原网页、Tool DOM 或工具自身的 ui.notify 不能声明「官方发行」或伪造安装完成。
4. 仍复用既有跨标签 Web Lock、30 秒租约、同候选默认一次/显式稍后 24 小时最多第二次、Profile 同时最多一个 Toast 和全局频控；同一网页多个真实相关工具可聚合提示，但逐个独立安装审阅。
5. 优先补无关工具、权限撤销、跨页面导航、运行停止、同页多个相关工具以及多标签的负向测试；测试通过前不得宣称相关网页通知已合格。

### 工具生命周期：检查与提示分开

业务阶段：已安装 → 已启用 → 当前站点授权/活跃工具实例 → 读取可信更新快照 → 同一 toolId 的可信候选 → 用户提醒偏好/安全页面/频控 → 原 Worker claim → 真正渲染与可见 ACK → 查看/忽略/稍后 → 原可信安装审阅 → 真实安装与来源回执。

安装、工具启动、网页首次激活、Worker 恢复和用户打开更新中心是「核对快照」的契机；不要每次工具运行或标签切换都向服务器发 HTTP。过期时只能由原 Worker 按统一节流合并刷新；检查不必展示，展示不等于许可，点击安装也不等于确认完成。工具是否有更新不能改变旧版的合法运行状态。

页面切换、工具禁用/停用/卸载、站点撤权或用户切换静默时，应立刻重新判断并移除不再适合的 Toast；输入、IME、全屏、支付、敏感表单和正在执行重要操作时不抢焦点，退化为侧栏静态更新。

### 发行来源与远程更新仍未闭环

目前 loadOfficialCatalog() 主要读取**随 OpenDesk Browser 扩展打包**的官方发行目录；已有市场网站、有限的网页安装审阅交接和本机安装测试不等于旧 Browser 能及时发现服务器新发布的所有工具版本。Stay Focus 特例远程签名公钥仍为未配置，不构成通用在线市场更新源。

下一阶段先审计现有 build-official-tools、build-market-site、official-catalog、市场来源锁与安装器，尽量由原市场/CDN 提供签名的不可变发行 metadata（publisher、toolId、version、包 sha256、字节长度、能力增量、兼容性、可选真实变更日志、发布/撤回状态）。可信 Worker 验签、防回滚、来源校验后只产生可审阅候选；原 Installer 才能校验包、确认权限、安装并核对回执。不建立第二套 Registry/Installer/权限系统，不让网页传递任意下载 URL 执行。正式来源/密钥/部署未就绪时标为 BLOCKED，不能将 Mock 或本机 HTTP 演示充当上线。

### 唯一剩余执行顺序与验收

T01 已完成：只替换循环箭头（d23e37c）。
T02 P0：补无关工具不得网页误弹的回归用例，并最小修复候选与当前活跃工具身份匹配。
T03：先将已有交互预览改为「扩展 → 更新中心」二级页面，确认后增量接入现有 React 根，不重写 Toolbox/Installer。
T04：补空态、离线态、实际变更说明、OpenDesk 本体命名和生命周期节流与撤权隐藏。
T05：独立可信在线发行发现与原安装器闭环；生产来源前提缺失则 BLOCKED。
T06：Node 定向、npm run check、npm run build、Chrome for Testing、真实 Chrome 的截图与行为分层验收。六视角独立百分制，各项≥90 且算术平均≥95 才达到目标；没有真实 Chrome 证据不能评分代替验收。

跨对话严禁重复编写 Badge、UpdateNoticeStore、原通用 ToolToast、OpenDeskTool.ui.notify、网页 Toast、官方 Catalog、安装器或另设新通知数据库。只处理明确剩余问题并保留 main 的并行开发变更。

## R3 2026-11-12：扩展列表原位更新最小方案（取代 R2.1 二级更新中心提议）

**产品决策已确认，状态：UI/功能设计；正式扩展代码与 Chrome 实机验收仍待实施。**
原始目标：用户打开现有「扩展」列表，就能直接看到并审阅可信新版。更新入口尽可能少，不引入第二套扩展管理系统。
本节是 R3 唯一有效的新增 UI 决议；上方 R1/R2/R2.1 的“独立更新按钮、系统内置更新中心行、二级中心页、完整更新区、批量审阅队列”均只作为历史讨论保留，**不再作为本轮待实施项目**。

### 1. 唯一默认布局

- 「扩展」Tab 和 Chrome Action 保留现有更新数字角标；不新增一级 Tab。
- **移除「扩展」列表工具栏右上角独立下载/更新按钮**；不新增“更新中心”列表项，不显示“系统内置”字样，不插入“待审阅更新（3）”标题、固定大卡片或大横幅。
- 已安装且符合可信可审阅条件的工具按展示优先级排到现有默认已安装列表前部，行内仍使用原图标、标题、说明、类型及管理菜单。
- 该行右侧保留可见文字按钮：正常可信候选显示「更新」，需要新增权限时显示「审阅」；两者都只代表**进入原安装器的安全审阅**，绝不是一击安装。屏幕阅读器完整提示“审阅 XX 的更新”。
- 未有更新的工具与原布局一致；0 项无分组/空更新区域，静默偏好不隐藏可信候选本身。默认列表的展示排序不能写回安装 Registry；主动搜索、类型/范围筛选维持原筛选语义及结果顺序；一旦运行/焦点/用户工作流有待决事务不强制重排或切换当前页面。
- 280/320/360/420px 及 200% 缩放：更新行操作常显、预留宽度，不依赖 hover；长标题/版本信息可截断或换行，不能遮挡菜单/按钮，触控目标与键盘焦点可用。

### 2. 低频历史与提醒设置：原「⋯」菜单

- 已存在的已读/稍后/忽略/历史与全局/逐工具提醒偏好不可删除；从「扩展」页面现有工具栏「⋯」增加一个「更新记录与提醒设置…」入口，使用既有 React 更新状态控制器及记录面板，**不创建新安装中心、状态数据库或独立 React Root**。
- **2026-11-15 应用页边界修订**：独立 `app.html` 只呈现当前应用，不再额外插入全局「⋯」栏或更新记录面板；应用页不订阅、消费或清除全局更新打开请求。本规则覆盖下文历史 T02 将 PC 应用页改为菜单打开的实现记录。全局历史、提醒偏好及单项更新审阅统一保留在 Side Panel「扩展」原入口，应用自身的返回、刷新、设置和业务通知保持原合同。
- 任何时间（包含 0 项、静默、离线）都可手动进入查看历史和设置。关闭后返回先前入口、恢复焦点；网页 Toast 点击“查看更新”应打开现有「扩展」页并优先定位对应工具，不能跳到已被移除的孤立更新按钮。
- OpenDesk Chrome 扩展本体只报告 Chrome 可信事件和其管理责任，不作为内部 Sidebar Tool 更新按钮候选。
- 「忽略本版本」仅影响该版本的提醒/排序；若要恢复需在现有状态 owner 内设计显式操作和身份核验，不凭 UI 清零模拟安装结果。
- 没有真实逐版本发行说明就写“发行方未提供本次变更说明”，不能拿商品简介或测试文案充当正式 Changelog。

### 3. 单项更新触发合同与状态边界

1. 原 Worker 校验 installed identity + 官方可信候选 (toolId/version/sha256/source) + 来源记录 + enable 状态 + 未决事务及 capability delta，只有 status=available 或 review_required、非 ignored、无未知结果的候选允许显示可执行按钮。
2. **不得仅使用 `composeExtensionEntries().update` 版本比较布尔值作为安全操作授权**；该字段可用于显示弱提示，但可点击更新必须依赖最新核验结果的只读投影，并绑定原列表的安装身份与版本。
3. 点击「更新」/「审阅」→ 复核同一发行身份 → 原 `sidebarTools.openOfficialReview` / 原 Installer → 用户单项确认新增权限及影响 → 原安装锁、生命周期、数据保留与安装日志执行 → 安装及来源真实读回 → 确认成功后才移除该更新按钮。
4. 取消审阅维持旧版本；失败展示错误且保留可恢复入口；来源替换、同版本不同摘要、降级、离线、未核验、禁用/撤权、安装中、回执未知均不得提供可绕过原合同的快捷更新。旧版工具仍可合法使用，不以是否匹配最新 Catalog 作为普通运行前提。
5. 并发触发、重复点击、Worker 重启与未知 ACK 通过原 installer journal/Web Lock/verified write 协调；已读不减少 actionableCount；全局角标仍遵从提醒偏好，不将网页站点相关性错误用于全局计数。

### 4. 这轮明确不做的功能

- 暂停「更新中心系统内置应用」、更新二级子页面、独立更新卡片、更新分组标题和第二个顶部按钮。
- 暂停「更新所有」和「批量审阅」；当前 `src/marketplace/batch.js` 是固定套装批次协调，不是任意 Tool 的升级器。若后续多个用户真实需要批量能力，再由安装安全审计决定是否启用。
- 暂停新 Registry、新 Installer、新权限系统、独立后台数据库和重复的 HTML 预览。保留 R5.1 扩展中心原型并增量加入 R3 可信列表按钮的模拟。
- 远程可信发行发现、签名根配置、撤回/防回滚仍是**独立 BLOCKED 依赖**；随包 Catalog 不是旧版本 Browser 的实时在线最新版证据。不得将测试预览或版本示例作为正式发行。
- 网页 Toast 的 P0 身份相关性缺口仍未解决：全局 Badge 覆盖所有可信待更新项目；网页 Toast 严格限定当前文档相关、已授权、已启用、活跃的同一 toolId，不得提示无关工具；如无法证明关联，关闭网页 Toast 而不影响列表更新。

### 5. 实施与验收顺序（防跨会话重做）

- **D01 设计/预览**：修改既有 `prototypes/sidebar/extension-center-r47-frequency-first-preview.html`，演示 0/1/3/10 项、单项「更新」与新增权限「审阅」、历史设置入口、无重复 icon/系统行/分组标题；预览只模拟，不写安装记录。
- **D02 正式 React 接线**：`src/ui/react/tabs/tools.tsx` 与 `src/ui/react/app-shell.tsx` 复用原列表/更新控制器，将 Worker 可信可审阅投影映射到已安装行，按钮始终可见；在既有「⋯」提供历史/设置入口；撤销旧 `UpdateNoticeSlot` 独立 toolbar trigger，保留原历史功能与网页 Toast 打开路径。
- **D03 原可信 Installer 回调**：保持 `src/ui/tool-shell.js` 原正式身份核验与审阅调用，只处理因入口变化产生的导航/焦点/结果接线；无用户权限确认不得安装，不因简单文案虚构成功。
- **D04 P0 安全**：修复网页无关工具提示，补撤权、页面切换、禁用、停止、隐身、未知状态负向测试，确保 per-tab claim 使用真正相关同一工具。
- **D05 验收**：Node 定向用例 + `npm run check` + 生产构建 + 280/320/360/420px 与 200% 的 Chrome 实际截图 + 安装/取消/新增权限/来源冲突/未知回执；CI 构建出现其他并行 WebFlow provenance 阻断时不得放宽来源门禁，也不能称更新功能发布通过。

**验收标记**：本节为设计与执行合同，不表示正式 React 入口已经删除、远程发行发现已完成、Node/构建/真实 Chrome 已通过。六视角独立设计评分可用于方案比较，但最终产品分数须由真实验收证据支撑。

## R4 2026-11-12：正式原位更新源码增量（尚未完成实机验收）

> R3 最简原位更新决议不变。本节只记录已经推入 main 的正式源码差量及未闭环证据；不代表上线完成。旧 R1/R2/R2.1 的独立更新按钮或二级更新中心不是新需求。

- **已接线 T01**：`extension-center.js` 只为来源与安装身份已核实的安装行提供候选身份；`extension-center-model.js` 新增 `projectTrustedInlineUpdates`，须与 Worker `verified===true`、同工具版本/来源/摘要、可审阅且未忽略状态一致才展示右侧「更新」或「审阅」；仅默认列表展示排序，不改变 Registry 原序、搜索与筛选。
- **已接线 T02**：`tabs/tools.tsx` 行内文字按钮常显，原工具栏独立更新按钮移除；既有「⋯」加入「更新记录与提醒设置…」。原 `UpdateNoticeSlot` 状态控制器及历史/已读/忽略/稍后/提醒偏好继续复用，Side Panel 与 PC `app.html` 均改为菜单打开。网页“查看更新”转向现有扩展列表而非旧按钮；尽可能聚焦同一工具。
- **已接线 T03（待真实安装证明）**：`tool-shell.js` 的更新回调在调用原 `sidebarTools.openOfficialReview` 前再次查询原 Worker 的可信可审阅身份及当前官方 Catalog；旧行级菜单/详情也复用该回调，保持 Installer 和安装日志/确认/权限生命周期原实现。**尚未取得真实 Chrome 单项更新、取消、新增权限拒绝与安装回执**，不可宣称这些行为完成验收。
- **已修补 T04（安全降级）**：`update-notice-service.js` 的候选须同时满足同文档活跃工具身份证据和现有授权来源；claim 与显示/ACK 检查具体 toolId、tabId、documentId，切换标签/页面则隐藏过期 Toast。由于生产环境暂未接通可信的“当前文档活跃工具”证明接口，网页 Toast 默认不弹出，避免把全局更新误报到无关网站；Chrome Action 与 Side Panel 全局角标不因站点无关而扣减。未来若恢复网页 Toast，必须优先实测真实活跃证据和撤权回归。
- **测试待验收**：新增 `tests/environment/extension-inline-update-r4.test.mjs` 的 0/1/3/10 投影、冲突/未核验/忽略状态负向样例；扩展了 `update-notice-service.test.mjs` 和 `update-notice-state.test.mjs` 的当前网页关联过滤测试。上述用例属于*已写测试代码*而非 PASS 回执。Node、`npm run check`、生产构建、280–420px / 200% / 明暗主题及真实 Chrome 安装验证未完成证据核实；CI 状态需按相应 main SHA 逐项读回。
- **独立阻塞依旧**：通用可信在线发行发现与发布者签名未作为本 R4 实现；原 WebFlow provenance 构建失败应单独归因，不得放宽 bundle 来源门禁。严禁因为本节更新重新设计独立中心/第二套 Installer/批量更新。

本轮相关提交至少包括：`0abac3f`（P0 关联）、`d805005`（Worker/来源投影）、`97fc19f`（行内 UI）、`eb94934`（React 连接）、`793ca9a` / `c8c2f24`（历史菜单）、`6bcb49d` / `62c6552`（共享原审阅回调）、`d926f77`（网页生命周期）、`b1230c4`（额外负向样例）。完整代码及验收进度以 GitHub 最新 main 为准，不得重复已落地差量。

## R5 2026-11-12：真实验收接续、当前阻塞与差量核验

**任务 ID：** `OD-EXTENSION-INLINE-UPDATE-R5-FINAL-CLOSURE`。仍坚持 R3 原位更新，不重新开发独立更新中心。最终合格条件是旧版真实安装 → 行内更新/审阅 → 原 Installer 用户确认 → 真实 Registry/来源/版本读回；取消、拒绝及 UNKNOWN 不能被宣告成功。

- **远程检查基准：** `main` 在本轮检查时为 `ee9933f5140ad93abee1e3fafb93d355a77d9d0f`，相对上一轮记录 `54f0e7e9` 前进 9 次提交；检查时的 R4 原位更新核心源文件没有出现在这一段新增差量中。之后仍必须按实际最新 HEAD 验证。
- **审计定位与最小修复：** `update-notice-service.js` 的普通列表查询允许使用 5 分钟内缓存，原 `tool-shell.js` 点击更新亦使用普通列表查询；R5 为可信审阅点击增加 `fresh:true`，由已有 Worker 强制重新协调 Catalog、Registry 和来源。原 `reconcile()` 检测核对期间 Registry、来源或启停状态变化时返回 `null`，但外层仍可能将本轮标为 verified；R5 改为明确核验失败、全局 Badge 安全降级。增加两个相应 Node 回归用例；未重造任何安装/通知系统。
- **GitHub CI 最新审计：** 在 `ee9933f5140ad93abee1e3fafb93d355a77d9d0f` 上，App CI [43244259824](https://github.com/shopable-ai/opendesk-browser/actions/runs/43244259824) 的 `webflow` 作业失败，涉及恢复锁及任务恢复测试；[43244259780](https://github.com/shopable-ai/opendesk-browser/actions/runs/43244259780) 的 Site access 失败涉及 debugger 授权断言、编辑器与侧栏布局；[43244259841](https://github.com/shopable-ai/opendesk-browser/actions/runs/43244259841) 的 axiosx HTTP 失败涉及兼容合同；[43244259782](https://github.com/shopable-ai/opendesk-browser/actions/runs/43244259782) 的 Page userscript 失败涉及独立页面脚本/侧栏回归。未在上述失败中看到可直接归因于本 R5 行内更新改动的栈，但它们证明全局 CI 不绿。
- **执行环境：** 当前 ChatGPT 会话的本机 CodexPro 与 OpenDesk Mac 本地桥连接不可用；本轮不能运行列明的 5 组定向 Node、`npm run check`、`npm run build`、Chromium/Chrome、280–420px 与 200% 视觉测试。新测试为 SOURCE_ADDED / NOT_TESTED，而不是 PASS。此前 R4 32/32 的历史 CI 不涵盖新加的 `extension-inline-update-r4.test.mjs`，不能代替此次运行。
- **真实安装证据：** Installer 打开、旧版→新版真实安装、新版本与来源读回、取消、权限拒绝、同版本不同 SHA、事务中断和 `E_OUTCOME_UNKNOWN` 的真实 Chrome 逐项验证：**NOT_TESTED**。不得宣称已经发布或取得 95 分以上实机验收。后续在可用本机执行环境从此提交差量测试开始，只修复可复现的新问题；不要再执行 R3/R4 已提交的架构重做。


- **PC 应用页面补充围栏：** `app.html` 的历史审阅链接必须先按原生点击栈开启 Side Panel；真实 Side Panel 接收到该内部导航后，在展示原 Installer 前再次使用同一 Worker `fresh:true` 过滤已安装、未忽略、版本/SHA/来源一致的可信候选。普通 Marketplace 安装导航不受此专用围栏影响。此增量仍是 SOURCE_PATCHED / Chrome NOT_TESTED。

- **R5 定向 CI 追踪：** 在既有 `.github/workflows/extension-center-r4.yml` 的 `npm ci` 后增加唯一 R5 定向步骤，依次运行 5 个指定 Node 测试文件，保留 `R5_EXIT_CODES` 各组退出码；同时更新该工作流的路径触发集合以包括 Worker/测试文件。其 GitHub Runner 结果仍要以对应 HEAD 与实际作业日志为准，不等同于真实 Mac Chrome 安装事务。新增 CI 接线属于测试覆盖，不是第二个安装或更新系统。

**2026-11-12 历史结论：BLOCKED（当时缺少本机验证/构建及真实 Chrome 事务证据）；后续状态见下方本机复测记录。**


### R5 2026-11-13：本机专项复测与真实 Chrome 入口阻塞

任务仍为 `OD-EXTENSION-INLINE-UPDATE-R5-FINAL-CLOSURE`。本轮复用现有行内更新、Worker 和原 Installer；未修改产品源码、权限、官方来源、SHA 门禁或 Registry。目标仍是从已有扩展列表完成一次可信旧版→新版真实安装，并读回真实结果。

**差量与环境。** 本轮开始为 `main@730d9b4e037e200c9c4e486b6ebe654a7388a5a3`，远程 `main` 实读为 `90938be4bc87983c8f245c269bb1a7a04c28b01c`。`f5601edc`、`3a87b6c`、`a3afa07d` 均已在 HEAD；`a3afa07d..HEAD` 中列明的八个 R5 核心文件、五组测试及原 CI 接线没有提交差量。开始时工作区有 76 条未提交/未跟踪路径，另有并行修改，包括 `tools.tsx`/`app-shell.tsx` 的预装提示接线，均保留。本机 Node `v24.16.0`、npm `11.13.0`；不能将此次 Node 24 结果冒称 CI 的 Node 22 结果。

**测试故障归因与最小维护。** 首次交互专项 59 项中 57 PASS、2 FAIL，正常 exit 1，约 117.65 秒。第 36 项的 DOM 节点相等断言失败后，用约 113 秒展开整个循环 DOM 差异；本机并未发生测试死锁、异步资源悬挂或 Runner shutdown。历史预览断言还遗漏了原 Root 已有的共享更新记录 aside、历史/生产菜单 ID 对应关系和 `updateVerified=true`。按现行原位更新合同修正这些 C 类断言，仍明确检查单一 Root/挂载、无独立更新按钮及可信标记，改用布尔身份比较以避免巨大失败输出；原测试全部保留。修后 59/59 PASS，exit 0，6.281 秒。

React 专项首次 exit 0 但 18 项全部因缺少 `OPENDESK_PLAYWRIGHT_MODULE` 而跳过，记录为 NOT_TESTED。随后使用本机既有 Playwright 和 CFT 155.0.8059.39 显式执行，发现夹具不处理生产组件已有的 `css?raw` 导入。仅在该测试的内存构建中补齐 Vite 等价的原始 CSS 文本导入；不改产品资源加载或 CSP。修后已实际执行到 18 项，其中 7 项使用旧 Page 详情文案、恢复按钮或诊断入口。核对现行组件与文案后，测试通过当前紧凑状态、导航设置管理页及“恢复自动运行”按钮继续验证相同用户操作，保留伪点击不得派发、原代际、单次恢复、ACK 不算读回、过期读回失败和刷新焦点断言；未修改产品以迎合旧选择器。最终 **18/18 PASS、0 skipped、exit 0，37.859 秒**，详见修后日志。此专项是生产 Controller/React 加服务替身的独立 headless UI 夹具，**不是真实已安装扩展验收**。

本轮退出码、原始失败与修后日志见[证据索引](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/results.json)。五组最终结果为投影 4/4、通知服务 15/15、通知状态 12/12、交互 59/59、React 页面 18/18，合计 108 项均为本次本机 exit 0、0 skipped；覆盖 0/1/3/10 候选、排序/筛选、能力审阅、Worker fresh 核验、并发身份/来源漂移、同版本不同 SHA、关联 Toast 与全局 Badge。取消/未知不成功与不重放、旧安装动作等证据只按实际 Node/夹具范围报告，不能替代 Chrome 安装事务。

**检查与构建。** `npm run check` 在测试夹具修复后 exit 0，1430 个源码/测试/构建文件语法及原 CSP、SDK/构建合同检查通过；两份测试另经 `node --check` 和 `git diff --check` 验证。由于其他任务正在使用仓库 `dist/production`，本轮在忽略的 `artifacts/extension-inline-update-r5/20261113/build-source` 冻结源码与本地依赖副本，用原 `npm run build`、原来源保护和独立输出守卫执行 production 构建；没有分支、Git worktree，也没有覆盖共享输出。最初快照依赖符号链接被来源门禁拒绝、遗漏 `native-agent` 根目录导致解析失败，均归 D 类快照环境问题并在快照内修复。随后一次实际构建 exit 1：`Trusted AI Proxy source changed; review and re-pin: projects/ai-proxy/src/service.ts`。该文件工作区 blob 为 `36279f234c4cbc1d379698767a9c71ac2620938e`，HEAD 与 `a3afa07d` 均为 `2c49b2f3dcdc8956faf0a7bd858837854e792fb8`，属于 B 类并行模块改动；[原构建失败日志](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/build-blocker.log)保留为历史证据。

本地提交 `3c1f40eab4c9fc982d909b16095121e73a4bf0a7` 后，收尾发现并行 owner 又修改了 `tools.tsx` 的预装说明 UI，并更新 AI Proxy `trusted/source-lock.json`。仅复验受影响两组 UI：交互 59/59、exit 0、5.261 秒；React 页面 18/18、exit 0、34.910 秒，均 0 skipped，六个关联输入在复验前后摘要一致。[追加 UI 复验与输入指纹](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/parallel-recheck.json)。当前 `verifyTrustedAIProxySources` 已通过，因此原 AI Proxy 失败不再作为当前阻塞；本任务没有修改其源码或来源锁。更新自有快照后，原 `npm run build` 重跑 **exit 0、79.994 秒、131 个资源、构建期间无输入漂移**，包哈希 `8cbcc710aaa60f77f6992dd14e4b24a63b7388872fa9a5518391a3550d1af2cf`。[构建回执摘要](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/build-after-lock-update.json)和[日志](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/build-after-lock-update.log)对应此独立 production 产物；该包未加载进 Chrome，不能冒称实机候选已生效。 共享 UI 变更后另执行最新 `npm run check`：exit 0、62.724 秒，仍为 1430 个文件及原安全合同检查通过，见[最新检查日志](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/check-closure.log)。

**真实 Chrome 的实际观察与停止边界。** 日常 Chrome `157.0.8103.78` 可用。只读原生 AX 显示工具栏“打开侧边栏 · 6 项扩展待更新”，原 Side Panel 为未结束的“导入扩展”界面。仅过滤读取当前扩展的配置元数据，确认实际登记 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`、加载路径 `/Users/shopme/Documents/workspace/opendesk-browser/dist/development`；初次检查此路径缺失；独立复核时并行 owner 已恢复该目录，manifest 为 `0.1.0 / OpenDesk Browser Developer`，原开发 writer PID `23096`（UTC `2026-11-12T17:16:49.185Z` 启动）监听 `43119/43120`。当前属于持续开发输出，服务监听不证明 Chrome 已连接或应用新 revision；运行代码指纹与 Chrome serve 连接仍未核实。`opendesk browser doctor` 的本地 ID 及 Native manifest `allowed_origins` 均匹配此 ID，但 `connected:false`、`socketExists:false`；这不证明 Native 握手在线，也不单独证明安装器受 Native 阻断。

初检时，原生 UI 锁属于另一对话 `01a1d0bb-8e3f-7860-be5a-9fac77b0e052`，本任务申请返回 busy；定向 CUA 绑定亦超时。ego TaskSpace 107 完成可用性检查后已释放；其中扩展页导航 `ERR_FILE_NOT_FOUND`，不作为 Chrome 替代证据。[初检记录](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/chrome-preflight.json)仅代表当时时点。收尾再次申请时锁已可用，本任务取得锁后通过定向原生 CUA 关闭未选择任何包的空导入界面，打开真实扩展列表与调试诊断。实际列表有 20 个扩展、Action/Tab 角标均为 6，仍有独立“更新中心”，未观察到 R5 行内更新/审阅按钮。调试显示构建 revision `e3fd4b6bccf7fe3e57fc063e284103b0763d0b0abebc45288795150461ecb2b8`，并明确显示“源码已编译；任务、原生请求或未知结果仍未释放，自动刷新已延后。”；执行槽为“繁忙 / 未就绪”。此 revision 不是 R5 已应用或网页 SDK 已重注入的证明。未强制刷新、取消活动任务、改 Registry 或 Native 配对；已返回扩展列表并释放本任务 UI 锁。截图已在本对话工具回执显示，脱敏 AX 等效证据见[Chrome 收尾记录](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/chrome-closure.json)。取消空导入不计为取消 Installer 审阅。当前阻塞是已存在活动/未知效果的安全刷新栅栏，不能从旧运行代码评价 R5 产品表现。

已找到合法候选材料：Prompt Shortcuts `1.1.20`（143868 字节，SHA-256 `e93e1bde0a9fb7953fafbba1f1a71266890706f412f47f6209389c7b4afbf5ef`）→`1.1.21`（144417 字节，SHA-256 `1497236d8e79117077b447fbe930182a1aec1c5e29cf14ae4d9a7dd02ee445d2`）。本机发行 descriptor 与包原件摘要一致，旧版同时绑定已提交的官方历史发行快照；仅有材料，不证明旧版已通过官方入口安装或运行目录已包含新版。后续必须经原官方审阅链建立/核实旧版来源回执，不直接写 Registry 或模拟安装来源。[候选原件记录](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/candidate-materials.json)。通用在线发行发现/发布者签名不扩入本轮；`987cd1df4` 的缺失 AI Proxy bundle 属于另一任务，不能列为本任务必需资源。

**实机结果与六视角评分。** 本任务未点击真实更新，Installer 打开、实际安装事务、新版本/来源/SHA 读回、取消/拒绝新增权限/来源冲突/版本冲突/事务中断/UNKNOWN，以及 280/320/360/420px、200%、明暗主题、长名称、菜单/焦点和网页关联 Toast 的真实扩展矩阵均为 NOT_TESTED。用户体验、信息架构、视觉与无障碍、更新状态与生命周期、安装权限与供应链、工程质量及回归六个产品视角均缺少本候选实机证据，因此实际产品评分为 NOT_TESTED，不给出虚构百分数，也不计算综合平均或宣称达到 95/90 门槛。

**本轮产品结论仍为 BLOCKED。** 当前下一条实际用户操作是：由相关 owner 结清现有任务、原生请求或未知效果，让原安全刷新正常完成并核实 R5 运行 revision，随后用上述可信版本材料经原扩展列表执行并取证一次真实更新。源码/夹具通过不自动进入 PASS；不重做 R3/R4、不放宽门禁、不补造来源、不自动重放安装事务。


独立 verifier 已只读核对两测试最终 diff 与原始日志：测试维护 PASS，未发现 R5 新增产品回归；指出的开发目录时点问题已按新读回纠正。该审查没有重跑或提升实机证据，六个产品分数仍为 NOT_TESTED。[独立审查记录](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/independent-review.json)。

用户已明确选择保留本轮本地提交、暂不推送。远程 `main` 收尾实读仍为 `90938be4bc87983c8f245c269bb1a7a04c28b01c`；本任务未执行 push，保留四个既有本地提交及其他工作区改动。

### R5 2026-11-13：接续复核与当前运行边界

本次接续从 `main@3c1f40eab4c9fc982d909b16095121e73a4bf0a7` 开始；期间另一 owner 提交了 `4870c4184bec2a70b094d59ed26e6f97278ace68` 的收尾证据，已读回并保留。远程仍为 `90938be4bc87983c8f245c269bb1a7a04c28b01c`。`f5601edc`、`3a87b6c`、`a3afa07d` 均已存在；`a3afa07d..HEAD` 的八个 R5 核心文件与原 CI 接线无提交差量，仅两份专项测试已有前述维护。工作区的预装提示、AI Proxy、Cookie Editor、Page/Host 等并行修改均未覆盖；本次没有产品源码改动。

**当前专项结果。** 五组最终为 4/4、15/15、12/12、59/59、18/18，均 exit 0、0 skipped。首次 React 因执行者误用 `OPENDESK_CHROME_EXECUTABLE` 而启动失败；改为测试实际读取的 `OPENDESK_CHROMIUM_EXECUTABLE` 后正常执行，没有修改产品或断言。并行 CSS/i18n 在初次测试期间变化后，仅复验两组 UI：4.856 秒与 24.344 秒，八项关联输入前后摘要一致。最新 `npm run check` exit 0，1430 个文件及原安全合同通过。测试浏览器仍为独立 CFT 155 夹具，不是实际安装事务。完整命令、退出码、输入指纹与本机日志摘要见原记录的 `continuation20261113` 字段；完整原始日志仅保留本机忽略目录 `artifacts/extension-inline-update-r5/20261113-resume/`，见[接续证据索引](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/results.json)。独立 verifier 未发现两份测试维护删除原安全断言，同时明确指出 Installer 替身不能证明真实更新链。

**构建必须区分输入与产物。** 先前 production 构建的原回执仍为 exit 0、包哈希 `8cbcc710aaa60f77f6992dd14e4b24a63b7388872fa9a5518391a3550d1af2cf`。本次逐项比较其 804 个输入，当前 `src/sidebar-tools/bridge.js`、`src/ui/sidebar-tools.js`、`src/ui/extension-center-localization.js`、`src/ui/extension-center.css` 已有后续并行变化，不能将该回执提升为当前整个工作区 BUILD_PASS。另建自有快照时，复制忽略的项目预览生成物触发 ENOSPC，尚未启动 npm 构建；已删除本任务新建的半成品，未清理其他 owner 资源。当前原命令 `npm run build` 实际 exit 1，原因是 `43120` 输出守卫 `EADDRINUSE`；现有开发 writer PID `35698`、`dist/development` 和共享 production 输出保持原状。这些均为 D 类执行环境问题，不是已复现的 R5 产品缺陷，也没有放宽来源锁。[实际构建退出日志](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/results.json)。

**实机再次读回。** 通过精确 app 路径绑定日常 Chrome 并取得/释放原 UI 锁；实际 Side Panel 仍有 20 个扩展、Action/Tab 角标 6 和旧独立更新中心，没有观察到 R5 行内按钮。调试再次显示 revision `e3fd4b6bccf7fe3e57fc063e284103b0763d0b0abebc45288795150461ecb2b8`、执行槽“繁忙 / 未就绪”，以及“源码已编译；任务、原生请求或未知结果仍未释放，自动刷新已延后。”。已返回扩展列表；未强制刷新、取消任务、写 Registry 或修改配对。[本次实机等效 AX 记录](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/chrome-closure.json)。通用 CUA inventory 超时后，直接 app 绑定成功；Desktop Tunnel 的 HTTP 429 不作为产品故障。ego TaskSpace 111 已释放，其目录页与打开侧栏动作不计为真实 Chrome 更新验收。

Prompt Shortcuts 的合法历史版本页已确认存在：`http://127.0.0.1:43132/apps/opendesk/prompt-shortcuts/versions/1.1.20/`。页面原按钮可经固定版本 intent、descriptor/包摘要核验及原 Installer 建立真实市场来源；不得手动补写来源或绕过降级保护。两版原件与 descriptor 摘要再次一致。不过 `43132` 当前未监听，日常开发通道虽已配置该 Origin，R5 尚未安全应用；现有独立 production 候选的市场通道为 `enabled:false`，也不能直接冒充可执行此历史版本安装链的新候选。

**结论仍为 BLOCKED。** 本次未打开目标 Installer、未执行真实更新，版本/来源/SHA 读回、取消/权限拒绝/冲突/事务中断/UNKNOWN 及同候选视觉焦点矩阵均为 NOT_TESTED。六个实际产品维度全部 NOT_TESTED，不编造百分数或综合平均。下一条必要操作仍是由相关 owner 结清现有活动和未知效果，让原安全刷新正常应用 R5；核实运行 revision 后，恢复原合法市场入口并执行一次旧版→新版的列表安装闭环。本轮只提交接续证据；未推送现有包含其他任务提交的本地主分支链。

### R5 2026-11-13：真实列表已出现行内更新，安装操作仍待 UI 资源

后续只读原生 CUA 观察已改变上述运行判断：日常 Chrome 的 Side Panel Host 已变为 `0fbf0041-4882-4e14-86bd-1e7cba7723b4`，真实列表不再显示独立更新中心，而是原“更新记录与提醒设置”区域及顶部六个行内候选。视频倍速 `1.2.3`、提示词快捷按钮 `1.1.21`、网页笔记 `1.1.11`、知识收件箱 `1.2.9`、Time Review `1.6.0` 显示“更新”，AI VIP Share `1.4.34` 显示“审阅”；其后为无更新的原工具行。20 个扩展、Action/Tab 角标 6 继续可见。此证据证明 R5 展示入口已出现在真实 Chrome，取代先前“仍运行旧入口”的当前判断；尚不证明精确构建指纹、Installer 事务或版本/来源/SHA 读回。

当前下一条操作已收敛为点击提示词快捷按钮的行内“更新”。但原生 UI 锁仍属于 `01a1d0d8-ab7b-7572-8261-cfef6f806159`，本任务按原协调入口申请返回 `native UI busy`，未争抢、点击、强制刷新或终止其他 owner 的任务。开发 PID `35698` 已实查存活并监听 `43119/43120`；市场 `43132` 未监听，磁盘约余 209 MiB。此时安装链仍为 NOT_TESTED，不以运行进程或锁文件冒充安装证据，也不伪造来源。

最新 AX 等效记录与候选列表保留在原 [Chrome 证据](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/chrome-closure.json) 的 `latestInlineRuntimeObservation`；原 [结果索引](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/results.json) 同步记录当前资源阻塞和下一步。其他 owner 随后修改了列表文案、UI 和测试，108 项既有 PASS 继续只绑定其已记录输入，不扩大为当前全部输入通过。本轮未改产品源码或重复测试。

**目标仍未达成，状态为 BLOCKED。** 原生 UI owner 释放资源后，由本任务重新取得 UI 锁、核实已安装旧版与原来源，从已经出现的行内按钮打开原 Installer，完成真实更新和读回；取消/拒绝/冲突/UNKNOWN、视觉焦点矩阵与六维产品评分仍待相同候选实测。本记录不将“按钮已出现”提升为最终 PASS。

### R5 2026-11-13：待更新行入口持续可见修复

最新优先级为“需要更新的扩展，在列表中，更新按钮不应该消失”。本轮从 `main@6781ad571befc8d9e65c72630786184ad86e10cc` 接续，先核对相关未提交差量，没有创建分支、worktree、PR，也没有覆盖并行 UI、Page、Cookie Editor、AI Proxy 或 Send Queue 修改。

**已复现的触发条件。** 当前未提交布局差量将 `.ec-row--has-update .ec-row-actions` 原有常显属性移除，导致非最后交互行的更新按钮继承 `opacity:0 / pointer-events:none`；HEAD 原规则本身保留常显。另有既存逻辑将 `ignoredAt` 直接作为列表投影和手动审阅的拒绝条件；Worker 核验暂失效、事务 pending/UNKNOWN 时也会把入口整体移除。后两者把提醒选择或暂不可执行误当成没有更新。

**最小修改。** 将更新行常显保证与布局单独声明；行内投影不再按忽略、已读、关闭或稍后过滤。仍需精确匹配已安装行的 ID、旧/新版本、官方来源及 SHA；身份不再匹配或已读回完成时撤下旧候选。核验未确认或 Worker `unknown` 的同一候选只显示禁用入口及原因，不开放审阅或重放安装。停用状态可保留同一候选的禁用展示。Side Panel、PC `app.html` 及 PC→Side Panel 接收端取消“忽略提醒即禁止手动审阅”的条件，保留 fresh Worker、Catalog、原 Installer、权限及真实回执链。提醒偏好、Toast、Badge 和通知计数语义未修改。

**本轮证据。** 新回归先产生 4 项预期失败，修改后投影/真实组件 DOM 与 CSS 回归 8/8 通过（exit 0）；手动审阅路由专项 18/18 通过（exit 0），覆盖 PC/Side Panel、忽略提醒、fresh 核验与身份/来源/SHA 拒绝路径。`npm run check` exit 0，检查 1431 个文件。源组件及原 CSS 在独立 ego TaskSpace 114 中复现第二行透明、不可命中，临时修改常显属性后命中成功，读取修复后原样式也成功；非悬停、其他行焦点、搜索返回、取消后仍可见，UNKNOWN 禁用。该环境是生产组件的受限测试夹具，不是已安装 Chrome 或真实 Installer；TaskSpace 与临时服务已结束。命令、输入摘要和限制见 [按钮持续可见证据](../../framework/workstreams/evidence/extension-inline-update-r5-20261113/button-visibility.json)。

较宽交互文件当前为 58/59（exit 1），失败是并行 `app-shell.tsx` 新增无 `document` 时访问 `document.activeElement` 的 SSR 路径；本任务未修改该文件。ToolShell 完整文件还有两个既存 preview 失败，专项手动更新路径通过；不以跳过或修改无关断言制造全组 PASS。未重复历史全量构建，没有启动第二个开发 writer。

**实际运行边界。** 日常开发 writer PID `35698` 仍监听 `43119/43120`，沿用 `dist/development`。精确绑定 Chrome 的只读 AX 观察看到真实 Side Panel `ccfcjegpkdlgbclopjmadlcjedelidmf` 当前停在导入窗口并显示 `E_TOOL_RUNTIME_MISMATCH`；本任务没有取消其他 owner 的审阅或强制刷新。两次 `ui-acquire` 均因另一 owner 占用返回 busy。当前运行 revision 未重验，修复后的持久实机生效为 `NOT_TESTED`；真实更新未执行，版本/来源/SHA 未读回。原生取消、权限拒绝、冲突、中断/UNKNOWN、同候选完整视觉/焦点矩阵及六维评分继续 `NOT_TESTED`，不计算综合分，不宣布最终 PASS。下一条实机操作仍是取得 UI 资源后核实运行版本，从提示词快捷按钮行内入口进入原 Installer 完成更新与读回。

## 9 2026-11-30：移除低频更新历史与提醒设置入口（用户最终决策）

**本节覆盖并取代 R3 中“低频历史与提醒设置：原「⋯」菜单”以及此前所有要求用户打开独立更新历史/偏好面板的建议。** 历史章节保留为决策背景，不再代表当前产品要求。

### 当前有效产品决策

- 删除 Side Panel「扩展」工具栏「⋯」菜单中的「更新记录与提醒设置…」入口。
- 删除独立更新历史/提醒设置面板、对应 UI 样式、打开/关闭/焦点管理与 React 挂载链路。
- 不增加新的更新按钮、更新中心页面、一级导航或设置入口。
- 更新仍直接显示在现有扩展列表对应工具行，使用原有「更新」/「审阅」入口，并继续调用原可信 Installer。
- 现有 Chrome Action / Side Panel 更新数字角标继续保留；可信更新检测、版本/来源/SHA 核验、Toast 必要提醒与安装回执核验继续由现有 Worker 和状态服务负责。
- 已有更新状态记录仍作为内部状态与审计依据，不再承诺提供用户可浏览的完整历史页面。
- 移除用户可修改全局/逐工具提醒模式的界面与 `set-mode` 消息写入接口；既有 v1 状态字段继续兼容读取，避免破坏旧 Profile 数据。已有用户设置不在本次静默重置，后续如需迁移必须单独评估通知行为与兼容性。
- 「查看更新」等已有通知动作继续导航到现有 Side Panel「扩展」列表并定位相关工具，不得导航到已删除的历史面板。

### 当前代码边界

- `src/ui/react/tabs/tools.tsx`：不再渲染更新历史菜单项或独立面板 Slot。
- `src/ui/react/app-shell.tsx`：只消费更新状态投影，用于角标、列表排序与通知导航；不再持有历史面板打开状态。
- `src/ui/react/components/update-notice.tsx`：保留轻量状态读取 Hook，不再导出历史面板组件。
- `src/platform/chrome/update-notice-service.js`：保留可信发行核验、Toast 生命周期、Badge 同步与状态动作；不再接受 `set-mode` 偏好写入。
- `src/platform/chrome/update-notice-state.js`：保留历史状态数据结构与旧 Profile 字段兼容，不再提供用户偏好写入函数。
- 原 `src/ui/react/components/update-notice.css` 独立面板样式已删除。

### 验收要求与当前状态

本轮已将上述产品边界写入 `main` 的源码与回归测试。源码变更已写入不等于测试已通过：必须继续执行 `node --test tests/environment/extension-inline-update-r4.test.mjs tests/environment/update-notice-state.test.mjs tests/environment/update-notice-service.test.mjs`、`npm run check`、`npm run build`，并在真实 Chrome 确认菜单入口消失、更新角标和行内审阅仍可用。未取得执行回执前，Node/构建/真实 Chrome 状态均不得标记 PASS。
