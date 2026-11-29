# 两端资产与商业交付边界审计（R1 静态审计）

> 观察日期：2026-11-30（Asia/Shanghai）。本报告为只读源码审计和历史证据复核；本轮没有运行产品、模型、真实聊天、安装、测试或修改业务代码。SOURCE_READ 不等于当前版本 NATIVE_PASS。主研究入口为本目录README，不建立新的客服项目或商业机会账本。

## 1. 固定基线与阅读范围

- Browser：`shopable-ai/opendesk-browser/main@038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4`。
- Desktop：`shopable-ai/opendesk/master@3de05fc09dde5296c90393ef7b320033514e493d`。
- 已完整读取 Browser 主研究入口、ai-knowledge-answers README、market-intelligence/RESEARCH-STATE、app-factory/RESEARCH-STATE，以及 Desktop PRODUCT-ROADMAP。另复核 Desktop 最新 channel-and-workspace 及 quality 研究交接、README、2026-11-19 实窗/业务报告。
- 已直接读取核心源文件：Browser `tool.config.json`、`src/model.js`、`trusted/{Workspace.jsx,ai-request.js,host.js,local-test-adapter.js,local-test-runtime.js,multi-intent.js}`；Desktop `desktop/{native-adapter.js,controlled-reply.js,query-api-adapter.js}`、`src/state.tsx`、`src/domain/{knowledge.ts,business.ts,ai.ts}`。对后两份大型文件采用与结论相关的函数与调用点阅读，未声称全仓穷尽审计。
- 已读公开共享 AI API，知识收件箱及剪藏 README；这些支持项以文档能力和历史记录为证，不提升为本轮源码全审或原生测试。
- 已查根 AGENTS；Browser docs/AGENTS.md、docs/research/AGENTS.md、projects/AGENTS.md，Desktop examples/AGENTS.md 返回404；两客服项目目录及其核心 src/trusted/desktop 树未见附加 AGENTS。Browser 研究目录现有唯一文件 README.zh-CN.md，允许实质增量文档，不重复建主入口。
- 未读取私有 Query 上游仓库源码；它是 Desktop 对外依赖，不能算本仓库自带且已验收的完整知识服务。

## 2. 会改变商业判断的五个结论

1. **Browser 已有客服 owner，不应另建浏览器客服扩展。** `ai-knowledge-answers` 当前配置是 0.1.7，正式可信 UI 有接待、知识库、手动问答；六业务页只是从 Desktop 生成的演示预览，客户/商品/图片/订单接入不能按已实现计入复用百分比。[B01/B02/B03]
2. **现有 Browser 知识库是小型 FAQ MVP。** `model.library()` 限20条记录、整库8,192 UTF-8字节；标准问180字符、答案1,200字符、scope60字符、最多8个alias；请求问题300字符、候选topK最多3。检索采用中文二元词与加权词项打分，精确问题/aliases返回固定答案；它不是已交付的企业文档RAG。因此“上传数千页文档/大量商品即可收费”需要新证据与容量方案，不能包装现状。[B02]
3. **两端自动感知/发送当前都绑定自有测试聊天。** Browser适配器严格固定 `http://127.0.0.1:43111/ai-knowledge-chat-demo.html`、精确documentId及自有DOM；Desktop适配器明确解析 `t1/t2/t3` 和 `support.fixture.*`。现存去重、版本、回执保护值得复用，但不构成闲鱼/拼多多/个人微信接通的证据。[B05/D02]
4. **Desktop比Browser拥有更完整的业务数据模型，但它仍是单机资料管理及合成会话。** 商品、图片、订单、客户的store/source/version/cursor、导入预检、原件与本地覆盖、只读订单值得保留；`businessOrders()` 在native模式直接返回空数组，因尚无可信店铺/CRM关联。多店本地隔离不等于服务端多租户授权。[D03/D04/D05]
5. **商业先验可支持人工客服副驾试点，不能支持24小时自动托管承诺。** Desktop真实Query历史有实窗草稿链通过，但原4个业务案例仅1例通过；失败涉及覆盖判断与限定条件，不可被“21项gate通过”或合成全通过抹平。Browser真实Provider在最新README仍未验。研究应把支付验证与工程验收分别登记。[B01/D06]

## 3. 任务→现有owner→真实能力→收费缺口矩阵

