# 首批10个验证组合

> 任务 OD-APP-OPPORTUNITY-FACTORY-R1 · 2026-11-29 · 架构基线 0a4f2c998f7a96a32c2188566fded8f029896f63；并行市场/Web Flow增量 261d8a1f64d0277cbf6c4b195a8e6d0c2c2a88bd。静态审计和历史证据，未新运行浏览器、构建或发布。

保留旧A/B/C实验，不要求全部开发。成本为工程日先验。

## 1. AI图文/网页剪藏 — OPP-022

用户：研究人员/产品经理/分析师；需求：保存资料后原始 URL 与时间丢失；目的：流量/历史A。owner：projects/web-markdown-clipper/；竞品：Obsidian/Notion。证据：Obsidian免费本地剪藏、高亮、模板 https://obsidian.md/help/web-clipper；该类工作流已有市场方案；并不证明 OpenDesk 需求频率或付费意愿 https://docs.readwise.io/reader/docs/saving-content；该类工作流已有市场方案；并不证明 OpenDesk 需求频率或付费意愿 https://glasp.co/；市场关联：OPP-022，详情JSON。

MVP/差异假设：合法选区/AI图文→Markdown，图片完整离线；EXP-003。复用：C05, C06, C02；缺口：离线图片、production。初始成本4–12日；维护按复杂度.3–1日/月（假设）；商业：免费导出/同步批量。验证：10研究员7天，80%完整结果；停止：不足3复用或完整性失败。全部阈值预注册，非实测。

## 2. TabShelf — OPP-024

用户：研究人员/产品经理/分析师；需求：多项目上下文频繁切换；目的：流量/复用。owner：projects/tab-depot/；竞品：OneTab/Session Buddy。证据：该类工作流已有市场方案；并不证明 OpenDesk 需求频率或付费意愿 https://docs.readwise.io/reader/docs/saving-content；该类工作流已有市场方案；并不证明 OpenDesk 需求频率或付费意愿 https://glasp.co/；市场关联：OPP-024，详情JSON。

MVP/差异假设：当前/选中/窗口收纳、确认关闭、恢复。复用：C03, C02, C01；缺口：多选、读回、容量。初始成本6–15日；维护按复杂度.3–1日/月（假设）；商业：免费/可选同步。验证：双端保存关闭恢复，10人至少5复用；停止：误关丢页否决。全部阈值预注册，非实测。

## 3. 视频倍速 — AF-MEDIA-SPEED

用户：学习视频用户；需求：播放器无合适倍速；目的：流量。owner：projects/video-speed-controller/；竞品：Video Speed Controller。证据：商店展示300万用户，非MAU https://chromewebstore.google.com/detail/video-speed-controller/nffaoalbilbmmfgbnbgppjihopabppdk；市场关联：待核，详情JSON。

MVP/差异假设：现有最新版安装、目标独立读回。复用：C07, C05；缺口：原生最新版/独立权限。初始成本3–8日；维护按复杂度.3–1日/月（假设）；商业：免费。验证：5类HTML5站点双端、10人7天；停止：成功率低于95%且两轮无修复。全部阈值预注册，非实测。

## 4. Markdown实时阅读 — AF-MD-LIVE

用户：工程师写作者；需求：编辑切换预览；目的：低成本。owner：projects/markdown-viewer/；竞品：Markdown Viewer。证据：同类Markdown Viewer公开实时重载；非代表市场 https://chromewebstore.google.com/detail/markdown-viewer/ebjpbhdmamfighbdiagddohfmpodbbnd；市场关联：待核，详情JSON。

MVP/差异假设：目标原件保存刷新、锚点。复用：C16, C01；缺口：原件/独立权限。初始成本2–6日；维护按复杂度.3–1日/月（假设）；商业：免费。验证：10开发者原件操作；停止：原件不支持或不足3复用。全部阈值预注册，非实测。

## 5. Prompt Shortcuts — AF-AI-PROMPT

用户：AI专业；需求：重复撰写指令；目的：留存/团队。owner：projects/prompt-shortcuts/；竞品：Text Blaze邻近。证据：Text Blaze邻近通用片段工具收费，不证明AI付费 https://blaze.today/plans/；市场关联：待核，详情JSON。

