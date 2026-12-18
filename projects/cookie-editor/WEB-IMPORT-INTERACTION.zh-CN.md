# 从网页导入本页 Cookie：流程与已批准交互

**已批准方案 B（2026-12-16）：「从此网站导入时免再次确认」默认关闭，按精确 Origin 显式开启。** 关闭时保留 v1 的「确认导入」；开启后，后续真实点击网页「导入本页 Cookie」即可提交，右侧显示执行状态与结果。首次安装、启用和写入授权仍须完成，之后返回原网页重新发起。

本轮方案 B 源码、561/561 定向回归及隔离候选构建已完成；下方两图覆盖 B 的实现路径，默认确认分支沿用 v1。A 与全局默认开启仅作为历史备选，不实施。源码接线和组件回归不代表原生验收通过。范围仅为 `opendesk.cookie-import.v1`，不改变文件／粘贴导入。本轮保留并行任务已获用户批准的 v2 预览入口删除，候选按合并后的共享源码冻结并核对。

原网页结果反馈已于 2026-12-16 在实际 EGO 开发版 `2.0.12` 验收：默认确认及取消、免确认单击、混合跨主机拒绝与恢复、导航移除旧提示。实际 Cookie Editor 为已安装的 `2.0.96`，不把内置包 `2.0.97` 当作已安装版本；66 项结果通路定向回归全部通过。[本轮证据、身份和未覆盖范围](../../artifacts/cookie-editor-page-import/feedback-20261216/evidence-index.zh-CN.md)

## 已批准目标与完成标准

目标是让常用站点在用户明确选择后，一次真实网页点击即可导入，其他站点维持导入前确认。沿用既有右上角设置、可信侧栏、Relay、Host 和 Cookie Driver；不创建新的安装器、权限系统或沙箱特权入口。

