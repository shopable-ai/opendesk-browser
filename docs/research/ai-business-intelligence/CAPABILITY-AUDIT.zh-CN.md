# 两仓真实能力审计｜OD-AI-BUSINESS-INTELLIGENCE-R1

研究交付日期：2026-11-30（Asia/Shanghai）；源码读取时间记录为2026-11-29 UTC。审计人：研究子代理 `/root/repo_audit`。性质：只读源码与证据核对，不是本轮原生验收。

## 结论先行

OpenDesk 已具备足够多的客服副驾基础，可进入限定场景的付费验证；最值得复用的是 **Browser 的 `ai-knowledge-answers` 与现有 Host/Provider，以及 Desktop 的客服业务模型、来源审核和受控草稿链**。先找软件/SaaS 小团队的高频 FAQ 与政策咨询，能够避开实时订单、平台自动发送和复杂本地部署等额外依赖。此建议是审计后的商业推断，真实付费仍需验证。

当前缺少的是真实客户渠道、当前产物交付证明、回答质量及商业闭环证据。Desktop 的原生测试是真实桌面窗口运行，但聊天对象是自有合成 fixture；Browser 的固定本地客服页有历史 Chrome 证据，但不能外推任意网站。企业 RAG 又依赖两仓之外的 Query 代码。既有 Native 配对和 Codex 模型推理证明，不能替代“网页任务→本地执行→正确业务结果→独立回执”的完整链。[B08](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/README.zh-CN.md)、[D08](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-trial-repro-20261119.md)、[D15](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/native-adapter.js)、[D18](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/scripts/local-query.py)、[D05](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/integrations/browser/workflow-codex-app-server-r16-r2-macos-01a128f3.zh-CN.md)、[B19](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/webflow/demos/codex-local-handoff/README.md)

**不建议另起第三套知识库、不建议先建统一云平台、不建议同时销售九个独立 AI 小应用。** 知识库先作为客服的内部业务能力；如果客户单独为跨团队知识治理、检索或数据接入付费，再评估独立商品。既有小应用工厂、市场情报和客服研究已覆盖不少定位与技术内容，本轮的增量应是营收核查、付费需求与可追踪试点。[B05](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/docs/research/app-factory/RESEARCH-STATE.zh-CN.md)、[B06](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/docs/research/market-intelligence/RESEARCH-STATE.zh-CN.md)、[D10](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/research/ai-customer-support-product-intelligence-r1.md)、[D11](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/research/commercialization/knowledge-customer-service-automation.md)、[D12](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/PRODUCT-ROADMAP.md)

## 1. 仓库、分支与本轮边界

