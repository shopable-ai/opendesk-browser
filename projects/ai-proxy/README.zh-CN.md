# AI Proxy 当前交付状态

**2026-12-25 · 本地安装包 0.3.52，跟随系统与出口 IP。** 浏览器跟随系统时，系统代理客户端可以按域名选择直连或代理。同一页上的检测服务也可能显示不同的公网 IP。请在系统代理客户端按实际域名检查连接记录。直连站点能看到本地网络的公网 IP。清除 AI Proxy 配置不会将系统分流改为统一出口。

快捷侧栏和管理页在确认系统线路时解释分流，预选其他线路仍保留尚未启用的提示。权限被拒或状态未知时不会显示「正在跟随系统」。通用设置的网络恢复说明补充了排查步骤。沿用原权限，无新增探测。已核对本地包、配套独立 Browser 开发构建和内存预览，未替换日常安装。[验证记录](../../artifacts/ai-proxy/system-routing-20261225/verification.md)

**2026-12-25 · 本地安装包 0.3.51，网络恢复。** 在「通用设置 → 网络恢复」选择「恢复跟随系统」，只释放 AI Proxy 自己控制的浏览器线路，保留已保存的代理和规则。确认浏览器正在跟随系统后，可以另行确认「清除代理配置」，删除本工具保存的代理、PAC、订阅和网站规则，保留界面偏好。清除不会更改系统代理、其他扩展或浏览器授权。仅为排障时建议先保留配置。

若只有某个网站打不开，先比较同一网址的直连、系统代理结果，再用同一代理检查其他网站。跟随系统时仍可能经过系统代理。若断电重启后多个网站均打不开，先检查系统代理所指向的客户端是否已运行。客户端已退出时，可重新启动客户端并用它的系统代理开关恢复原设置。不要为排障清空整个浏览器配置。

配套 Browser 宿主在停用、升级或卸载前校验代理归属并释放。重启后只对已记录的停止请求或能核实原安装已被停用、撤销的记录继续收尾。正常启用中的线路保持原状。单独导入 JSON 无法更新固定宿主代码。本轮通过离线交互、定向自动化和独立开发构建，尚未在日常 EGO 安装或做真实断电测试。[本地验证记录](../../artifacts/ai-proxy/network-recovery-20261225/verification.md)

**2026-12-04 · 项目安装包 0.3.50。** 快捷侧栏在确认 Chrome 释放代理控制后显示当前线路及「停止配置待收尾」。隔离 Chrome 155 的真实侧栏复验了配置写入失败、手动收尾和重开读回。首次停止和手动收尾合计只调用一次原生停止，原选线路保留。项目安装包与实测候选逐字节一致，需配套含本次固定侧栏源码的 Browser 宿主。日常 Ego 安装和 production 待验收。[收尾截图](../../artifacts/ai-proxy/status-stop-followup-20261204/native-work/candidate-050/stop-finalization-pending.png) · [操作记录](../../artifacts/ai-proxy/status-stop-followup-20261204/native-work/candidate-050/result.json)

**2026-12-03 · 正式工具包 0.3.49。** 快捷侧栏运行中直接显示「暂停」「停止代理」或「结束直连」。待应用时区分当前线路与待应用的更改。隔离 Chrome 的 12 项原生场景通过，独立复评五项 96–99 分。[原预览对照、关键 UI 条件与验收记录](progress/SIDEBAR-STOP-20261203.zh-CN.md)

**2026-11-23 · 正式工具包 0.3.47。** 已按当前源码重新编译并更新[项目安装包](ai-proxy.opendesk-tool.json)，原打包器同源检查通过。SHA-256 `dd8f4613b969154e34cfa2f88dbf4f864d97b6aac9f4122270731c56e3235ded`。已有 [0.3.46 的安装与运行证据](progress/UI-FUNCTIONAL-TESTS.zh-CN.md)仍对应旧包；0.3.47 未安装验证。

**2026-11-20 · 正式工具包 0.3.45。** 桌面和快捷侧栏互相同步线路时，较长的等待会有就近提示，回读完成后恢复原连接按钮，保留键盘焦点。已在隔离 Chrome 验证双向同步及原生代理读回，须配套本次固定 UI 的 Browser 宿主。[跨窗口同步复验](progress/CONNECTION-SYNC-045.zh-CN.md)

**2026-11-20 · 正式工具包 0.3.44。** 快捷侧栏、桌面设置及「其他代理软件」列表可一键切换已授权线路。新代理线路首次使用时会显示代理名供审阅，取消会保留当前线路。保存规则和编辑代理只保存配置，运行中的线路有变更时才显示「应用已保存的更改」。连接切换独立设计复评 98/100，已在隔离 Chrome 验证实际代理流量及跨窗口切换。需要包含受控切换实现的 Browser 宿主。[一键切换验收](progress/CONNECTION-CONTROLS.zh-CN.md)

**2026-11-20 · 0.3.41 历史记录。** 快捷侧栏与桌面设置统一连接方式、状态和操作，当时通过「应用」提交线路选择。[连接控件复验与评分](progress/CONNECTION-CONTROLS-041.zh-CN.md)

