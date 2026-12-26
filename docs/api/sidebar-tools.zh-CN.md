# 扩展中心「应用」Sidebar Tool API 参考

> 本页说明 **`opendesk.sidebar-tool.v1/v2` 的现行工具包与受限接口合同**；历史 R 章节按其注明的范围阅读。**所有同类型工具的统一开发方法**（选型、目录规范、预览、打包、安装、测试）请先阅读 [Side Panel 工具统一开发规范](sidebar-tool-development.zh-CN.md)。示例见 [examples/sidebar-tools](../../examples/sidebar-tools/README.zh-CN.md)；AI/Codex 用 [开发 Skill](../../.agents/skills/opendesk-sidebar-tool-dev/SKILL.md)。

这是 Side Panel「扩展」中的「应用」类型 HTML/CSS/JS Sidebar Tool 包（现行入口见 [R4 产品规格](../product/sidebar-ui-spec.zh-CN.md)），不是单独的 Chrome 扩展，不是 `opendesk.task.v1`，也不是 Controller/Page USER_SCRIPT 项目。**第三方的开发合同由本文、[统一开发规范](sidebar-tool-development.zh-CN.md)、工具配置、示例及公开 SDK 确定，不依赖 Browser 内部 `src/`**。若文档与行为冲突，由平台维护者凭实际复现再核对 Host、Broker 和打包实现，不能要求第三方直接调用内部函数。

### UI 展示容器提示（2026-11-09；运行验收待完成）

同一已安装 Sidebar Tool 可由原宿主在侧栏和固定扩展标签页运行，不需要创建另一个安装包。当前源码开始为沙箱 `OpenDeskTool` 提供**只读** `surface` 字段，其值为 `'sidebar'`（缺省）或 `'page'`（宿主工具标签页）；原有 `root/request/setNavigation` 和所有安装/存储/浏览器权限保持不变。可选示例：

```js
const surface = globalThis.OpenDeskTool?.surface === 'page' ? 'management' : 'sidebar';
// 仅选择本工具自己的布局；不能以 surface 推断权限或信任级别。
renderTool({surface});
```

这是**展示提示**，不是 SDK 授权令牌、当前网页类型、页面执行世界或者操作浏览器标签页的能力；旧 Bridge 未提供时安全回退到 `sidebar`。同一安装版在两个容器中仍是独立 UI/iframe 实例，数据访问须走各自有权的 `OpenDeskTool.request`，按已有业务存储/乐观并发合同确认保存，不共享未保存草稿。

### 打开当前应用自己的 PC 页面（app.html · 源码接线、安装验收待完成）

同一安装身份的 `sidepanel.html` 与 `app.html` 共享现有 Host、SDK、Bridge、Authority、存储和公共 React ToolHost；UI 可以按只读 `OpenDeskTool.surface` 选择紧凑布局或完整管理布局，两个页面的 React 实例、内部路由、焦点及未保存草稿相互独立。

`OpenDeskTool.openOwnPage({view:'scripts'})` 与 `OpenDeskTool.openOwnPage({view:'settings',section:'profiles'})` 只允许从**当前应用内**的真实用户点击/Enter 同步发起，在第一个 `await` 前调用；旧 Host 不支持时应保留侧栏原导航。参数只含 `view` 和可选 `section`（小写安全 slug，1–40 字符）。不能传递 URL、toolId、脚本、安装身份或新权限。Bridge 和 Host 双重校验，具体业务路由由应用自有声明核对。

新 PC 页为同一个扩展内的 `app.html?toolId=<当前应用>&view=<应用支持视图>&section=<可选栏目>`；直接打开的 URL 只是展示定位符，顶层扩展页面须与真实 Chrome tab 身份创建并核对 session-scoped `hostInstanceId`。原安装身份、真实 sender document、epoch、权限和撤权校验保留；路由字段不会自动启用代理、运行任务或重放 unknown。`{opened:true}` 仅是 `tabs.create` 的回执，并不证明页面加载、持久化或业务动作成功。

当前源码映射：AI Proxy 支持 `settings` 的已有七栏目；Web Flow 支持 `scripts` 的已有脚本 Tab（**旧正式工具包若尚未消费 initialPage，仍须走独立候选包晋升与安装验收**）；Bookmark Manager 目前没有已确认的独立 `settings` 业务视图，显示不支持而不是冒充成功。没有视图映射的其他 HTML/React/Vue 工具仍可打开 `app.html?toolId=...` 的自身默认页面，复用原 sandbox SDK、权限和存储。旧合法 `sidepanel.html` 的 settings/section 深链接继续兼容。

失败代码 `E_PAGE_TARGET`、`E_USER_GESTURE_REQUIRED`、`E_TOOL_CHANGED`、`E_PAGE_BUSY`、`E_PAGE_UNAVAILABLE`、`E_OUTCOME_UNKNOWN` 不变；dirty/busy、失效实例、旧响应与未知副作用不会自动重放。源码定向测试、构建、隔离 Chromium 和已安装验收必须分层出证据。


### 非阻断消息：OpenDeskTool.ui.notify（R1.2 生命周期与可安装实验室）

**SOURCE_IMPLEMENTED；R1.2 新增能力须以最新 CI 与真实 Chrome 另行验收。** 原有 `ui.notify({message})` 和字符串简写及 boolean 返回完全保留。R1.2 在原沙箱 Bridge、Host、唯一 React Toast 上增加同一条消息的受限更新／关闭句柄。它仅属于已安装 Sidebar Tool 自己的 Side Panel / PC `app.html` 宿主，不是 Quasar 运行时、网页注入、系统通知或可信更新／安装 API。

```ts
type NotifyOptions = {
  message: string;  // 必填，去空白后 1–160 字符
  type?: 'info' | 'success' | 'warning' | 'error' | 'positive' | 'negative';
  caption?: string; // 可选，去空白后 1–120 字符
  position?: 'top-left' | 'top-center' | 'top-right'
    | 'bottom-left' | 'bottom-center' | 'bottom-right'; // 成功默认底部居中，其余默认顶部居中
  timeout?: number; // 默认 5000ms；0 为仅手动关闭，或 1000–15000 整数
  group?: boolean;  // 默认 true：同文案/说明/类型/位置合并，false 独立显示
};
OpenDeskTool.ui.notify(options: NotifyOptions | string): boolean; // string 为简写
```

```js
// 简单旧调用不用改。应在真实保存读回成功之后调用，不能仅凭 Toast 认定保存成功。
OpenDeskTool.ui?.notify({message: '保存成功'});
// 可选的新样式。没有操作权限或业务副作用。
OpenDeskTool.ui?.notify({
  message: '保存成功',caption: '本机数据已更新',
  type: 'success',position: 'bottom-right',timeout: 3000
});
```

Quasar 常用别名 `positive` / `negative` 分别统一映射为 `success` / `error`；可简写 `OpenDeskTool.ui.notify('保存成功')`。但不支持 Quasar 的 HTML、JS 回调或自定义组件注入。

宿主统一控制长通知的排版：短文本直接展示，溢出时提供内建展开/收起，完整纯文本可在有界区域滚动查看。现有 HTML、Vue、React 工具无需添加参数或修改调用；该控件只改变展示，不是工具可注入的 action。原长度限制、计时和句柄语义保持，关键错误及未知结果的恢复入口仍应保留在工具正文。

**R1.2 受限通知句柄（可选）**：

```ts
type NotifyReceipt = {
  status: 'accepted' | 'rejected' | 'unknown';
  reason: string;          // 如 host_state / rate_limited / unavailable / replay
  retryAfterMs: number;    // 仅限 Host 明确限频时有可靠等待值
};
type NotifyHandle = {
  readonly id: string;     // 由原 Bridge 为当前沙箱实例单调生成；非权限令牌
  readonly ready: Promise<NotifyReceipt>;
  update(next: NotifyOptions | string): Promise<NotifyReceipt>;
  dismiss(): Promise<NotifyReceipt>;
};
// 仅在支持 R1.2 的 Bridge 中存在；无效输入返回 null。
OpenDeskTool.ui.notify.open(options: NotifyOptions | string): NotifyHandle | null;
```

```js
const notify=OpenDeskTool.ui?.notify;
const handle=notify?.open?.({message:'正在导出…',type:'info',timeout:0});
if(handle){
  const initial=await handle.ready;
  if(initial.status==='accepted'){
    try {
      const receipt=await exportAndReadback(); // 业务自己完成并验证的真实回执
      if(receipt.ok===true) await handle.update({
        message:'导出成功',type:'success',timeout:3000
      });
      else await handle.update({message:'导出失败',type:'error',timeout:0});
    } catch(error) {
      await handle.update({message:'导出结果未知，请核对文件',type:'warning',timeout:0});
    }
  }
  // 用户取消或业务结束不需要再展示时，可以 await handle.dismiss()。
}
// 旧 Host/旧 Bridge 或没有宿主回执时，将进度留在工具正文；不要重放未知写入。
```

新 `ready`、`update`、`dismiss` 返回 `accepted` 仅表示当前有效 Host 已接受并写入通知视图状态，不是 React 已在用户屏幕真实可见的像素证据，也不能证明业务完成。无回执按 `unknown` 处理；该状态不能自动重试有副作用的业务操作。演示实验室允许用户在界面目视核对 Toast；正式 Chrome 验收另记。

**返回语义**：`true` 仅说明当前沙箱已排队向父宿主投递有效请求；不保证 Host 实际展示（可能因每实例限频、关闭、撤权而丢弃），也不是业务成功回执。`false` 代表输入不符合合同，或 Bridge 失效。旧 Browser Host 没有此方法时，仍需回退工具自己的普通状态文本，不用 `window.alert`。

