# AI 客服（AI 知识问答）产品需求与研发接续 R1

任务：OD-AI-KNOWLEDGE-ANSWERS-PRODUCT-EVOLUTION-R1 · 2026-11-30
状态：R1.1 实际模型检查完成，正式工作台运行受阻；交互/业务源码未修改，核心闭环和独立评审未完成。

## R1.1 当前判定、业务收敛与实施门禁（2026-11-30，优先于下方 R1 历史描述）

本轮冻结审计 Browser `e86ef0a6aba57de56ce3228c655a9a01ee95284b`、Desktop master `5f6eb884931a58d488caa60f5cdf5ae8d81c837f`；项目 ID 与版本仍为 ai-knowledge-answers / 0.1.7。已读原产品配置、正式三入口、知识源码、可信 Host/AI 消费者、原预览与 Desktop 路线/业务模型。商业资料沿原 CSV、固定开源审计、竞品矩阵、能力与架构文件引用，不重收或复制。

### A. 按真实操作与证据分级，不按六页数量评分

| 操作 | 当前级别 | 用户可做 / 仍缺什么 | 优先级及验收 |
| --- | --- | --- | --- |
| FAQ 管理 | 历史真实验收；本轮模型通过，当前安装未验 | 现有新增、修改、启停、搜索、导入/导出，20 条/8KiB；原 CRUD UI 与 ETag 保留 | P0：保存读回及重开；禁用不命中；冲突/未知不盲重写 |
| 手动知识问答 | 当前模型通过；正式 UI 未验 | 现有 question/scope → prepare → 显示固定答案或候选 → 审阅 Provider 数据；无匹配/冲突需人工 | P0：固定零模型调用、相似候选正确、适用条件不串 |
| 推荐回复与证据 | 部分实现 | Host 保存 references，AI 结果验证 sourceIds/数字；手动结果目前只显示编号，不足以核对原文；真实 Provider 未验 | P0：可查看此次实际引用的原问题/答案/scope，候选与已引用明确区分；不声称语义已证 |
| 人工编辑与复制采纳 | 尚未实现独立业务入口（静态） | 可信 Workspace 手动结果只显示回答和重新查询；接待有确认发送但不可把它当成手动编辑复制 | P0 本轮唯一研发项：精确复制编辑稿，原知识不变，失败保留，旧稿失效 |
| 客服接待、固定自动回复与接管 | 历史本地 fixture 真机验收；真实平台部分/未接 | 监听、消息选择、分题、固定自动发送（获准）、AI 人工确认、暂停停止、UNKNOWN 只读核对；仅固定测试页 | P0 保留并定向回归；真实平台适配另案，不自动发真实消息 |
| 智能话术 | 尚未实现独立模板/变量体系；FAQ 可满足部分高频固定答复 | 先完成复制采纳；不能把知识事实与可变措辞混为一体 | P1 按真实重复需求；模板变量缺失不得展开为事实 |
| 商品、图片、客户、订单与售后 | Browser 六页 PREVIEW_ONLY；Desktop 有业务模型，不代表 Browser 接通 | Browser 无实际商品/客户/订单查询及授权来源；FAQ 可解释一般售后政策，不代表处理订单 | P1 先验证真实高频任务和获准只读数据，SKU/店铺/客户/时间对齐；无真实身份不得写操作 |
| AI 设置 | 已接原共享 Provider，当前真实调用未验 | 工作台设置入口、Provider 权限及切换通知；不用新客服设置中心 | P0：接收方可见，撤权/更换 Provider 后旧稿不可采纳 |
| 团队、收费、全渠道 CRM、自动退款/发货 | 当前不需要实现 | 商业验证与真实渠道是后续决策，不是复制回复依赖 | P2 暂不实现，不以演示或功能数量冒充进展 |

### B. 数据职责与跨端归属

| 对象 | 真相/来源与边界 | 对回复的作用 |
| --- | --- | --- |
| FAQ / 政策知识 | 当前本地 library、条目 id、scope、enabled、ETag；不把编辑后的回复写回知识 | 提供已核实的标准事实；冲突与缺失显式阻断 |
| 商品知识 / 图片 | 未来已授权商品源；店铺＋SKU＋来源/更新时间，图片关联商品与来源 | 规格、库存、价格和图片仅在对应 SKU 及有效时可使用；过期需核实 |
| 智能话术 | 未来独立模板、明确变量/适用场景；不做政策事实主存储 | 负责措辞/格式/快捷选用；事实来自 FAQ 或获准业务资料 |
| 客户档案 | 未来店铺＋来源＋客户 ID；明确同意及最小化；同名不等于同人 | 仅提供当前必要上下文；不自动汇集或上传 |
| 订单 / 售后 | 未来授权平台只读订单，店铺＋订单＋客户匹配、时间及状态；不由 AI 推断写入 | 区分政策解释与真实订单状态，退款/改价/发货非本轮 |
| 回复草稿与采纳 | 本轮拟用当前工作台内存；绑定本次准备及结果对象、原问题/scope、引用、ETag、Provider/授权/安装代际与人工稿 revision | 编辑是独立文本；复制仅一次获准纯文本操作，无知识写入、填网页或发送；不得持久化客户文本到研究仓库 |

