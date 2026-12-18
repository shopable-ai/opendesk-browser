# OpenDesk Browser · Skill 宇宙与创建准入（2026-10-14）

**定位：技能规划登记簿，不是另一个 SDK、Runner 或 UI Design System。** 现行五 Tab/产品术语由 [R4 产品规格](../../docs/product/sidebar-ui-spec.zh-CN.md) 唯一定义；下面初建时的评分不表示当前产品已完成原生验收。 实际规范继续由 `AGENTS.md`、`docs/api/`、`docs/architecture/`、`docs/framework/testing-guide.md` 等现有权威拥有。每次提出新 Skill 时，先在此表核对重复和已有实现，再决定 **新增 / 扩展已有 / 暂缓**。

## 一、为什么需要统一宇宙

初建时有 4 个技能负责脚本、发布、沙箱应用和第一方可信业务；之后新增 UI、Runtime。本次根据可复用的独立 JSON 构建/校验/交付合同，增加一个打包 Skill，**当前八个扩展开发 Skill（含 Preview Contract R1）**，另有一个市场发行候选 Skill。保留原有稳定 slug，在线发行保留不参与路由的预留目录。历史缺口是两类**扩展维护者**的稳定工作流：

- **扩展内置界面开发**：创建/修改“我的、扩展、工作流、开发、云控”五个正式 Tab 的列表、详情、表单、折叠内容与返回，不应每次重新发明样式。
- **Chrome MV3 多世界工程**：分清 Background / Content Script / MAIN / Page USER_SCRIPT / Controller Worker / trusted Side Panel / Native Go，避免业务/权限/生命周期混写。

这是**技能触发与执行约束**问题，不是缺另一套规范。已存在 [R27](../../docs/architecture/ui-layout-conventions-r27.zh-CN.md)、[R28](../../docs/architecture/sidebar-multi-section-tab-contract-r28.zh-CN.md)、[R30](../../docs/architecture/sidebar-design-system-r20.zh-CN.md)；新技能**必须引用**，不得重复定义颜色或间距系统。

## 二、独立评分规则（创建价值，不是产品质量）

每个候选分别打分且留存决策，满分 100：

- `F`：跨项目复用频率，0–25；
- `I`：失败风险与用户影响，0–25；
- `B`：职责可区分、不与已有 Skill 重叠，0–20；
- `T`：能否形成明确步骤、实际测试和失败门槛，0–20；
- `C`：维护成本/长期简洁性，0–10。

分数 `F+I+B+T+C` 是**新增独立 Skill 的价值预评估**。它不代表该 Skill 文档质量、代码完工百分比、UI 专家评分或 Chrome 实测 PASS。

准入门槛：`≥95` 且边界清楚、有真实入口/测试、不会造第二套权威，允许本轮新增；`85–94` 先增强对应既有 Skill 或等待新的重复失败证据；`<85` 默认不新增。**门槛不是机械批准**：如果候选与已有核心 Skill 重复，即使 ≥95 也合并而非创建；已存在的 Skill 不再重复创建。新增后还要完成静态检查及后续真实变更的原生验收。

## 三、现行工程 Skill

| Skill | 主要用户意图 | 当前决策 |
| --- | --- | --- |
| `opendesk-script-authoring` | 开发 Tab 编写 JavaScript / React / Vue、Controller/Page 试运行 | 已存在，保留 |
| `opendesk-program-publish` | 本地项目、冻结 Candidate、安装/升级/发布及结果归属 | 已存在，保留 |
| `opendesk-sidebar-tool-dev` | Sidebar App 的 UI、业务源码、开发预览与沙箱交互 | 已存在，保留 |
| `opendesk-sidebar-tool-package` | Sidebar Tool v1/v2 的统一编译、可导入 JSON、项目目录安装包一致性、离线发行与本地安装验收 | **本轮正式新增**；不管理在线市场上架 |
| `opendesk-trusted-sidebar-feature` | 随扩展发布的 Time Review/Stay Focus 等第一方可信业务与最小解耦 | 已存在，保留 |
| `opendesk-extension-ui` | 五 Tab、扩展中心统一列表/详情/安装管理 UI | 已存在，保留 |
| `opendesk-extension-runtime` | MV3、WXT、SDK/Host/Authority 多世界工程 | 已存在，保留 |
| `opendesk-browser-release` | GrayDove Standard 扩展本体升版、隔离生产打包和 Chrome 商店发行 | 既有发布技能迁入本仓库，复用 CWS 打包和验收入口 |
| `opendesk-ui-preview` | ChatGPT 设计预览套件与已安装工具同源 HTML/Mock/新鲜度合同 | 已存在，扩展正式源码通道；不新增第二套 UI Skill、CSS 或运行权限 |
| `opendesk-marketplace-release-candidate` | 复用原市场构建器，隔离构建、保留固定历史及公开读取验证 | 市场管理员候选交接 |