| 客户要完成的任务 | 已有owner与证据 | 当前可以复用 | 未完成/不能推定 | 商业含义与决策 |
|---|---|---|---|---|
| 保存批准的FAQ、固定回答、查来源 | Browser `src/model.js` + 原沙箱CRUD/ETag，0.1.7 [B01/B02] | 问答schema、范围过滤、别名、精确固定回答、最多3候选、无依据/歧义分态、JSON/CSV | 20条/8KiB上限；无企业文档解析/向量索引/大规模更新证据；scope仅业务字段 | 可演示小知识集价值；不把当前容量承诺为企业知识库。扩容需明确真实客户语料后由原owner做差量 |
| 对当前问题生成待审建议 | Browser `ai-request.js/host.js` [B04]；Desktop Query适配器 [D07] | Provider复用、真实手势与外发资料范围、取消与迟到保护；固定答案无需模型；来源ID/hash与人工审核 | Browser当前真实Provider未验；Desktop依赖私有外部Query与批准数据，非开箱SaaS | 首先测正确性、采纳率和净节省时间；不能仅以“有AI入口”卖效果 |
| 一个消息有多个问题 | Browser `multi-intent.js`/Runtime [B06]；Desktop未答轮合并 [D01] | Browser最多4诉求、逐题来源、单条合成待审稿；Desktop合并最后一次客服回复后最多8条未答来信 | 不等于无限上下文、多轮指代理解或客户长期记忆 | 高价值点是避免漏答；业务保留条件和缺证据转人工应成为试点指标 |
| 审核、编辑、复制/填草稿 | 两端已有可信审核与结果失效；Desktop `state.tsx`、`domain/ai.ts` [B03/D03/D08] | 人工稿保护、版本明确选用、候选自身证据、UNKNOWN锁、复制与发送区分 | Desktop通用Manual输入为CHANNEL-R4提案；当前填稿只对fixture验证。文字相同不等于语义正确 | 可收费路径优先副驾；须测人工导入/复制成本，否则会比直接查FAQ更慢 |
| 在任意网站/聊天平台接收并回复 | Browser本地DOM adapter；Desktop native adapter [B05/D02] | 单次动作、身份/代次、独立回读、暂停/撤权等已有模式 | 闲鱼/拼多多/微信真实Adapter、平台许可和稳定消息身份未取得；不能换域名即用 | 不作为首个收费卖点；本轮不实现任何渠道；官方渠道另行owner验证 |
| 查询商品和选择图片素材 | Desktop `domain/business.ts` 与相关views/README [D04/D01] | 多店商品/客户资料、SKU与本地演示链接检索、图片关联、导入预检和游标 | 原生可信身份关联、真实商品后台、库存时效、图片理解与附件发送待验；Browser六页为演示 | 店铺资料匹配可作为第二阶段加值；不提前建完整CRM或接全部ERP |
| 查询订单、历史承诺 | Desktop `businessOrders`、客户Markdown说明 [D03/D05] | 本地只读订单、store/source/customer隔离的合成验证；一客一Markdown资料维护 | native订单故意为空；可信真实客户映射、生产只读订单接口、原生Markdown桥和多人权限缺失 | 首期排除自动退款/改价/发货/订单确认；无身份不能显示业务事实 |
| 从网页/AI回答整理资料 | `knowledge-inbox` 与 `web-markdown-clipper` [B07/B08] | 显式选区/区域、Markdown编辑、出处/捕获时间、下载；收件箱本地工作区创建受控 | 没有到客服知识库的已批准自动跨工具数据流；ChatGPT回答不等于商户批准政策 | 作为可选资料整理/获客入口；人工审核后导入。不同工具私有数据不默认共享 |
| 团队知识、账号与店铺隔离 | Browser本机工具存储；Desktop多店模型 [B02/D04/D05] | 本地scope/ETag、store/source/version、同名隔离的模式 | 未证明服务端租户鉴权、席位、角色、组织授权、SSO、云同步/删除闭环；前端storeId不能授权 | 首期可人工交付单机构单操作者；承诺团队SaaS前需独立身份/隔离验收 |
| 费用、配额与续费 | 共享AI公开API有可选usage投影 [B09]；客服consumer字段 [B04] | 公共API能安全透传有效token计数；可在后续原owner采集真实成本 | Browser本客服consumer只保留provider/thread/session/turn；Desktop结果有模型调用路由但无已见订阅/支付/账单闭环。本轮只审目标，不断言全仓绝无收费代码 | 人工试点可用合规现成收款并独立记账；不能把公共usage字段当已做成本核算，需记录人工支持、模型、退款和维护 |
| 安装升级与长期维护 | Browser既有Tool Host/正式包；Desktop原Runtime/React双窗 [B01/D01] | 现有发行、权限、来源和失效保护；无需另建宿主 | Browser最新记录有共享CSS包一致性失败；当前原生新版/Provider仍需验。Desktop公开示例不是可搬移App Mode成品包 | 工程资产降低起步成本，但部署/支持工时必须进入毛利模型；不报未经验证复用率百分比 |

