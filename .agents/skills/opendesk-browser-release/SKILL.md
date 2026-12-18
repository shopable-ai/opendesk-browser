---
name: opendesk-browser-release
description: 为 OpenDesk Browser 的 GrayDove Standard 更新扩展版本并打包，支持 Chrome 商店发版准备、正式候选、送审和上线核验。
---

# OpenDesk Browser 发布

> 更新扩展版本并打包。

在 OpenDesk Browser 项目里，这句话直接启动下方的本地发版准备。默认商品为 GrayDove Standard，Chrome Web Store 商品 ID 为 `nclbdhaenlgemeljnnieohoaneebplod`。官方仓库为 `shopable-ai/opendesk-browser`。从当前 OpenDesk Browser Git 检出运行，优先使用用户指定的检出或提交。若从其他目录发起，先定位这次使用的 OpenDesk Browser 检出。

## 更新版本

1. 运行 `git status --short --branch`，读取所选源码的三个版本文件及相关差异。在已加载本技能的仓库根目录运行 `python3 .agents/skills/opendesk-browser-release/scripts/store-version.py` 读公开版本并保留商品 ID、来源和查询时间。结果缺失时，按实际客户端版本用 `--chrome-version` 重查，或定点核对该商品的 Dashboard。
2. 新版本以所选源码和已核实的公开、适用后台版本中的最高值为基准，按数字段比较。日常本地打包只需查公开版本，已有可靠的同商品后台版本时一并纳入。正式候选按商店发布协议查 Dashboard。
3. “新版本”“下一版”“小版本”以及发版准备未指定版本时升补丁号。显式 `minor`／“升次版本”升第二段并将补丁号归零，显式 `major`／“升大版本”升第一段并将其余段归零。从 `2.3.4` 出发分别得到 `2.3.5`、`2.4.0`、`3.0.0`。指定具体版本时用该值，目标须高于公开版本及适用的后台版本。遇到冲突就指出具体版本和来源。继续或重打已确定的本次目标时，沿用该版本并复核它仍适用。
4. 同步 `manifest.json` 的 `version`、`version_name`（`v<version>`）、`package.json` 的 `version`、`package-lock.json` 顶层和 `packages[""]` 的版本。只编辑这些版本字段，保留同文件的并行改动和 Git 索引。版本文件由其他任务占用时，在隔离快照里更新并说明。公开版本暂不可核实的情况下，继续能独立完成的本地工作，交付注明查询缺口。

## 隔离打包和商店基础检查

使用独占快照、独立输出目录和可用的独立 `OPENDESK_OUTPUT_GUARD_PORT`（开发默认 43120，CWS 门禁默认 43130）。以选定提交用 `git archive` 建快照。用 `git diff --binary "$base" -- <获准路径>` 取本轮已写入源码的版本变更及获准随包的改动，先 `git apply --check` 再应用，逐一复制获准的未跟踪文件。同文件有并行改动时只取选定的改动块。版本仅在快照中更新时，在应用选定改动后同步版本。记录提交、实际纳入的改动、工具和输出目录。使用快照自己的锁定依赖，必要时运行 `npm ci --ignore-scripts --include=dev --no-audit --no-fund`。

在快照根目录执行以下命令。先创建独占的 `$out`。已有本轮认可且已校验的升级基线时可传 `OPENDESK_UPGRADE_BASELINE_ZIP`。

```sh
export OPENDESK_BROWSER_EDITION=standard
export OPENDESK_BUILD_EVIDENCE_DIR="$out" OPENDESK_PACKAGE_EVIDENCE_DIR="$out"
export OPENDESK_PACKAGE_OUTPUT_DIR="$out"
node scripts/build-official-tools.mjs --check
npm run check
npm run build
npm run pack
npm run cws:readability -- "$out/opendesk-browser-production.zip"
```

逐步核对退出状态。工具检查缺生成文件时，在同一快照构建后复核。按所选改动运行定向测试，核对随包工具在构建回执 `report.officialTools` 中的版本及 SHA-256。核对 ZIP 的 CRC、Manifest 版本、Standard edition、文件清单、`packageHash` 和 ZIP SHA-256 与构建、打包回执一致。交付本地 ZIP、版本、源码提交及所含差异、SHA-256、检查结果和线上读数。日常路径按本轮检查结果定点排查，发版历史、送审 ZIP 和正式验收材料在对应阶段读取。

## 其他发布阶段

- 只查公开版本时直接运行查询脚本。只复编原版本时沿用原版本，供发版的重打包按上面的规则复核商店版本。
- 需要提交级商店预检、正式候选、上传 Draft、送审、正式验收、公开发布或上线验收时，查 [商店发布协议](references/store-release.md) 相应小节。按本轮授权分别执行提交、合入或推送、Draft 上传、提交审核和公开发布。单句发版准备的交付点为本地 ZIP 和基础检查结果。
- 单个工具或独立市场项目走对应入口。独立市场项目使用仓库 `.agents/skills/opendesk-marketplace-release-candidate/SKILL.md`。