## 四、历史候选评分与当前处理

| 候选 Skill / 能力域 | F/25 | I/25 | B/20 | T/20 | C/10 | 独立得分 | 结论 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `opendesk-marketplace-release-candidate`：隔离构建和发行读回 | 24 | 25 | 20 | 19 | 8 | **96（准入预评估）** | 正式包到站点的独立职责；1.0.11 候选、固定下载和失败重试已复跑，正式渠道另行验收 |
| `opendesk-ui-preview`：设计稿和正式同源工具的两级 HTML 预览、样式漂移防护 | 25 | 25 | 19 | 20 | 8 | **97（准入价值，非产品验收）** | 复用现有 Preview Kit，新增生产包同源入口与契约；真实 Chrome 仍需单独验收 |
| `opendesk-sidebar-tool-package`：独立 JSON 构建/同步/版本/原生安装验收 | 25 | 25 | 19 | 19 | 8 | **96** | **本轮新增**；实际单一打包器、版本保护与测试合同，和源码创作明确分离；静态规划评分不是实测成功率 |
| `opendesk-extension-ui`：内置 Tab/列表/详情/表单/排版 | 25 | 25 | 20 | 19 | 9 | **98** | **已创建**（初建评分） |
| `opendesk-extension-runtime`：MV3 多世界、WXT/Host/Authority | 25 | 25 | 19 | 18 | 9 | **96** | **已创建**（初建评分），与 UI 分开 |
| `opendesk-ui-visual-acceptance`：缩放/主题/键盘/截图 | 24 | 25 | 15 | 20 | 8 | **92** | **融合到 extension-ui**，先不增独立技能 |
| `opendesk-browser-sdk-contracts`：官方 API/SDK 清理 | 23 | 24 | 17 | 18 | 8 | **90** | 待 R10.x API 稳定再评估；本轮融合 runtime |
| `opendesk-ui-accessibility`：焦点、ARIA、键盘与 WCAG | 24 | 25 | 13 | 20 | 8 | **90** | 融合到 extension-ui 验收，不造第三套 UI 规范 |
| `opendesk-extension-release`：WXT 构建/签名/包验证/商店 | 22 | 23 | 16 | 19 | 8 | **88** | 融合 runtime+testing-guide；有独立发行工作流时复评 |
| `opendesk-extension-test-debug`：CI/原生 Chrome 故障闭环 | 23 | 23 | 15 | 20 | 7 | **88** | 使用 `testing-guide.md` 与 runtime/UI 内测试流程 |
| `opendesk-extension-security`：权限/CSP/跨域/撤权 | 24 | 25 | 12 | 18 | 7 | **86** | 融合 runtime 和 trusted-feature；独立审计职责成熟后复评 |
| `opendesk-tab-navigation`：Tab → Index/Detail/Form 状态机 | 25 | 24 | 8 | 20 | 8 | **85** | 融合 extension-ui/R28；拒绝重复“导航 Skill” |
| `opendesk-marketplace-page`：历史「发现」/应用市场列表、详情 | 22 | 22 | 15 | 17 | 8 | **84** | 复用 extension-ui；安装/分发仍属现有 Market 合同 |
| `opendesk-schedule-plan-ui`：我的 → 定时计划专用 UI | 24 | 25 | 6 | 19 | 9 | **83** | 作为 extension-ui 首个验收案例，不新建 |
| `opendesk-design-token-css`：统一样式、Tailwind/间距 | 25 | 24 | 6 | 19 | 8 | **82** | R27/R30 唯一权威，extension-ui 负责执行 |
| `opendesk-native-mcp`：Go/Node Local Dev 配对/文件 | 22 | 24 | 9 | 18 | 8 | **81** | 先扩充 program-publish/runtime，不建第二套入口 |
| `opendesk-options-settings`：扩展 Settings/配置页面 | 23 | 22 | 8 | 19 | 8 | **80** | 复用 extension-ui 的按界面分类规则 |
| `opendesk-form-controls`：表单字段/折叠/错误提示 | 23 | 23 | 7 | 19 | 8 | **80** | 复用 extension-ui/R27；不独立定义 CSS |
| `opendesk-scheduler-runtime`：定时执行/Alarms/Stop | 22 | 23 | 9 | 18 | 7 | **79** | 先复用现有 Task/RunHost/runtime 规范 |
| `opendesk-stay-focus`：单功能专用技能 | 23 | 24 | 5 | 18 | 8 | **78** | 复用 trusted-sidebar-feature，不按产品无限拆分 |
| `opendesk-react-only`：React 单独代码技能 | 23 | 21 | 4 | 18 | 8 | **74** | 由 script-authoring / sidebar-tool-dev 按运行环境路由 |
| `opendesk-vue-only`：Vue 单独代码技能 | 23 | 21 | 4 | 18 | 8 | **74** | 同上，不建 |

