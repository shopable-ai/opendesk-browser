# OpenDesk App Factory · 首批商业验证 R2

> 日期：2026-12-13。市场信号来自公开商店展示/厂商公开定价；不等于 MAU、收入、留存或 OpenDesk 可获得流量。实验阈值是预注册建议，非已发生结果。

## 投资组合结论

|机会|分类|R2决策|证据强度|下一步|
|---|---|---|---|---|
|OPP-022 图文/网页剪藏|已有产品完善|优先用户实验，不新建通用剪藏器|中：Obsidian 1M、Glasp 500K、Notion 1M 商店展示|10名研究/知识工作者，验证来源引用、图片完整、去重、导出|
|OPP-024 标签收纳恢复|已有产品完善|优先用户实验，竞争强|中：OneTab 2M、Session Buddy 1M|10人7天，保存/关闭/恢复；零丢失，至少5人重复使用|
|AF-AI-PROMPT|已有产品完善|低成本留存实验|中低：Text Blaze 公开个人/团队订阅，仅邻近品类|10名AI重度用户，5人周使用；3个团队确认预算|
|AF-WORKFLOW 企业受控自动化|已有产品/平台能力完善|只做授权付费试点，不做无边界自动化|中：Bardeen公开$10/$50月费；Dassi 200K商店用户为市场情报快照|5名预算买家、2份试点意向、1个授权验收流程|
|OPP-028 网页监控|新产品仅在垂直场景成立时|不做通用监控器|高：Distill 2M+、$15起；Visualping $14起|锁定商品价格/供应商变化；100条标注变化，误报<5%，2个付费意向|
|OPP-083 卖家数据对账|新产品探索/暂缓编码|先做CSV concierge实验|中：Link My Books/A2X按订单量、渠道/商户数收费|3份合法脱敏对账文件、2名买家访谈、1个付费试点|
|AF-PAGE-REPLACE|已有产品完善|修复撤权/撤销/SPA 清理|功能缺口清晰，市场付费未证|双站+SPA+撤权验收；撤权失败阻断发布|
|AF-AI-QUEUE|已有产品完善|不扩张，先证明零误投|市场付费证据不足|10人5天，零误投，至少3人复用|
|AF-MD-LIVE|已有产品维护|维持低成本，不建设云平台|需求可由已有产品覆盖|核验原件/刷新/锚点/权限|
|AF-TAB-BOOKMARK|已有产品维护|并入 TabShelf 的任务边界审视，不重复建设|市场成熟、差异不足|5+访谈确认独立迁移痛点才立项|

## 实验设计

### A. 剪藏（OPP-022）
- 目标人群：每周至少保存 10 个网页资料的研究员、产品经理、分析师。
- 最小验证：可点击原型/现有扩展试用，不先开发 AI 总结或云同步。
- 记录：来源 URL、标题、抓取时间、选区、图片成功率、重复率、导出后可读性。
- 成功：10人中至少5人一周内重复使用；至少3人指出现有方案无法解决的具体任务；图文完整率≥98%。
- 停止：重复使用≤2人，或图片/引用无法可靠保存且两轮修复无效。

### B. TabShelf（OPP-024）
- 目标人群：同时处理多个项目、常开 20+ 标签页的人。
- 最小验证：现有项目+人工观察保存/恢复任务；不可静默关闭。
- 成功：10人中至少5人每周恢复；保存/恢复测试矩阵 100% 完整；零误关/丢失。
- 停止：任何无法恢复的数据丢失；或用户只使用浏览器原生分组而无独立痛点。

### C. Prompt Shortcuts（AF-AI-PROMPT）
- 目标人群：每天使用多个 AI 网页、重复输入固定指令的人。
- 最小验证：现有快捷栏支持用户自定义短语/脚本的可点击原型；用户脚本按用户输入执行，不假设可访问第三方内部 API。
- 成功：10人中至少5人周使用≥3次；3个团队认可共享模板/管理价值。
- 停止：用户只需要浏览器文本片段、现有工具完全满足，且无 AI 场景差异。

