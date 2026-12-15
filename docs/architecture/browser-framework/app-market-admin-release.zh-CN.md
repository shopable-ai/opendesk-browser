# OpenDesk 网页应用市场管理员发版手册

适用对象是官方 Sidebar App 的项目维护者、审核人和市场值班管理员。发行工作分三条入口。项目打包器晋升仓库内唯一正式 JSON。市场构建器把审核通过的包和旧发行原件做成网站候选。浏览器发行组通过 Chrome Web Store 分发 OpenDesk Browser 本体。三条入口以包、网站和扩展各自的回执交接。

查验本轮结果与下一步的验收条件请用 [发行验收表](app-market-release-acceptance.zh-CN.md)。作者可以独立使用 [提交与发布指南](../../product/app-market-author-release.zh-CN.md)。

## 1. 受理和预检

1. 由项目维护者提交项目路径、审核过的 Git 提交或本机输入状态、包文件、应用 ID、版本、发布说明、许可证和证据。官方来源受 `official-tools/catalog.json` 约束。受控项目可用 `OPENDESK_MARKET_PROJECTS` 接入网站构建，这个参数把项目纳入官方命名空间，需要管理员审核。
2. 核对归属和同源。预检从仓库根运行 `node scripts/build-sidebar-tool.mjs <项目目录> --check-project` 和 `node scripts/build-official-tools.mjs --check`。在受审源码与候选包所在的输入上用前者逐字节核对。已有开发草稿前进时，从受审输入复用同源回执，再用后者核对官方目录实际选用的应用 ID、版本、路径和 SHA-256 与独立审批回执一致。用同一份受审输入构建和写快照。需要晋升新包时，按原打包 Skill 生成候选、做受影响测试。批准后使用同一打包器 `--promote-from`，或者从 GitHub Actions 的 **OpenDesk App release (manual, immutable, gated)** 提交应用目录、App CI run ID 和候选 SHA。该工作流验证并晋升 Git main 中的正式包。
3. 对照上一发行的包与说明，审核能力增减、页面运行站点和匹配范围、运行世界、Chrome/SDK 最低需求、数据存取与迁移、许可证和隐私披露。审批记录须绑定 ID、版本、SHA、范围变化和审核人。AI 发送队列 1.0.11 的 `pageModule.revision` 为 71，声明 `page.module`、`currentPage.read`，页面作用域以固定包中 `pageModule.pageRules` 为准。两个发行的顶层能力列表一致时，仍须检查站点、所需宿主能力和迁移。
4. 检查固定历史。`official-tools/releases/` 的快照保存不可变元数据，旧包字节来自已验真的上次完整站点叶子目录。用已有发布回执确认旧制品。只有元数据时按目录标明不可下载。用当前已批准的完整上一站点作为构建种子。将该种子的 `site-build.json` 和 `catalog.json` 与当前公开的 build ID 和目录摘要绑定。充足的历史目录在候选生成之前确定，旧样本若档案较少须补到完整。曾签名的渠道保留已验证签名索引及其历史公钥。

入口见 [打包 Skill](../../../.agents/skills/opendesk-sidebar-tool-package/SKILL.md)、[App CI 晋升工作流](../../../.github/workflows/app-release.yml)和 [官方目录合同](../../api/official-tools-catalog.zh-CN.md)。

## 2. 构建和读回候选

在仓库根用现有 Node/npm 依赖执行。以下变量取实际准备好的输入，其中 `prior_site` 是上次完整站点目录，`pkg` 是正式包，`approved_sha` 是审核回执中的独立批准 SHA-256。`previous` 是上一批准发行的 `版本=SHA-256`。候选有历史时，`--history` 接收已绑定的上一目录。若渠道首次整体上线，可以省略种子复制及 `--history`。应用首次上架可省略 `--previous`。示例以 Bash 运行，`work/` 为仓库忽略的候选目录。预检先在第 1 节运行并保存输出。

```bash
set -euo pipefail
mkdir -p work
run_dir=$(mktemp -d "$PWD/work/market-release.XXXXXX")
printf '%s  %s\n' "$approved_sha" "$pkg" | shasum -a 256 -c -
cp -R "$prior_site" "$run_dir/site"
cp "$run_dir/site/catalog.json" "$run_dir/prior-catalog.json"
OPENDESK_MARKET_BUILD_MODE=production OPENDESK_MARKET_SITE_OUTPUT="$run_dir/site" \
  node scripts/build-market-site.mjs | tee "$run_dir/build.json"
node scripts/verify-market-release.mjs --site "$run_dir/site" --package "$pkg" \
  --sha256 "$approved_sha" --previous "$previous" --history "$run_dir/prior-catalog.json" \
  > "$run_dir/candidate-readback.json"
```