以上对竞品功能矩阵可填写“代码已有/历史限定实测/计划/未知”四态；不能用✓覆盖四类证据。

## 4. 两端分工与知识库决策

**建议的产品层：一个垂直客服副驾，复用已有两个产品owner；首个试点只交付一个主要入口。** Browser适合人工输入问题、浏览器内资料收集及网页工作点；Desktop适合已有原生操作场景及后续获准本地接入。当前不存在已验证的跨端统一业务服务，不将架构图中的共享知识节点写成已上线服务。

知识库先作为客服价值链的公共业务能力；“公共”意味着共享格式、批准来源和版本语义可研究，不等于本轮新建公共RAG平台或合并两个reducer。优先试验现有FAQ/Query；只有真实语料使现有方法持续失败，再比较外部RAG独立API与自研。第三方平台仍需许可和数据部署审查。

独立知识库收费的升级条件可以另行验证：至少3家机构愿意单独为导入/更新/检索/权限付费，且不用客服场景仍有持续使用和续费；需求不满足时知识库作为功能和成本中心，收费围绕“少查找、少漏答、少错误承诺”。此为研究门槛建议，尚无客户证据。

## 5. 现有机会账本精确关联

唯一账本仍为 `docs/product/browser-extension-ecosystem/opportunity-register.json`，固定基线内实际84条；以下是直接读到的ID/名称，不按相似词新分配ID。

| 既有ID | 原始名称与状态 | 本轮可关联证据 | 不做的映射 |
|---|---|---|---|
| OPP-038 | 客户答复快捷模板；NOT_VALIDATED；原priorityRank=19；原交付UserScript | 快捷回复/资料支持副驾的子任务、Text Blaze等商业证据 | 不把完整AI客服/桌面渠道自动化全部等同OPP-038，不自动改变交付类型 |
| OPP-019 | 评价客服答复模板；NOT_VALIDATED；RESEARCH_BACKLOG | 电商评价回复、售前/售后固定政策的相关子任务 | 闲鱼实时协商或自动发货不是该条已确认范围 |
| OPP-022 | 引用溯源网页剪藏；NOT_VALIDATED；原priorityRank=4 | 资料整理、出处/捕获时间；对应已存在EXP-003 | 不将剪藏记录自动认定为商家批准知识 |
| OPP-025 | 来源证据核对；NOT_VALIDATED；原priorityRank=6 | 来源审核任务；对应已存在EXP-003 | 不将引用文字匹配提升为业务语义正确 |
| OPP-037 | 工单与客户动作面板；NOT_VALIDATED | 后续跨系统上下文和客户事实，仅相关参考 | 当前不新建工单系统或追加原未验证写操作 |
| OPP-034 | 品牌短语模板；NOT_VALIDATED | 语气/品牌话术的可选参考 | 不将品牌文案视为退款/库存等事实授权 |

现有 `commercial-experiments.json` 是8个实验：EXP-003已经覆盖Research Clip & Cite；没有直接命名的客服商业验证实验。本轮可在本研究写候选验证计划，并把需要新增/扩展的实验交给原账本owner，不能擅自占用EXP-009或制造第二份canonical账本。

市场情报R1-C仍PARTIAL，未取得全量Top1000，深度竞品0/30，缺收入/留存；工厂R1仍PARTIAL，134候选、76初步族、10个宽先验。以上是既有状态，本轮不重跑采集、不把它们当客服用户市场验证。

## 6. 首个可收费试验的工程门槛（建议）

本轮不开发。可先做人工交付的有界资料整理和客服副驾验证，不宣称即刻存在完整可收费软件：

