# OpenDesk Browser · 商业模式、流量变现与 AI-Native 开发服务研究 R2

> 任务：OD-BROWSER-COMMERCIAL-UNIVERSE-RESEARCH-R2  
> 研究日期：2026-12-08  
> 分支：main  
> 状态：PARTIAL / NOT_ACCEPTED / DESK_RESEARCH_ONLY  
> 研究性质：公开资料核查与商业假设筛选；非市场规模审计、非客户访谈、非付费验证、非产品批准。

## 0. 执行摘要

本轮沿用 U1–U4 四大产品宇宙和既有 OPP/EXP 唯一账本。新增证据支持三个判断：

1. 浏览器扩展广告网络已有直接产品实例 ExtAds，证明“扩展 UI 广告位 + 广告主 + 发布者分账”已被产品化；但其覆盖、广告主支出、发布者收益均为供应商自述，尚无独立交易或收入验证。
2. 浏览器扩展开发、MV3 迁移、修复、网页自动化和企业集成存在公开采购/服务报价样本；价格跨度很大，范围与质量责任不同，不能以低价市场平台报价代表专业项目价格。
3. OpenDesk 的框架复用 + AI-Native 研发仍未通过同任务对照证明总交付成本优势。真正要比较的是需求、设计、编码、调试、测试、审核、返工和 30/60/90 天维护的全成本。

**当前最值得优先验证的商业切入点：U4 的小范围企业网页工作流/扩展交付与维护服务。** 理由是可直接向明确买方销售可验收结果，不需要先积累大规模消费流量，也不需要先建设广告交易平台。此为研究优先级建议，不改变既有实验状态，也不自动新增 OPP/EXP。

广告网络应作为长期 U3 方向继续调查；近期优先考虑扩展自身 UI 中的明确赞助推荐，而不是跨网站注入广告。替换、遮挡第三方网站原有广告或内容明确否决。

## 1. 范围、方法与证据纪律

本轮读取并沿用：
- `BROWSER-EXTENSION-ECONOMY-AND-AI-NATIVE-SERVICES-R1.zh-CN.md`
- Growth Intelligence 的 README、RESEARCH-STATE、MONETIZATION-MODELS、PRODUCT-PRIORITY
- 商业机会案例、四大产品宇宙战略、商业机会框架
- 唯一 `opportunity-register.json` 与 `commercial-experiments.json`

仓库默认分支为 main，当前 GitHub 连接具有写权限。未修改唯一 OPP/EXP 账本。

证据等级：
- A：实际付款/合同/官方统计/可复核运行记录。
- B：多个独立来源交叉验证。
- C：单一可信公开来源、公开报价或采购需求。
- D：第三方估算、供应商宣传、未审计自述。
- E：研究假设。

网页招聘数量不等于市场规模；预算不等于成交；供应商覆盖用户不等于活跃库存；商店用户数不等于活跃用户；收入不等于利润。所有缺失指标保持未知。

## 2. U1–U4 商业模式地图（沿用原框架）

| 宇宙 | 商业范围 | 典型收入 | 经营角色 |
|---|---|---|---|
| U1 平台基础设施 | SDK、模板、构建/测试/发布工具、API、权限、安全、License、分析和托管 | 开发者订阅、API 用量、企业授权、托管 | 开发者生态扩张引擎 |
| U2 应用产品 | 独立扩展、Mini App、Workflow、垂直 SaaS | Pro、订阅、永久授权、席位、按量 | 垂直产品收入引擎 |
| U3 流量与商业化 | SEO、应用发现、赞助、广告、联盟、应用交易和分发 | 赞助费、CPC/CPM/CPL/CPA、联盟佣金、平台抽成 | 流量与获客引擎 |
| U4 服务与企业 | 定制扩展、MV3 迁移、网页自动化、集成、私有部署、维护/SLA | 固定项目费、里程碑费、月度维护、咨询培训、OEM | 企业现金流引擎 |

机会必须确定主归属，跨宇宙只做关联，不重复建机会。四类经营角色是经营视角，不是新的产品分类。

## 3. 浏览器上下文广告网络

### 3.1 直接竞品：ExtAds

官网：https://extads.dev/

ExtAds 自述其产品为浏览器扩展广告网络，支持 Chrome、Edge、Opera 等 Chromium 浏览器。广告主可在后台创建活动、选择国家和扩展类别、上传 640×200 素材并查看展示、点击和 CTR；发布者添加商店扩展、选择广告活动和 Popup/Side Panel/扩展页面广告位，嵌入脚本并发布扩展更新。

其公开 FAQ 声称：
- 发布者按独立展示量 CPM 计算收益，最低提现 100 美元。
- 发布者门槛为每周至少 1,000 WAU。
- 广告主按固定广告位购买，价格取决于国家和扩展类别，需联系询价。
- 广告主可在自身分析系统中追踪转化。
- SDK 使用 IP 识别国家，声称不存储或分享 IP。
- 其覆盖用户数在不同官网页面出现 50 万/周与 100 万/周两种表述。

证据等级：产品流程与公开 FAQ 为 C（供应商一手自述）；用户规模、成本优势、CTR、收入、填充率和广告主续费为 D/未验证。不同页面覆盖数字存在口径或更新时间差异，不能选取较大数字作为事实。

重要判断：ExtAds 证明扩展自有 UI 广告网络不是空想，但不证明 OpenDesk 能拿到相同库存、广告主预算或正向毛利。它也不是“任意网页上下文广告”商业模式的充分证据。

### 3.2 四种投放模式

| 模式 | 研究判断 | 必须满足的边界 |
|---|---|---|
| 扩展自有 UI 中的广告/赞助推荐 | 优先研究 | 广告属于扩展产品；明确标识、可控制/移除、不得强迫点击；符合单一用途与产品内容政策 |
| 第三方网页旁独立赞助卡片 | 条件性研究 | 产品本身需有窄且明确的用途；披露行为、标注广告来源；不遮挡、不干扰、不模仿原站广告或功能 |
| 网站运营方授权广告位 | 可研究合作模式 | 必须取得站点运营方授权，合同明确素材、位置、数据、归因和责任 |
| 替换/遮挡第三方原有广告或内容 | **ARCHIVED_STOP / 否决** | 不研究规避审核或实现方式；不作为商业方案 |

### 3.3 Chrome 政策核查

官方来源：
- Ads：https://developer.chrome.com/docs/webstore/program-policies/ads
- Quality Guidelines：https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines
- Quality Guidelines FAQ：https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines-faq
- Affiliate Ads：https://developer.chrome.com/docs/webstore/program-policies/affiliate-ads/
- Limited Use：https://developer.chrome.com/docs/webstore/program-policies/limited-use
- Program Policies：https://developer.chrome.com/docs/webstore/program-policies/policies

核实要点：
1. 广告是扩展产品的一部分，受内容审核与开发者条款约束。
2. Chrome 官方 Ads 页面明确说明目前不得使用 AdSense 在扩展产品中投放广告。
3. 广告必须在产品上下文中展示，或清楚说明属于哪个产品；必须可以通过设置或卸载移除。
4. 不得强迫用户点击广告或提交个人信息才能使用扩展。
5. 第三方网页旁展示广告，仅在用户明确知情、广告来源清晰、未干扰网站原生广告/功能且不伪装原站内容时才有条件允许。
6. Quality Guidelines FAQ 明确：不能把广告注入捆绑到无关扩展功能；其举例说明，一个专门提供相关内容/相关文章推荐的窄用途扩展，可以展示与当前页面文章相关的赞助链接。不能把这个示例扩大解释为所有扩展均可注入广告。
7. Single Purpose 要求扩展用途窄且易理解。企业发布到特定域的扩展存在 FAQ 所述单一用途政策例外，但不等于豁免其他隐私、安全、广告和法律要求。
8. Affiliate Ads 必须在商店页面、扩展 UI 和安装前显著披露；链接、代码或 Cookie 仅可在与核心功能相关、给用户带来直接透明利益且发生相关用户操作时加入。不得在后台持续插入或悄悄改写用户链接/Cookie。
9. Limited Use 禁止将浏览活动数据转移、出售给广告平台/数据经纪商，或用于个性化广告。匿名化、聚合并不自动解除用途限制。

