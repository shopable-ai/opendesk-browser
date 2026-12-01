# TabDepot · 标签仓｜市场研究决策备忘录

**任务 ID：** OD-TABDEPOT-MARKET-INTELLIGENCE-R1  
**研究截止日期：** 2026-12-01  
**本文件性质：** 项目级决策摘要 / 后续研发交接，不是正式需求变更  
**品牌候选：** TabDepot · 标签仓  
**现有项目 ID：** `tab-shelf`（固定，不因品牌候选改变）  
**现有业务目录：** `projects/tab-depot/`（研究基线使用 `projects/tab-shelf/`）  
**完整研究目录：** `docs/research/tab-depot-market-intelligence/`

---

## 1. 给后续 AI / Codex 的首要指令

开始任何 TabDepot 产品设计、需求修改或代码实现前，先阅读：

1. 本文件：`projects/tab-depot/MARKET-RESEARCH-DECISIONS.zh-CN.md`
2. [现有正式需求](REQUIREMENTS.zh-CN.md)
3. [市场研究状态与未完成任务](../../docs/research/tab-depot-market-intelligence/RESEARCH-STATE.zh-CN.md)
4. [市场全景报告](../../docs/research/tab-depot-market-intelligence/01-market-landscape.zh-CN.md)
5. [竞品及用户规模数据表](../../docs/research/tab-depot-market-intelligence/02-competitor-database.zh-CN.md)
6. [竞品功能对比矩阵](../../docs/research/tab-depot-market-intelligence/03-feature-matrix.zh-CN.md)
7. [用户评价与痛点](../../docs/research/tab-depot-market-intelligence/04-user-reviews-pain-points.zh-CN.md)
8. [产品定位](../../docs/research/tab-depot-market-intelligence/07-tabdepot-positioning.zh-CN.md)
9. [MVP 优先级与路线图](../../docs/research/tab-depot-market-intelligence/08-mvp-priorities-roadmap.zh-CN.md)
10. [专家评分与反方审计](../../docs/research/tab-depot-market-intelligence/10-expert-score-opposition-audit.zh-CN.md)

不得重新进行已完成的品牌命名讨论；不得把本备忘录中的待验证假设直接当作已批准需求；不得因为竞品有某功能就自动给 TabDepot 增加该功能。

## 2. 产品身份与边界

- 对外品牌候选：**TabDepot · 标签仓**。
- 当前仓库项目 ID 仍为 `tab-shelf`。
- 业务目录已迁至 `projects/tab-depot/`，项目 ID 保持不变。
- 历史文档、预览文件和现有 ID 不做批量重命名。
- 本轮市场研究只新增研究资料，没有修改正式业务代码或产品 ID。
- 本文件是市场研究结论与现有产品之间的交接层；与 `REQUIREMENTS.zh-CN.md` 不一致时，不自动覆盖正式需求。应先说明差异、证据、影响，再通过单独任务批准需求更新。

## 3. 市场研究最重要的结论

### 3.1 市场已被验证，但通用功能严重拥挤

截至 2026-12-01 的研究快照：

- 第三方逐项盘点于 2026-11-08 找到 **66 个 Chrome 标签管理扩展达到至少 10,000 商店展示用户**；展示数合计约 560 万。
- 560 万是跨产品安装量级的简单合计，不是独立用户数、MAU、DAU、付费用户或市场份额。
- 头部 Chrome 商店量级：OneTab 约 200 万、Session Buddy 约 100 万、Toby 约 30 万、Workona 和 Tab Manager Plus 各约 20 万。
- Firefox 的 AMO `average_daily_users` 是平均每日用户，不能与 Chrome 安装量直接相加。
- Edge 数据多为商店安装量或第三方抓取；Safari 没有可用的公开下载量。
- 目前没有可信的全球唯一用户数、竞品 MAU/DAU 全景、真实收入或付费转化数据。

所有数字必须回到完整数据表和来源索引查看口径、日期和可信度。不得将这些数字包装成活跃用户或市场份额。

### 3.2 原 TabShelf 的主要功能并非独家

OneTab 2.x 已覆盖文件夹、批量选择、搜索、拖动整理和付费端到端同步。Tabox、Toby、Workona、Tab Session Manager、TabXpert、Tabs Outliner、Tab Stash 等也覆盖了目录、会话、恢复、备份、搜索或同步中的大部分能力。

因此以下内容不能单独作为 TabDepot 的核心差异化卖点：

- 一键保存全部标签页；
- 选择性/批量收纳；
- 文件夹或主题目录；
- 日期命名；
- 单个或整批恢复；
- 搜索、拖动、导入导出；
- 本地优先（部分竞品同样支持本地存储）。

### 3.3 浏览器原生功能是持续增长的竞争者

- Chrome：标签组、保存标签组、垂直标签、多选/批量操作、标签搜索、Memory Saver。
- Firefox：原生标签组、保存并关闭、AI 增强标签组建议。
- Edge：标签组、Workspaces、垂直标签、Sleeping Tabs。
- Safari：标签组、iCloud 同步、Apple Intelligence 主题组织等。

