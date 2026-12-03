# Web Flow 核心技术架构 · 真实业务与源码工程地图 R1

> 更新：2026-12-03；源码定位基线：`944f67741eae766a5192d20c2190f7fde3b56c10`。本文件是用户认可的“真实业务 → 实际执行 → 源码 → 事件 → 修改影响 → 测试”首读入口。替代不易理解的抽象总图作为阅读入口，不替换正式业务、运行、权限、事件和验收合同。
>
> **当前不是完整源码审计或产品验收。** 依据已读取的关键函数、任务源码与历史执行卡；完整三业务逐步实测、全仓依赖闭包和最新候选原生验证仍待补齐。设计方案与代码事实分开标注。
>
> [通用复用方法](../../../../docs/architecture/business-source-architecture-method.zh-CN.md) · [正式需求](../product-contract.zh-CN.md) · [实际进度与证据](../execution-plan.zh-CN.md) · [源码审计](ARCHITECTURE-AUDIT.zh-CN.md) · [运行与事件设计](CORE-RUNTIME-DESIGN.zh-CN.md) · [验收矩阵](ACCEPTANCE-MATRIX.zh-CN.md)

## 1. 软件究竟做什么

用户在 ChatGPT 里正常提出需求，GPT 返回约定格式的任务候选；网页程序识别后交给扩展后台，后台核对已安装脚本及执行授权，调用独立业务脚本，保存结果并按适用合同交付。GrayDove 随包提供 Web Flow；网页监听和后台正常运行无需保持侧栏打开。Task 安装审阅、任务执行批准与默认启用是不同的事。

```mermaid
flowchart TD
    A["原 ChatGPT 对话：用户提出需求"] --> B["GPT 返回完整任务候选"]
    B --> C["网页监听程序：发现回复、提取指令"]
    C --> D["浏览器后台：接收、核验、保存、取得授权"]
    D --> E["公共任务执行：建立 Run、绑定目标网页"]
    E --> F1["百度脚本：搜索、提取结果"]
    E --> F2["Google 脚本：搜索、提取结果"]
    E --> F3["ChatGPT 脚本：新建对话、发送、读取回复"]
    F1 --> G["原结果存储与独立核验"]
    F2 --> G
    F3 --> G
    G --> H["按对应 Task / 协议合同保存或交付"]
```

三个脚本是不同业务分支，不是串行步骤。上图概括共性，不表示每个脚本共享完全相同的交付模式，也不表示当前最新包已完整通过验收。

| 业务 | 实际独立源码与参数 | 实际行为 / 边界 |
|---|---|---|
| 百度搜索 | [baidu-search-top3.js](../../../../task-packs/baidu.search/src/baidu-search-top3.js)；query、limit=3、可选 showExecutionTab | 传统首页精确填入、读回、点击一次；其他适用场景走原同源导航；提取结果，可能返回 blocked 等业务状态。当前默认发行1.1.6，Web Flow 工具手动委托 pin 仍为1.1.5，不能混用版本证据 |
| Google 搜索 | [google-search-top3.js](../../../../task-packs/google.search/src/google-search-top3.js)；query、limit=3、可选 showExecutionTab | 同源查询导航，读取 #rso 中可见标题/链接，排除广告及重复；受阻或无结果不冒充三条成功。当前发行及工具委托1.0.7 |
| ChatGPT 新对话 | [0.2.3 独立脚本](../../../../task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js)；prompt、send 等，具体以 Manifest 及准入为准 | 公共 Controller 建立新目标；脚本精确填入、读回、按批准的 send 决定是否单次提交，验证完整回复和官方消息身份。显式安装审阅；Web Flow 0.2.3 只支持显式 none；0.2.2 仍承担原 none/draft/send 合同 |

搜索 Task 显式 returnMode 不得照搬 ChatGPT 合同。[固定入口和模式校验](../../../../src/native-agent/webflow-v2-entry.js) 限制显式模式的适用任务及版本。仓库冻结包、运行时实际安装身份、源码文件和历史验证是不同事实。