**架构建议（研究方向，不是批准开发）：** 本地提取页面主题/类别，只将最低限度的上下文类别用于匹配；尽可能不发送 URL、正文、账号标识或跨站行为轨迹；广告交易只处理广告活动、类别、地区粗粒度、展示/点击事件和反作弊信号。仍需逐项核对 Limited Use、隐私法、披露与商店审核，不能承诺“本地匹配就自动合规”。

### 3.4 Edge 与 Firefox

Microsoft Edge Add-ons 官方政策：
https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies

重点：
- 广告不得成为扩展主要内容，不能为了点击广告而设计产品。
- 不得降低或干扰扩展自身展示的广告质量。
- 不得捆绑无关扩展推广。
- 用户数据向第三方披露有严格用途和 opt-in 要求；政策禁止为商业利益进行数据经纪/出售。
- 只申请实现已声明功能所必需的权限。

Mozilla：
- Add-on Policies：https://extensionworkshop.com/documentation/publish/add-on-policies/
- 2026-12-01 政策预览：https://extensionworkshop.allizom.org/documentation/publish/add-on-policies-preview-2026-12/
- Data collection：https://support.mozilla.org/en-US/kb/extension-data-collection

Firefox 政策强调禁止传输与扩展主要功能无关的附带信息；浏览活动传输只允许作为扩展主要功能的一部分。新扩展需要在 manifest 声明数据收集权限并在安装流程披露。广告商业模式必须独立核查 Mozilla 最新正式生效政策，不能将 Chrome 的条件性许可直接套用到 Firefox。

### 3.5 广告单位经济：当前缺少真实参数

收入模型只能先作为计算框架：
- CPM：有效展示量 / 1000 × 实际净 CPM。
- CPC：有效点击量 × 实际净 CPC。
- CPL：有效且去重线索 × 实际净 CPL。
- CPA：经广告主确认的有效成交/动作 × 实际净 CPA。
- 固定赞助：合同金额 - 销售、审核、素材、分发和支持成本。

发布者净收入 = 广告主实收 - 退款/无效流量扣减 - 网络技术与销售成本 - 支付/税费 - 平台分成。

必须区分广告主账单、发布者应付、实际结算、有效展示、独立用户、点击、线索和成交。CTR 不是转化率，点击不是收入，归因转化需防机器人、重复点击、误触、设备农场和广告主回传作弊。

本轮没有查到可独立复核的 ExtAds CPM 数值、发布者平均收益、广告主实际预算、网络填充率或留存。**不建立收入预测，不填写虚构行业均价。**

## 4. 第三方扩展分发、下载与数据情报竞品

本轮确认可继续核验的样本与分类：

| 站点/产品 | 类型 | 本轮观察 | 证据/待核 |
|---|---|---|---|
| CRX4 https://crx4.com/ | CRX 下载 | R1 已登记，流量估算差异明显 | D；需重新抓取页面与独立流量源 |
| CRXDL https://crxdl.com/ | CRX 下载 | R1 已登记 | D；域名/运营状态与 crxdl.org 需区分 |
| CrxDL.org https://www.crxdl.org/ | 下载目录 | 展示分类、版本下载和分类计数 | C；计数非活跃用户 |
| Extension Downloader https://extensiondownloader.com/ | 下载 + 情报 | CRX/ZIP、历史版本、权限和评论信息 | C |
| Extension Downloader Pricing https://extensiondownloader.com/en/pricing | 情报/API | Free、Pro $19/月、API $99/月；支持保存查询、导出和 API | C；价格页，不等于成交 |
| Chrome-Stats https://chrome-stats.com/ | 扩展数据情报 | 免费、Pro、Premium、Enterprise；历史、追踪、风险、API、数据导出 | C |
| Ext Watch https://extwatch.com/ | 扩展情报 | 竞品追踪、更新提醒、历史和 API；公开比较页列 $19/$49/$99 档 | C；需核官方定价页 |
| Extpose https://extpose.com/ | 扩展目录/数据 | 被行业比较文章列为新上架/下架发现与 CRX 工具 | D；需产品实测 |
| Exstats | 跨商店情报 | 被行业比较文章列出 Chrome/Edge/Firefox 跟踪与订阅 | D；需官方价页复核 |
| Chrome Web Store | 官方分发 | 官方安装、评价和开发者数据入口 | A（平台官方能力） |
| Edge Add-ons | 官方分发 | Edge 官方目录 | A（平台官方能力） |
| Firefox Add-ons | 官方分发 | Mozilla 官方目录 | A（平台官方能力） |
| ChromeLoad | 下载/分发 | R1 登记的候选 | D；本轮未完成核验 |
| CRX 搜索/下载类站点 | 下载镜像 | 需进一步识别域名、运营主体和历史版本能力 | E/待调查 |
| 扩展市场情报类新站 | 数据/API | 以 Chrome-Stats、Ext Watch、Extension Downloader 为基准扩展样本 | C/D |

关键判断：
- 单纯 CRX 下载站的 SEO 入口可能有价值，但用户一次性下载后离开，重复访问和收入密度不确定。
- 数据情报产品更容易形成持续使用：版本监控、竞品追踪、评论检索、风险分析、API 和导出可以支撑订阅。
- 下载站安全责任较高：文件来源、哈希、版本、签名、发布者身份、恶意代码扫描、版权和安装限制必须独立处理。
- 官方商店用户/安装量、第三方网站访客、下载按钮点击、成功交付、真实安装和活跃用户不可混用。

**本轮未达到 15–30 家竞品的完整审计要求。** 上表是已观察和待核验对象清单，不得表述为完成 15 家深度调查；Similarweb、Semrush 等流量数据未取得可复核的本轮同口径导出，因此没有生成流量排名或广告收入估算。

## 5. 外包/开发服务公开需求样本

### 5.1 本轮已打开的公开采购样本

| 样本 | URL | 公开预算/价格 | 任务 | 证据等级 |
|---|---|---:|---|---|
| Upwork Amazon FBA Profit Calculator MVP | https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-Amazon-Seller-Profit-Calculator-MVP_~022129696563676803671/ | $500 固定价 | Amazon 商品页 Side Panel、费用、利润、ROI；分三里程碑 | C |
| Upwork Job Board 扩展长期开发 | https://www.upwork.com/freelance-jobs/apply/Senior-Chrome-Extension-Developer-Needed_~022094889646293670188/ | $1,000–1,300/月 | 简历定制、自动化、错误日志和持续开发 | C |
| Upwork Syncit 元数据提取修复 | https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-TypeScript-Manifest-Media-Metadata-Thumbnail-Extraction-Pipeline_~022125940783664545633/ | 页面显示 $10 | TypeScript/MV3、跨域 iframe、视频元数据和缩略图回退 | C |
| Upwork 预约网站视频人脸验证扩展 | https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-Video-Based-Face-Matching-Verification-System-for-Spain-Appointment_~022129514232035542208/ | $50 固定价 | 本地视频处理、脸部检测/比对、页面集成 | C；需求还涉及网站规则和生物识别合规风险 |
| Upwork Chrome 扩展职位目录 | https://www.upwork.com/freelance-jobs/browser-extension/ | 页面显示 89 条样本职位 | 可继续按近期、技能和项目类型逐条筛选 | C；目录计数不是市场规模 |
| Upwork Chrome 扩展开发目录 | https://www.upwork.com/freelance-jobs/chrome-extension/ | 目录 | 包含扩展开发、SEO、AI 浏览器自动化等混合结果 | C；搜索噪声明显 |