完成须同时满足：默认关闭与精确 Origin 隔离；开启只影响未来请求，关闭／撤权／停用使未派发凭据失效；真实网页点击有后台一次性证明，不能伪造侧栏手势；已有 Cookie 跳过，逐条核实，未知结果不重放；侧栏结果、取消／停止、忙碌和恢复路径可见且可操作。源码、定向回归、当前运行身份的真实 UI 证据分别记录。关键 UI 场景及原生证据要求统一维护在[方案 B 验收条件](WEB-IMPORT-ACCEPTANCE.zh-CN.md#已批准方案-b目标与关键-ui-测试条件2026-12-16)。不支持的原生观测保持 `NOT_TESTED`，不以源码或旧候选成绩替代。

[现行接入指南](WEB-IMPORT.zh-CN.md) · [现行验收与开放项](WEB-IMPORT-ACCEPTANCE.zh-CN.md) · [方案 B 当期证据](../../artifacts/cookie-editor-page-import/scheme-b-20261216/evidence-index.zh-CN.md)

## 1. 用户操作流程图

「左侧」是原网页，「右侧」是同一窗口的可信 OpenDesk 侧栏。鼠标点击和可信键盘激活均可发起。接收端可用性是环境分支，不要求网页先调用可选的 discover。图中的预览指 默认确认分支显示的来源 Origin、条数、主机范围和跳过说明，尚不是逐条 Cookie 值预览。

```mermaid
flowchart TD
  Entry["左侧：带标记的顶层网页"] --> Click["左侧真实点击：导入本页 Cookie"]
  Click --> Receiver{"v1 接收端能处理本次点击？"}
  Receiver -->|否| Missing["无应答：可能扩展未安装、未注入或页面不合规<br/>网页需自行提供接入或安装说明"]
  Receiver -->|是| Intake{"按钮合法且 Relay 空闲？"}
  Intake -->|否| IntakeFail["非法入口忽略；有在途请求则 busy<br/>不读取新快照、不提交写入"]
  Intake -->|是| Snapshot["扩展定位 JSON 源<br/>仅对合规的唯一源读取一次原文"]
  Snapshot --> Raw{"源类型正确、原文非空且不超过 8 KiB？"}
  Raw -->|否| Invalid["网页 invalid，尚未发送 open<br/>修正后重新发起，无写入"]
  Raw -->|是| Open{"侧栏打开与路由成功？"}
  Open -->|否| OpenFail["网页 busy / unavailable<br/>不提交写入，处理原因后重新发起"]
  Open -->|是| Opened["网页收到 opened：请在侧栏查看<br/>此时不代表已授权或已写入"]
  Opened --> Draft{"已有草稿、在办确认或操作？"}
  Draft -->|是| Busy["右侧保留原操作，提示先完成或保存<br/>处理完再从网页发起"]
  Draft -->|否| Installed{"Cookie Editor 已安装？"}
  Installed -->|否| Install["右侧引导：到扩展中心安装"]
  Installed -->|是| Enabled{"Cookie Editor 已启用？"}
  Enabled -->|否| Enable["右侧引导：恢复启用"]
  Enabled -->|是| Grant{"具备本次有效写权？<br/>应用授权与 Chrome 权限"}
  Grant -->|否| Authorize["右侧：首次授权或重新授权<br/>本次旧请求不继续写入"]
  Authorize --> Decision{"授权结果"}
  Decision -->|同意| Return["返回原网页，重新真实点击<br/>产生新请求与新快照"]
  Decision -->|取消或失败| NoWrite["结束本次请求：未提交写入"]
  Install --> Return
  Enable --> Return
  Grant -->|是| Valid{"一次性领取成功且整批数据有效？"}
  Valid -->|否| Bad["右侧提示过期、格式或范围错误<br/>修正后重新发起，无写入"]
  Valid -->|是| Mode{"B：网页点击时此精确 Origin<br/>已显式开启且凭据仍有效？"}
  Mode -->|否：默认关闭或已关闭| Preview["右侧：核对来源与条数<br/>默认焦点为取消"]
  Mode -->|是| Direct["免右侧再次确认<br/>后台核验实际快照的一次性凭据"]
  Historical["历史备选 A / 全局默认开启<br/>未实施"]
  Preview --> Choice{"用户选择"}
  Choice -->|取消 / Escape / 等待超时| NoWrite
  Choice -->|真实点击确认导入| Recheck{"提交前复核：权限、原文档、地址<br/>活动标签、原窗口与焦点仍有效？"}
  Direct --> Recheck
  Recheck -->|是| Write["逐条检查冲突、写入并原生核实<br/>已有项跳过，非整批原子事务"]
  Recheck -->|否| Stale["旧请求失效，未提交项停止<br/>失焦、导航、停用或撤权后须重新发起"]
  Preview -->|等待中发生失焦、切页、导航或撤权| Stale
  Write --> Outcome{"执行回执"}
  Write -->|点击停止后续写入、关闭设置<br/>中途失效、停用或撤权| Stop["右侧：已核实数、跳过数、后续已停止<br/>已提交项继续核实，不承诺回滚"]
  Outcome -->|全部完成| Done["原网页提示操作成功，5 秒后关闭<br/>侧栏保留已核实写入与跳过数量"]
  Outcome -->|明确失败，后续停止| Stop
  Outcome -->|某条无法核实或整批回执丢失| Unknown["侧栏与原网页：回执未确认，请核对实际记录<br/>不自动重放，不把未知当成失败重试"]
  Unknown --> Inspect["在 Cookie Editor 核对实际 Cookie<br/>必要时更新 JSON 后，由用户重新发起"]
  Stop --> Inspect
  classDef proposed fill:#fff3dc,stroke:#956000,stroke-dasharray:5 4,color:#282018;
  class Historical proposed;
```

未安装分两层：没有 OpenDesk 接收端时，不会自动产生 `unavailable` 或安装弹窗；OpenDesk 已存在、Cookie Editor 未安装／停用时，仍可能收到 `opened`，再由侧栏提示处理。`busy` 和原始快照校验失败主要在网页反馈；领取后的授权、计划校验与执行结果由侧栏反馈，并将受限结果送到原网页。

失焦指原 Chrome 窗口失去焦点，或切换活动标签、原文档／地址变化；从网页移到同窗侧栏点击确认不属于这种失效。Relay 本身没有通用失焦清理监听，已领取草稿由侧栏与 Host 的焦点／生命周期检查阻断。回到原窗口、恢复授权也不会使旧审批复活。

## 2. 实际执行链路图

Relay 一栏合并固定编译的内容脚本与后台领取路由；Host 一栏是既有 `context-menus` 的可信审批及 Installed Cookie Host / Driver。v1 的运行时发现只返回协议名。

```mermaid
sequenceDiagram
  autonumber
  actor U as 用户
  participant W as 原网页（不可信）
  participant R as 扩展 Relay（内容脚本＋后台路由）
  participant S as 可信侧栏
  participant H as Host（审批＋Cookie Driver）
  participant C as Chrome Cookie Store

  opt 可选的运行时发现
    W->>R: discover.v1 事件
    R-->>W: receiver.v1，仅协议名
    Note over W,R: 不证明工具已安装、启用或具备写权
  end
  opt 用户显式改变当前 Origin 的设置
    U->>S: 可信点击「从此网站导入时免再次确认」
    S->>H: pageImportPolicy，精确 Origin＋安装／授权绑定
    H->>H: 默认缺失即关闭；开启生成新 revision<br/>只影响后续请求，关闭先阻断未派发动作
  end
  U->>W: 真实点击「导入本页 Cookie」
  W->>R: 可信点击到达扩展监听器
  R->>R: 检查顶层、标记、按钮、URL与忙碌状态<br/>通过后只取一次原文，检查字节上限，内存暂存 30 秒
  R->>R: open 消息仅含协议、requestId、expectedUrl<br/>验证 sender 的 tab、document、window
  R->>H: 私有 beginSource，同步捕获原文档／焦点代际<br/>异步核验点击时已存在的写权与站点设置，不等待它才打开侧栏
  R->>S: 打开原窗口侧栏并发布最小路由<br/>requestId、tabId、windowId、documentId、URL 摘要
  par 打开状态回送，与侧栏领取可竞速
    R-->>W: opened，仅表示打开与发布成功
  and 侧栏独立处理已发布的路由
    S->>S: 先检查草稿／在办操作、安装和启用<br/>刷新原页面并验证文档与 URL 摘要
    break 草稿阻塞／未安装／停用／原文档失效
      S-->>U: 提示先处理草稿、安装、启用或重新发起<br/>不领取、不提交写入
    end
    S->>R: claim(requestId, windowId)
    R->>R: 校验可信 SIDE_PANEL 身份、route 及原活动文档<br/>通过后置 taking，向指定 documentId 发 take
    R->>R: take 后销毁原文；成功领取保留仅供显示的路由<br/>前置 claim 校验拒绝不消费请求
    R->>H: 实际 take 原文＋私有 source＋已核验的侧栏身份
    H->>H: 从原文独立派生规范化批次<br/>原 source 已失效则拒绝领取，不能降级确认<br/>原设置 revision 仍有效才保存一次性 claimRef
    R-->>S: 原文＋点击时授权绑定＋可选 claimRef
    Note over R,S: 原文经内容脚本→后台→侧栏两段消息<br/>不是随打开消息或 URL 携带，也不再次从 DOM 读取
  end
  S->>S: 核对当前写权及授权版本、Store、Chrome 权限
  alt 缺权或领取失效（含过期、导航、后台重启）
    S-->>U: 提示具体原因，不提交写入<br/>处理后返回网页重新发起；授权不能续跑旧请求
  else 已领取且有有效写权
    S->>S: planCookiePageImport：1–20 条、8 KiB<br/>本 Origin、host-only；禁指定 Store 或分区<br/>ifAbsent=true，skipConflicts=true
    break 整批格式或范围校验失败
      S-->>U: 提示修正 JSON 后重新发起，无写入
    end
    alt 默认确认：无直写 claimRef（沿用 v1）
      S-->>U: 展示 Origin、条数、主机范围；默认取消
      alt 用户取消或等待期间失效
        U->>S: 取消／Escape，或出现导航、失焦、撤权
        S->>S: 撤销待审阅意图，结束，不签发审批
      else 用户确认
        U->>S: 真实点击「确认导入」
        S->>S: 验证 event.isTrusted 与 userActivation.isActive<br/>复核窗口、文档、授权；import.begin 建立一次导入意图
        Note over S,H: v1 本次写入审批的可信点击来自右侧确认<br/>左侧点击只负责发起和快照；首次授权不是批次审批
      end
    else B：此前已开启且取得 claimRef
      S->>S: 跳过 import.begin 与右侧确认<br/>只携带后台凭据，不伪造 event 或用户手势
      Note over R,H: 信任边界改变：网页点击开始可触发特权写入审批<br/>不能把网页消息、布尔参数或设置本身当作本次可信点击
    end
    opt 仅在右侧确认完成，或 B 已取得一次性凭据后
      S->>H: browser.intent.confirm（准确批次＋文档＋授权绑定＋可选 claimRef）
      H->>H: B 在进入队列前消费 claimRef，核对后台派生的准确批次<br/>校验原侧栏原生 context、安装／实例／权限<br/>原活动文档、窗口焦点、期限；签发精确批次 approvalRef
      H-->>S: approvalRef，一次使用
      S->>H: browser.cookies.setMany（同一批次＋approvalRef）
      H->>H: 消耗并删除审批；核对参数、身份、授权版本<br/>不允许审批重用或刷新旧目标
      loop 按顺序处理每一条，出错或未知即停后续
        H->>H: 复核同 Origin、普通 Store、文档、写权与焦点<br/>B 还须复核原策略 revision；停止后不派发下一行
        H->>C: 查同主机＋名称＋字面路径＋Store＋分区身份
        alt 已有冲突（包括已有 HttpOnly 项）
          C-->>H: 已有记录
          H->>H: 跳过，保留已有项
        else 无冲突且派发前检查仍通过
          H->>C: cookies.set（host-only、未分区）
          C-->>H: 原生写入回执
          H->>C: getAll 精确回读身份、值与属性
          C-->>H: 回读结果
          H->>H: 匹配才计入 verified；无法核实则停止<br/>若文档和权限仍有效，失焦后可核实已提交行，不派发后续行
        end
      end
      alt 侧栏收到结构化回执（含单条无法核实的 stopped 回执）
        H-->>S: verified、逐条 skipped／错误、stopped
        S-->>U: 侧栏保留已核实／跳过／停止回执<br/>完整核实才可报成功
        S->>R: 私有 result：固定 outcome、verified、skipped
        R->>R: 核对领取者和原 tab／document／URL
        R-->>W: 原文档固定提示；导航后的新文档不接收
      else 提交后整批回执未到
        H--xS: 最终消息丢失／超时，不能判断整批结果
        S-->>U: 核对实际记录；不自动重放
      end
    end
  end
  Note over W,C: 网页显示简短状态，侧栏保留核实／跳过数量<br/>批次非原子；查重和 set 是分开的 Chrome 调用
```

默认确认分支的 `import.begin` 在侧栏建立导入意图，不是 Host 写入 RPC。右侧真实点击通过该 gate 后，侧栏用完整批次申请 Host 审批，再用同一批次和 `approvalRef` 提交，所以规范化批次会传到后台两次。审批保存在 `context-menus.js` 的 `browserIntents` 中；不能把 `browser-cookie-host.js` 中另一条 `approve/execute` 接口误当成本流程的签发入口。

原文领取仍限 30 秒。超时后原网页提示结果未知，可信 `pagehide` 清除请求与提示；过期后的迟到 open 回复会被忽略。领取成功后仅延长显示通路，覆盖现有确认与执行等待，不延长任何写入资格。后台在切换活动标签、关闭／脱离／替换 tab、URL 更新和顶层导航事件时退休 locator；后台重启不能仅凭 session route 恢复内存请求。这些情况由侧栏领取失败引导重新发起，不能假定网页必收到 `unavailable`。图中的并行段也表示 take 可能早于网页收到 `opened`，该状态不构成领取的前置条件。

## 3. 为什么默认仍需要右侧确认

v1 的可信侧栏在「确认导入」的真实点击上捕获 `event.isTrusted` 和活跃用户手势，再建立一次性导入意图。左侧真实点击虽由 Relay 检查，在原 v1 中只授予“打开和交付快照”的资格。B 为显式选择的网站增加后台私有一次性凭据，补齐 Host 可消费的批次绑定；未开启网站仍使用右侧确认。直接删除右侧确认会缺少这个准入；伪造 `verifiedGesture=true` 或延长手势有效期不能补上它。

这次确认让用户在写入前看到由扩展生成的来源和条数，并有明确的取消机会。网页控制按钮周围说明和 JSON，可能把导入包装成普通查看动作；即使仅添加新项，也可能新增登录态、偏好或业务开关，并由后续请求使用。已有项不覆盖不能消除新增项的影响。v1 目前只展示摘要，确认本身也不证明每个值安全。

首次授权与后续导入的责任不同：前者允许 Cookie Editor 使用该站点的写入能力，后者批准这一份网页数据。已有全站写权也不表示用户允许所有网页以后点击即写。免确认可以作为明确选择，但须把其后果和范围放在可信设置中。

## 4. 两种提案与默认值对照

| 交互／默认策略 | 首次安装或缺权 | 后续网页真实点击 | 用户可预见的后果与取消 | 关闭／恢复 | 建议 |
| --- | --- | --- | --- | --- | --- |
| **当前 v1：每次确认** | 安装、启用、授权后，回网页重新发起 | 侧栏核对来源与条数，再点确认 | 写入前可取消；已提交后不能承诺回滚 | 当前一直如此，无开关 | 作为默认分支保留 |
| **提案 A：左侧点击直接写，右侧显示结果** | 仍必须补齐权限并重新发起；不能借授权自动续跑 | 已授权站点的一次网页点击可进入写入 | 少一次操作，也失去逐批审阅和提交前取消；误点也可能添加 Cookie | 方案本身无开关，须另有恢复确认入口 | 可实现，但不建议成为所有站点的固定行为 |
| **提案 B，开关全局默认开启** | 授权后下一次网页点击即可写；旧有写权也须考虑迁移后果 | 各已授权站点默认免确认，覆盖面大 | 用户尚未作免确认选择就改变批次审批预期；一次设置影响其他站点 | 全局关闭后恢复确认，需终止未提交的直写请求 | 不推荐；不能用已有全站写权推导默认开启 |
| **提案 B，按 Origin 显式开启，默认关闭** | 首次仍按现有授权与确认；之后可在可信设置单独开启 | 仅精确 Origin 的后续真实点击免确认；其余继续预览 | 常用站点减少一次点击，设置明确解释后果；仍可手动先关闭再发起预览 | 关闭立即恢复后续确认，并撤销尚未派发的免确认准入；不续跑旧请求 | **已批准并实施源码** |

开关位于 Cookie Editor 右上角既有设置入口内，明确显示当前 Origin，例如 `https://example.test:8443`。不新增全局默认开启项，也不把“已有全站写权”当作免确认列表。

| 设置内容 | 已批准文案／行为 |
| --- | --- |
| 开关 | **从此网站导入时免再次确认**（默认关闭） |
| 范围提示 | `仅适用于 https://example.test:8443 发起的本页 Cookie 导入。` |
| 后果说明 | `开启后，点击网页“导入本页 Cookie”即可开始写入，结果在侧栏显示。仍需有效写入权限，已有 Cookie 会跳过。` |
| 数据范围说明 | `此设置按网站来源保存；Cookie 属于主机，可跨端口共享。` |
| 关闭提示 | `已恢复导入前确认。尚未提交的免确认请求已取消；已提交的记录请查看结果。` |
| 执行中状态 | `正在导入…`；受控停止入口用 **停止后续写入**，避免承诺「撤销导入」 |

开启应由可信设置中的真实用户操作完成，只作用于未来的新请求，不提交当前草稿。未具备当前站点写权时，开关不可绕过授权。设置以精确 Origin（scheme、host、port）为键，并绑定当前安装及有效写入授权；撤权、停用或卸载时清除／失效，不在重新授权或重新启用后自动恢复。这样关闭后始终回到当前 v1 的预览确认；重新开启仍需用户在可信设置中明确选择。实现把策略嵌入当前 Cookie 安装授权记录；独立 enableEpoch 防止既有安装器保留授权时复活旧免确认设置。Chrome 原生撤权先阻断在途凭据，再持久删除受影响 Origin 的设置；删除完成前拒绝新准入，恢复权限或后台重启不能自动恢复免确认。撤权先在 session 写入独立记录；若清理中断，Worker 重启会先恢复清理，保守关闭所有 Origin 的免确认设置，普通 Cookie 管理授权保留。清理或记录核实失败时拒绝准入。

受控取消的边界须明确：预览取消与派发前取消为零写入；开始后只能停止尚未派发的行，继续核对已经提交的行，结果显示实际已核实／跳过／停止或未知。不能为“取消”删除新 Cookie 作自动回滚，因为站点可能已使用或修改它。若取消或关闭时无法确认某条是否已派发，按未知处理，先核对，禁止自动重发。

## 5. 直接写入仍须保留的约束

以下约束适用于提案 A 和提案 B，不由开关免除。它们约束当前 B 实现，原生验证状态另行记录。

1. **真实用户发起与一次性准入。** 仅固定 Relay 观察到的合规按钮真实激活可发起；网页不能自报可信。一次点击只读一次 JSON，形成有短期限、可取消且只能消费一次的请求；异步打开侧栏后，不能把旧 `userActivation` 当作仍有效。Relay → Host 私有回调产生一次性凭据，不能复用一个布尔值。凭据绑定本次领取的快照及规范化批次，不把原文或可复用令牌暴露给网页。
2. **同源最小权限。** 目标仍由原网页 Origin 决定，host-only、普通 Store、未分区，网页不可选其他主机、存储区或分区，不申请额外全站写权。Origin 设置不能改变 Cookie 按主机而非端口隔离的事实。
3. **原文档及窗口绑定。** 保留 tabId、windowId、documentId、完整 URL／摘要、活动标签与焦点检查；导航往返、失焦再返回、原文档替换仍使旧请求失效。每次审批、派发及逐行原生边界重查安装、启用、授权版本和 Chrome 权限。
4. **已有 Cookie 不覆盖。** 沿用 `ifAbsent` 与 `skipConflicts`，包括同主机、同名、同路径、同 Store／分区的 HttpOnly 冲突；不能把手动导入的覆盖选项带入网页入口。Chrome 不提供原子 compare-and-set，查重与 set 之间仍有竞态；必须如实保留该限制，不能声称并发下绝对零覆盖。
5. **未知结果不重放。** 保留逐条原生回读，某条未知停止后续；批次消息丢失／超时也不能当作零写入。只在侧栏给出核对入口，网页不接收写入回执或 Cookie 值。重新发起必须由用户在核对后操作，不做静默恢复、后台补写或重试。
6. **已有草稿与停止优先。** 免确认不能跳过草稿／在办确认保护；忙碌就提示用户先处理。关闭开关、停止后续写入、撤权和停用应在现有可信权限链阻断未派发动作；已派发动作不得伪报取消成功。

## 6. 源码定位与验证边界

下列定位实读于 2026-12-16 的 `main` 工作树；包含既有未提交修改，不只代表 HEAD。行号用于本次审阅，后续修改时按函数名重查。

| 事实 | 真实代码定位 |
| --- | --- |
| 网页标记、合规真实点击、一次快照、状态事件与 v1 discover | [onDiscover:64](trusted/page-import-relay.js#L64)、[onClick:68](trusted/page-import-relay.js#L68) |
| 一次性 take、30 秒及导航退休、可信侧栏 claim、打开及绑定路由 | [take:104](trusted/page-import-relay.js#L104)、[生命周期:151](trusted/page-import-relay.js#L151)、[claim:181](trusted/page-import-relay.js#L181)、[createCookiePageImportWorker:133](trusted/page-import-relay.js#L133) |
| 原文档比较、整批校验、同 Origin、ifAbsent 与 skipConflicts | [isCookiePageImportDocument:9](trusted/page-import-plan.js#L9)、[planCookiePageImport:17](trusted/page-import-plan.js#L17) |
| 默认关闭、精确 Origin 与安装／授权绑定的策略 | [cookiePageImportPolicy:6](trusted/page-import-policy.js#L6)、[可信设置与关闭:771](../../src/ui/sidebar-tools.js#L771)、[Host 策略操作:1790](../../src/platform/chrome/context-menus.js#L1790) |
| 点击时捕获授权、原文档代际；实际原文派生一次性凭据；审批前消费 | [beginPageImportSource:882](../../src/platform/chrome/context-menus.js#L882)、[registerPageImportClaim:904](../../src/platform/chrome/context-menus.js#L904)、[consumePageImportClaim:918](../../src/platform/chrome/context-menus.js#L918) |
| 原生撤权持久失效（Chrome host 权限跨端口）、私有接线及导航事件 | [撤权持久删除:684](../../src/platform/chrome/context-menus.js#L684)、[SW](../../src/sw.js#L1)、[可信 Host 入口](../../src/entrypoints/context-menus.js#L1) |
| 草稿保护、安装与授权引导、领取快照及原授权绑定 | [openCookiePageImport:1197](../../src/ui/sidebar-tools.js#L1197)、[claim 与授权:1323](../../src/ui/sidebar-tools.js#L1323) |
| 默认分支的右侧真实点击，B 的 claimRef 分支，以及未知回执 | [apply:1248](../../src/ui/sidebar-tools.js#L1248)、[claimRef 选择:1358](../../src/ui/sidebar-tools.js#L1358)、[requestBrowserClick:1420](../../src/ui/sidebar-tools.js#L1420)、[import.begin:3278](../../src/ui/sidebar-tools.js#L3278) |
| 完整批次先申请审批，再带引用提交；审批消费 | [B 批次准入和申请:3893](../../src/ui/sidebar-tools.js#L3893)、[Host 签发 browserIntents:1948](../../src/platform/chrome/context-menus.js#L1948)、[消费并删除:1234](../../src/platform/chrome/context-menus.js#L1234) |
| 受控停止绕过写队列；文档／权限／焦点／策略代际；逐行派发复查 | [侧栏停止:757](../../src/ui/sidebar-tools.js#L757)、[Host ingress:1600](../../src/platform/chrome/context-menus.js#L1600)、[epoch guard:833](../../src/platform/chrome/context-menus.js#L833)、[beforeNativeSet:1289](../../src/platform/chrome/context-menus.js#L1289) |
| 同身份冲突跳过、逐条结果与出错停批；真实写后回读 | [顺序写入及 stopped:271](../../src/platform/chrome/browser-cookie-host.js#L271)、[ifAbsent 查重:338](../../src/platform/chrome/browser-cookie-host.js#L338)、[Driver 核实:223](../../src/platform/chrome/cookies.js#L223) |
| Chrome 撤权、页面及窗口变化撤销待审阅请求 | [权限变化监听:7196](../../src/ui/sidebar-tools.js#L7196)、[文档变化监听:7223](../../src/ui/sidebar-tools.js#L7223) |

本轮源码、定向回归、隔离构建与受管 UI 探测分别见[方案 B 当期证据](../../artifacts/cookie-editor-page-import/scheme-b-20261216/evidence-index.zh-CN.md)。此前隔离候选的 **437/437**、架构 **CLEAR**、代码暂评 **94/100** 为原证据记录；本轮未重跑，不记作新的原生验收。本轮在指定 Default Profile 的受管 Ego 实测未发现 v1 接收端，运行的扩展仍指向受保护的旧 dist/development，并受原生 Cookie 读回限制，不能用它证明候选写入通过。

方案 B 源码与定向回归已完成，验收条件 B01–B15 已写入同项目验收文档并保持原生 `NOT_TESTED`。当前两轮最终候选原生、11 项 P0、P1 收尾和 ≥95/100 门槛仍开放，尤其是双窗、实际撤权、单条核实失败与整批回执丢失；商店安装与发布继续延期。浏览器验证只允许已运行 Ego lite 的受管 TaskSpace，能力不足如实记录，不启动 CFT、独立 Ego、前台窗口或旧驱动。

**测试 Profile（用户于 2026-12-16 补充）：** 使用 Ego 默认的开发环境 Profile，即用户所指界面第一位。当前受支持的 `profiles()` 实读该项为 `id: "Default"`、`name: "您的 ego"`、`isDefault: true`；测试创建受管 TaskSpace 时显式指定该 Profile。API 列表返回顺序不代表界面位置，不选 API 数组第一项的生产验收 Profile。继续使用本机合成数据，保留该 Profile 的现有 Cookie、配置、扩展及服务；结束只释放本任务资源，不清理或重建常用 Profile。此前其他环境的接收端／读回限制仅是历史观察，使用指定 Profile 开始测试时须重新核查。
