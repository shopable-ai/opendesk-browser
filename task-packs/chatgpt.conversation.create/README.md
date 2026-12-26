# ChatGPT 新建对话 Controller Task

独立业务 owner：本目录；WebFlow/Subagent 是消费者，不复制执行脚本。通用开发、安装、权限及发布见 [Task 脚本库](../README.md) 与 [共享 Task 消费合同](../../docs/architecture/installed-controller-tasks-and-workflow-consumers.zh-CN.md)。

## 版本与真实源码

基准 `122c7167b5b2eaef183fb674b7d773d8d27ccce5` 已逐一比较当时的五个冻结包的 sourceUtf8 与对应源文件，全部一致。0.2.2、0.2.3、0.2.4 都在可选目录中，安装须显式审阅。

| 版本 | 源码 | 冻结包 |
| --- | --- | --- |
| 0.1.0 历史，仅准备草稿 | [源码](src/chatgpt-conversation-create.js) | [包](releases/chatgpt.conversation.create.v1.opendesk-task.json) |
| 0.2.0 历史 | [源码](src/chatgpt-conversation-create-v0.2.js) | [包](releases/chatgpt.conversation.create.0.2.0.opendesk-task.json) |
| 0.2.1 受审资源 | [源码](src/chatgpt-conversation-create-v0.2.1.js) | [包](releases/chatgpt.conversation.create.0.2.1.opendesk-task.json) |
| 0.2.2 可选目录 | [源码](src/chatgpt-conversation-create-v0.2.2.js) | [包](releases/chatgpt.conversation.create.0.2.2.opendesk-task.json) |
| 0.2.3 可选目录，多段草稿读回 | [源码](src/chatgpt-conversation-create-v0.2.3.js) | [包](releases/chatgpt.conversation.create.0.2.3.opendesk-task.json) |
| 0.2.4 可选目录，仅拟稿 | [源码](src/chatgpt-conversation-create-v0.2.4.js) | [包](releases/chatgpt.conversation.create.0.2.4.opendesk-task.json) |
| 0.3.0 两阶段独立合同，非自动升级 | [源码](src/chatgpt-conversation-create-v0.3.js) | [包](releases/chatgpt.conversation.create.0.3.0.opendesk-task.json) |

0.2.4 由 Web Flow 按明示口令自动拟稿，不发送。只接受 prompt 与显式 send=false，保留原编辑器并支持未登录首页的移动端输入框。最多等待 20 次，每次 250 毫秒。已有草稿、附件、消息或正在生成时停止。成功仅返回 draft-prepared 并保留标签页。[定向测试](tests/draft-only.test.mjs) 使用本地 DOM。

0.2.3 为官网多段正文读回增加 contenteditable `inputValue()`，通过原 packaged Locator 读回段落，权限为 `page.automation`。[定向测试](tests/paragraph-composer.test.mjs) 覆盖按字匹配、现有草稿保护和发送回执不明。Web Flow 使用 0.2.3 时仅承接显式 `returnMode:none`。0.2.3 的独立运行与安装证据见下文。

taskId 为 chatgpt.conversation.create，站点 https://chatgpt.com，声明权限 page.automation。0.2.0 至 0.2.3 参数包括 prompt、send、model、effort、thinking；必须按所选版本的 Manifest 枚举与约束填写。安全草稿示例（实际准入仍按版本）：

```json
{"prompt":"总结三个要点","send":false}
```

发送需要原版本与本次明确授权，未知结果禁止重新发送。0.3.0 使用 phase/prepareRunId/prepareRequestId 等独立两阶段合同；只有原可信 PREPARE/SUBMIT 编排与精确续接满足才能提交，不得将 0.3.0 当作 0.2.x 的静默更新。结果以真实 runId/resultId 和所选版本的合同为准。

[contracts/](contracts/) 的两个结果数据验证器沿原精确审核固定编译合同复用；不是动态 Task 执行器，也不允许把 WebFlow 的交付逻辑搬入 Task。普通网站业务只改本 family 的源码，相关验证按 [共享消费合同](../../docs/architecture/installed-controller-tasks-and-workflow-consumers.zh-CN.md) 与现有消费者的定向测试选择。

新版本使用原发布链生成不可变包；当前版本均为 legacy 参数合同。

## 独立入口与官网草稿探针