样本说明：
- $10/$50 预算不能直接当作合理工程报价；需要审查需求完整度、发布意愿和采购真实性。
- Job Board $1,000–1,300/月比低价一次性任务更接近长期维护/迭代需求，但仍是公开招募，不是已成交合同。
- Amazon FBA MVP 与 OpenDesk 电商工具方向相关，值得进一步研究买方是否有持续需求，但不能改变 EXP-005 或任何 OPP 状态。
- 人脸验证样本涉及生物识别和第三方网站流程，不建议作为 OpenDesk 首批销售样板。

### 5.2 公开服务商与报价样本

| 服务商/平台 | 公开报价/定位 | 可借鉴内容 | 证据 |
|---|---|---|---|
| Fiverr Browser Extensions | 类目页显示 677 个结果；多项起价 $50–$300 | 低价竞争、个人开发者供给 | C |
| Fiverr 成本指南 | 页面自述固定价平均 $198.69 | 仅为平台样本统计，不是企业级市场均价 | C/D |
| Upwork MV3 迁移服务 | $30/$80/$200 档 | 迁移检查、Service Worker、权限和发布 | C |
| Upwork MV3 修复服务 | $50/$150/$350 档 | Bug 调查、修复文档和测试 | C |
| JSK Business Solutions | 起价 $4,500，2–4 周 | 固定范围、跨浏览器、商店提交 | C |
| ZAWN Technologies | $50/小时 | MV3、后端、登录、支付和发布 | C |
| Trustoryx | MVP $2,500 起；Custom SaaS $5,500 起 | 固定套餐、后端/支付/跨浏览器 | C |
| Browser Developers | 自述 15+ 年、300+ 项目 | 专业浏览器工程和长期维护 | D/C |
| Fiverr Vetted/Top Rated 开发者 | 多个公开档位 | 小任务和价格竞争 | C |
| Upwork 高收入开发者公开档案样本 | 第三方统计 76 个 $10K+ 公开收入档案，中位标价 $30/h | 有公开收入历史的档案报价参考 | D；非 Upwork 官方统计 |

来源：
- https://www.fiverr.com/categories/programming-tech/software-development/browser-extension
- https://www.fiverr.com/resources/guides/costs/chrome-extension-developer
- https://www.upwork.com/services/product/development-it-your-chrome-extension-migrated-from-manifest-v2-to-v3-2119677381823865592
- https://www.upwork.com/services/product/development-it-your-chrome-extension-migrated-from-manifest-v2-to-v3-or-a-broken-extension-fixed-2117631501490180879
- https://jskbusinesssolutions.com/offers/browser-extension/
- https://www.zawntechnologies.com/chrome-extension-development.html
- https://www.trustoryx.digital/services/software-development/chrome-extension
- https://www.browserdevelopers.com/services/chrome-browser-extension-development
- https://www.upworkinsights.com/rates/chrome-extension-developers

**目标缺口：** 尚未采集 50 条逐条核验的近期公开需求，也未完成 10 家服务商的同口径深度对比。本轮不能声称目标已完成。公开招聘目录显示存在相关需求，但需要进一步去重、确认发布日期、预算、客户历史、采购意愿和成交状态。

## 6. AI-Native 开发服务竞争优势：必须怎样证明

### 6.1 三种开发方式

| 方式 | 典型流程 | 主要成本风险 |
|---|---|---|
| A 传统开发 | 人工需求/设计/编码/测试 | 重复脚手架、手工测试、项目间难复用 |
| B AI 辅助传统开发 | 传统架构 + AI 生成/补全代码 | AI 输出审查、上下文损耗、返工、测试不足 |
| C OpenDesk + AI-Native | 通用框架/模块/统一运行环境 + AI + 自动化验收 | 过度抽象、框架适配、公共模块耦合、统一故障影响多产品 |

### 6.2 三个必须执行的同任务基准

1. **轻量扩展从零开发**：明确一个窄用途、单页面或单工作流、最小权限和基础测试。
2. **既有扩展 MV3 迁移/修复**：保留原行为、处理 Service Worker 生命周期、权限、消息和存储，建立回归测试。
3. **企业网页工作流**：真实网页交互、身份/权限、人工确认、失败恢复、审计回执和端到端测试。

每项任务 A/B/C 使用同一需求、同一验收矩阵、同一目标浏览器和同一测试数据。尽可能采用同一工程师或能力相当的工程师交叉执行，避免熟练度偏差。

### 6.3 必须记录的指标

- 需求澄清和范围冻结时间。
- 交互/架构设计工时。
- 人工编码工时。
- AI/API/云/工具成本。
- 调试、测试、浏览器兼容和审核工时。
- 首次验收通过率。
- 严重/一般缺陷数。
- 返工工时与需求变更。
- 发布失败/审核往返。
- 30/60/90 天维护、站点适配和支持工时。
- 总成本、每次成功交付成本和贡献毛利。

计算口径：
`全交付成本 = 人工工时成本 + AI/API/工具成本 + 测试/审核成本 + 返工成本 + 维护/支持成本 + 直接交付费用`

`贡献毛利 = 实收净收入 - 全部可归属交付成本 - 销售/支付/渠道等可变成本`

不能以代码行数、首次生成速度或 Demo 完成时间替代全交付成本。

**当前状态：基准尚未运行。** 没有实测 OpenDesk 比传统方式快多少、节约多少成本、质量是否更高。此项不能给出虚构百分比。

## 7. 其他可追溯商业案例

| 案例 | 商业模式/公开证据 | 对 OpenDesk 的启示 | 限制 |
|---|---|---|---|
| Chrome-Stats | Free + Pro/Premium/Enterprise、历史数据、跟踪、风险、API | 数据情报订阅 | 价格/功能可查，实际收入未知 |
| Extension Downloader | Free、Pro $19/月、API $99/月 | 下载流量向研究工具/API 转化 | 公开价格不是成交额 |
| ExtAds | 广告主购买、扩展发布者 CPM 分成 | U3 双边广告网络 | 用户规模/交易数据未审计 |
| Scribe | 浏览器扩展获客，个人/团队/企业按席位收费 | 工作流结果、团队协作和治理可以支撑较高客单价 | 不代表纯扩展独立收入 |
| Text Blaze | 免费、Pro $2.99/月（年付）、Business $6.99/用户/月（年付） | 高频小任务适合免费到订阅升级 | 官网定价，不等于净收入 |
| Grammarly Pro | $30/月、$144/年（年付等效 $12/月） | 跨场景持续价值可支持订阅 | 产品远大于浏览器扩展 |
| Superpower ChatGPT | 创始人访谈自述用户与 MRR | AI 平台配套扩展有增长案例 | 创始人自述，非审计数据 |
| DataFetcher | 创始人访谈自述约 $23K MRR、约 600 付费客户 | 垂直工作流/平台集成的付费潜力 | 创始人自述 |
| SyncToSheets | 创始人访谈自述约 $9K/月、450+ 付费客户 | 可重复数据同步可形成专业收入 | 创始人自述 |
| Solo Chrome extension $20K | 社区案例转述：$29 一次性、822 销售、$6.99/月升级 | 小型扩展 + 一次性授权可成立 | 二手整理/社区来源，需追原帖和创始人原始数据 |