| 仓库 | 核实默认分支 | 审计冻结 HEAD |
| --- | --- | --- |
| `shopable-ai/opendesk-browser` | `main` | [20024a17f31843ac41815638dbebec9d71d55626](https://github.com/shopable-ai/opendesk-browser/commit/20024a17f31843ac41815638dbebec9d71d55626) |
| `shopable-ai/opendesk` | `master` | [bf4f432ee814140cde16ab3960fe8e04d7302b01](https://github.com/shopable-ai/opendesk/commit/bf4f432ee814140cde16ab3960fe8e04d7302b01) |

通过 GitHub 连接器核对仓库与分支元数据、目录树及冻结提交的文件，读取 **56 份资料：Browser 30，Desktop 26**。其中 52 份全文、4 份指定行区间；索引逐项记录 URL、Git blob SHA、正文 SHA256、读取范围。机器可读结果统一见[SOURCE-REGISTER.json](SOURCE-REGISTER.json)的`repo_source_index`与`capability_records`。

未连接用户的 `/Users/shopme/Documents/workspace/` 两个本地工作区，因此不判断其 dirty 状态或本地与远端是否同步。本轮未运行产品测试、构建、Chrome、Desktop、真实模型或支付；未写远端，不把本地暂存源码称为正式仓库提交。父任务随后登记的 `d7f56ba7e2dccfd24288b2f79827fe17e74dec4d` 是研究 workstream 文档提交，审计保持原冻结代码基线；正式写入前须由父任务重核最新 HEAD。

状态严格采用用户给出的五类。“已实现未验证”表示已读实现，但本轮未对冻结 HEAD 完成对应运行证明；“部分实现”表示范围确有缺口。“尚未实现”限定为本次审计的具体业务闭环与读取范围，不意味着全仓没有任何同名底层组件。**27 项中没有一项被本轮提升为“已实现并验证”**；11 项为已实现未验证、11 项部分实现、5 项尚未实现。历史原生结果在下文保留日期与对象。

### 生效的仓库写入规范

Browser 与 Desktop 根 `AGENTS.md` 已完整读取。已检查的 Browser `docs/research/`、`docs/framework/workstreams/` 及 Desktop `examples/ai-customer-support/` 没有额外嵌套 AGENTS。对本轮文档写入生效的关键规则是：现有默认分支增量提交，先登记 workstream，Git 写入串行，保留其他任务改动，纯文档仅做内容/链接/结构校验，严格区分源码/组件/原生/正式交付证据。[B01](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/AGENTS.md)、[D01](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/AGENTS.md)

Browser 可复用的 workstream 格式是 [od-app-opportunity-factory-r1-20261129.md](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/docs/framework/workstreams/od-app-opportunity-factory-r1-20261129.md)。这些规范不要求本研究重跑产品构建，也不要求为文档更改产品版本。

## 2. 已有研究与本轮增量

| 已有成果 | 已完成/当前状态 | 本轮增量与避免重复 |
| --- | --- | --- |
| Browser App Factory | 38 项目、16 能力组、134 机会、76 初步产品家族；PARTIAL/NOT_CLOSED | 核收入、付费与获客；保留原 OPP/EXP 登记，不重做小应用分类。[B05](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/docs/research/app-factory/RESEARCH-STATE.zh-CN.md) |
| Browser Market Intelligence R1-C | 数据管道与部分 handoff；strict deep 0/30，收入/留存/搜索量未补齐 | 不把安装量和已有候选表当营收；不宣称未完成的 Top1000 数据已获得。[B06](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/docs/research/market-intelligence/RESEARCH-STATE.zh-CN.md) |
| Desktop Product Intelligence R1 | 19 个竞品功能比较、16 能力项；软件/SaaS 小团队优先 | 本轮补真实收入、持续付款原因及收费试点，而非再做一遍功能矩阵。[D10](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/research/ai-customer-support-product-intelligence-r1.md) |
| Desktop Channel & Workspace R1 | ChatContextV1 与 Manual/Vision/Official 是 PROPOSED | 继续最小人工上下文方向；不能把渠道合同视为实现。[D09](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/research/ai-customer-support-channel-and-workspace-r1.md) |
| Desktop 既有知识客服商业化研究 | 固定范围实施+维护、第二/第三客户复用后产品化；API 优先 | 补真实客户及经济证据，不再次提出全栈泛用平台。[D11](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/research/commercialization/knowledge-customer-service-automation.md) |
| AI 客服 PRODUCT-ROADMAP | 六页现状与限制；下一 CHANNEL-R4，Query-Q1 独立 | 本轮只添加商业决策与索引；保留现有业务 owner，不重构六页。[D12](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/PRODUCT-ROADMAP.md) |

Desktop 最新研究位于本次冻结 HEAD `bf4f432`，比父提交 `b25f432` 更新。其 39/79/129 元/月及 5–10 家试用设计是**假设**，不是付费客户或收入。既有自评分 91.875 也不等于独立专家通过或本研究达到 95 分。[D10](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/research/ai-customer-support-product-intelligence-r1.md)、[D07](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-product-intelligence-r1.md)

## 3. 能力逐项判定

表内链接均固定到本轮审计提交。源码具体文件及历史记录另见 JSON，不以“文件存在”代替运行结果。

### Browser 与跨端

| 编号与能力 | 状态 | 已读实现与可复用点 | 关键缺口/验证界限 |
| --- | --- | --- | --- |
| B-C01 小应用宿主与权限桥 | **已实现未验证** | 有 MV3 沙箱桥、可信 ToolHost、安装/授权状态与请求接口；凭据留在宿主。 [B26](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/sidebar-tools/bridge.js)、[B30](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/ui/react/tabs/tool-host.tsx)、[B07](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/manifest.json) | 本轮未启动扩展、安装包或验证最新共享样式/Host 产物。 |
| B-C02 Side Panel 与独立 PC 工具页 | **已实现未验证** | 存在侧栏 ToolHost 和工具页面路由；独立页面可承载同一工具，不等于已存在客服企业管理后台。 [B29](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/ui/app-page-routes.js)、[B30](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/ui/react/tabs/tool-host.tsx)、[B08](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/README.zh-CN.md)、[B20](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/webflow/docs/execution-plan.zh-CN.md) | 当前客服已安装 Side Panel、PC 业务后台、团队管理和真实数据连通未验证。 |
| B-C03 网页上下文、区域选取与 DOM 读取 | **部分实现** | 有方法级 Browser SDK 合同及可信 Page Relay 区域读取；普通网页已加载 DOM 与精确授权范围可复用。 [B23](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/framework/sdk/browser-contract.js)、[B17](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/web-markdown-clipper/trusted/region-picker.js)、[B13](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/web-markdown-clipper/README.md) | 跨源 iframe、虚拟化历史、任意聊天平台完整上下文和可靠消息身份均不能据此推断。 |
| B-C04 网页元素交互与受控发送基础 | **部分实现** | 有网页动作合同，现有客服对固定本地测试页具备监听、审核、一次发送及独立回执设计。 [B23](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/framework/sdk/browser-contract.js)、[B08](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/README.zh-CN.md) | 本轮没有真实商业客服平台适配器、批准范围、页面升级适配成本或当前版本回执验收。 |
| B-C05 Web Markdown Clipper 当前版本 | **已实现未验证** | 当前文档版本 1.2.16，有区域点选、Markdown 编辑、追加、来源、本地摘录和导出。区域点选是单次会话，追加后可重新点选。 [B13](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/web-markdown-clipper/README.md)、[B14](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/web-markdown-clipper/docs/clipper-1.2.15-acceptance.zh-CN.md)、[B16](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/web-markdown-clipper/tool.config.json)、[B17](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/web-markdown-clipper/trusted/region-picker.js) | 最新原生安装、系统剪贴板、真实持久化和同 ID 升级未完成；不能沿用旧 1.2.3 原生证据。 |
| B-C06 Knowledge Inbox 资料收集 | **已实现未验证** | 已有用户点击保存回答与来源、列表搜索编辑标签、Markdown 导出和受控本地文件创建。 [B11](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/knowledge-inbox/README.zh-CN.md) | 没有据此证实企业云同步、第三方知识平台发布、完整备份恢复与团队权限。 |
| B-C07 AI Knowledge Answers 的固定 FAQ 与检索 | **已实现未验证** | 已有 question/aliases/answer/scope/enabled 模型；精确匹配固定回答，分词/字元检索候选，来源 ID 校验与数字漂移检查。语义蕴含未被证明，AI 结果保持人工审核。 [B09](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/src/model.js)、[B08](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/README.zh-CN.md)、[B10](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/trusted/Workspace.jsx) | 不是完整企业文档 RAG；当前前端新版本发行链与回答质量未闭环。 |
| B-C08 浏览器客服业务闭环 | **部分实现** | 已有多问题、候选审核、上下文失效、暂停与 UNKNOWN 只读核对；固定本地客服页历史闭环存在。 [B08](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/README.zh-CN.md)、[B09](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/src/model.js) | 真实商业渠道、真实客户数据、安装当前包与持续付费均没有被本仓代码或记录证实。 |
| B-C09 Shared AI Provider 与模型接入 | **已实现未验证** | 已有 local_codex、cloud_responses、custom_https 的可信 Provider runtime、配置验证、消费者租约与请求代际/撤销处理。 [B28](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/ui/ai/provider-runtime.js) | 本轮没有真实模型请求、费用计量、客户密钥托管或商业 SLA 验证。 |
| B-C10 Web Flow 当前任务/回填 | **部分实现** | R12.1 已在原 Controller/RunHost/Authority 等实现 none/draft/send 三类显式回填合同和严格解析。 [B20](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/webflow/docs/execution-plan.zh-CN.md)、[B21](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/webflow/src/task-intent-contract.js)、[B18](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/webflow/README.md) | 已安装 Chrome/ChatGPT 全链、真实消息回填、T02–T16 与生命周期门仍待实测；T16 结果后续闭环未全部通过。 |
| B-C11 Chrome Native Messaging 认证桥 | **已实现未验证** | 真实 Native 传输和 Go 认证/来源边界存在；AI 桥服务仅由受认证 Chrome Native 路径处理，附有有界请求及可选 loopback gateway。 [B24](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/native-agent/transport.js)、[D23](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/internal/browserbridge/host_ai_unix.go)、[D24](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/internal/browserbridge/host_unix.go)、[D05](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/integrations/browser/workflow-codex-app-server-r16-r2-macos-01a128f3.zh-CN.md) | 配对/认证成功不是当前客服业务或所有桌面平台端到端成功。 |
| B-C12 网页 WebFlow → 本地 Codex 任务完整链 | **部分实现** | 有历史本地 Codex 模型推理桥，也有独立 local-handoff MCP Demo；两者是不同授权链。 [B19](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/webflow/demos/codex-local-handoff/README.md)、[D05](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/integrations/browser/workflow-codex-app-server-r16-r2-macos-01a128f3.zh-CN.md)、[D23](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/internal/browserbridge/host_ai_unix.go) | 不能宣称已安装 WebFlow 已获本地 Codex 执行权，或任务已执行并回填；该闭环未建立。 |
| B-C13 本地权益校验基础 | **部分实现** | Browser 有声明校验、撤销与离线宽限等权益基础；与 Desktop 商业账户设计需区分。 [B25](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/platform/entitlement/index.js)、[D04](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/architecture/execution/subscription-entitlement.md)、[D06](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/plans/commercialization/subscription-entitlement-delivery.md) | 签名/权益校验不等于订阅商品、支付回调与客服 SaaS 用户生命周期已实现。 |
| B-C14 客服 SaaS 账号、团队及订阅闭环 | **尚未实现** | 本次审计范围未发现已接通的客服 SaaS 组织、支付、计费和订阅全链。recovery account 的 current() 当前返回 null；此结论不外推为仓库毫无身份机制。 [B27](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/sidebar-tools/recovery/account.js)、[B25](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/platform/entitlement/index.js)、[D04](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/architecture/execution/subscription-entitlement.md)、[D06](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/plans/commercialization/subscription-entitlement-delivery.md) | 租户、成员、账户恢复、订阅状态、计费对账与客户自助操作。 |
| B-C15 客服知识/业务数据的云同步 | **尚未实现** | cloud-control 有远程任务/配对/授权/结果服务；本地知识工具有独立存储。没有证据表明这些构成客服知识或商品数据同步。 [B22](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/cloud-control/service.js)、[B11](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/knowledge-inbox/README.zh-CN.md)、[B13](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/web-markdown-clipper/README.md)、[D04](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/architecture/execution/subscription-entitlement.md) | 冲突、版本发布、授权过滤、删除传播、备份恢复与审计策略。 |

### Desktop 与企业知识平台

| 编号与能力 | 状态 | 已读实现与可复用点 | 关键缺口/验证界限 |
| --- | --- | --- | --- |
| D-C01 桌面窗口识别与控制基础 | **已实现未验证** | 有应用/窗口查询与实际原生控制 owner；客服通过进程、窗口、客户等边界绑定。 [D02](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/automation/window_app_query.go)、[D14](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/controlled-reply.js)、[D15](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/native-adapter.js)、[D08](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-trial-repro-20261119.md) | 当前 HEAD/全部 OS/真实商业聊天客户端未实测；不宣称 macOS 与 Windows 等价。 |
| D-C02 AI 客服六页业务 UI | **已实现未验证** | 有推荐回复、知识库、客户、商品、图片、订单六业务页与独立设置；不只是设计稿。 [D12](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/PRODUCT-ROADMAP.md)、[D13](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/README.md)、[D19](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/src/domain/business.ts)、[D20](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/src/domain/catalog.ts)、[D21](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/src/domain/customer-profile.ts) | 本轮未启动当前 UI；每页真实企业数据和客户使用量未知。 |
| D-C03 商品、订单、客户及图片业务数据 | **部分实现** | 存在店铺/实体身份、来源快照、版本、覆盖与删除、导入预览/提交、客户 Markdown 档案和通用 JSON/HTTP 适配合同。catalog 默认仍含 t1/t2/t3 与演示资料。 [D19](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/src/domain/business.ts)、[D20](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/src/domain/catalog.ts)、[D21](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/src/domain/customer-profile.ts)、[D17](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/integrations/README.md) | 真实电商平台 OAuth/API、订单状态刷新、数据责任和生产对账未证实。 |
| D-C04 知识与智能话术业务模型 | **部分实现** | 已有 FAQ/来源/适用范围、知识审核、候选和人工复制/草稿；能支持单团队试点资料组织。 [D22](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/src/domain/knowledge.ts)、[D16](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/query-api-adapter.js)、[D12](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/PRODUCT-ROADMAP.md) | 共享话术版本发布、多人协作权限、完整检索评测和独立 SaaS 知识产品未闭环。 |
| D-C05 真实 Query / RAG 接入 | **部分实现** | 已有可信本地 Query 适配器、来源/项目/请求 hash 关联及人工审核；本地 launcher 需要额外授权的 Query 源码，导入 apps/query-api 与 libs.project_knowledge。 [D16](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/query-api-adapter.js)、[D18](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/scripts/local-query.py)、[D08](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-trial-repro-20261119.md) | 不能称两仓已自包含企业 RAG；上游所有权/部署与召回覆盖质量待处理。四例不是总体准确率样本。 |
| D-C06 真实 AI 模型调用与配置 | **部分实现** | 文档有 Runtime LLM profile/caller/结构化响应/取消合同；客服 Query 实际接入有来源证据。 [D03](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/api/llm.md)、[D16](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/query-api-adapter.js)、[D18](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/scripts/local-query.py)、[D08](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-trial-repro-20261119.md) | 本轮未直接读取所有 Runtime LLM owner、调用真实 Provider 或验证成本/SLA。 |
| D-C07 自有 fixture 聊天渠道适配 | **已实现未验证** | 有固定 t1/t2/t3 客户与 fixture 消息协议的原生读取/草稿链。 [D15](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/native-adapter.js)、[D08](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-trial-repro-20261119.md)、[D13](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/README.md) | 本轮当前版本未复跑；这不是微信、飞书或电商平台正式渠道。 |
| D-C08 非 fixture 的跨平台消息接入 | **尚未实现** | ChatContextV1 和 Manual/Vision/Official 渠道分工是 PROPOSED。现有 roadmap 明确下一步 CHANNEL-R4。 [D09](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/research/ai-customer-support-channel-and-workspace-r1.md)、[D12](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/PRODUCT-ROADMAP.md)、[D15](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/native-adapter.js) | 手动上下文新合同尚未落地，个人微信 AX 可用性与实时消息感知仍不能作为首发依赖。 |
| D-C09 人工审核、失效隔离与发送保护 | **已实现未验证** | 有 PID/窗口/客户/账户/知识范围校验、迟到结果失效、已有草稿保护、发送后 UNKNOWN 不重试和独立回执逻辑。真实 Query 不能授予自动发送权。 [D14](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/controlled-reply.js)、[D16](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/query-api-adapter.js)、[D08](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-trial-repro-20261119.md) | 不等于当前真实第三方平台无错发；本轮不对安全性质作形式证明。 |
| D-C10 商业授权/设备权益基础 | **部分实现** | 存在激活/刷新/撤销、HTTPS、设备/包绑定和服务端主体认证代码；MemoryRegistry 的存在不证明生产持久化。B0/B1 包与安装历史通过。 [D25](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/pkg/entitlement/client.go)、[D26](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/pkg/entitlementservice/service.go)、[D04](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/architecture/execution/subscription-entitlement.md)、[D06](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/plans/commercialization/subscription-entitlement-delivery.md) | 完整 grant/lease、可信时间、持久化发行服务、运行期订阅及商业账户/支付仍缺。 |
| D-C11 客服组织账户、订阅计费及云协作 | **尚未实现** | 本次范围未发现客服 SaaS 账户→支付→权益→团队→知识同步的已接通链；设计把 Account/Billing/组织放在后续阶段。 [D04](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/architecture/execution/subscription-entitlement.md)、[D06](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/plans/commercialization/subscription-entitlement-delivery.md)、[D12](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/PRODUCT-ROADMAP.md) | 商业流程、租户边界、计量、退款/恢复/对账、数据治理与运维。 |
| X-C01 通用企业知识云平台 | **尚未实现** | 两仓有多种可复用局部能力，但没有证据支持统一、生产可售的企业知识云平台已存在。 [B09](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/src/model.js)、[B11](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/knowledge-inbox/README.zh-CN.md)、[D18](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/scripts/local-query.py)、[D04](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/architecture/execution/subscription-entitlement.md) | 统一数据与权限 owner、租户隔离、增量索引、删除、版本/审计、质量与成本闭环。 |

## 4. 三个必须防止的能力误判

### 4.1 真实原生运行，不等于真实商业渠道

2026-11-19 客服记录是有价值的真实 Mac 双窗证据：普通入口调用真实 Query，展开锁定来源、选用第 2 版建议、人工编辑、填入 `t1`、独立 AX 回读，`t2/t3` 为空，发送计数为 0；状态保护 gate 为 21/21。该链仍然使用自有测试聊天，`native-adapter.js` 直接定义固定三个客户。不能把它销售成已支持个人微信、旺旺、飞书或任意桌面应用。[D08](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-trial-repro-20261119.md)、[D15](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/native-adapter.js)

此前真实微信 AX 能力不足、OCR 没有稳定消息身份等记录，支持当前 roadmap 将人工提供上下文作为优先路径。平台接入需要逐个平台明确官方 API/用户授权、消息身份、读写支持、独立回执及版本维护责任；截图或文字候选无法自动获得发送授权。[D09](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/research/ai-customer-support-channel-and-workspace-r1.md)、[D12](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/PRODUCT-ROADMAP.md)

### 4.2 真实模型请求，不等于 RAG 质量通过

相同 11 月 19 日记录的四个业务案例仍是 1 通过、3 未通过：其中成功案例是资料不足时正确保持人工核实；其余出现冲突、覆盖不足或遗漏页面限定。21/21 状态保护不能抵消这项业务失败；四个例子也不能计算为有统计意义的总体准确率。[D08](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/quality/ai-customer-support-trial-repro-20261119.md)

`local-query.py` 第 359–367 行明确从另一个源码根导入 `apps/query-api` 与 `libs.project_knowledge`。两仓现有的是集成和安全审核链，不是自包含的整套企业 RAG。下一轮应定位上游 owner 与可重复的业务评测，保留原来源/覆盖门槛，不能为了可演示而放宽答案资格。[D18](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/scripts/local-query.py)、[D16](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/examples/ai-customer-support/desktop/query-api-adapter.js)

Browser 的 `model.js` 已有固定 FAQ、分词/字元检索、来源 ID 和数字一致性检查；其注释明确这不证明语义蕴含。优先复用它做有范围、有来源、需人审的 SaaS FAQ 副驾是可行假设，不意味着要把它升格成全企业文档检索平台。[B09](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/src/model.js)

### 4.3 Native 认证与 Codex 推理，不等于网页任务完整执行

桌面 R16 历史记录有真实 Codex 两轮推理、取消和 Native 认证 connected=true，但正式 Side Panel 后续 B–F 门仍 NOT_TESTED，整体 NOT_ACCEPTED。当前 `host_ai_unix.go` 说明已有受认证 AI 桥，不应误报“完全没有跨端通信”。[D05](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/integrations/browser/workflow-codex-app-server-r16-r2-macos-01a128f3.zh-CN.md)、[D23](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/internal/browserbridge/host_ai_unix.go)、[D24](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/internal/browserbridge/host_unix.go)

另一方面，WebFlow 的 `codex-local-handoff` 是独立 MCP Demo；它明确写出已安装入口所需的可信 Native Broker 尚未实现，Mac 草稿、真实 turn 与 Desktop 线程仍待测试。把这份 Demo、旧 AI 推理桥和 WebFlow CI 三段拼接，并不能得到已通过的业务闭环。[B19](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/webflow/demos/codex-local-handoff/README.md)

最新 R12.1 执行卡又明确区分 Node/源码 Chromium 与真实已安装运行：245/245、1163/1163 的 CI 成绩可引用，不能改写 `native-macos-chrome` skipped 或真实 T02–T16 待验收的状态。[B20](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/webflow/docs/execution-plan.zh-CN.md)

## 5. 商业化复用边界与首轮最小路径

| 入口/层 | 第一笔付费前优先复用 | 待需求成立后再补 |
| --- | --- | --- |
| Browser | ai-knowledge-answers、已有 ToolHost、固定 FAQ、来源审核、Provider、用户主动输入/选择与复制 | 单个真实平台授权适配、多人协作、自动写入；每项需独立用户收益与验证 |
| Desktop | 客服六页、来源与人工草稿、客户/资料本地管理；客户确有本地需求才启用 | 真实原生渠道、企业部署与平台差异；不要求每位浏览器试点用户安装 Desktop |
| Cloud | 首轮只保留收款/用量/试点交付所必需的最小记录 | 最小账号、计费、已批准团队知识、同步与治理；不提前实现全套多租户平台 |
| 公共合同 | 来源 ID/版本/适用范围、人工批准状态、请求关联、实际用量 | 所有项目统一存储、第三套 RAG、统一工作流市场、通用业务中台 |

此处是架构与商业顺序建议，不是已实现声明。现有许可证组件可复用，但它们与客服 SaaS 账户、Stripe/国内支付回调、账单对账并非同一交付物。Desktop 订阅台账里 B0/B1 的包/安装证据不能覆盖 B2–B4、B6 未启动的权益和执行要求；Browser 的 `cloud-control` 是远程任务控制，不是企业知识同步。[D04](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/architecture/execution/subscription-entitlement.md)、[D06](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/docs/plans/commercialization/subscription-entitlement-delivery.md)、[D25](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/pkg/entitlement/client.go)、[D26](https://github.com/shopable-ai/opendesk/blob/bf4f432ee814140cde16ab3960fe8e04d7302b01/pkg/entitlementservice/service.go)、[B22](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/cloud-control/service.js)、[B25](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/src/platform/entitlement/index.js)

建议首轮验证一个狭窄工作流：**客户提供已批准 FAQ/政策 → 人工提供一条实际咨询 → 匹配来源/生成候选 → 客服核对并复制 → 在原系统发送 → 记录节省时间、修改原因与是否愿意付费续用**。若客户不愿为这个基本价值付费，不应先用自动发送、多渠道或云平台增加研发量。若真实需求必须即时订单/API，则转入明确的渠道/数据集成评估，不能由演示商品数据冒充。

## 6. 真实阻塞与下一轮需取得的证据

1. **付费价值**：一名清楚是谁付款的设计伙伴、真实高频咨询及可接受价格；目前源码不提供任何营收证明。
2. **交付入口**：在选择的 Browser 或 Desktop 路径上核对当前产物身份；Browser 最新知识问答 UI 包一致性和当前安装不能跳过。
3. **知识质量**：客户独立批准的样本、来源条件与拒答标准；跟踪遗漏限定、冲突、人工修改和无依据内容，勿用状态保护测试冒充语义准确。
4. **渠道真实性**：先人工输入/复制的可工作路径，再决定是否为一个已授权正式平台开发；自动发送需更强身份与独立回执。
5. **依赖与成本**：Query 上游来源、使用许可、部署 owner、真实模型 token/延迟和人工支持时间；没有这些无法推算持续毛利。
6. **数据与安全**：最小采集范围、保留/删除、模型发送范围与授权撤销；本轮没有执行安全评估或多租户隔离验证。

以上是有依据的验证缺口，不要求本轮研究擅自改产品源码。既有 CHANNEL-R4/QUERY-Q1 与本轮商业试点应协调 owner 和依赖，不能用新任务名另起一套。

## 7. 复核与适用范围

本章仅说明56份固定提交资料的源码证据与历史验收边界。十个视角的研究质量评分、独立产品分项矩阵和修订闭环统一见[EXPERT-REVIEW.zh-CN.md](EXPERT-REVIEW.zh-CN.md)，不混同源码状态、研究质量和产品机会分。

## 8. 交接

56份固定提交来源、Git blob SHA、内容SHA256和读取区间保存在[SOURCE-REGISTER.json](SOURCE-REGISTER.json)的`repo_source_index`；27项结构化能力保存在同文件`capability_records`。原始源码不复制进本目录，固定GitHub URL为复核入口。

审计冻结代码基线与研究文档提交是两个身份。后续代码发生变化时应追加新观察，不把本轮“未验证”状态静默改成历史“通过”。正式交付入口见[README](README.md)，下一轮唯一执行目标见[NEXT-ACTIONS](NEXT-ACTIONS.zh-CN.md)。

## 9. 提交前并行增量：保留新证据，不重贴验收

提交前发现Browser已前进至`5d527a021a0f971609f7516a31b6b3ef0b48e473`，Desktop至`3de05fc09dde5296c90393ef7b320033514e493d`。核对变更清单并对以下五份来源做窄范围补读；上述56份基线、27项判定和评分仍保留，新增证据不等于本轮原生测试。

| 新来源 | 核读范围及结论 |
| --- | --- |
| [并行研究种子](https://github.com/shopable-ai/opendesk-browser/blob/5d527a021a0f971609f7516a31b6b3ef0b48e473/docs/research/ai-business-intelligence/README.zh-CN.md) | 当时为8条/0深析；后续13186ef8已变为完整51族报告，最新全文保留并加整合导读 |
| [知识助手产品参考](https://github.com/shopable-ai/opendesk-browser/blob/5d527a021a0f971609f7516a31b6b3ef0b48e473/projects/ai-knowledge-answers/docs/PRODUCT-REFERENCES.zh-CN.md) | 新研究与渠道/知识线索，不代表实现或许可审计完成 |
| [WebFlow配置](https://github.com/shopable-ai/opendesk-browser/blob/5d527a021a0f971609f7516a31b6b3ef0b48e473/projects/webflow/tool.config.json) | 当前版本1.0.1，委托任务仍为固定搜索任务；旧CI不转记新包PASS |
| [WebFlow UI](https://github.com/shopable-ai/opendesk-browser/blob/5d527a021a0f971609f7516a31b6b3ef0b48e473/projects/webflow/src/ui/main.js) | 局部核对创建/导入/验证/运行与Codex提示词；预览未接真实跨聊天执行，B-C10/B-C12仍部分实现 |
| [Desktop生态研究](https://github.com/shopable-ai/opendesk/blob/3de05fc09dde5296c90393ef7b320033514e493d/docs/research/desktop-automation/2026-11-30-ecosystem-evolution-r1.md) | 核读第1–3节，区分以下受控历史成功与旧适配器风险 |

**已有窄场景跨端任务成功。** Desktop研究记录2026-11-23两次受控Recipe→已安装Browser Task查单，读取同Run持久结果、确认资源释放并写桌面文件。不能概括成“两端只有配对、没有任何任务交接”。该受控开发包的固定查询任务仍不同于ChatGPT/WebFlow→本地Codex→业务结果回填，也不同于真实客服渠道、普通网站和生产分发。

**旧适配器存在状态投影风险。** 同份报告记录旧`browser-source-adapter.js`把OUTCOME_UNKNOWN、NOT_DISPATCHED、FAILED_CONFIRMED投影为confirmed/SUCCEEDED。所证是投影不保真，尚未证明真实误操作、下游必然误判或现行Task链失效。沿既有生态任务核活动消费者，再决定修复或停用；不能以这层投影作为付费业务成功的唯一回执。本研究不扩大实现范围。

以上引用的是固定研究记录，本轮没有下载全部旧运行证据或复跑现场。所有并行代码、配置及文档提交完整保留，正式研究从最新已核分支HEAD快进追加。

## 10. FAQ容量与语言路由追加核对

以下是冻结源码的定向补读，不增加27项能力计数、不升格当前运行状态。


任务：OD-AI-BUSINESS-INTELLIGENCE-R1。性质：只读静态核对，不全量重审、不重跑产品、不改分、不写远端。

**结论：现有FAQ模型必须同时满足整库≤20条及规范化JSON的UTF-8字节数≤8192；5–10个意图不能保证放得下。非精确纯英文的限制主要来自可信接待链的中文主题过滤，通常是NO_MATCH，并非一律被判为greeting。手动问答直接走model.lookup，须与接待链分别验收。**

### 1. 证据版本与范围

本次读取本地冻结的 [src/model.js](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/src/model.js)，Git blob `752b91ea8d98f7da10e9d8902e3629bef69df58c`；为追踪语言路由，仅补读同一冻结提交的三个实际调用文件：

- [trusted/multi-intent.js](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/trusted/multi-intent.js)，blob `82d4b49d194783e04844e36df78d757955e31378`。
- [trusted/local-test-runtime.js](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/trusted/local-test-runtime.js)，blob `2605e9d4825f3d95140a1eaccc73c1cc62ee6cda`。
- [trusted/host.js](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/trusted/host.js)，blob `02bdd31fdcb2292196c849bd0a4c13e9bde78c0c`。

这里没有重新审计或测试并行发布 `13186ef8...` 的全部源码。实际试点选择新HEAD时，须把这四个文件及对应产物身份做差量核对；不能仅因研究文档发布就认为限制已修复。

### 2. 容量：哪些是直接代码事实

| 限制 | 精确代码含义 |
| --- | --- |
| 整库条目数≤20 | `library()` 拒绝 `items.length>20`；已停用条目也计数，不按scope另分20条。CSV另外提前拒绝超过20行。 |
| 整库≤8192 UTF-8字节 | `size()` 是 `TextEncoder().encode(JSON.stringify(o)).byteLength`；`library()` 对规范化后的 `{version:1,items}` 判断 `>8192`。8192恰好允许。 |
| 计入哪些内容 | 包含JSON字段名、结构符号、ID、问题、全部aliases、答案、scope、enabled；不是8192个汉字，也不是每条8192字节。 |
| 单条问题≤180、答案≤1200 | 使用JS字符串 `.length`，精确说是UTF-16代码单元上限，不是token数，也不是总容量保证。 |
| 每条aliases≤8，每个≤180 | 同义问题会占整库字节；按规范化后去重，不能靠重复alias扩大容量。 |
| scope≤60 | 仍占整库字节；查询按scope精确相等过滤，跨scope不自动回退。 |
| 输入问题≤300 | `lookup()` 的问题校验；不是可以任意粘贴一整段工单历史。 |
| 导入文本≤65536字节 | JSON/CSV解析先限制输入文件大小，但解析后仍必须满足20条与8192字节，64KiB不是可用知识库容量。 |
| 固定schema | 条目只允许id/question/aliases/answer/scope/enabled；未知字段被拒绝。不能未经实现把sourceUrl、文档全文、版本等任意字段塞进现有条目。 |

**命名纠正：** 当前所读 `src/model.js` 没有名为 `MAX_ENTRIES` 或 `STORE_BYTE_LIMIT` 的常量；代码直接使用20和8192字面量。并行报告用这两个名字描述限制时可以理解为说明标签，但不能称它们就是本文件的符号名。

因此“20条，每条可存1200汉字”是错误组合推断；条数、字段长度和整库字节必须全部通过。5–10个意图若有较长中文政策、多个别名或多个条件条目，仍可能超过8192字节。实际答案不得为挤进容量而删掉退款、版本、权限、套餐等必要限定。

依据：[model.js](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/src/model.js) 的 `row/library/size/lookup/parseJson/parseCsv`。上述为静态代码事实；本轮没有做Chrome存储、导入UI或当前安装包运行验证。

### 3. 语言路由：要区分两条链

#### 3.1 基础模型与手动问答

`model.lookup()` 没有greeting状态。它按问题或alias规范化后精确匹配，单一命中给 `ANSWERED_FIXED`；歧义给 `AMBIGUOUS`；否则词法检索给 `RETRIEVED_ONLY` 或 `NO_MATCH`。

分词支持汉字双字词及Unicode字母/数字词项，因此**基础模型并非只能识别中文**。但它没有跨语言语义检索或英文词形还原保证；普通词项匹配不等于正确理解。检索候选最多3条，需score≥0.25且coverage≥0.3。规范化有大小写、NFKC、空白及部分尾部标点处理，不能笼统宣称所有标点变体都精确等价。

`trusted/host.js` 的手动 `prepare()` 直接调用 `model.lookup()`；没有先调用中文主题过滤。因此不能把接待路由的英文限制直接扩大为“所有手动英文问题都失败”，也不能因此直接承诺手动英文回答质量通过。实际Provider与当前UI仍须验收。

#### 3.2 本地客服接待/多问题路由

`local-test-runtime.js` 的 `analyze()` 调用 `planCustomerMessage()`，随后会进入 `sourceCandidates()`：

- 精确 `ANSWERED_FIXED` 或 `AMBIGUOUS` 结果直接保留。
- **非精确**结果的 `topicTerms()` 只从至少两个连续汉字提取双字主题词，忽略纯英文主题词。
- 没有这类主题词时，候选被压为 `NO_MATCH` 且sourceIds清空；所以原词法模型可能检索到英文候选，接待链仍会拒绝它。
- 该问题也可能影响中文混合技术术语，例如只有一个汉字实词加API/SSO，去除疑问词后不足两个连续汉字的句子；这不是“纯中文就天然安全”的证明。
- 主题家庭、退款时长和实时业务拦截主要是中文规则。不能据此宣称英文订单/退款风险识别已与中文等价。

准确状态需看句子：

| 输入类别（静态分支推导，非本轮运行结果） | 接待链可推导结果 |
| --- | --- |
| 与英文知识问题/alias规范化精确相同，scope匹配 | 可以保留ANSWERED_FIXED；不是所有英文都失败 |
| 单条非精确纯英文业务问题、无问候前缀 | 通常NO_MATCH，空答案 |
| Hello/hi前缀后仍有非精确英文业务问题 | 仍保留业务part；可为PARTIAL_REVIEW_REQUIRED且空答案，不是纯问候答案 |
| 只有hello、hi、你好等被匹配的问候 | GREETING_ONLY，固定中文问候模板，仍需人工确认 |
| 英文与中文混合问句 | 按实际汉字主题词、scope、alias及业务规则决定，不可概括为必成功或必失败 |

**结论：** “非精确纯英文接待存在已知路由限制”有源码依据；“所有非精确英文都走greeting”不符合已读代码。若并行报告只说“英文路由未验证/受限”，该说法应保留，不能把本次纠正反向写成“英文已支持完备”。

另有独立预算：单条客户消息最多4个业务意图、每个子句≤180、整条输入≤300；可选自动AI意图上限2。**首轮知识库覆盖5–10种意图，不表示单条消息能同时处理5–10意图。** 本地测试监听的10分钟/20条消息限额又是第三种限制，不等于知识库20条或商业生成额度。

依据：[multi-intent.js](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/trusted/multi-intent.js)、[local-test-runtime.js](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/trusted/local-test-runtime.js)、[host.js](https://github.com/shopable-ai/opendesk-browser/blob/20024a17f31843ac41815638dbebec9d71d55626/projects/ai-knowledge-answers/trusted/host.js)。

### 4. 5–10意图中文B2B SaaS试点的前置验收

这些是下一轮的最小前置门，不是本轮已通过项；无需为此扩为通用多语知识平台。

1. **固定实际入口和产物。** 明确本轮走手动问答还是接待路由；记录当前commit、这四个文件及包/加载身份。不能用手动问答结果替接待路由背书，也不能用旧fixture代替实际用户路径。
2. **先用真实批准资料做容量试装。** 将5–10种意图整理成必要的FAQ/条件条目，记录条数和规范化JSON UTF-8字节数，必须同时≤20与≤8192；导入后读回、重开、修改及导出保留完整政策限定。边界失败须清楚报错、旧库不损坏，不能静默截断。不能满足就缩小范围、调整交付方式或提出独立容量改动，不伪装可装入。
3. **来源与版本可核对。** 知识schema没有任意文档字段。使用实际已有展示能力或单独的获准材料清单核对FAQ ID、原政策和版本；不能把只显示ID的草稿称为已完成全文来源治理。
4. **每个意图测精确、别名和留出改写。** 覆盖中文问句、常见标点、真实混合术语（API/SSO/SDK、套餐名）、问候+业务、scope错误与同名条目冲突。设置题不混入留出集，记录可答覆盖率、拒答原因、重大错误和净审核时间。
5. **语言超范围必须显式。** 首轮可限定中文；一旦真实客户有英文问题，不得默默丢到问候。纯问候、英文精确alias、英文非精确、中文混合英文各独立记录。未通过时转人工或缩小合同范围；不宣称双语能力。人工直问路径与接待路径分别记录结果。
6. **测试当前中文规则对SaaS是否适配。** 配置、套餐、版本/权限和退款问题必须保留条件；排查电商导向规则的误拦/漏拦，尤其“我的订单/退款”“如何用API”“怎么配置SSO”等。无实时数据时不可承诺真实账户状态。
7. **先证明一条有来源可用草稿，再扩样本。** 实际Provider数据范围获准、来源支持答案、人审、不覆盖旧稿、只复制不假报发送。UNKNOWN不重放。未达门槛可做资料整理/人工验证服务，但不得称已售出成熟自动客服软件。

本补充不调整机会分或95分目标。它把先前“可复用FAQ基础”的表述进一步收窄为有容量、语言和入口边界的能力；真实可收费程度仍取决于这一最小试点是否通过。