短完成回执应在当前视口可见；旧 Host 的状态文本回退应紧邻当前操作，不能只追加到滚动正文底部。字段错误、结果未知及恢复入口继续持久保留。可信工作台共用通知视口不赋予工具跨工具或跨页面通知权；交互选择见[操作回执的可见性](../architecture/browser-framework/confirmation-and-feedback.zh-CN.md#10-操作回执的可见性2026-11-10)。

**安全与限制**：

- 所有选项都是白名单纯数据；含 `html`、`action`、`onClick`、`url`、`icon`、`attrs` 等额外字段一律无效；message/caption 不允许控制字符、换行和双向控制字符，不执行字符串、不解析 HTML。新句柄的 create/update/dismiss 只接受原 Bridge 私有 MessagePort 请求，当前沙箱自己伪造的普通 `parent.postMessage` 不具备句柄操作权。
- Host 核验原 opaque iframe 的 source、install instance、工具版本、启停、撤权代际和可见性；页面、任务或远程网页不可伪造可信通知和安装授权。
- 每活动实例每 60 秒最多创建 3 条（旧 `notify` 与新 `notify.open` 共用原 Host 额度）。超限的句柄创建返回 `rate_limited` 和真实剩余 `retryAfterMs`；普通 boolean 通知不承诺回执。更新原句柄不占新的创建额度，但每句柄最多更新 12 次，序号严格递增，30 分钟到期并关闭；手动关闭及实例销毁、卸载／切换／撤权均清理，迟到请求不再复活。
- 同消息默认按所属实例、文案／caption／type／位置合并计数，最多保留 3 条，不使用无界队列。满额时按语义优先级（error > warning > success > info；长期通知在同级优先保护）淘汰优先级最低的最旧通知；较弱的新消息无法覆盖三条更重要的旧消息时直接丢弃。
- 只有四种内置语义图形/颜色，复用现有 React Tokens；不允许包任意颜色、CSS、图标组件或按钮回调。仅当前实例原 Bridge 创建的句柄可以 update/dismiss 自己的通知；普通旧 `notify` 不返回句柄。仍不开放任意 Spinner、Toast 内的 Undo／确认、跨页面全局通知；审批及副作用应由工具的明确业务入口完成。
- 错误、请求未知、恢复指引应留在工具正文；Toast 不得成为唯一的关键错误提示。
- 更新中心必须使用独立的 `docs/architecture/browser-framework/update-notification-r1.zh-CN.md` 可信发行状态链。工具自称“更新成功”不能创建 NEW、安装回执或跨标签更新提醒。

**可安装操作示例**：`examples/sidebar-tools/ui-notify-demo/` 的“通知组件实验室”保持 `ui-notify-demo` 身份（R1.2 v1.1.0），零额外 capability。可点击四状态／六位置、用户选择超时、分组／多条、Loading→模拟成功／失败、关闭原句柄、非法参数及四连发限频回执。正式安装文件是同目录经原打包器核对的唯一 `ui-notify-demo.opendesk-tool.json`；源码包检查或 Node PASS 绝不冒充真实 Chrome 已安装。

### 异步确认：OpenDeskTool.ui.confirm

<a id="异步确认opendesktooluiconfirm拟议尚未实现"></a>

**SOURCE_IMPLEMENTED / NODE_PASS（2026-11-09）**。当前 Bridge/Host 与可信 React adapter 已接入；实际加载的 Host 须在初始化时声明支持，旧 Host/只读预览按下述明确不可用规则回退。真实安装、Side Panel 与 Chrome 权限验收仍为 **NOT_TESTED**。此节是唯一公开签名。跨工具职责、展示与 Promise/then 规则见[统一确认、反馈与异步调用合同](../architecture/browser-framework/confirmation-and-feedback.zh-CN.md)。迭代时核对本节能力状态，不另建 SDK；现有 `ui.notify({message})` 与 `setState` 合同不扩字段。

```ts
type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string; // 默认当前 UI 语言的“取消”
  tone?: 'neutral' | 'danger';
};
type ConfirmResult =
  | {action: 'confirm'}
  | {action: 'cancel'; reason: 'user' | 'escape' | 'aborted' | 'invalidated' | 'expired'};

OpenDeskTool.ui.confirm(
  options: ConfirmOptions,
  client?: {signal?: AbortSignal}
): Promise<ConfirmResult>;
```

用法（在原用户操作回调内同步发起）：

```js
// 在真实用户点击回调中同步发起；此示例只涉及应用自己的普通数据。
const deciding = tool.ui.confirm({
  title: '删除这条便签？',
  message: '删除后无法恢复。',
  confirmLabel: '删除便签',
  cancelLabel: '保留便签',
  tone: 'danger'
});
const answer = await deciding;
if (answer.action !== 'confirm') return;
// 再验原对象/版本，按原存储条件写与回执处理，不获取任何新权限。
await removeOriginalNoteIfUnchanged();
```

输入和结果合同：

1. 只接受普通对象的上述白名单字段；title 去空白后 1–80、message 1–1200、按钮文案 1–32 个 JS 字符；message 可换行，不接受 HTML 语义；拒绝其他控制符/双向控制符和超限内容，不静默截断后果。无效输入 reject `E_UI_CONFIRM_INPUT` 且不展示。
2. 普通入口由真实点击/合法键盘触发，在当前回调内同步调用方法；已有编辑器原生 `cancel`（Escape）也可在其真实处理器中请求关闭确认。Bridge 复用原事件捕获/单次传输路径，Host 验证来源，最小扩展原两端白名单和真实 dialog-cancel 捕获。可信 React environment 注入同一展示服务；Event 留在固定源码处理器，不接受调用方伪造字段。**宿主页头内部返回**沿原 navigation-action 通道另作展示级关联：Host 绑定原实例/page/导航快照 revision/动作；Bridge 只在这次经校验的原消息同步派发期间，允许当前业务 guard 消费一次普通确认请求，随后立即清除关联。业务 guard 在该派发栈内调用，不能延到 React effect；普通自行派发/重放的 CustomEvent、延迟调用、过时代际/快照均不接受。此关联由原 Host/Bridge 私有维护，不新增公共令牌、长期手势租约或 callback 字段，不授权任何 Browser RPC；CustomEvent 仍非 isTrusted，不能传递 Chrome 激活。框架的跨工具离开 guard 则由自身原真实入口发起，不与内部 guard 重复确认。后台/计时器、合成事件、伪造 postMessage 不能强制弹窗；异步预处理须先准备数据，再提供明确入口。
3. Host 补工具、宿主/iframe 实例和安装代际，Bridge 生成 requestId；工具不能指定别的 toolId、Host、Origin 或请求 ID。按同一安装的现有合法身份准入，不要求官方 Catalog 版本/SHA/来源记录匹配。
4. 两种普通 tone 默认焦点均是保留/取消。丢弃、删除等确认使用 alertdialog；背景 inert，Tab 循环，Escape=取消；P0 点击遮罩不关闭、不执行。确认不会触发底层表单 Enter/Space；IME 合成不触发快捷确认。
5. UI 被用户取消、Escape、调用方 abort、实例/导航/安装失效或期限到达时，只结算一次。client.signal 仅在 Bridge 本地处理，绝不 structuredClone/传输 AbortSignal；预先 aborted 直接返回取消且不发送。发送后 abort 或本地超时经原协议发送最小取消消息，绑定原 sender/instance/requestId，Host 只清理该请求；处理取消先到、请求/确认回包迟到，不能重新开窗。Bridge 首个已接收终态胜出，abort 先到时迟到 confirm 无效；confirm 已交付后 abort 不撤销已开始的业务操作。宿主可确认失效则返回 invalidated；文档已销毁无法交付时 Bridge 本地以既有关闭错误结算，绝不返回 confirm。
6. 未结束的第二个不同请求 reject `E_UI_CONFIRM_BUSY`，当前请求不受影响。拒绝/取消后不自动弹出下一项；不持久保存弹窗正文或跨文档排队。P0 对展示等待设置 120 秒固定上限，Host 过期关闭并保留草稿；Bridge 为该 UI 操作设置略长回包清理预算，不提高普通 RPC 或原有可信授权/副作用期限。
7. 能力探测用 `typeof tool.ui?.confirm === 'function'`，但存在方法不证明 Host 支持。**发送前准入**复用原初始化/加载快照：Host 声明支持本次确认协议和可用通道，Bridge 在闭包缓存；声明缺失的旧 Host、明确只读预览或通道未提供时，Bridge 本地 reject `E_UI_CONFIRM_UNAVAILABLE`，零发送、零待决 UI，不等旧 Host 为未知操作答复。可信 adapter 同样在注入时明确支持与否。只有方法缺失或这种确定不可用状态才可用工具已有安全本地确认；支持声明后若撤权/来源失效、busy、用户取消、abort、过期或传输结果不明均不再次打开本地确认。不得把缺手势、静默丢弃或超时推断成不支持。消费者处理所有 rejection；不能回退 `window.confirm`、默认同意或要求升级才能继续正常使用。P0 不新增另一套长期公共确认 SDK；旧工具不调用新接口也无需修改。
8. 普通结果只是 UI 选择；不能返回 browser Event、userActivation、approvalRef、权限状态或业务执行成功。业务错误在原流程处理，取消确认不等于取消一个已经发出的任务或外部写入。

可信授权的特殊接线：需要 Chrome 瞬时激活的 API，在**新的可信确认按钮点击处理器**内经原同步入口发起；准备工作在按钮可用前完成。不能把 `await ui.confirm()` 的 resolve 当成原点击仍有效；也不能笼统认定所有 await 都必然丢失激活。原 `requestBrowserClick` 的 run/event 仍是固定源码词法参数，不穿越普通公共接口。

开发只读预览：可继续使用工具原本地确认，不取得正式安装或权限身份；新宿主确认是否支持预览，P0 默认不开放，明确 unavailable 并保留原安全回退，不借同 ID 正式安装准入。

错误回退判据：输入错误先修调用；busy 保留原现场；取消/失效/过期终结本次意图，必要时温和说明“未执行”，由用户下一次主动操作重新发起。只有明确不支持且无宿主待决请求才回退；超时不是“不支持”的证据。

## 1. 工具源配置与运行包的区别

开发者维护的 `tool.config.json`：

```json
{
  "id": "sample-notes",
  "version": "1.0.0",
  "title": "示例笔记",
  "description": "保存个人笔记。",
  "capabilities": ["storage.local"],
  "files": {"html":"src/index.html","css":"src/style.css","js":"src/main.js"},
  "assets": []
}
```

`scripts/build-sidebar-tool.mjs` 输出的 `<id>.opendesk-tool.json` 是扁平包：

```json
{
  "format": "opendesk.sidebar-tool.v1",
  "id": "sample-notes",
  "version": "1.0.0",
  "title": "示例笔记",
  "description": "保存个人笔记。",
  "capabilities": ["storage.local"],
  "html": "<main>...</main>",
  "css": "...",
  "js": "..."
}
```

这里的字符串是**字段示意**，不是可安装的完整示例；请用打包器从真实文件生成。以上展示 v1 基础字段，不是所有版本的字段全集，也不是 `manifest.json`。当前构建器还支持以下严格限定的输入，不能自行添加任意字段：

| 可选内容 | 源配置 → 最终包 | 运行边界 |
| --- | --- | --- |
| v2 SDK 与贡献 | 源配置声明 `format: "opendesk.sidebar-tool.v2"`、`requires`、`contributes`，保留到最终包 | 具体名称与许可见 [Browser SDK](browser-sdk.zh-CN.md)，不是直接授权 |
| v2 固定 Task 委托 | `capabilities` 声明 `tasks.run`，顶层 `delegatedTasks` 保留到最终包 | 每个 pin 为 `{taskId,version,manifestHash,contentHash}`；安装时审阅固定身份，运行合同见下文 |
| v2 应用固定 Controller | `capabilities` 声明 `controllers.run`，顶层 `controller` 保留到最终包 | 固定 Classic 源码、SHA、内置运行时、参数、确切网站和期限一并审阅；无需独立 Task |
| v2 多 JS 依赖 | `files.dependencies`：最多 8 个有序、不重复的固定 Classic 文件；构建成 `scripts` 中的 name/sha256/code | 沙箱校验字节后依序加载，再运行主 js；v1 不接受 dependencies/scripts，不开放任意后台 JS |
| v2 App Service（R1.4） | `files.background`：独立本地 Classic JS 入口；生成顶层 `background: {kind,js,sha256}` | 与 UI `js/scripts` 分离；安装前校验源码摘要，不赋予特权 Background/Chrome 权限；详见下节 |
| 固定 Shared UI | v1/v2 均可显式声明 `uiRuntime: "opendesk.react-ui.v1"`，同名字段进入包 | 只选择已支持的固定沙箱 React/UI 资源；工具在自己的文档创建 Root，没有宿主 Chrome 权限 |
| UI 本地化 | 源配置 `locales` 经构建校验后嵌入原 js，不增加最终 locales 字段 | 使用只读展示语言，详见 [本地化合同](sidebar-tool-localization.zh-CN.md) |

[Prompt Shortcuts 配置](../../examples/sidebar-tools/prompt-shortcuts/tool.config.json) 展示纯模型多入口复用，[AdBlock 配置](../../examples/sidebar-tools/adblock/tool.config.json) 展示固定 Shared UI；详细开发和构建流程仍归 [统一开发规范](sidebar-tool-development.zh-CN.md)。源目录名与 package capability 均不能把沙箱代码提升成特权入口。

| 项目 | 当前约束 |
| --- | --- |
| 格式 | `opendesk.sidebar-tool.v1` 或 `opendesk.sidebar-tool.v2` |
| id | `^[a-z][a-z0-9-]{1,39}$`，稳定且安装时按 ID 区分 |
| version | 数字 `major.minor.patch`，没有前缀/预发布标签 |
| title / description | 最长 80 / 300 字符 |
| HTML / CSS / JS | 不设固定字符或字节大小上限；仍校验类型、内容与执行世界 |
| 完整包 | 不设固定大小上限；导入、打包、下载和沙箱加载使用同一合同 |
| 编译来源回执 | 最多 96 个 source；逐项校验字节与 SHA，仍受原回执读取界限约束，见[容量政策](../architecture/browser-ui-r23.zh-CN.md#2026-11-14编译来源回执项数) |
| 安装数量 | 框架不设数量硬限制 |
| 图片 assets | 最多 16 个；PNG/JPEG/WebP，本地预嵌入，不设单张大小上限 |

HTML 不允许 `script/iframe/object/embed/base/link/meta/style` 标签、内联事件、`javascript:` 等；CSS 不允许远程 `@import`、HTTP/JS 资源；主 JS 及 v2 所选固定依赖必须是 Classic；原始 ESM/JSX/SFC 先按项目构建，不能直接保留顶层 `import/export`。校验器不能代替 CSP、安全审计或真实浏览器验收。

### R1.4 可选 App Service 包合同

只有 v2 可声明 `tool.config.json.files.background`，值为项目内本地 JS 相对路径，与 `files.js` 的 UI 源码分别读取。打包器复用原路径与符号链接检查，计算最终 `background.js` UTF-8 字节的固定 SHA-256。配置不接受手写顶层 `background` 或作者自报摘要。输出包的可选顶层字段严格为：

```text
background: {
  kind: "opendesk.app-service.v1",
  js: <非空 Classic JavaScript 源码字符串>,
  sha256: <该源码 UTF-8 SHA-256 的 64 位小写十六进制字符串>
}
```

必须同时声明既有 `browser.storage` 和 `browser.scheduler` capabilities；`storage.local` 不能替代 `browser.storage`。UI `js` 保持独立，后台源码不合并到 UI 或依赖资产，也不由安装器执行。UI、固定依赖、后台源码及完整包均不设固定大小上限。工具运行数据仍受各自配额约束。v1 拒绝 `background/files.background`，未声明后台的既有 v1/v2 包保持兼容。

`validateSidebarToolPackage` 同步校验形状、能力及源码；`verifySidebarToolBackground(tool)` 异步返回验证后的工具快照，并核对后台源码 SHA（不匹配为 `E_TOOL_BACKGROUND_SHA`）。后台缺失时仍验证原包，随后直接返回。`serializeSidebarToolPackage` 和 `sidebarToolPackageHash` 包含 `background` 的 kind/js/sha256，以固定字段顺序序列化，不受存储重排字段影响；源码或摘要变化都会改变包身份。`sidebarToolPackageHash` 自身也先调用异步后台校验，拒绝错误的源码摘要；同步序列化仅校验形状，不能代替该检查。

本地审阅安装、市场单项及批量安装沿用同一 `installReviewedSidebarTool`，在任何安装写入和市场意图消费前执行异步 SHA 校验；市场未知结果恢复也验证实际安装的后台源码。来源沿用用户明确本地审阅（`local-reviewed` 语义）或可信调用方核实的既有市场来源记录。后台 SHA 只证明内容一致，**不是发行者签名或信任声明**；包不能自报 publisher/official 来源。

后台入口使用独立文件中的 `async function main()`。它获得受限词法变量 `browser`，不获得 `page`、`params`、`OpenDeskTool` 或 Chrome API。例如：

```js
async function main() {
  const {items} = await browser.storage.local.get({keys: ['input']});
  const result = {sum: (items.input || [1, 2, 3]).reduce((a, b) => a + b, 0)};
  await browser.storage.local.set({items: {result}});
  return result;
}
```

首版后台只开放 `browser.storage.local.get/set/getQuota` 和只读 `browser.capabilities.list/getStatus`。存储归当前安装的应用所有，代码不能选择 owner、namespace、RunId 或安装代次。读响应预算和原工具存储配额继续生效；需要分批读取较大数据。UI 仍通过自己的 `OpenDeskTool.request('browser.storage.local.get', {keys: ['result']})` 读回数据。

UI 通过既有 SDK 创建计划，用户在可信界面确认后生效：

```js
await OpenDeskTool.request('browser.scheduler.create', {
  service: 'background',
  schedule: {kind: 'once', expression: new Date(Date.now() + 120000).toISOString()}
});
```

这一路径不传 Task ID 或网页目标。计划管理复用原 Scheduler，查询自身计划用 `browser.scheduler.listOwn`；后台源码本身不能创建计划。安装审阅后不要求第二次通用启用。Side Panel 关闭、没有网页目标且 Cloud 关闭时，Chrome 仍可通过 Alarm 运行后台；Chrome 退出期间不执行 JavaScript，Alarm 不保证精确到秒。单次执行目前最多 30 秒，复用原单执行槽。停用、升级、卸载会使旧安装代次失效；恢复后新建的计划绑定当前代次，旧计划不会自动获得新授权。网络请求及远程代码装载受原 opaque Sandbox CSP 拒绝，不提供 OS 级内存隔离或任意副作用 exactly-once 保证。真实候选证据与未测项见[动态应用运行验收记录](../framework/workstreams/dynamic-app-runtime-r14-local-20261022.md)；引擎可运行不代表 Chrome Web Store 已批准。

每次新安装或实际升级（含无后台的旧格式包）在既有 `opendesk.sidebar-tools.revocation-epochs.v1` 为该 ID 生成新随机字符串；相同规范包的 noop 不轮换。包和新代际在同一次 `storage.local.set` 提交并分别读回；丢失回执、部分持久化或读回不明保持 `E_OUTCOME_UNKNOWN`，不自动重放。新的市场事务记录绑定该代际，恢复只能核对并补完元数据，不能认可缺失或不同的代际。明确批准的菜单偏好可绑定新代际，其他敏感授权不会因此续期。包测试仅证明包与安装合同；运行、调度和冻结后双应用结论以同候选真实 Chrome 证据为准，不能由 Node 包测试宣称通过。

## 1.1 官方可选发行与安装状态（R4.5）

官方源码登记于仓库根 `official-tools/catalog.json`，版本和能力以对应 `examples/sidebar-tools/<id>/tool.config.json` 为准。正式构建自动生成 `dist/{production,development}/official-tools/catalog.json` 和 `official-tools/<id>/<id>.opendesk-tool.json`。需要随源码交付或手动安装验收的独立项目，在候选通过实际门禁后按统一开发流程显式晋升项目根**唯一**同 ID JSON；此正式包是生成产物而非第二份业务源码。完整字段、构建和更新合同见 [官方工具 Catalog](official-tools-catalog.zh-CN.md)。

**随扩展发行、已安装、停用覆盖、网站可用和实际执行仍是独立状态。** `SIDEBAR_TOOL_STORE` 是唯一安装事实；新安装没有停用记录时即为可使用状态，**用户无需再点击一次“启用”**。普通 Sidebar 应用的“打开”只是显示 UI，不代表在网页中额外授权或自动执行 JS。固定可信网页增强按获准站点自动呈现；主动停用后仍可在设置中恢复。默认预装由宿主持久计划管理，不因读取 Catalog 执行沙箱 JavaScript。官方入口与本地导入复用原安装器和锁；审核、取消、更新确认、私有数据保留和卸载都遵守既有合同。完整规则见[安装即用与授权边界](../architecture/browser-framework/site-permission-onboarding.zh-CN.md)。

五个官方候选统一显示安装/更新/已安装状态。官方包确认时再次核对固定资源的大小、SHA-256、身份与能力；缺包或不匹配不得安装。更新不自动替换旧安装，卸载后也不会因 Chrome 重启、扩展升级或重开侧栏恢复安装。

内置 `reading-toc` 正式安装成功且未被用户主动停用后，默认可用于普通 HTTP(S) 网页，不需额外点击启用、打开 Side Panel 或逐站点授权。工具停用、网站停用、单页排除、显示偏好和 Chrome 自身的站点访问权限仍独立生效；浏览器受限页面不支持。其他 ID 的 `page.toc` 工具、剪藏、知识保存仍逐工具、逐 origin 授权。

`opendesk.sidebar-tools.toc-sites.v1` 中，`reading-toc` 缺记录或原有正向站点数组表示默认全部可用；停用记录为 `{mode:'all-except',blockedOrigins:[具体 HTTP(S) origin]}`，最多 64 个。恢复最后一个停用网站后移除该工具记录，回到默认可用。其他工具保持原有正向数组；异常内置记录保守拒绝，不自动丢弃。旧白名单不保存历史撤权意图，因此按新的用户要求改为全部默认可用，已有明确单页排除和隐藏偏好保留。

**Browser SDK v2 不是自动授权**：已有工具可以按当前 [Browser SDK API、可调用状态与 v2 菜单合同](browser-sdk.zh-CN.md) 声明受审的 `requires.browserSdk`、`contributes.contextMenus` 和相应 capability；例如 Cookie Editor、Bookmark Manager、Prompt Shortcuts 的真实配置已分别声明受控 Cookie、Bookmark、`page.prompts`/原生菜单能力，但这些能力**不等于所有新第三方工具均已取得原生访问权限**。新增工具必须根据公开能力状态（IMPLEMENTED/HOST_ONLY/NOT_EXPOSED/PLANNED）、权限和安装身份逐项审核；不能把 Browser SDK v2 错误简化成只有下述基础 `request` 操作。

**公开能力分级**：下文 `storage.local`、`currentPage.read`、`tasks.open`、`user.export` 是普通第三方可审阅的基础 capability；v2 另可审阅 `tasks.run` 的固定已安装 Task pins 或 `controllers.run` 的应用包内固定 Controller。`page.toc/page.clip/page.capture/knowledge.store/time.review` 为受限一方固定服务，不是任意网页 DOM 或通用 Chrome API。除下述经原 Task Authority 执行的固定委托外，没有向沙箱直接开放任意页面操作、跨域抓取、Native 文件写入或任意宿主消息，不得通过声明一个 JSON capability 伪装成已支持。缺失能力记 `SDK_GAP_NOT_PROVEN` 并提交复现，由平台按通用价值审查；无安全授权时记 `BLOCKED`。

## 2. 工具的运行 API

隔离沙箱的基础工具对象（v2 另按批准合同提供 OpenDeskSDK）。以下 Classic 片段要求工具 HTML 已声明 `#save` 按钮和 `#status` 回显元素，并在用户点击时读写获准的 storage.local：

```javascript
(() => {
  const {root, request} = globalThis.OpenDeskTool;
  const status = root.querySelector('#status');
  root.querySelector('#save').addEventListener('click', async () => {
    try {
      const {etag} = await request('storage.get', {key:'note',withEtag:true});
      await request('storage.set', {key:'note',value:'hello',ifMatch:etag});
      status.textContent = '已保存';
    } catch (error) {
      status.textContent = error?.message || '保存失败，请保留当前草稿';
    }
  });
})();
```

`root` 是该工具 UI 自己的根元素。`request(operation,payload)` 异步返回经过宿主验证的结果，或以错误拒绝。任何需要用户数据/站点内容的操作都应在明确的用户动作后执行，不吞掉异步错误。

工具可调用 `OpenDeskTool.setConversationState({visible, open})` 显示公共页头 AI 入口并同步对话开关状态。参数严格为仅含 `visible`、`open` 两个布尔字段的对象；有效调用返回 `true`，无效参数或已销毁实例返回 `false`。默认隐藏；此 API 不扩展 `setState` 的 dirty/busy 合同。按钮位于可信 HeaderSlot 旁、卸载之前，控制目标为宿主 `sidebar-tool-frame`，`aria-expanded` / `aria-pressed` 跟随 open。可信 Workspace 继续使用自身入口，不调用此沙箱 API。此页头 AI 按钮只负责开合；AI 设置齿轮位于底部公共 Dock 内，与收起按钮并列，卸载旁不保留重复齿轮。来源下拉仍在可信页头，以箭头表示来源选择；设置与受控 `OpenDeskTool.openAISettings()` 的完整边界见 [公共 Chat 合同](sidebar-tools-ai.zh-CN.md#沙箱工具的公共页头入口与底部-dock)。

```js
let open = false;
OpenDeskTool.setConversationState({visible: true, open});
OpenDeskTool.root.addEventListener('opendesk:conversation-action', ({detail}) => {
  if (detail.action !== 'toggle') return;
  open = !open;
  // 按工具自己的 UI 状态更新 Frame / Dock。
  OpenDeskTool.setConversationState({visible: true, open});
});
```

Host 只通知固定动作 `{action: 'toggle'}`；root 收到新建 CustomEvent，不包含原始点击事件、HTML 或任意动作名，也不提供 AI 授权或用户手势。沿用 opaque origin、真实 event.source、protocol、instance 和 toolId 校验；销毁时隐藏并清空状态，旧实例消息失效。open 从 true 变 false 且焦点在 iframe 或入口时，宿主请求将焦点恢复到入口；工具通常保持 visible 为 true。模型调用仍走原权限与 Authority。

需要关闭保护的编辑器可调用 `OpenDeskTool.setState({dirty, busy})`，两个字段必须是布尔值，并且通过一个对象传递。输入后标记未保存；写入期间保持 `busy: true`；只有持久保存确认后才清除 dirty，完成后再清除 busy。宿主据此保护关闭与切换；该消息不提供能力或网站授权，也不能阻止用户明确卸载。

已安装沙箱在根页上报 busy 时，宿主返回按钮只展示扩展列表，原 iframe、实例、草稿及请求继续保留；重新打开同一工具恢复原现场。此时可以查看其他 Tab，但关闭、替换或更新该工具仍受原保护，未决操作和开发刷新围栏不会因界面隐藏而解除。子页、只读预览及可信原生界面仍走原返回合同，详见[未决操作期间的根页返回](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md#未决操作期间的根页返回2026-11-04)。

### 受限页头导航发现入口

`OpenDeskTool.setNavigation` 是可选的受限导航能力，所有已审阅安装的工具均可使用导航展示。按用户 2026-11-04 决定，不再以当前官方 Catalog 版本、包 SHA 或发行来源记录匹配作为运行门槛；旧版本、本地审阅包、来源记录缺失/过期和目录不可用不因此停止使用。真实安装包身份、能力、来源/实例和安装代际（epoch）及撤权核验仍保留。先用 `typeof OpenDeskTool.setNavigation === 'function'` 做特性检测，方法存在不表示获得权限。接入与返回层级见[唯一导航合同](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md#同一宿主页头的可见路径与唯一返回现行)。工具上报当前导航展示状态，由宿主统一呈现页头；返回/主操作交回工具处理，并保留草稿、忙态和结果未知保护。未接入或调用被拒绝时保留原内部导航；此入口不授予宿主 DOM 或额外权限。

#### R14 HeaderActions 可选接入示例

宿主将 1–2 项且均有受支持图标的动作直接显示在右上角；更多动作或缺少图标时使用唯一 More 菜单。按钮保留动作 label、提示与禁用原因；展示方式不改变事件、权限或调用参数。

R14 在原 `setNavigation` 状态中增加可选 `headerActions` 完整快照，每次替换，不合并。旧字段仍为 `page/title/canBack/primary/secondary/secondaryExpanded`；不含 `headerActions` 的 normalize 返回值完全不变。动作最多 6 个，未知字段和重复 ID 拒绝；`id` 匹配 `^[a-z][a-z0-9-]{0,31}$`，`label` 去首尾空格后 1..40 且拒控制字符；可选 `icon` 仅 `new/edit/settings/diagnostics/subscriptions/library/list/refresh`，`priority` 为 -10..10 整数（默认 0），`disabledReason` 去首尾空格后 1..80 且拒控制字符，存在即禁用。精确校验、生命周期及安全边界见[现有导航合同 R14](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md#r14--可选-header-动作完整快照)。

只有 `OpenDeskTool.navigationFeatures?.headerActions === true` 表示 SDK 与 Host 两端支持；增强调用返回 `false` 时须立即重新提交不含该字段的旧 base。非空动作与 `secondary:'more'` 冲突时整次返回 `false`，`secondary:'transfer'` 可共存。Host 可用 `headerActionsEnabled:false` 关闭新动作投影，原导航继续；旧 v1/v2 包不改 schema、不迁移、不强制重包。以下为完整的纯导航示例，内容区“资料库”保留为业务入口，旧 Bridge 和关闭投影时同样可达；它不读取数据、不申请权限，不作为运行验证证据。

```js
(() => {
  const tool = globalThis.OpenDeskTool;
  const root = tool.root;
  let page = 'home';
  let disposed = false;
  let dirty = false;
  let busy = false;
  // 这些元素由应用创建，始终位于自己的 root，不访问宿主 Header DOM。
  const view = document.createElement('section');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const library = document.createElement('button');
  library.textContent = '资料库';
  const back = document.createElement('button');
  back.textContent = '返回首页';
  root.append(view, library, back, status);

  function render() {
    view.textContent = page === 'home' ? '首页业务内容' : '资料库业务内容';
    library.hidden = page !== 'home';
    back.hidden = page === 'home';
    tool.setState({dirty, busy});
    const base = {
      page, title: page === 'home' ? '首页' : '资料库',
      canBack: page !== 'home', primary: null,
    };
    let accepted = false;
    if (typeof tool.setNavigation === 'function') {
      if (tool.navigationFeatures?.headerActions === true) {
        accepted = tool.setNavigation({...base, headerActions: page === 'home'
          ? [{id: 'library', label: '资料库', icon: 'library', priority: 0}]
          : []});
        if (accepted === false) accepted = tool.setNavigation(base);
      } else {
        accepted = tool.setNavigation(base);
      }
    }
    // 仅接入原返回成功时去掉重复返回；核心资料库入口始终保留。
    back.hidden = page === 'home' || accepted === true;
  }
  function go(next) {
    if (disposed || busy || dirty || !['home', 'library'].includes(next)) return;
    page = next;
    render(); // 每次切页替换快照，离开首页即清除 library 动作。
  }
  const openLibrary = () => go('library');
  const goBack = () => go('home');
  function onNavigation({detail}) {
    if (disposed || busy || dirty || !detail) return;
    if (detail.action === 'header') {
      if (detail.page !== page) return;
      if (page === 'home' && detail.actionId === 'library') go('library');
    } else if (detail.action === 'back' && page === 'library') {
      go('home');
    }
    // 原 primary/secondary 仍只带 {action}；本示例没有声明它们。
  }
  function cleanup() {
    if (disposed) return;
    disposed = true;
    root.removeEventListener('opendesk-tool-navigation', onNavigation);
    library.removeEventListener('click', openLibrary);
    back.removeEventListener('click', goBack);
    window.removeEventListener('pagehide', cleanup);
    view.remove(); library.remove(); back.remove(); status.remove();
  }
  library.addEventListener('click', openLibrary);
  back.addEventListener('click', goBack);
  root.addEventListener('opendesk-tool-navigation', onNavigation);
  window.addEventListener('pagehide', cleanup);
  render();
})();
```

Host→app 复用 `navigation-action`，root 的 `opendesk-tool-navigation` 新 detail 为 `{action:'header',actionId,page}`；旧 `back/primary/secondary` detail 完全不变，仍为 `{action}`。Host 的点击绑定真实实例、页面与快照 revision，旧快照失效；`busy/dirty/actionReview` 时新动作不可执行，应用也须复核状态。真实编辑器要在输入、保存开始/确认及页面切换时同步 dirty/busy，保存失败或结果未知不能清锁或重放；组件卸载时调用自身 cleanup/Effect 清理，不能只依赖 pagehide。

框架拥有 Header，应用拥有页面和业务；动作只携带展示字段，不传 `permission/js/url/html/callback`，CustomEvent 不等于 `isTrusted`。危险授权、代理应用配置、Cookie 操作及采集等只能进入原审阅界面，不能借 Header 无确认执行；实际权限、身份、能力和 epoch 继续经原安装/Authority。源码接入与定向 Node 证据的范围见[导航合同状态](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md)；本示例不是运行证据，构建、真实浏览器及 Native 验收仍为 `NOT_TESTED`。

### 高度与滚动归属

宿主统一将页头、运行/授权控件、可见设置和底栏之外的剩余空间分配给沙箱 iframe；侧栏和独立工具标签页共用这条高度链。所有工具均可使用，不以工具 ID、官方目录、发行版本或来源记录为展示条件。沙箱 `html → body → OpenDeskTool.root` 提供明确的 `100%` 高度，默认画布填满空间。应用无需计算宿主高度、扣固定像素或向宿主上报内容高度。

原 HTML、Vue、React 工具不必迁移：普通内容保持自然排版，长内容在 iframe 文档内滚动，短内容靠上。工作区需要固定导航/底部操作时，可在自己的 HTML 中使用沙箱提供的可选 CSS 类；React `className`、Vue `class` 同样可用：

```html
<section class="opendesk-tool-workspace">
  <header>应用导航</header>
  <main class="opendesk-tool-scroll" tabindex="0" aria-label="应用正文">
    正文内容
  </main>
  <footer><button type="button">保存</button></footer>
</section>
```

`opendesk-tool-workspace` 是满高列布局，直属 `header/footer` 不收缩，`opendesk-tool-scroll` 使用剩余高度并负责滚动。React/Vue 挂载节点也需 `height:100%;min-height:0`，只描述应用自己的布局。工作区本身保留可滚动回退，极矮窗口下控件和键盘焦点仍可达；不要对全部旧工具或文档强制 `overflow:hidden`。业务自行创建的菜单、正文与编辑器滚动仍由应用管理。

既有 `--opendesk-host-available-height` 和 `data-opendesk-height-mode="workspace"` 继续投影到 `root`，供已有消费者读取；尺寸取真实 iframe 的 CSS 像素，随窗口和宿主控件变化更新，不是资源配额。内容回报不能改变宿主尺寸。关闭后旧实例、错误来源及其他窗口的尺寸消息不生效。这些类、属性和变量只有展示作用，不授予 API、网站或安装权限。

### 普通第三方小工具的基础操作

| capability（安装时审阅） | request operation | 行为与限制 |
| --- | --- | --- |
| `storage.local` | `storage.get`：`{key,withEtag?}` | `{value}` 或 `{value,etag}`，数据属于当前工具命名空间 |
| `storage.local` | `storage.set`：`{key,value,ifMatch?}` | `{saved:true}`；若提供 `ifMatch`，按相同工具 Web Lock 下的 ETag 防冲突写入 |
| `currentPage.read` | `currentPage.info` | `{status:'available',title,url}` 或 `{status:'unavailable',message}`；只提供当前目标标题/URL |
| `tasks.open` | `tasks.open`：`{taskId}` | 已安装（含停用）任务聚焦原「我的」管理；未安装则打开原全页任务目录，优先预选同 taskId 最新可用固定候选，否则预选其最新待审阅候选；无候选时提示导入/初始化并可恢复。不接受 URL，不隐式安装、启用、运行或停止任务 |
| `tasks.open` + `tasks.run` | `tasks.configure`：`{task,preparationId?}` | **UI-only**：`task` 为下节 `tasks.read` 的完整六字段安装 pin，仅限当前工具已审阅 delegatedTasks 中真实安装且启用、固定版本与 hash 完全匹配的 Task。真实点击/键盘动作经 Bridge 私有端口，可信 Host 在接收原始 iframe 消息时取得用户激活，重核工具包/撤权代次和 Task 身份，在**原 React Root** 打开当前宿主唯一可信 TaskRunSheet，返回 `{opened:true}`；不导航、不卸载 iframe、不创建 Run、不启动 RunHost。可选 `preparationId` 只定位原准备记录；不接收源码、参数、URL 或目标身份。Web Flow 模式的参数保存、读回和最终确认另走 TaskWorkbench 可信检查 |
| `user.export` | `browser.clipboard.writeText`：`{text}` | 环境允许时复制纯文本，成功返回 `{copied:true}` |
| `user.export` | `browser.downloads.text`：`{text,filename}` | 请求 Chrome 下载安全文件名的 `.md` / `.txt` / `.json` / `.csv` 纯文本；返回 `{started:true}` 仅表示下载已发起，不证明真实落盘 |

普通 `storage.local` 当前最多 32 个键，每项 JSON ≤8,192 字节，工具数据对象总 JSON ≤32,768 字节。`key` 须以英文字母开头，仅允许英文字母/数字/点/下划线/连字符，最长 60 字符。`withEtag/ifMatch` 是可选的条件更新；发生冲突应重新读回并让用户决定，不自动覆盖。

声明 `browser.proxy.managed` 的工具在确认释放线路后，可为带 `ifMatch` 的 `storage.set` 添加 `ifProxyReleased:true`。宿主在写入前持有与代理切换相同的工具锁，并核对 Chrome 当前控制级别。若另一窗口已重新启用线路，即使配置内容与 ETag 完全相同，也会拒绝写入并保留最新配置。

`browser.clipboard.writeText`、`browser.downloads.text` 的文本须为有效 Unicode，且解码后的 UTF-8 长度为 1–160,000 字节。JSON 参数上限为 961,024 字节（允许转义扩张），消息信封另限 512 字节。`browser.downloads.text` 仅允许不含路径分隔符等危险字符、且不以点开头的 `.md`、`.txt`、`.json` 或 `.csv` 文件名（长度 ≤90）；一般网络下载、二进制文件和任意绝对路径写入都**不是**此 API 的能力。工具不使用宿主的任意网络代理。

### 应用包内固定 Controller（v2）

`controllers.run` 面向随 App 安装和更新的固定网页自动化。原 builder 读取 `files.controller` 的预编译 Classic 文件；`controller` 配置只声明 `{siteOrigins,permissions,paramsSchema,deadlineMs,builtinIdentity}`，最终包附上 `sourceUtf8/sourceHash`。源码复用原 Controller 编译器，不在打包或安装时执行。编译项目的 build-ready 回执同时绑定 Controller 源文件及输出；安装审阅显示源码 SHA、内置运行时 ABI/catalog/bundle SHA、参数、确切网站和期限，所有字段参与包身份。

仅允许 `permissions: ["page.automation"]`、精确 HTTP(S) origins、原 Task 参数 schema 和 1–90,000 ms 期限；源码上限沿用公共 Controller source budget。`builtinIdentity` 为原固定运行时的 `{abi,catalogSha256,bundleSha256}`，不接受运行时漂移。App RPC 不接收可执行源码、网站、tab/frame/document、权限或运行时选择。

| `OpenDeskTool.request` operation | 精确 payload | 返回 |
| --- | --- | --- |
| `controllers.read` | `{}` | `{controller:{sourceHash}}` 核验当前安装包。启用下述文档命令审阅的工具同时收到 `documentCommand` |
| `controllers.start` | `{clientRequestId,params}` | 与下节固定 Task 相同的原 Controller 运行快照 |
| `controllers.read` | `{clientRequestId}` | 原请求结果；未知不自动重放 |
| `controllers.stop` | `{clientRequestId}` | 提前取消或停止原请求；`result/value` 为 `null` |

start 必须来自可信父宿主采样的真实用户动作。Authority 从已安装 App 取固定字节，绑定包 hash/撤权代次、原 iframe、原 Host 和捕获的当前精确文档，再复用原 durable prepare/admission、Controller Worker、RunHost、页面 Authority 和结果存储。独立 Task 不参与这条入口；`tasks.*` 仍用于明确选择的独立 Task。services、Cookie、上传、额外网络、定时和云控在此入口拒绝；普通页面操作仍受原来源、文档、Chrome 授权、撤权和未知效果围栏约束。安装更新、停用和撤权后，旧页面效果及结果拒绝，重新授权不复用旧运行。新 iframe 可读取/取消同包同代次的旧逻辑请求，但不能消费旧 Host 尚未提交的 admission 或再执行一次。

**SDK Gap 记录（2026-11-02）**：ScrapyJS 普通 DOM 采集在 `tasks.read` 预检遭遇固定 Task 运行时过期；它只是 App 业务入口，不应要求用户到「我的」管理另一个 Task。现有沙箱没有受控 DOM/Locator，工具内部不能合法加载原 Worker 或伪造安装身份。通用价值是任意受审 App 随包拥有固定 Controller；最小扩展为现有 v2 包/安装审阅、委托 Host 和 Authority 的来源变体，不新增安装器、Runner、Registry 或业务专用 Host。组件证据见 `tests/environment/app-controller-package.test.mjs`、`native-installed-tasks.test.mjs` 与 `task-delegation-recovery.test.mjs`；Chrome 结果独立记录，不由组件 PASS 推定。

**回复完成事实**　受审 v2 包可在 `initialData` 中声明以下字段。安装时选择一个文档路由。事实与命令互斥，事实计数只保留在当前网页的隔离环境。

```json
{
  "documentAction": "counter.increment.v1",
  "documentFact": {
    "kind": "fact",
    "site": "https://chatgpt.com",
    "adapter": "chatgpt",
    "event": "assistant.reply.completed",
    "protocol": "reply.completed.v1"
  }
}
```

启用且获得站点权限后，同一文档中的多个扩展共享观察器。每个扩展按自己的安装代次计数，只接收从提交到完整回复都在场的轮次，每轮一次。停用时释放该扩展的计数，最后一项停用时释放观察器。诊断中的 `completions` 为当前各接收者计数之和。事实仅投递事件名，控制器委派只适用于命令。

**请求可审阅通知**　v2 包只申请 `storage.local`，并在 `initialData` 中声明以下固定动作和唯一路由。安装预览显示该订阅，宿主核对获权的原安装、包摘要、代次、站点权限和沙箱实例。每个应用独立安装并启用。

```json
{
  "documentAction": "counter.increment.v1",
  "documentFact": {
    "kind": "fact",
    "site": "https://chatgpt.com",
    "adapter": "chatgpt",
    "event": "request.reviewable",
    "protocol": "request.reviewable.v1"
  }
}
```

同一轮提交前已监听且入账时仍获权的实例，按安装及订阅身份固定前 16 项，中途加入从下轮开始。原请求经末次复核并持久确认可审阅，沙箱就绪后通过 `OpenDeskTool.request` 主动读取。关闭的应用不会被唤起。待投截止取原审阅截止与入账后 10 分钟的较早者。批准、拒绝、过期或失权后均不可首次领取。

| 操作 | 精确 payload | 返回 |
|---|---|---|
| `reviewFacts.list` | `{}` | `{items:[{eventRef,state}]}`，仅列本安装有权的通知 |
| `reviewFacts.read` | `{eventRef}` | 首次成功返回 `{event,credential}`，已占槽只返回 `{state}` |
| `reviewFacts.ack` | `{eventRef,credential}` | 回执持久化后返回 `{state:"ACKED"}`，已固化未知时仅返回 `{state:"UNKNOWN"}` |

只将 `event = {eventRef,type:"request.reviewable",version:1,phase:"reviewable"}` 传给本地计数处理器。仅对 `PENDING` 首读。处理完成后用当前实例的凭证确认原键。`IN_FLIGHT` 等待原回执，`ACKED` 和 `UNKNOWN` 只核对状态。失联或重启后，已占槽而无持久回执的键固化为 `UNKNOWN`。响应丢失不得重调处理器。引用和凭证不提供任务参数、来源信息、审批或执行能力。详见[隔离订阅样例](../../projects/webflow/tests/e3/s1.opendesk-tool.json)。

**受审文档命令**　已审阅的 v2 包同时声明 `controllers.run` 和 `currentPage.read`，固定 Controller 的 `siteOrigins` 包含订阅网站。在包的 `initialData` 中声明 `documentAction: "counter.increment.v1"`、`documentDelivery: "controller.review.v1"` 和 `documentCommand: {kind:"command",site:"https://chatgpt.com",adapter:"chatgpt",event:"assistant.reply.completed",protocol:"<工具 ID>.increment.v1"}`。对应完整回复中唯一任务块为 `{"protocol":"<工具 ID>.increment.v1","action":"increment"}`。每个文档独立计数，从 1 开始。

工具在侧栏用 `controllers.read({})` 只读预检。当前轮有回执时 `documentCommand` 为 `{clientRequestId,params:{count}}`，否则为 `null`。展示该计数，用户点击后经原 `controllers.start` 传入完整回执。宿主在准备和启动时复核文档、授权代次、原请求 ID 和参数。换轮、停用、撤权或导航会使旧命令失效。查结果和停止沿用原请求 ID。

### 固定已安装 Controller Task 委托（v2）

App 在 `tool.config.json` 声明 `format: "opendesk.sidebar-tool.v2"`、capability `tasks.run` 和顶层 `delegatedTasks: [{taskId,version,manifestHash,contentHash}]`，沿用 v2 `requires/contributes`。pins 为 1–16 项、Task ID 不重复；版本为确切三段版本，两项 hash 为实际制品的 64 位小写十六进制 SHA-256，不接受 `latest` 或额外字段。原 builder 保留该字段，安装审阅显示每项 ID、版本和两项 hash，pins 参与 App 包身份。Task 需经原流程独立安装和授权；App 安装不代替 Task 安装，也不扩大其网站范围。

| `OpenDeskTool.request` operation | 精确 payload | 返回 |
| --- | --- | --- |
| `tasks.read` | `{taskId}` | `{task: {taskId,version,manifestHash,contentHash,installationId,generation},manifest,runtimeCurrent,preparations}`，仅解析已审阅且启用的固定 Task；manifest 提供真实参数 Schema、网站和标题，不返回源码。`runtimeCurrent:false` 可查看配置，不续期安装/验证；保存准备及执行仍须当前运行时验证通过 |
| `tasks.start` | `{clientRequestId,task,params}` | 下述运行快照；`task` 必须使用 metadata 返回的完整安装 pin |
| `tasks.read` | `{clientRequestId}` | 同一 App iframe 请求对应的运行快照 |
| `tasks.stop` | `{clientRequestId}` | 取消/停止原请求，返回快照；不接受 `runId` 或任意目标 |

`tasks.configure` 必须在当前真实点击或键盘事件回调中同步调用；合成事件、普通 window.postMessage 或已消耗的手势均不支持。Host 复核当前工具包、授权代次与精确任务 pin，打开后由可信 TaskWorkbench 解析当前安装身份。工具保持挂载，不能通过沙箱操纵可信表单。抽屉中“保存并核对”在原 Authority commandJournal 持久保存并读回同一准备身份，尚不执行；“确认执行一次”需要第二次可信点击，再核对安装、参数、权限和目标文档，经原 RunHost 消费准备身份至多一次。刷新恢复、未知结果仅查询或停止，不由工具再调用 `tasks.start`。工具及任务撤权、旧 Web Flow 未核清请求继续阻止新执行。

metadata 的 `preparations` 是原 Authority commandJournal 的只读定位投影，按创建时间倒序最多 100 条；每条仅含 `{preparationId,task,state,runId,resultId,settled}`，其中 `task` 为相同完整六字段 pin，尚未准入的 Run/Result ID 可为空。不包含参数、目标网页、源码、Result 或解码后的 value。列表限当前受审 App 的 `appId/packageHash/generation`、精确 Task 安装 pin，以及当前 Host 的 namespace/principal；新 iframe 可重新发现同包同代次记录，不能用本地缓存或其他工具的 ID 冒领。metadata 读取不打开抽屉，也不执行任务。

`tasks.configure` 的可选 `preparationId` 仅接受 1–80 位英文字母、数字、点、下划线、冒号、连字符。Host 在当前 App/Task 的 Authority 列表中核对该 ID，再由可信工作台恢复同一记录；缺失、其他工具/Task、安装 pin 不匹配均拒绝，不回退成新配置。payload 不允许额外的 `appId/binding/runId/params/target`。异步查询前后均复核安装、停用/撤权代次和当前 iframe；旧包、旧代次或卸载后的工具不能靠恢复入口取得权限。Task 更新、重装或撤权不继承旧执行许可；可信工作台中已定位的原记录仍保留，安装不可用时参数只读，仅可核对或取消/停止原请求，实际操作仍走原 Authority 检查。

`settled` 与结果披露独立：未提交准备明确取消后可为 `true`；已准入请求则须原准备与原 Run/Result 身份关联一致、持久终态结果匹配且资源 `released`，才为 `true`。它不代表 `outcome.ok`、网页业务成功或结果可见。结果因权限/文档变化被拒绝披露时，可信查询可保留 `settled:true` 而不返回结果；UI 应显示“已结算，结果当前不可见”，不能据此补跑。反之，结果可见、全局 slot 空闲、停止 ACK 或本地 completed/released 缓存都不能替代 Authority 结算。未结算记录继续阻止新准入，恢复只核对同一原请求；已结算后须关闭原记录并以新意图打开配置。

实现与定向测试覆盖见 [Host 私有手势与恢复](../../tests/environment/sidebar-tools-host.test.mjs)、[准备、结算与结果披露](../../tests/environment/task-run-preparation.test.mjs)、[可信工作台恢复](../../tests/environment/task-workbench.test.mjs)。这是当前源码/测试覆盖范围；同候选真实浏览器验证仍在进行，Chrome、安装生效和业务链不据此标为 PASS，95+ 未验证。

`clientRequestId` 由 App 在发起 start 前生成，仅允许英文字母、数字、点、下划线、冒号、连字符，长度 1–80。同一 iframe 内不得将同 ID 用于另一请求；提前 Stop 留下取消标记，晚到的 start 不会重新运行。`params` 须符合 Task 自己的 schema，canonical JSON ≤8,192 UTF-8 bytes、深度 ≤12；例如固定采集 Task 可接收 primitive 字段 `{url,configJson,waitForSelector,timeoutMs}`。

运行快照为 `{clientRequestId,runId,resultId,state,retirementState,result,value}`。admission 前运行/结果 ID 可为 `null`；`result` 是原 Controller 持久结果，成功结果的 `value` 已由 Host 解码，App 无需解析内部 `valueWire`。SDK Promise 直接返回该对象，拒绝时抛带 `code` 的错误。Stop 回包的 `result/value` 固定为 `null`，后续 read 仍须通过授权；只有 `retirementState === 'released'` 证明原运行已释放。`unknown` 表示结果或副作用未知，不自动重放 start。

真实 Run 点击时由可信父宿主采样用户激活，沙箱不能自报手势。可提前读取 metadata，但 start 必须来自真实用户动作；Stop 可在 start 回包前使用原 `clientRequestId` 发出。Host 绑定原 iframe、App 包 hash/撤权代次，以及 Task 的固定版本/hash/`installationId/generation`，捕获并重验可信当前网页的 tab/frame/document/URL/window 身份。start/read/stop 不走 `tasks.open`，不切换或销毁 iframe。关闭 App 时只取消其原请求/停止其原实例；撤权或身份变化后，页面效果和缓存/持久结果均拒绝，重新授权不继承旧运行。

#### SDK Gate 记录（2026-10-29）

本轮通用缺口已证实：旧公开文档只有 `tasks.open`；旧宿主该分支调用 `focusInstalledTask` 后 `suspendTool()` → `destroyFrame()`，不能保留组合 App UI。旧 package validator 不接受新 capability/字段，尝试声明委托得到 `E_TOOL_SCHEMA`。业务 iframe 无法合法取得原 RunHost、可信网页目标或 Task 安装身份/代次，因此不能在工具目录内部补出同实例运行、提前取消和确定结果；通用价值是任意受审 App 可组合固定已安装 Controller Task，而非加入采集业务判断。

实现继续使用原 Registry → Host → Authority → 唯一 RunHost → 持久结果链，按 saved-source 引用执行固定 Task；不经 App RPC 传源码，不另建 runner、安装器或授权层，不借草稿/Native 绕过安装。变更范围为 `src/platform/tasks/delegation-{contract,installation}.js`、`src/platform/host/task-delegation.js`、原 `controller-methods.js/run-host.js`，原 `sidebar-tools.js/tool-shell.js/sidebar-tools/package.js`、builder、marketplace 安装审阅及定向 tests。草稿入口的公共源码预算修复独立约束 source admission envelope，不扩大普通 RPC 参数、结果或 frame 预算。

可复核测试位于 [委托合同与 RunHost](../../tests/environment/task-delegation.test.mjs)、[包与原 builder](../../tests/environment/task-delegation-package.test.mjs)、[真实宿主 RPC 组件](../../tests/environment/sidebar-tools-host.test.mjs)、[安装审阅](../../tests/environment/market-trusted-install.test.mjs)、[原安装 Task Authority](../../tests/environment/native-installed-tasks.test.mjs) 和 [Controller Authority](../../tests/framework/k3-controller-authority.test.mjs)。本轮组件证据覆盖固定 pin、手势、同 iframe、提前取消、原实例 Stop、撤权效果及结果拒绝；最新 Authority/安装 Task/委托回归 215/215 PASS，不代表真实 Chrome 同 App 原生链已通过，原生结果须另据实际记录。

### 官方固定网页增强能力（不是任意 DOM API）

| capability | 现有固定操作/服务 | 限制 |
| --- | --- | --- |
| `page.toc` | `toc.snapshot`、`toc.navigate` | 复用阅读目录可信 Content Script、明确网站许可及目标文档再校验；非通用页面选择器 |
| `page.clip` | `clip.article`、`clip.selection`、`clip.link` 等固定剪藏操作 | 安装审阅后在 Chrome 允许的 HTTP(S) 网页按点击直接使用；复用固定 Content Script、当前文档再校验及站点停用例外 |
| `page.capture` | ChatGPT 知识保存专用页面捕获 | 安装审阅后在原有 ChatGPT 网站显示固定保存入口，点击才读取；可主动停用，不另要求逐站授权；不能自行定义任意采集脚本 |
| `knowledge.store` | `knowledge.list/get/update/remove/backup/download/openSource/workspace` 等 | 只有 `knowledge-inbox` 固定宿主与服务识别的工具身份允许相应操作；不是通用存储配额 |
| `time.review` | `time.status/start/pause/revoke/settings/clear/export`、R1.3 `time.day/classify/minuteConsent` | 仅固定 `time-review` 工具使用可信 MV3 后台；空闲检测需要 Chrome 原生授权，开始/清空/分钟采集选择由受信任详情设置区的真实点击批准。默认只保存域名、日期及毫秒日汇总；可选择性保存未来真实分钟/域名/毫秒，不会补造历史 |

### Time Review R1.3 的固定操作及授权边界

`time.review` 是官方固定工具的专用 capability，不是普通可安装第三方工具的通用计时 API。原有 `time.status / time.pause / time.revoke / time.settings / time.export` 保持兼容；`time.start` 与 `time.clear` 以及新增的 `time.minuteConsent` **不能仅凭工具沙箱请求完成敏感操作**：请求会打开受信任的工具详情设置区，并返回 `E_TIME_TRUSTED_CLICK`，由用户在该界面真实点击开始、选择未来分钟采集或二次确认清空。停用、卸载、包 SHA 更新及撤权不会自动恢复旧授权。

- `time.classify`：请求 `{host: 'example.com', category: 0..5}`，用户主动将已有记录的网站分类到未分类/工作生产/阅读学习/聊天新闻/娱乐/生活；重新计算保留期限内的分类聚合，不改变已计入的原始毫秒数。权限和 hostname 由可信后台复验。
- `time.day`：请求 `{date: 'YYYY-MM-DD'}`，仅查询保留期内的本地日期，返回真实当日网站、六分类毫秒统计、`minuteSlots` 与 `timelineStatus`。旧日汇总没有分钟条目，绝不按比例制造 1440 个分钟槽；部分覆盖与 DST/时区不确定日期必须如实提示。
- `time.minuteConsent`：请求 `{enabled: true|false}` 只能引导至**受信任宿主**；开启之后才聚合未来可信活动区间的分钟/域名/毫秒，关闭时须界面内确认并永久删除全部分钟明细。旧历史日汇总和网站分类不随该关闭而删除。
- 重要时间 = 类别 1+2；生产率仅在当天所有已记录时间完成分类时才显示，未分类时应显示 `—` 及覆盖程度。时间线灰色分类 0 表示真正记录但用户尚未归类，浅底无色表示没有真实分钟证据。

细节和限制参考 [Time Review 产品合同](../product/time-review-r12.zh-CN.md)、[Time Review 官方示例](../../examples/sidebar-tools/time-review/README.zh-CN.md)。JSON 可包含自愿保存的本地分钟明细；CSV 在原有四列后追加分类 ID，不修改原有列的意义。

**重要区别**：schema 接受某能力名称，**不代表**任何安装的第三方工具都得到相同的可信宿主逻辑，更不能直接调用 `chrome.tabs`、网页 DOM、Native Messaging 或网络。开发新的跨网页能力必须先设计并实现受信任宿主、站点授权、sender/document 校验、撤权和负向测试。专项工具的具体业务接口与版本由其源码和项目文档维护，不在通用 API 中承诺扩展能力。

## 3. 页面变更、生命周期与安全边界

- 只有用户**主动打开**工具才创建 iframe。切换/关闭销毁旧 iframe 与未完成请求；iframe 的定时器不是可持续执行的后台任务。
- 已安装工具和只读开发预览彼此隔离；只读预览对 `storage.get` 仅返回模拟空值，对 `currentPage.info` 返回 unavailable，拒绝真实写入、任务打开或网页控制。
- 可信宿主使用 sandbox `event.source`、opaque `origin`、`instance`、工具 ID、当前安装包和能力权限约束消息。`origin=null` 本身并不是可信身份。
- 宿主可给工具的 `root` 派发 `opendesk-page-changed` 事件，用于在页面目标变化后重新查询信息；不能假定旧目标仍可继续使用。
- 工具里显示不可信正文时应使用 `textContent`，避免把用户输入、网页内容或远端 HTML 当成可信 DOM 注入。
- 工具安装批准的基础能力直接复用，不再要求剪藏/知识保存逐站二次授权；Chrome 网站访问仍须有效，独立标签页仍须绑定自身目标文档。Cookie 等独立敏感操作继续按原授权处理。统一规则见[安装即用合同](../architecture/browser-framework/site-permission-onboarding.zh-CN.md)。
- 更新、卸载与工具写入使用既有宿主锁和重新验证，卸载还会删除本工具本地数据。交付前必须明确提醒用户备份重要数据。

## 4. 维护和排错入口

- **Cookie Editor**：[已安装工具与权限说明](../../projects/cookie-editor/README.zh-CN.md)。默认通过 `OpenDeskSDK.browser.cookies.*` 管理已授权网站的真实 Cookie；元数据、敏感值和修改分别授权，离线工作区仍只操作临时内存。`cookies.set` 可选 `ifAbsent:true`（须显式 Path）在真实确认后的写入前拒绝同身份冲突，用于新建和改名；Chrome 不提供原子改名。
- **开发方法**：[统一开发规范](sidebar-tool-development.zh-CN.md)。
- **示例**：[quick-notes](../../examples/sidebar-tools/quick-notes/README.md)、[React starter](../../examples/sidebar-tools/react-starter/README.md)、[Vue starter](../../examples/sidebar-tools/vue-starter/README.md)。
- **专项网页工具**：[阅读目录](../../examples/sidebar-tools/reading-toc/README.md)（含文章/AI 对话手工 fixture）、[网页剪藏](../../examples/sidebar-tools/web-markdown-clipper/README.md)、[知识收件箱](../../examples/sidebar-tools/knowledge-inbox/README.zh-CN.md)。
- **开发者与 AI**：[API 首页](README.md)、[AI Skill](../../.agents/skills/opendesk-sidebar-tool-dev/SKILL.md)、[测试指南](../framework/testing-guide.md)。
- **源码合同**：`src/ui/sidebar-tools/package.js`、`src/ui/sidebar-tools.js`、`src/sidebar-tools/bridge.js`、`src/sidebar-tools/official-catalog.js`、`scripts/build-sidebar-tool.mjs`、`scripts/build-official-tools.mjs`。

本页记录现有 `v1/v2` 工具能力，不表示正在设计中的应用市场远端安装、个人内容批量迁移、自动发布、完整 React 热同步或通用 Native API 已落地。


## 5. 安装后的本地保存位置、扩容和数据恢复（2026-10-11）

以下均为扩展宿主自己的 **`chrome.storage.local`** 持久化键，不是用户可任意访问的文件夹；浏览器的当前 Profile 和此扩展 ID 决定实际存储归属。安装包按 v1/v2 封闭字段保存，不附加来源、作者或支付信息：

| 内容 | 存储键/前缀 | 说明 |
| --- | --- | --- |
| 已安装工具代码及清单 | `opendesk.sidebar-tools.installed.v1` | 最多 12 项，完整 `html/css/js` 均在数组中；更新时不迁移为 IndexedDB |
| 普通工具数据 | `opendesk.sidebar-tools.data.v1:<toolId>` | 工具只能通过批准的 `storage.get/set` 访问自己的命名空间 |
| 知识收件箱数据 | `opendesk.sidebar-tools.data.v1:knowledge-inbox` | 与普通工具共用持久键形式，但专用服务提供 **200 条 / 4 MiB** 的独立上限 |
| 市场来源 | `opendesk.market.provenance.v1` | 安装来源、实际发行版本、规范化 SHA-256；**不放入严格 v1 包** |
| 市场安装事务 | `opendesk.market.operations.v1` | 恢复核对的操作 ID、版本、摘要、状态；未知结果不得直接重放 |
| 部分卸载清理 | `opendesk.sidebar-tools.uninstall-cleanup.v1` | 已确认卸载但清理仍未完成时保留；后续需手动恢复 |
| 工具旧实例撤销代际 | `opendesk.sidebar-tools.revocation-epochs.v1` | 新安装、实际升级、卸载及启停转换更新该 ID 的独立随机代际；相同包安装 noop 不更新；即使再次安装完全相同包，旧 iframe 及知识收件箱旧会话也不能恢复数据写入权 |

**宿主必须声明 `unlimitedStorage`**，在 `manifest.json` 和 `src/platform/chrome/permission-gate.js` 中同步维护。运行时用 `chrome.permissions.contains({permissions:['unlimitedStorage']})` 检查是否真正生效；若未生效，可读取既有本地工具，但写入仍受浏览器默认配额限制。该权限不是工具包的 capability，不授予工具直接操作 `chrome.storage` 的能力，不自动授权访问网站，也不取消设备物理空间限制。

市场「我的应用」使用 `getBytesInUse()` 显示：扩展 local 总占用、已安装工具包占用、已安装及已知待清理工具的数据占用（包含知识收件箱）、大容量权限状态。显示**实际使用字节数**而非假的总容量/剩余空间；无法读取时显示「暂时无法读取」。完整单个工具包实际分摊存储于共享数组，若进行每工具估计，应注明其不等于独立键的实际占用。页面打开、手动刷新或相关存储变化时更新，不持续扫全库、不读取或记录笔记正文。浏览器清除 Profile、移除扩展等操作仍可能丢失本机数据；关键笔记应先使用知识收件箱备份功能。

宿主空间与工具数量分别处理（2026-10-29）：**框架不设置安装总数上限**。导入、更换安装包、市场批量安装和迁移均读取完整有效注册表，不因超过旧 12/13 项而拒绝或截断。未来 VIP 等数量权益属于独立产品策略，本轮未实现；不得再用存储或沙箱预算冒充安装名额。仍保留以下实际资源保护：

- 单工具包不设固定大小上限。容量策略与旧数量预算的替代关系见 [R32.3](../architecture/browser-ui-r23.zh-CN.md#2026-10-29取消框架安装数量限制)。安装多少工具不等于同时启动多少沙箱。
- 普通工具的单项数据最多 **8,192 字节**、全工具最多 **32,768 字节**，每个工具最多 **32** 个字段。
- 知识收件箱独立保留 **200 条 / 总数据 4 MiB**；不得用普通工具 32 KiB 限制替代。
- `E_TOOL_LIMIT` / `E_TOOL_DATA_LIMIT` 是单包/工具数据资源保护；`E_MANAGED_DNR_CAPACITY` 仅表示受管网站原生规则槽位不足或待清理，不限制工具安装总数；`E_HOST_STORAGE_QUOTA` / `E_HOST_STORAGE_WRITE` 属于宿主写入/设备环境问题；`E_STORAGE_CONFLICT` 是版本核对失败；`E_OUTCOME_UNKNOWN` 是读回不足以判断已发生的效果。旧安装错误 `E_TOOL_CAPACITY` 已移除。

**安装与更新**：经审阅确认后，复用 `tool:<id> → catalog` 的既有锁。预提交失败不覆盖已安装旧包和其业务数据。注册表存储写入后**读回比对**，明确失败且读回仍为旧包时报告未成功；写入回执丢失或后续来源/事务记录失败时保留未知状态、要求核对，不声称回滚、不恢复整个旧工具列表。恢复操作从本机安装包计算规范化 SHA-256，核对持久事务的 ID/版本/摘要与来源；经锁与当前安装再次校验后，才允许补完缺失的来源/终态。**不依赖官方目录在线或重新下载包**；不能确认时保持未知，不重复消费旧安装批准。网站授权不会因恢复而自动重新授予。

**工具数据保存**：宿主在相同工具锁下校验版本/会话、字段个数、大小和可选 etag，然后尝试写入并读回确认。仅在持久化确认后返回 `saved:true`；失败返回明确 `error.code` 与受控消息，工具界面应保留用户草稿和未保存提示。知识收件箱消息经后台已有锁处理，Side Panel 转发时**不再重复套锁**。未知写入结果必须先重新加载校验，不能直接把草稿丢弃或静默覆盖。

**卸载**：用户明确确认后，先写卸载恢复意图，再从安装数组中移除指定工具。随后才尝试清理该工具命名空间、网站授权及专用会话；部分清理失败时，安装列表和真实存储状态分别展示，在「我的应用」可点击「恢复清理」。恢复动作持锁重查同 ID 是否重新安装；若已安装，不会删除新实例的数据。不会清空整个 `storage.local`，不会自动删除其他工具、用户笔记或授予新权限。 同 ID 工具卸载时先持久化随机撤销代际（宿主元数据，不进入 v1 包）；旧窗口即使错过存储变更通知，保存请求仍会在持锁状态下被拒绝为 `E_TOOL_CHANGED`，旧窗口中的未保存草稿不因此自动清空。若旧 ID 仍有孤立笔记，新的安装会以 `E_TOOL_ORPHAN_DATA` 拒绝自动清理，防止安装写入失败导致历史数据被提前删除。

**离线打开**：市场目录是发现与校验新发行的来源，**不是本地工具运行依赖**。市场读取错误或条目下架后，「我的应用」仍从本机安装记录展示和打开本地代码；条目不再提供新安装。本地安装列表读失败必须提供重试，不能被解释为「尚未安装」。严格的共享读取验证在安装数组含无效条目或重复 ID 时返回 `E_STORAGE_CORRUPT`，与安装数量无关；安装/卸载都不会通过过滤条目覆盖旧记录；Side Panel 也会提示读取异常，而不是伪装成没有工具。多个窗口本地安装列表同时刷新时，以较新请求的读回为准，过期结果不会覆盖新状态。官方市场代码匹配单独异步完成，即使某个官方包资源一直无法读取，已安装本地工具也可以打开。这不表示第三方作者发布、下架后台或计费已实施。

相关实现：`src/ui/sidebar-tools/installation.js`、`src/ui/sidebar-tools/storage-state.js`、`src/ui/sidebar-tools/storage-usage.js`、`src/ui/sidebar-tools.js`、`src/sidebar-tools/bridge.js`、`src/knowledge/service.js`、`src/marketplace/page.js`。定向测试：`tests/environment/sidebar-storage-unlimited.test.mjs`、`tests/environment/app-market-r3.test.mjs`、`tests/environment/sidebar-tools-host.test.mjs`；受控浏览器容量验证见 `tests/framework/app-market-r3-native.test.mjs`。


## R4.8 官方默认预装与 Side Panel 入口

R4.8 当时的预装工具包使用 `opendesk.sidebar-tool.v1`；当前其他工具亦可使用 v2。扩展内官方源码 Catalog 的 `installationPolicy` 额外支持 `optional` 和 `preinstalled`。后者不属于普通可导入的工具包字段；用户自行导入 JSON 无权触发预装。

新安装扩展时，可信 Service Worker 只登记一次性意图；后台的可信固定资源立即调用原安装器预装 `reading-toc` 和 `quick-notes`，仅登记到原 `opendesk.sidebar-tools.installed.v1`。未确认的新 Profile、升级、重新打开 Side Panel 不会自动安装。持久初始化状态为 `opendesk.sidebar-tools.bootstrap.v1`；存储异常失败关闭，不重放未知提交。用户卸载或停用选择优先于任何预装策略。

**R4.8 历史导航说明**：当时「工具」Tab 将「我的工具 / 发现工具」分开显示。**现行 Extension Center R4** 在「扩展」使用单列表，默认优先显示已安装应用和网页增强；搜索或筛选可查看官方候选/可安装项，行内「应用 / 网页增强」仅为类型标签，不是额外的 Tab。已安装项使用打开/管理入口，更新仍需审阅。完整应用市场（`ui/marketplace.html`）仍承担套装、版本、来源、批量和存储管理。安装≠启用网站权限≠执行：安装不注入网页、不创建 iframe、不自动获取网页数据。

R4.8 当时尚未提供全局启停；当前安装器已有工具级启停，仍需与网站级授权分开理解。停用、卸载和关闭界面的效果按 [生命周期指南](extension-development-selection.zh-CN.md) 及各工具实际清理合同核验，不能把停用一律解释为删除业务数据。


## Browser SDK v2 菜单贡献（R1.3）

旧 `opendesk.sidebar-tool.v1` 保持严格兼容；`opendesk.sidebar-tool.v2` 支持 `requires.browserSdk: "1.0.0"`、`browser.contextMenu` 能力声明及至多三项 `contributes.contextMenus`。仅允许 `page/selection/link` 和明确 HTTP(S) 网站范围；`handler` 只接受 `open-self`，不得执行任意后台第三方代码。

复用已有安装器、工具身份、Web Locks、版本管理和卸载。可选 Chrome `contextMenus` 权限仅由可信工具详情中的真实点击申请；网站批准绑定工具包完整摘要和撤销代际。沙箱调用 `OpenDeskSDK.browser.contextMenu.*` 与 `launch.consume()`，现有 `OpenDeskTool.request()` 不变。普通网页不取得菜单注册能力。

详情见 [Browser SDK](browser-sdk.zh-CN.md) 和 [可导入示例](../../examples/sidebar-tools/browser-sdk-context-menu-demo/README.zh-CN.md)。真实 Chrome 状态须以当前候选验收为准。


## Browser SDK R1.3 当前安装与验收（2026-10-12）

v1/v2 JSON 直接导入既有工具安装器，无需开发者另编译 Chrome 扩展；Builder 和官方工具仍遵守原资源与严格 schema/CSP 校验。v2 `requires.browserSdk` 固定为 `1.0.0`，最多三项 `open-self` 菜单，网站必须明确 HTTP(S) host；本轮不新增 tabs/sidePanel 等能力批准字段。

安装/更新仍绑定规范包 SHA-256 和撤销代际；Browser 请求同时带挂载包摘要，在 SW 排队及安装锁后再次复核。菜单注销清除旧启动票据，关闭/实例替换不能继续领取；来源文档、网站批准、Chrome 权限及 TTL 每次复核。工具 JS 等启动绑定 ACK 后运行。普通网页的 Page SDK 只做本地能力发现，不能注册特权菜单或调用 Native Host。

规范 `browser.clipboard.writeText` / `browser.downloads.text` 与便捷层共用原 `user.export`、安装锁和服务；`OpenDeskTool.request()` 使用这两个规范操作名。菜单授权通过可信详情按钮与 Chrome 原生权限，不新增工具 alert/confirm/prompt。

R1.3 历史实施、组件和原生状态及精确候选见 [R1.3 总表](../framework/workstreams/browser-sdk-r13-20261011.md)。该记录曾引用的 `browser-sdk-r13-acceptance.json` 已不在当前 main，不能据失效链接确认验收；后续能力和当前可调用状态查 [Browser SDK](browser-sdk.zh-CN.md)。组件通过不能提升为原生菜单、F3 或 ZIP 通过。

### 通用结构化 AI 请求

安装能力 `ai.generate` 提供 `ai.info` / `ai.generate` / `ai.cancel`；先读取 generation，发送时以 `providerGeneration` 原样绑定。每次发送经过可信 Host 的真实点击确认。完整字段、容量、取消与证据语义见 [Sidebar Tool AI bridge](sidebar-tools-ai.zh-CN.md)。
### 受限本机长任务（v2 增量）

工具可声明 `localTasks`，通过原 `OpenDeskTool.request` 使用首次可信配对、精确目标审阅及自身任务读取/停止/导出。凭证不进入沙箱，也不开放任意 localhost。完整端点、预算、未知结果及撤权合同见 [本地任务桥接](local-task-bridge.zh-CN.md)。

### 将应用设置合并到工具设置齿轮

检测 `OpenDeskTool.navigationFeatures?.settingsPage === true` 后，可在原 `setNavigation` 完整快照中声明 `settingsPage:'settings'`（与 `page` 相同的受限页面 ID）。宿主齿轮发出 `opendesk-tool-navigation`，`detail` 为 `{action:'settings',page:'settings'}`。应用显示自己的设置表单并提交 `{page:'settings',title:'设置',canBack:true,primary:null,settingsPage:'settings'}`；首页同样声明 `settingsPage`，不另加设置 `headerActions`。宿主同页保留可信管理设置，应用表单始终在原沙箱 iframe。

返回沿原 `back` 事件；省略字段清除接入。增强调用返回 `false` 时立即提交不含字段的原快照，保留原有入口。此事件不授予权限、不继承可信点击；安装身份、当前导航修订和 dirty/busy 保护见[导航合同 R1.5](../architecture/sidebar-tool-navigation-contract-r1.zh-CN.md#r15--应用设置接入现有齿轮2026-11-09)。