任何普通标签分组、搜索、休眠或 AI 自动分类能力，都必须先证明原生浏览器不能很好地解决用户任务。

### 3.4 公开用户反馈暴露出可靠性问题，但频率仍未知

跨产品的公开 Reddit 个案、GitHub Issues 和官方 FAQ 涉及：

- 会话迁移或导入后记录消失；
- 本地数据库损坏或浏览器崩溃导致数据风险；
- 标签组、窗口、顺序和恢复结构不完整；
- 同步冲突、重复备份和存储占用；
- 复杂 UI、付费边界不清和隐私顾虑。

这些证据足以把数据完整性列为产品质量重点，但不能推导“多数用户都遇到过”或故障率。后续必须通过有记录的用户访谈和真实任务测试验证。

## 4. 推荐产品定位（待用户验证）

> **TabDepot · 标签仓：把暂时不用的网页安全收起来，需要时按批次找回。**

- **目标用户假设：** 经常同时打开多个主题网页的个人知识工作者、研究者、学习者、购物比较用户和多项目浏览者。
- **核心问题假设：** 用户暂时不需要一批标签，但不希望失去它们，也不想为了收纳维护复杂工作空间。
- **解决方式假设：** 收纳当前窗口或选中标签，保存到已有主题或自动生成的日期目录；持久化确认成功后才关闭原标签；以后可恢复单个、多个或整批内容。
- **差异化假设：** 少步骤、低认知负担、默认不要求账号、保存结果可验证、失败时不关闭源标签、删除可撤销、恢复尽量保留顺序和原窗口/标签组上下文。
- **重要限定：** 这些是需要实验验证的体验目标，不是已经证明的市场优势。“本地优先”“文件夹”“日期命名”均不是独占能力。

## 5. 产品范围建议

以下是市场研究提出的优先级，不自动替代正式需求。进入开发前仍需核对现有实现、公开 SDK 合同、宿主权限和测试覆盖。

### P0：若进入 MVP，必须验证的核心闭环

1. 收纳当前窗口。
2. 收纳用户选中的标签（包括非连续选择时的正确范围）。
3. 新建目录或追加到已有目录；目录保持一层。
4. 默认日期命名，允许就地修改名称。
5. 保存并关闭：必须先写入本地持久化存储、读回校验，再关闭原标签。
6. 保存失败、状态未知或校验不通过时，源标签必须保留；未知结果不得盲目重放关闭操作。
7. 支持恢复单个、多个或整批网页。
8. 尽可能保留原始顺序、窗口边界、固定标签和浏览器 API 可提供的标签组元数据；不能保留时必须明确告知。
9. 删除有撤销/回收路径，删除收纳记录不得关闭已经打开的网页。
10. 本地持久化、版本化导出/导入和数据完整性校验。
11. 明确的错误反馈和部分成功报告。

### P1：只有核心闭环稳定并有用户证据后加入

- 目录内标题/域名搜索；
- 浏览器标签栏右键菜单入口；
- 快捷键；
- 多窗口批量收纳；
- 恢复前预览和重复 URL 提醒；
- 本地自动备份快照；
- 更丰富的排序或过滤。

### P2：真实用户需求和付费意愿出现后再评估

- 可选端到端加密同步；
- 跨设备恢复；
- 版本历史和回滚；
- AI 分类建议、智能命名。

### 暂不开发

- 强制账号体系；
- 团队协作和分享链接；
- 多层嵌套目录；
- 同时存在目录、时间线、日历等重复组织入口；
- 知识库、网页笔记、阅读清单；
- 新标签页工作台；
- AI 自动关闭/清理；
- 内存休眠和自动关闭闲置标签；
- 复杂统计仪表盘。

## 6. 竞争验证与继续投入门槛

不能仅凭市场规模或设计预览宣布值得长期投入。按以下阶段门推进：

### Gate 0：真实用户需求

- 访谈 15–20 名确实使用多标签/多窗口的目标用户。
- 记录最近一次真实收纳、恢复、迁移或丢失事件。
- 记录现有替代工具、每周使用频率、当前解决方法及真实付费经历。
- 不用“你喜欢这个功能吗”代替行为证据。

### Gate 1：竞品同任务实测

安装 OneTab、Tabox、Tab Manager Plus、Tab Session Manager、TabXpert，执行完全相同的任务：

1. 从当前窗口选择 7 个分散标签保存到已有目录；
2. 创建日期目录；
3. 保存并关闭；
4. 只恢复其中 3 个；
5. 将整批恢复到新窗口；
6. 核对顺序、窗口边界、标签组名称/颜色；
7. 测试保存失败、重复点击和恢复失败。

记录耗时、点击数、错误数、恢复准确率和测试版本。没有实测，不得声称 TabDepot 更快或更可靠。

### Gate 2：本地 MVP 和安全验收