Browser 保留手动输入、接待（当前 fixture）、知识维护、推荐与审核复制；Side Panel 以当前问题、依据、草稿、主操作为中心，PC 复用原可信工具界面，不新增业务 Tab。Desktop 的 [domain/business.ts](https://github.com/shopable-ai/opendesk/blob/5f6eb884931a58d488caa60f5cdf5ae8d81c837f/examples/ai-customer-support/src/domain/business.ts)、[catalog.ts](https://github.com/shopable-ai/opendesk/blob/5f6eb884931a58d488caa60f5cdf5ae8d81c837f/examples/ai-customer-support/src/domain/catalog.ts)、[customer-profile.ts](https://github.com/shopable-ai/opendesk/blob/5f6eb884931a58d488caa60f5cdf5ae8d81c837f/examples/ai-customer-support/src/domain/customer-profile.ts) 已有多店记录、商品/订单/图片/客户及档案身份；保留其本机文件、原生窗口/Accessibility、Query 和渠道任务，不直接复刻 UI 或存储。后续仅在两端确需同一业务对象且契约有实际消费者时抽象数据合同；云端及跨端传输另审权限。

### C. 精确源码缺口 → 最小实现方案（待实际复现，不是已修改代码）

1. `trusted/Workspace.jsx` 的 manual 区：结果仅段落、状态/来源 ID 与「重新查询」；状态标签复用接待的「固定答案待发送」，手动应改为「固定答案」且注明复制不是发送。接待、库管理、AI 设置保留。建议在原结果卡提供「查看知识依据（N）」「最终回复」可编辑 textarea、AI/人工修改后明确的核对勾选和「复制回复」主按钮，固定未修改答案不额外调用 AI。无匹配/冲突/INVALID_AI 不提供复制采纳按钮；只显示原原因与澄清建议。无需新 Tab、第二套 UI 或全局 Toast。
2. 草稿绑定：`host.snapshot().prepared` 和 `result` 的引用身份、`prepared.revision/etag/recipient.generation`、question/scope、安装身份及稿件 revision 一起比较。保留原参考答案与实际引用，AI 只展示 result.sourceIds 对应的 prepared.references，并标记未引用候选；编辑不能直接改模型/知识。手动变更问题/条件、重新查询、取消、切换 Provider、撤权、知识更新、离开当前工作台/关闭后失去本次操作资格；旧编辑稿可见时须只读标记「已失效，重新查询后核对」，不得用旧授权复制。退出实例时不保存敏感客户草稿；重新查询不静默覆盖未采纳的人工作品。审核绑定当前稿 revision，编辑后重审；复制中冻结或绑定本次文本，迟到回执不得覆盖新状态。测试含连续点击、切换视图、忙态、回执迟到。
3. **实际剪贴板边界已查清**：`tool.config.json` 已有 user.export；`src/main.js:311–314` 只有沙箱「复制 CSV」使用 clipboard.writeText 和 copied:true 回执，公开规范方法为 [browser.clipboard.writeText](../../docs/api/sidebar-tools.zh-CN.md)；`src/ui/sidebar-tools.js:3311+` 有一次性导出意图审阅，3754–3763 使用浏览器 Clipboard API 并返回 copied:true / E_OUTCOME_UNKNOWN。可信知识入口（2149–2180）只有 assertIdentity/guardBlocked/readLibrary，`src/ui/tool-shell.js:341–343` 创建 Host/挂载 Workspace，没有注入复制适配；不能直接在 Workspace 假定 OpenDeskTool 或把 CSV 函数当客服回复。已有私有 trustedKnowledgeSource 与同实例检查（1038–1049）可作为候选接线；优先复用原 user.export、安装/启用/撤权/可信点击、一次性意图与回执链，必要时仅增加该可信消费者的受限复制适配。不能伪造 verifiedGesture、directExportPort 或绕开原审阅；原 `dispatch(...assertWrite)` 在当前源码只用于 storage 写入，**不能假设它能保护复制前的 ETag**。若公共导出缺业务 pre-effect 栅栏，先证实缺口，再设计最小受限钩子并由平台 owner 审查。只用原通知机制或操作旁可见 status；unknown 不盲重试，明确“可能已复制，请检查剪贴板”，稿件保留。
4. 旧稿安全：`trusted/host.js` 的 live() 只调用 assertIdentity()；原 `src/ui/sidebar-tools.js` 安装适配的 assertIdentity(args) 支持 cached ETag 与 knowledgeDataGeneration，但当前 consumer 的 wrapper 不直接传入该参数。既有 invalidate 监听会清旧结果；新复制链必须在实际副作用前重新核对可信安装、dirty guard、读回 ETag、授权代际及稿 revision，不能只检查 React render 或依赖迟到通知。在异步导出审阅/权限等待后再次核对，未获得可证的栅栏就阻断而不复制。不得破坏原 Provider 同步手势、接待暂停/自动固定回复/UNKNOWN 保护。已复制的剪贴板内容无法由撤权可靠撤回，后续不得自动粘贴或重试。
5. 原 `preview/index.html` 当前只加载 src/ 知识管理、模拟 Host 与多意图路由，文件明确不运行可信 Workspace/真实 Provider；`preview/build-browser-copilot.mjs` 从 Desktop 生成六页演示。先在已安装正式三入口复现，改后沿原预览入口提供可操作手动问答分区（明确模拟数据与回执，优先同源 UI/业务状态，若不能使用 JSX 就明确展示边界），另验正式工作台。不要把演示态复制成功算真实剪贴板/Provider/DOM 成功。

### D. 本轮实际检查与下一轮验收

在隔离 V8 执行冻结 GitHub `src/model.js`（blob `752b91ea8d98f7da10e9d8902e3629bef69df58c`），因该执行环境无 TextEncoder 注入仅计算 UTF-8 字节长度的适配（不改模型源码）；使用原 sample-knowledge.json（`663d2206129e07994b46f2f18b5786fb0014e584`）和 answer-test-cases.json（`fd4520ca796d4d82bcf2a2c3b5bb3cd88e25634f`）。不是官方 Node/App CI。

| 实际执行 | 结果 |
| --- | --- |
| 原 37 个 lookup 场景，状态、期望来源集合、期望事实（候选阶段检查候选，不检查空 answer） | 37/37 通过：26 ANSWERED_FIXED、6 RETRIEVED_ONLY、5 NO_MATCH。首个临时探针错误用空 answer 检查两条候选事实，修正测试口径后重跑 37/37，不是修改产品取得通过。 |
| 5 个合成模型场景 | 5/5：同 scope 两条精确命中 AMBIGUOUS 且空答案；不同 scope 不串答；禁用冲突项固定；缺 scope 不跨查；别名固定。 |
| 3 个模拟 AI proposal | 3/3：合法引用仍 REVIEW_REQUIRED / SEMANTIC_UNVERIFIED；伪造 ID INVALID_AI；新增数值 INVALID_AI / NUMERIC_DRIFT。仅验证输出状态，不是实际 AI 授权或语义质量。 |
| 原 15 个 stage=e2e | NOT_TESTED。 |
| 正式 Side Panel/PC、人工编辑、真实剪贴板、撤权、真实 Provider、旧业务回归 | NOT_TESTED：本机 CodexPro UNAVAILABLE / Connection failed；浏览器只读列表无对应产品页面；容器 npm React 19.2.0 查询 EAI_AGAIN。未安装或重载用户扩展、未占用资源、未向客户发消息。 |

本次只更新文档。实际产品缺口确认是用户的实施门禁；未通过门禁不盲改运行时或正式包。下一轮唯一任务是**在本机现有正式工作台复现并完成手动问答→知识依据→审核/编辑→真实复制**。按原 app.ci.json 中受影响 Host、Provider、UI、知识模型/接待测试选择运行；新业务行为测试归原项目，安装/导出权限合同测试归原 owner。Chrome 真机需固定、相似真实 Provider（合成数据，明确授权）、冲突/无匹配、编辑稿读回、拒绝/未知、知识/条件/权限变化、并发迟到与原接待的定向回归，分别留证。若仅可信代码变动，复用 Browser 构建与原扩展身份；若沙箱发行输入改变，候选测试成功才晋升唯一正式包，不为文档修改升级版本。

### E. 评审与完成门槛

本轮为同一执行者按八视角做的差距审计，不是八名独立评审。产品：用户采纳闭环缺失；AI 客服：真实 Provider 与人工核对未验；电商：未接真实 SKU/客户/订单；知识：模型验证但引用原文与冲突 UI 待验；扩展架构：复制适配与副作用前栅栏未证；UI/UX：工作台真机、窄屏、焦点与错误反馈未验；测试：15 E2E 与回归未验；安全反方：旧稿、撤权、UNKNOWN、权限隔离与并发未验。八项独立评分及算术平均值均 NOT_SCORED，不能以模型测试 45/45 或自审代替 ≥95 分。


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