1. 在运行中的开发环境先核对「调试 → 本地开发服务」和「任务目录 → 查看固定版本源码（只读）」。选择同一 Task 的 0.2.3，核对 Manifest SHA-256 为 `fb95e65808513aa3116cdeb7f6e87a4414a344721fe6e2e3dd3a9c045674c20b`，源码 SHA-256 为 `05555aaad0ad9a6bccd2aae7b67490576c7215e106d13670d847b1a1000f341c`。已存在同版本且身份一致时复用原安装。待安装或运行时身份过期时走原目录的审阅、验证或安装入口。查看或调试 JS 可由「我的 → 添加任务 → 选择任务文件」选择对应源码，进入「开发 → 直接编辑」的未保存草稿。
2. 在另一个非 ChatGPT 的普通网页标签打开「我的 → 已安装任务 → ChatGPT 新对话 → 参数与运行」，用 JSON 模式。当前标签若已经在 ChatGPT 同源，参数面板会捕获并借用该标签。发起前核对运行面板显示「将新建独立网页」。保留原 ChatGPT 对话 A 和原有草稿。单击一次「运行任务」，使用以下断行、空格和标记。

```json
{"prompt":"[OD-STANDALONE-DRAFT]\n\n leading  spaces 🕊\ntrailing ","send":false}
```

3. 记录 A、启动页及 B 的窗口、标签、顶层 document、焦点和可见性。B 只读比对 composer 的段落纯文本与输入的每个字符，核对用户 turn 和对话提交均为零，再核对 A 的 URL 和原草稿。读取新 Run 的原 `runId/resultId`、固定源码 hash、`draft-prepared`、`readbackConfirmed:true`、`retirementState:released`。0.2.3 的 `retain-on-success` 会在 Worker 清理后将 B 交还，以 Run 的 `retainedTarget` 和最终释放回执的 `owned-transferred-to-user` 核对同一个 B，再仅清理由本次探针创建的 B。失败或结果未知时查原 Run、原请求及清理记录。

目前「我的」可从非同源页面选择 owned，原 Authority 创建方式为当前 Chrome 窗口策略下的后台标签。公开 `page.bringToFront()` 仅激活现有目标，不能创建独立窗口。交互调试的独立窗口与后台托管策略需要同一 Host 合同明确选择；由框架 owner 核对原回执及窗口、标签和文档身份。

## 复跑本机夹具

从仓库根目录执行。夹具只访问临时 loopback 服务，真实 Controller Worker、RunHost、Authority、打包后的 Locator 和结果编解码复用原实现。Chrome 扩展 API、官方 Origin、安装存储和原生窗口身份由夹具适配。Ego 提供实际 Chromium 编辑、表单提交及页面读取。

```sh
node --input-type=module <<'EOF' | ego-browser nodejs
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const fixture = pathToFileURL(resolve('task-packs/chatgpt.conversation.create/tests/standalone-ego.mjs')).href;
console.log(`
const task = await taskSpace('OpenDesk 独立 ChatGPT Task 自有夹具');
console.log({taskSpaceId: task.spaceId});
const { proveInEgo } = await import(${JSON.stringify(fixture)});
console.log(JSON.stringify(await proveInEgo(task, ${JSON.stringify(process.execPath)}), null, 2));
`);
EOF
```

记录输出中的 TaskSpace ID。查看结果后，用 `ego-browser nodejs` 调用 `taskSpace(该 ID)`，再执行 `await task.finish({keep: []})`。

## 2026-12-03 验证记录

| 检查 | 原 Run / Durable Result | 结果 |
| --- | --- | --- |
| Ego 自有夹具 `send:false` | `19198ed5-0054-434b-9898-6e2d7a78b6b0` / `f525dddd-0d9a-411a-b79d-b4f2b799d874` | B 精确读回空行、首尾空格和标记。零次提交，A 的地址和草稿保持原样。Worker 已释放，owned 目标已交还。 |
| Ego 自有夹具 `send:true` | `77d91860-9fac-46e6-b421-af15c36452b6` / `3663dd07-b99d-4d59-901f-7b7e5efda3cb` | B 只提交一次，正文包含原空行和两个空格。夹具给出中间状态和完整两段回答，页面全文、Run 完成值与同一持久结果逐字相同。Worker 已释放。 |

TaskSpace 3 已关闭，清理回执包含 p1、p2。两条夹具 Run 的窗口、标签和文档身份由适配器提供。独立窗口的原生身份及焦点待验证。

④ 的实载预检已读回 GrayDove Developer 2.0.6、`dist/development`、已安装 Task 0.2.3 及「我的」参数入口。官网导航返回 `ERR_PROXY_CONNECTION_FAILED`，尚无本轮官网 B 或原生运行证据。实载应用的 revision 已核对，持续更新连接仍待复验。12 月 1 日原 Run 已只读对账，fill 结果为 `effect_unknown`，没有 Send 派发记录，B 失联原因未知。[④ 实载预检和旧请求对账](../../projects/webflow/docs/execution-plan.zh-CN.md#-ego-实载预检与原请求对账2026-12-03)
