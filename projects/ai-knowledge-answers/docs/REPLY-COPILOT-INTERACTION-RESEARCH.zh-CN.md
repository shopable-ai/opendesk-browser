# AI 客服回复副驾驶：产品交互研究与设计决策

> 研究记录：2026-11-30
> 适用范围：GrayDove / OpenDesk Browser 的 AI 客服（AI 知识问答）产品研究，以及关联 Desktop AI Customer Support 的跨应用侧栏交互参考。
> 状态：研究与设计建议；不是已批准实现合同，不代表源码已修改、功能已实现或真机已验收。
> 本文只保存与本产品交互设计直接相关的结论。商业收入、产品族数据、完整竞品矩阵与许可证审计继续以跨产品研究主文档为准。

## 1. 本次研究结论

### 1.1 产品类型必须区分

本研究讨论的是 Agent Assist / Reply Copilot（人工客服辅助回复），不是 Autonomous Bot / Auto Reply（自动回复机器人）。

- 人工辅助：AI 理解上下文、检索知识、生成建议；客服核对、编辑、决定是否采纳，最终由人工发送。
- 自动回复：系统根据策略直接向客户发送消息，必须另有明确授权、发送门禁、回执与停止机制。
- 自动化接待与人工辅助可以共存，但不得共用一个含混的“AI 回复”状态，也不得把“生成成功”“复制成功”“填入成功”描述成“已发送”。

### 1.2 适用于跨应用侧栏的首期交互建议

针对约 380px 标准宽度、320px 窄窗口、侧栏与外部聊天软件并行的桌面助手，建议验证 C：候选建议区 + 唯一共享草稿编辑区：

1. AI 候选区负责阅读、选择与查看知识依据。
2. 共享草稿区是唯一正式可编辑文本。
3. 采用候选只更新内部草稿，不等于填入外部输入框。
4. AI 改写以当前草稿为输入；接受新版本后替换当前草稿，并可撤销。
5. 填入外部聊天框是独立动作；人工在原聊天软件检查并发送。
6. 无法确认外部输入框已有内容时，不得宣称已检测；不得静默覆盖。

推荐首屏只突出一条最佳建议，其余候选折叠；知识依据默认收起；草稿区始终可编辑，不另设全局“编辑模式”。

**重要适用边界：** 这是对跨应用 Desktop Copilot 的设计建议，不自动改变 Browser projects/ai-knowledge-answers/ 当前已批准的 R1.1 范围。Browser 当前首条闭环仍是“手动问答 → 知识依据 → 审核/编辑 → 复制回复”，复制不等于填入或发送；不应因本研究新增第二个编辑器、主 Tab、跨站 DOM 注入或运行时权限。

## 2. 成熟商业产品：可验证的交互模式

以下是 2026-11-20 查阅的官方资料快照。商业产品会持续更新，实施前应重新核对当前功能、套餐、地区和停用公告。本轮未复制官方截图或产品素材。