## 2. 端到端业务步骤（用户操作为主索引）

例：用户在对话 A 要求新建对话 B 分析一个问题，发送并仅保存结果。示意参数为 `taskId=chatgpt.conversation.create`、`prompt=分析浏览器扩展的商业机会`、`send=true`、`returnMode=none`；不是可执行协议块，不提供新 candidateId，不触发业务。

下表基于上述源码基线的真实关键调用。链接使用相对路径与行锚（行号绑定该基线，后续变更时更新）。编号用于工程导航，不取代现有 F/S/A 或原事件字典。

| 编号 / 业务动作 | 实际执行环境 | 源码入口与调用 | 输入 → 输出 / 关键事实 |
|---|---|---|---|
| B01 用户提交需求 | A 页 Content Script | [bridge-page.js:281](../../trusted/chatgpt-bridge-page.js#L281) `onComposerSubmission → discovery.witnessSubmission` | 原生提交操作、当前页面 → 同轮提交见证；历史消息不能代替 |
| B02 等待 GPT 回复完成 | A 页 Content Script | [bridge-page.js:942](../../trusted/chatgpt-bridge-page.js#L942) `observeDiscovery → discovery.observe`，原 MutationObserver | 当前 DOM、原轮次 → 完整新回复；流式中不执行 |
| B03 提取合法指令 | A 页 Content Script | [bridge-page.js:574](../../trusted/chatgpt-bridge-page.js#L574) `adoptLatest → readPage → validateWebFlowTaskIntentV2`；[原协议合同](../../src/task-intent-contract.js) | 完整文本 → 严格任务候选；普通回复不执行，格式错误拒绝 |
| B04 向后台提交 | Content Script → Service Worker | [bridge-page.js:420](../../trusted/chatgpt-bridge-page.js#L420) `send → sendToRuntime → chrome.runtime.sendMessage`；[sw.js:219](../../../../src/sw.js#L219) `onMessage → webTaskIngress.handleChatGPT` | auto-task（候选文本、turnKey、answerKey、可用诊断关联）与 Chrome sender → 接收或拒绝；ACK 超时不重发 |
| B05 来源和安装核验、保存请求 | Service Worker | [background-adapter.js:108](../../../../src/native-agent/chatgpt-background-adapter.js#L108) `admit → verifyCandidate → task → ledger.admitWebTask`；[trigger-gate.js:665](../../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L665) | 候选与真实页面/安装/目标 → 原 requestId、持久记录、待批准或已批准事实；ACK 与授权分离 |
| B06 可信批准 | 原可信 Side Panel / SW | [CurrentTask.tsx:341](../../trusted/CurrentTask.tsx#L341) `command('approve-range', nativeEvent)`；[trigger-gate.js:521](../../../../src/native-agent/chatgpt-bridge-trigger-gate.js#L521) `approveV2Pending`（中间 Host 接线待进一步逐函数审计） | 精确原候选、用户可信操作、安装/范围 → 原批准；不是点击后立即推定已发送 |
| B07 后台领取并调用原运行宿主 | Chrome Offscreen + SW | [cloud-runner.js](../../../../src/entrypoints/cloud-runner.js) → [runner.js](../../../../src/cloud-control/runner.js) `tick / runWeb → webTasks.claim → host.start → host.completion → settle`；[web-task-ingress.js:175](../../../../src/page-events/web-task-ingress.js#L175) `claim` | 原获准且可领取请求 → 冻结脚本/参数/owned target/期限；复核已安装身份；使用公共 RunHost。CloudRunner 名称来自共享循环，网页分支不以云服务连接为前置 |
| B08 创建并绑定 B | 公共 Controller / Chrome API | [controller-methods.js:372](../../../../src/platform/host/controller-methods.js#L372) 原创建事务、`tabs.create`、导航及文档绑定 | 原 Run → 创建日志、tabId、目标文档；派发和实际回执分开 |
| B09 执行独立脚本 | 原 Controller Task 执行环境、目标 B DOM | [chatgpt-conversation-create-v0.2.3.js](../../../../task-packs/chatgpt.conversation.create/src/chatgpt-conversation-create-v0.2.3.js) `main → editor.fill → inputValue → submit.click` → 完整回复核对 | prompt/send 与目标 → draft-prepared 或 reply-complete 等合同结果；先读回、已有草稿保护、发送最多一次 |
| B10 保存、释放及核验 | 原公共 Authority/Controller/RunHost，SW | [controller-methods.js:2134](../../../../src/platform/host/controller-methods.js#L2134) `retireControllerTarget/retire`；[web-task-ingress.js:255](../../../../src/page-events/web-task-ingress.js#L255) `settle → snapshotControllerRun → verifyChatGPTTaskDurableResult` | 原 Run/Result、退役状态 → 核验结果及资源释放。保留或关闭 owned tab 遵循原版本 targetDisposition，不等同一律关闭 |
| B11 最终交付 | SW / 原 A 页受控适配器 | 同 `settle` 分支；none 调用 `recordWebTaskNoReturn`；适用 draft/send 走原定向交付 | 核验结果 → not-required / drafted / confirmed / refused / unknown；0.2.3 不进入 draft/send；A 不能覆盖人工草稿或重复发送 |

上述是导航粒度，实际程序存在分支、检查、异步及故障回退，并不是强制串行重写计划。批准到 Offscreen 启动、Run 创建及 Result 事务的所有中间函数仍需下一轮差量核实；当前不补造路径。

```mermaid
sequenceDiagram
    participant A as 原 ChatGPT A / Content
    participant SW as 扩展后台
    participant L as 原任务账本
    participant U as 可信侧栏
    participant H as Offscreen / RunHost
    participant B as Controller / 目标 B
    A->>SW: B04 合法任务候选
    SW->>L: B05 核验并持久保存
    L-->>SW: 原 requestId
    SW-->>A: 接收回执
    U->>SW: B06 原请求可信批准
    Note over SW,H: 原后台领取条件与执行身份
    H->>SW: B07 claim
    SW-->>H: 冻结任务参数与安装 pin
    H->>B: B08 原 Controller 创建目标
    B-->>H: tab/document 身份
    H->>B: B09 独立 Task 填入并读回
    alt 明确 send:true 且获准
      H->>B: 单次发送并等待完整回复
    else 只准备草稿
      B-->>H: 草稿结果
    end
    B-->>H: 原脚本结果
    H->>SW: B10 原结果结算
    SW->>L: 同身份核验与记账
    opt 合同允许且已获准回填
      SW->>A: B11 原文档定向交付
    end
```

时序图是基于关键源码的阅读视图，不是原生 trace。Result 由原 Controller/Authority 持久化，settle 读取和核验，并非另建 Web Flow 结果库。

## 3. 一次任务的事件记录（用户认可的表达方式）

### 3.1 真实失败案例：0.2.3 官网 B 标签消失

见[原执行计划 R1.1「当前目标与关键 UI 条件」](../execution-plan.zh-CN.md)中 2026-12-01 eGo 测试。此处是记录摘录，不是新运行，不混用前一轮 0.2.2 的段落失败。

| 时间/顺序 | 步骤 | 事件 | 已知事实 |
|---|---|---|---|
| 09:09:46.369Z | B01 | 用户发送 | 原 A 单次提交（该新请求） |
| 其后 | B02–B04 | GPT 回复完成、识别并提交候选 | 原请求随后落盘；各阶段独立时间和回执未在本摘录取得 |
| 09:09:54.818Z | B05 | 请求持久化 | 唯一原请求可读；批准前零 Run、零 B |
| 09:13:17.385Z | B06 | 用户可信点击批准 | 原生按钮点击一次 |
| 09:13:18.410Z | B06 | 账本批准 | 原批准记录 |
| 其后 | B07–B08 | 原 Run、独立 B | 已取得目标标签和文档身份 |
| 其后 | B09 | 读取空编辑器 | 历史报告已观察 |
| 其后 | B09 | fill 失败 | No tab with id / E_EFFECT_UNKNOWN，零 Send 命令 |
| 其后 | B10 | 原运行释放 | 原结果/执行效果未知，不能标记 verified |
| 其后 | B11 | 原 A 检查 | 草稿为空、零新增回填 |

原 requestId `9631f561-bb94-43a6-bdfe-b2e090fa61b4` → runId `8a1ed67c-7d35-4fe6-9be6-e86e944a056e` → resultId `1d84c472-44f4-4530-b199-a5b9e414e6ac`；上述执行计划记有原本机 journal 和 snapshot 路径，本次未重新读取本机文件。缺失时间不虚构。缺少关闭来源证明；不能因为记录 released 就推断提前回收，也不能用零 Send 命令推断 fill 一定无副作用。原 UNKNOWN 禁止重放。

另一轮 0.2.2 的真实段落失败（E_ACTION_STATE_NOT_REACHED）见[独立原始回执](../../evidence/default-ready-official-preflight-20261201-01a23050.json)，不与本次 NoTab 合并为同一 trace。离线 0.2.3 回环夹具曾完整通过，官网 send:true 仍待真实验收。

### 3.2 事件与代码事实的映射

复用[原事件字典和 trace 合同](CORE-RUNTIME-DESIGN.zh-CN.md)，以下业务事件中文名称不新立协议。

| 步骤 | 需要回答的事件 | 当前实际证据/来源 |
|---|---|---|
| B01–B03 | 提交见证、完整回复、协议匹配/拒绝 | bridge-page.js 报告 witness/reply/protocol，属于页面观察 |
| B04 | 消息派发、后台收到、ACK 结果 | 页面 reportDiagnostic 与 background-adapter 的 receive 观察；三者不可合并 |
| B05–B06 | 原请求保存、待批准、批准 | 原 Ledger 为权威，diagnosticLink 关联 round/attempt/candidateAlias；局部观察不能替代持久记录 |
| B07–B08 | 领取、Run 创建、标签创建/绑定 | 原 Run/Command Journal；需要映射准确原证据与生命周期 |
| B09 | 动作准备、派发、原生回执、效果确认 | 原 Controller 的 nativeReceipts、Command Journal；缺回执不等于无效果 |
| B10 | 结果存在、持久、独立验证、资源释放 | 原 runs/results、retirementState 与可信结果读取 |
| B11 | 交付无需/已准备/已确认/未知 | 原 Ledger 交付状态及精确 A 回执 |

当前 [chatgpt-trigger-diagnostics.js](../../trusted/chatgpt-trigger-diagnostics.js) 的 `createChatGPTTriggerObservations` 使用 Worker 内存 Map，每文档最多50条、24小时过滤，tab 移除时 dropTab。它结合原持久请求和 Run/Result 可信只读核验，**不等于已实现完整持久 Trace**。需要继续验证 Worker 休眠/重启、诊断丢失标记、心跳成本及关闭标签后的可追溯性。不得新建业务账本或把诊断变成执行前置条件。

## 4. 数据与状态所有权

| 数据 | 权威写入/来源 | 谁消费 | 存储与边界 |
|---|---|---|---|
| GPT 回复/提交见证 | 当前 A 页及固定观察器 | 原协议解析和后台重查 | 网页、当前文档观察；历史 DOM 不是授权 |
| 候选、原请求、批准与交付 | 原 Trigger Ledger | SW、后台领取、原 UI/诊断 | `chrome.storage.local`（原 CHATGPT_BRIDGE_LEDGER_KEY 等）；撤权相关 session 围栏复用 |
| Task 安装/版本 | 原 Task Service / Authority | 原领取、Controller、结果核验 | 原 Foundation frameworkKV；版本/哈希/安装代次精确校验 |
| Run / 原生动作 | 原 Controller / Authority | 原 RunHost、结果读取、诊断 | 原 runs、Command Journal；未知不重放 |
| 执行结果 | 原 Controller / Authority | settle、合法结果消费方 | 原 results；独立核验身份和读取权限 |
| 诊断事件 | 原页面及可信后台观察 | 只读诊断投影 | 当前部分内存 + 原权威记录投影；持久事件设计见原合同，尚未完整落地 |

## 5. 安装启动与实际业务不是同一条串行链

```mermaid
flowchart TD
    I["安装/升级 GrayDove"] --> R["原随包目录与安装器：注册 Web Flow"]
    W["Service Worker 启动/唤醒"] --> F["原 Foundation 与任务目录准备"]
    P["进入 ChatGPT 页面"] --> O["固定脚本与 Observer 准备"]
    R --> G["适用能力的真实就绪门禁"]
    F --> G
    O --> G
    G --> T["有新用户任务时进入 B01–B11"]
    UI["打开侧栏"] --> V["查看状态、任务审阅与可信批准"]
    V -. "必要授权" .-> T
```

实际入口：[default-preinstall.js](../../../../src/sidebar-tools/default-preinstall.js)（原核心预装事务）、[sw.js](../../../../src/sw.js)（后台接线）、[tasks/service.js](../../../../src/platform/tasks/service.js)（任务供应）、[chatgpt-fixed-bridge.js](../../../../src/entrypoints/chatgpt-fixed-bridge.js)（网页运行入口）、[core-runtime-health.js](../../trusted/core-runtime-health.js)（真实健康投影）。正常休眠不是失败；缺少适用 Task 安装/授权不能虚报 READY。

## 6. 模块耦合审计：用修改场景检验

| 用户要修改什么 | 理想范围 | 当前可确认的依赖 / 待验证影响 |
|---|---|---|
| 百度网页结构改变 | 百度业务 owner | 独立源码存在；新版本需原发行/注册 pin、受影响测试与显式升级合同，不能直接改旧包 |
| Google 结果提取变化 | Google 业务 owner | 独立脚本存在；同上，不需要为网站变化重写公共 Controller |
| ChatGPT B composer 变化 | ChatGPT Task；确有共性缺口才改 Locator | 历史0.2.3段落修复涉及公共 Locator，需兼容其他 Task；源码独立不等于无共享依赖 |
| 新增 Bing 任务 | 新 Task + 必要可信注册 | 当前 webflow-v2-entry.js 是固定入口 allowlist；并非任意脚本动态发现，需审计真实目录/准入/消费者，不能宣称新增一个文件即可 |
| 改 GPT 任务格式 | 原解析器及生产/消费适配器 | V2 解析与固定版本/模式校验需分别检查，旧协议不应退化 |
| 改 UI | 原展示 owner | 可信批准仍复用原 Host；诊断组件的恢复/批准回调需验证不绕过原入口 |
| 诊断失败 | 原观察/投影 | 理想上不阻断业务；当前 ingress 直接组合诊断适配器，需核查异常传播与隔离，不凭 import 判定缺陷 |
| B 意外消失 | 原 Controller 生命周期与证据 | 已有创建和 remove-dispatched 日志、目标失效围栏；先取证，不新增第二套资源管理 |

这不是全仓 import/caller 图，也没有证明实际修改闭包。下一轮对每项追查真实依赖、必要/非必要关系、影响测试、独立升级条件。现有 [三层归属合同](../../README.md#架构硬约束webflow-只编排固定任务跨对话接续必须遵守) 和 [跨扩展 Task 消费合同](../../../../docs/architecture/installed-controller-tasks-and-workflow-consumers.zh-CN.md) 保持权威。禁止仅为解耦外观增加新接口、总线、数据库、执行器。

## 7. 独立测试地图与下一轮工作

已有测试入口按业务导航复用；以下是候选入口，不表示本轮执行或断言覆盖全部行为。

| 步骤 | 现有测试定位 | 重点断言/待核对 |
|---|---|---|
| B01–B03 | [listener-events.test.mjs](../../tests/listener-events.test.mjs)、[task-intent-v2.test.mjs](../../tests/task-intent-v2.test.mjs)、[diagnostic-reply-reader.test.mjs](../../tests/diagnostic-reply-reader.test.mjs) | 历史/未完成不执行、协议拒绝、原轮身份 |
| B04–B07 | [chatgpt-background-ingress.test.mjs](../../tests/chatgpt-background-ingress.test.mjs)、[background-task-verification.test.mjs](../../tests/background-task-verification.test.mjs) | 持久ACK、可信安装/批准、重复与撤权 |
| B08–B09 | [paragraph-composer.test.mjs](../../../../task-packs/chatgpt.conversation.create/tests/paragraph-composer.test.mjs)、[independent-task-pack-identity.test.mjs](../../../../tests/environment/independent-task-pack-identity.test.mjs) | 版本字节、精确段落、已有草稿、单次发送；B 标签移除因果仍需查原 Controller 测试 |
| B10–B11 | [chatgpt-create-result.test.mjs](../../tests/chatgpt-create-result.test.mjs)、[r12-explicit-return-policy.test.mjs](../../tests/r12-explicit-return-policy.test.mjs) | 原 Result 身份与内容、交付模式、UNKNOWN |
| 跨步骤事件 | [trigger-diagnostics.test.mjs](../../tests/trigger-diagnostics.test.mjs)、[diagnostic-ledger.test.mjs](../../tests/diagnostic-ledger.test.mjs) | 观察与权威分离、关联及拒绝；持久完整 trace 待验证 |

详细测试门禁继续由[原验收矩阵](ACCEPTANCE-MATRIX.zh-CN.md)维护。

    Web Flow 真实业务与源码架构审计
    ├─ 1. 恢复当前源码、原业务目标及有效证据
    ├─ 2. 三个实际业务的完整链
    │  ├─ 百度：指令、搜索、结果及适用交付
    │  ├─ Google：共性、专有行为、适用交付
    │  └─ ChatGPT：A → B → 结果/适用 A 交付
    ├─ 3. 补全 B01–B11 实际调用
    │  ├─ 每步具体函数、上下文与输入输出
    │  └─ 授权、异步、状态与存储所有权
    ├─ 4. 事件映射与 B 标签消失因果链
    │  ├─ 原观察、账本、Run、Command Journal、Result
    │  └─ 已实现、可投影、未实现、无需增加的事件
    ├─ 5. 修改场景与耦合度
    │  ├─ 实际 import/caller 与影响闭包
    │  └─ 必要依赖、独立升级、过度设计反例
    ├─ 6. 独立测试与设计复审
    │  ├─ 原矩阵与定向测试逐项关联
    │  └─ 剩余 P0、反方否决、可复核评分
    └─ 7. 原执行计划登记最小实施合同
       └─ 经审查后进入本地 Codex；不自动重做 F1–F5

## 8. 评分与边界

历史 R1.1 事件专项桌面评审95.8分不能直接继承为当前全链方案分。通用方法桌面估分96.4，详见[通用方法](../../../../docs/architecture/business-source-architecture-method.zh-CN.md)。

本工程地图的**首读与交接质量**桌面估分：业务可理解性98、执行链完整性95、源码可追溯性95、模块拆分96、修改范围预测92、数据/所有权95、事件与定位95、安全/生命周期96、独立测试92、维护实施97；算术平均95.1。扣分项是三业务实际交付差异未完整追踪、B06/B07/B10 中间函数与事务映射尚未穷尽、依赖闭包/测试断言未全查。该分数只评价本文作为人类导航入口的设计，非独立专家签署。**完整架构审计仍未关闭关键缺口，不通过95门禁；产品 NOT_ACCEPTED / NOT_SCORED。** 不以本文件替代真实源码、原执行卡或本地验收。

本次仅文档保存、源码关键点核对和评审，没有生产代码、正式包、权限、测试及运行状态改动。后续更新链接和证据时维护原业务步骤编号，不复制完整事件 Schema、安装合同或其他项目文档。
