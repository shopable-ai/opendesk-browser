# OpenDesk 网页应用市场发行验收

首例为 AI 发送队列 `opendesk/ai-send-queue` 1.0.11 / 网页模块 r71。验收绑定到同一审核输入、包字节和站点 build ID。原生项另绑定设备、浏览器版本、扩展 ID、发行包与真实用户操作。状态 `PASS` 限于本轮执行过的范围，`NOT_TESTED` 等待实测，`BLOCKED` 缺实际入口或可核验输入。

## 本机与隔离候选

| 条件 | 初始状态 | 真实入口与操作 | 可见结果与通过条件 | 2026-12-14 结果与证据 |
| --- | --- | --- | --- | --- |
| 正式包身份 | 维护者已生成项目唯一正式 JSON | 在 main 运行 `build-sidebar-tool.mjs … --check-project` 与 `build-official-tools.mjs --check` | 正式包等于当前项目构建。官方目录选择相同 ID、版本和 SHA | **PASS**。164701 字节。SHA-256 `653b0560417dfebca436681ef70edf68e426be49205c9f0253eec6fba1ceb2a7`。`pageModule.revision=71`。 [官方预检](../../../work/market-r71-20261214.kmInKE/official-preflight.json) |
| 1.0.11 当前详情和固定发行一致 | 已运行 43132。另有备份种子的独立候选 | 用核验脚本对 43132 GET `/catalog.json`、当前和固定详情、descriptor、制品、`/site-build.json`。对候选执行同一文件读回 | 目录推荐与两种详情显示 1.0.11，详情/descriptor/包/正式文件摘要相同，包逐字节相等，原始响应返回 200 与对应 MIME | **PASS**。 [43132 公开回执](../../../work/market-r71-20261214.kmInKE/43132-readback.json) · [保留全量本机历史的候选回执](../../../work/market-r71-20261214.kmInKE/local-history-readback.json) |
| 1.0.4 固定入口保持 | 上一份完整候选存有旧发行原件及摘要 | 比对旧回执。GET `/apps/opendesk/ai-send-queue/versions/1.0.4/`、旧 descriptor 和包。检查候选相同路径 | 旧详情和旧包仍在，大小 164877，原 SHA-256 `557c8200804ec7618d67b91fa701129ec74d379f37fa791a607c9e9b37b01301` 不变。当前推荐新版 | **PASS**。从旧 1.0.4 候选重建及从完整 43132 历史重建均通过。 [旧站点种子](../../../work/market-production-20261213-32f003c03/site/catalog.json) · [重建回执](../../../work/market-r71-20261214.kmInKE/candidate-readback.json) |
| 其他应用和套装保持 | 43132 完整历史包括旧生产样本缺的五条可下载历史 | 复制 43132 对应的完整站点输出为种子并构建独立候选。比较候选和已关联的种子 `catalog.json` | releases、downloads、推荐、不可下载记录与套装均保留 | **PASS**。全量种子固定页、旧包和套装均读回，候选与种子的 catalog 字节一致。另用旧生产候选针对该种子复跑，因缺固定历史被拒。 [历史缺失日志](../../../work/market-r71-20261214.kmInKE/history-incomplete-negative.log) · [种子目录](../../../work/market-r71-20261214.kmInKE/43132-seed-catalog.json) · [候选目录](../../../work/market-r71-20261214.kmInKE/site-from-local-history/catalog.json) |
| 同版本异字节和失败重试 | 已验证候选。隔离夹具通过打包器，使用相同 `ai-send-queue@1.0.11` 却有不同摘要 | 仅给候选构建设置 `OPENDESK_MARKET_PROJECTS` 指向夹具。观察拒绝并读回旧输出。去掉冲突输入重试 | 构建非零退出，包含 `Immutable release conflict`。旧 manifest 与读回不变。无冲突的相同输入重试产出原 build ID | **PASS**。夹具 SHA 为 `d20b4dabcf67db847d7240c2cec6b5fc4d0b89f533ac59ebdadbc1d8b521f626`。 [拒绝日志](../../../work/market-r71-20261214.kmInKE/local-history-conflict.log) · [失败后读回](../../../work/market-r71-20261214.kmInKE/local-history-post-conflict-readback.json) · [重试回执](../../../work/market-r71-20261214.kmInKE/local-history-retry.json) |
| 隔离追加发行记录 | 在独立目录复制仓库发行元数据 | 从副本目录运行原 `snapshot-market-release.mjs`，重复同一新文件名 | 新快照包含批准 ID、版本和 SHA，重复写入得到 `EEXIST`，原仓库账本保持原状 | **PASS**。 [隔离发行快照](../../../work/market-r71-20261214.kmInKE/ledger-stage/official-tools/releases/r71-20261214-ai-send-queue-1.0.11.json) · [同名拒绝日志](../../../work/market-r71-20261214.kmInKE/snapshot-repeat.log) |