1. 选单一客户人群和一个入口。使用已有Browser手动问答时，明示20条/8KiB等限制、非真实渠道监听；如选Desktop真实人工输入入口，则先由既有CHANNEL-R4完成真实Manual合同，不伪造fixture身份。不可两端同时扩容和接多平台。
2. 首次模型调用按原Provider/Query取得实际数据范围许可，记录实际请求、来源与模型路线；固定FAQ可先测无模型路径。外部Query未运行或未获授权时不以mock代替真实质量。
3. 冻结客户批准的资料和问题集，先复用QUERY-Q1的原4题/失效案例，不另造宽松标准掩盖失败；新客户另设留出题、记录无依据拒答和引用适用性。按任务计时，包含导入、审核、复制及纠错。
4. 不发送真实客户消息、不改订单/退款/价格；本轮只准备计划。实际试点中外发、真实订单和客户个人资料要走既有授权与身份边界。复制成功只记copied，未知动作不重试。
5. 记录每次成本与人工支持时间。判断“节省30%处理时间”必须基于客户旧流程对照；模型便宜不抵消每店高额资料整理和每次更新维护。若人工导入/审核耗时抵消收益，停止扩开发，修改定位或仅保留低成本话术工具。

与已存在任务保持唯一owner：CHANNEL-R4负责上下文/Manual；QUERY-Q1负责回答质量；PRODUCT-TOOLS-R1负责批准资料工具；VISION-R5/OFFICIAL-R6为后续渠道。商业研究下一步应取真实买方/付费/使用数据，不重复上述代码任务或第三方Jev安装。

## 7. 固定来源索引