- 持久化成功后才关闭源标签；
- 写入中断、Service Worker 终止、浏览器崩溃、存储空间不足时源标签保留；
- 重复操作幂等；
- 追加不覆盖；
- 重启后可恢复；
- 导入导出可校验；
- 10/50/100/300 标签规模、固定标签、重复 URL、多窗口和标签组回归。

### Gate 3：小规模真实试用

- 30–50 名目标用户；
- 连续 14–30 天；
- 测量首次收纳完成率、14/30 天重复收纳、恢复成功率、数据丢失事件和用户主动反馈。

### 暂定实验目标（产品假设，不是行业基准）

| 指标 | 初始目标 |
|---|---:|
| 安装后 60 秒内完成首次收纳 | ≥70% |
| 保存数据完整率 | ≥99.9% |
| 保存失败时误关闭源标签 | 0 |
| 100 标签恢复顺序准确率 | ≥99.9% |
| 激活用户 14 天内再次收纳 | ≥30% |
| 核心收纳任务中位时间 | ≤5 秒 |
| P0 数据丢失事件 | 0 |

临时收纳可能不是每日行为，不能只用 DAU/MAU 评价产品；更应看激活、14/30 天重复使用、收纳/恢复次数和恢复成功率。

### 停止条件

- 用户主要使用浏览器原生标签组，不愿安装扩展；
- OneTab/Tabox 已满足目标用户需求，TabDepot 无法说明替换理由；
- 用户安装后只试用一次，没有重复收纳；
- 无法证明保存成功后才关闭；
- 用户不愿为潜在 Pro 能力付费，免费分发也没有留存证据。

## 7. 商业化边界

- 第一阶段建议免费提供完整的基础收纳、目录、恢复、撤销、导入导出和本地存储。
- 未来 Pro 候选是版本化备份、可选端到端加密同步和跨设备恢复。
- $19.99–$29.99/年仅是待验证价格区间，不是已经验证的市场价格或收入预测。
- 不建议限制基本恢复、按标签数量收费或在 R1 收费 AI。
- 目前没有可审计的竞品收入、付费人数或付费转化率；公开定价不等于实际收入。

## 8. 当前研究评分与证据缺口

当前阶段性加权评分：**88.0/100，未达到 95 分**。

主要缺口：
- 尚无 15–20 次真实用户访谈；
- 尚无头部 10 个竞品近 12 个月的代表性评价语料；
- 尚未完成头部竞品统一安装任务测试；
- Chrome 无公开完整 MAU/DAU 历史时间序列；
- Edge/Safari 用户规模数据不完整；
- 缺少竞品可审计收入、付费人数和转化率；
- TabDepot 自身 14/30 天留存与付费意愿尚未验证。

不得人为提高分数或把模型模拟专家视角写成外部真人评审。

## 9. 研究资料入口

完整研究均位于 `docs/research/tab-depot-market-intelligence/`：

- [市场全景报告](../../docs/research/tab-depot-market-intelligence/01-market-landscape.zh-CN.md)
- [竞品及用户规模数据表](../../docs/research/tab-depot-market-intelligence/02-competitor-database.zh-CN.md)
- [核心竞品功能对比矩阵](../../docs/research/tab-depot-market-intelligence/03-feature-matrix.zh-CN.md)
- [用户评价与痛点](../../docs/research/tab-depot-market-intelligence/04-user-reviews-pain-points.zh-CN.md)
- [用户画像与使用场景](../../docs/research/tab-depot-market-intelligence/05-personas-use-cases.zh-CN.md)
- [竞争缺口与商业机会](../../docs/research/tab-depot-market-intelligence/06-market-gaps-commercial-opportunities.zh-CN.md)
- [TabDepot 产品定位](../../docs/research/tab-depot-market-intelligence/07-tabdepot-positioning.zh-CN.md)
- [MVP 优先级与路线图](../../docs/research/tab-depot-market-intelligence/08-mvp-priorities-roadmap.zh-CN.md)
- [商业模式与推广运营](../../docs/research/tab-depot-market-intelligence/09-business-model-growth.zh-CN.md)
- [专家评分与反方审计](../../docs/research/tab-depot-market-intelligence/10-expert-score-opposition-audit.zh-CN.md)
- [研究状态与任务树](../../docs/research/tab-depot-market-intelligence/RESEARCH-STATE.zh-CN.md)
- [来源索引](../../docs/research/tab-depot-market-intelligence/SOURCES.zh-CN.md)

---

## 10. 本文件的维护规则

1. 新证据应更新完整研究目录中的对应专题文档，再更新本备忘录中的决策摘要，避免两处独立维护大量重复数据。
2. 商店用户数必须记录数据日期、平台和指标口径；不得将安装量写成活跃用户。
3. 公开评论、Reddit 和 GitHub Issue 是问题发现证据，不是总体发生率。
4. 竞品功能表应区分官方已上线、实验/测试、产品宣传和未经验证。
5. 每次改变 P0/P1/P2 时写明新证据和变更理由。
6. 本文件不能代替正式需求、架构合同、安全合同或测试验收。
7. 在用户确认市场验证结果前，不擅自把本文件中的定位假设升级为已批准产品承诺。