来源：
- https://chrome-stats.com/pricing
- https://extensiondownloader.com/en/pricing
- https://extads.dev/
- https://scribe.com/pricing
- https://blaze.today/plans/
- https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost
- https://gr0w.app/learn/browser-extension-business
- https://trend-radar.app/item/33745

反例/低收入信号沿用 R1 的 SaveAIChats 等历史记录：公开支付连接出现近期 $0 和低累计金额，说明产品上线、AI 主题或技术完成均不保证付费。R1 的其他收入数据必须保留原口径和来源，不与本表合并成同一时期收入榜。

## 8. OpenDesk 商业适配和初步优先级

以下为研究排序，不是正式 OPP/EXP 决策：

| 优先级 | 机会方向 | 主宇宙 | 经营角色 | 依据 | 当前判断 |
|---:|---|---|---|---|---|
| 1 | 企业网页工作流定制交付 + 持续维护 | U4 | 企业现金流 | 已有公开采购需求、专业报价、可按验收里程碑收费 | 最值得先做低成本买方验证 |
| 2 | MV3 迁移、扩展修复、兼容与权限审计 | U4 | 企业现金流 | 有明确服务套餐和公开报价 | 可产品化为诊断/修复套餐，先确认真实客户 |
| 3 | AI-Native 扩展工厂/白标交付 | U1/U4 | 生态扩张 + 企业现金流 | 可利用公共框架，但成本优势未实测 | 先完成三个对照基准，再卖效率承诺 |
| 4 | 垂直 Workflow / SaaS | U2 | 垂直产品收入 | Scribe、Text Blaze 等证明相关工作流订阅模型存在 | 只从真实重复需求切入，沿用 OPP/EXP |
| 5 | 扩展自有 UI 赞助推荐 | U3 | 流量与获客 | ExtAds 已有同类网络，政策路径相对清楚 | 先测自有库存和广告主需求，不建平台 |
| 6 | 扩展数据情报/API | U1/U3 | 生态扩张 | Chrome-Stats、Extension Downloader、Ext Watch 有订阅/数据产品 | 需证明数据更新、授权和差异化 |
| 7 | CRX 下载站 | U3 | 流量与获客 | 有搜索需求，但用户留存、安装转化和安全成本不清楚 | 暂不优先独立经营 |
| 8 | 跨网站页面赞助卡片 | U3 | 流量与获客 | Chrome FAQ 有窄用途条件性示例 | 需独立产品目的、政策审核和广告主证据 |
| 9 | 广告交易平台/开发者市场 | U1/U3 | 生态扩张 | 需双边流动性、审核、归因、结算和反作弊 | DEFER；先用现成网络/人工小规模验证 |
| 10 | 替换/遮挡原站广告 | U3 | 无 | 与平台政策、网站利益和用户信任冲突 | 否决 |

### 8.1 与已有应用的映射方法

- 现有扩展可以作为产品交付能力的展示案例，但必须审查代码质量、权限、测试、维护状态后再对外宣传。
- AI Send Queue、Web Flow、Web Markdown Clipper 等已有工具可以用于验证统一宿主和可复用模块；不能因为代码存在就推断客户愿意购买。
- 现有应用的商店安装数、用户数和真实活跃度必须从各自可授权后台读取，不在本报告估算。
- 任何已有 OPP/EXP 继续以唯一账本状态为准。AI Platform Companion、CreatorOps、Seller Payout Auditor 等历史决策不得由本研究覆盖。

## 9. 低成本商业实验建议（不创建实验、不执行联系）

### 实验 A：企业工作流付费诊断

- 目标买方：SaaS 厂商、运营团队、企业 IT 或数字代理商。
- 产品化报价前置物：一个真实网页任务、现有流程、错误成本、权限边界和验收定义。
- 验证动作：先完成公开案例研究与可复用演示；经用户批准后再联系潜在客户。
- 成功标准：至少 3 个合格买方确认具体任务；至少 1 个书面预算/报价流程；最好有付费诊断或小额试点。
- 失败标准：只有“有兴趣”而无预算、没有高频任务或网站条款不允许。
- 未获授权不得联系客户。

### 实验 B：MV3 迁移/修复套餐

- 目标买方：仍在维护旧扩展的开发者、小型 SaaS 和代理商。
- 交付边界：只承诺审计、迁移计划、修复范围、测试和发布支持；不保证商店必定批准。
- 成功标准：获得真实代码审计请求、书面报价或付费小单；记录返工和售后。
- 失败标准：项目均是极低价、需求不清、客户无权提供源代码或不愿为测试/维护付费。

### 实验 C：赞助推荐小样验证

- 不建设广告平台。
- 先用自有扩展 UI 做静态、清晰标识的赞助位概念验证，不接入用户浏览历史。
- 通过公开广告主报价页/授权商务渠道核实预算，不未经授权联系。
- 成功标准：有明确广告主、书面报价或预付款意愿；有可测量且合规的库存；预计净收入覆盖素材、销售、审核和技术成本。
- 失败标准：广告主只愿按未验证点击付费、没有足够 WAU、或政策审核不确定。

### 实验 D：AI-Native 同任务基准

- 选三个任务，统一需求和验收矩阵。
- A/B/C 三种方法分别计时、记录成本、缺陷和维护。
- 不预设 OpenDesk 必须获胜；如果框架适配和维护成本更高，应承认不适合该类项目。
- 只有当至少两类任务在质量不下降时显著降低总交付成本，才将其写成有证据的销售优势。

## 10. 研究缺口与下一阶段交接

本轮尚未达到用户要求的完整 R2 验收目标：
1. 15–30 家第三方目录/下载/数据平台的完整竞品审计未完成；目前有多个已确认对象，但不少仅为待核候选。
2. 50 条近期公开外包需求未完成逐条采集、去重、预算/发布日期/客户采购记录核验。
3. 10 家服务商的统一范围报价对比未完成。
4. 广告主真实预算、ExtAds 实际 CPM、广告库存、发布者收益和成交未独立验证。
5. 至少 10 个收入案例中，一部分仍为创始人自述或二手整理，需追溯原始来源并补失败/低收入样本。
6. 三个 AI-Native 对照基准尚未运行。
7. 没有实际客户访谈、客户联系、合同、订单、广告投放或收入数据。
8. 没有独立专家评审；本轮评分不能冒充十位独立专家意见。

### 下一轮 P0 顺序

1. 完成 50 条近期公开采购样本，逐条保存 URL、日期、客户、预算、期限、技术要求、采购可信度和成交可验证性；不足时报告实际数量，不凑数。
2. 完成 10 家服务商同口径比较，区分个人低价、专业工作室和企业工程公司。
3. 补齐 15–30 个分发/目录/情报竞品的流量估算来源、月份、地区、关键词、价格、广告和文件安全责任。
4. 对 ExtAds 及其他扩展广告产品核验库存要求、广告主价格、结算、SDK、隐私和开发者收益；不将营销数字当交易证据。
5. 追溯 10 个商业案例原始访谈/付款页面，补失败、低收入和停止维护的反例。
6. 执行三项同任务基准并留存可复核工时与测试记录。
7. 完成后再给商业 Top 5 最终排序与专家反方审计。

## 11. 质量评分与验收结论