### D. 企业受控网页自动化（AF-WORKFLOW）
- 目标人群：有重复网页业务操作、明确预算和系统所有者的运营团队。
- 最小验证：访谈+沙盒流程；仅允许用户授权的站点和动作。
- 成功：5名预算拥有者访谈、2份书面试点意向、1条经授权端到端流程通过审计。
- 停止：没有预算拥有者；客户要求绕过访问控制/验证码/平台限制；无法提供确认、审计、停止和回滚。

### E. 网页监控（OPP-028）
- 目标人群：商品价格/库存、供应商公告、政策/招标更新等有明确后果的变化。
- 最小验证：本地浏览器监控或人工辅助 concierge，不先建设云爬虫集群。
- 成功：100条人工标注变更中误报<5%；10人中3人周复用；2个付费意向。
- 停止：网站条款不允许、检查成本超过可接受毛利、无法抑制动态噪声。

### F. 卖家数据对账（OPP-083）
- 目标人群：多平台卖家、代运营、会计服务商。
- 最小验证：只接收用户合法提供且脱敏的 CSV；人工映射后输出差异报告。
- 成功：3份真实合法样本、2名买家确认痛点、至少1个付费试点。
- 停止：没有真实样本；核心字段/税务口径无法解释；客户把它当作会计/税务意见。

## 获客和付费验证

- 先从现有扩展用户、相关社区、开发者/卖家访谈招募；不购买流量，不以安装量作为产品市场契合。
- 落地页只承诺可验证功能，区分“可用”与“计划中”；用候补名单/预约演示收集意向。
- 付费意愿按真实预算拥有者、可接受价格区间、付款/试点承诺记录；口头“愿意付费”不计作收入。
- 计算漏斗：合格访问→试用→关键任务完成→7日复用→付费意向→实际付款；当前各项基线均未知。

## 公开价格/规模来源

- Obsidian Web Clipper：Chrome Web Store 展示 1M users。https://chromewebstore.google.com/detail/obsidian-web-clipper/cnjifjpddelmedmihgijeibhnjfabmlf
- Glasp：Chrome Web Store 展示 500K users。https://chromewebstore.google.com/detail/glasp-web-highlighter-pdf/blillmbchncajnhkjfdnincfndboieik
- Notion Web Clipper：市场情报中记录约 1M users。https://chromewebstore.google.com/publisher/notion-labs-inc/u2fd0ab1b7a73832e5e23f8a81f789e83
- OneTab：Chrome Web Store 展示 2M users。https://chromewebstore.google.com/detail/onetab/chphlpgkkbolifaimnlloiipkdnihall
- Session Buddy：市场情报快照约 1M users。https://chromewebstore.google.com/detail/session-buddy-tab-bookmar/edacconmaakjimmfgnblocblbcdcpbko
- Tab Session Manager：Chrome Web Store 展示 100K users。https://chromewebstore.google.com/detail/tab-session-manager/iaiomicjabeggjcfkbimgmglanimpnae
- Text Blaze：Pro $2.99/月（年付）/$3.49（月付），Business $6.99/用户/月（年付）。https://blaze.today/plans/
- Bardeen：Basic $10/月、Premium $50/月，credits 计量。https://www.bardeen.ai/pricing
- Distill：公开 2M+ users，付费计划 $15/月起。https://site.distillweb.dev/ https://site.distillweb.dev/pricing/
- Visualping：Free 150 checks/5 pages；Personal 1K $14/月。https://visualping.io/pricing
- Link My Books：按订单量和销售渠道分层；美国公开价格表示例 Starter Lite 15 orders $20/月。https://help.linkmybooks.com/en/articles/11875486-link-my-books-pricing-us-usd
- A2X：按订单量、平台和 Merchant ID 分层。https://support.a2xaccounting.com/en/articles/5937286-individual-plans-and-pricing

## 重要限制

商店用户数通常是四舍五入的累计展示值，可能不是实时、不是 MAU，且可能随地区/抓取日期变化。厂商价格只证明报价存在，不证明成交、收入、客户留存或产品盈利。市场观察不构成对竞品质量的完整评测。