**2026-11-19 · 正式工具包 0.3.40。** UI 通过 38/38（100%），业务通过 29/38（76.3%），真实订阅 S-REAL 沿用已通过的脱敏证据。隔离 Chrome 实测 D07，基础诊断明确显示出口 IP 探测与下载吞吐测速尚未接入，公共 HTTPS 检测、重新读取状态和 HTTP 耗时可用。正式 JSON 与已审阅安装的候选逐字节一致。日常 Profile 与 production 未复测。[0.3.40 验收结论](progress/FULL-ACCEPTANCE-040.zh-CN.md) · [38 项矩阵](progress/UI-FUNCTIONAL-TESTS.zh-CN.md#最新逐项状态及复测条件)

[0.3.39 验收结论](progress/FULL-ACCEPTANCE-039.zh-CN.md)保留其他项目的对应运行证据，包括冷启动后的手动恢复、丢回执时的 PC 状态及跨界面检测回执。[0.3.36 历史验收结论](progress/FULL-ACCEPTANCE-036.zh-CN.md)保留真实订阅、当时通过率和剩余缺口。

**2026-11-19 · 正式工具包 0.3.36。** 同一配置版本的状态刷新保留诊断进度与取消控件。已在独立原生侧栏和 PC 页实测旧回包隔离、线路冲突和撤权、未知结果恢复、备份隐私和拒绝后的存储读回。正式 JSON 与该候选逐字节一致。日常 ego 的观测安装仍是 0.3.30，生产包安装另记。详见 [验收矩阵和逐轮证据](progress/UI-FUNCTIONAL-TESTS.zh-CN.md#第二阶段--逐轮运行记录)。

**2026-11-19 · PC 订阅、诊断与路由补测，正式包 0.3.35。** ego 实测订阅在线更新、错误域名拒绝、编辑取消与保存读回，以及 11 条收藏完整展示。独立 Chromium 实测 SOCKS5 和重叠规则，明确验证 SOCKS4 和冲突多目标规则的应用拒绝。已修正概览与实际收藏功能不符的「Top 5/10」，PC 原生入口在独立候选通过复验。日常 ego 仍为 0.3.30。详见 [运行证据与剩余验收](progress/UI-FUNCTIONAL-TESTS.zh-CN.md#2026-11-19-pc-订阅诊断与路由补测)。

**2026-11-19 · PC 功能验收进行中，正式包 0.3.34。** 在 ego 实测七个设置栏目及代理、规则、诊断和订阅的主要操作，在独立 Chromium 验证实际代理分流、备份替换及通用偏好。PC 栏目刷新恢复已修复，并从原生侧栏入口在独立编译候选复验。日常 ego 的安装记录为 0.3.30。逐项通过条件、结果和剩余缺口见 [PC 功能验收清单](progress/UI-FUNCTIONAL-TESTS.zh-CN.md#第一阶段--可执行验收矩阵2026-11-19)。

**2026-11-19 · PC 管理页复测与订阅隐私修复，正式包 0.3.33。** 在 ego 的真实已安装应用中，鼠标点过全部七个设置栏目，复验通用偏好保存与刷新读回，并沿原审阅入口读取用户提供的订阅，识别 Clash 格式和 1 个 VMess 节点。修复关闭后再次进入订阅详情会填回完整链接的问题，同一页面返回及刷新后重开均验证为空。固定可信开发代码已在浏览器生效，安装记录仍为 0.3.30。详见 [PC 实测与交付记录](progress/UI-FUNCTIONAL-TESTS.zh-CN.md#2026-11-19-pc-管理页复测)。

**2026-11-17 · 核心目标续作：忙态误报修复，正式包 0.3.32。** [目标与 K1–K7 条件](progress/CORE-UI-GOAL-20261117.zh-CN.md)已建立。真实组件红测确认完整侧栏／管理诊断页把非诊断 busy 误报成正在检测及取消；现统一分开操作锁与诊断运行，忙时继续禁止重入，真实运行仍可取消。三种展示、busy 两种组合和原取消／迟到回执检查共 **44/44** 通过；来源保护 **2/2**、包保护 **3/3**、原 Vite 与候选→校验→晋升→同源通过。唯一 JSON **0.3.32／716952 bytes／SHA-256 `3ae522a33c4a1e6c07cb4355b9f1bda02b055e23e1f3ecdb902350fd7cf94c52`**，身份和能力不变。

另一次有界原生操作在同一快捷侧栏实例显式检测 GNU，观察在途运行后点击一次取消，提示消失、按钮恢复，稍后同实例仍为未测试；没有观测到底层晚到回包，不能据此证明原生晚到隔离或传输中止。完整四键数据、五个 P1 收藏、安装对象及 Chrome `system` 前后完全一致，TaskSpace **129** 和 UI 锁已释放。实际安装仍 **0.3.30**，固定可信 Browser 未重编，新忙态修复尚无原生证据；JSON 升级不能替换固定可信代码。七页状态及剩余具体缺口见[功能清单](progress/UI-FUNCTIONAL-TESTS.zh-CN.md)，本轮分层记录见[目标续作证据](evidence/core-goal-20261117.json)。以下同日记录保留前段与历史候选范围。

**2026-11-17 · 新增真实 UI 续测，未发现需改代码的缺陷。** 原生 Header 添加临时 HTTP 代理→保存→返回快捷区→看见“代理配置已保存，未自动应用”通过；真实存储确认仅保存、未隐式选择或应用。通过原独立管理页确认删除临时项，完整四键 namespace、原代理／五个 P1 收藏、安装对象和 Chrome `system` 均恢复／保持基线。GNU 显式检测一次 **HTTP 200／1392 ms**；点击重新识别清空旧结果，切至带查询与锚点的 example.org 后只显示根目标，正常重载及重开后未串页；重开也未重新显示旧保存提示。这些是新增 UI 证据，不是全功能通过。

正式包仍 **0.3.31**，安装仍 **0.3.30**；当前固定可信资源与磁盘相同，原生／session applied revision `6d4f8e773639…0b1a`。调试页内部端口显示已连接，但未发现 live dev 进程或 43119/43120 监听，**本轮不宣称持续编译服务在跑**，亦未启动或重建 Browser。TaskSpace 126／本任务原生侧栏与 UI 锁均已释放；没有读取／请求私密订阅或修改 Clash。没有源码、包或版本变化，不重跑已有效的 Node／来源／包检查，不造提交。七页与快捷入口的已测／未测清单见[UI 功能链最新续测](progress/UI-FUNCTIONAL-TESTS.zh-CN.md)，分层回执见[本轮证据](evidence/ui-followup-20261117.json)。busy-only、同实例在途取消、0.3.31 安装及正式验收仍未验证；下列为历史记录。

**2026-11-17 · 正常入口与职责纠偏已完成核心开发，正式包 0.3.31。** 原生「更多 → 网络诊断」直接打开独立管理页；管理页负责设置、收藏与批量诊断，当前网页轻量检测留在快捷侧栏，不把管理标签冒充原网页。已复现并修正标题添加取消后误留完整设置：现在回到来源快捷面板；内容添加取消仍返回原按钮焦点。新增快捷检测经真实原生点击取得 GNU **HTTP 200／1227 ms**，仅请求公开 HTTPS 根地址；回到网页后目标恢复，旧结果清空。保存提示跨页面保留、busy 不冒充诊断运行、手动刷新同步检测目标均有定向覆盖。

本次 **81 项相关组件／导航／表单检查、2 项来源保护、3 项打包保护通过**；原 Vite、来源锁、候选晋升与正式包同源检查通过。唯一正式 JSON 为 **0.3.31／716968 bytes／SHA-256 `3a45070e…f721`**，能力不变，**尚未安装**；实际安装仍为 0.3.30。固定可信代码已由原 `npm run dev` 输出到 `dist/development`，原生调试显示连接及 revision `c43ce1a71a2e…`，实际资源与磁盘逐字节一致。完整 namespace、安装对象和 proxy 最终回读与接管时一致，仍为 `system`；TaskSpace 124 已 finish，桌面锁已释放，原开发服务随后在并行变更重编时触及默认 4GB heap 退出；已用仅进程级 8GB heap 恢复原命令，PID **45162** 保留运行，当前输出 revision `f891fd18f70a…`。恢复后未重新操作浏览器，前述连接／资源证据仅对应采样时的 revision。旧 goal 保持原暂停边界，原生取消／在途迟到结果、production、全 CI 与模型验收没有恢复。最终独立入口复评 **96/100**，执行／证据审计 **93/100、ACCEPT（限本轮核心开发）**，分别计分，不代表正式验收。分层证据见[本轮记录 latestContinuation](evidence/native-core-20261117.json)，下列同日旧记录为接管前历史。

**2026-11-17 · 用户已暂停旧 goal，改为先审计并纠正入口／职责漂移。** 独立产品入口专家 **74/100**，独立反方执行与证据审计 **68/100**；两项都是本轮只读审计分，不是视觉、原生全验收或功能完成率。正式可信「管理／网络诊断／订阅」优先打开独立管理页；本轮为取得原生当前页证据，却走了「标题 More → 添加代理 → 取消空表单 → 侧栏设置 → 网络诊断」。源码允许这条通路，取消添加后会留在 `#/profiles` 并可切全部管理区，但成功 HTTP 回执不证明正式入口正确。反方否决继续反复抢点取消直至旧目标完成；下一条操作改为「公开 HTTPS 网页为活动标签 → 快捷侧栏 → 原标题网络诊断」，核对独立页、目标栏目、返回与当前网页上下文。完整管理／批量诊断归独立页，依赖当前网页的轻量操作仍可合理留在侧栏；是否存在运行故障要先复现，不能只凭源码推断扩大框架。见[审计与本轮分层证据](evidence/native-core-20261117.json)。

已保留成果：原安装器完成 **0.3.28 → 0.3.30**，同 ID、权限未变，安装对象与唯一正式 JSON 完全一致；升级阶段四键 namespace 不变（SHA-256 `4eace3fc…ee25`），代理为 `system`。上述绕行的真实原生侧栏已取得 example.org 200／584 ms、httpbin.org 200／947 ms、www.iana.org 200／572 ms、www.gnu.org 200／1090 ms，界面显示安全 HTTPS 根地址，切换主机后旧当前结果清空。它们不证明正式入口、在途旧回执隔离、网页出口、登录或模型。CUA 取消点击均因元素失效未成立，不计 PASS，也未证明取消处理器有 bug。

三个临时 P0 收藏已由原 UI 删除；最后 AX 只列原五个 P1（ChatGPT、Claude、Gemini、Perplexity、Grok），**完整 namespace／安装对象／proxy 最终回读仍未完成**，不能用升级前后的摘要替代最终恢复。ego TaskSpace **124** 已 handOff，尚未 finish，p1 最后为 `https://www.gnu.org/`；本 owner 桌面锁已释放，后续由新对话复用空间并按原锁协议接管。固定 Browser 的旧收藏提示仍可见，serve／applied revision 未验证；0.3.30 JSON 不证明固定可信 bundle 已更新。本轮只新增原生操作与审计记录，未改产品源码／正式包、未重跑自动测试或构建、未推送。原生取消保持未验证，不再要求用户瞬时抢点；下列旧阶段仅为历史。

**2026-11-16 · 诊断提示修正，正式包 0.3.30；原生核心链仍未验证。** 三语提示删除过时的“收藏尚未接入”，保留使用统计未接入、HTTP 证据与取消边界。仅改原业务文案，未改网络、收藏、生命周期或权限逻辑。两项受影响诊断展示、两项来源保护和三项打包保护检查通过；原 Vite、候选校验、`--promote-from` 与 `--check-project` 通过，唯一正式包已同源更新，能力不变。详见[本轮增量证据](evidence/native-core-20261116.json)及[测试索引](progress/UI-FUNCTIONAL-TESTS.zh-CN.md)。

真实安装读回仍为 **0.3.28**，四键 namespace 与原安装对象未变，代理仍为 `system`。这次 CUA 已能读取 ego 的真实原生侧栏；桌面 UI 锁由并行工作流 owner `od-workflow-followup-20261116` 占用，故未操作导入审阅、当前网页检测或切页／取消，不再将旧 CUA 超时作为当前阻塞。ego TaskSpace 122 已释放，未发起新的检测请求。Browser 固定输出未由本任务重编，读取的资源仍有旧提示，原生调试连接与 applied revision 未读；0.3.30 JSON 不证明可信固定界面已更新。下一条操作是在 UI 资源释放后，经原侧栏审阅将 0.3.28 直接升级至当前唯一正式包 0.3.30，核对数据，再验证公开 HTTPS 当前网页与同实例切页／取消；0.3.29 历史原包只留在 Git 和忽略的本轮证据目录，不重复安装以填清单。本对话核心目标保持未完成。

**2026-11-15 · ego 接管增量，源码与正式包未改。** 已在真实已安装管理 App 完成少量公开收藏的批量检测（example.org HTTP 200／519 ms）、真实取消点击及重开后检测恢复（200／287 ms），两条临时收藏经 UI 删除；完整四键 namespace、安装对象及 Chrome `system` 与本次开始一致。旧自动检查、构建和晋升证据直接复用，没有重跑自动测试或升版。安装再次读回仍为 **0.3.28**；正式包 **0.3.29** 未完成原位安装。ego 能打开真正侧栏，但当前 Page 接口没有提供其可操作句柄；原生 CUA 超时、官方桌面连接器 UNAVAILABLE／429，安装审阅与原生当前网页成功／切页链仍未验证。共享 watcher 重载期间只取得重开后的恢复，不能据此证明同实例迟到回执隔离。详见[最新测试索引](progress/UI-FUNCTIONAL-TESTS.zh-CN.md)与[新增分层证据](evidence/native-continuation-20261115.json)。

**2026-11-15 · 收藏与当前网站诊断开发更新，正式包 0.3.29。** 收藏最多 30 项，支持添加／删除、P0/P1、同组排序及重开回读；检测单站或全部须明确点击，不读取访问历史。当前网站使用原 `currentPage.info`，只展示主机名，并仅对可确认的公共 HTTPS 根地址发送检测；路径、查询和片段不会传入网络请求。IP、局域网名称、带凭证或非标准端口的目标拒绝，无法确定当前网页时显示原因。主机名校验不是 DNS 解析结果或 DNS 重绑定防护证明。

业务仍归本项目，收藏通过原 storage ETag 保存；冲突与未知写入不自动重放。页面变化、取消和关闭同步作废诊断令牌，不等待配置读取；已发出的 GET 无法保证撤回。状态与耗时只在会话内保留，不保存响应正文、不应用代理。184 项相关运行时／UI 检查、4 项准入、2 项来源保护、3 项包门禁及工具 Vite 编译通过；唯一正式 JSON 已经原候选验证后晋升并核对同源。真实管理 App 收藏检测返回 HTTP 200／542 ms，保存／排序／重开／优先级／删除已验证，原有三项数据不变。当前安装仍为 0.3.28，固定可信开发界面已更新；原生控制不可用，0.3.29 原位安装与原生侧栏当前网页成功检测未验证。详见[本轮记录](evidence/favorites-current-20261115.json)，下述 0.3.28 结果保留为历史。使用统计、出口 IP、吞吐、登录／模型与 production 验收继续延期。

**2026-11-15 · 在线订阅与有界 HTTP 诊断已接通，0.3.28 已原位安装。** 先经原 Side Panel「扩展」审阅完成 0.3.25 → 0.3.27，再审阅新增 `network` 能力并升级 0.3.28。两次安装读回均与对应正式 JSON 一致，原完整工具数据未变。业务继续留在本项目，复用公开 `browser.network.request`；固定可信 adapter 仅补齐原分发白名单，仍经原 Host 的安装身份、能力、Origin、手势和撤权检查，没有新增 SDK 或下载后台。

真实 App 已完成：记录临时 `vsray.com` 来源 → 显式下载 → Clash 格式识别为 1 个 VMess、0 无效 → 显式更新再次成功；来源不匹配和危险 YAML 被拒绝，读取中取消后不回填解析结果。完整链接、令牌及原文未进入工具 namespace。公共 HTTPS 检测返回 **HTTP 200 / 507 ms**，取消操作后再次检测返回 **200 / 494 ms**；AI 网站的大响应被标为“响应超出预算，HTTP 状态未交付”，其余网络错误保留原因未知，不冒称网站、登录或模型可用。诊断只保留本次会话内的状态与总耗时，不测吞吐量；SDK 不提供 AbortSignal，取消不等于撤回已发出的 GET。队列停止、迟到结果隔离、超时及权限拒绝恢复具有定向 Node 证据，未扩为真实 Chrome 撤权／断网验收。

唯一正式 [ai-proxy.opendesk-tool.json](ai-proxy.opendesk-tool.json) 为 **0.3.28**，1,072,468 字节，SHA-256 `95588a59b97a386c494077c36a239367b03f7c4e972e237a7da0c9d504004b3e`；原候选 → 门禁 → 晋升 → `PROJECT_PACKAGE_MATCH` 通过，实际安装对象与正式 JSON 一致。177 项业务定向检查、8 项真实 Host 分发回归、4 项安装准入、2 项来源保护及 3 项包门禁通过，工具 Vite 编译通过。现有 `dist/development` 服务连接，固定可信脚本资源与磁盘字节一致；这些不是 production 证据。临时来源经 UI 删除，重开后完整 namespace SHA-256 仍为 `ed2b97e6aee620d4acc967bb55ed24db8ccdfd01b9c284f04005e53a0dcc4a23`，Chrome 保持 `system`，原 R3、收藏、偏好及 Clash 配置保留，TaskSpace 与 UI 锁已释放。详见[缩进清单](progress/UI-FUNCTIONAL-TESTS.zh-CN.md)和[本轮分层证据](evidence/continuation-20261115.json)。收藏网站、自定义网站请求、使用统计、出口 IP、吞吐测速、AI 登录／模型、真实撤权／断网、production 与正式评分继续延期。

## 历史轮次（仅证明各自候选与范围）

**2026-11-15 · 真实订阅与 Clash Verge 功能续测完成。** 用户提供的 Clash 原文曾因未加引号的 UUID 被误判为 YAML 隐式数值而拒绝；现在仅放行精确 canonical UUID，保留危险 YAML 拒绝和凭证脱敏。真实已安装 App 经现有持续开发更新后，原文件识别为 1 个 VMess 节点、0 无效，正确提示需要本地客户端；禁止的引用输入仍被拒绝，原文、完整订阅链接与 UUID 均未进入工具存储。

本轮真实链已完成：保存现有 Clash Verge 的 `127.0.0.1:7897` → 选择但不应用 → 原 Host 线路审阅 → Chrome 受控 PAC 回读 → 新浏览器 HTTPS 请求及 Clash 连接列表核对 → 暂停恢复 `system` → 再应用 → 从基础诊断停止释放。端口 0、删除取消及无选择时禁用应用均已验证。经 UI 清理临时来源／客户端并恢复原选择，重开后完整 namespace SHA-256 仍为 `ed2b97e6aee620d4acc967bb55ed24db8ccdfd01b9c284f04005e53a0dcc4a23`，代理与基线相同；原 R3、收藏、偏好及 Clash 配置保留，TaskSpace／UI 锁已释放。基线、应用、停止后三次出口一致为日本，不能声称换了出口，也不证明 AI 登录或模型可用。

修复与可信来源定向检查 6 项、包安全 3 项、工具编译及原打包器晋升／同源检查通过，唯一正式包 **0.3.27**，1,062,954 字节，SHA-256 `c23829f95906ca3e5b462c9cf6732d84dd7ad89d3074a4410697396e76cf65b7`；**本轮未安装升级**，原安装身份仍对应 0.3.25，固定可信运行代码与 JSON 分层记录。在线订阅下载、内置 HTTP／测速仍未接入；认证、真实分流／任意 PAC、故障／撤权、官方服务、production 与正式 95+ 验收未测。见[带缩进测试清单](progress/UI-FUNCTIONAL-TESTS.zh-CN.md)及[分层证据](evidence/network-functional-20261115.json)。下列“真实线路延期”仅保留各历史轮次范围。

**2026-11-15 · 修复管理页「＋ 添加代理」在中窄窗口偏左。** 旧断点禁用标题容器的 flex 增长，使其收缩为内容宽度；现在仅在原 `management.css` 中让标题容器占满内容区，并使操作组在换行时保持右对齐。可信来源锁同步核对，复用现有 `dist/development` watcher 的配置重载后，真实 App 刷新已显示持久修复，未注入临时样式。320、390、560、561、680、720、721、900、1100、1101、1200px 共 11 个宽度点的按钮右边缘均与内容区重合，没有标题重叠或页面横向溢出；添加表单打开／关闭通过，未保存配置或应用代理。

工具编译、7 项相关包／沙箱检查及 2 项可信 CSS 来源保护检查通过，唯一正式包晋升为 **0.3.26**，1,062,941 字节，SHA-256 `7dea8e60177b158a72730744b35ca2f7d1af964ccf63e715c14c91455ccc93e2`，`PROJECT_PACKAGE_MATCH` 通过；本轮未执行安装升级。`app:update` 的宿主页头 `48px` 源码字符串断言因并行 `src/ui/tool-shell.css` 变化失败，已与本次包检查分开记录，未修改该文件或旧断言。production 与真实线路测试继续延期；本轮截图与宽度记录在 `artifacts/ai-proxy/button-alignment-20261115/`。

**2026-11-15 续测完成：0.3.25 已原位安装，本轮剩余配置管理操作已跑通，当前没有测试在后台运行。** 本节维护当前状态；下面各日期记录只证明当时所列候选与操作，真实线路与正式验收继续延期。

| 用户操作／交付层 | 已完成 | 仍未完成／下一步 |
| --- | --- | --- |
| 配置管理 UI | 本轮完成本地客户端保存／重开／编辑；PAC 无效输入可见拒绝且无写入、有效保存／编辑；客户端、PAC、网站规则的删除取消／确认；实际备份下载／文件导入／预览／取消／确认／刷新回读 | 本轮所列核心操作无遗留；上轮手动代理、规则匹配及订阅手势证据仍按原范围保留 |
| 持久存储 | 本轮写入前重新保全基线；取消操作无写入，导入配置与下载文件一致；所有临时数据经 UI 清理并恢复原选择，完整 namespace 与新基线逐字相同 | 未使用直接存储写入恢复；Chrome 代理始终为 `system`、未接管 |
| Node 检查 | 上轮订阅手势修复相关 33 项检查通过 | 本轮无业务源码变化，未重复运行；这不是 UI 或安装通过 |
| 正式安装包 | 本轮开始时 `--check-project` 通过，0.3.25 同源，SHA-256 `d5110eabb9df9b2b2a48a92b391a407f1027f9ed07a0b1305b85ed2692fc8c45`；正式 JSON 未变 | 无业务源码变化，未重新编译；此检查不代表后续并行框架源码的发行验收 |
| 安装登记 | 原审阅链完成 0.3.23 → 0.3.25，权限未变；侧栏显示 v0.3.25，实读安装对象与正式 JSON 完全一致，升级保留数据 | 已完成；不将安装版本等同于固定可信运行代码的字节身份 |
| Browser 固定代码 | 复用共享 writer 与 `dist/development`；调试页实读开发服务已连接、revision `84cc0dac87459b1760b61d0a40f852007d0e3fe1b0b2a49f2dcf2c779227eacf` | 并行开发随后发生安全重载，已在同一任务空间恢复 App；最终固定运行字节未核验，保留 `NOT_VERIFIED` |
| 当前入口 | 按用户选择使用「您的 ego」原 Profile，经真实侧栏打开设置；本任务空间已释放，原生 UI 锁已释放 | 最初其他 Profile 的 `ERR_BLOCKED_BY_CLIENT` 已解除，不属于 AI Proxy 产品故障 |

本轮不启停代理、不执行 PAC 或外部客户端、不发订阅／诊断请求、不运行采集。真实流量、认证、官方服务、production、全 CI 与新评分继续延期。分享备份按现有合同不含 PAC 脚本文本，不能证明 PAC 完整备份恢复。真实 UI 与存储证据见[上轮功能记录](evidence/functional-20261115.json)及[本轮续测记录](evidence/resume-20261115.json)。

**2026-11-15 · 功能续测与订阅保存修复；0.3.25 包已晋升，后半段受共享开发连接阻塞。** 真实界面验证了规则规范化、优先级／子域名／启停与默认路由的本地匹配，手动代理校验／保存／编辑／取消，四模式只保存选择，PAC 本地生成／保存／编辑，以及状态偏好保存和 Header 草稿取消。全程未调用 APPLY／STOP，Chrome 保持 `system`、`managed=false`；这些结果不证明真实线路或 PAC 执行。

订阅来源保存曾由合成 submit 发起确认，被可信 adapter 以 `E_GESTURE` 拒绝。现在在原始提交按钮点击或非 IME、无修饰键的 Enter 中发起确认，保留字段校验、busy、草稿 revision 与原 Host 权限检查。真实 App 已完成点击确认／取消保留／Enter 确认保存／编辑来源名称；本地 Clash 文本解析成功，回环节点正确归类为需要本地客户端，完整 URL 与原始文本未进入存储。本地客户端保存已持久化，其重开编辑和删除尚未验证。

相关 Node 检查 **33/33**、工具 Vite 编译及打包／晋升检查 **3/3** 通过；唯一正式 [ai-proxy.opendesk-tool.json](ai-proxy.opendesk-tool.json) 为 **0.3.25**，1,062,899 字节，SHA-256 `d5110eabb9df9b2b2a48a92b391a407f1027f9ed07a0b1305b85ed2692fc8c45`，通过 `PROJECT_PACKAGE_MATCH`，权限不变。收尾时公共 CSS 被并行任务更新，旧候选被同源检查拒绝，故按原门禁升为 0.3.25 后重新验证；公共 CSS 原文件仍归并行 owner，本提交只包含本工具产物。**当前安装仍为 0.3.23，本轮未完成原位升级。** 后半段原 watcher 退出、其他工作流接手开发服务，管理页持续读取状态，调试页停在连接开发服务，后台只读请求出现 deadline exceeded；未强制重载或停止共享服务。备份往返、PAC 无效输入的最终错误展示及新包安装保留 `NOT_TESTED`。

界面清理被上述连接阻塞后，逐项核对差异仅属于本轮临时数据及已知默认路由，再定向恢复原工具 namespace；收藏、偏好、原 R3 配置与选择均与初始完整快照一致。这是数据恢复证据，不是界面删除通过。唯一视觉参考未改；真实代理、网络请求、官方服务、采集执行、production、全 CI 和评分继续延期。见[本轮功能证据](evidence/functional-20261115.json)。

**2026-11-15 · 0.3.23 开发交付及真实原位更新完成。** 复用现有持续开发服务与原安装链，唯一正式 [ai-proxy.opendesk-tool.json](ai-proxy.opendesk-tool.json) 已编译、候选校验、晋升并通过 `PROJECT_PACKAGE_MATCH`；1,061,979 字节，SHA-256 `fae806e94bdf5166c72e3d494f64f3f70fb593ce82661ea1dceff9da22e4cd1d`。侧栏审阅确认 **0.3.17 → 0.3.23**、三项权限未变，候选 SHA 与正式包一致；更新成功通知可见，重开侧栏显示 v0.3.23，管理页可由原入口打开。安装存储对象与正式 JSON 完全一致，升级前后数据未变。

真实 App 七个栏目均完成鼠标导航，选中状态正确，1329px 窗口无横向溢出；临时 HTTP 配置完成保存、刷新回读、编辑取消／确认放弃、删除确认。保存及删除回执在页首可见；最终刷新后整个工具 namespace 与最初逐项一致。空采集计划不再误报读取失败，仍明确隔离执行器未接入，未保存采集规则或启停代理。本轮未发现需要追加的业务 UI 修复。

打包曾因 66 项真实输入超过公共 64 项上限失败；项目编译器原允许 96 项。现引用唯一公共 `buildSourceFiles=96`，保留全部来源摘要、原回执读取界限及漂移拒绝，未增加权限或安装器。9 项项目检查、3 项打包／晋升检查和 6 项公共容量检查通过，包含 96 接受／97 拒绝及源码／产物漂移拒绝。原 `dist/development` 服务仍连接，最终已应用 revision `ed36378eaa8ee6c645508ac1cc42c5ae6578af19345ccf38bc8cbe229ba633cc`；实际固定可信 bundle 与磁盘字节一致。工具 JSON 更新与 Browser 固定可信代码证据分别核对，不将工具预编译当作 Browser production 验收。唯一视觉参考未改，真实代理启停／流量、认证、PAC 执行、在线订阅、完整诊断、官方服务、production、全 CI 与新评分继续延期。见[安装交付与验证边界](evidence/install-0.3.23-20261115.json)。下列“未更新包／安装 0.3.17”仅保留各轮历史事实。

**2026-11-14 · 采集读取错误关闭与实际配置操作补证（持续开发，未更新包）。** 已复现未初始化的 `aiProxy.collector.rotationPlan.v1`：Host 缺键返回 `null`，原读取只接受 `undefined`，因而显示“采集配置读取失败”。现在两种空值均表示尚未配置；非空非法值和存储错误仍失败，保留原数据及 ETag/CAS，不启动采集或改变全局代理。新增 5 项回归先复现 2 项失败，修复后与草稿／安装身份检查合计 37 项通过；可信来源锁及 CSS 闭包拒绝漂移检查通过。

真实已安装 App 的鼠标链已完成：添加临时代理 → 保存 → 重开回读 → 编辑取消／保留／放弃 → 删除取消／确认，以及配置／备份导航。实际下载的 v2 分享备份已检查内容，并经解析预览／覆盖确认导入，临时项恢复且代理未自动启用；分享备份将待应用模式归为 system，随后通过界面恢复原选择并删除临时项。刷新后整个工具数据 namespace 与操作前逐项一致。采集执行器未接入的提示仍保留；这些结果不扩为全部七页鼠标验收。

最终实读已应用 revision `3046095000d9f11edddade6cfa491581193258db2a04fab42991189ce7845ade`，浏览器脚本字节与 `dist/development` 的 SHA-256 一致。原服务退出后复用受锁 `npm run dev` 恢复；增量编译曾触及约 4 GiB 堆上限，确认无存活 writer 后以本次进程的 8 GiB 堆上限恢复，未改框架或全局配置，长期稳定性未验证。正式 JSON 仍 **0.3.22**、安装登记实读 **0.3.17**；固定可信代码的运行证据不等于包升级。唯一视觉参考未改；真实启停／流量、认证、PAC 执行、在线订阅、完整诊断、官方服务、production、全 CI、正式 JSON 晋升及安装继续延期。详见[读取修复与真实操作证据](evidence/collector-read-20261114.json)。

**2026-11-14 · PC 七页当前候选完成视觉复评（源码／内存预览）。** 当前冻结候选 `e6373428…ba40939` 复用真实 App/Settings 与原内存边界，95 项输入无漂移、67 项可信来源锁匹配；唯一参考 HTML 原样保留。两位独立评审分别完整查看七页 viewport/lower 对照，整体为 **96.50 / 96.79**，每页每项最低 **95**。规则行高、列表分隔、订阅帮助、备份留白和偏好控件已校准；返回入口名称、默认路由可访问名称及收藏旧回调跨会话写入已修复。

同候选 17 步键盘交互通过，回执 `save=1 / apply=0 / stop=0`，偏好重开保持；114 项相关 Node 检查及 2 项 CSS 来源闭包检查通过，最终仅 CSS 修订另经解析、来源核对与浏览器验证。实现独立复审安全／交互各 96。指针驱动存在未定性导航失败，完整 pointer 验收仍 **NOT_TESTED**；当前候选原生安装／真实网络／代理启停／production 亦 **NOT_TESTED**。下文原生记录属于较早 revision，不能覆盖此候选。正式 JSON 仍 0.3.22，安装版本上次观察为 0.3.17，本轮未晋升或安装。详见[最终对照与验证边界](evidence/pc-parity-20261114/FINAL.zh-CN.md)及[逐项评分](evidence/pc-parity-20261114/round6-review.json)。

**2026-11-14 · PC 七区逐页对照与原生复核（较早 revision，未更新包）。** 覆盖下文旧“PC 延期”记录。唯一参考 `preview/preview.html` 保持原样；七页分别保存源码／参考 DOM、语义树和截图，1250px 工作台、七项导航及唯一选中项均已核对，当前 PC 宽度无横向溢出。实际安装界面也已逐页查看；参考中的模拟能力不当作真实业务能力。

| 栏目 | 对照结果 |
| --- | --- |
| 代理配置 | 保留四模式、代理列表和 PAC 层级；保存选择与实际应用分开，模式卡约217px（参考约200px）。实际添加空表单／取消及入口焦点通过。 |
| 网站规则 | 修复“已启用”表头换行，复用已有优先级说明；未命中默认路由与本地测试独立。原生界面已确认修复生效。 |
| 订阅管理 | 保留来源／本地客户端页签，修复面板内说明卡片贴连；原生空态卡片间距已确认。 |
| 导入备份 | 保留导入／导出双列及文件／粘贴分组；替换后果清楚，继续使用真实 v2 合同。 |
| 网络诊断 | 保留控制状态与能力说明；预览明确模拟，正式未接入的 HTTP／收藏／测速继续不可用。 |
| 通用设置 | 保留界面偏好与快捷操作分组；三语副标题改为描述实际内容，原生显示已确认。 |
| 官方网络 | 保留独立栏目、未开放空态和返回入口，不复制模拟账号／计费状态。 |

本次新增修复后，管理页、规则编辑和来源编辑的49项定向Node检查全部通过，CSS、三语key集合和可信源码锁通过。前轮内存保存／读回／删除／草稿及无效备份证据继续保留，本次未重复写入；实际安装只导航和打开／取消空表单，未保存配置或启停代理。已有三语重复 `apCloseRuleEditor` key 的编译警告未扩为清理任务。

原开发PID 59400已退出，核实没有存活输出writer后，通过原受锁保护的 `npm run dev` 恢复 `dist/development`。安全重载后从「扩展 → AI Proxy → 设置」重开；调试页确认已连接，原生应用revision为 `c54653187a1cb0f571a84f46b50cc422ffe85f9105190014d7662a4c94c39ada`，三处修复在实际界面可见。`chrome-extension:` DOM绑定仍未使用；原生AX／截图走工具公开的App入口。开发服务保留运行，ego临时TaskSpace已释放。正式JSON仍0.3.22、实际安装仍0.3.17，未升级包；真实网络、production、正式验收与包更新继续延期。见[逐页比较、修复和分层证据](evidence/pc-management-20261114.json)。

**2026-11-14 · 侧栏核心操作复核与回执修复（开发阶段）。** 沿用既有侧栏与 Service/environment：代理编辑保存仅报告“已保存”，本地入口保存并选中保留独立回执；已确认跟随系统时显示读取状态，不再误报待启用；原生超时失败立即传播 unknown 导航围栏并保留原错误码；内存预览复用正式适配器的纯预校验，拒绝不支持的替换前不释放旧线路。代理与规则保存、草稿取消保留／放弃、四模式选择与明确应用、管理页往返在内存预览复核；真实 Chrome 只读取状态、打开／取消表单与重开工具，未保存或启停日常代理。173 项相关 Node 检查通过；正式 JSON 仍为 0.3.22、安装登记仍为 0.3.17，未打包或安装。真实联网、认证、任意 PAC、多节点、在线订阅、轮换、完整诊断与 production 未完成，本轮不宣称全部产品能力通过。来源、操作矩阵与开发环境证据见 [sidebar-core-20261114.json](evidence/sidebar-core-20261114.json)。

**2026-11-14 · 唯一参考的侧栏视觉对齐（源码／真实开发侧栏，未更新包）。** 按原样保留的 `preview/preview.html#sidepanel`，在同为 360px、相同三条代理和运行／暂停状态下对照当前业务源码：统一四模式图标、紧凑状态卡、线路文案、代理行和当前网站布局；正常状态收起技术噪声，冲突、待应用、权限及结果未知仍保留详情。保留真实“选择／重新识别”语义及共享配色，仍有细微像素差异，不宣称逐像素一致或独立评分。`dist/development` 持续开发服务已连接，真实侧栏确认 revision `3fe9051fb08a`；添加代理／网站规则均能取消返回，真实代理保持暂停，未保存配置或启停。7 项相关 Node 检查和来源锁校验通过；内存预览的未保存草稿取消保留／确认放弃通过。正式 JSON 保持 0.3.22、安装登记仍 0.3.17；本轮没有打包、晋升或安装。PC 七区、真实网络和 production 继续延期。见[本轮分层证据](evidence/sidebar-visual-20261114.json)；本机对照图在 `artifacts/ai-proxy/sidebar-visual/comparison-running.png`、`comparison-paused.png`，真实侧栏在 `native-sidebar-crop.png`。

**2026-11-14 · 真实侧栏紧凑化与 0.3.22 包同步。** 在日常 Chrome 的同一 360px 侧栏、同一条已保存代理及未启用状态下，缩短状态卡线路展示，当前网站改为“浏览器设置／预期路由·未实测”两行浅色卡片，收紧域名、列表及按钮尺寸；真实技术详情与可达性提示保留。`dist/development` 持续开发服务已连接，原生页确认 revision `cb07ca14ff87`，添加代理／网站规则均能取消返回，未保存或启停代理。14 项相关 Node 检查及原项目编译通过；唯一 JSON 0.3.21 → 0.3.22 已晋升且 `PROJECT_PACKAGE_MATCH`，1002311 字节，SHA-256 `bef2aa2106c2d8b53b8f6d732d0675068486bdb023f8489720383feca5869b3e`。安装登记仍为 0.3.17，新包安装未测试；PC 七区、真实代理与 production 继续延期。用户参考 HTML 原样保留。详见[本轮证据](evidence/sidebar-r19-20261114.json)，本机同宽前后截图在 `artifacts/ai-proxy/sidebar-r19/comparison.png`。

**2026-11-13 · R18 真实侧栏对齐与 0.3.21 包交付。** 连接方式保留添加／设置入口，状态与已确认线路合并为一张卡片，代理列表采用紧凑双行和全宽添加按钮，当前网站保留规则入口，高级功能可展开；选择、保存与应用仍分离。复用原 `dist/development` 持续开发服务完成固定可信 UI 更新，日常 Chrome 已实际显示新布局（安装登记仍为 0.3.17）。ego 的同一已安装应用管理页验证添加代理／规则及取消，未保存测试数据；未保存代理草稿的取消保留／确认放弃通过。当前源码与继承的管理改动定向 Node 检查共 149 项通过；未执行完整七区、真实代理、production 或正式评分。唯一 JSON 由 0.3.20 升为 0.3.21，1001966 字节，SHA-256 `d11688a926df261c0bca2fb13afe9487a9554fe6971ef39645c11f6b9bdda711`，候选校验、晋升和 `PROJECT_PACKAGE_MATCH` 通过；新包安装 `NOT_TESTED`。用户修改的 `preview/preview.html` 原样保留，不随此次提交。真实侧栏截图及本机检查记录在 `artifacts/ai-proxy/sidebar-alignment-20261113/`。

**2026-11-12 · 0.3.17 JSON 编译交付。** 配置、项目版本及唯一正式 [ai-proxy.opendesk-tool.json](ai-proxy.opendesk-tool.json) 从 0.3.16 升至 0.3.17，重新编译当前源码，包含最新三语诊断说明和管理页样式。原 Vite 编译、候选校验、晋升及 `PROJECT_PACKAGE_MATCH` 通过；981409 字节，SHA-256 `8d156b97dc12b671b2d0ddd7ab32049df8835c9831117a4f94145f3ba5350be3`。诊断界面、三语管理页、安装身份与包安全／版本晋升共 16 项定向检查通过，身份、三项权限及共享 UI Runtime 不变。状态 `PACKAGE_READY_INSTALL_NOT_TESTED`：未安装到 Chrome，未更新 Browser 固定可信代码，未验证真实代理或 production；下文历史记录仅对应各自候选。

**2026-11-12 · 网络诊断视觉与能力边界对齐 R2（源码提交，验收未完成）。** 根据唯一交互参考 `preview/preview.html`，正式 `DiagnosticsPage.tsx` 和 CSS 已调整浅灰蓝标题、独立未验证状态卡、分段式 Tab、明确次级按钮与 PC/侧栏差异化密度；网站规则增加「切换到按规则」仅执行 `SELECT`，不会自动 APPLY。经源码核查，正式 Service 对 HTTP 网站诊断、收藏、使用统计仍返回 `E_NOT_CONNECTED`（只有预览 Mock 模拟这些操作），本轮正式界面停用不可用操作并明示边界，保留真实 Chrome 控制权读取及手动操作。源码回归测试已新增，当前本地 Codex/Node 与 Chrome 无法连接，不宣称测试通过。**0.3.15 正式包仍是上一源码候选，不随此次源码提交同步，须原构建/校验/晋升/安装后单独验收。** 参见 [R2 差异及验收记录](ACCEPTANCE-PREVIEW-TO-PRODUCTION-R2.zh-CN.md)。

**2026-11-11 · 0.3.15 JSON 编译交付。** 配置、项目版本及唯一正式 [ai-proxy.opendesk-tool.json](ai-proxy.opendesk-tool.json) 从 0.3.14 升至 0.3.15，包含当前管理页与三语反馈改动。原 Vite 编译、候选校验、晋升及 `PROJECT_PACKAGE_MATCH` 通过；973457 字节，SHA-256 `378343fd9cd4efd76251fc15e60313aff6684a4ad46a0773c9646e05a489e809`。身份、三项权限及共享 UI Runtime 不变。保存／管理页／删除冲突／确认／安装身份及包安全共 34 项定向检查通过；修正删除冲突测试的点击处理器提取以执行完整函数，并核对冲突时不显示删除成功。原公共接入测试的标题栏 48px／现有 53px 断言仍失败，与本次 JSON 无关，未修改或计为通过。状态 `PACKAGE_READY_INSTALL_NOT_TESTED`：未安装到 Chrome，未更新 Browser 固定可信代码，未验证真实代理或 production；历史安装及评分证据仍仅对应原候选。

**2026-11-11 · 0.3.14 JSON 编译交付。** 项目配置由 0.3.13 升至 0.3.14，唯一正式 [ai-proxy.opendesk-tool.json](ai-proxy.opendesk-tool.json) 由 0.3.12 更新为 0.3.14。原 Vite 编译、原打包器候选校验／晋升／`PROJECT_PACKAGE_MATCH` 通过；971995 字节，SHA-256 `bd950ba9fff7024ed07ed038f714423be47e3af50659ca0dd0d9e651a7e54356`。身份、三项权限和共享 UI Runtime 不变。包／安全与 Header／管理页／侧栏定向检查共 41 PASS；公共工具接入测试另有 1 FAIL，因宿主标题栏断言仍要求 48px、现有源码为 53px，与本次包变更无关，未修改或计为通过。本次状态 `PACKAGE_READY_INSTALL_NOT_TESTED`：未安装／更新 Browser 固定可信代码，未验证真实代理或 production；`trusted/` 并行改动与原服务保留。此条更新当前包交付状态，历史候选安装／评分仍仅适用于各自记录。

**2026-11-09 · 直连免二次确认（覆盖本轮早先弹窗方案）。** 在已安装 AI Proxy 的固定可信界面，选择「直连」只保存；点击「启用直连／切换为直连」直接执行，不再弹“允许并记住”。侧栏及管理页均在操作旁说明所有标签页绕过系统代理、暂停恢复原设置；成功状态依真实操作回执更新。复用原 Host 的精确一次性 intent，不创建长期直连授权；没有原生激活仅行内提示再次点击。新代理线路仍保留原审阅，第三方／动态沙箱不能自报可信来源绕过；身份、权限、撤权与 unknown 保护继续保留。

[直连同源交互预览](preview/direct-consent-preview.html) 已包含此流程；原 [R18/R16 布局稿](preview/preview.html) 保持不变。当前 133 项定向 Node 检查通过，ego(lite) 验证选择不应用、首次直连／暂停再启用零弹窗、新代理审阅、切回直连及跟随系统；管理页同步验证明确直连操作。预览 SHA-256 `11d29c803cda993f02143fa2ef043930e68a24d96b34f1da47dd3deee56d50d4`，[manifest](preview/direct-consent-preview.manifest.json) 锁定 92 项输入，[context](preview/direct-consent-preview.context.json) 明确模拟边界。复建：`node projects/ai-proxy/scripts/stage-preview.mjs --current-sources --out projects/ai-proxy/preview/direct-consent-preview.html`。本轮证据在 `artifacts/ai-proxy/direct-consent-20261109/no-modal-*`；此前的首次弹窗截图／120 项记录为已取代方案的历史证据。当前仅源码与离线预览验证：未更新／安装正式 JSON、未验证当前原生界面及真实网络；固定 Host 改动须由 Browser 开发构建更新，工具 JSON 不能替换它。此前扩大宿主回归的其他工具／草稿导航失败仍属无关延期，未宣称全仓通过。

**2026-11-09 · R18/R16 正式业务源码接线（Vite CI 构建成功，开发门禁未全部完成）。** 已按唯一预览完成侧栏选择/应用状态、底部重复入口清理、可配置公共 Header 快捷操作及 PC 通用设置持久化；本次源码尚未在本地 Node/Vite 及 Chromium 验证，不继承下述 0.3.9 历史验收结果。查看 [本轮逐项实现与缺口](IMPLEMENTATION-R18-R16.zh-CN.md)。唯一正式安装包未更新。

**2026-11-09 · 可查看完成情况入口。** 仓库根运行 `node projects/ai-proxy/progress/serve.mjs`，打开 [本地总览](http://127.0.0.1:43264/)，查看已完成/未完成/失败/未验证，并进入原双界面源码 Demo 或 AI Proxy 视觉参考。性质、启动和检查见 [网页说明](progress/README.zh-CN.md)。c1a95457b 的远端 CI 未通过；已定位 AI Proxy 缺显式 app.ci.json，其他 Provider/工具回归另有失败，见 [CI 定位记录](progress/CI.zh-CN.md)。以下核心验收结果仅绑定其冻结 development 候选，不意味着整体发布完成。

**2026-11-09 · Single App Multiple Surfaces 核心验收完成，0.3.9 已晋升。** 同一安装工具的真实 Side Panel → PC 对应栏目 → 保存／读回 → 侧栏重开读取已验证；并发旧 ETag 拒绝覆盖，未知写入不自动重放，更新后旧实例退役。新版本原位安装保留原配置，选择不应用；明确申请并完成原 Host 审阅后取得 Chrome PAC 回执和本任务受控本地 HTTP 回显，暂停后回读 system。项目测试257/257，受影响框架／Demo127/127、开页生命周期4/4、来源锁2/2、包安全8/8通过；独立静态 development Browser 构建通过。唯一正式 JSON为0.3.9，SHA-256 `30615091d14dcb61b2a9b058f4dc4798963cba94cc011ee683240362cdb367b8`。五个同模型独立上下文角色审查综合97.45/100，不能称为五名外部专家。详细绑定、命令、扣分与限制见[本轮验收记录](ACCEPTANCE-SINGLE-APP-SURFACES.zh-CN.md)。公网出口、production、原生 OS 语言菜单及完整故障组合未验；诊断真实HTTP、认证／任意PAC／订阅联网／官方服务仍未实现。日常浏览器和已有 watcher 未变。

下列早期阶段记录保留历史；当前结果以上述验收记录为准。

**2026-11-09 · R18/R16 预览入库与首阶段正式 PC 展示接线。** 用户确认的独立、可点击单文件存档为 [preview/preview.html](preview/preview.html)；保留 R18 侧栏与 R16 七区 PC 管理，但它只有离线模拟数据，**不属于安装包、编译输入或业务真相层**。正式产品继续由 `src/App.jsx` → `QuickPanel.tsx` / `Settings.tsx` → `environment.ts` / `service.ts` 实现，不将演示 JS、iframe/postMessage 复制为运行逻辑。

**2026-11-09 早期源码阶段记录（已由本轮验收更新）。** 现有 Side Panel / PC 标签页仍共享同一已安装 AI Proxy 工具、原 `App → QuickPanel/Settings → environment/service` 与权限边界。框架在固定 `sidepanel.html` 工具页之间传递只读 `surface`，并新增只允许当前工具自身、合法 `view=settings&section=<栏目>` 的 `OpenDeskTool.openOwnPage`；沙箱需要闭包私有的真实用户点击/Enter 通道，旧 Host、只读预览或能力不可用时仍走原侧栏内设置。侧栏「管理设置」「管理全部」「管理网站规则」「网络诊断」「订阅管理」等浅层入口已接线到 PC，子级编辑、PAC、轮换保留原内部导航。新能力属于 Browser Framework，任何工具可选接入；AI Proxy 只是首个正式消费者。

**真实业务边界保持不变。** PC 使用同一个设置七区、Service、ETag/`ifMatch`、已保存与已应用状态；没有第二套代理存储、Host 或扩权。正式 PC 管理界面在 R16 的轻背景、桌面导航、身份与可信运行摘要方向做了最小布局适配，不将离线预览 Mock 复制到正式业务，也未宣称像素完全一致。任意 PC 栏目提示都不授予权限。

**早期证据等级（不替代最新验收）：** 源码提交 [9393b53](https://github.com/shopable-ai/opendesk-browser/commit/9393b53d3d0f0e1b769631f80eece465fca70299) 与 [9a6b9d3](https://github.com/shopable-ai/opendesk-browser/commit/9a6b9d3347f5de2d8af64b4e9c9eccde473f4bf4)；[Sidebar R1 CI](https://github.com/shopable-ai/opendesk-browser/actions/runs/42515335960) 的新工具页 URL 与 Host 来源定向 Node 测试已通过。完整相关 Node/BUILD 以 CI 最终结果为准，源码已入库不等于本机 Codex、实际已安装 Chrome、网络诊断、代理线路或包晋升完成。此前 `0.3.8` 不自动升级，不覆盖唯一正式 JSON。完整缺口见[第 20 节](#20-单应用多展示界面与-pc-管理导航2026-11-09已完成核心验收)。

**2026-11-08 R14 HeaderActions 源码接入（本轮覆盖下方旧“仅预览”阶段）。** `src/environment.ts` 统一适配可信 pilot 的 `toolNavigation` 和沙箱公开 Bridge；`src/App.jsx` 提交完整导航快照，只有 feature 严格为 true 才增强，返回 false 立即回退 base。Header 添加代理仅打开原添加表单，诊断、订阅、完整设置及返回均复用原路由；内容入口保留。草稿、忙态、确认及结果 unknown 阻断新动作，旧页面/卸载后的事件无效，不应用或停止代理、不自动保存。unknown 导航锁只在服务 GET_STATE / STOP 明确确认已知状态后解除；EXPORT 等无关成功响应不清锁，不重放操作。

定向验证：导航、环境与服务共 120 项通过，覆盖增强/fallback、trusted/sandbox、草稿/busy/unknown、清理、读取失败通知循环及无危险副作用。ego 中真实 Host/React/App 的内存服务夹具已验证四个 Header 入口及返回，原 App 实例保留、状态读取稳定；没有应用/停止代理、网络诊断或保存。它不是实际安装或代理核心链证据。详见[唯一导航合同与分层记录](../../docs/architecture/sidebar-tool-navigation-contract-r1.zh-CN.md)。

真实产品入口是「开发 → 本地项目 → projects/ai-proxy → 在侧栏调试」，继续复用项目 watcher。冻结 preview 未重生成；本轮未改版本或正式 JSON、未更新用户安装、提交或推送。

# AI Proxy · 真实 OpenDesk 扩展代码

**2026-11-08 当前只交付图标入口预览。** [打开离线 HTML](preview/preview.html) / [本机查看](http://127.0.0.1:43263/projects/ai-proxy/preview/preview.html)。管理全部、管理规则改为现有对象图标＋↗，34px 命中区，悬停/聚焦显示操作和目标说明；主要操作、四条代理及原排版保留。独立设计评审六维均 ≥95（最低 **95**），实现评审 **97**，只覆盖本轮两个预览入口。三语提示、Enter/空格、仅悬停时 Esc 关闭且保留原焦点、关闭管理页后侧栏留驻已验证；同候选 APPLY/STOP/SAVE 均为 0。查看[设计说明与评分](DESIGN.md)、[常态截图](../../artifacts/ai-proxy/icon-actions-20261108/final-normal-viewport.png)、[独立评审记录](../../artifacts/ai-proxy/icon-actions-20261108/expert-review.json)。仅修改预览、原预览生成器和说明；74 个受保护业务/正式包/冻结基线文件未变，之前未提交业务改动保留。预览采用冻结的原侧栏和既有管理组件，不是当前业务工作树完全同源或已安装证明。真实 Host、代理、正式包及原生验收仍为 NOT_TESTED；用户确认前不进入业务接线。11 月 7 日 PC 七区、保存/草稿链为上轮观察，本轮未重跑；下文历史记录不覆盖当前阶段。

**2026-10-31 官方可信 React 核心完成（0.3.8）：** 官方安装使用工作台唯一 React Root 和 Shared UI；录入弹窗、长表单滚动、焦点与草稿保护已在保留的 CFT155 验证，并附本轮增量对照。查看[本轮审阅入口](evidence/trusted-react-20261031/README.md)，其中分开记录组件验证、包验证及实际 Browser 运行证据；下文旧阶段记录不替代本轮结果。

**最新核心运行结果见[第 18 节](#18-035-跟随系统运行中切换与重开状态2026-10-31)：0.3.5 已在保留的可见 CFT155 原位更新；跟随系统、指定本地代理→直连切换、重开回读及最终释放已验证。** 第17节独立UI评分仍只覆盖它的冻结预览；本轮没有重新评分。

**最新添加入口、按钮与间距续作见[第 17 节](#17-添加入口按钮与共享表单节奏2026-10-31)。** 保留无业务Tabs的齿轮导航；移除“其他添加方式”混合菜单，区分添加、导入、订阅/客户端与PAC。第15节旧评分和第14/16节历史安装均不覆盖本轮设计。

**历史安装记录（2026-10-31，第14节）：`0.3.0` 正式 JSON 曾编译、晋升并在日常 Chrome 实际安装。** 当时验证了添加/保存代理配置、当前网站识别、规则保存、草稿保护、关闭重开回读及管理/返回路径；配置保存与实际代理应用始终分开。该候选范围、安装证据与尚未完成的功能见[第 14 节](#14-030-安装交付与实际完成情况2026-10-31)。第 12–13 节保留上次开发记录，F1–F10 与长期 K1–K13 不删减；旧安装通过不表示最新设计或全部迁移功能完成。

它管理**浏览器网络代理**，不是 AI 模型 API 代理。唯一业务 owner 是本目录，基于现有 React 源码继续开发，没有另建 Chrome 扩展或特权后台。

| 真实源码 | 职责 |
| --- | --- |
| [src/main.jsx](src/main.jsx)、[src/root.html](src/root.html) | 正式沙箱挂载入口，只接公开 OpenDeskTool / OpenDeskSDK；不读取 Preview 全局开关 |
| [src/environment.ts](src/environment.ts) | 当前 full-config v2 存储、ETag、额度、写后回读，以及有限公共代理参数适配 |
| [src/service.ts](src/service.ts)、[src/domain/config.ts](src/domain/config.ts) | 配置校验/引用、串行操作、待应用选择、已确认路由、unknown 与生命周期保护 |
| [src/App.jsx](src/App.jsx)、[src/QuickPanel.tsx](src/QuickPanel.tsx)、[src/Settings.tsx](src/Settings.tsx) | 主界面、四模式入口、设置七区、三语和草稿保护 |
| [tool.config.json](tool.config.json)、[vite.config.mjs](vite.config.mjs) | 同 ID v2 能力声明、现有 Vite 编译、外置共享 React/UI 与同源回执 |
| [tests/](tests/)、[evidence/extension-core-20261031.json](evidence/extension-core-20261031.json) | 真实消费者的定向测试与分层运行证据；不把 SDK fixture 当作真实代理 |

运行现有工程（在仓库依赖已准备好的环境，不新增依赖）：

```sh
cd /Users/shopme/Documents/workspace/opendesk-browser/projects/ai-proxy
# 当前已有 npm run watch，勿重复；没有该项目 writer 时才启动
npm run watch
# 另一个终端：已有 stage watcher 时不重复
node ../../scripts/watch-sidebar-tool.mjs .
# 临时连接本项目；已有连接时不重复
opendesk browser dev .
```

随后在日常 OpenDesk「开发 → 本地项目 → ai-proxy → 独立本地项目 → 在侧栏调试」。保存只写本浏览器 session 的隔离开发数据，停止调试后重开可以回读；浏览器 session 结束后的保留由宿主合同决定，不能当作正式 local 持久化证明。已安装工具的同一源码使用原受管 `storage.local`。本地调试没有借用正式安装身份取得浏览器独占代理权限。

当前公开接线支持：受管直连、单个无认证 HTTPS/SOCKS5 公共端点、经用户保存的精确 127.0.0.1 HTTP/SOCKS5 本地客户端，以及同节点 1–16 条含子域的域名规则；“跟随系统”释放自有设置后必须回读 system。运行中切换先独立审阅停止旧线路，再独立审阅启用新线路。认证、任意 PAC、多节点和精确域规则仍明确拒绝应用，不静默降级；保存选择不改变运行线路。

`dist/tool.js`、`dist/tool.css`、`dist/build-ready.json` 是编译输出；原生调试使用 stage watcher 的不可变快照。项目只有一个正式 `ai-proxy.opendesk-tool.json`；当前 `0.3.5` 的原打包器晋升、同源检查和可见 CFT155 更新记录见第18节。第14/16节及第17节各自的历史安装/预览证据保留，不能混作本轮完整验收。`preview/` 是单独的内存模拟入口；`trusted/` 和 Browser 专用portal仍是历史候选，不是本轮授权捷径。

以下第 1–11 节保留历史来源、产品需求与 UI 证据；其中“当前阶段”“只做原型”和历史 PID/SHA 不覆盖上文及第 12 节。

## 1. 当前来源与下一条用户操作

- 原正式代码：`/Users/shopme/Documents/workspace/ai-proxy/apps/browser-extension/`，WXT + React + TypeScript，原 package version `0.1.0`。
- 原项目 HEAD：`d8e68fec75bf0bbfb39fddccd756a2103cff3787`；工作树有多项修改及未跟踪源码/测试。迁移依据是核对时的实际文件，不能用 HEAD checkout 覆盖这些变化。
- 文件级来源指纹、核对时的 dirty 状态和原型来源见 [migration-source.json](migration-source.json)。它是只读来源清单，不含凭据、Profile、存储或运行产物，也不是已复制业务源码的证明。实施开始时重新比较；发生变化先判断具体文件归属。
- 当前项目在 `main`；只写本项目。根目录已有并行修改，尤其 `src/ui/sidebar-tools.js`、preview 工具链及其他产品，不由本任务覆盖。原 ai-proxy 工作树保持只读；不停止已有 watcher，不创建分支/worktree/PR。
- 最终产品操作链：**OpenDesk → 扩展 → AI Proxy → 添加代理 → 保存 → 明确应用 → 访问受控测试站点 → 停止管理**。本阶段先完成下述原型与本地开发入口，不抢先执行最终链；保存草稿不启动代理，实际代理变更保留可信手势及必要权限审阅。
- 当前可操作：[同源 Preview](http://127.0.0.1:43263/ai-proxy-preview)。[四态对照辅助页](http://127.0.0.1:43263/projects/ai-proxy/preview/compare.html)在现有 CFT155 中已生成完整证据；日常 Chrome 在线 iframe 加载仍有未分类异常，不将该辅助入口记为日常 Chrome PASS。真实「开发 → 本地项目 → ai-proxy → 在侧栏调试」已运行本轮候选；仅隔离开发数据保存 `native-ui.example.com:8443`，未应用代理。本次临时 CLI 与调试已清理；需要继续本地调试时在本目录运行 `opendesk browser dev .`。实际代理状态仍是失败/unknown，完整真实代理核心链 `NOT_TESTED`。

## 2. 类型、所有权与复用决定

| 项目 | 决定 |
| --- | --- |
| 类型 | 侧栏管理 UI + 持续代理服务的组合式产品；不是 Page USER_SCRIPT 或 Controller Task |
| UI 世界 | 本阶段为同源 Preview 与已有本地项目调试路径；此前可信挂载为未完成候选，不作为当前默认开发路径。沙箱不因同 ID 或目录而获得可信身份 |
| 后台责任 | 关闭 UI 后仍有效的代理设置及其撤销由现有受管服务承担；旧认证/任意 PAC 等不足之处单独取证，不能默认获得动态特权后台 |
| 业务 owner | `projects/ai-proxy/`；业务模型、配置、订阅、诊断、三语、测试、专用 fixture、preview 均归此项目 |
| 主 Skill | 当前本地项目与 UI 开发按 `opendesk-sidebar-tool-dev`、`opendesk-ui-preview`；通用能力缺口须另行证明并归平台 owner，不由历史可信接线倒推开发路线 |
| 框架修改 | 由 leader 按已证实缺口与 owner 处理；SDK 已覆盖的直接复用，未证实的额外能力记 `SDK_GAP_NOT_PROVEN` |
| 包与安装 | UI 使用原 Sidebar Tool 格式与唯一打包器；正式交付时仅一个 `ai-proxy.opendesk-tool.json`。JSON 不包含可替换的高权限后台，也不赋予可信身份 |
| 验证 | 项目内业务测试 + 受影响公共权限/生命周期测试；Mock、包字节、真实 Chrome 分别记录。安装仍经现有可信审阅 |

公开复用入口：

- [扩展创建与发现工作流](../../.agents/workflows/extension-creation.md#二-b发现与复用)、[目录与测试归属](../../docs/architecture/extension-project-layout.zh-CN.md)。
- [Sidebar 开发合同](../../docs/api/sidebar-tool-development.zh-CN.md)、[公开 Browser SDK 生成参考](../../docs/api/browser-sdk.developer.generated.md)、[批准 Schema](../../docs/api/browser-sdk-interface-matrix.json)。
- React 编译/独立沙箱结构可参考 [quick-notes-react 配置](../quick-notes-react/tool.config.json) 与 [README](../quick-notes-react/README.md)，不复制其 ID、构建产物或业务。沿用现有 React 构建依赖；当前不引入新依赖。
- 现有代理消费者 [ai-vip-share 配置](../../projects/ai-vip-share/tool.config.json) 只作为最小接线证据，不复制它的账号或业务，不将特定本机 HTTP 例外推广成公共能力。

### 已核对的能力差异

| 旧能力 | 现有公共能力与迁移要求 |
| --- | --- |
| 获取代理控制状态、明确启停 | `browser.proxy.managed.getStatus/requestEnable/requestDisable` 已公开；浏览器级独占，capability 为 `browser.proxy.managed`；启停需要可信用户手势。公开不等于当前 Chrome 已验收 |
| HTTP / HTTPS / SOCKS4 / SOCKS5，自定义 PAC、四模式 | 当前 `requestEnable` 仅接受 `{config:{endpoint:{scheme:'https'|'socks5',host,port},domains}}`，域名 1–16 个。不能覆盖全部旧协议、全局 direct/system、任意 PAC、多个规则目标；不虚构参数、不静默降级 |
| HTTP/HTTPS 代理认证 | 没有公开认证字段；`webRequest.onAuthRequired` 的发现记录不是批准接口。凭据必须留在可信 session，仅对已确认路由的精确代理挑战提供；不能送入普通网页或存入 UI 持久数据 |
| 当前网站、诊断与订阅读取 | 优先公开当前页能力、`browser.network.request` 及本地文件/文本；受限 Origin、手势、CSP、权限和响应大小分别核对。扩展 fetch 成功不证明标签页走代理 |
| 使用统计与关 UI 后运行 | owned Tab 的有限请求观察不能当作全浏览器统计。App Service 当前不可任意后台联网；scheduler 不是任意 alarms/后台代码执行器。依实际业务证明差异 |
| 官方账号/OAuth/支付 | 旧 `identity` 与 Provider 的接口不等于新工具获权。保留配置缺失/离线/未登录/无权益状态；接入前核实合法公开边界，不创建虚假套餐或交易 |

需要公共修复时，先给出：缺哪项公开能力及文档、最小调用/拒绝结果、工具内不能解决的原因、跨工具价值、最小 API/源码/测试范围、权限/生命周期/兼容及安全影响。不得为了本工具在通用 Host 塞入代理私有算法；也不得把旧 Background 原封不动作为动态 JS 安装。

## 3. 迁移目标与顺序

| 目标 | 要交付的结果 | 完成条件 |
| --- | --- | --- |
| G0 来源与 preview 保全 | 当前 dirty 文件指纹、功能清单及历史单 HTML | 来源可复核，旧仓库和并行修改保留；历史来源准备记录 |
| G1 最短核心链 | 添加/校验/保存代理、待应用与实际路由分离、明确应用、受控站点请求、停止管理 | 原型与本地调试入口稳定后推进真实部分；回读控制权及流量证据须一致，目前 `NOT_TESTED` |
| G2 原代理功能迁移 | 四模式、端点/配置、站点规则/优先级/默认目标、PAC、本地客户端、认证与重启恢复 | 下表功能有明确实现去向与对应验证，未解决的核心能力不能以隐藏 UI 代替 |
| G3 辅助功能与数据 | 订阅列表/详情/解析、备份导入导出、诊断、可选统计、三语；官方账号边界及采集入口保留真实状态 | 不把未实现的旧规划补写为已交付；缺 Provider/外部网络证据分别标注，不伪造结果 |
| G4 OpenDesk preview | 保留历史原型，并在实际 UI 存在后增加正式源码同源的 OpenDesk 壳预览 | 只替换 SDK 边界为内存 Mock，可操作核心链与错误/撤权/草稿返回；标明模拟及来源 SHA |
| G5 交付与持续开发 | README 中有效的项目编译/watch、定向测试、原打包/晋升命令与唯一正式包 | 包与源码同源、无测试/Mock/凭据混入；安装/运行事实独立报告 |

当前先完成侧栏 UI 对照与原型，再走本地项目开发；G1 的真实代理部分随其依赖后续推进。G0 仅为历史来源准备，不构成产品完成；PC 自适应、正式发布、全面验收及评分延期。

### 功能保留清单

| ID | 保留的用户功能 | 旧实现位置（相对原 browser-extension） | 阶段与边界 |
| --- | --- | --- | --- |
| F1 | 四模式 system/direct/profile/rules；代理/本机端口添加、选择、保存与明确应用 | `entrypoints/sidepanel/App.tsx`、`domain/{config,proxy-entry,types}.ts`、`runtime/service.ts` | G1–G2；不能用 SDK 子集冒充四模式完成 |
| F2 | HTTP/HTTPS/SOCKS4/SOCKS5、站点子域/优先级/默认目标、PAC 生成/编辑/确认 | `domain/{pac,pac-starters,config}.ts`、`runtime/chrome-proxy.ts`、`entrypoints/options/App.tsx` | G2；Chrome 浏览器代理不提供 SS/VMess 等原生隧道协议 |
| F3 | 代理认证、实际应用快照、控制冲突、STOP、待释放恢复、启动恢复 | `runtime/{service,chrome-proxy,auth}.ts`、`storage/config-store.ts` | G1–G2；撤权/unknown 不自动重放；关闭 UI 不自动 STOP |
| F4 | 配置备份导入导出，旧 schemaVersion 2 数据保持 | `domain/config.ts`、`storage/config-store.ts`、`ui/backupImport.ts` | G2–G3；不同扩展 ID 的 storage 不自动共享，采用用户显式导出/导入；不读取旧 Profile |
| F5 | 第三方订阅列表/详情、文本/文件解析、节点分类与单步保存、本地客户端 | `subscription/`、`ui/{SourcesPage,SubscriptionReader}.tsx` | G3；保留不支持协议/未同步等真实提示；下载与自动同步按当前源码及权限单独确认 |
| F6 | 站点收藏/排序、Top5/10、HTTP 诊断、取消与结果有效期 | `diagnostics/`、`ui/DiagnosticsPage.tsx` | G3；诊断区分 HTTP、CORS、登录和模型能力，不以模拟可达代替真实可达 |
| F7 | 用户主动选择的使用统计、忽略站点、清空与隐私 | `usage/`、`ui/UsageControls.tsx` | G3；默认不擅自开始采集，不持久保存完整 URL、查询、Token 或无痕访问 |
| F8 | 官方账号/权益及安全公开链接 | `official/`、`runtime/official-service.ts`、`config/` | G3；真实 OAuth/支付需合法配置及单独操作，不因本迁移执行登录/购买 |
| F9 | 采集/轮换的现有入口和配置 | `collector/rotation-plan.ts`、`ui/RotationPlan.tsx` | G3；旧代码有计划校验/存储和公开链接，不证明已实现任务隔离爬虫；保存不得启动采集或自动改全局代理 |
| F10 | 简中/English/繁中、设置往返、错误、焦点、草稿保护 | `i18n/`、`ui/optionsRoute.ts`、两入口 React UI | G1–G4；适配 OpenDesk 导航/Tokens；不再保留第二套浏览器 Side Panel/WXT 宿主 |

## 4. 关键测试条件

以下为**完成迁移所需条件，不是通过记录**；leader 按最终候选补充实际结果。每次只执行与当前改动/具体失败关联的最小子集。业务测试及 fixture 归本项目；公共 SDK/Host/权限/安装撤权测试保留原框架 owner。旧 Vitest/TS 测试按行为迁移或复用现有工具链，不按版本复制测试，不为运行旧 suite 引入新 runner。

| 条件 | 用户行为与必须成立的断言 | 最小验证与旧用例参考 |
| --- | --- | --- |
| K1 入口/保存/取消 | 打开工具不自动改代理；添加有效代理可保存；非法端口/地址不提交；取消不修改数据；保存和选择草稿不改变实际路由，明确应用后才变更 | 项目模型/UI；旧 `proxy-entry.test.ts`、`config.test.ts`、`sidepanel-entry.test.tsx`、`direct-activation.spec.ts` |
| K2 真实核心链 | 受控目标的真实标签页请求到达获准代理/测试网关，Chrome 回读与 UI active route 一致；更改待应用 B 时 A 继续有效；STOP 后仅释放本产品自己的代理偏好并回读 | 先模型与 Host 适配；必要时独立测试 Profile + 受控 HTTP/SOCKS fixture；旧 `proxy-native.spec.ts`、`r72-gateway.spec.ts`。扩展出口 IP 探测不是转发证据 |
| K3 模式与规则 | 四模式符合原语义；精确域/子域、优先级、默认目标、多个端点、PAC mandatory 与脚本审阅正确；缺失/禁用端点明确拒绝；无意外 DIRECT 回退 | 纯配置/PAC 测试，再验证受影响真实路由；旧 `proxy.test.ts`、`pac-starters.test.ts`、`r861-site-rule-explicit-apply.spec.ts` |
| K4 授权与控制冲突 | 缺权限/取消审阅不应用；他工具、其他扩展或策略持有控制时不强占；伪造 ID、旧包、旧 epoch、非当前 iframe、合成授权请求被拒绝；AI Proxy 不能 STOP 其他工具拥有的代理 | 现有 SDK/Host 的授权和 ownership 负例 + 本项目交互；旧 `service.test.ts`、`proxy-lifecycle.spec.ts`；不测试性修改日常代理 |
| K5 认证与隐私 | 凭据只在可信 session；仅服务于已确认 active route 的精确代理 host/port/scheme，普通站点 401、任意 PAC 代理、撤权/换端点后请求不能拿到凭据；尝试次数有界 | 认证/存储与竞态测试；旧 `auth.test.ts`。导出、日志、preview、包、截图无真实密码/Token |
| K6 生命周期与 unknown | 关闭/重开工具不中断已明确应用的路由；SW 恢复依合法安装/授权对账；STOP、停用/卸载后旧配置不复活；清理失败和副作用 unknown 可见且不自动重放；重启后需会话凭据时明确要求重新输入 | 服务状态机 + 受影响 Chrome 生命周期；旧 `proxy-restart.spec.ts`、`proxy-lifecycle.spec.ts`；不清除其他工具/扩展状态 |
| K7 数据与导入 | 原 schemaVersion 2 的非秘密端点/配置/规则可显式迁入；坏 JSON/非法引用原子拒绝；导入不应用、不启用统计；导出无密码和订阅 Token；现有旧扩展数据完整 | 模型/导入 UI；旧 `backup-import.test.ts`、`options-backup-rules.spec.ts`；跨 ID 不直接读 Profile |
| K8 订阅与联网 | 列表→详情→编辑/删除/返回正确；只保存非秘密元数据；识别支持与不支持节点；解析/下载/保存不触发 APPLY；自动同步不可假报；Origin、重定向、私网/本机例外与取消按原安全合同 | 项目解析/下载/详情行为；旧 `subscription-{parser,security,download}.test.ts`、`subscription-ui.spec.ts`；第三方 WAN 未测单独标注 |
| K9 诊断/统计 | 取消诊断后无迟到结果污染；HTTP 成功与模型可用分开；统计需用户选择，停用/撤权后停止采集，忽略/清空有效，无痕及完整敏感 URL 不记录 | 旧 `diagnostics-engine.test.ts`、`usage-{collector,state}.test.ts`、`usage-privacy.spec.ts`；Mock 与真实网站证据分开 |
| K10 官方与轮换边界 | 无配置/离线/未登录/无权益时显示真实状态；OAuth callback/state/过期校验保留；不自动支付、登录、运行采集或轮换全局代理；生产不混入演示链接和套餐 | 旧 `official-{provider,runtime}.test.ts`、`rotation-plan.test.ts`、`build-release-boundary.test.ts`；真实账号/支付为单独授权的外部操作 |
| K11 UI 与执行世界 | 关键操作、设置往返、键盘/焦点、未保存保护、三语和已支持主题可用；遵守唯一 OpenDesk 标题/导航和 Tokens；沙箱代码不能访问 `chrome.*`；旧 HTML/Vue/其他工具不受新增接线影响 | 只测当前交互与受影响安全边界，复用既有组件/DOM 测试；默认不跑宽度/缩放专项或全仓回归 |
| K12 preview | 历史副本与来源 SHA 相同；新 preview 使用正式 UI 字节与原共享壳，SDK 边界为模拟；核心动作、取消/返回、空态、失败、拒绝/撤权可操作；无真实网络/代理/Native/正式存储写入 | 历史静态核对不替代当前 0.2.0 预览交互证据，结果由 leader 补充。不能把 `build-preview --tool ai-proxy` 当作已支持命令 |
| K13 包/身份/交付 | 原打包器生成忽略目录候选→相关检查→同源晋升→`--check-project`；仅一个正式 JSON，ID/版本/来源一致；测试、Mock、preview、凭据不混入执行内容；固定特权代码不来自动态包 | 有实际源码/交付需求后执行；`projects/` 不假定已被 `app:update` 支持，采用原实际路径参数入口。真实安装审阅与包检查分开 |

迁移完成不能仅靠 Node/Mock PASS。至少为用户当前核心链提供同候选的实际 Chrome 结果，记录扩展真实 ID/路径、运行模式、源码/包 SHA、核心操作与受控网关证据；未做的安装、WAN、OAuth、支付、重启和正式验收仍分别为 `NOT_TESTED`。代理核心缺口未解决时不得宣称“原扩展已完整迁移”。

## 5. 当前预览与历史来源

- 原单文件：`/Users/shopme/Documents/workspace/ai-proxy/prototypes/browser-extension/ai-proxy-extension-preview.html`。
- 本项目保留：[preview/legacy-ai-proxy.html](preview/legacy-ai-proxy.html)。保留原始字节，其 SHA-256 为 `dadd797a809daca0254013c36f8ffb09f7ef5dcb4638b0d7d604d9337df2f027`，385,487 bytes。
- 这是旧独立扩展的交互模拟，包含 Side Panel 与 Options 场景；不是 OpenDesk 壳，也不证明它与旧工作树全部最新 React 页面一致。原 CSP 禁止网络连接；公开跳转链接仍属于历史交互，不作为本阶段真实访问授权。
- 当前 0.2.0 预览入口：[preview/index.html](preview/index.html)，应用入口为 `src/App.jsx`，复用 `src/QuickPanel.tsx` 与 `src/Settings.tsx` 的界面结构。诊断与统计为模拟，无真实网络、浏览器代理变更或浏览行为采集；不能替代真实可信挂载证据。legacy 副本继续保留。
- 当前同源预览命令（仓库根目录）：`node projects/ai-proxy/scripts/stage-preview.mjs --serve`，地址 `http://127.0.0.1:43263/ai-proxy-preview`。先核对是否已有该服务，不能重复启动。省略 `--serve` 生成 `.opendesk-preview/` 内离线快照；加 `--out projects/ai-proxy/preview/preview.html` 同步稳定离线入口及来源 manifest/context（可用 `--view settings` 指定初始 PC 面）；该入口直接编译 UI 源码，不以 Browser 构建、官方安装或正式 JSON 为前置。不依赖预先生成的 `dist/`。原版实际 React/CSS 对照先运行 `node projects/ai-proxy/scripts/reference-preview.mjs`，再打开 [preview/compare.html](preview/compare.html)。原仓库不写入、不安装依赖、不运行其构建。
- 现有公共 preview 生成器按已验证工具白名单工作，不能仅新增本目录就假报支持。若当前入口不足，先用项目自有 preview（可参考其他项目实际入口），必要的公共适配另按 owner 协调；不覆盖正在并行修改的 preview 脚本。

## 6. 当前完成条件与明确延期

当前完成条件：原版与迁移版的侧栏主界面、添加代理和设置往返已逐屏对照并修复明显偏差；同源 Preview 可交互；接着通过已有「开发 → 本地项目 → 在侧栏调试」运行同一 UI，记录实际入口与最小验证。真实代理及平台能力缺口分开记录，不能挤占原型阶段。0.2.0 源码/预览不等于安装或真实代理通过；现有正式包不可未经同源核实即交付。F1–F10、K1–K13 未完成项继续保留。

实施时仅因需要当前产物证据才编译。Browser 本体复用已有 `npm run dev`、`dist/development`，涉及真实运行时重新核对加载 ID、路径、serve 客户端连接与指纹；运行模式与连接事实由 leader 记录，本次文档修订不启动或切换环境。不得复用旧项目的 `.output/chrome-mv3*` 作为当前 OpenDesk 安装目录。

延期：PC 自适应、原仓库全量验收/评分、95+、production 发布、跨浏览器矩阵、宽度×缩放、长时间压力/变异测试、手机/桌面客户端及服务端部署、自动爬虫、真实购买，以及无关工具/通用 UI 重构。不删除旧证据，不继承旧分数；仅当前核心链确需的依赖和安全保护随实施验证。

## 7. 来源、改造与当前能力

历史 G0 仅完成来源准备。原始文件指纹与 dirty 记录见 [migration-source.json](migration-source.json)，UI 复用及改造状态见 [evidence/ui-reuse-source.json](evidence/ui-reuse-source.json)。来源 SHA 只标识迁移前字节，不证明当前目标文件未修改，也不是运行通过证据。

2026-10-31 已将原四份样式（`style.css`、`options.css`、`sidepanel-r86.css`、`rotation-entry.css`）保留在 `src/styles/`，仅将根选择器限定到 `.proxy-app`。`src/style.css` 做 Tokens 颜色、宿主容器、内部确认框及原布局恢复：限制共享 Button 的 flex/gap 默认值，清除共享 textarea 的额外 margin；原 52px 模式按钮、列表密度、添加字段顺序、设置单行导航和底部入口保留。OpenDesk 工具栏替代原品牌页头；设置返回键占原品牌位置。Shared Button 的表单按钮显式声明 submit，App 在既有禁原生表单导航的沙箱内做本地提交事件适配，保留字段校验与 IME Enter 保护，不增加 allow-forms 或联网权限。

| 范围 | 当前边界与状态 |
| --- | --- |
| 源码 / 预览 | 当前 0.2.0；保留原页面与配置需求，不能宣称所有真实能力完成 |
| 真实代理接线范围 | 仅规则模式，默认 DIRECT；1–16 条包含子域的域名规则，共用同一个 HTTPS/SOCKS5 公网 DNS 节点。真实挂载与路由 `NOT_TESTED` |
| 尚未接入 | 全局代理、本地客户端、认证、任意 PAC、订阅下载、真实网络探测、统计采集及采集/轮换执行；保留需求与真实未接入提示 |
| 诊断 / 统计 | 预览模拟；没有真实 HTTP 成功或浏览采集证据，模拟结果不证明连通性、模型能力或流量统计 |
| 安装包 | 旧 0.1.1 正式包已过期，不可交付；0.2.0 新包身份、晋升及安装结果由 leader 补充 |
| 可信挂载 | 未完成的历史候选，本阶段停止推进；不将源码接线等同于真实 Chrome PASS |
| 延期 | PC 自适应及第 6 节范围；F1–F10、K1–K13 不删减，未完成项继续跟踪 |

## 8. 最终证据归属

当前结果见 [UI 原型与开发入口证据](evidence/ui-prototype-20261031.json)。39 个相关 Node 用例与 8 项纯内存浏览器行为检查通过；四态几何、七区真实内容/控件及滚动检查通过。截图脚本仍只输出 `EVIDENCE_GENERATED_VISUAL_NOT_REVIEWED`，视觉结论来自另一次实际看图复核，不能由生成成功自动推导。独立复核发现的备份区 20px 间距、对照壳路由错配与不可见临时标记均已修正并重取证。原生截图和 AX 回执证明当前 UI、隔离保存及同一宿主的更新/恢复；不证明真实代理。

`evidence/verification.json`、旧阶段截图及 [被撤销结论的原记录](evidence/ui-prototype-20261031-superseded.json)保留历史身份。`trusted/source-lock.json` 与正式 JSON 未因本轮开发晋升或重新批准，不交付为当前 UI 包。

## 9. 当前本地开发入口与实测结果（2026-10-31）

复用项目编译 watcher（PID 56445）和原 stage watcher（PID 51896）；Browser writer（PID 63479）保持原样。本轮未创建第二个 Browser writer、覆盖 `dist/development` 或修改平台/可信 portal。Preview 服务保留在 43263。PID 是本轮观察，继续工作时重查，不按数字盲目停止。

实际日常 Chrome 扩展 ID `ccfcjegpkdlgbclopjmadlcjedelidmf`，本轮从扩展详情核对加载路径为仓库 `dist/development`。运行模式为持续开发；实际「调试 → 本地开发服务」显示「开发服务已连接」，观察到 revision `b4e1cef46a1f901e60d613137db8da993cb2267e91c9b0c571978c35382064e2`。最新 `opendesk browser doctor` 返回 `nativeConnected=true`，Native manifest 的 `allowed_origins` 与该 ID 一致。旧 PID 94442、旧 revision、旧 ERR_FILE_NOT_FOUND/E_NATIVE_NOT_READY 仅是历史，不能覆盖本轮实际成功操作，也不能作为未来服务仍在的保证。

原目录连接命令为 `opendesk browser dev .`（在本目录执行；已有连接时不重复）。本轮 source 为 `source-405c778e3b76b8d2d18b971d`，workspace 为 `workspace-77a73569-fd83-039c-ba2b-30e2e0864f50`。通过「开发 → 本地项目 → 独立本地项目 → 在侧栏调试」运行 v0.2.0 的隔离沙箱 UI，添加并保存 `native-ui.example.com:8443`，看到“还未应用到 Chrome”，随后设置返回及七区实际内容均正常呈现。没有点击应用、停止管理、重试或探测；代理状态失败/无法确认保持真实。

同一 `hostInstanceId=1ef62db8-52a2-4cfe-a58c-797717e42488` 中，沙箱入口 `src/main.jsx` 的临时顶部标记通过现有 watcher 出现在侧栏，恢复后消失，已保存配置保留。源码逐字节恢复 SHA `09fa1358fb26b5b3c38534c480924c0ba0a55cf96f8ba11493eee4440e39f65a`。首个 fixed 标记未能在截图中辨认，已明确否定该图的视觉证明并改用可见顶部标记。草稿 dirty 时新快照等待；来源变化后的旧草稿保存被 `E_PREVIEW_GRANT` 拒绝，字段保留，继续编辑不丢失；只有明确放弃测试草稿后才更新，没有自动重放。共享 App/QuickPanel 仍被已有可信 Browser portal 引用，早期组件改动曾伴随 Browser 重载；本轮入口更新证明不等于所有组件都原地 HMR。

最终恢复的不可变 stage SHA 为 `91fdcffbe86866647c41e87d30f9644cb1a095882262e33480bc43f54f5e54ed`，状态 `STAGED_NOT_INSTALLED`。JS 与 `dist/tool.js` 相同，CSS 与原公共 `compileSharedToolCss(dist/tool.css)` 的结果相同（CSS SHA `29f8421927841b8699b397dd6f43f86e215d5b135d1e32284913e7fdcd351a26`）。编译回执核对全部 53 个输入及四份原样式；浏览器 Preview 的 62 个输入、离线快照的 63 个输入均与当前文件一致。离线 HTML SHA `30215d7106c9df761cb7bfd058fcaa0415c206554716f7cbfe3d0c9bcb91abc5`，位置记录在 evidence 中。原项目 45 个文件指纹重新核对未变。

本轮只清理自己的临时调试与 `opendesk browser dev` CLI（正常 exit 0），释放该命令的目录授权；上述 watcher/Preview/其他会话服务保留。源码和证据留在 `main`，未提交、未建分支/worktree/PR，未晋升正式 JSON。

定向复验（仅相关改动或新失败触发，不因命令存在重复执行）：

```sh
node --test projects/ai-proxy/tests/use-proxy-errors.test.mjs projects/ai-proxy/tests/environment-confirm.test.mjs projects/ai-proxy/tests/drafts.test.mjs projects/ai-proxy/tests/navigation.test.mjs projects/ai-proxy/tests/form-submit.test.mjs projects/ai-proxy/tests/settings-credentials.test.mjs
# 已启动同源 Preview 和生成原版对照后；复用可用 Playwright/Chromium，不新增项目依赖
PLAYWRIGHT_MODULE=/absolute/path/to/playwright CHROME_BIN=/absolute/path/to/chromium node projects/ai-proxy/scripts/preview-browser.mjs
```

浏览器证据默认输出到忽略的 `artifacts/ai-proxy/ui-correction-20261031/`；本轮最终结果在其 `final/`。该脚本仅操作纯内存 Preview，不能作为 Native/代理路由验收。

收尾发现的限制：日常 Chrome 的在线对照容器 iframe 停留在 about:blank（新标签亦然），服务端端点均 HTTP 200，原因未分类；一次显式初始 src 诊断未解决，已撤回。独立 [同源 Preview](http://127.0.0.1:43263/ai-proxy-preview) 在日常 Chrome 已确认实际呈现，保留为交互入口；公平四态/七区完整对照以现有 CFT155 的截图和独立复核为证，不把日常容器异常写成 PASS。本轮未扩大为浏览器版本矩阵或修改平台/CSP。

## 10. 本轮 UI 阶段条件（2026-10-31；独立于长期 K1–K13）

旧证据结论保全：[被否定的原记录](evidence/ui-prototype-20261031-superseded.json)。其 PASS/COMPLETE 仅为历史错误判断，不再证明视觉通过。当前有效结果只看 evidence/ui-prototype-20261031.json 的 currentUiReview。

| 当前条件 | 完成要求 | 本轮结果 |
| --- | --- | --- |
| UI-K1 | 原工作树实际 React/CSS；同数据、语言、路由、状态、默认缩放。完整应用内容等高比较，宿主另列，不裁切/缩放/平移隐藏差异；旧明显差异截图判不通过，截图仅记生成成功。 | 通过；完整等高视口，正确路由 CSS，旧错误结论撤销。 |
| UI-K2 | 空态/已配置逐屏比较结构、字体、间距、控件、四模式、列表、网站、说明、底部与滚动；明显差异有修复或具体说明。 | 通过；品牌页头由宿主替代，主内容上移 48.484px，Tokens 与模拟文案差异有明确记录。 |
| UI-K3 | 添加页布局/字段/高级设置/保存返回；有效、非法、取消、Enter与IME保护；只保存隔离配置。 | 当前范围通过；非法/取消/保存/Enter/合成 composition 保护验证。原生 OS IME `NOT_TESTED`。 |
| UI-K4 | 七区真实内容、首屏密度、分组、内部滚动、往返、草稿继续/放弃及焦点恢复。 | 当前范围通过；七区真实内容/控件/滚动和草稿焦点验证；原生已打开七区，非全量原生视觉验收。 |
| UI-K5 | Preview仅模拟SDK边界；应用源/样式/构建快照对应；真实本地项目关键页面/操作一致，记录入口、SHA与截图。 | 当前 UI 通过；源码/公共 CSS/快照对应，真实侧栏操作与截图。真实代理未测。 |
| UI-K6 | 复用编译/stage watcher；同会话新UI与临时标记恢复、数据保留；四份CSS回执及草稿替换保护不退化。 | 当前范围通过；同宿主可见入口标记及恢复、配置保留、来源失效拒写和草稿替换保护。 |
| UI-K7 | sandbox/CSP/form-action/来源身份/权限撤权不放宽；无真实代理操作/联网探测/正式数据导入；unknown如实保留。 | 受影响范围通过；无安全放宽、真实代理操作、联网探测或正式数据写入，unknown 保留。 |

本轮上述条件已在当前 UI 范围内完成，独立复核与原生回执见 currentUiReview。真实代理集成和长期 K1–K13 仍未完成；不自动进入正式包、production、全量验收或评分。后续出现新差异时重开对应条件，不能以行为 PASS 覆盖视觉失败。

## 11. 管理设置侧栏优化（2026-10-31）

本节记录本次用户明确要求的 Preview 优化及独立评分，范围独立于第 12 节并行 owner 的真实扩展核心开发；不改变其优先级、服务实现或真实代理验证边界。

本轮设计输入是当前同源 Preview 与用户对旧 PC 设置质量的明确反馈。唯一 owner 仍为本项目，UI 为 React + Shared Button + Tokens；复用现有 43263 服务与内存 SDK，无新依赖、框架修改或安装包发布。

设计决定：设置工具栏固定提供返回、原生七栏目选择与刷新/复制；单层内容使用 12px gutter。代理配置先显示添加与已保存代理，低频入口折叠到“其他添加方式”，路由选择与明确应用保留在其后。取消和危险确认沿用现有 dialog；原 navigation guard 继续保护未保存表单。七区表单/列表统一单列与紧凑分组，重要正文不小于12px，标题16–18px。简中、English、繁中同语义。

取舍：横向七 Tab 会隐藏后半入口；全量两排按钮会持续占据编辑空间。因此采用系统原生 select 显示当前栏目并提供全部七项，保留键盘可访问性。没有把设置业务搬到宿主，没有变更保存、权限、数据或代理语义。

执行计划（solo 实施，独立 designer/reviewer）：

- [x] 记录七区默认预览基线，补一条真实浏览器导航/草稿行为回归；不增加样式字符串断言。
- [x] 调整 Settings / OptionsShell、项目内侧栏适配 CSS 与新增三语文案；保留各业务处理器和已有 ID。
- [x] 用现有预览服务验证七区、添加/编辑/取消、草稿切换、删除确认/焦点、键盘和语言；运行受影响 navigation/draft/form/credentials 检查。此检查证明本轮重排没有改变提交和授权边界。
- [x] 看图后记录 visual verdict，再由独立专家检查同候选截图、行为证据与源码；低于目标则定向修复并重新取证。记录当前输入 SHA；真实 Native/代理/正式包仍 NOT_TESTED。

固定量表（实现前冻结）：布局与密度、信息层级与可发现性、视觉与可读性、操作/草稿/反馈、键盘与焦点、组件复用与边界，每维100分。每维五项各20分：布局为单gutter/无横溢/列表可达/表单自然流/无嵌套壳；层级为七区完整/当前栏目/添加优先/低频渐进/返回明确；视觉为字号/间距/色彩token/控件一致/长文换行；操作为保存不应用/非法拒绝/取消不写/草稿防丢/删除确认；键盘为栏目选择/字段操作/可见焦点/Escape/返回焦点；边界为同源输入/Shared UI/仅内存/无外网及权限变化/证据分级。每维≥95且无阻断项才称该预览评审达标，缺证据写 NOT_TESTED，不用平均分补齐。独立 reviewer 自主评分，不预设通过。

最终结果：同源 Settings Preview 达标；[打开管理设置预览](http://127.0.0.1:43263/ai-proxy-preview?view=settings)。独立评审绑定 `artifacts/ai-proxy/settings-refinement/review-8/report.json` 与63个输入 SHA，完整记录见 [本轮评分与证据](evidence/settings-preview-review-20261031.json)。

| 固定维度 | 独立 UX | 独立代码评审 |
| --- | ---: | ---: |
| 布局与密度 | 98 | 100 |
| 信息层级与可发现性 | 97 | 100 |
| 视觉与可读性 | 98 | 100 |
| 操作／草稿／反馈 | 99 | 100 |
| 键盘与焦点 | 100 | 100 |
| 组件复用与边界 | 100 | 100 |

23组真实浏览器预览操作及40项定向 Node 通过；代码 reviewer 独立重跑40项。修复了规则/PAC替换、代理隐式关闭、无效/迟到文件读取、模板确认、删除回执及主机快捷确认的草稿丢失路径。保存仍不应用，认证仍明确拒写。两位评审均无剩余阻断；认证展开较长、泛化确认文案和原生文件控件跟随浏览器语言属于轻微保留意见。本轮不代表真实代理、安装、正式包或 production 验收，完整类型/LSP诊断未执行。

## 12. 真实扩展开发目标与关键测试条件（2026-10-31）

本轮已创建 Codex goal：沿 `main.jsx → environment.ts → service.ts` 完善真实 Sidebar 扩展的配置保存、回读、规则/选择和有限公开 SDK 接线。当前完成范围是实际配置操作与应用侧状态机；完整代理迁移仍有下表未验证项。第 11 节 UI 评分与长期 K1–K13 不作为本轮前置条件。所有业务修改在 `main` 的本目录，原工作树只读，共享框架与其他产品不改。

| 条件 | 本轮要求 | 实际结果及边界 |
| --- | --- | --- |
| T1 真实入口与同源 | 从原本地项目入口打开实际源码；不以 HTML 原型或隐式 Preview 全局替代 | **SOURCE_WIRED / NATIVE_CONFIG_PASS**。真实沙箱打开、添加、保存、重开；独立 preview 才能显式注入内存适配器。Chrome 实际扩展 ID 为 `ccfcjegpkdlgbclopjmadlcjedelidmf`，加载 `dist/development`，与 Native manifest 配对；未重载扩展。当前 Browser serve 连接未再次确认，不把加载路径当作 serve 证明。 |
| T2 配置与草稿 | 校验、保存、取消、规则/选择重开保留；保存不应用；ETag、额度、迟到、unknown 不误报或重放 | **NODE_PASS / NATIVE_SESSION_PASS**。真实添加 `core-config.example.com:8443`、保存规则 `core-target.example.com + 子域 → core-config`，关闭调试重开仍保留规则与所选代理，明确显示未应用。修复写后回读的 JSON 字段重排误报冲突；真正内容变化仍拒绝，不重写。8 KiB 额度、坏端口/引用、缺失读值、取消/异步草稿保护有定向覆盖。正式安装数据及浏览器重启持久化 **NOT_TESTED**。 |
| T3 合法 SDK 与真实状态 | 使用唯一公开参数；明确手势应用；权限/控制权/错误码真实，拒绝不冒充应用 | **SOURCE_WIRED / NODE_PASS**：移除内部 `sourceId` 对公开参数的污染，仅发送 HTTPS/SOCKS5 节点与 1–16 条含子域规则。四模式完整语义、认证、PAC、多目标等不能表达时明确拒绝，不降级。真实只读 `getStatus` 返回 **E_TOOL**，权限未确认、控制权 unknown、未应用；本地开发不借正式安装身份。E_TOOL 底层原因未独立分类，**SDK_GAP_NOT_PROVEN**，不是已证实平台缺陷或已证实权限拒绝。 |
| T4 真实流量 | 仅独占隔离 Profile、合法安装审阅及受控网关可测标签页路由、默认直连和 STOP | **NOT_TESTED**。本轮没有专属测试环境/网关；未对日常 Chrome 执行 Enable/Disable、代理探测、流量测试或抢占控制权。Node SDK fixture 不证明实际路由。 |
| T5 生命周期与所有权 | dispose、草稿确认、迟到、撤权/来源变化不续写；STOP 只能释放已确认自有控制 | **NODE_PASS**，43 项服务测试含关闭期间 load/save/status/apply/stop 的成功/失败竞态、unknown 不重放及自有 canStop。真实旧来源失效时拒绝继续，未保存内容挡住快照替换，应用内放弃草稿后才更新。真实安装撤权/卸载与 SW 恢复 **NOT_TESTED**。 |
| T6 UI、三语与秘密 | 保留四模式入口、七区、原业务数据/草稿；错误只显示安全代码和本地化说明 | **受影响范围 NODE_PASS**：真实 Status 三语、权限 true/false/null 分离、原始错误细节隐藏；导航、表单、凭据拒绝及草稿测试通过。设置区继续由现有 UI owner 并行迭代，本任务不恢复评分或重设计。原生 OS IME、全七区最终视觉、订阅联网/OAuth/支付/统计采集 **NOT_TESTED**；未调用这些外部功能。 |
| T7 编译与交付 | 复用 watcher，校验来源/JS/CSS/不可变候选；不冒充正式包 | **BUILD_RECEIPT_PASS / STAGED_NOT_INSTALLED**，准确 buildId/SHA/源码指纹见[本轮证据](evidence/extension-core-20261031.json)。原生配置验证的 `409c3f591de5…` 与稍后 UI 更新生成的快照分别记录，不把旧原生证据套到新包。唯一正式 JSON 未晋升，未安装、发布或提交。 |

当前操作：按本文件开头命令连接，然后「开发 → 本地项目 → 独立本地项目 → 在侧栏调试」；添加/保存/规则/选择可用，保存不会自动应用。临时 CLI 连接已正常退出，本任务的侧栏调试已停止；原 Vite、stage 和 43263 Preview 服务保留。开发 session 数据不是正式安装数据。

修复集中在真实边界和服务：存储严格读值/ETag/额度/写后语义回读，公开参数精确映射，关闭后异步保护，自有 STOP，unknown 与实际权限/控制权分离，安全三语错误和只读状态重试。没有引入依赖、第二套 Host/Registry、特权后台或替代安装器；历史 `adapter.js` 精简键不与当前 full-config 键自动合并。

最后一轮定向检查 **94/94 PASS**，证明上述受影响行为；没有运行根全量测试或重新覆盖任何 watcher 输出：

```sh
node --test projects/ai-proxy/tests/environment-runtime.test.mjs projects/ai-proxy/tests/service.test.mjs projects/ai-proxy/tests/status-runtime.test.mjs projects/ai-proxy/tests/environment-confirm.test.mjs projects/ai-proxy/tests/drafts.test.mjs projects/ai-proxy/tests/use-proxy-errors.test.mjs projects/ai-proxy/tests/navigation.test.mjs projects/ai-proxy/tests/form-submit.test.mjs projects/ai-proxy/tests/settings-credentials.test.mjs
```

项目未提供 `node_modules/.bin/tsc`，未安装新编译器或声称全项目类型检查通过；现有 Vite/esbuild 编译与实际边界测试提供本轮语法/构建证据。后续真实代理操作先取得独占隔离 Profile、合法安装权限与受控 HTTPS/SOCKS5 网关，再取证一次明确应用→目标标签页请求→明确 STOP；不把日常开发入口的 E_TOOL 自动升级为平台改造授权。认证/PAC/完整四模式、正式 JSON/安装发布、production、完整 CI、独立 ≥95 及宽度/缩放矩阵继续延期。

## 13. 当前网站、规则编辑与返回路径（2026-10-31 最新任务）

用户明确要求继续修改实际扩展，并对本轮 UI 与实现分别独立评分；本节覆盖第 12 节关于这部分评分延期的描述。唯一 owner 仍为本项目，复用 React、Shared Button、Tokens 和现有编译/stage/Preview watcher，没有修改 Browser Framework 或原 AI Proxy 工作树。

当前网站改用公开 `currentPage.info`，只在内存保留 HTTP(S) 主机名；标题、路径和查询参数不进入规则。真实网页、内存示例和不可读取状态明确区分。浏览器已确认设置与待应用选择分别显示，不将路由配置当作该网站流量或可达性证明。

规则快捷入口打开独立表单：带入当前网站或完整命中规则，保留规则 ID、目标、启用状态、子域范围和优先级；重复规则拒绝覆盖。返回保护未保存输入，显式取消仅清理本表单，返回恢复滚动和入口焦点。设置内按钮命名为「← 代理面板」，外层预览按钮命名为「← 扩展列表」；两层目的地与重开行为均保留，未用隐藏按钮规避问题。

独立代码评审发现并修正了两项额外缺陷：快捷编辑优先级 500 曾被降到 100；旧路由有效时，新配置曾没有明确应用入口。现在 `runtime.pendingChanges` 按路由语义独立比较已确认配置，保存不应用，旧路由与待应用状态同时保留。停止已确认但配置收尾失败时，只重试存储收尾，不重放 Disable；损坏的非数组配置拒绝写回。

同候选证据与逐维评分在 [本轮评审记录](evidence/ui-paths-review-20261031.json)。原生快照 `a5b62aa0e3b064273d40089612e621fa9cc667ab28462c5524db43726942bdff`，buildId `2a788384-022b-432c-a0c5-11da2611029b`，55 项源码、2 项构建产物哈希无漂移。真实侧栏已验证普通网页识别、表单带入、草稿返回/取消、管理全部及焦点恢复；隔离规则 `ui-paths.example.net → DIRECT` 不含子域，最终候选编辑回读与保存明确显示尚未改变 Chrome。该规则留在开发隔离数据中，原有两条代理配置与规则保留。

本轮相关基线 **122/122 PASS**，最后两处文案修改后的受影响 Status/QuickPanel 真实组件检查另 **6/6 PASS**，覆盖优先级、路由差异、存储、生命周期、当前页、规则身份、草稿、导航、真实组件反馈及提交行为；三语 994 个键一致。内存 Preview 验证运行中编辑保存后出现「待应用／应用选择」，切到待应用直连不会冒充已切换。真实只读代理状态仍为 `E_TOOL / unknown`，底层原因未分类；真实 Enable/Disable、流量、完整类型诊断、原生 OS IME、正式安装、production 与尺寸矩阵均未因此宣称通过。

最终两条反馈文案按真实状态修正：规则保存后提示返回面板按当前状态「启用或应用选择」；真实 `E_TOOL / unknown` 不再归咎配置，明确可重试读取、可编辑保存且不会切换线路。同候选原始 AX、截图及返回焦点结果见评审记录；完整类型诊断仍 NOT_TESTED，不以语法构建替代。

本轮临时 Native CLI 已 Ctrl+C 正常退出（exit0），侧栏调试已停止且无未保存草稿。原 43263 Preview 保留；发现已退出的项目 Vite/stage watcher 后恢复其原链路并保留运行，没有覆盖 Browser 的 `dist/development` 或停止其他会话服务。

最终独立开发评审：UI 六维及实现六维**各项 ≥95**，无剩余阻断；不是平均分或第 11 节旧评分。两位评审绑定本节同候选 SHA，分别只读复核；代码 reviewer 还独立重跑最后 6 项受影响测试。

| UI 维度 | Cicero | 实现维度 | Curie |
| --- | ---: | --- | ---: |
| 布局与密度 | 98 | 正确性 | 96 |
| 信息层级与可发现性 | 98 | 可靠性 | 96 |
| 视觉与可读性 | 96 | 安全 | 96 |
| 操作／草稿／反馈 | 98 | 可维护性 | 95 |
| 键盘与焦点 | 97 | 用户反馈 | 96 |
| 组件复用与边界 | 98 | 证据充分性 | 95 |

实现评审结论保留 **COMMENT**：完整类型诊断未执行，不签正式 APPROVE；本轮开发范围六维达标不等于发布或真实代理验收。维护性保留项是两处规则保存校验与线路签名手工字段投影，目前无已证实功能缺陷，不为分数另起重构。后续更改规则/路由合同时同步入口与相关回归。当前可操作入口：[同源内存 Preview](http://127.0.0.1:43263/ai-proxy-preview)；实际 Chrome 本地项目按开发页原入口重开，正式安装未执行。

## 14. 0.3.0 安装交付与实际完成情况（2026-10-31）

用户本次明确要求核对旧对话完成情况、更新版本、编译 JSON 放回目录并安装测试；因此本节覆盖上述“正式包/安装延期”和旧包不可交付状态。旧对话 `01a18e57-16a0-77f3-b766-9380a00fbfed` 的最终答复已实读：当前网站、规则、管理与返回优化已完成，正式包/安装与真实流量未完成；历史开发评分没有作为本次安装证据。

唯一正式文件为 [ai-proxy.opendesk-tool.json](ai-proxy.opendesk-tool.json)，版本 **0.3.0**，**908680 字节**，SHA-256：

`1b0450872b6bce1878b047f7410296360e93907f67fae93a2aaeb42d1b8cac81`

本次只更新 `tool.config.json` / `package.json` 的版本，保留既有业务实现。按现有 Vite 生成 IIFE/CSS 后，使用唯一打包器生成临时候选；139 项项目内配置/规则/草稿/导航/生命周期/错误反馈检查及 6 项包身份、来源路径、晋升与版本保护检查通过后，以 `--promote-from` 晋升。`--check-project` 返回 `PROJECT_PACKAGE_MATCH`。构建回执为 `c26cdaf3-02fb-4d78-bccd-c19827ce00a9`，绑定 55 项源码；没有重建 Browser 本体、创建新分支/worktree 或修改原 AI Proxy 仓库。

真实 Chrome 从「扩展 → 筛选和管理 → 导入扩展」选择上述文件，核对版本、三项能力及同一 SHA 后点击确认安装。原生标题为 `AI Proxy · v0.3.0`，运行在已有 Sidebar Tool 沙箱。Chrome 实际扩展 ID 为 `ccfcjegpkdlgbclopjmadlcjedelidmf`，加载目录为本仓库 `dist/development`；调试页在安装前显示开发服务已连接，revision 为 `f1f15cda72f98fd203954d510e179134687ea2304e2131016090305cf8384269`。这是开发环境的本地包安装验证，不是 production 或官方市场发布。

| 真实用户操作 | 本次结果 |
| --- | --- |
| 导入、确认安装、从已安装列表打开 | PASS；版本与规范包摘要匹配 |
| 添加 HTTPS 配置并「保存并选择」 | PASS；回执明确“还未应用到 Chrome” |
| 读取当前普通网页 | PASS；`example.com`，仅用主机名进入规则 |
| 规则编辑带入、改草稿、返回并取消离开 | PASS；修改后的草稿保留 |
| 保存 `example.com + 子域 → DIRECT` | PASS；优先级 100，保存不切换线路 |
| 管理全部、七区入口、内外返回 | PASS；七区只核对入口，不冒充每区完整实测 |
| 关闭工具并重开、再进入规则页 | PASS；正式安装数据中的代理、选择与规则均读回 |
| 安装身份下只读代理状态 | PASS；权限已获准，`controllable_by_this_extension`，尚未接管；Chrome 模式仍显示未知 |

旧本地调试 `E_TOOL` 本次在正式安装身份下未复现；不能据此推断所有环境原因已修复。一次编辑后的外层退出显示了未保存提示，明确放弃本次测试草稿后已保存数据仍在；新开干净会话的内外返回无需提示，尚不据混合会话推断源码缺陷。

测试未点击「启用/应用选择/停止管理」，没有改动日常 Chrome 代理或新增 Chrome 权限。占位配置 `install-check.example.net:8443` 及上述 DIRECT 规则是本次测试数据，未填凭据、未作为真实网关使用；清理时同一侧栏被另一项“网页笔记”更新审阅占用，保留该审阅，没有取消或代为批准。测试数据暂保留，不能将占位配置作为可用线路启用。

**完成范围：版本、同源安装包、真实安装与配置核心操作已完成；完整代理迁移未完成。** 当前公共 SDK 只支持有限 HTTPS/SOCKS5 单节点域名路由。认证、任意 PAC、完整四模式实际应用、订阅联网等仍未完整接入；真实启停/目标流量、production、完整类型诊断、全 CI、OS IME 与尺寸/缩放矩阵未测试。安装包不包含可动态替换的可信后台，不通过版本变化放宽历史 trusted 准入。

结构化证据：[install-0.3.0-20261031.json](evidence/install-0.3.0-20261031.json)。原始安装审阅/保存/草稿/重开 AX 记录在忽略目录 `artifacts/ai-proxy/install-0.3.0-20261031/`；它们仅是本机原始证据，不作为另一份发行包提交。

宿主依赖边界：本次包为约 909 KB，使用当前工作树及已加载宿主的 2 MiB 包预算。任务开始时的 `HEAD` 仍为 320 KB 包/220000 字符 JS；对应公共容量、安装器合同、官方目录和历史 trusted 接线存在并行未提交改动，本轮保留原 owner，不将其夹入项目提交。本次“源码同源/实际安装通过”仅对应上述运行环境，不证明仅检出本项目提交的旧宿主就可导入或构建全部发行资源；公开发布前须由平台 owner 完成这些依赖的提交与对应验证。


## 15. 导航与规则编辑设计完善（2026-10-31，本轮）

当前目标：框架唯一返回扩展列表，业务通过稳定「代理面板｜管理设置」切换，规则列表与独立表单组成保存/取消/焦点恢复闭环。修复真实 Chrome 已复现的双返回，复用已有 navigation guard 和 Shared UI。开发与同源预览先验证本轮操作，正式包/安装、production、真实路由与宽度/缩放矩阵继续延期；旧第11/13节评分不代表新候选通过。

实施顺序：固定设计与量表 → 顶层视图切换与规则表单 → 保存/取消/草稿/焦点定向回归 → 同源截图、三语与独立复审 → 记录实际分数及未测边界。

本轮已完成：框架唯一返回；业务固定 Tabs；重复点击当前 Tab 不重置栏目；规则列表与表单分离；原生目标卡片、域名/范围/目标预览、明确启用状态；取消/X/Escape 一致确认；异步操作期间统一阻止离页。保存保留规则 ID、启用状态与优先级，仍不自动应用。没有新增依赖或修改 Browser Host。

冻结候选为 `source-f98ab925-5d04-4333-9540-9906ce5d19d7`，HTML SHA `dd04fa7f2cc8ff41fc153e4d6093ed32c3fe2452e56e02ec22b252bea67b469c`；64 项输入无漂移。定向检查 **62/62 PASS**，独立 reviewer 另行复跑同组通过；真实入口 `src/main.jsx` 的隔离编译与三语 1003 键一致性通过，没有覆盖并行 `dist`。同候选 Chromium 已操作保存、取消、草稿对话框、键盘 Tabs/更多、三语与焦点恢复；原生点击下列表滚动 **164.5 → 164.5**，焦点返回原记录。

独立专家逐维最终结果（每项须 ≥95，不取平均）：

| UI 维度 | Beauvoir | 实现维度 | Lagrange |
| --- | ---: | --- | ---: |
| 布局与密度 | 98 | 正确性 | 96 |
| 信息层级与可发现性 | 99 | 可靠性 | 95 |
| 视觉与可读性 | 98 | 安全 | 96 |
| 操作／草稿／反馈 | 99 | 可维护性 | 95 |
| 键盘与焦点 | 98 | 用户反馈 | 95 |
| 组件复用与边界 | 100 | 证据充分性 | 95 |

两位均无剩余阻断。评审先后发现的列表层级、状态文案、目标卡片作用域、取消绕过与 busy 离页问题已修正；未沿用第 11/13 节分数。[完整评审与来源](evidence/navigation-design-review-20261031.json)、[同候选交互记录](evidence/navigation-design-20261031/interactions.json)、[最终界面](evidence/navigation-design-20261031/design-result.jpg)。

可操作的[冻结同源预览](http://127.0.0.1:43263/projects/ai-proxy/.opendesk-preview/source-f98ab925-5d04-4333-9540-9906ce5d19d7/preview.html)使用内存服务，与正式业务 UI 同源。评分限定本轮开发设计与实现；**新候选原生安装、真实代理启停/流量、production、完整类型诊断与尺寸矩阵均 NOT_TESTED**。并行版本、正式 JSON 与构建配置保持其 owner，本轮没有再次晋升或安装，不把已有安装证据套到新设计。

### 15.1 导航与规则编辑续轮打磨（2026-10-31）

最新[同源开发预览](http://127.0.0.1:43263/projects/ai-proxy/.opendesk-preview/source-b735ff79-684c-4e1c-902a-89d5020f7e06/preview.html)继续复用 `src/App.jsx → QuickPanel.tsx / Settings.tsx`、现有 Shared Button、FormField、i18n 和内存 Preview。最短链先验证「管理设置 → 网站规则 → 键盘编辑 → 修改 → 取消／保留」，确认旧草稿保护正常后再修改。

本轮可见改进：编辑／删除按钮和删除确认包含对应域名及匹配范围；管理编辑页显示原规则来源；两处编辑器使用同一标题样式及单层表单；域名提示与焦点轮廓分开留白；高级设置有一致的键盘焦点；保存错误位于当前表单内，并关联其 ARIA 描述。独立复核后又真实复现并修正了旧重复提示残留和删除后焦点丢失：修改域名／范围只清除对应的本地重复错误，后端失败仍保留；删除成功复用原返回路径聚焦邻项或添加按钮，保留 revision、generation 与当前路由保护。成功回执简短显示，删除成功清除上一条保存回执，取消／失败仍保留；保存不应用说明只保留一份。清错误、删除保护与测试夹具按原短路顺序展开，未增加抽象；代理应用、权限与 Host 不变。

最终候选 `source-b735ff79-684c-4e1c-902a-89d5020f7e06` 的 HTML SHA 为 `202f0424f15002d25aefbd595a4f15e5bb1a505945247d9c54979e1a35f8a970`，UI SHA 为 `16be6aafbaf0e56df56f6b3170990052fa00a58f168667ee47c13de911bea5b5`。64 项输入核对无漂移；三语言 1009 键一致。四份相关测试共 25/25 PASS，覆盖新增错误失效、后端错误保留、同域范围识别、删除返回及保存回执清除。新增回执用例先失败、修复后通过；最终 Chrome 候选实际保存后删除，剩一条规则、旧保存通知为零，焦点返回 `settings-rule-rule-local`。见[最终交互记录](evidence/navigation-polish-20261031/round-3/interactions.json)、[来源核对](evidence/navigation-polish-20261031/round-3/source-check.json)和[最终界面](evidence/navigation-polish-20261031/round-3/design-result.png)。

上一候选 `source-37aa3aca-b377-48b7-a76b-2584e2d3e92b` 的 Chrome 操作验证同域不同范围共存、明确删除确认／取消／邻项焦点、Settings 保存身份、Quick 和 Settings 草稿保留／丢弃，以及 EN／繁中表单。六条规则列表用原生 Enter／Escape 完成编辑取消与保存，scrollTop 为 `338 → 338 → 338`，返回同一规则按钮。见[上一候选交互记录](evidence/navigation-polish-20261031/round-2/interactions.json)。最终仅 `Settings.tsx` 动作和 `useProxy.ts` 排版两项输入变化；CSS、语言及 DOM 结构未变。独立补充复核明确映射未受影响的上一候选证据，未把旧图重标为最终候选或宣称重新执行矩阵。

最终独立复核沿用第 15 节固定量表，逐维达标且无阻断。UI 评审只读采集证据及输入差异；代码评审另独立执行新增回执回归 1/1 PASS，真实 `src/main.jsx` IIFE／CSS 内存编译零警告。未把编译等同完整语义类型诊断；代码结论为 COMMENT，无需继续修改的代码问题。完整依据见[最终 UI 补充复核](evidence/navigation-polish-20261031/round-3/ui-review.json)与[最终代码复核](evidence/navigation-polish-20261031/round-3/code-review.json)。

| UI 维度 | 分数 | 代码维度 | 分数 |
| --- | ---: | --- | ---: |
| 布局与密度 | 100 | 正确性 | 97 |
| 信息层级与可发现性 | 100 | 可靠性 | 96 |
| 视觉与可读性 | 100 | 安全 | 98 |
| 操作／草稿／反馈 | 100 | 可维护性 | 96 |
| 键盘与焦点 | 100 | 用户反馈 | 97 |
| 组件复用与边界 | 100 | 证据充分性 | 96 |

前一候选 `source-68e774ea-ebdd-48e3-acfc-7a7de011267f` 的[UI复核](evidence/navigation-polish-20261031/ui-review.json)与[代码复核](evidence/navigation-polish-20261031/code-review.json)未达全部门槛；round-2 代码可维护性 94、UI 提示问题也保留为修复依据。部分 fullPage／clip PNG 为空白或压缩异常，未据此判定产品故障；`round-2/native-*` 与 `round-3/*.png` 使用原生可见页截图，英文／繁中表单分别保留顶端和底部动作图。定位器自动滚动的中间数值与异常原图也保留，不用其替代原生键盘结果。原第 15 节评分不覆盖新候选。

本轮只写项目 UI、三语言、定向测试和设计证据；并行 `0.3.1` 配置、正式 JSON、Vite 及全局改动保留。没有提交、推送、打包晋升或安装。新候选原生安装、真实代理、production、全 CI／完整类型诊断均 `NOT_TESTED`，宽度／缩放矩阵为 `OUT_OF_SCOPE`。受控延迟保存时的浏览器离页未重放，现有 pending-save 定向测试通过，不冒充浏览器异步证据。日常 Chrome 仅打开本机内存预览，没有启停真实代理；原 43263 服务保持运行。

### 15.2 取消重复Tabs与统一排版节奏（2026-10-31）

用户指出两枚业务Tabs重复、管理列表和添加页密度不合理，以及代理配置页面的垂直间距不一致。本轮覆盖第15/15.1节的Tabs决定，继续沿原 `App → QuickPanel / Settings`、Shared Button、FormField、navigation guard迭代；七区、四模式、三语、配置身份和保存不应用语义保留。

**R27规范仍适用，缺口是样式级联和实际布局验收。** 原PC布局 `.options .listSection .sectionHeading` 覆盖侧栏规则，标题底部实测13px；列表又附加8px顶部和12px底部margin。代理三条记录因状态和文字操作换行，实测约106/131/107px。现在仅将旧PC布局隔离到低优先级 `proxy-legacy` 层，公共控件样式保留；受影响的侧栏布局统一归 `sidebar-settings.css`，用父gap和子margin归零消除叠加，没有新增补丁样式表、`!important`、平台代码或依赖。

- 代理面板复用原齿轮／管理全部／管理规则入口；设置保留七区选择、更多和关闭设置。关闭回代理面板，外层返回仍回扩展列表，两条路径沿用原草稿／busy保护。
- 代理及规则记录压为名称或域名、地址或目标两行；选择、启用、本地客户端、认证和已应用采用有ARIA/title说明的图标，编辑／删除为34px图标按钮。错误、权限和实际代理控制状态保留必要文字。
- 管理页保留一个标题／计数／添加主操作，其他添加方式折叠；表单单层16px内边距、12px分组、8px标签间距，帮助文案和主次操作使用同一结构。

最终[冻结同源预览](http://127.0.0.1:43263/projects/ai-proxy/.opendesk-preview/source-221a90c1-9053-43fa-a758-6c6b32e41be3/preview.html)为 `source-221a90c1-9053-43fa-a758-6c6b32e41be3`，HTML SHA256 `ee20e4c69e3f03f50b749653856d10367b169fcc2784c33a294d1582299b50bb`。65项输入无漂移；与完整交互候选 `source-77f51b48…` 相比，仅列表根CSS的两处 `overflow:visible` 变化，用于避免裁切焦点环，JS／DOM／三语均未改变。未受影响的真实入口内存编译零警告、三语1009键及行为证据明确映射自revision-2，不冒称全部重新执行；这是语法／打包检查，完整语义类型诊断未执行。[完整交互候选来源](evidence/navigation-density-20261031/revision-2/source-check.json)、[最终差异与焦点验证](evidence/navigation-density-20261031/final/focus-check.json)。

同候选Chromium实际操作与computed style检查通过：代理行内容均66px，第二行起只多1px分隔线；标题／列表margin均0，页面章节gap16、记录内及操作gap8、名称到地址gap4。表单dialog padding0、form padding16、字段组gap12、标签gap8；字段组到动作区由父gap16负责，动作子margin0。新增的[本地取证脚本](scripts/navigation-density-preview.mjs)同时验证齿轮进入、选择不应用、非法端口、Enter保存、取消／X／Escape各自草稿保留及丢弃、规则键盘编辑、设置关闭草稿确认、返回焦点、删除取消／确认与回执清理、长目标title及三语列表和添加表单；8组检查通过，浏览器错误和外部请求均为0。[交互／计算样式记录](evidence/navigation-density-20261031/revision-2/interactions.json)、[代理配置截图](evidence/navigation-density-20261031/revision-2/profiles.png)、[添加表单](evidence/navigation-density-20261031/revision-2/add-proxy.png)、[规则列表](evidence/navigation-density-20261031/revision-2/rules.png)。

首轮独立UI评审实际未通过：操作维度88，键盘栏目切换缺证据。评审在 `source-786e920a…` 复现代理表单底部取消直接丢草稿；X／Escape的确认已存在，底部按钮却没有接入。先将真实点击加入取证脚本，观察旧候选无法出现确认的RED结果，再统一接入原 `requestCloseEditor`，增加busy拒绝并保留revision检查。另将4px操作gap改为8px，字段组与动作区拆成无外框的布局组，消除子margin拼间距；规则长目标保留全文title。新候选已重跑全部本轮浏览器检查，没有把失败记录或旧图改标为新候选PASS。[首轮失败复评](evidence/navigation-density-20261031/ui-review.json)。

栏目原生键盘证据单独记录：直接Playwright连续发键未完成Mac菜单提交，结果只能判驱动证据不足；未改写产品select。独立IAB同候选用原生AX／键盘逐步Space展开→Down选择→Return提交，已进入网站规则，再进入订阅管理；焦点与实际栏目内容均读回。[原生键盘记录](evidence/navigation-density-20261031/revision-2/native-keyboard.json)。这是同源Chromium证据，不冒充正式安装或OS输入法验收。

revision-2独立复评通过后，代码评审仍保留一项LOW：零内边距列表继承 `overflow:hidden`，裁切边缘3px焦点环。最后只在两个列表根取消裁切；最终候选实际Tab／Shift+Tab聚焦最左代理选择和最右规则删除，2px outline＋1px offset完整显示，所有祖先的裁切检测为空，浏览器错误为0。[代理焦点截图](evidence/navigation-density-20261031/final/profile-focus.png)、[规则焦点截图](evidence/navigation-density-20261031/final/rule-focus.png)。未为这两条CSS重复运行60项未变行为或整组八条交互。

受影响的navigation、rules、drafts、QuickPanel、表单提交和凭据检查合计**60/60 PASS**；原navigation用例先观察预期失败，再实现无Tabs关闭路径。未为样式新增源码字符串断言。复跑命令：

```sh
node --test projects/ai-proxy/tests/navigation.test.mjs projects/ai-proxy/tests/settings-rules-runtime.test.mjs projects/ai-proxy/tests/quick-panel-runtime.test.mjs projects/ai-proxy/tests/drafts.test.mjs projects/ai-proxy/tests/form-submit.test.mjs projects/ai-proxy/tests/settings-credentials.test.mjs
```

独立UI及实现复评均已完成，逐维达到95门槛，无剩余阻断或已知代码问题；旧100分不作为本轮达标依据。完整逐项依据保留在revision-2，最后两条CSS按已验证差异映射，由两位reviewer分别核对新指纹及焦点截图；没有重标旧证据或为补丁加分。[最终UI复核](evidence/navigation-density-20261031/final/ui-review.json)、[最终代码复核](evidence/navigation-density-20261031/final/code-review.json)。

| UI维度 | 分数 | 实现维度 | 分数 |
| --- | ---: | --- | ---: |
| 布局与密度 | 98 | 正确性 | 98 |
| 信息层级与可发现性 | 100 | 可靠性 | 98 |
| 视觉与可读性 | 100 | 安全 | 98 |
| 操作／草稿／反馈 | 100 | 可维护性 | 98 |
| 键盘与焦点 | 100 | 用户反馈 | 96 |
| 组件复用与边界 | 100 | 证据充分性 | 98 |

评分只覆盖本轮代理／规则管理、表单与导航的开发证据，不是全产品或发布认证。代码结论保持COMMENT：完整语义类型诊断未执行，单列边界，不阻塞本轮开发收尾。UI非必修建议“默认DIRECT时隐藏禁用代理字段”保留为后续取舍，本轮不扩展该行为。

本轮只完成设计开发与同源内存UI验证；**新候选原生安装、真实代理启停／流量、production、全CI和完整类型诊断为NOT_TESTED，宽度／缩放矩阵为OUT_OF_SCOPE**。并行版本、正式JSON、构建输出和现有43263服务保留，未晋升安装包、提交或推送。

## 16. 0.3.2 同源包与独立安装升级验证（2026-10-31）

本节覆盖第15.2节的正式包／安装延期。沿用已完成的业务源码及0.3.2 metadata，使用原Vite与唯一打包器生成、验证并晋升 [ai-proxy.opendesk-tool.json](ai-proxy.opendesk-tool.json)。正式文件 **916536字节**，SHA-256为 `fb0151b4ef7e135951b54416917617ac6a7a89fbb8f4bd9d376cb7b21ac3a547`；`--check-project` 返回 `PROJECT_PACKAGE_MATCH`，最终buildId为 `f747897c-3ff3-415d-848d-9962f7e5cae7`，绑定56项源码。安装后仅修正ProxyIcon文件末尾空行，重建确认正式包字节未变，原安装证据仍逐字节匹配；两次原始回执均保留。

最新CSS加上原共享设计后实测124067字符，超过原120000上限。只删除经静态／动态消费者核对证实未用的旧popup、返回及sourceIntro等选择器；共享规则保留活跃分支，独立结构比对确认其声明、scope／media和顺序未变。最终包CSS **116697/120000字符**。未调整宿主容量、权限、来源或CSP，未增加依赖；不把本次删除映射为新的设计评分。

测试使用本任务专用CFT **155.0.8059.39 headless** Profile，原 `dist/development` 只读加载，扩展ID `ccfcjegpkdlgbclopjmadlcjedelidmf`。真实SIDE_PANEL上下文已绑定；调试页确认开发服务连接，宿主revision `e3af2915b0a25431789da96191d23db393a6ca817cc46feaab336e134d3e8de4`。这是持续开发环境的实际Chromium安装证据，**不是可见macOS桌面／OS输入法或production验收**。

| 实际操作 | 结果 |
| --- | --- |
| 原导入审阅安装0.3.1，保存配置、规则并选择代理 | PASS；未应用代理 |
| 同Profile审阅“0.3.1→0.3.2／权限未变化”并确认更新 | PASS；规范安装字节与正式包完全一致，配置、规则及选择逐字段保留 |
| 新版配置编辑保存、规则优先级100→73 | PASS；原endpoint／rule身份保留，返回原规则焦点，列表scrollTop为0→0 |
| 底部取消、X、Escape各自继续编辑／确认放弃 | PASS；草稿保留／关闭正确，已保存数据不变，焦点返回原编辑入口 |
| 关闭设置时继续编辑／放弃并返回主面板 | PASS；经原navigation guard，未保存域名未写入 |
| 关闭工具并重开，进入规则页回读 | PASS；保存后的配置、选择、规则与预期完全一致 |
| 保存与选择不自动应用、沙箱隔离 | PASS；Chrome代理设置与起始读值完全一致，沙箱没有 `chrome.runtime` |

68项导航／规则／草稿／表单／凭据与包门禁通过，另6项useProxy错误与single-flight检查通过。busy及迟到revision保护是同源码组件测试证据，未伪称浏览器延迟注入测试。驱动曾持有旧沙箱会话、误用隐藏输入是否移除作等待条件，以及在外层滚动时未命中确认；均先读取实际状态，再修正定位／使用原生Tab恢复可见焦点，没有重复安装、保存或代理副作用，没有为驱动失败修改产品。

结构化原始步骤、包／源码哈希、构建回执和截图见 [本次安装证据](evidence/install-0.3.2-20261031.json)。独立浏览器已正常关闭；隔离Profile保留为本机证据，日常Chrome、系统代理和Browser dev未启停。收尾发现原43263 Preview已退出，原因未知，使用原命令恢复同一入口；未停止共享服务或覆盖Browser输出。真实代理启停／流量、认证／PAC／完整四模式、可见macOS原生UI、production、全CI及完整语义类型诊断仍为NOT_TESTED；宽度／缩放矩阵OUT_OF_SCOPE。没有推送或线上发布。


## 17. 添加入口、按钮与共享表单节奏（2026-10-31）

本轮只做设计开发及独立逐维复评，不接管并行0.3.3 metadata、正式JSON、环境适配或平台接线。先在既有43263同源内存入口运行“主面板齿轮 → 代理配置”，确认旧菜单混合订阅记录、配置备份导入、本地客户端与PAC；实测采集代理子margin 22px叠加父gap 16px，章节空隙变成38px。

- “添加代理”始终为文字主按钮，空态和已有配置复用同一入口；相邻“导入配置”为图标加可见文字，有准确title/ARIA，直接进入导入与备份。订阅记录和本地客户端分别打开其真实表单；七区中的“订阅与客户端”及主面板空态标题三语同步，不再用“其他添加方式”概括不同职责。PAC保留独立折叠管理。
- 来源表单的取消/Escape统一复用原确认和revision保护；继续编辑保留所有字段，晚到确认不能清理新草稿或其他scope。本地客户端编辑使用固定安全ID直达原记录；保存/确认放弃返回代理列表及原编辑按钮，新增仍返回来源总览。路由拒绝查询、令牌和非法ID；失效ID不会误开新增或其他实体。
- 代理、规则和PAC记录使用两行文本及行内图标操作；PAC编辑/删除与表单关闭复用现有ProxyIcon/Shared Button，危险态有准确名称，悬停保留危险色及底色。复制/刷新菜单保留易识别文字和图标，添加/保存/应用/确认继续可见文字。
- 受影响布局只归sidebar-settings.css；父gap负责节奏、子margin归零。FormField增加稳定语义类，代理名称、PAC字段及原规则字段复用；删除失去消费者的菜单CSS，消除采集代理和规则表单的叠加间距，取消编辑器页脚的独立底色。规则来源说明到首字段12px；长目标在现有编辑/删除获得焦点或悬停时展开完整第二行，Escape收起，动作固定在行顶避免指针目标移动。未增加依赖、Tokens、组件体系或!important。

| 最终同源Chromium测量 | 结果 |
| --- | --- |
| 配置页各章节实际距离／子margin | 16px／0；采集代理此前38px已消除 |
| 代理编辑／规则编辑／PAC操作区 | 16px；分组12px、标签到字段8px |
| 代理及规则两行内容间隔／同行操作 | 4px／8px |
| 可见图标按钮 | 34×34px，title/ARIA完整；键盘focus-visible有实线描边 |
| CSS静态编译＋原共享视觉提取 | 115603/120000字符，未调整容量 |
| 三语词条 | 各1010，同key集合；本轮删除旧菜单词条、空态语义key同步重命名，另2key由并行核心owner新增 |

最终冻结候选为[可交互同源预览](http://127.0.0.1:43263/projects/ai-proxy/.opendesk-preview/source-7460fe96-edde-49ed-acf0-4b3922fdfa3c/preview.html)，HTML SHA-256 `68ab25a50f58a6953988e4c089d9633f8e7b189cfbfb1593ea64a0e26a68b277`。冻结时65项源码／共享运行时输入逐项校验无漂移；复评等待期间核心owner的service/environment/managed-config/Status及三语增量保留并单列来源差异，不归本轮UI改动，见[source-check.json](evidence/configuration-actions-20261031/source-check.json)。原serve进程保持运行；本轮只创建不可变预览，不覆盖Browser watcher或正式包。

[交互与computed styles](evidence/configuration-actions-20261031/interactions.json)记录15组真实内存UI操作：各添加入口、来源表单Cancel/Escape保留或放弃、本地记录编辑/保存及返回焦点、代理保存不应用、非法端口、取消/X/Escape继续编辑或放弃、规则身份/保存/删除/焦点、长目标键盘完整展开和Escape收起、PAC图标回填/替换草稿/删除取消与确认/保存及独立草稿、危险hover、设置返回、保存并继续添加的清空/地址焦点/表单内Tab顺序、三语和空态。PAC展开后额外测量34px按钮和文字/操作同行，未以折叠时不可见的按钮代替。无页面错误、无外部请求，iframe仍为allow-scripts。空态通过同一冻结HTML外部场景控件真实change，断言记录数为0；未使用不能初始化iframe的URL参数。测量只检查可见图标，先进入键盘模态；隐藏dialog的0尺寸不当作产品失败。

[定向Node日志](evidence/configuration-actions-20261031/node-tests.txt)72/72：导航、规则、草稿/迟到revision、表单submit、认证拒绝、QuickPanel以及新增来源关闭、safe local ID、精确编辑身份与忙碌/迟到确认保护。新来源回归已先观察旧实现失败，再实现修复；协调后续UI owner后，由本轮单一writer集成saveAnother成功分支的一行地址框聚焦及其3项新增测试，实际handler已观察7/8 RED到8/8 GREEN，失败/迟到revision/空ref不抢焦点；最终行为和对应浏览器交互已重新执行。编译由现有同源预览入口及CSS静态编译完成，没有执行Vite正式包构建或晋升。本轮复跑命令：

```sh
node --test projects/ai-proxy/tests/navigation.test.mjs projects/ai-proxy/tests/sources-editor-runtime.test.mjs projects/ai-proxy/tests/settings-rules-runtime.test.mjs projects/ai-proxy/tests/form-submit.test.mjs projects/ai-proxy/tests/settings-credentials.test.mjs projects/ai-proxy/tests/drafts.test.mjs projects/ai-proxy/tests/quick-panel-runtime.test.mjs
```

截图：[代理配置](evidence/configuration-actions-20261031/profiles.png)、[添加表单](evidence/configuration-actions-20261031/add-proxy.png)、[规则编辑](evidence/configuration-actions-20261031/rule-editor.png)、[PAC](evidence/configuration-actions-20261031/pac.png)、[长规则键盘完整详情](evidence/configuration-actions-20261031/long-rule-keyboard.png)、[空态](evidence/configuration-actions-20261031/empty-profiles.png)、[英文](evidence/configuration-actions-20261031/profiles-en.png)、[导入键盘焦点](evidence/configuration-actions-20261031/import-focus.png)、[连续添加焦点](evidence/configuration-actions-20261031/save-another-focus.png)。

首轮独立评审未达标，UI最低88、实现最低94，原报告保留为[UI首评](evidence/configuration-actions-20261031/ui-review-pass-1.json)和[实现首评](evidence/configuration-actions-20261031/code-review-pass-1.json)。已按实际发现修复来源草稿丢失、本地编辑上下文、导入可发现性、规则间距及完整详情，并补PAC交互证据。长目标展开最初导致按钮移动，[失败取证](evidence/configuration-actions-20261031/interaction-failure-focus-reflow.json)保留；最终直接固定动作布局，完整同候选检查通过。连续添加Tab最初错误断言为地址后直接到端口；实际应先经过快捷地址和协议，已只修驱动并[保留失败记录](evidence/configuration-actions-20261031/interaction-failure-driver-tab-order.json)，未为断言更改产品顺序。最新逐维独立复评写入各自review JSON，旧分数不自动覆盖新候选。

最终[独立UI复评](evidence/configuration-actions-20261031/ui-review.json)和[独立实现复评](evidence/configuration-actions-20261031/code-review.json)均绑定唯一746候选及上述SHA，逐维≥95且无当前范围阻断。UI评审实际复核连续添加及8/8定向测试；代码评审另独立执行45/45定向测试。

| UI维度 | 分数 | 实现维度 | 分数 |
| --- | ---: | --- | ---: |
| 布局与密度 | 98 | 正确性 | 98 |
| 信息层级与可发现性 | 97 | 可靠性 | 97 |
| 视觉与可读性 | 96 | 安全 | 98 |
| 操作／草稿／反馈 | 97 | 可维护性 | 96 |
| 键盘与焦点 | 96 | 用户反馈 | 98 |
| 组件复用与边界 | 98 | 证据充分性 | 96 |

中间539候选的[UI补充复评](evidence/configuration-actions-20261031/ui-review-pass-2.json)为93/91（操作/键盘），明确阻断连续添加焦点；没有将旧评分改成最终PASS。集成后由独立评审确认UI-08关闭，UI-06/07继续按真实证据扣分。

独立代码复评已关闭危险hover、PAC取证和连续添加焦点问题。保留的低优先级建议：失效本地实体链接增加可见原因说明；删除最后一条PAC后主动聚焦存活字段；主机占位文字对比度约4.1:1，尚不满足4.5:1。它们不阻断已测正常操作，不写成全产品零已知问题；不据此恢复正式验收。

后续UI owner的同一746候选独立CFT154补充验证见[final字段](evidence/navigation-followup-20261031/interactions.json)：连续添加自动回Host、可见3px环、Tab经快捷项留在表单、直接键盘录入第二条并正常保存，两条配置均保留且未应用。顶层URL和baseline是其历史输入，只有final.url/manifest对应本轮746，不混用为当前来源。该owner已释放Settings/tests/README/DESIGN并明确不再重复写入。

本轮未安装、未提交/推送、未更新版本或正式JSON；真实代理启停／流量、production、全CI、完整语义类型诊断、IME为NOT_TESTED，物理宽度×缩放专项OUT_OF_SCOPE。第16节0.3.2历史升级事实继续有效，但不提升为本设计已安装。


## 18. 0.3.5 跟随系统、运行中切换与重开状态（2026-10-31）

本轮从已有真实入口复现0.3.3“跟随系统→启用”被拒绝，以及0.3.4运行中“指定代理→直连→应用选择”被旧Enable独占保护拒绝。修复复用原服务、公开SDK和可信审阅，不新增代理后台、任意PAC或系统覆盖接口。配置、规则和选择的保存仍不应用代理。

| 用户操作 | 当前结果 |
| --- | --- |
| 跟随系统→启用 | 已有system时只确认回读；持有自有线路时先按原STOP释放，再确认system。状态为“正在跟随系统（未接管代理）”；其他原生模式或未知结果明确拒绝成功。 |
| 本地HTTP运行→保存直连→关闭重开 | 本地127.0.0.1:7897仍显示“已应用”，直连显示“待应用”，浏览器设置仍为指定代理；不再丢失实际线路快照。 |
| 运行中点击应用选择 | 先校验新路由，再分别审阅停止旧线路、启用新线路；0.3.5在原生CFT实际切换成功。取消、未知STOP、未完成存储收尾、并行配置变化均不能自动重放或跨越状态保护。 |
| 切换后的直连流量 | ip111.cn国内出口为成都61.157.71.204；本轮直连的另外两项未完成，不记全站流量PASS。 |
| 最终应用跟随系统 | 只审阅停止自有设置，回读control=controllable_by_this_extension、Chrome模式system；刷新ip111.cn后国内、国外、谷歌三项均为东京43.167.193.251。已释放原生UI占用，保留浏览器和watcher。 |

沙箱无法直接读取Chrome代理设置，原状态接口也缺少重开所需的已确认线路。最小通用SDK修复在原getStatus增加可选只读browserMode/activeConfig；只有本安装精确PAC/Journal、权限和控制权均核实时返回声明式线路，其他安装/冲突/unknown不返回配置。UI适配器仅与现有用户配置精确匹配，不用保存意图假造运行事实。原写权限、全局锁、精确审阅、撤权和STOP归属保持原合同。Chrome的clear可能暴露其他底层设置，不能等同于显式system；官方依据、最小范围和独立复审见[本轮证据](evidence/follow-system-core-0.3.5-20261031.json)。

正式包0.3.5：923085字节，SHA-256 `db0ba7e9d80af0d37b326b22e9db539df0ac7e5891fe851a8d0cce0d7781a582`。原Vite编译→原打包器候选校验→同打包器promote-from→check-project均通过；权限仍为storage.local/currentPage.read/browser.proxy.managed。保留的可见macOS CFT155通过原导入审阅从0.3.4原位更新到0.3.5，配置保留。Browser继续使用已连接serve的dist/development；并行源码触发过安全重载，重开后独立确认直连成功，未复制/重装Browser或新增输出writer。

最终服务/环境定向检查99/99通过，新增回归均先见失败再修复；独立代码复审发现的停止收尾后二次状态未知缺口已修复并独立复核。此前组合检查146通过、4失败；4项属于AI VIP Share历史development固定包pin与当前重打包SHA不一致（4a96…与7fc4…），不属于本工具公开审阅路径，记录延期且未更新其pin。接口矩阵/生成签名与当前代理输出Schema定向同源核对通过。未跑全CI、完整语义类型诊断、production、IME、压力或缩放矩阵；未重评分，认证/任意PAC/订阅联网仍未接入。

本轮未提交或推送；main上的其他owner提交和未提交改动均保留。src/ui/sidebar-tools.js与docs/api/browser-sdk.zh-CN.md本轮写入已结束，并在协调消息中释放给后续Cookie gate owner；不重复接管。第17节UI owner源码已结束后才编译，保留其源码、焦点修复和独立证据。

## 19. “只选直连仍是日本”的实际操作复核（2026-10-31）

用户确认操作发生在测试浏览器，只有选择直连、没有点启用。本轮在同一保留CFT155、已安装0.3.5中重新执行，结论是**选择只保存配置；启用／应用选择及可信确认完成后才切换线路**，未复现直连绕不过系统代理的缺陷。

| 本轮真实操作 | 回读与新请求结果 |
| --- | --- |
| 只选直连→关闭工具→重开→带新查询参数访问ip111 | “直连尚未启用”、浏览器设置为跟随系统、控制权尚未接管、技术模式system；国内／国外／谷歌三项仍为东京43.167.193.251。 |
| 明确启用直连→允许本次操作 | “浏览器已应用当前选择”、AI Proxy正在控制、已确认线路direct。此前同轮新页面的国内／国外两项均为成都61.157.71.204；最后另用带新参数的us.ip111.cn/ip.php独立回显再次确认成都。 |
| 直连运行时只选跟随系统 | 显示“待应用”，技术详情明确浏览器仍采用上次确认的直连；选择不会自动释放线路。 |
| 应用跟随系统→批准原STOP | 只释放当前安装自有线路，回读system、controllable_by_this_extension、“正在跟随系统（未接管代理）”；新请求三项均为东京。 |

操作时看状态区：未管理时选直连后点击**启用**，已有线路且显示待应用时点击**应用选择**，再完成原可信审阅。看到“浏览器已应用当前选择／Chrome已使用直连”后，刷新网站或发起新请求检查出口。不能把蓝色选中按钮、已保存选择或未刷新的IP文字当成应用成功；“暂停”会释放自有设置，可能重新出现系统代理出口。

最终保留**已应用直连**和成都独立回显页，原系统HTTP／HTTPS／SOCKS设置仍为127.0.0.1:7897，浏览器、其他标签页和watcher均保留，原生UI锁已释放。本轮没有业务／平台源码变更、构建、重新安装、提交或推送；唯一正式包仍为第18节0.3.5和原SHA。当前安装版本由真实工具标题回读，本轮未独立展开安装字节摘要。

Browser实际加载dist/development，ID为ccfcjegpkdlgbclopjmadlcjedelidmf；调试页显示serve已连接，构建revision为311299080ee88a5b063d6bf101048e2dc2f0bd4379c1d5e7dda68efbd5f68424。直连技术模式是工具依据原SDK已验证activeConfig呈现的声明式线路，本轮没有另读原生ProxyConfig；不以PAC必须字面为direct作判断。

原生占用交接前窗口曾在只读期间变化，从直连审阅变成已直连、随后出现STOP审阅；未把该变化归因于单击选择。取得用户明确临时独占后，原待确认STOP已消失并显示通用失败，未重放它；重开只读确认直连仍有效。后续由本轮明确发起的操作与新请求才作为上述复现证据。两次旧AX索引输入被驱动拒绝，没有据此修改产品；最后根页面的新导航未完成，停止该页面加载后改用独立回显请求完成核对。

边界：本轮直连的谷歌测试iframe显示加载错误，最后根页面导航未完成，均不记全站可达PASS；只确认实际返回的国内／国外出口及最终独立回显。没有新增代码，因此不重复历史99项或全CI；原4项AI VIP Share development包pin失败继续延期，未放宽来源锁。production、认证／任意PAC／订阅联网、完整矩阵与评分仍未执行。

原始AX／截图、请求URL、来源与失败分类见[本轮结果](evidence/selection-vs-apply-20261031/result.json)；核心截图：[只选直连仍为系统／东京](evidence/selection-vs-apply-20261031/09-direct-selected-system-still-active.jpg)、[跟随系统／东京](evidence/selection-vs-apply-20261031/08-follow-system-new-request.jpg)、[直连／最终成都](evidence/selection-vs-apply-20261031/11-final-direct-echo.jpg)。这些是原生UI观察，未伪称CDP网络trace或完整设备VPN证明。

## 20. 单应用、多展示界面与 PC 管理导航（2026-11-09，已完成核心验收）

- **已有成果直接复用**：固定安装的 AI Proxy `0.3.8`、`App.jsx → QuickPanel.tsx / Settings.tsx → environment.ts → service.ts`、七栏目、四种连接方式、受管代理请求、`storage.get/set` 的 ETag/`ifMatch`、候选预览 `preview/preview.html`。本阶段没有建立第二套代理数据或代理应用权限。
- **通用导航路径**：真正的 Side Panel 点击 `QuickPanel` 设置/订阅/诊断等轻量入口时，通过 `getEnvironment().openOwnPage({view:'settings',section})` 向 Host 请求打开**当前 AI Proxy 已安装工具**的 `sidepanel.html` 标签页。旧 Host 不提供该入口时保留原内部 `#/...` 路由。编辑子页、PAC/轮换等子路径继续使用原内部导航，不发明新路由协议。
- **PC 初始化**：框架仅转交有界的 `initialPage`；AI Proxy 应用自行核对 `OPTIONS_SECTIONS`，并由当前 `createNavigation` 初始化对应栏目。新的 `surface='page'` 仍只选择已有 `Settings` / `management.css` 桌面布局，不构成权限。
- **视觉修正**：`styles/management.css` 的全页管理容器参照 R16 的单管理框、独立侧栏导航、轻背景与窄屏横向栏目；所有表单、业务操作和实时反馈继续归原 React 组件所有。R18/R16 单文件是视觉参照，不是要安装到扩展的业务 Mock。
- **严格分离状态**：创建标签页回执、配置保存 + 读回、代理选择、代理实际应用、真实网络连接是至少五个独立事实。当前实现不会因为点击 PC 入口而申请代理控制权，也不会在写入未知后自动重试。并行 Side Panel/PC 写入仍使用原存储比较交换，不共享未保存草稿。
- **当前证据**：本机 Codex 已执行源码检查、项目／公共定向 Node、Vite 与独立 Browser 静态构建；真实 Chromium156 Side Panel、PC、原位升级、保存回读、选择不应用、原可信审阅、受控本地流量及释放均有回执。HTML Demo、原 Vue 示例和可信／沙箱 React 分别记证；具体 Commit／Build／包身份、故障覆盖和未测试边界见本轮验收记录。日常开发仍沿用原 watcher 和「开发 → 本地项目 → 在侧栏调试」，不将验收快照替换日常安装。

框架接口合同与可操作的双界面 HTML/JS 示例见 `docs/api/sidebar-tools.zh-CN.md`、`examples/sidebar-tools/header-actions-demo/`。