分数是在**当前仓库和已知实际反复问题下的专家预测**，不声称经过独立用户访谈或量化生产事故统计。主要价值是能解释“为什么建/为什么不建”，未来新证据允许逐项调整评分与结论，不整体修改其它候选的分数。

### 市场发布预留：未激活，不参与正式 Skill 路由

- 未来预留名称：`opendesk-marketplace-publish`，文件只存在于 [RESERVED.md](opendesk-marketplace-publish/RESERVED.md)；**当前不创建 `SKILL.md`**，不计入可用 Skill。独立发布流程将涉及作者身份、包上传、审查、线上分发、签名、撤销、正式 HTTPS 与可证明的服务器回执，现有 Catalog/R5 网页有限交接不满足上线前置条件。
- 这是 **FUTURE_SCOPE / BLOCKED** 的职责占位，不是声称当前产品已完成、发布功能 96/100 或可被 Agent 执行的能力。真正开发时按本页 95+ 准入重新评分并完成源码测试，不能以预留名直接启用发布。
- UI 的市场列表/详情继续由 `opendesk-extension-ui` 负责；官方离线来源与本地包由 `opendesk-sidebar-tool-package` 负责；本地网页候选由 `opendesk-marketplace-release-candidate` 负责；可信安装与权限由已有 Runtime/Host 负责，避免市场形成第二条执行授权链。

### Extension Center R4 的唯一触发边界

- 「扩展」统一列表、搜索、筛选、类型标签、详情、安装管理 UI → `opendesk-extension-ui`。
- 「扩展」中创作 Sidebar「应用」的源码/iframe UI → `opendesk-sidebar-tool-dev`；构建与校验 `.opendesk-tool.json`、本地导入更新、官方离线固定资源 → `opendesk-sidebar-tool-package`，继续复用唯一打包器及 `opendesk.sidebar-tool.v1/v2` 合同。
- Page 网页增强源码 → `opendesk-script-authoring`；冻结验证、正式安装和发布 → `opendesk-program-publish`，保留 Page USER_SCRIPT 与 Installed/Authority。
- Controller 自动化任务源码 → `opendesk-script-authoring`；正式安装与发布 → `opendesk-program-publish`；任务在「我的」。
- 后台/Content Script/跨世界 Host 及浏览器 SDK → `opendesk-extension-runtime`；静态第一方功能的业务代码 → `opendesk-trusted-sidebar-feature`。