MVP/差异假设：原项目快捷插入与片段管理。复用：C05, C02, C10；缺口：输入确认、团队同步。初始成本4–10日；维护按复杂度.3–1日/月（假设）；商业：本地免费/团队模板。验证：10用户每周3次、5团队访谈；停止：不足3复用或无团队意愿。全部阈值预注册，非实测。

## 6. Page Modifier — AF-PAGE-REPLACE

用户：阅读办公；需求：修改显示非网站数据；目的：公共复用。owner：projects/page-modifier/；竞品：用户脚本替代，直接竞品待核。证据：直接证据待核；市场关联：待核，详情JSON。

MVP/差异假设：普通/正则、暂停恢复、按站撤权。复用：C05, C02；缺口：保留授权站停止。初始成本4–10日；维护按复杂度.3–1日/月（假设）；商业：免费规则。验证：双端两站撤权SPA恢复；停止：撤权失败不得发行。全部阈值预注册，非实测。

## 7. 企业受控Web Flow — AF-WORKFLOW

用户：专业企业；需求：重复业务跨站串联；目的：商业/历史B。owner：projects/webflow/；竞品：Selenium IDE历史引用。证据：直接证据待核；市场关联：待核，详情JSON。

MVP/差异假设：单授权业务流程固定任务与可核回程；EXP-001。复用：C08, C09, C10；缺口：预算、确认、回程模式待证。初始成本12–30日；维护按复杂度1–3日/月（假设）；商业：付费试点/团队。验证：5预算买家、2试点意向、1授权验收；停止：无预算或授权不成立。全部阈值预注册，非实测。

## 8. AI Send Queue — AF-AI-QUEUE

用户：AI重度；需求：多任务顺序输入；目的：留存/新兴。owner：projects/ai-send-queue/；竞品：直接竞品待核。证据：直接证据待核；市场关联：待核，详情JSON。

MVP/差异假设：固定队列暂停取消、发送审阅与结果身份。复用：C05, C08, C10；缺口：站点条款、误投重放。初始成本6–15日；维护按复杂度1–3日/月（假设）；商业：免费/高级组织。验证：10重度用户5天，0误投；停止：误投否决或不足3复用。全部阈值预注册，非实测。

## 9. 网页变化监控 — OPP-028

用户：研究人员/产品经理/分析师；需求：重要原文修改后未察觉；目的：商业。owner：待确认；竞品：Distill。证据：Distill免费及$15/$35月付档，非收入 https://distill.io/pricing/；该类工作流已有市场方案；并不证明 OpenDesk 需求频率或付费意愿 https://docs.readwise.io/reader/docs/saving-content；该类工作流已有市场方案；并不证明 OpenDesk 需求频率或付费意愿 https://glasp.co/；市场关联：待核，详情JSON。

MVP/差异假设：授权单页变化摘要本地提醒。复用：C05, C09, C02；缺口：误报、MV3休眠。初始成本8–18日；维护按复杂度.3–1日/月（假设）；商业：免费少量/付费量。验证：100变化误报<5%，10用户；停止：无3复用或合规源。全部阈值预注册，非实测。

## 10. 卖家文件对账 — OPP-083

用户：运营分析师/财务分析人员；需求：来源数据需要口径和权限治理；目的：商业/历史C。owner：待确认；竞品：历史账本，直接买方待核。证据：该类工作流已有市场方案；并不证明 OpenDesk 需求频率或付费意愿 https://github.com/AutomaApp/automa；该类工作流已有市场方案；并不证明 OpenDesk 需求频率或付费意愿 https://www.bardeen.ai/；市场关联：待核，详情JSON。

MVP/差异假设：合法CSV→映射→差异报告；EXP-005。复用：C05, C02；缺口：脱敏样本、口径、买方。初始成本8–20日；维护按复杂度1–3日/月（假设）；商业：项目/团队。验证：3合法样本、2买家、1付费或意向；停止：无合法样本不开发。全部阈值预注册，非实测。