| 维度 | 当前评分 | 原因 |
|---|---:|---|
| 战略框架一致性 | 96 | 沿用 U1–U4 和原账本 |
| 官方政策核查 | 94 | Chrome 核心规则及 Edge/Firefox 方向已核查，Firefox/各地法律仍需深化 |
| 广告网络竞品 | 82 | 有直接竞品和政策，但没有独立交易数据 |
| 分发网站竞品 | 65 | 有候选和价格页，未完成 15–30 家深度核查 |
| 外包需求证据 | 58 | 已打开少量真实公开样本，未完成 50 条 |
| 服务商报价 | 72 | 已有多层价格样本，未完成 10 家同口径深度核查 |
| 商业案例 | 78 | 多个可追溯价格/自述案例，原始财务审计不足 |
| AI-Native 成本验证 | 35 | 只有可复现基准设计，尚无运行数据 |
| 单位经济 | 55 | 有计算口径，没有可靠实际 CPM/CAC/毛利参数 |
| 反方审计 | 88 | 明确识别证据不足、政策否决和幸存者偏差 |

以上是同一研究流程的自评，不是独立专家投票。综合评分不代表验收通过。

**当前结论：PARTIAL / NOT_ACCEPTED。** 不满足 95/100 目标，也未完成 50 条需求和三个工程基准。允许作为 R2 阶段研究增量保存，不允许对外宣称“商业模式已验证”或“OpenDesk 开发效率已证明领先”。

## 12. 来源索引（公开页面，研究日 2026-12-08）

### 官方政策
- https://developer.chrome.com/docs/webstore/program-policies/ads
- https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines
- https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines-faq
- https://developer.chrome.com/docs/webstore/program-policies/affiliate-ads/
- https://developer.chrome.com/docs/webstore/program-policies/limited-use
- https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies
- https://extensionworkshop.com/documentation/publish/add-on-policies/
- https://blog.mozilla.org/addons/2025/10/23/data-collection-consent-changes-for-new-firefox-extensions/

### 广告/数据情报/分发
- https://extads.dev/
- https://extads.dev/company/faq/
- https://chrome-stats.com/pricing
- https://extensiondownloader.com/en/pricing
- https://extensiondownloader.com/crx-downloader
- https://www.crxdl.org/
- https://extwatch.com/blog/chrome-extension-analytics-tools

### 外包与开发服务
- https://www.upwork.com/freelance-jobs/browser-extension/
- https://www.upwork.com/freelance-jobs/chrome-extension/
- https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-Amazon-Seller-Profit-Calculator-MVP_~022129696563676803671/
- https://www.upwork.com/freelance-jobs/apply/Senior-Chrome-Extension-Developer-Needed_~022094889646293670188/
- https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-TypeScript-Manifest-Media-Metadata-Thumbnail-Extraction-Pipeline_~022125940783664545633/
- https://www.fiverr.com/categories/programming-tech/software-development/browser-extension
- https://www.fiverr.com/resources/guides/costs/chrome-extension-developer
- https://jskbusinesssolutions.com/offers/browser-extension/
- https://www.zawntechnologies.com/chrome-extension-development.html
- https://www.trustoryx.digital/services/software-development/chrome-extension
- https://www.browserdevelopers.com/services/chrome-browser-extension-development

### 收费与商业案例
- https://scribe.com/pricing
- https://blaze.today/plans/
- https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost
- https://gr0w.app/learn/browser-extension-business
- https://trend-radar.app/item/33745


---

## 13. R2 第二轮增量：近期采购需求、采购质量与平台政策细化（2026-12-08）

本节是第二轮新增证据，不覆盖前文。公开招聘页面会随时间变化，采集日期为 2026-12-08；职位预算和状态只代表页面抓取时可见内容。

### 13.1 新增 Upwork 公开需求样本