## 五、历史约束实例：我的 → 定时计划

R1 历史审计时 `src/ui/tool.html` 已有 `#workbench-tasks` / `#scheduled-panel`，计划 Index、Form、Manager 与独立 runner；当时记录过计划卡片的信息密度问题。**该历史观察不代表当前最新实现仍存在同一缺陷**，必须重新读取真实源码与验收记录。

UI Skill 的历史验收起点（需按当前代码复核）：

1. 按 R28/R30 先绘制真实导航：`我的 Tab → 定时计划 Index → （必要时）单计划 Detail → 编辑/创建 Form → 返回`，不能新建一层全局 Tab。
2. Index 以“计划名称、下次执行时间、频率、状态、1–2 个高频操作”为主；历史/完整版本/删除确认移往合法的 Detail/辅助入口，保留原 `scheduleId/generation`、Host/Stop 与撤权。
3. 头部优先 `od-page-head/title/actions`，折叠标题用 `od-disclosure`；以 `src/ui/design-tokens.css` 为唯一 token，不为“计划”重定义一组间距、颜色或按钮。
4. 测试空/一/二十条、20+ 历史、计划修改未保存、暂停/恢复/删除、无 Host/UNKNOWN、320px/200% zoom、深色、真实键盘和焦点。实际 Chrome 身份与测试证据独立记录。

**状态：此处是历史验收要求；R4 现行导航由 `tool.html` 和本页开头链接决定。静态 Skill 修改不代表真实 Chrome 已验收。**

## 六、防止 Skill 目录无限膨胀

- 每个技能必须：非重叠触发、真实源码入口、引用唯一权威、至少一个失败/验证场景、维护人或归属范围；
- 一次新需求先查本目录“已存在”和候选评分，能补原技能即不增新技能；
- 创建新 Skill 时同步 `.agents/skills/README.md`、本宇宙及对应专属工作流；预留目录只能有 RESERVED.md，不得被当成真实 SKILL.md 或假装远端发布成功；
- 自动化测试核对目录 slug/frontmatter、README 路由、宇宙登记及新 Skill 的关键引用；这只是 `DOC_STATIC_PASS`；
- 每次真实产品 UI 变更才执行相关源码测试、构建和原生 Chrome 视觉/行为验收。`95` 作为实际质量门槛不能靠 Skill 自评或静态检查代替。


## 七、第三方 Marketing Skills 采用（不进入第一方 95 分新增准入）

OpenDesk 工程 Skills 与第三方商业营销 Skills 是两类不同资产：
- 第一方 `opendesk-*`：定义 OpenDesk Browser 自身开发、权限、运行、预览、打包和发布规范，继续按本宇宙管理。
- 第三方 Marketing Skills：直接复用成熟营销/商业工作方法，不重写、不逐个做本宇宙的独立 Skill 创建评分。

采用来源：[coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)，当前核查 commit `b985a4d730746020a35e0cc5b40b41ce09b296d4`，包含 53 个 Skill 目录。官方项目级安装命令：`npx skills add coreyhaines31/marketingskills`，目标位置为 `.agents/skills/`。

安装前后必须保留现有第一方 Skill；第三方 slug 不与 `opendesk-*` 冲突。保留上游 MIT LICENSE 和来源版本。未实际执行安装命令前标记 `LOCAL_INSTALL_PENDING`，不得把安装计划写成安装成功。

第三方 Skills 按当前任务自动选择和使用，不要求每次加载全部 53 项。缺少付费 API、账号或权限时，使用现有公开来源继续完成研究并标明限制；不得因 Skill 推荐而自动采购工具、联系客户、发送邮件、发布内容或花费预算。

历史 13 项 Marketing Skills 仅为过去的筛选记录，见 Growth Intelligence 的 `skill-audit.csv` 和 `skill-adoption-matrix.csv`；它们不是本地安装清单。无需删除历史记录，也不再要求执行 13 项质量审计/A-B 测试。