对于已存在签名索引的渠道，构建时同时传入第 3 节准备的 `OPENDESK_MARKET_SIGNED_INDEX_FILE` 和 `OPENDESK_MARKET_UPDATE_KEYS_FILE`。正式配置未填齐时可以构建独立候选，`channel.enabled=false` 和 `externalInstall=NOT_CONFIGURED` 是预期结果。`OPENDESK_MARKET_SITE_ORIGIN` 只写展示元数据，安装绑定须在受审的通道配置中生效。

本机 43132 已运行时，用以下命令做公开读取。生产 HTTPS 部署后可将 `--origin` 改为批准 Origin。对每个需保持可下的旧版重复传 `--previous`。若有已批准的同环境候选，另比对其站点 build ID。不同通道的 build ID 可以不同。

```bash
node scripts/verify-market-release.mjs --origin http://127.0.0.1:43132 --package "$pkg" \
  --sha256 "$approved_sha" --previous "$previous" --history "$run_dir/prior-catalog.json" \
  > "$run_dir/43132-readback.json"
```

核验器 GET 当前详情和固定详情、目录、descriptor 和原始包，报告 build ID、通道、实际 SHA、大小和页面模块 revision。签名索引字段仅是清单元数据，响应与签名按第 3 节独立验收。历史检查须通过上一目录所有发行固定页、旧下载制品以及套装 revision 的读回。另存前后目录差异，核对本次批准范围外的目录变化。候选回执应载明来源输入、前站点身份、变更范围和对应产物路径。构建失败时保留原目录和错误，修正输入后重试。`Immutable release conflict` 发生时核对既有 SHA，批准新版本号后重新评审。向 `official-tools/releases/` 作持久留档时，在选定的受审发行源上运行 `npm run snapshot:market -- <新记录.json>`。该命令汇总当前官方目录与套装、检查冲突并仅在新文件名下写快照。将已经批准的旧包原件与新快照共同保存。快照汇总全目录，含目标外任何真实变更，晋升前核对快照 diff。以下命令先在隔离输入作追加预检，继续使用当前仓库的官方包生产器。

```bash
market_root="$PWD"
mkdir -p "$run_dir/ledger-stage/official-tools"
cp -R official-tools/releases "$run_dir/ledger-stage/official-tools/releases"
(cd "$run_dir/ledger-stage" && node "$market_root/scripts/snapshot-market-release.mjs" "$new_snapshot_name")
```

## 3. 正式托管、扩展发行和签名

2026-12-14 核对时，生产 `origin`、`extensionId`、`acquireUrl`、`verifiedAt` 都为空，客户端的 `MARKET_UPDATE_PUBLIC_KEYS` 也为空。定义中的责任方是角色，个人、实际主机、部署权限和签名托管人待正式渠道确认。

| 责任角色 | 需要交接的可核验输入 | 实际检查入口 |
| --- | --- | --- |
| 网站与 DNS 管理员 | 批准的裸 HTTPS Origin、有效证书、可写部署目标、版本化托管和按预期当前产物原子晋升或撤销的能力 | `src/marketplace/channel-config.json`。真实 GET 固定路由、404、MIME、CSP、HSTS、安全头。检查平台部署回执。`_headers` 是平台配置输入 |
| Chrome Web Store 发行负责人 | 同一扩展 ID 的正式获取地址、核验日期、实际验收的 Chrome 版本和扩展包身份，以及具有发布权限的账户 | 核对 Web Store listing、Chrome 中实际扩展 ID、`marketplace/channel.json` 与 manifest 的 `externally_connectable`。按现有 `npm run cws:package -- ...` 受审提交/宿主包/基线打包和验真入口操作，最终核对已发行扩展 |
| 签名负责人及扩展信任配置 owner | 审核过的当前和历史公钥及 keyId、受控离线私钥、上一已发布 sequence/索引原件、批准的新 payload 及有效期 | `src/marketplace/update-config.js` 的扩展信任根。`scripts/sign-market-update-index.mjs`。发布端 GET `/api/market/v1/channels/stable/index` 验原始 envelope、期效、sequence 和读回摘要 |
| 作者服务与审核负责人 | 经验证的账号及归属、真实提交及审核入口、作者可读状态与拒绝原因、批准与上架回执 | [预留启用合同](../../../.agents/skills/opendesk-marketplace-publish/RESERVED.md)与[验收表](app-market-release-acceptance.zh-CN.md) |

