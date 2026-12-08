# OpenDesk Browser · Commercial Skills 直接采用与商业执行约定

> 任务：OD-COMMERCIAL-SKILLS-ADOPTION-R2.3  
> 决策日期：2026-12-08  
> 状态：ADOPTION_DECIDED / LOCAL_INSTALL_PENDING  
> 目的：直接复用成熟 Marketing Skills，服务 OpenDesk Browser 的客户获取和商业收入；不再把 Skill 质量审计当作主任务。

## 1. 纠正历史概念

之前所称的“13 个 Marketing Skills”不是 13 个已经安装在 OpenDesk 本地的 Skill 文件，而是历史登记在：
- `docs/research/market-intelligence/growth-intelligence/data/skill-audit.csv`
- `docs/research/market-intelligence/growth-intelligence/data/skill-adoption-matrix.csv`

的 13 项第三方技能清单。它们只是上游项目的一个历史子集，不是完整库，也不是现行本地安装清单。

当前 OpenDesk 仓库的 `.agents/skills/` 才是唯一现行 Agent Skills 入口，其中有 8 个 OpenDesk 自有活跃 Skills，另有一个 Marketplace 预留目录：
- `opendesk-extension-runtime`
- `opendesk-extension-ui`
- `opendesk-sidebar-tool-dev`
- `opendesk-sidebar-tool-package`
- `opendesk-script-authoring`
- `opendesk-program-publish`
- `opendesk-trusted-sidebar-feature`
- `opendesk-ui-preview`

这些技能属于 OpenDesk 工程与产品交付能力，不能删除或被 Marketing Skills 替代。

## 2. 直接采用的第三方上游

- 仓库：[coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)
- 当前核查版本：`b985a4d730746020a35e0cc5b40b41ce09b296d4`
- 当前上游 `skills/` 目录：53 个 Skill 目录。
- 固定历史版本：`2bf95edb4ebd37198ab7fd18b99ba95c2145ec64`，只用于解释历史 13 项记录，不再作为新采用版本。
- 上游根目录 LICENSE：MIT；复制/安装时保留许可声明。
- 官方安装说明：[README Installation](https://github.com/coreyhaines31/marketingskills#installation)。

**采用决定：直接采用上游完整 53 个 Marketing Skills，不再先做 13 项质量审计、A/B 对照或 95 分准入。** 上游 Skills 按任务触发使用，不要求每次研究都运行全部 53 项。

## 3. 本地安装方式与目标位置

推荐在 OpenDesk Browser 仓库根目录，通过官方 Skills CLI 安装：

```bash
npx skills add coreyhaines31/marketingskills
```

官方 README 将此命令定义为安装全部 Skills；通用 Agent Skills 目录为 `.agents/skills/`。官方亦提供 Clone and Copy 方式：将上游 `skills/*` 复制到项目 `.agents/skills/`。

安装要求：
1. 先查看当前 `.agents/skills/`，确认原有 8 个 `opendesk-*` 目录与 README/UNIVERSE 不受覆盖。
2. 53 个上游 Skill slug 与现有 8 个 OpenDesk Skill 不冲突时，直接安装完整集合。
3. 保留上游 MIT LICENSE 和来源记录；不把第三方 Skills 改写成 OpenDesk 自有原创。
4. 安装后记录实际安装数量、来源 commit、安装路径和命令结果。未运行安装命令前，状态必须写 LOCAL_INSTALL_PENDING，不得声称已经安装。
5. 若官方 CLI 交互与当前环境不兼容，使用官方 README 的 Clone and Copy 方式；不要另造安装器。
6. 不删除 `skill-audit.csv`、`skill-adoption-matrix.csv`，保留为历史 13 项研究记录；不要把它们继续称为本地已安装技能清单。

## 4. 使用原则：技能服务于商业结果

使用 Skill 时：
- 根据当前任务选择相关 Skill，读取完整 `SKILL.md` 和它明确引用的必要 references/scripts/templates。
- 直接按其工作流开展任务，不再先做一轮技能质量评审。
- 有真实可用工具就使用；缺少账号、API、权限或预算时，用现有公开搜索/手工流程继续，并标记缺失，不让任务停摆。
- Skill 是工作方法，不是市场事实来源；预算、报价、流量、成交和收入仍必须有可追溯证据。
- 不将上游工具推荐视为必须采购；优先使用已有工具和免费公开来源。
- 不因为拥有 53 个 Skills 就同时运行 53 个；按任务调用。

建议的商业任务路由：
| 当前任务 | 优先使用的 Skills |
|---|---|
| 竞品增长、商业模式和公司发展路径 | `reverse-engineer-marketing`、`competitor-profiling` |
| 真实买方需求、公开采购和痛点 | `customer-research`、`prospecting` |
| 企业服务包装、定价和报价 | `offers`、`pricing` |
| 服务方案、项目提案、销售材料 | `sales-enablement`、`cold-email`（仅起草，不擅自发送） |
| SEO、目录曝光、内容获客 | `seo-audit`、`content-strategy`、`directory-submissions`、`programmatic-seo` |
| 合作、推荐、联盟和社区 | `co-marketing`、`referrals`、`community-marketing`、`influencer-marketing` |
| 商业执行计划和收入运营 | `marketing-plan`、`revops`、`analytics`、`attribution` |
| 可重复研究与营销检查 | `marketing-loops`（先设计；调度需另行授权） |

## 5. 当前商业优先级

沿用现有 U1–U4 四大产品宇宙，不建立第二套战略框架，不擅自修改唯一 OPP/EXP 账本。

现有研究优先验证：
1. U4：MV3 Reliability——扩展迁移、故障修复、权限审计、兼容性和持续维护。
2. U4：Browser Workflow Pilot——针对一个明确业务流程，交付扩展 + API/Workflow + 人工确认 + 审计回执。
3. U4/U1：AI Browser Agent Engineering——企业网页自动化、权限、数据边界和人工审批。
4. U2：把重复出现且可标准化的工作流产品化。
5. U3：有真实活跃用户和库存后，再验证扩展 UI 赞助推荐、SEO/目录和联盟获客；不先建设广告交易平台。

以上是沿用 R2 证据的验证顺序，不代表已获得订单，也不改变历史决策状态。

## 6. 不再执行的事项

- 不再要求完成 13 项 Skill 的逐个质量审计。
- 不再做“普通 ChatGPT vs Skill”A/B 作为商业执行前置门槛。
- 不再建立重复的商业情报 Skill 或第二套营销框架。
- 不因上游 Skill 有可选付费工具就购买 API。
- 不未经授权联系客户、发送邮件、注册竞品、发布内容、投放广告或付款。
- 不把公开需求、预算、供应商自述或访问量包装成实际成交和收入。
- 不为达到 95 分而拖延真实商业验证。

## 7. 状态

- 第三方上游：已确定直接采用完整 53 项。
- OpenDesk 自有 8 项：保留。
- 历史 13 项：仅保留为历史登记，不删除。
- 本地安装：待本地 Codex 在仓库根目录执行官方安装命令并回报真实结果。
- 商业研究：继续使用 Skills 推进客户、报价、获客和收入验证。