- B01：[Browser客服README](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/README.zh-CN.md)。
- B02：[Browser知识模型](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/src/model.js)；[配置](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/tool.config.json)。
- B03：[Browser可信工作台](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/trusted/Workspace.jsx)。
- B04：[Browser AI consumer](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/trusted/ai-request.js)；[host](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/trusted/host.js)。
- B05：[Browser固定测试页适配器](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/trusted/local-test-adapter.js)。
- B06：[Browser多问题路由](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/trusted/multi-intent.js)；[Runtime](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/ai-knowledge-answers/trusted/local-test-runtime.js)。
- B07：[知识收件箱README](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/knowledge-inbox/README.zh-CN.md)。
- B08：[网页剪藏README](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/projects/web-markdown-clipper/README.md)。
- B09：[共享AI公开API](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/docs/api/sidebar-tools-ai.zh-CN.md)。
- D01：[Desktop客服README](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/examples/ai-customer-support/README.md)。
- D02：[Desktop fixture适配器](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/examples/ai-customer-support/desktop/native-adapter.js)；[controlled reply](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/examples/ai-customer-support/desktop/controlled-reply.js)。
- D03：[Desktop state](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/examples/ai-customer-support/src/state.tsx)。
- D04：[Desktop业务模型](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/examples/ai-customer-support/src/domain/business.ts)。
- D05：[Desktop最新通用接入研究](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/docs/research/ai-customer-support-channel-and-workspace-r1.md)。
- D06：[Desktop 2026-11-19实窗与4题业务报告](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/docs/quality/ai-customer-support-trial-repro-20261119.md)。
- D07：[Desktop Query适配器](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/examples/ai-customer-support/desktop/query-api-adapter.js)。
- D08：[Desktop证据审核](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/examples/ai-customer-support/src/domain/ai.ts)。
- D09：[Desktop产品路线](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/examples/ai-customer-support/PRODUCT-ROADMAP.md)；[最新验收交接](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/docs/quality/ai-customer-support-product-intelligence-r1.md)。
- L01：[Canonical 84条机会账本](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/docs/product/browser-extension-ecosystem/opportunity-register.json)；[8项实验](https://github.com/shopable-ai/opendesk-browser/blob/038b0d2449093fa6c8f2dba1aba15e4f1fa0baa4/docs/product/browser-extension-ecosystem/commercial-experiments.json)。

## 8. 对首个收费候选的独立复核

候选：面向中国出海软件、浏览器插件或小型SaaS的1–5人团队；聚焦一个产品的高频售前/售后咨询，带来源的人工客服副驾。先进行14天¥499的付费验证服务；后续¥499/月、含1,500次草稿为待验证报价假设。以上不是已经实施的套餐、订单或获客结果。

**判断：定位与当前资产和Desktop既有路线相符，值得作为第一顺位验证。** 产品政策/功能FAQ可被小规模批准资料支持；相比闲鱼自动发货、真实订单跨店绑定，它对未实现渠道写入的依赖更少。但服务交付和软件发布须分开验收，以下六点影响实际可行性：

1. **目标“1–5人团队”不等于已支持1–5人同时使用。** 首轮宜明确为一个业务产品、一个指定客服操作人、一个资料范围；团队其他成员可作为付款方/反馈方。现有本地多店没有服务端多用户权限、共享修订、席位或冲突处理，不能在报价内承诺多人协作。
2. **知识样本必须适配真实容量，不能写“导入50–100条FAQ即可试用Browser”。** 原Browser整库最多20条且8KiB，20条较长答案通常先触碰字节限制。可先挑5–10个高频意图，记录覆盖其实际咨询量的比例；若覆盖率过低，则作为明确失败/差量需求交给原owner，不在本轮改容量或把人工外部文档伪装为现有知识服务。Desktop Query可以覆盖更大资料，但需要真实获准上游与数据配置。
3. **Manual渠道目前是待实现合同。** 若本轮不开发，服务可以由人员使用已存在的Browser手动问答/明确批准的资料生成候选，并由客户人工复核粘贴；须在服务范围中写清。不能让用户启动fixture再把真实消息输入它，从而假装有可信真实客户绑定、订单或自动监听。后续CHANNEL-R4继续原任务。
4. **双语价值有具体源码缺口。** Browser `trusted/multi-intent.js` 的 `topicTerms()` 只提取汉字，非精确纯英文接待问题在 `sourceCandidates()` 因无topicTerms转为NO_MATCH；精确英文alias仍可返回固定答案。手动问答直接走 `model.lookup()` 的基本词项检索，但中英跨语料召回未被证明。Desktop字面分句审核、Browser中文金额/时间单位提取也不能证明英语否定、例外、退款限定、版本兼容、计费周期、跨语言政策一致性。若卖给出海团队，至少需要英文问题与中文知识/英文政策两种组合的小型留出集，记录拒答、翻译丢限定和查找时间；不能直接写支持多语种高准确率。[B02/B06/D08]
5. **14天¥499需定义交付边界；1,500草稿只是配额假设。** 如果“服务”意味着服务方逐条人工代审，499÷1500≈¥0.333/条，总额还没扣模型、资料清理、收款、退款与支持，不能据此声称可持续利润。服务方应交付一次有界知识整理、一次上线辅导和定时质量复盘，日常审核由客户完成；若客户必须依赖服务方逐条代审，试点要记录真实分钟数并重新定价。14天试点同价于未来月费可解释为包含首次整理/设置，但应说明一次性与持续订阅成本，不计成MRR。
6. **付费决定和效果评价必须同时看。** 目标客户是否已有客服工具/AI订阅、每天重复咨询量、当前查资料与人工粘贴时间、英语答复错误成本尚未知；小开发团队可能咨询量不足以支持¥499/月。既有Query四题1/4是质量负面证据，修复仍归QUERY-Q1。若付费仅因创始人个人服务而软件独立使用无法节省时间，不能宣称产品订阅需求已验证。

建议先付费试点验收“客户愿意付费 + 高频意图覆盖 + 人工操作净省时 + 批准来源可追溯 + 确认复购价格”，不是为了完成1,500次生成而制造用量。对照包含收集输入、查来源、审核与复制的全流程；把未回复/转人工的耗时计入，避免只统计模型生成秒数。

### 分项研究质量评审（独立子Agent模型审查，非真人专家/产品验收）

| 视角 | 分数/100 | 理由与扣分 |
|---|---:|---|
| 架构与资产复用研究 | 93 | 两端固定SHA、明确唯一owner和来源、揭示20条/8KiB及fixture边界、保留Query/Host/reducer和原任务；扣分为未审私有Query实现、未核当前真实运行/安装与跨端互通、支持资产部分只读文档 |
| 首个MVP产品技术可行性研究 | 91 | 单产品知识副驾避免真实发送/订单依赖，能用原入口做有界人工验证；扣分为通用Manual未实施、英语与混合语料质量未证、Browser真实Provider待验、Desktop原业务4题仅1/4、计费/用量链未验证 |
| 两项算术平均 | 92 | 这是上述两项研究范围评分，不能替代主研究的七视角均分，也不能提升为实际产品分数 |

95目标尚未达成。最短补证不是再画架构：在原owner完成必要入口/Query后，取得获准的一个真实目标客户数据集和一次完整付费试点，测实际覆盖、失误、耗时与支持成本，再复评。当前无需重构框架或抽取公共RAG。



最终复核说明：产品视角由初评88调整至91，仅因为交付已收缩到单产品/单操作者/最多200问、客户自审的有界服务，且已补净省时和双语门槛；不是实际技术能力或运行质量提升。Browser手动候选未观察到专门一键复制按钮，客户自行选取文本，实际操作成本必须计时。七角色最终均分见 REVIEW-AND-STATE。
