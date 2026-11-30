# AI 客服（AI 知识问答）产品需求与研发接续 R1

任务：OD-AI-KNOWLEDGE-ANSWERS-PRODUCT-EVOLUTION-R1 · 2026-11-30
状态：需求与静态差距审计已归档；真实运行、交互改动、代码实现和独立评审尚未完成。

## 1. 原始产品目标与唯一归属

在客户已有网页客服环境中，利用获准业务知识、上下文及结构化业务资料，完成理解咨询 → 查找依据 → 准备回复 → 客服审核、编辑、采纳 → 按许可在原渠道完成接待。减少查找、切换、重复输入及错误承诺，而非再造一个通用聊天软件。

- Browser 唯一已有业务 owner：本目录，工具 ID `ai-knowledge-answers`，现行配置版本 0.1.7；保留已有知识问答、接待和经批准的本地 fixture 自动固定回复。
- Desktop 是另一个已有 owner：[ai-customer-support 产品路线](https://github.com/shopable-ai/opendesk/blob/5f6eb884931a58d488caa60f5cdf5ae8d81c837f/examples/ai-customer-support/PRODUCT-ROADMAP.md)；桌面原生窗口、商品/客户/图片/订单业务及 CHANNEL-R4 / QUERY-Q1 等已有任务不由 Browser 重写。
- [跨产品商业研究主入口](../../docs/research/ai-business-intelligence/README.md)不是产品，不创建 ai-business-intelligence、AI Reply 或其他同类扩展。原始 CSV/JSON/XLSX 与来源集中保存，产品专属需求、交互和验收归本目录。
- 商业报价、试点、续费属后续验证；当前不以收款、开通支付平台或找到客户为产品研发完成标准。

## 2. 当前差距（静态审计）

Browser main 审计快照 `fa1750700018f4ad0429c19d70ed4a7297ca3271`；Desktop master `5f6eb884931a58d488caa60f5cdf5ae8d81c837f`。SOURCE 表示源码存在，不表示最新已安装运行通过。历史证据见 [README](README.zh-CN.md)。

| 业务操作 | 源码或现有产物 | 当前边界 / 缺口 |
| --- | --- | --- |
| 编辑、导入、查找、启停、删除 FAQ | [模型](src/model.js)、[编辑界面](src/index.html)、[保存流程](src/main.js) | SOURCE：结构为 id/question/aliases/answer/scope/enabled；JSON/CSV 导入预览与确认、导出已存在。整库同时 ≤20 条且规范化 JSON UTF-8 ≤8192 字节，停用与别名也计入；非通用文档知识库。 |
| 输入问题、固定回答、相关候选 | [模型](src/model.js) lookup/retrieve；[可信 Host](trusted/host.js) prepare | SOURCE：精确匹配/别名按 scope 隔离，冲突返回 AMBIGUOUS；非精确最多三条候选；没有依据不应生成事实。 |
| 使用 AI 草稿 | [AI 请求](trusted/ai-request.js)、[工作台](trusted/Workspace.jsx) | SOURCE：原 Provider、知识数据审阅、来源 ID 校验、旧 ETag 与身份/授权保护；数字校验非语义正确证明。当前手动问答结果区只展示回答、来源 ID 和重新查询，未见直接编辑及专用复制采纳按钮；需要真机复现，不能用选中文字当完整采纳体验。 |
| 接待新消息、分题、审核、暂停、回执 | [多意图](trusted/multi-intent.js)、[Runtime](trusted/local-test-runtime.js)、[Adapter](trusted/local-test-adapter.js) | SOURCE＋历史限定 fixture 验收：adapter 固定 http://127.0.0.1:43111/ai-knowledge-chat-demo.html。路由存在汉字 topic gate 与分题预算；非精确纯英文可能 NO_MATCH；未知回执不得重发。不是任意真实网站已接入。 |
| 商品、客户、图片、订单 | [六页预览生成器](preview/build-browser-copilot.mjs) | PREVIEW_ONLY（Browser）；复用 Desktop 六页演示的适配生成器，不代表 Browser 有真实查询、存储、平台授权或写操作。Desktop 已有部分结构化业务代码，真渠道证据另计。 |
| 预览与正式使用 | [同源开发预览](preview/index.html)、[工具配置](tool.config.json)、[App CI](app.ci.json) | 现有知识 UI/模拟 Host + 纯路由预览，与从 Desktop 生成的六页展示分开；后者不替代正式可信 Workspace。README 记载最新 CSS 同源检查失败、当前已安装与真实 Provider 待测；本轮未重跑。 |

## 3. 功能树、业务规则与产品取舍

P0 先让一位网页客服完成高频咨询（手动采纳可独立于渠道）；P1 为后续真实需求触发的业务资料扩展；P2 不作为首版依赖。优先级是研发建议，不是已交付能力或自动排期。

| 业务能力 / 优先级 | 用户操作、规则与完成条件 | 研究参考 / 决策 |
| --- | --- | --- |
| F1.1 知识维护 P0 | 新增、修改、停用、检索、导入/导出；重复 ID、超限及失败不得静默写入，保存后读回；不得为压缩数据删除适用条件。先验证现有功能。 | Chatbase、DocsBot、HelpKit；复用原模型与交互，不先造 RAG。 |
| F1.2 有依据的问答 P0 | 固定、别名、近似、冲突和缺资料状态可解释；核对原依据及限定条件；候选不冒充正确答案，AI 必须审核。 | Jetwriter、eesel；复用原 Provider、Host 与知识模型。 |
| F1.3 回复采纳 P0（首个可验证增量） | 在现有手动问答结果上核对、按需编辑、主动复制，由用户回原客服工具粘贴/发送；复制成功≠已发送，编辑不静默写回知识库。保留原答案、来源、知识版本和问题绑定。 | Jetwriter、快易回、Text Blaze；不新增主菜单或独立客服 App。 |
| F1.4 接待上下文与接管 P0 | 用户主动选择/输入当前问题；已有 fixture 监听、批准、暂停、分题、回执保留。真实平台需目标站、许可、可识别会话/消息与单独验收；没有目标先手动路径。 | Chatwoot、Jev、XY-03；Desktop CHANNEL-R4 由原 owner。 |
| F1.5 版本、风险与质量 P0 | 问题、scope、知识/授权、账号或会话变化后旧可采纳结果失效；保留人工稿但不得无提示执行旧稿。无依据补问/转人工；重复点击、取消、迟到响应、UNKNOWN 不制造成功。 | 复用现有身份、ETag、许可与失效合同。 |
| F2.1 来源治理 / 资料导入 P1 | 先证明 FAQ 无法覆盖目标任务，再评批准文档/网页采集→确认→入库、源版本、冲突与删除；确定是否需知识引擎。 | RAGFlow、Dify、Knowledge Inbox、Web Markdown Clipper；不直接读其他工具私有数据、不把剪藏等于索引。 |
| F2.2 商品与图片 P1 | 同一 SKU 的获准名称、规格、价格、图片来源/时效可核对；不由 AI 猜库存、图片身份，不自动发图。仅有真实数据源和高频场景才扩 Browser。 | XY-02、XY-06、EC-01；先评 Desktop 数据模型，不复制整个工作台。 |
| F2.3 客户、订单、售后与议价 P1 | 来源、账号/店铺/客户匹配，订单只读优先；报价下限、退款条件由确定性规则与人工确认约束，不将模型答复视作订单、改价或退款动作。 | XY-01/02/03/05、EC-01、Gorgias；真实平台授权、数据源、回执另验。 |
| F2.4 智能话术 P1 | 标准话术/变量、检索、选择、人工修改；实际重复需求无法由现有 FAQ 与 prompt-shortcuts 覆盖再实现，不新建模板引擎。 | Text Blaze、快易回；与现有提示词工具分工。 |
| F3 团队、统计、云同步与计费 P2 | 获准、最小化的任务质量与耗时数据验证管理价值；共享、授权、同步与计费仅在真实需求和服务端隔离成立后推进。 | Chatwoot、商业模型；不把登录等于上传许可，不建新公共平台。 |

固定版本、许可与引用见 [PRODUCT-REFERENCES](docs/PRODUCT-REFERENCES.zh-CN.md) 和 [开源审计](../../docs/research/ai-business-intelligence/OPEN-SOURCE-REVIEW.zh-CN.md)。不直接导入第三方源码，不绕过真实渠道限制。

## 4. 第一条实际操作：手动问答 → 审核编辑 → 复制

不要求先开启接待监听，不依赖 Desktop、自动发送、云、真实店铺 API。当前三入口工作台不加 Tab，六页预览不替代正式 UI。

- 正常入口：现有可信「手动问答」。用户提供问题、可选适用条件；沿原知识准备、数据审阅和共享 Provider。固定答案不强制调用 AI。
- 结果区域：原答案、状态、来源可核对；只有实际非空、当前有效且允许采纳的答案显示相应操作。AI 草稿明确人工核对；允许编辑独立稿，不改变 FAQ 原文，不新增页面。
- 复制：可信用户动作和当前有效稿才触发，先核实现有宿主可用剪贴板接口及统一反馈；无合法现成能力记录确切缺口由原 owner 处理，禁止猜 API、跨站 DOM 注入或扩权。真实成功回执才显示“已复制”；失败保留稿件，可手动选取。
- 失效：问题、适用条件、ETag、授权/身份、结果版本变化撤下旧审核及复制操作；延迟完成不得覆盖用户编辑或激活旧结果。人工稿清楚标记失效/需重新核对，不无提示丢失。
- 复制不是填写、发送或业务写入；不自动向客服网页发消息。无匹配、冲突、无有效引用与失败保留原因，不输出虚假承诺。
- 视觉：保留现有 Side Panel 密度、共享 tokens/组件；在原结果卡片内完成编辑/采纳。沿现有同源预览/开发入口验证，确需调整只改原入口，不创建独立 HTML 产品或复制 Desktop 六页。

### 最小验收（执行前均 NOT_TESTED）

| 场景 | 通过条件 |
| --- | --- |
| 精确退款政策 | 加载批准 FAQ，输入精确问题，固定答案及适用条件正确，主动操作复制原文。 |
| 相似问句 / 真实 AI 草稿 | 查看实际候选、审阅资料与 Provider，核对依据后编辑并复制最终文本。 |
| 冲突、未知、错误来源 | 明确澄清/人工处理，没有可误认为有据的复制结果。 |
| 人工修改 | 复制文本等于用户确认稿，原 FAQ 不变；重新查询不无提示覆盖用户稿。 |
| 状态失效 | 修改问题、scope、知识或授权；切换账号/关闭；迟到结果不得恢复旧审核与旧操作。 |
| 剪贴板拒绝/未知 | 可见失败提示，稿件保留，不宣称复制/发送成功；不盲重试未知效果。 |
| 既有功能保护 | 知识维护与原 fixture 接待/暂停/审核/回执语义不退化，按实际改动选择定向用例。 |

## 5. 继续执行顺序

已完成：核对现有项目、静态实现、交互预览来源、外部研究映射、需求及验收设计；未完成：实际运行、交互预览变更、业务源码修复、最新包、真实第三方渠道、收费/续费及独立产品评分。

当前唯一下一项 **OD-AI-KNOWLEDGE-ANSWERS-PRODUCT-EVOLUTION-R1.1-MANUAL-REPLY**。先实测上述路径；实际缺陷或能力缺失才做最小修复。若现有实现已可完成该操作则不造改动，留实际证据并定位下一条高频缺口。通过后按 F1.4 等真实缺口逐个推进，P1/P2 需需求与数据门槛，不默认同时施工。商业实验 OD-AI-BUSINESS-VALIDATION-R2 保留但延期，原证据与报价不抹去。

质量目标 ≥95/100，当前独立评分 NOT_SCORED；研究的 92.3/90.71 不代表产品评分。静态检查、UI 图片不能冒充真实测试或正式验收。

## 6. 本地 Codex 续接提示词

```text
# GOAL：OpenDesk AI 客服 R1.1 — 现有手动问答的审核、编辑、复制核心链路
任务 ID：OD-AI-KNOWLEDGE-ANSWERS-PRODUCT-EVOLUTION-R1.1-MANUAL-REPLY
仓库：https://github.com/shopable-ai/opendesk-browser
本地：/Users/shopme/Documents/workspace/opendesk-browser；分支 main（保护并行改动）
唯一业务 owner：projects/ai-knowledge-answers/

原始目标：利用现有 AI 客服/知识问答扩展，在客服原工作环境用可信业务知识生成并审核回复，降低重复查找、录入与错误承诺。不开发第二个客服或商业计划扩展。

先读 AGENTS、原 README、REQUIREMENTS.zh-CN.md 第 2–5 节、docs/PRODUCT-REFERENCES.zh-CN.md、实际配置及相关源码。读取最新 HEAD、真实验收和并行任务，不重跑无变化历史测试。核对本地已加载 dist/development、真实扩展 ID、既有 watcher/当前 revision，不停止其他 owner。先用现有正式可信「手动问答」完成批准 FAQ → 问题 → 固定/真实 Provider 草稿 → 核对 → 编辑/采纳 → 复制的最短链，定位实际失败和缺口。

静态证据：trusted/Workspace.jsx 手动结果区有答案、来源 ID 和重新查询，未见专用编辑复制入口；不预设真机失败。确认缺口才修原业务文件，保留 Provider、来源/ETag、身份、授权、审核、草稿失效及 UNKNOWN 防重试。先核实现有宿主公开/可信能力和共享反馈，禁止猜接口、另造 Host、跨站自动发送或扩权；复用现有预览/UI，不增 Tab。必要时更新同源预览和定向业务测试。不扩容知识存储、不开发全渠道、电商页面、云平台或付费系统。

验收：按第4节做固定、AI 草稿、冲突、人工修改、失效、复制拒绝及受影响旧功能必要检查；至少真实复制读回与明确失败原因。客户原文仅用获准数据或标注合成数据，不自动向真实客户发送。README 包/CSS 与 Provider 待测项按实际证据判断是否阻塞。记录实际源码、产物、环境身份、测试结果、已完成/未完成，区分开发可用和正式发布。按原合同通过候选门禁才晋升唯一正式包，不默认全面发布验收。保存原项目 README/测试及自己的 workstream，按授权差量提交 main；不开新分支、不复制产品目录、不重做商业研究。评分基于证据，未独立评审标 NOT_SCORED，不凑95。
```
