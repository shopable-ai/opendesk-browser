# GrayDove Standard 商店发布

按本轮要求执行对应小节。商品 ID、仓库路径和版本规则见 [发布技能](../SKILL.md)。

## 提交级预检和正式候选

- 固定完整提交 SHA。提交级预检与正式候选都只构建选定提交中的字节。正式候选还需通过 Dashboard 核对最新已上传或待审版本，并验证目标版本仍有效。若所需改动仍未提交，按授权阶段交付本地快照，或先将这些改动冻结到获授权的提交再预检。正式候选必须等于当前官方 `origin/main` 的实际远端提交。用 `git ls-remote --exit-code origin refs/heads/main` 核对，按需 fetch。从与选定提交匹配的干净 Git 检出启动门禁，正式入口的 `origin` 指向官方仓库。由该提交的 `docs/release/greydove/required-host-capabilities.json` 选取并核对 `$host_tool` 的实际字节与 SHA-256。每次使用独占且尚未存在的 `$out`。
- 正式范围基线使用上一份**实际送审** Standard ZIP，按发行记录核对 `$previous_zip` 和既有 SHA-256 `$previous_sha`。只有公开 CRX 时可用于提交级预检，先验证 Google 更新响应的商品 ID、版本及下载哈希。用 `python3 scripts/zip-package.py --inventory "$comparison_zip"` 核对候选对照包的 Manifest 版本、Standard edition 和 production 渠道。若需转为 ZIP 或去掉空目录项，保留原件并逐文件比对内容，预检传实际对照 ZIP 的 SHA-256，记录其线上来源和转换。缺正式材料时完成已获授权的本地检查并报告缺项。
- 提交级预检执行下列命令并加 `--check-only`。核对 `checked/`、`cws-scope.json`、内置工具差异及升级证据。缺基线时 CLI 允许省去两个基线参数，结果标明缺少当期对照。正式候选执行原命令，保存日志和回执。

```sh
npm run cws:package -- --commit "$release_commit" --host-tool "$host_tool" --out "$out" \
  --baseline "$previous_zip" --baseline-sha256 "$previous_sha"
```

范围变化时读取 `$out/cws-scope.json`，核对文件、Manifest、edition/渠道、权限、安装策略和内置工具 `bundledToolChanges` 是否符合本版范围。取得发布范围负责人的具体确认后，使用同一提交和基线、新 `--out`、已核对的 `--scope-sha256` 重跑正式命令。核对 `candidate/` 中同一 ZIP、`cws-release.json`、build/pack 回执、`host-tools/` 和宿主门禁回执，登记候选 hash 与授权证据。

## 正式验收、上传和上线核验

- 按本版正式验收合同验同一份 ZIP。使用合同要求的真实 Chrome/CFT 与独占测试资料，验证新装、相关固定入口、同商店 ID 保留数据的原位升级及相关工具恢复。复用同一候选的合格证据，逐项标明待验。网页安装链接随版交付时，在实际固定 URL 和同一版本解包目录执行 `npm run verify:market-entry -- production "$fixed_release_url" "$extension_dir"` 并实测链接。
- 上传前重查目标商品、商店版本和授权阶段。从匹配选定提交的干净 Git 检出，用选定回执及账本 SHA-256 复验即将选择的 ZIP。

```sh
npm run cws:package -- --verify --commit "$selected_commit" --zip "$zip_to_upload" \
  --receipt "$receipt" --zip-sha256 "$selected_sha"
```

- 在获授权的 Dashboard 阶段使用这份经复验的 ZIP，留存 Draft 上传、Google 安装检查、提交审核、审核决定及发布的实际回执。发布后用公开商店同商品页面和更新服务核对版本，从公开入口安装并在真实 Chrome 读回实际扩展 ID、版本及核心功能。出现传播延迟时按任务要求继续跟踪，逐项报告实际状态。
- 交付时说明阶段、版本、提交、ZIP 链接和 SHA-256、关键回执、线上读数和缺项。批准范围、候选哈希和后台事件写入同一候选的发行记录。源码提交、版本或 ZIP 字节变化时建立新候选记录，保留原始证据。

## 异常定位

- 范围、宿主、候选复验失败时，先读本次回执，按报错查仓库 `docs/release/greydove/RELEASE-CHECKLIST.zh-CN.md` §0 和选定提交的宿主声明。
- 缺送审归档或后台状态时，定点查 `docs/release/greydove/RELEASE-RECORD.md` 对应版本与 Dashboard。Chrome 或商店异常分别查检查清单 §5、§6–8。
- 路径变更时只检查对应 `package.json` 脚本或受影响入口。
