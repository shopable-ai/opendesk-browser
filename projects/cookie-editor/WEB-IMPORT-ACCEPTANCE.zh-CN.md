# Cookie Editor 网页接入验收

[当前手测入口与关键 UI 条件](QUICKSTART.zh-CN.md#网页-cookie-导入手测) · [网页接入指南](WEB-IMPORT.zh-CN.md)

## 开发验收记录：原网页结果提示（2026-12-16）

该次验收复用 EGO Default「您的 ego」及本目标 TaskSpace，同一标签页 `http://127.0.0.1:8765/`；原夹具为 `artifacts/cookie-editor-site-preferences/manual-overwrite-ego/index.html` 的真实 v1 按钮。只用其两条合成记录：已有项 `before`，新项初始不存在；成功应核实写入 1 条、跳过 1 条，最后读回 `before / added`。保留共享 `dist/development`、原扩展身份、Native 配对及现有服务。

| 场景 | 实际操作与通过条件 | 本轮证据 |
| --- | --- | --- |
| 默认确认及取消 | 免确认关闭，重置后真实点击网页按钮；侧栏待确认、零写入；取消后仍 `before / 不存在`，网页没有成功提示 | PASS：[待确认](../../artifacts/cookie-editor-page-import/feedback-20261216/current-pending.json)、[取消及原生读回](../../artifacts/cookie-editor-page-import/feedback-20261216/current-cancelled.json) |
| 默认确认后成功 | 从网页重新发起并真实确认；原网页显示核实 1、跳过 1，侧栏回执和原生读回一致 | PASS：[结果及原生观察](../../artifacts/cookie-editor-page-import/feedback-20261216/current-confirmed.json)、[页面截图](../../artifacts/cookie-editor-page-import/feedback-20261216/current-confirmed.png) |
| 显式免再次确认 | 当前精确 Origin 具备写权并显式开启；重置后网页一次点击，没有第二次确认；原网页成功提示与 `before / added` 同时可见 | PASS：[单次真实点击和原生读回](../../artifacts/cookie-editor-page-import/feedback-20261216/current-one-click.json)、[截图](../../artifacts/cookie-editor-page-import/feedback-20261216/current-one-click.png)、[连续实际页面采帧短片](../../artifacts/cookie-editor-page-import/feedback-20261216/current-one-click.mp4) |
| 失败与恢复 | 至少一个真实相关失败，无成功、旧记录不变、能看出处理方向；恢复后由网页新点击成功 | PASS：[跨主机混合批次拒绝](../../artifacts/cookie-editor-page-import/feedback-20261216/current-validation-failed.json)、[修正后新点击恢复](../../artifacts/cookie-editor-page-import/feedback-20261216/current-recovered.json) |
| 原文档与非敏感回执 | 结果只返回领取它的可信侧栏绑定的原 tab/document/URL；导航后不显示旧结果；只传固定状态和计数，无 Cookie 值和新网页特权 | EGO 同文档导航与新文档不保留旧提示 PASS；伪造消息、另一个侧栏实例、定向文档、重启、超时与竞争边界由 66 项定向测试覆盖，未扩展为原生双窗矩阵 |

交付实际加载目录、ID、Browser／Cookie Editor 版本、writer、原始结果与关键截图；无法从截图证明一次点击时补短录屏。缺候选加载、原生侧栏或读回任一能力时，对应整项保持 `NOT_TESTED`。

本轮实际身份为 EGO `0.6.5.30`、Default「您的 ego」，原开发扩展 `ccfcjegpkdlgbclopjmadlcjedelidmf` / `2.0.12` / `/Users/shopme/Documents/workspace/opendesk-browser/dist/development`，已安装 Cookie Editor `2.0.96`。独立候选曾构建并加载，后因并行任务已更新原扩展，用户明确选择移除本任务候选并使用当前开发版验收，故最终通过项归属于原扩展。11 处运行包 sourcemap 中的相关源码与当前源码逐字节一致。共享 writer PID72207 与服务 PID56009 保持运行。本轮结束恢复当前 Origin 免确认关闭，仅清理任务合成记录。[完整证据与限制](../../artifacts/cookie-editor-page-import/feedback-20261216/evidence-index.zh-CN.md)

下文 B01–B15 是范围更广、采用三条记录及双窗／撤权等条件的历史矩阵，保留其未测状态；本轮两条合成记录的通过项不自动提升该矩阵。

## 已批准方案 B：目标与关键 UI 测试条件（2026-12-16）

用户已批准[交互规格中的方案 B](WEB-IMPORT-INTERACTION.zh-CN.md)：可信右上角设置「从此网站导入时免再次确认」**默认关闭，按精确 Origin 显式开启**。本节是当前实现目标；后文旧 v1 矩阵作为默认关闭分支的回归基线及历史开放项保留，不代表方案 B 已通过。A 和全局默认开启不实施。

**完成目标。** 默认路径仍可预览、确认或取消；明确开启后，未来一次真实网页点击即可导入，侧栏显示进度与原生核实结果；关闭恢复确认。首次安装、启用和授权均不续跑旧请求。设置与凭据绑定当前安装和有效写权；保持同源最小权限、原窗口／活动标签／文档／URL／焦点、一次性领取与精确审批、冲突跳过、逐条核实、受控停止及未知结果不重放。

**测试环境。** 仅使用已运行 Ego lite，先运行 `ego-browser skill`，在默认开发 Profile（`Default`／「您的 ego」／`isDefault: true`）显式创建受管 TaskSpace，一个目标复用一个空间。API 数组顺序不代表用户界面第一位，不选择生产验收 Profile。仅用本机合成数据及本任务资源，保留现有 Profile 的 Cookie、扩展、配置、服务、用户页面及 watcher；结束只释放任务空间和自身合成数据。禁止启动 CFT、独立 Ego、前台窗口或下文历史驱动。不覆盖 `dist/development`，不修改应用市场。

**观测要求。** 每项记录前置写权／开关状态、实际 Profile 与扩展身份、来源 Origin、真实输入、窗口／标签／文档、预期与实际 UI、精确原生 Cookie 前后快照及提交次数。标准样本为一条新建、两条已有冲突（含一条 HttpOnly），名称加本轮唯一前缀；期望回执为「已核实写入 1 条，跳过已有 2 条」。不清理 Profile 或全站状态。缺少真实输入、侧栏控件或原生读回能力时，只记录已观察到的部分，整项保持 `NOT_TESTED`，不使用脚本点击冒充正向 UI 输入。

| 关键场景 | 用户操作及 UI 条件 | 写入与恢复通过条件 | 当前状态 |
| --- | --- | --- | --- |
| B01 默认关闭 | 首次打开当前 Origin 设置，开关关闭；网页真实发起后显示来源、条数及确认，默认焦点为取消 | 预览期零写入；真实确认后才提交，取消／Escape 零写入 | NOT_TESTED |
| B02 显式开启 | 在右上角可信设置通过鼠标／键盘开启，显示精确 Origin 和点击即写说明；开启动作本身不执行草稿 | 返回网页新发起一次，侧栏不再等待第二次确认；标准样本核实 1、跳过 2 | NOT_TESTED |
| B03 Origin 隔离 | A 开启后查看 B；分别覆盖不同 host、端口，以及合规 HTTPS 下不同 scheme | B 仍关闭并需确认；Cookie 按主机跨端口共享的提示可见，不把状态隔离误当 Cookie 隔离 | NOT_TESTED |
| B04 关闭恢复 | 关闭开关，看到恢复确认反馈，再从网页发起；在免确认请求派发前关闭也须单独验证 | 新请求恢复确认，旧未派发凭据不可使用；开启也不会自动提交旧草稿 | NOT_TESTED |
| B05 首次授权／恢复 | 未安装、停用、缺写权分别看到对应引导；授权取消、拒绝及成功分别运行 | 处理期间零写入；完成后须回网页重新发起，免确认不因重新授权／启用自动恢复 | NOT_TESTED |
| B06 受控取消／停止 | 关闭路径按取消／Escape；免确认路径在受控派发前取消及多行执行中「停止后续写入」 | 前者零写入；后者不派发剩余项，已提交项继续核实，界面不声称回滚 | NOT_TESTED |
| B07 草稿／忙碌 | 保留未保存草稿、在办确认或列表加载时发起；设置写入期间防重复 | 原草稿与焦点保留；提示先处理，不自动导入；处理后新发起可恢复 | NOT_TESTED |
| B08 双击／重放 | 网页快速双击、重复领取／审批、消息迟到及超时后返回 | 一次意图最多消费一次，每项最多派发一次；busy 有反馈，旧请求不能恢复或重放 | NOT_TESTED |
| B09 导航／失焦／双窗 | 同窗切标签、reload、跨文档、history／hash 往返、原窗口失焦和两个现有窗口互换；网页到同窗侧栏不应误失效 | 旧请求不可写，返回后须新发起；A 凭据不能被 B 领取或提交。缺受管双窗能力则该子项保持未测 | NOT_TESTED |
| B10 实际撤权／停用 | 在保持常用状态前提下仅对本任务可控授权做实际撤销，核对权限变化；停用及恢复分别观察 | 阻断未派发行；设置和旧凭据失效，恢复后仍默认确认；不能以换 grantEpoch 冒充 Chrome 实际撤权 | NOT_TESTED |
| B11 单条核实未知 | 受控制造某条 set 已派发但精确回读失败；观察 stopped 回执和侧栏核对入口 | 该条保留未知，后续项不写；不重发、不伪报零写入或全部成功 | NOT_TESTED |
| B12 整批回执未知 | 已提交批次的侧栏最终消息丢失／超时；重开侧栏、返回网页 | 显示「导入回执未确认」及核对入口；自动重放为 0，实际变化以原生回读为准 | NOT_TESTED |
| B13 冲突与越权 | 标准三条、已有普通／HttpOnly 冲突；混合跨主机、Store／分区或无效字段 | 已有项保留，非法批次整批拒绝；每行提交前重查，保留查重非原子的竞态说明 | NOT_TESTED |
| B14 原网页结果 | 观察关闭与开启两条路径的网页事件、地址和侧栏反馈 | 原网页显示固定状态与核实／跳过计数，无 Cookie 值或错误原文；opened 不等于成功；导航后不投旧结果 | NOT_TESTED |
| B15 兼容与可访问性 | 文件／粘贴入口分别取消及导入，保留原覆盖选择；设置可用 Tab／Space，结果可见，暗色和中文文案可读 | 文件／粘贴不受免确认设置影响；无新增公共特权入口，焦点、取消和持久错误反馈有效 | NOT_TESTED |

**验收停止条件。** 源码与定向回归完成、上表真实 UI 能力所及项有同运行身份的证据，未支持项逐项保留原因和恢复条件。所有安全边界项保持 P0，不可将缺原生读回的用例记为 PASS。该阶段不自动关闭旧双 ID、完整 P0/P1 或 ≥95/100 门槛；商店安装与发布仍延期，不为补证据改常用 Profile 或启动旧驱动。

**当期实现与证据。** 方案 B 源码、Node 定向回归、隔离候选构建，以及 Default Profile 的受管能力探测分开记录在[本轮证据索引](../../artifacts/cookie-editor-page-import/scheme-b-20261216/evidence-index.zh-CN.md)。原生撤权恢复须验证持久删除免确认策略（含清理写入失败后 Worker 重启和权限恢复，普通 Cookie 管理授权须保留）；领取前失焦再返回须拒绝旧请求，不能降级为可确认草稿。B01–B15 当前仍为原生 `NOT_TESTED`。

## A 页导入 B 站 Cookie 的开发版验收（2026-12-16）

跟做请打开 [开发版 A/B 一页手测指南](WEB-IMPORT-AB-QUICKSTART.zh-CN.md)。下面保留 GrayDove Developer 2.0.10 的操作记录、旧按钮名和原始证据。

**目标。** 网页 A 的 v1 按钮只接受 A 主机的 Cookie。B 域单条或 A+B 混合数据在任何确认模式下都应整批拒绝，侧栏显示当前主机与「本次整批未写入」。用户从 A 的可信侧栏手动导入 B 的备份时，现有 Host 同时检查 A 的 Cookie 写入授权、Chrome cookies 权限、B 的实际主机访问权和 A 的原文档身份。有效导入只在 B 写入，A 保持基线。

### 本机夹具与操作

在仓库根启动夹具。每次启动生成新的 `od_ab_` 前缀，终端输出三个地址。手测使用加载已校验独立候选的临时 Chrome for Testing Profile。

~~~sh
node projects/cookie-editor/tests/page-import-ab-fixture.mjs
~~~

| 地址 | 用途 |
| --- | --- |
| `a`，`127.0.0.1:<端口>` | 站点 A。提供网页导入按钮和四份手动导入文件。 |
| `b`，`localhost:<端口>` | 站点 B。页面显示「模拟未登录」或「模拟已登录」，以本次 HTTP 请求是否携带名称和值均匹配的 B 测试 Cookie 为准。 |
| `bOtherPort`，`localhost:<另一端口>` | 端口对照。同为 `localhost`，两个端口是不同 Origin，普通 Cookie 仍按主机与路径匹配。测试 A/B 主机隔离用 `a` 和 `b`。 |

1. 打开 A 和 B，先确认 B 显示「模拟未登录 · 未收到测试 Cookie」。回到 A，点击网页导入按钮并等侧栏给出结果，再到 B 点「刷新状态」。B 域或混合 JSON 被拒后，B 应保持未登录。
2. 按 M04 从 A 的可信侧栏手动导入 `allowed.json`。等侧栏确认写入后，再到 B 刷新。B 应显示「模拟已登录 · 已收到测试 Cookie」。A、B 的「查看测试 Cookie 请求回读」只列本轮合成名称、匹配次数和值是否匹配。
3. 单独验证端口行为时，在 B 点「同主机端口对照」，再打开 `bOtherPort` 的 `/port-check`。在一个页面点「写入对照 Cookie」，另一个页面点「刷新状态」，两处都会显示已收到。A 的请求回读应为空。最后点「清除对照 Cookie」并刷新另一页，两处恢复未收到。该按钮只操作本轮独立的对照 Cookie，B 首页的模拟登录状态只看导入样本。

开始前记录实际扩展 ID、Browser 与 Cookie Editor 版本、加载路径或产物指纹、Profile、A/B 精确 Origin、原窗口／标签／文档和授权状态。网页场景先取得 A 写权，再分别验证「从此网站导入时免再次确认」关闭和开启。手动样本使用 `hostOnly: true`、`path: '/'` 和 `secure: false`。从 A 手动导入外站域名时当前实现选择 `https://localhost/` 作为 B 写入目标，确认 Chrome 对该 HTTPS 主机确有访问权；B 的 HTTP 夹具仅用于验证浏览器请求会携带非 Secure 样本。若开发 Profile 已有广域授权且无法独立验证 B 无权限，缺权场景保持未测。

每项在输入前、确认前及结果后记录侧栏状态和 A/B 的 Cookie 前后快照。原生读回核对本轮名称、值是否匹配、域名、路径、host-only、Store 和分区，随后在 A/B 各请求一次 `/observe`。切到另一站读回前完成当前截图及侧栏回执，以免使原请求失效。保存测试摘要时只保存本轮合成记录。收尾只移除本轮创建的确切记录，释放 TaskSpace 并停止夹具。

手动跨主机用例要分别记录 Cookie Editor 的「允许管理所有网站 Cookie」授权，以及 Chrome 对 A 和 B 的实际网站访问权。B 的请求观察页走 HTTP，手动导入目标按现行实现走 `https://localhost/`，所以 B 写入检查对应 `https://localhost/*`。复测 M01 时先确认 Cookie Editor 的导入可用、A 的 Chrome 网站权限有效且 B 的 HTTPS 权限缺失。若 Chrome 只能同时授予或同时阻止两站，保留该子项未测。实际权限弹窗选「拒绝」要单独记录；权限缺失时的提交失败只覆盖缺权子项。

原生读回可在 A、B 夹具各自的 DevTools「应用 → 存储 → Cookie」中按本轮 `od_ab_` 前缀过滤，记录前后名称、域、路径和值是否匹配。这个观察入口独立于 Cookie Editor 的 B 站写权，适用于 M01 缺权和拒权。按环境支持记录 Store、`hostOnly` 和分区字段，缺失字段注明未测。前后各保存一份 `/observe` 请求结果，B 首页一行状态只作为请求证据。

### 独立候选原生复跑

受管 ego 暂未提供隔离候选加载、原生扩展侧栏操作和独立 Cookie 存储读回。本轮按扩展专项合同使用 Chrome for Testing `155.0.8059.39`。驱动自己启动双端口夹具，在全新临时 Profile 加载 unpacked 候选，通过 Chrome 可信输入操作原生 `SIDE_PANEL`。存储快照来自独立 CDP `Storage.getCookies`，M04 另用 Chrome `cookies.get` 核对 host-only 与 Store。请求快照来自各站浏览器页面的 `/observe`。驱动退出时释放夹具和临时 Profile。

~~~sh
base="$PWD/artifacts/cookie-editor-page-import/cross-site-20261216"
media=$(mktemp -d "$base/replay.XXXXXX")
OPENDESK_COOKIE_NATIVE_MATRIX=ab OPENDESK_COOKIE_NATIVE_MEDIA="$media" node projects/cookie-editor/tests/page-import-native.mjs "$base/scoped-ab-manual-source/dist/development-developer" --source-cid sha256:796c83c045b7292bd481f71ae92384bfb4f43cd5eadcdd1c99b4bc6cc2647053
~~~

从终端的 `Evidence` 路径取逐项 JSON，原生截图保存在 `$media`。运行时允许临时 Chrome 窗口短暂置前，以操作网站访问权限菜单。先让 Cookie Editor 获得管理所有网站 Cookie 的写权，再在扩展详情页切到「在特定网站上允许」。缺权分支只添加 `http://127.0.0.1`，不输入夹具端口，核对 Chrome 对 A 的主机权限有效且 B 的 HTTPS 主机未授权。仍从 A 的原生侧栏提交，记录回执和两站前后读回。最后在同一界面添加 `https://localhost`，核对恢复 B 权限后旧提交仍不执行。

### 逐项结果

| 场景 | 真实操作与存储结果 | 原生状态 |
| --- | --- | --- |
| W01 默认确认 · B 域 | 在 A 点 `foreign`，侧栏显示 `127.0.0.1` 与「本次整批未写入」，无确认面板。A/B 零新增，B 保持模拟未登录。 | PASS |
| W02 默认确认 · A+B | 在 A 点 `mixed`，同样整批拒绝，A 的同站记录也未写入。 | PASS |
| W03 免再次确认 · B 域 | 在 A 的可信设置打开免确认后点 `foreign`。侧栏显示 A 主机与整批未写入，A/B 零新增。 | PASS |
| W04 免再次确认 · A+B | 点 `mixed`，仍整批拒绝，A/B 零新增，B 保持模拟未登录。 | PASS |
| W05 同站 · 默认确认 | 点 `local-review`，出现一条 A 主机的确认。确认前零新增，真实确认后核实写入一条，只有 A 的存储和请求出现该记录。 | PASS |
| W06 同站 · 免再次确认 | 点 `local-direct`，无需二次确认，只有 A 的存储和请求新增一条。 | PASS |
| M01 手动缺权与拒权 | 从 A 的侧栏提交 `denied.json`。B 缺权时侧栏报告未导入，两站均无变化，恢复 B 权限后旧提交也未执行。候选只检查现有 B 主机权限，未弹出可点「拒绝」的原生授权弹窗。 | 缺权 PASS，弹窗拒绝 NOT_TESTED |
| M02 手动取消 | 将 `cancel.json` 粘贴到导入面板后点取消并确认「放弃内容」。A/B 前后相同，B 保持模拟未登录。 | PASS |
| M03 手动上下文失效 | 打开 `stale.json` 草稿后重载 A。文档 ID 改变，旧草稿清空。B 权限撤回又恢复后旧草稿仍不能执行，必须重开导入。A/B 前后相同。 | PASS |
| M04 手动授权后仅写 B | 在 A 原文档提交 `allowed.json`，Cookie Editor 写权、Chrome cookies 权限、A 站访问权及 B HTTPS 访问权均有效。侧栏显示「已确认导入 1 条 Cookie」。A 前后完全相同，B 只新增一条匹配的 host-only 会话 Cookie，刷新显示「模拟已登录」。 | PASS |

实测包为 GrayDove Developer `2.0.10`，内置 Cookie Editor `2.0.97`，unpacked 扩展 ID `mfgfhjmfomphanacjckaegkdfgmhiaon`。包 SHA-256 为 `2ba3ad12f6489abc9da4f24e9d5bef21ba028da5e7add941a32c1f56f2d4bfc8`，904 项构建输入无漂移。加载目录为 `scoped-ab-manual-source/dist/development-developer`，使用独立临时 Profile `codex-cft-ub03lorp`。本轮 A 为 `http://127.0.0.1:57402`，B 为 `http://localhost:57402`，同主机对照为 `http://localhost:57403`。逐项 JSON 保留实际输入、原窗口／标签／文档、前置权限和读回。临时 Profile、浏览器实例和夹具已回收。 [逐项原始报告](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/report.json) · [隔离构建证据](../../artifacts/cookie-editor-page-import/cross-site-20261216/scoped-ab-manual-build/build-development-developer.json)

- W01–W04 的 A/B 存储零新增。B 实际刷新的 HTTP 响应一直显示模拟未登录。W05 和 W06 的写入仅出现在 A。 [默认确认拒绝](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/W02-rejected.png) · [免确认拒绝](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/W04-rejected.png) · [B 模拟未登录](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/W04-B-signed-out.png) · [W05 确认前](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/W05-preview.png) · [W06 同站回执](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/W06-written.png)
- M04 原生读回为域 `localhost`、路径 `/`、Store `0`、host-only、会话、非 Secure、非 HttpOnly、未分区。B 和相同主机的另一观察端口各携带一次且值匹配，A 请求原样。 [导入回执](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/M04-terminal-receipt.png) · [B 导入前](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/M04-b-before.png) · [B 导入后](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/M04-b-after.png) · [B 请求读回](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-manual-scoped/M04-b-observe.png)

### 修复与证据

- 首个隔离候选实机复现 W03/W04 误报「网页导入已过期」。Host 现在在核对一次性来源、权限和文档后返回固定的范围或输入拒绝结果。relay 的拒绝消息不带 Cookie JSON 或写入凭据，侧栏在确认或提交前显示当前主机及整批未写入。已更新相应 relay 的审核指纹。 [首个候选身份](../../artifacts/cookie-editor-page-import/cross-site-20261216/scoped-candidate-identity.json) · [定向回归](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-fix-targeted.log) · [Host 回归](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-fix-host-final.log)
- 第二个候选实机复现 M04 已写入但回执显示「1 条结果未确认」。同一条非 Secure Cookie 可由已授权的 HTTPS 精确 URL 查询读取，Chrome 的域名和 URL 批量查询均为空。可信侧栏手动导入现在用精确 URL 补验，继续核对域名、路径、host-only、Store、分区和值。默认不覆盖时也用该 URL 检查可能被批量查询省略的同路径记录。 [修复前侧栏回执](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-readback-probe/M04-terminal-receipt.png) · [三种 Chrome 查询的原始结果](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-readback-probe/report.json) · [153 项定向回归](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-https-readback-driver-tests.log)
- M01 的缺权与后续授权通过 Chrome 扩展详情页的站点访问设置实施。测试包声明必需的 `<all_urls>`，未将 B 列为可选主机，提交也不发起 Chrome 主机权限请求。要复测真正的授权弹窗拒绝，候选须有受支持的 Chrome 主机权限请求入口。 [缺权时的侧栏回执](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-readback-probe/M01-denied-receipt.png) · [恢复 B 权限的设置截图](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-readback-probe/M01-chrome-restore-b.png)
- UI、relay、导入规划与审核指纹回归 65 项通过，安装态 Host 定向回归 42 项通过。共享侧栏测试还有一条旧批次错误码断言失败，实际为 `E_COOKIE_NOT_SUBMITTED`，预期为 `E_USER_GESTURE_REQUIRED`。本轮保留了该失败的日志。 [UI 与 relay](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-ui-relay-tests.log) · [安装态 Host](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-host-tests.log) · [共享侧栏测试](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-host-repeat.log)
- 前一轮 W06 紧接页面重载时遇到原文档检查拒绝，两站零新增。最终驱动保持 A 文档稳定，并按每次点击截取独立的可信输入和回执，W06 已通过。 [前一轮原始报告](../../artifacts/cookie-editor-page-import/cross-site-20261216/cft-ab-verified/report.json)

### 早期环境记录

- ego 开发 Profile 的 `dist/development` 运行扩展 ID 为 `ccfcjegpkdlgbclopjmadlcjedelidmf`，当时加载的 relay 缺少 v1。网页的可信点击未收到 v1 接收信号，ego 拒绝 `Network.getCookies`，受管任务未暴露原生扩展侧栏。相关任务空间已释放。 [开发运行身份](../../artifacts/cookie-editor-page-import/cross-site-20261216/ego-installed-identity.json) · [原始点击与能力探测](../../artifacts/cookie-editor-page-import/cross-site-20261216/ego-baseline.json)
- 在 ego 的端口对照里，两个 localhost 端口的 HTTP 请求都能携带同一条合成对照 Cookie。A 没有收到。清除后，三处请求读回均为空。 [端口对照请求读回](../../artifacts/cookie-editor-page-import/cross-site-20261216/ego-port-check.json)
- 交接前的并行工作树构建因 relay 内容与当时的审核指纹不符而停止。本次实跑的隔离候选从已审核快照构建，加入本轮精确修复。 [历史工作树构建日志](../../artifacts/cookie-editor-page-import/cross-site-20261216/current-candidate-developer-build.log)

## 历史 v1 验收记录（不代表方案 B）

上轮 v1 隔离候选的定向回归为 **437/437**，架构复评为 **CLEAR**，代码暂评 **94/100**。该包的双 ID 原生复跑、完整 P0 矩阵及商店安装版仍待验证。早期候选的通过、失败、媒体和 Cookie 回读均按原产物归档。[上轮 v1 候选证据](../../artifacts/cookie-editor-page-import/local-current-O0KV3V/evidence-index.zh-CN.md) · [早期候选独立评审](../../artifacts/cookie-editor-page-import/local-cUIb9K/independent-review.md)

下方历史矩阵的证据列指向当时已测用例及其候选，不能作为方案 B 原生 PASS。本轮源码与 561/561 定向回归、隔离构建及受管能力限制见本节之前的「当期实现与证据」。

### 设置目标

1. **首次使用可继续。** 从带标记的顶层网页通过鼠标或键盘发起。未安装、停用或缺写权时，侧栏给出相应的安装、启用或授权路径，网页发起期间写入为 0。完成该步骤后须再次点击网页按钮，才进入一份新确认。
2. **每次确认可核对、可取消。** 原生侧栏显示与来源页一致的 Origin 和通过校验的条数，默认焦点为「取消」。点击「取消」或按 Escape 关闭确认，前后 Cookie 快照一致。只有真实点击「确认导入」且当前权限、窗口、活动标签页、文档与地址仍匹配，才可提交该次草稿。
3. **写入范围和结果可核对。** 使用当前普通 Cookie Store 和主机专属身份。同主机、同名、同路径的已有记录保留。三条标准样本应得到侧栏回执「已核实写入 1 条，跳过已有 2 条。」并与 Chrome 原生回读一致。网页只收到接入或打开状态。
4. **中断后有明确的恢复路径。** 导航、切页、换窗、停用或撤权后，旧草稿不能写入。恢复原页或授权后，由用户重新发起。回执未知时，侧栏提示先核对 Cookie Editor 中的实际记录，自动重放次数为 0。

### 夹具、操作和证据

- 原生验收合同为下方驱动和项目固定 CFT。每轮从单独的候选包和全新临时 profile 开始，使用本机合成数据。页面发起、确认、取消、切页与换窗使用定向的 Chrome 原生输入，核对真实输入及实际焦点。程序生成点击仅用于负向用例。本轮操作采用受管 ego TaskSpace，原生合同保留为待完成证据。应用市场、现有 watcher、常用 profile 和 `dist/development` 不作为本规格的操作对象。
- 每项先读取权限起点和 Cookie 基线。标准夹具在当前普通 Store 的 `127.0.0.1` 以 `/seed` 写入两条合成记录 `od_page_import_existing` 和带 HttpOnly 的 `od_page_import_protected`。`/success` 提供一条新增 `od_page_import_success` 及这两条冲突。拒绝、取消和失效用例使用独立候选名。顺序执行时，以该项开始时的实测快照为基线。需要对照时，在另一测试主机、路径或 Store 另放合成记录。
- 每项留存用例编号和子场景、运行身份、步骤时间、授予范围及变更、页面事件、侧栏可见反馈与实际焦点。涉及窗口、标签页和文档时记录原生窗口 ID、活动 tab ID、Origin 和文档摘要。确认或终止前后用 `chrome.cookies` 回读，按主机、名称、路径、Store 和分区键比较身份，校验值、`hostOnly`、`httpOnly` 及适用的 Cookie 属性。「基线一致」表示逐项一致且无新身份。负向场景在确认输入已送达后至少连续观察 **1.2 秒**，并在失效、授权恢复或窗口返回等后续检查点再次回读。
- 原生报告记录 `checkoutHead`、`sourceCid`、`packageHash`、`driverSha256`、Chrome 版本与指纹、扩展 ID、Cookie Editor 版本与包指纹，保留实际断言、失败阶段及清理结果。对焦点、换窗、权限和未知回执补侧栏截图或录屏及对应原生状态。报告可用值匹配布尔值或摘要，避免在证据中保留非合成 Cookie、完整载荷或可重用令牌。

### P0 / P1 用例矩阵

下表的 **N01–N16** 对应两份完整原生报告的 `cases` 顺序。**历史原生**指取证包已实测的断言，**模拟**指归档定向测试的组件或替身断言，**待测**指缺少该子场景的原生证据。每项都须在同一当期候选上复核。

| 用例 / 优先级 | 夹具与权限起点 | 真实入口、可见反馈与焦点 | Chrome 原生回读通过条件 | 取证与当前状态 |
| --- | --- | --- | --- | --- |
| P0-01 冷启动、运行时发现与两个 ID | 复制同一已校验包到两个加载路径，各用新 profile 取得不同自动 ID。使用相同带标记顶层夹具，Cookie Editor 已启用并通过原 UI 取得写权；发起窗口侧栏关闭 | 网页监听应答并派发发现事件，收到唯一协议值；真实点击 `/success`，来源窗口打开原生侧栏并显示 Origin、3 条和「取消」焦点 | 点击前和预览时基线一致 | N01、N04、N06 在两个 ID 下历史原生通过。保留夹具文件摘要、不同 ID、相同包指纹和 `SIDE_PANEL` 绑定；冷启焦点单独断言待测 |
| P0-02 缺写权、授权及重新发起 | Cookie Editor 已安装启用，无授予记录，或仅有读权。分别覆盖当前站点写权与已有全站写权的成功分支 | 真实点击 `/no-grant`，侧栏显示原有授权入口或缺权提示，焦点可进入授权控件，无导入确认。用原 Cookie Editor UI 授权，等待稳定后仍无确认；回网页再点，显示本次预览 | 首次点击、完成授权和重新发起到预览时均保持基线；成功提交按 P0-04 判定 | N03–N06 历史原生覆盖预装缺权、原 UI 授权及新发起。记录应用授予、Chrome 权限、焦点和每次用户动作；只读、当前站点/全站分别验收、授权后静置待测 |
| P0-03 键盘与明确取消 | 已授本机主机写权，`/cancel` 使用独立候选名 | Tab 到网页按钮，Enter 打开；焦点实测为侧栏「取消」。独立运行两次，分别按 Escape、真实点击「取消」。确认关闭，焦点回到有效控件，重新发起能看到新确认 | 预览、取消和重开预览均保持基线，旧请求无写入 | N09 历史原生覆盖 Tab、Enter、默认焦点和 Escape；鼠标取消、关闭后焦点及新确认待测。记录焦点轨迹与取消方式 |
| P0-04 确认、写入与冲突 | 已授写权，`/success` 有一条新增及两条冲突；普通和 HttpOnly 冲突均预置 | 真实打开，预览显示 Origin、3 条、主机范围和跳过说明；确认前先断言零写入，再真实点击「确认导入」一次。预览关闭，侧栏显示「已核实写入 1 条，跳过已有 2 条。」 | 新增精确一条主机专属、未分区记录；两条冲突值及 HttpOnly 标志保留；对照身份无变化 | N06–N07 历史原生覆盖预览、提交及三条回读。用 Chrome 原生身份和属性 diff 补 Store/对照项及完整可见文案证据 |
| P0-05 网页状态与侧栏回执 | 已授写权，夹具记录发现及状态事件；Cookie 值使用可检索的合成哨兵 | 真实点击并确认；网页收到 `opened` 时只提示「请在 OpenDesk 侧栏查看」。审阅和关闭前后抓取页面事件、可见确认、侧栏/页面 URL 和 session 导航记录。Origin、条数和最终回执在侧栏，网页事件无回执或值，确认、URL 与导航记录均无合成值 | `opened` 时基线一致；真实确认后才出现 P0-04 的差异 | N06–N08 历史原生覆盖真实开窗、`opened` 和侧栏核实回执；relay/plan 模拟覆盖导航记录最小化；全程事件、确认与 URL 哨兵检查待联合实测 |
| P0-06 无效入口 | 已授写权，从侧栏关闭起步。带标记顶层的脚本点击、带标记 iframe 内按钮、去掉标记但保留按钮和 JSON 的顶层页分别运行 | 脚本点击验证 `isTrusted=false`；后两支用真实点击。无预览或焦点转移，网页无 `opened`；未标记页的发现无应答 | 三支均基线一致 | N02、N12 历史原生覆盖脚本及 iframe；无标记有 relay 模拟，原生待测。记录输入信任位、发现事件及原生侧栏上下文 |
| P0-07 无效数据、越权和整批拒绝 | 已授写权。分别使用坏 JSON、错主机/越权字段与合法同批项、重复身份、过期、分区/指定 Store、21 条或 8 KiB 加 1 字节。加 1 条、20 条、恰 8 KiB 的合规边界样本 | 从顶层按钮真实发起。非法样本在可检测层显示网页 `invalid` 或侧栏校验提示，无导入确认。合规边界显示正确条数，取消结束 | 非法样本连同合法同批项写入均为 0；合规样本预览及取消前后基线一致 | N10–N11 历史原生覆盖坏 JSON 和跨域整批拒绝；plan/relay 模拟覆盖部分字段和字节边界。其余逐样本原生待测 |
| P0-08 同窗切页和导航 | 已授写权，`/stale` 确认已打开。保留备用标签页 | 分别真实切到另一标签页再返回、点击跨文档链接、点击 hash 链接。用同页导航夹具补地址往返。旧确认撤下或失去提交能力，焦点不落入已失效确认；回到原页重新发起才可见新确认 | 各分支功能终止及返回后基线一致，旧候选名不存在 | N13–N15 历史原生覆盖跨文档、hash、同文档地址往返；真实切标签及返回恢复待测，relay 仅模拟。保留活动 tab、文档 ID 摘要和 URL 变化 |
| P0-09 两个真实窗口交换焦点 | 同一临时 profile 的两个普通 Chrome 窗口 A/B，合成页使用不同 Origin、条数和候选名。两个站点均已授写权，各打开自己的原生侧栏 | A 打开预览后真实切到 B，记录 Chrome 当前聚焦窗口；B 不可提交或领取 A 的草稿。B 真实发起只显示 B 的 Origin/条数；切回 A 并重新发起才可提交 A 的新草稿。交换 A/B 顺序复测 | 焦点交换前后旧草稿无写入；最后选定窗口新确认仅新增其预期项，另一窗口候选名不存在 | N06 的新窗口冷启动和 relay 的模拟隔离均有证据。带待确认草稿的真实双窗焦点交换及反向场景待测；记录 source/panel/聚焦窗口与 tab |
| P0-10 实际撤销 Chrome 权限 | 在临时 profile 通过原 UI 取得写权，保留已打开预览。每支记录 `chrome.permissions.contains` 的准确请求和 Cookie 基线 | 经 Chrome 支持的权限操作实际移除当前站点访问或 Cookie 权限，观察从有到无和权限移除事件；旧确认撤销或拒绝提交，侧栏给出重新授权路径。恢复权后仍须从网页重新发起 | 撤权期间与恢复后到新预览时基线一致；旧草稿无写入 | N16 只替换持久化授权版本并保留能力，首跑前置预览超时，两次复跑均通过。Chrome 实际撤权待测；撤权后的回读用临时 profile 的只读原生观察通道 |
| P0-11 未知回执与恢复 | 已授写权，至少两条全新合成项。用受控失败夹具分开制造单条写入后无法核实，以及批次提交后侧栏未收到回执 | 通过原生侧栏真实确认；逐项核实失败后显示停止和核对提示，批次回执丢失时显示「导入回执未确认」并引导到 Cookie Editor 实际记录。等待超时、关开侧栏及返回网页，均无自动重发；人工核实后以更新夹具重新发起 | 单条结果未知时后续项无写入；回执丢失时保留实际提交结果，实际变化以原生回读为准，重开前后新增提交计数为 0 | 网页原生两跑只覆盖成功回执；定向测试有导入 intent、未知结果和重试保护的模拟证据。两个原生故障场景和恢复待测；记录提交数、故障时点、回读和用户可见状态 |
| P1-01 已打开侧栏与在办草稿 | 已授写权，侧栏已打开。分别覆盖列表刷新、其他未保存草稿和待处理确认 | 真实导航到新夹具后点击，列表刷新完成后同一原生侧栏显示新确认，初始焦点为取消。存在草稿或在办确认时给出先处理提示，焦点和草稿可继续使用；处理后再点可打开新确认 | 两种路径在确认前均保持基线，既有草稿无自动写入 | N08 历史原生覆盖已打开侧栏、导航刷新后显示新确认；在办草稿、焦点和恢复待测 |
| P1-02 未安装、停用与恢复 | 分别从未安装、已安装但停用、已启用且有待确认预览开始 | 前两支真实点击网页按钮后看到安装或启用引导。第三支用原 UI 停用，旧确认失效。通过「扩展」安装或启用，需要时走 P0-02，再从网页重新发起 | 安装、停用、启用及新预览期间基线一致 | N03–N04 有手动安装分支，归档运行实际为 `preinstalled`；手动安装和停用恢复原生待测 |
| P1-03 过期、忙碌与再次发起 | 已授写权；使用当前请求未领取、侧栏暂忙或列表刷新中发生失效的夹具 | 真实发起后用夹具控制领取时点，超过 30 秒后旧候选不能领取；在原请求仍占用时再次点，观察 `busy` 或侧栏先处理提示。原请求结束后重新点击可恢复，列表等待分支记录从失效到可重试的时间并核对 10 秒等待上限 | 延迟期间、过期后及再次预览均保持基线 | relay 模拟覆盖过期和并行占用；独立评审记录等待风险，完整原生恢复链待测 |
| P1-04 文件与粘贴入口回归 | 已授写权。使用各自独立的合成 JSON 输入和同身份冲突；文件经实际文件选取，粘贴经受控的定向输入 | 从 Cookie Editor 原有入口发起，两种入口分别覆盖取消和真实确认；焦点留在对应导入框，侧栏显示各自结果。验证默认「覆盖已有 Cookie」和关闭覆盖后的保留行为 | 选取、粘贴及取消零写入；确认后新增及冲突记录符合各自覆盖选择，网页导入候选名无变化 | Hook 定向回归 348/348，其中有文件、粘贴、取消、确认及未知结果的组件/模拟测试；同候选原生 UI 回归待测 |

### 通过门槛与独立评分

- **本地完成条件。** 对同一已校验候选包，用不同自动分配的 ID 完成两轮现有原生驱动，每轮 **16/16 PASS**、`complete=true`、候选包前后指纹一致、profile 清理通过。补齐矩阵的 P0 原生证据，**P0 失败、跳过或待测均为 0**。P1 逐项留存结果，未通过或待测的场景保持开放。沿用定向 Hook 回归的完整选集，基准为 **348/348**，记录新增测试及新的分母。保留首跑失败和复跑证据，按阶段核对原因与可复现性；仍未归因的超时保持开放。对旧全量失败逐项记录现状、归因和与本功能的关系。
- **独立评审门槛为 ≥95/100。** 评分绑定实际审过的源码、驱动、候选包和原始报告。历史评分与逐项扣分可查原记录。 [独立评审](../../artifacts/cookie-editor-page-import/local-cUIb9K/independent-review.md)

从仓库根目录用 Bash 或 Zsh 运行历史定向回归选集，并把新日志写入当期证据目录。

~~~sh
node --test --test-reporter=spec \
  projects/cookie-editor/tests/page-import-{plan,relay}.test.mjs \
  projects/tab-depot/tests/service.test.mjs \
  tests/environment/cookie-editor-{account-switch-host,cross-site-import,import-intent,import-preview-core,write-intent}.test.mjs \
  tests/environment/{market-site-client-r5,market-detail-links,market-entry-verification,page-import-persistence,sidebar-tools-view}.test.mjs
~~~

### 剩余验证与生产证据

1. **当前候选。** 冻结并记录当前源码内容身份，单独构建、校验候选包和内置 Cookie Editor，保存新指纹。复用现有驱动完成 N01–N16。为仍缺的矩阵场景补充测试夹具和观察点，其中未知回执需要能定位到单条回读失败和已提交批次回执丢失两个位置。优先验证双窗、实际撤权、未知回执及首跑超时的预览阶段。运行定向回归，由独立评审对这组证据重新评分。
2. **分发安装身份。** 发布验证阶段，从面向用户的 Chrome Web Store 分发渠道在干净的专用测试 profile 安装。记录条目、实际扩展 ID 和版本、Chrome 版本、平台、Cookie Editor 版本及可核对的已发布产物身份；对应到已评审候选和签核记录。
3. **生产环境原生行为。** 用受控 HTTPS 顶层合成站点和生产安装版执行矩阵，保留来源发现、前后台窗口身份、真实授权和撤销、逐项 Chrome 回读、侧栏反馈、失败恢复及文件/粘贴入口证据。记录故障夹具的干预点并保持分发安装包字节一致。生产结果按实际安装身份独立归档，完整通过全部 P0/P1，并获得绑定该安装证据的独立验收。商店安装、生产证据和发布验证均待后续执行。

独立评审按安全与来源 25、产品边界 20、架构复用 15、功能与生命周期 15、负向回归 15、可访问性 5、文档与证据 5 计分。目标 ≥95/100。安全必验项和真实本机浏览器读回必须通过。

## 本机复验

对单独构建并校验过的 unpacked 候选包运行原生验收。驱动使用项目固定版本的 Chrome for Testing、独立临时浏览器 profile 和本机合成 Cookie，自动生成包指纹、进程清理结果及逐项报告。

~~~sh
node projects/cookie-editor/tests/page-import-native.mjs /path/to/candidate/development --source-cid 'sha256:<候选源码摘要>'
~~~

通过条件包括报告完成、各用例通过、浏览器读回和临时 profile 清理检查通过。源码逻辑可独立运行以下定向检查。

~~~sh
node --test projects/cookie-editor/tests/page-import-{plan,relay}.test.mjs
~~~

## 历史验收

已退役的本站偏好预览 v2 的验收结果仅适用于归档候选。 [偏好预览退役与历史证据](../../docs/architecture/browser-framework/framework-reference.zh-CN.md#偏好预览的历史候选)