| 产品 / 功能 | 官方资料 | 已查到的交互模式 | 对本产品的启示 / 限制 |
|---|---|---|---|
| Intercom Copilot | [How to use Copilot](https://www.intercom.com/help/en/articles/8587194-how-to-use-copilot)、[Copilot explained](https://www.intercom.com/help/en/articles/9121374-copilot-explained)、[usage](https://www.intercom.com/help/en/articles/9121384-copilot-included-and-unlimited-usage) | 独立 Copilot 辅助区生成回答，显示知识来源；可将建议加入正式 Composer，再由客服编辑和发送。部分流程支持插入前调整语气、长度等。 | 强有力地支持“AI 建议区与正式草稿区分离”。它是完整客服工作台，不能直接复制其布局到 320px 跨应用侧栏。套餐限制须按当前官方页面复核。 |
| Zendesk Agent Copilot / Suggested first replies | [About agent copilot](https://support.zendesk.com/hc/en-us/articles/7908817636378-About-agent-copilot)、[Suggested first replies](https://support.zendesk.com/hc/en-us/articles/8037936748570-Turning-on-suggested-first-replies) | 建议可在正式 Composer 中接受或拒绝；文档描述 Tab 接受、Escape 拒绝，以及来源提示。Auto Assist 是更广泛的建议/操作流程，不等于人工回复建议。 | 键盘接受/拒绝和 Composer 内继续编辑值得借鉴。2026-11-20 资料快照记录该功能计划于 2027-01-19 停用；上线前必须重新核对生命周期。 |
| Freshdesk Freddy AI Reply Suggester | [Reply Suggester](https://support.freshdesk.com/support/solutions/articles/50000010698-freddy-ai-s-reply-suggester-boost-agent-efficiency) | 文档描述在回复编辑器中以 Ghost Text 呈现建议，客服可接受或继续编辑；相关知识文章可作为依据。 | Ghost Text 适合原生拥有 Composer 的工作台；跨应用侧栏不拥有外部编辑器，不能假定可用。已有草稿被新建议替换的行为尤其需要防止静默覆盖。 |
| Freshservice Freddy AI Copilot | [Generate reply suggestions](https://support.freshservice.com/support/solutions/articles/50000014404-generate-reply-suggestions-for-tickets-with-copilot-agent) | 文档描述生成回复、Refine / Edit with Copilot、再将结果加入正式回复编辑器。 | 借鉴“生成 → 改写 → 插入 → 人工发送”的阶段划分，不照搬大型工作台的多面板。 |

### 2.1 可归纳的共同模式

- AI 建议与最终发送内容不是同一对象。
- 正式 Composer 是最终文本的唯一真相来源。
- AI 建议应能被拒绝、重新生成或插入，不应直接等同发送。
- 知识来源应能追溯到具体文章/片段，而不只是“知识库已使用”。
- 自动化助手、AI 草稿建议和人工回复需要明确区分。

## 3. GitHub 开源项目：源码核验记录

本节只陈述本轮实际检查过的文件。文件路径可直接点击查看；固定 commit 链接用于尽可能稳定地定位代码。源码存在不代表该项目的所有功能均已完整验收。

| 项目 | 类型 / 许可证 | 本轮核验文件与事实 | 可借鉴点 |
|---|---|---|---|
| [Chatwoot](https://github.com/chatwoot/chatwoot) | 完整客服工作台；仓库根 LICENSE 说明 enterprise/ 另有许可，其他适用部分为 MIT，第三方依赖保留原许可 | [ReplyBox.vue](https://github.com/chatwoot/chatwoot/blob/ba21f0a564639d5a3c41f9f22ed12aa77666a441/app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue)、[Editor.vue](https://github.com/chatwoot/chatwoot/blob/ba21f0a564639d5a3c41f9f22ed12aa77666a441/app/javascript/dashboard/components/widgets/WootWriter/Editor.vue)、[useCopilotReply.js](https://github.com/chatwoot/chatwoot/blob/ba21f0a564639d5a3c41f9f22ed12aa77666a441/app/javascript/dashboard/composables/useCopilotReply.js)、[CopilotAssistantMessage.vue](https://github.com/chatwoot/chatwoot/blob/ba21f0a564639d5a3c41f9f22ed12aa77666a441/app/javascript/dashboard/components-next/copilot/CopilotAssistantMessage.vue)。可见 Copilot 状态与正式 ReplyBox/Editor 分离，使用建议经编辑器插入；测试覆盖会话草稿隔离、AI 草稿与现有回复插入冲突。 | 单一正式编辑器、会话级草稿隔离、AI 状态独立管理、富文本插入路径。 |
| [Konversio](https://github.com/konversio-org/konversio) | 基于 Chatwoot 的客服产品分支 / AI 增强；根 LICENSE 为 MIT | [CopilotAssistantMessage.vue](https://github.com/konversio-org/konversio/blob/9a84857a494a6fae3c35cc4cb2e6afe525ed56dd/app/javascript/dashboard/components-next/copilot/CopilotAssistantMessage.vue)、[CopilotDrawer.vue](https://github.com/konversio-org/konversio/blob/9a84857a494a6fae3c35cc4cb2e6afe525ed56dd/app/javascript/dashboard/components-next/pilot/copilot/CopilotDrawer.vue)、[pilot.json](https://github.com/konversio-org/konversio/blob/9a84857a494a6fae3c35cc4cb2e6afe525ed56dd/app/javascript/dashboard/i18n/locale/en/pilot.json)。源码显示有效的最后一条回复建议有 Use 操作；按渠道写入富文本/普通编辑器；Copilot 可绑定会话，切换会话时重置对应线程；文案区分 Suggest a reply / Insert into reply。 | AI 对话与客户会话绑定；建议“使用”动作不等于发送；按渠道区分编辑器插入方式。它与 Chatwoot 有上游关系，不应当作完全独立的第二套产品证据。 |
| [FusterAI](https://github.com/aiandautomations/fusterai) | AI 原生客服工作台；根 LICENSE 为 MIT | [getting-started.md](https://github.com/aiandautomations/fusterai/blob/2b46666b692e9a7d8ad7aa934fad0d8711689f32/docs/getting-started.md)、[ai-setup.md](https://github.com/aiandautomations/fusterai/blob/2b46666b692e9a7d8ad7aa934fad0d8711689f32/docs/ai-setup.md)、[GenerateReplySuggestionJob.php](https://github.com/aiandautomations/fusterai/blob/2b46666b692e9a7d8ad7aa934fad0d8711689f32/app/Domains/AI/Jobs/GenerateReplySuggestionJob.php)。文档描述三栏工作台、AI Assist、Tiptap Reply Editor、Use Draft；后台任务生成并保存建议，再广播就绪/失败事件。文档描述 RAG，但本轮没有核验到每条建议都向 UI 暴露可点击的具体来源引用。 | AI Assist 与 Reply Editor 分区；后台生成、失败状态与异步通知；人工编辑后再发送。 |
| [SupportLoop](https://github.com/acrosbie/supportloop) | AI 客服参考实现；根 LICENSE 为 MIT | [README / architecture](https://github.com/acrosbie/supportloop/blob/main/README.md)。文档说明 grounded draft、来源引用、可信度 guardrail、人工编辑和发送；lib/guardrail.ts、lib/data.ts 等路径作为后续深读入口。本轮实际读取 README 与 LICENSE，未逐文件审计全部实现。 | 将回答、引用、可信判断、升级人工作为不同信息；不要把 RAG 命中本身视为回答正确。 |

### 3.1 不应误读的源码结论

- Chatwoot / Konversio 的 Copilot 是完整客服工作台内的功能，不等于外部应用侧栏。
- FusterAI 文档中出现 RAG，不足以证明每条回答的引用 UI 完整。
- SupportLoop README 中的架构描述不是本轮逐行审计结果。
- 本轮未把第三方代码复制到 OpenDesk；这里只保存链接、路径、许可证边界与设计结论。
- 许可证是仓库层面的初步核对，不替代依赖清单、商标、第三方资产与具体文件许可审计。

## 4. 三种编辑模式比较

| 维度 | A：填入外部聊天框后编辑 | B：推荐卡片就地编辑 | C：共享草稿编辑区 |
|---|---|---|---|
| 主流程 | 选建议 → 填入 → 在原软件编辑 | 选卡片 → 卡片内编辑 | 选建议 → 更新共享草稿 → 编辑 → 填入 |
| 侧栏自身复杂度 | 最低 | 中 | 中 |
| 320px 适配 | 较好，但依赖外部软件 | 较差，卡片高度膨胀 | 可控，需折叠候选 |
| 长文本编辑 | 取决于目标软件 | 卡片内部空间受限 | 单一编辑器，较好 |
| 重复正文 | 少 | 容易出现卡片原文与输入框重复 | 需收起候选正文，只保留草稿正文 |
| 多建议切换 | 可能反复写入外部输入框 | 多卡片各自编辑状态难管理 | 一个草稿对象切换来源，规则明确 |
| 未保存修改保护 | 需检测外部草稿 | 每张卡片均需保存状态 | 统一草稿版本与 dirty 状态 |
| AI 改写 | 需要读取/写回外部文本 | 在卡片里增加复杂操作 | 针对当前草稿生成候选版本 |
| 主要风险 | 外部输入框识别与覆盖 | 重复内容和状态爆炸 | 需要明确候选替换、草稿版本和外部填入边界 |

### 4.1 推荐结论

跨应用侧栏首期建议以 C 为设计验证方案，但不把“多条候选”作为强制需求：

- 首屏展示一条最佳回复。
- 其他建议折叠，可选展示 0–2 条。
- 选用建议后，候选区收缩为来源/选中状态；完整正文只在草稿编辑器中显示。
- 草稿编辑器始终可编辑，不需要“编辑模式”及“完成”按钮。
- AI 改写作用于当前草稿；新版本需由人工接受，并可撤销。
- “采用建议”“填入聊天框”“发送”是三个不同动作。
- 填入失败时保留草稿并提供复制/重试；不显示虚假的成功状态。

方案 A 可以作为最简 fallback，尤其是外部软件输入框无法读取或可靠填入时。方案 B 不建议作为首期主模式；除非只有单条短回复且就地编辑明显减少操作。

## 5. 推荐信息架构与文案

### 5.1 380px / 320px 共用信息结构

1. 顶部：当前目标应用/会话识别状态；只显示有价值的连接异常。
2. AI 建议区：一条推荐回复；其他建议折叠。
3. 知识依据：默认收起；展开后显示来源名称、实际引用片段、适用条件、冲突/过期提示。
4. 回复草稿区：唯一完整正文编辑器，始终可编辑。
5. 操作区：AI 改写、复制、主按钮“填入聊天草稿”。

320px 下不采用 380px 等比例缩小：候选默认折叠、依据默认收起、单列编辑、按钮可换行；编辑区滚动和底部吸附不得遮挡输入法、光标或最后一行文本。

### 5.2 动作命名与语义

| 文案 | 语义 | 状态影响 |
|---|---|---|
| 展开全文 / 收起 | 阅读 AI 候选 | 不修改草稿 |
| 查看依据 | 展示此次实际使用的知识来源 | 不修改草稿 |
| 采用此建议 | 将候选内容写入内部草稿 | 更新草稿版本 |
| AI 改写 | 根据当前草稿生成新版本 | 生成候选版本；接受后更新草稿 |
| 撤销 | 恢复改写或编辑前版本 | 恢复旧版本 |
| 复制 | 复制内部草稿 | 不代表填入或发送 |
| 填入聊天草稿 | 写入外部聊天输入框 | 记录本次填入结果，不发送 |
| 发送 | 外部聊天软件中的人工发送 | 不由助手侧栏代替 |

删除全局“编辑”、卡片内重复“完成”、底部第二个“完成”等冗余操作。

### 5.3 必须覆盖的状态

- 默认：建议生成中、生成成功、无依据/无匹配、生成失败。
- 选中：明确当前选用哪条建议。
- 编辑：草稿自动保存，显示人工修改状态；不再显示重复正文。
- AI 改写：生成中、可接受、已接受、失败、可撤销。
- 已填入：明确“已填入输入框”，不得显示“已发送”。
- 外部已有草稿：确认替换前展示风险；不能检测时明确说明未知。
- 外部目标变化：客户/会话切换后旧填入目标失效，禁止将旧稿写入新客户。
- 失败/未知：草稿保留；结果未知时不盲目重试可能造成重复写入。

## 6. 草稿、来源和外部填入安全规则

建议将以下规则作为后续实现合同候选，需由实际宿主能力与产品 owner 审核：

1. 单一草稿真相源：同一会话只有一个当前草稿编辑器；候选建议是来源版本，不是第二份正式草稿。
2. 草稿绑定会话：至少绑定应用/站点、会话标识、客户身份（若可靠可得）、当前消息或上下文版本。
3. 版本保护：保存 draft_revision、来源 suggestion_id、是否人工修改、最后一次改写版本；迟到 AI 响应不能覆盖更新的人工稿。
4. 切换建议：草稿未修改时允许直接替换；已修改时先提供“保留当前修改 / 替换为新建议”，不静默丢失。
5. 依据可追溯：只展示本次回答实际使用的来源及引用片段；检索候选与已引用来源必须区分；来源缺失、冲突或过期应阻断或降低采纳资格。
6. 填入前检查：重新核对目标应用、当前会话、输入框身份与可用性；如果无法读取输入框内容，不得假称“没有草稿”。
7. 外部草稿保护：已有非空草稿时默认取消或让用户明确选择替换；不默认追加，避免重复正文。
8. 填入后核对：能读回时比较填入文本与预期文本；不能读回时只报告“已执行填入动作/结果无法确认”，不得伪报成功。
9. 不发送：除非另有独立授权、独立设计和专门验收，侧栏不触发外部发送按钮。
10. 数据最小化：客户原文、真实账号、订单、联系方式和会话草稿不写入本研究文档、Git 仓库或公开测试夹具；测试使用明确标注的合成数据。

## 7. 研究结论如何映射到现有 OpenDesk 项目

| 项目 / 目录 | 本次研究的适用范围 | 不应做的事 |
|---|---|---|
| Browser projects/ai-knowledge-answers/ | 现有“手动问答 → 知识依据 → 审核/编辑 → 复制回复”需求；借鉴单一草稿、来源核对、人工采纳和状态保护 | 不直接把 Desktop 跨应用 C 方案变成新的 Browser 主流程；不增加第二编辑器、主 Tab、跨站注入或未审权限 |
| Desktop examples/ai-customer-support/（仓库 shopable-ai/opendesk） | 380px/320px 跨应用侧栏的候选建议、共享草稿、AI 改写、外部填入与人工发送边界 | 不复制 Browser 的 Host、Tool、存储或权限实现；不重复建立第二套业务 owner |
| 公共 Browser 框架 | 仅当具体项目证明需要时，研究现有剪贴板、页面定位、可信输入、权限、回执能力 | 不因设计稿直接增加公共 API 或扩大所有网站权限 |

现有项目是不同 owner：Browser AI Knowledge Answers 是 Side Panel Tool；Desktop AI Customer Support 是原生桌面产品。UI 模式可以比较，运行时、数据存储、权限与发送链路不能直接混用。

## 8. 下一步验证计划

本研究不直接触发实现。推荐按以下顺序：

1. 确认目标产品 owner：明确当前要改的是 Desktop examples/ai-customer-support/ 还是 Browser projects/ai-knowledge-answers/。若目标是本轮 380px 跨应用侧栏，优先在 Desktop 原项目内验证。
2. 制作可操作原型：A/C 两种模式至少各一版；B 作为对照，不需要先实现完整业务后端。
3. 真实任务测试：短回复、长回复、需要知识依据、客户已有草稿、连续切换建议、切换客户、AI 改写、填入失败。
4. 尺寸测试：320px 与 380px；长文本、输入法、键盘焦点、滚动、底部操作区。
5. 外部应用能力测试：逐一验证输入框识别、读取、填入、读回、富文本、会话切换与已有草稿保护。按每个目标应用记录支持矩阵，不宣称“全平台通用”。
6. 安全与可靠性：连续点击、异步迟到、目标失效、撤权、未知回执、错误输入框、重复填入、外部已有草稿。
7. 独立评审：产品、客服运营、交互、扩展架构、桌面自动化、安全、测试等角色分别给出证据和评分；没有真实用户测试和独立审查时，综合评分标记 NOT_SCORED。

建议验收指标：从客户消息到可编辑草稿的时间、候选采纳率、草稿人工修改率、填入成功率、覆盖/串会话次数、重复文本次数、发送误触次数。不要以界面看起来简洁或自评 95 分替代真实测试。

## 9. 来源与核验边界

- 商业产品官方文档：本轮保存的是 2026-11-20 的查阅快照，功能、套餐、停用时间需在实施前重新访问官方页面。
- GitHub：Chatwoot、Konversio、FusterAI 的上述文件已读取源码；SupportLoop 仅核验 README 与 LICENSE，不把 README 描述当作逐文件源码审计。
- 许可证：Chatwoot 根 LICENSE 明确 enterprise/ 目录及第三方组件的特殊边界；Konversio、FusterAI、SupportLoop 根 LICENSE 为 MIT；实际复用仍须审查依赖和资产许可。
- 维护状态：本轮只确认相关仓库可访问、默认分支及所查文件；没有执行全量 commit 活跃度、release、issue 响应或安全维护审计，不对“活跃维护”作强结论。
- 本文无第三方源码复制、无外部截图素材入库、无产品代码修改、无真实客服数据。

## 10. 相关项目文档

- [AI 客服项目 README](../README.zh-CN.md)
- [产品需求与研发接续 R1](../REQUIREMENTS.zh-CN.md)
- [产品、商业案例与开源参考](PRODUCT-REFERENCES.zh-CN.md)
- [跨产品 AI 商业研究主入口](../../../docs/research/ai-business-intelligence/README.md)
- [Desktop AI Customer Support 路线](https://github.com/shopable-ai/opendesk/blob/master/examples/ai-customer-support/PRODUCT-ROADMAP.md)