| ID | 公开需求 / 原始 URL | 时间/预算 | 客户与任务 | 采购质量判断 |
|---|---|---|---|---|
| UJ-01 | [HIPAA-ready AI browser agent](https://www.upwork.com/freelance-jobs/apply/Build-HIPAA-ready-browser-agent-Chrome-side-panel-Playwright-Claude-OpenAI_~022107321039009011461/) | 搜索结果显示近期发布；$85–100/h；30+ h/周；6+ 月 | 美国医疗收入周期公司；Chrome Side Panel + Playwright + Claude/OpenAI；PHI 场景，但首期仅合成数据、只读、审计轨迹、站点 allowlist、Azure 部署、无第三方遥测、付费试点及长期维护 | **高质量采购信号 C**：客户资料、预算、技术范围、里程碑和合规要求清晰；页面称 $255K 历史支出、9 hires，但仍非本项目成交证明 |
| UJ-02 | [Dealership Group MV3 + Apps Script](https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Manifest-Google-Apps-Script-Automation-for-Dealership-Group_~022127522267782847712/) | 2026-11-30；$2,000 固定价 | 5 家汽车经销商；扩展读取库存车辆字段、Gemini 生成 Marketplace 描述、填充表单、Google Sheets 记录、每日 CSV 库存核对、交付源码和 README | **高质量采购信号 C**：真实业务组织、明确工作流、五门店、明确预算与验收/维护意向；需核实站点/平台自动化规则与账号授权 |
| UJ-03 | [MV3 bug fix + permission audit](https://www.upwork.com/freelance-jobs/apply/Web-Development-Google-Chrome-Extension-Bug-Fix-and-Manifest-Audit-JavaScript-TypeScript_~022129970624956953175/) | 2026-12-08 附近发布；$25–50/h；1–3 月 | 复现 Service Worker/content script/popup 故障；Manifest V3 审查；权限收敛；API/REST 调用审计；修复说明与交接 | **明确服务采购需求 C**；页面客户历史支出较低（搜索页面显示 $505、6 hires），应谨慎评估预算兑现和范围 |
| UJ-04 | [Chrome extension + Node/TypeScript](https://www.upwork.com/freelance-jobs/apply/Chrome-extension-Node-TypeScript_~022103227940107921725/) | $25–40/h；6+ 月；初始约 15 h/周后 5–10 h/周 | 已有 MV3 扩展与 AWS Node/TypeScript 后端；维护 content scripts、service worker、popup/options、CWS 发布、权限变化和 AWS 服务 | **较强持续采购信号 C**：客户页面显示 $434K 历史支出、215 hires、12 active；50+ proposals、7 interviewing。是维护合同价值的重要证据 |
| UJ-05 | [AI-powered extension + web automation](https://www.upwork.com/freelance-jobs/apply/Expert-Full-Stack-Developer-MERN-for-Powered-Browser-Extension-Web-Automation_~022117567753268963958/) | $20–38/h；6+ 月；30+ h/周 | AI 浏览器扩展、网页自动化、MERN 后端和 Dashboard | **中等采购信号 C**：范围较大且长期，但 50+ proposals、0 interviewing；需警惕需求方尚未筛选/预算与实际能力错配 |
| UJ-06 | [Chrome extension MVP – Amazon FBA profit calculator](https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-Amazon-Seller-Profit-Calculator-MVP_~022129696563676803671/) | 2026-12-06；$500 固定价 | Amazon 商品页 Side Panel、输入采购成本、Amazon 费用、利润/ROI、价格与销量排名；三阶段付款 | **中等采购信号 C**：明确预算、里程碑和知识产权要求；15–20 proposals、0 interview，不能视为成交 |
| UJ-07 | [Video face matching extension](https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-Video-Based-Face-Matching-Verification-System-for-Spain-Appointment_~022129514232035542208/) | 2026-12-06；$50 固定价 | 本地视频抽帧、人脸检测/比对、预约网站页面识别 | **低质量预算信号 C**：技术范围与预算严重不匹配；涉及生物识别和第三方网站流程，不作为推荐服务切入点 |
| UJ-08 | [Job-board extension long-term developer](https://www.upwork.com/freelance-jobs/apply/Senior-Chrome-Extension-Developer-Needed_~022094889646293670188/) | 页面显示 $1,000–1,300/月；长期 | 求职站简历定制、自动化和错误日志，要求现成 Demo | **中等采购信号 C**：明确长期维护需求；客户历史支出页面显示 $31K、35 hires，但需确认职位仍开放 |
| UJ-09 | [Job application autofill](https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Developer-Job-Application-Autofill-Tool-Manifest_~022092151010648409465/) | 页面预算 $50 固定价 | Workday/Greenhouse/iCIMS 表单填充、保存档案、管理面板、Supabase | **低预算采购信号 C**：页面显示 1 hire；自动化行为需逐站授权和平台规则核查 |
| UJ-10 | [PhysWall extension user acquisition](https://www.upwork.com/freelance-jobs/apply/Personalized-email-outreach-for-free-Chrome-extension-physics_~022122050714733664926/) | 页面显示 $200 固定价试单，后续约 10 h/周 | 免费物理/AI 扩展，寻找教师、学生、工程师和内容创作者，人工个性化触达；禁止买名单、群发、假安装和刷评 | **真实获客服务需求 C**：可作为 U3 获客服务旁证，不是扩展开发采购；规则强调人工研究和隐私合规 |
| UJ-11 | [Frontend + React Native + AI + Chrome extensions](https://www.upwork.com/freelance-jobs/apply/Frontend-Developer-React-React-Native-AI-Chrome-Extensions-Long-Term_~022128739274613382097/) | 页面近期发布；预算需打开完整职位确认 | B2B SaaS 的前端、AI 功能和 Chrome 扩展持续开发 | **方向相关 C**：完整预算与采购记录尚缺，不计入预算统计 |
| UJ-12 | [Chrome extension + Google Apps Script dealership](https://www.upwork.com/freelance-jobs/apply/Chrome-Extension-Manifest-Google-Apps-Script-Automation-for-Dealership-Group_~022127522267782847712/) | 同 UJ-02 | 同一经销商工作流样本 | **重复项**：不重复计数，表中 UJ-02 为 canonical row |

**样本计数纪律：** 本轮新增 11 个记录，其中 1 条为重复链接，1 条属于扩展获客服务而非开发，1 条预算未核实；可计入“开发/维护采购”的不同链接最多 8–9 条。前文已登记的 Upwork 样本与本节有交叠，不能简单相加宣称完成 50 条。Upwork 分类目录显示 89 条 Browser Extension job、26 条 Chrome Extension Developer job，但目录结果含相邻/噪声职位，且页面计数会变化；它们不是 89/26 条合格需求，更不是市场规模。

### 13.2 新增采购证据带来的判断变化

最强信号并非“低价做一个小插件”，而是三类更有价值的采购：
1. **企业级 AI 浏览器代理**：HIPAA 场景、合成数据、只读优先、allowlist、审计轨迹、Azure、模型供应商限制、prompt injection 测试、付费试点和长期维护。预算 $85–100/h，说明买方为合规、数据边界和工程责任付费，而不是只买代码。
2. **跨系统内部工作流**：五门店汽车经销商、网页字段读取、AI 文案、Google Sheets、每日 CSV 对账，预算 $2,000。这个范围与 OpenDesk 的扩展 + Workflow + SaaS 集成能力更贴近。
3. **已有扩展长期维护**：6+ 月、$25–40/h，覆盖扩展、Node/TypeScript、AWS、CWS 发布和权限变更；它证明维护/发布/兼容是可独立采购的持续工作。

因此 U4 产品化服务应从“Chrome Extension Development”进一步收敛成三类有验收标准的套餐：
- MV3 Reliability：复现、修复、权限审计、回归和发布支持。
- Browser Workflow Pilot：一个授权网站/业务流程、人工审批、审计回执和集成。
- AI Browser Agent Engineering：allowlist、只读/写入分级、数据隔离、模型白名单、人工确认、失败恢复和安全测试。

### 13.3 Fiverr 公开市场价格的正确解释

Fiverr 目录在本轮抓取时显示 677 个 Browser Extensions 服务结果，示例起价从 $10、$20、$30、$50、$75、$100 到 $300 不等，目录评分约 4.9/5、约 7K 评论。Fiverr 自己的 2026-08-03 成本指南称：
- 固定价平均 $198.69；
- 小型扩展 $150–600；
- 中等复杂度 $800–2,500；
- 高级 $3,000–8,000+；
- 企业扩展 $10,000+；
- 小型项目估算 15–30 小时，中型项目 40–80 小时。

这些是 Fiverr 平台数据和编辑指南，不是行业全市场均价，也没有包含所有企业采购、维护、税费、退款与售后。低价起步服务与企业端项目不可直接比较。它们反而揭示 OpenDesk 不应定位为“更便宜的扩展代写”，而应定位为可验证的可靠交付、维护和合规工程服务。

### 13.4 Firefox 广告政策补充

Mozilla 当前 Add-on Policies 的 Monetization 条款明确：
- 在网页内容中注入广告，必须清楚识别内容来自该扩展。
- 修改网页内容或通过重定向插入联盟推广标签不允许。
- 在明确标识为扩展自身 UI 的位置展示联盟推广可以接受。
- 浏览活动仅可作为扩展主要功能的一部分进行传输；个人信息需明确说明并由用户主动 opt-in。
- 传输数据必须限于功能所需，用户需有清晰控制。

这使 Firefox 的跨网页广告/联盟改写边界比“只要标注就行”更严格。不能将 Chrome 的条件性规则直接平移到 Firefox。

### 13.5 本轮来源

- Upwork 采购样本：见 UJ-01 至 UJ-11 原始 URL。
- Upwork 目录（页面计数快照）：https://www.upwork.com/freelance-jobs/browser-extension/ ；https://www.upwork.com/freelance-jobs/chrome-extension/
- Fiverr 目录：https://www.fiverr.com/categories/programming-tech/software-development/browser-extension
- Fiverr 2026 成本指南：https://www.fiverr.com/resources/guides/costs/chrome-extension-developer
- ExtAds 官方产品页：https://extads.dev/
- Chrome Ads：https://developer.chrome.com/docs/webstore/program-policies/ads
- Chrome Quality Guidelines：https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines
- Chrome Quality Guidelines FAQ：https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines-faq
- Chrome Affiliate Ads FAQ：https://developer.chrome.com/docs/webstore/program-policies/affiliate-ads-faq
- Edge Add-ons policies：https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies
- Firefox Add-on Policies：https://extensionworkshop.com/documentation/publish/add-on-policies/

**R2 当前状态仍为 PARTIAL / NOT_ACCEPTED。** 新增的采购样本增强了 U4 需求证据，但没有改变“无真实 OpenDesk 客户付款、无成交核验、无工程基准数据”的事实。


## 13. R2.1 · 2026-12-08 · 海外外包数据源、商业研究 Skills 与开源工具复用

### 13.1 历史资料恢复：先区分三类“网站列表”

已恢复 R1 中的外包/采购来源清单：Upwork、Fiverr、Freelancer、Contra、Toptal、PeoplePerHour、LinkedIn Jobs/Services、专业开发商官网和公开采购平台。

需要纠正一个容易混淆的口径：
- `competitor-research.zh-CN.md` 的“22 家竞品”是 22 个浏览器/AI/自动化/数据/卖家产品及 SaaS 价格案例，不是 22 个海外外包网站。
- `BROWSER-EXTENSION-ECONOMY-AND-AI-NATIVE-SERVICES-R1.zh-CN.md` 中列出的 7 类外包来源是市场调查入口，不是已完成的采购需求数据库。
- `OPEN-SOURCE-TOOLS.zh-CN.md` 与 `skill-audit.csv` 已经审计 13 个 Marketing Skills；这批 Skills 是研究方法，不是市场数据来源。

本次新增：
- [海外外包、人才网络、代理商目录、政府采购及流量数据源注册表](data/outsourcing-source-register.csv)：34 个来源，区分来源类型、可证明内容、不能推断的内容、优先级和核查状态。
- [公开采购需求样本模板](data/outsourcing-demand-sample-template.csv)。
- [开发服务商报价与能力模板](data/developer-service-provider-template.csv)。

### 13.2 来源分层与用途

| 来源类型 | 代表来源 | 能证明什么 | 不能直接证明什么 |
|---|---|---|---|
| 买方项目市场 | Upwork、Freelancer、Contra、PeoplePerHour、Guru、Workana | 公开项目、预算、范围、时间、竞争提案、买方历史 | 实际成交价、实际到账和长期续费，除非有交易证据 |
| 卖方服务目录 | Fiverr | 服务套餐、公开起价、评价、供给密度 | 买方采购需求、真实销量和服务商利润 |
| 筛选型人才网络 | Toptal、Arc、Lemon.io、Gun.io、Turing、A.Team、Braintrust | 人才定位、筛选机制、合同形式、费率/报价机制 | 浏览器扩展项目需求量；供应商宣传的候选人数量不是活跃供给 |
| 代理商目录 | Clutch、GoodFirms、DesignRush | 公司服务、小时费率区间、最低项目预算、客户评价和案例 | 实际发票金额；赞助排名不等于自然排名 |
| 职位网站 | LinkedIn Jobs、Indeed、Wellfound | 招聘/合同岗位、技能需求、期限、组织招聘信号 | 外包项目预算；全职岗位不能计入外包项目样本 |
| 政府采购 | SAM.gov、UK Contracts Finder/Find a Tender、TED、CanadaBuys、AusTender | 招标公告、采购范围、预算/合同金额、授标记录 | 合同金额不等于已支付金额；公告不等于中标 |
| 服务商官网 | JSK、ZAWN、Trustoryx、Browser Developers | 服务范围、公开报价、交付定位、案例自述 | 独立验证的成交、收入或毛利 |
| 流量/SEO 工具 | Similarweb、Semrush、Ahrefs、DataForSEO | 第三方流量/关键词/反向链接估算 | 网站后台访问、安装、活跃用户和收入 |

本轮已核验的来源页面包括：
- Upwork Chrome/Browser Extension 职位目录：页面可显示近期职位、预算和项目类型；页面计数是动态快照，不是市场规模。
- Fiverr Browser Extensions 分类：页面显示服务商供给与套餐价格，不能计作买方需求。
- Workana：官网自述每月超过 25,000 个跨类别项目，这是平台级自述，不能推断浏览器扩展项目数量。
- Guru：公开项目页可见预算区间、发布时间和收到的报价数。
- PeoplePerHour 官方帮助说明买方可购买固定价 Offer、发布项目或向服务商询价，并通过 escrow 保障付款；这说明平台交易机制，不等于特定项目已成交。
- Gun.io、A.Team、Arc、Lemon.io 等适合比较筛选人才、月度 retainer、小时费率和团队交付模式，不应与低价竞标平台放进同一价格均值。
- Clutch、GoodFirms、DesignRush 的目录/评价可用于建立服务商样本，但需标记赞助排名、验证口径和目录筛选偏差。
- SAM.gov、TED、CanadaBuys、UK Contracts Finder 和 AusTender 提供政府采购公告/授标或合同记录，是比职位数量更强的采购证据；仍要区分公告、授标、合同金额和实际付款。

### 13.3 采购样本采集规则

R2 下一阶段建立至少 50 条近期、去重的浏览器扩展/网页自动化公开需求；优先窗口为最近 180 天，记录发布日期和观察日期。若有效样本不足 50 条，报告实际数量，不补造。

搜索词族：
- Chrome Extension Developer / Browser Extension Development
- Manifest V3 Migration / Extension Maintenance
- Chrome Extension Bug Fix / Compatibility Audit
- Browser Automation / Web Automation
- AI Browser Agent / Agentic Browser Workflow
- Enterprise Browser Extension / Internal Extension
- White-label Extension / OEM Browser App
- CRM / ERP / Helpdesk Browser Integration
- Extension Security / Permission Audit / Store Publishing

每条需求至少记录：
- 原始 URL、平台项目 ID、发布日期、观察日期、页面状态。
- 买方地区/客户类型、项目目标、范围、目标浏览器、技术栈。
- 固定价/时薪/预算区间/币种、期限、工时、截止日期。
- 提案数、买方历史支出/雇佣率/付款验证（仅在页面公开时）。
- 是否为真实买方发布、是否为招聘而非外包、是否有明确采购意愿。
- 授标/雇佣/合同/实际付款分别记录；不可用一个“成交”字段混为一谈。
- 重复项目簇、证据等级、原始页面快照位置和缺失项。

去重规则：优先按平台原生项目 ID；跨站转发则按标题、买方、描述相似度和日期形成 duplicate cluster。一个项目跨多个平台发布只计一个独立需求。

**重要来源纪律：**
- Fiverr 卖家套餐是供给价格，不是买家需求样本。
- LinkedIn 只使用公开可访问页面/搜索结果和经授权的官方工具；不抓取 LinkedIn，不收集个人联系人或非公开个人资料。
- 不绕过登录、付费墙、验证码、访问限制或网站条款；被阻止时标记 BLOCKED，改用允许的公开来源。
- 不联系客户、供应商、广告主或平台工作人员；任何一手访谈、注册、Demo 或采购操作都必须另行取得用户批准。
- 预算、报价、平台“付款验证”、客户历史、授标和真实到账是不同证据字段。

### 13.4 Skills 复用策略：按研究阶段调用，不要一次性运行全部 Skills

#### A. 已审计的 13 个 Marketing Skills

沿用固定版本：
[coreyhaines31/marketingskills @ 2bf95edb4ebd37198ab7fd18b99ba95c2145ec64](https://github.com/coreyhaines31/marketingskills/commit/2bf95edb4ebd37198ab7fd18b99ba95c2145ec64)

最适合本轮的顺序：
1. `reverse-engineer-marketing`：还原服务商/竞品增长时间线，结合价格变化、招聘、渠道和公开流量；付费数据调用需预算授权。
2. `competitor-profiling`：对服务商、扩展数据平台、广告网络和 SaaS 竞品建立同口径档案；原始抓取、SEO 和评论资料按日期保留。
3. `customer-research`：从公开评论、论坛、社区和项目需求中提取真实任务、痛点、替代方案和购买触发；公开评论不能代表总体。
4. `pricing`：比较 SaaS 订阅、按席位、按用量和价值计价；不能仅复制竞品价格。
5. `analytics` / `attribution`：后续仅用于 OpenDesk 自有、获得同意的数据，核对有效线索、付费订单、渠道成本和贡献毛利。

#### B. 已发现但不在原 13 项审计范围内的补充 Skills

这些文件已读取，但尚未纳入 OpenDesk 的完整安全/许可/脚本测试审计：
- `prospecting`（marketingskills 1.8.0）：按 ICP 和公开需求信号找买方；其规范明确禁止抓取 LinkedIn。
- `offers`（1.0.6）：把企业服务打包为固定范围、里程碑、保障和风险边界；适合 MV3 迁移/修复套餐与 Browser Workflow Pilot。
- `sales-enablement`（2.4.4）：把证据转为服务方案、案例、RFP 和异议处理；不能写无证据的竞争优势。
- `marketing-plan`（1.2.6）：适合研究完成后的渠道计划，不是当前数据采集的第一工具。

#### C. 额外商业/研究 Skills 候选

[alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills) 的公开 LICENSE 为 MIT；已检查文件：
- `commercial-skills` 2.8.0：商业问题路由。
- `pricing-strategist` 2.8.0：定价模型、WTP 区间和套餐结构。
- `channel-economics` 2.8.0：全口径渠道服务成本、渠道 ROI 和渠道组合。
- `partnerships-architect` 2.8.0：Referral/Reseller/OEM/SI 合作分层、分成和联合 GTM。
- `market-research` 2.9.0：TAM/SAM/SOM、抽样计划、细分评分。
- `product-research` 2.9.0：研究方法、样本饱和和跨参与者洞察合成。

这些 Skills 是商业决策/计算方法，不是自动数据来源；必须把经核验的输入数据交给它们，不能让示例数据或默认假设伪装成市场事实。

#### D. Skill 发现目录，不等于质量认证

- [VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills)：收录 competitor-analysis、market-sizing、market-segments、ICP、GTM 等候选技能；目录仅用于发现，逐个核对源码、许可证、依赖和输入输出。
- [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills)：含 Lead Research Assistant、Competitive Ads Extractor 等候选；需要检查 API 依赖、权限、采集边界和许可证。
- [Agent Skills Specification](https://github.com/agentskills/agentskills)：定义可移植 Skill 的 `SKILL.md`、脚本、references 和 assets 结构；它是格式规范，不是商业研究方法。

### 13.5 开源工具的适用性和禁用边界

| 项目 | 适合用途 | 本轮处理 |
|---|---|---|
| [Crawl4AI](https://github.com/unclecode/crawl4ai) | 在网站允许的前提下提取公开网页、转 Markdown/结构化数据 | Apache-2.0；可作为候选，先小样本审计，不绕过网站限制 |
| [DuckDB](https://github.com/duckdb/duckdb) | 分析 CSV/Parquet、去重、聚合、时间序列和单位经济 | MIT；优先复用现有 R1-D 数据流程，不重复下载已有数据 |
| [SearXNG](https://github.com/searxng/searxng) | 自托管元搜索和公开搜索入口聚合 | AGPL-3.0；需评估部署与网络服务许可义务；当前不必部署 |
| [BettaFish](https://github.com/666ghj/BettaFish) | 多 Agent 舆情分析架构参考 | 仓库标注 GPL-2.0，但 README 同时明确禁止商业用途；存在许可表述冲突，禁止直接用于商业研究流水线 |
| [MediaCrawler](https://github.com/NanmiCoder/MediaCrawler) | 不采用 | 2026-12-05 已归档并删除历史源码；当前公告明确停止维护/分发并反对未经授权采集，不使用历史副本或第三方 Fork |
| [trend-opportunity-radar](https://github.com/datou202307-design/trend-opportunity-radar) | 趋势/机会雷达思路参考 | 仅有基础仓库元数据和许可证声明，未做源码、数据源和结果质量审计 |
| [PostHog](https://github.com/PostHog/posthog) | 未来 OpenDesk 自有产品事件分析 | 当前不是外部市场情报采集工具；混合许可需逐目录核验，不启用默认录屏/会话回放 |

抓取工具许可证只说明工具代码许可，不授予目标网站数据、评论、用户内容或职位页面的再利用权。

### 13.6 建议执行顺序

1. 先用 source register 建立来源覆盖图，确认哪些是买方需求、卖方供给、人才费率、代理商目录、政府采购、职位和流量估算。
2. 先手工核验每类来源的访问规则、公开字段和搜索覆盖，再采集 10 条小样本；字段与去重规则通过后再扩至 50 条。
3. 并行建立 10 家服务商统一报价档案，重点对比范围、交付责任、维护/SLA、IP、权限安全、跨浏览器支持和案例证据。
4. 用 Skills 做分析而不是替代数据：先 profiling/reverse-engineering，再 customer research/prospecting，再 offers/pricing，最后 channel economics/attribution。
5. 只在原始证据和样本结构稳定后，考虑编写 OpenDesk 专属 `commercial-intelligence` Skill；当前不新增重复 Skill、不安装第三方 Skill、不引入新 Agent 框架。

**本增量仅完善研究数据来源和方法，不表示 50 条样本已采集，不改变任何 OPP/EXP 状态，也不批准广告平台或服务产品开发。**


## 14. R2.1 · 2026-12-08 · Marketing Skills 来源、质量与采用边界

本轮发现并审计了此前登记的 13 个 Marketing Skills 的上游来源：
- [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)
- 历史固定 commit：2bf95edb4ebd37198ab7fd18b99ba95c2145ec64
- 固定版本根 LICENSE：MIT
- Skills 文件路径：skills/<skill-name>/SKILL.md
- 这些 Skills 是第三方 Agent 方法包，不是 ChatGPT 内置工具或市场数据来源。

上游 main 比历史固定 commit 前进 48 commits；原 13 项中 5 个 Skill 文件变化。三个核心 Skill 存在 eval 场景定义（18/93、7/37、13/67），但没有执行结果。不得将 eval 数量当作通过率或质量证明。

本轮采用决定：
- reverse-engineer-marketing、competitor-profiling、customer-research：P0，只读方法参考。
- pricing、analytics、attribution：后续按实际买方数据和 OpenDesk 自有授权数据采用。
- marketing-council：仅模拟观点，不是真实专家意见。
- marketing-loops：只参考状态/停止规则，不自动创建调度。
- 不安装全部 13 项，不执行第三方脚本，不购买付费数据，不联系客户。

详细审计、版本矩阵和下一阶段 A/B 测试要求见：
- [SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md](SKILLS-QUALITY-AND-ADOPTION-AUDIT.zh-CN.md)
- [skill-adoption-matrix.csv](data/skill-adoption-matrix.csv)
- [NEXT-PROMPT-COMMERCIAL-SKILLS-AUDIT-R2.2.zh-CN.md](NEXT-PROMPT-COMMERCIAL-SKILLS-AUDIT-R2.2.zh-CN.md)

当前状态：来源与三个核心 Skill 的文档级审阅完成；其余 Skills 的完整文件审计、脚本运行、eval 和 A/B 对照未完成；NOT ACCEPTED AS PRODUCTION TOOLING。


## 15. R2.3 · 2026-12-08 · Commercial Skills 采用策略纠偏

用户明确纠正上一轮方向：不应把商业研究变成第三方 Skills 质量审计，也不应花费大量时间做普通 ChatGPT 与 Skill 的 A/B 测试。应直接利用成熟开源 Skills 推进 OpenDesk 商业变现。

事实澄清：
- 历史 13 项只是 `data/skill-audit.csv` 和 `data/skill-adoption-matrix.csv` 中登记的上游技能子集，不是 13 个已安装本地 Skill 文件。
- 当前仓库 `.agents/skills/` 有 8 个 OpenDesk 第一方工程 Skills，另有一个 Marketplace 预留目录。不得删除或覆盖。
- 上游 [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) 当前包含 53 个 Skill 目录；核查 commit：`b985a4d730746020a35e0cc5b40b41ce09b296d4`。
- 决定直接采用上游完整 53 项。官方安装命令：`npx skills add coreyhaines31/marketingskills`，目标位置为 `.agents/skills/`。
- 本地 Codex 连接本轮不可用，尚未执行安装，状态必须保持 LOCAL_INSTALL_PENDING；不得声称已经安装。
- 旧的 R2.2 Skills 质量审计提示词已废止；审计报告仅保留为历史记录，不再作为商业执行门槛。

后续使用原则：根据商业任务调用对应 Skills，直接读取 SKILL.md 与必要 references 并执行方法；不需要每次加载全部 53 项。重点推进 U4 企业服务、真实买方、采购需求、服务套餐、报价、销售材料、获客和首个付费客户。保留 U1–U4 和唯一 OPP/EXP，不新建重复商业研究框架。