网站静态详情和固定包可独立构建。正式 HTTPS 安装必须由网站与已兼容的 Chrome Web Store 扩展共同绑定正式 Origin 和 ID。仅在首次启用、通道或扩展信任根/兼容性变化时需要配套扩展发行。扩展内置官方目录和预装包随扩展发行走，已匹配的网页独立分发读取固定 descriptor 与包。已安装工具仍按原信任、权限和存储规则运行。签名更新发现另需客户端公钥和已部署的索引响应。原安装/更新审阅及确认由 Chrome 内 OpenDesk 负责。

签名负责人用 [OpenAPI](../../api/opendesk-market-update-v1.openapi.json) 准备完整下一快照，包含 `sourceId=opendesk-official`、stable、有效的时间窗、严格递增序号、审核过的 published/withdrawn 项。记录已确定的制品 bytes、SHA 和能力/运行需求。签名执行于离线环境，保留相同 envelope 字节并交付公钥文件。按以下入口生成从未使用的输出文件。

```bash
node scripts/sign-market-update-index.mjs --payload "$approved_payload" \
  --private-key "$offline_key" --key-id "$key_id" --out "$new_envelope"
OPENDESK_MARKET_SIGNED_INDEX_FILE="$new_envelope" \
OPENDESK_MARKET_UPDATE_KEYS_FILE="$approved_public_keys" \
OPENDESK_MARKET_BUILD_MODE=production OPENDESK_MARKET_SITE_OUTPUT="$run_dir/site" \
  node scripts/build-market-site.mjs
```

服务端要部署实际的索引响应器或等价的受验实现。静态托管映射须实测原始响应字节、JSON MIME、未过期且已验真的 200/304、无可用索引时的 503 与拒绝未知渠道。`scripts/serve-market-site.mjs` 供开发复核，生产响应和 Payload 接入按已验证的平台合同确认。 [R5 部署与索引合同](app-market-website-r5.zh-CN.md)

## 4. 晋升、撤回和恢复

1. 托管管理员先把固定包、descriptor 和页面部署到受控候选。在批准的同源入口读回路径和字节。签名负责人验真，管理员保留候选和旧有效部署回执。通过平台的比较并交换或串行晋升临界区，在当前部署 ID 与 sequence 仍等于批准基线时原子切换。若其间有其他发行，先以新的完整发布种子重建候选、重新核对。回执记录预期旧部署 ID/sequence、实际新部署 ID/sequence 与执行者。
2. 切换后用正式 Origin 重跑第 2 节的公开读取，核对索引及 HTTPS 响应行为。发行负责人在受控 Chrome 用正式获取地址安装配套扩展，并从网站点入原审阅，按验收表核对确认、取消、权限、数据与实际安装版本/摘要。作者审核流程启用后，向作者提供其提交 ID、可见状态、固定页及已上架 SHA。
3. 若上传或校验失败，保留当前发布指针，记录失败阶段和候选身份。先读托管部署状态，再按同一幂等标识重试。回执未知先从真实部署和索引查询结果，并按已有安装事务 ID 查证副作用。结果仍未知时保留证据和原安装状态。
4. 撤回由管理员记录原因及受影响版本，签名负责人用更高 sequence 的新快照发布 `withdrawn`，并按真实托管能力调整推荐/安装入口。留存批准历史及原件。当前网站构建的通用声明和固定直链仍是独立表面，签名撤回本身只影响签名更新选择。撤回直链、重定推荐与已安装行为须由对应 maintainer 验明。恢复以最近一次完整发布为基线，保留其固定历史，选择已批准字节或经审阅的新版本，并签出高于最近一次客户端可接受发行的 sequence。停止分发及已安装撤权须分别由实际服务和原扩展执行并验收。

发行回执包含应用 ID、版本、包 SHA/大小、审核人和权限差异、源码/CI 证据、站点 build ID/部署 ID、固定 URL、原及新 sequence/签名 envelope SHA/keyId、Chrome 版本/实际扩展身份、操作回执、已测和未测项。故障时一并保留旧指针、错误、恢复动作、恢复后的读回结果。