本机 HTTP build ID 为 `8ee7efec08a57fe6bcae1f175f5a799101fa01745dac1dad534bec1f6bb3e088`。保留全量历史的隔离生产模式候选为 `643c43b014c442ef1dbf9fc82c2e65b09348867fc7d02ea6a7968cfc5cae3140`，正式安装未配置。两个产物的通道与页面元数据不同。原始回执保存在本机忽略的 `work/market-r71-20261214.kmInKE/`。异机可按 [管理员手册](app-market-admin-release.zh-CN.md) 重跑。

## Chrome 原生与权限

本机候选的 1.0.4 / r64 与 1.0.11 / r71 声明相同的顶层能力、SDK、UI 运行时、站点匹配、运行方式和 world。权限变化需用另一个明确改变权限的审核候选做正向对照。

| 条件 | 初始状态 | 真实入口与操作 | 可见结果与通过条件 | 本轮状态与证据要求 |
| --- | --- | --- | --- | --- |
| 新装确认 | 独立验收 Profile，无测试应用记录或受控预装已记录。网站和扩展通道吻合 | 打开 1.0.11 固定详情，点击「安装到浏览器」，在 OpenDesk 原可信审阅确认，打开应用 | 可信审阅展示版本、来源、摘要和能力。原生确认一次后读回 1.0.11 / r71、来源与 SHA，队列就绪 | **NOT_TESTED**。保留真实 Profile/Chrome/扩展身份、截图、安装 journal、registry 与运行读回。若配套扩展本身预装该工具，先写明实际初始版本，用可复现的受控新装场景取证 |
| 升级取消和保留数据 | 原安装 1.0.4，准备可读旧数据、站点授权和安装身份 | 从 1.0.11 固定详情发起更新，在原 Chrome 审阅点取消，再打开原应用 | 网页或原审阅可见取消结果。版本、摘要、原数据及授权不变 | **NOT_TESTED**。留可信页和取消回执、取消前后同一数据样本摘要。历史样本可参考 R6.6 的原生回执 |
| 升级确认及运行 | 复用已核对的 1.0.4 数据和授权基线 | 新的明确发起，真实点击原审阅确认。重开扩展/页面，在批准测试站点核对队列 | 原位升至 1.0.11/r71。版本、SHA、原安装数据和授权读回一致，队列功能可用 | **NOT_TESTED**。留事务 ID、旧/新实际 provenance、数据断言和受影响站点的运行证据。r70 导入升级记录属于另一输入及入口 |
| 能力或站点范围变化可见 | 独立已安装样本与 +权限候选，明确不同能力/站点范围及固定 SHA | 用原 Chrome 审阅查看差异，先取消或拒绝新权限，再在另一轮确认 | 审阅展示已增减能力和范围。拒绝保留原安装，确认只授予本次批准范围 | **NOT_TESTED**。留页面审阅差异、权限记录和两个分支的前后数据摘要 |
| 仅扩大网站匹配范围 | 旧版和候选的顶层能力相同，候选新增一个实际测试域 | 经原 Chrome 审阅比对站点范围，先拒绝再重新发起并确认 | 新增域在审阅中明确，拒绝时原授权保持，确认后仅变更已选范围 | **NOT_TESTED**。现有可信界面的「本次变化」按顶层能力比较，需单独查验站点差异的展示与授权。 [可信界面](../../../src/ui/react/tabs/tool-host.tsx) |
| 安装失败后安全重试 | 在可控制的独立测试渠道可中断一次读取或安装回执 | 网页触发原审阅，在真实入口读回失败/未知事务。恢复网络并按已查明状态显式重试 | 失败可见且原安装数据可读。已有成功事务不重复提交。确实未提交时只产生一次有效重试 | **NOT_TESTED**。留错误、操作 ID、回执和重试后的安装记录。无需动共享环境 |

实时 Chrome 入口沿 [R5 原生运行器与前置条件](app-market-website-r5.zh-CN.md#10-启动部署与实际验收)。现有 R5 助手针对固定夹具，1.0.11 须走真实页面手测或扩展相应产品用例。现有 43132 的通道和磁盘开发扩展配置指向同一 ID，实际加载身份仍需在测试 Profile 核对。解压扩展移动目录可能改变 ID，需要两端同配。其他专项的历史结果见 [R6.6 原生回执](../../../artifacts/app-market-r66/native-receipt.json) 和 [队列项目 r70 记录](../../../projects/ai-send-queue/UI-VERIFICATION.zh-CN.md)。

## 正式渠道与作者

| 条件 | 初始状态 | 真实入口与操作 | 可见结果与通过条件 | 本轮状态与证据要求 |
| --- | --- | --- | --- | --- |
| 正式 HTTPS → Chrome | 经审核的 Origin/证书、部署权限，同一 ID 的可获取 Chrome Web Store 扩展和上架记录 | 正式 HTTPS 读回固定页面、包与真实安全头。使用 listing 安装批准的扩展。从网页走原生新装/升级与取消 | MIME、CSP、HSTS、404 及无跨源跳转符合合同。实际审阅、确认、取消、版本/数据/权限满足上表 | **BLOCKED**。生产四字段为空、部署位置/权限待确认。保留网站部署、HTTP、Web Store、浏览器及原生事务回执。 [配置](../../../src/marketplace/channel-config.json) |
| 签名更新、撤回和恢复 | 稳定渠道已发布，有实时有效索引、审批的 Ed25519 公钥、前一 sequence 与受控离线签名，正式 Chrome 内置该信任根 | 从正式 GET 索引端点读回并用原扩展检查更新。以更高序号发布撤回，再以新序号恢复允许的发行。实测旧缓存和安装行为 | 正确 200/304、未知渠道拒绝、无有效快照 503。撤回后不会提供新更新。恢复使用相同原件或新版本。核对直链可用性与已安装状态 | **BLOCKED**。扩展公钥表为空。无确认过的生产索引。43132 实取 `503 INDEX_UNAVAILABLE`。 [响应证据](../../../work/market-r71-20261214.kmInKE/43132-signed-index.json) · [客户端配置](../../../src/marketplace/update-config.js) |
| 有权作者有效提交与重试 | 登录有效、对目标 ID 有发行权，包通过格式检查 | 在实际提交入口上传同一包两次，使用同一幂等键并查询回执 | 返回同一提交 ID、版本、SHA 与可见状态。审核员可处理此记录 | **BLOCKED**。无正式作者入口。需提交回执、幂等及角色日志 |
| 无权作者提交 | 登录另一账号或无目标应用授权，取目标固定 ID 与包 | 同一提交入口尝试对该 ID 提交，并查询本人可见记录 | 有明确拒绝原因，无新候选/授权变化。他人提交和私密数据保持受限 | **BLOCKED**。需真实拒绝和审核端状态比对 |
| 拒绝原因对作者可见 | 审核队列已有合法提交 | 审核员拒绝并填写可公开原因。同一作者查询该提交 ID | 看到拒绝/补充原因及后续操作，公共市场和另一账号无该私有反馈 | **BLOCKED**。需作者与审核双端回执和访问范围检查 |
| 作者核对已批准发行 | 审核员已批准固定包，管理员拥有发布权 | 先读「已批准」，管理员完成发布后读「已上架」回执并打开固定页和制品 | 回执、页面、下载的应用 ID、版本和 SHA 一致。批准后发布失败可单独读回 | **BLOCKED**。需审核、部署、作者回执和正式公开读回 |

正式输入、负责人及失败恢复步骤见 [管理员发版手册](app-market-admin-release.zh-CN.md)。作者技能启用需要上述真实作者用例及独立职责证据，详见 [预留合同](../../../.agents/skills/opendesk-marketplace-publish/RESERVED.md)。

## 自动化证据

源码检查、技能结构和定向技能路由通过。扩跑市场组件测试为 114 通过、9 失败。扩跑技能治理为 10 通过、5 失败。两组失败在本轮起点 `32f003c03091` 均可按相同用例复现。与本次新增独立摘要和完整历史检查对应的负向读回也通过。 [市场测试](../../../work/market-r71-20261214.kmInKE/market-tests.tap) · [市场基线](../../../work/market-r71-20261214.kmInKE/head-market-dynamic-install.tap) · [技能治理](../../../work/market-r71-20261214.kmInKE/skills-governance.tap) · [治理基线](../../../work/market-r71-20261214.kmInKE/head-skills-governance.tap) · [审批摘要拒绝](../../../work/market-r71-20261214.kmInKE/approval-negative.log)

## 方法来源

口述「bamd」暂按 **BMad Method** 理解。官方发行 7.2.1，本机另一个项目有 6.12.4 的 Codex 项目级技能。OpenDesk 会话未发现已安装入口。本轮采用 BMad 产品需求、架构和测试视角来审阅作者状态流、固定制品与渠道交接、以及真实入口验收。 [官方版本](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.2.1) · [产品需求](https://docs.bmad-method.org/plan/write-a-prd/) · [架构](https://docs.bmad-method.org/plan/design-ux-and-architecture/) · [测试](https://docs.bmad-method.org/build/test-completed-work/)
