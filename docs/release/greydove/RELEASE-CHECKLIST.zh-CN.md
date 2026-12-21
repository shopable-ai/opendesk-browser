# GrayDove 生产构建与 Chrome Web Store 发布检查清单

> 适用于 GrayDove Standard 在 Chrome Web Store 的后续更新。Developer 沿用内部发行。每一步使用同一候选 ZIP，并保存对应回执。

## 0. Standard 商店包预检

### 从官方 main 构建并交付 Standard ZIP

在 Mac96 的原仓库执行。入口从官方 `main` 的指定提交创建独立构建快照，按锁文件安装依赖，并使用该快照的品牌检查、Standard 生产构建和打包器。原工作区的未提交文件和本机依赖不会进入包。构建前先把下一发行版本的 Manifest 和 npm 版本提交到官方 `main`，并在后台核对目标商品版本。

构建前运行 `node scripts/build-official-tools.mjs --check`，核对预期更新的工具是否已选中正确的正式 JSON。配置版本领先时，确认该工具是否预期随本版发布。需要发布的工具先按项目流程测试并晋升正式包，和配套固定源码一起纳入选定发行提交。构建会自动复制已晋升的包，`build-production.json` 的 `report.officialTools` 记录实际随包版本及 SHA-256。

```bash
set -euo pipefail
cd /Users/shopme/Documents/workspace/opendesk-browser
git fetch origin main
release_commit="$(git rev-parse origin/main)"
read -r -p '上一份实际送审 ZIP 的绝对路径: ' previous_zip
read -r -p '账本记录的上一份实际送审 ZIP SHA-256: ' previous_sha
read -r -p '本候选已选定工具包的绝对路径（须匹配 required-host-capabilities.json）: ' host_tool
out="$PWD/work/graydove-cws-$(date +%Y%m%d-%H%M%S)"
npm run cws:package -- --commit "$release_commit" --host-tool "$host_tool" --out "$out" \
  --baseline "$previous_zip" --baseline-sha256 "$previous_sha" 2>&1 | tee "$out.log"
```

命令对最终 ZIP 执行可读性、CRC、逐文件大小及 SHA-256 比对，并校验构建和打包回执。`pack` / `verify` / `cws:package -- --baseline "$previous_zip"` 同时执行内置运行时跨版本升级自愈门禁（`scripts/verify-builtin-upgrade.mjs`）：锁定 `BUILTIN_ABI` 默认库语义契约（`bootstrapSha256`、`lodash`/`dayjs`/`myUtils`），读取当前包的 `libs/builtin-resources.json` 与 Page / Worker 双世界运行时资产，对照已归档历史身份（含 `2.0.8` Page `cd21c859...` / Worker `0d9546d5...`、`2.0.9_0` Page `b646b9a2...` / Worker `f75e6d97...`）及 `--baseline` 传入的上一商店 ZIP 实际运行时身份，验证历史 `E_BUILTIN_VERSION_UNAVAILABLE` blocked Page 记录在升级 `reconcile()` 后可自动恢复 `registered`，且历史已安装 Task 仍通过 `assertInstalledTask` 准入；不通过直接退出非零阻断出包。打包器和商店入口都会从最终 ZIP 核对 FingerprintJS 脚本、MIT 许可的锁定哈希和内置资源清单，并把两项归档身份写入打包和交付回执。来源与升级步骤见 [FingerprintJS 维护说明](../../../src/libs/README.md)。`$out/cws-scope.json` 记录实际 ZIP 与上一份送审包的新增、删除、内容变化，以及 Manifest、edition 和市场渠道差异。发行范围指纹覆盖全部 ZIP 路径和除版本号外的 Manifest 字段，也覆盖 edition、市场渠道、内置工具权限与安装策略、页面匹配规则和任务站点权限。文件内容变化在范围报告列出，并由最终 ZIP SHA-256 与构建证据逐一绑定。出包回执另有门禁文件指纹，发布、CI 和交付校验入口均要求门禁文件与选定提交中的原始字节一致。交付校验还核对选定提交的库锁，以及实际 ZIP 内脚本和 MIT 许可的身份。

若范围变化，命令退出非零，只保留范围报告和调用方日志。负责产品范围的维护者核对新增资源和 Manifest 差异后，如确认本次允许变更，在同一固定提交上用新 `--out` 重跑，并加 `--scope-sha256 <经确认的 scope.sha256>`。内容范围确认和指纹记入发行账本。本地 `--check-only` 也强制宿主门禁并要求 `--host-tool`；仅保留 `checked/`，不创建可上传发行回执。CI 接入本入口时同样必须提供匹配声明的工具包；现有未提交的 CI 修订尚未接入该材料，不宣称 CI 已通过。

查看 `cws-scope.json` 的 `bundledToolChanges`，对照实际送审基线核对本轮内置工具的版本增量。继续随包分发的同 ID 工具如发生回退或同版本字节变化，商店预检会退出。老用户的已安装版本仍由「扩展」的原位更新审阅处理。

宿主承诺只在 [required-host-capabilities.json](required-host-capabilities.json) 维护。本轮绑定 TabDepot `tab-shelf` 1.0.3 的 `cfe199…` 包 SHA；owner 工作目录仅为来源提示，不声称该工具 JSON 已在提交树中。入口将明确提供的工具字节复制到 `host-tools/`，同时核对 SW 与侧栏 adapter 的同提交源码/构建图和真实注册；缺失、旧包或混装即拒绝。交付时须携带 `host-tools/` 与 `required-host-capabilities.json` 证据，原 `--verify` 重新核对；这些检查不授予权限，也不证明 Native PASS。

只有成功输出的 `candidate/` 目录可进入人工上传流程。登记候选版本、提交、`scopeSha256` 和 `zipSha256`，并把 ZIP 与 `cws-release.json`、`build-production.json`、`pack-production.json` 一起交接。上传负责人从账本取已选定的提交和 ZIP SHA-256，校验在后台文件选择器中将要选中的文件：

```bash
read -r -p '已选候选的提交: ' selected_commit
read -r -p '账本中已选候选的 ZIP SHA-256: ' selected_sha
read -r -p '实际要上传的 ZIP 的绝对路径: ' zip_to_upload
read -r -p '交接回执 cws-release.json 的绝对路径: ' receipt
npm run cws:package -- --verify --commit "$selected_commit" \
  --zip "$zip_to_upload" --receipt "$receipt" --zip-sha256 "$selected_sha"
```

成功后选择同一个文件上传，保留后台回执。脚本的校验范围到提交给门禁的文件为止，开发者后台的文件选择与审核由发布负责人核对。

### 复跑 2.0.6 负例

使用当前 Mac96 仓库的检查器检查原始归档。以下为 Mac96 上的保留路径。归档迁移后，将路径替换为与[发布记录 §7](RELEASE-RECORD.md#7-2026-12-02-可读性修复与归档预检) SHA-256 一致的原始文件。

```bash
old_zip=/Users/shopme/Documents/workspace/opendesk-browser/artifacts/graydove/2.0.6-20261201/GrayDove-2.0.6-chrome-web-store.zip
negative_dir="$(mktemp -d "$PWD/work/graydove-negative.XXXXXX")"
unzip -tq "$old_zip"
shasum -a 256 "$old_zip" | tee "$negative_dir/old-2.0.6.sha256"
old_status=0
npm run cws:readability -- "$old_zip" > "$negative_dir/old-2.0.6-readability.log" 2>&1 || old_status=$?
printf '%s\n' "$old_status" | tee "$negative_dir/old-2.0.6-exit-code.txt"
test "$old_status" -ne 0
grep -F 'libs/packages/fingerprintjs.js must use readable CSS literals' "$negative_dir/old-2.0.6-readability.log"
grep -F 'agents/page-agent.js must expose the Command and RulePlan validation definitions' "$negative_dir/old-2.0.6-readability.log"
```

记录负例版本、路径、SHA-256、退出码和两个诊断。缺少原件或检查器报读取/解析错误时，登记具体缺口和日志。归档损坏、找不到文件或检查器启动失败均不能作为预期命中的证据。

### 本地预检与商店审核

2026-12-02 的 `2.0.6` Red Titanium 拒绝指向 FingerprintJS 的 Base64 选择器。这次是发布回归。2.0.5 的实际送审候选曾把相关选择器改成明文，当时的修复只进入那份 ZIP。2.0.6 常规构建重新带入了原依赖，FingerprintJS 文件与被拒的 2.0.4 逐字节相同。发布记录使用 ZIP 的 SHA-256 区分同版本号的不同归档。

`e7f6cf1d0` 让生产包保留可读的 CSS 字面量，同时让 `agents/page-agent.js` 保留可读的 `Command`/`RulePlan` 校验定义。`cws:readability` 读取最终 ZIP 中的这两个 JS 文件并解析语法。它检查 `libs/packages/fingerprintjs.js` 是否仍有 `atob`/`fromB64` 标识符，以及 `agents/page-agent.js` 的 `$defs` 是否保留 `Command` 和 `RulePlan`。候选成功时退出码为 0，JSON 报告含 `"status":"passed"`。

这是针对已知可读性回归的离线静态检查。其余文件的代码可读性、实际 Chrome 安装和运行仍需各自的证据。Google 允许常规压缩，但禁止混淆扩展代码或隐藏功能。后台上传 Draft 后的安装测试提供安装与有效性反馈。正式提交后，Google 使用自动化和人工系统审核，结果以开发者后台回执为准。 [代码可读性政策](https://developer.chrome.com/docs/webstore/program-policies/code-readability) · [官方审核流程](https://developer.chrome.com/docs/webstore/review-process) · [上传后的安装测试](https://developer.chrome.com/blog/cws-review-updates-2026)

**点击 Submit for Review 前，必须具备的最小人工条件：**
- [ ] 已选定的正式灰鸽品牌图标（商店 128×128 PNG），不是 `icons/notification.png`；本地已保留母版、六个 PNG 与根 Manifest 图标接入；仍须核对它们与当前发行候选同源及真实视觉，不得用旧候选记录代替。
- [ ] 至少一张来自**同一发行候选、真实 Chrome 页面**的 1280×800 PNG/JPEG 截图，显示核心“脚本/任务”操作；不使用 HTML 原型图冒充截图。
- [ ] 可公开访问且与真实本地/网络数据处理相符的隐私政策 URL；后端、AI Provider、Native 和云端传输若存在，必须如实披露。没有已审计数据流时，不得填写“完全不收集数据”。
- [ ] `<all_urls>`、`debugger`、`cookies`、`proxy`、`userScripts` 等权限的必要性、数据用途、授权入口已逐项审核。无关权限可能违反单一主要用途政策，不能为了通过审核简单删除或隐藏。
- [ ] Standard ZIP 的真实 Chrome 安装、侧栏脚本试运行、已授权任务执行及结果反馈检查通过，版本与 SHA-256 对应本轮包。
- [ ] 商品正文、类别、发布者/支持联系方式、Privacy Practices、Distribution 与 Trader/Non-Trader 已在后台准确填写；发布负责人自行点击审核提交。

**单一主要用途建议填法（须与真实发行版一致）：** “通过 JavaScript 脚本和经用户授权的浏览器自动化任务，自定义网页功能并执行重复的网页操作；侧栏用于管理相关脚本、任务和结果。” 可选的 Cookie/代理/拦截等工具必须证明与该用途的关联；不能仅因放在同一个界面就视为合规。

**发布阶段**包括本地构建与 ZIP 预检、上传 Draft、Google 自动安装测试、正式提交审核、审核决定及公开发布。发布负责人逐项登记实际回执。

官方参考：[商店材料](https://developer.chrome.com/docs/webstore/cws-dashboard-listing) · [单一用途](https://developer.chrome.com/docs/webstore/program-policies/quality-guidelines-faq) · [隐私与权限](https://developer.chrome.com/docs/webstore/program-policies/policies)。

## 1. 发布候选身份

每次发布先记录：

- 发布版本：
- 发布类型：Standard / Developer
- 目标商店商品 ID（如已有）：
- 远端分支：
- Git commit SHA：
- 工作区是否干净：
- Manifest version：
- package-lock.json 身份：
- 构建时间：
- Node 版本：
- Chrome 版本：
- 构建回执路径：
- ZIP 文件路径：
- ZIP SHA-256：
- 最终 ZIP 可读性日志：
- 旧包负例路径、版本、SHA-256、退出码及日志：
- packageHash：
- 发布负责人：

不要把不同 commit、不同 ZIP 或不同 Chrome 安装的证据混合为一个通过结论。

## 2. 发布前冻结

- [ ] 按 [§0](#0-standard-商店包预检) 更新原仓库并冻结发行提交，核对并行改动。
- [ ] 确认本次只包含 GrayDove 发布范围内的变更。
- [ ] 确认品牌规范和商店文案已批准。
- [ ] 确认图标源文件和导出文件已固定。
- [ ] 确认 Manifest version 已按 Chrome 版本格式更新。
- [ ] 确认依赖锁文件和第三方许可证。
- [ ] 确认没有测试密钥、调试凭证、开发专用域名或本地路径泄漏。
- [ ] 确认没有把 Developer 构建误当 Standard 发布包。

## 3. 当前仓库构建入口

以当前仓库脚本为准，执行前重新核对 README 和 package.json。

### Standard 发行

按 [§0](#0-standard-商店包预检) 在 Mac96 仓库执行 `npm run cws:package`，出包后用同一入口的 `--verify` 核对交付文件。`npm run verify` 同时检查 `dist/production` 与 `dist/development`，适用于需要检查两种输出的场景。

按本轮改动选择 `npm run check` 及相关定向测试并记录结果。根 `npm test` 含跨工具 pretest 构建。正式发布若要求完整 CI，在冻结候选单独执行并保留结果。

### Developer 发行（默认不作为首发商店包）

```bash
npm run build:developer
npm run verify:developer
npm run pack:developer
```

Developer 构建由现有脚本设置 Developer edition；它不是 Standard 包的同义词。除非发布计划另有批准，不要上传 Developer ZIP 作为首发商品。

## 4. 包内容检查

以下已勾选项仅绑定 RELEASE-RECORD.md §5 的 r5 冻结 Standard ZIP；不适用于整个并行工作区，也不证明合并后的 GrayDove 元数据已通过验证。

- [x] Manifest V3 正确。
- [x] name、short_name、description 与品牌规范一致。
- [x] icons 字段和实际图标资源齐全。
- [x] 16/20/24/32/48/128 六个品牌 PNG 存在，大小/哈希与统一登记一致；1024 WebP 母版不在 ZIP。
- [x] 通知图标和品牌图标用途分离。
- [x] Side Panel、Service Worker、Options 页面路径正确。
- [x] CSP 和资源闭包验证通过。
- [ ] 不存在未批准的远程可执行代码或动态加载。
- [x] 所有必需资源都在 ZIP 中。
- [ ] ZIP 不包含 source map、开发调试文件、密钥或临时文件。
- [x] 固定资源哈希和 packageHash 与本次候选一致。

## 5. 自动化与真实 Chrome 验收

### 自动化验证

以下已勾选记录同样仅适用于上述历史 r5 候选，不是本次同步后重新执行的结果。

- [ ] `npm run check` 通过（含 `verifyBuiltinSourceUpgradeContract`：默认运行时 ABI 契约锁与历史 Page / Worker 跨版本兼容校验）。
- [x] 相关定向测试通过。
- [ ] `node --test tests/environment/builtin-upgrade-gate.test.mjs tests/environment/page-installed-programs.test.mjs tests/environment/task-builtin-initialization.test.mjs tests/environment/libs-layout-r156.test.mjs` 通过，确认历史 `2.0.8` / `2.0.9_0` blocked Page 自愈恢复且已安装 Task / Controller 保持可用，无 `E_BUILTIN_VERSION_UNAVAILABLE` / `E_PAGE_ENVIRONMENT` 退化。
- [ ] 所选回归/CI 范围、未执行项及失败分类已记录，不隐藏失败。
- [x] 当前 Standard production 目录通过原严格 `verify-package`。
- [ ] `npm run verify` 与 `npm run pack` 通过 `verifyPackageBuiltinUpgrade` 历史商店升级自愈门禁（覆盖独立 Page、`appOwner` Companion 启用/停用阻塞与 `waiting-user-scripts`、`@opendesk-lib` 单库与多库、已安装 Task 及 `appController` 工具跨版本准入）；如使用 `cws:package -- --baseline <上一商店.zip>`，同时核验上一商店 ZIP 到本候选的真实 `bundleSha256` 兼容自愈。
- [ ] 执行 `npm run build` / `npm run verify` / `npm run cws:package` 前，先确认无 `scripts/dev.mjs` 进程持有 `.wxt/development.lock`（端口 `43120`）并先在原终端停止 dev 服务，避免旧 `.wxt/public` 或 dev 独占锁干扰正式产物一致性。
- [x] `npm run pack` 成功。
- [x] 产物 SHA-256 已记录。

- [ ] 当前最终 Standard ZIP 已通过 `cws:package` 门禁，旧包负例的退出码和诊断已归档。
- [ ] 禁止跳过 `cws:package` 流程、在未合入官方 `main` 或缺少 `verifyPackageBuiltinUpgrade` 校验的临时工作树直接打包上传商店（防止重演 `2.0.9_0` 漏带兼容修复事故）。

### 真实 Chrome

使用验收专属浏览器/Profile 加载从最终 ZIP 解压的原字节 production 包（Chrome 普通 UI 不直接加载 ZIP）。记录实际浏览器版本、路径、扩展 ID 和 Native 配对；普通 ego 网页测试不能替代扩展专项能力证据：

- [ ] 安装成功。
- [ ] Chrome 扩展管理页显示 GrayDove。
- [ ] 工具栏图标清晰。
- [ ] Side Panel 和设置页面正常。
- [ ] 最低声明 Chrome 版本 138 已验证，或明确记录无法验证。
- [ ] 当前稳定版 Chrome 已验证。
- [ ] 首次权限提示与商店披露一致。
- [ ] 权限拒绝、撤销和恢复路径正确。
- [ ] 核心脚本和自动化任务可运行。
- [ ] 运行结果、错误提示和停止流程正确。
- [ ] 卸载/重新安装及**保留已有用户数据的原位跨版本升级路径**已实测验证（禁止只测全新安装）：使用同一扩展 ID 的验收 Profile，保留旧版（如已上架商店版或前一次触发阻断的历史版本）IndexedDB `frameworkKV -> page-installed-v1` 数据后就地升级到本候选，确认 `AI New Chat`、`阅读目录`、`AI 对话滚动导航` 等内置页面扩展自动恢复 `registered` 且无 `E_BUILTIN_VERSION_UNAVAILABLE`。
- [ ] 如本次刻意变更了破坏性 `BUILTIN_ABI`（非常规维护编译），已记录对应的迁移策略并在升级前后原生验证。
- [ ] 浏览器控制台无未解释的严重错误。

Node 测试、构建成功或 ZIP 校验通过，都不能替代真实 Chrome 安装验收。

### 网页安装入口交付

公开发布目标是独立网络上的用户能够通过正式 HTTPS 固定链接和 GrayDove Standard 完成安装。登记站点地址、经过实际安装测试的候选，以及 EGO `prod` 从原商品 `nclbdhaenlgemeljnnieohoaneebplod` 实际加载的扩展。2.0.14 曾出现同版本的候选启用、商店包关闭的差异。送审前在商店后台确认可用的新版本号。 [网页直装说明](../../product/app-market-web-install.zh-CN.md)

```bash
npm run verify:market-entry -- "$market_mode" "$fixed_release_url" "$extension_dir"
```

- **正式 ZIP 交付前**，对计划送审的同一归档运行以下原生门禁。测试从该归档解包，检查 `production`、`enabled: true`、`runtime-v1`，再对读实际市场入口与包内的发现 relay、快装处理器及固定发行。保存 `market-lan-quick.json` 和截图，核对报告中 `passed` 为 `true`，且 `standardZip.sha256`、版本与 `cws-release.json` 一致。CI 对当次最终生产 ZIP 执行同一门禁。
- **有接收端**时，从全新隔离资料直接打开 `?install=1`。页面应显示「安装完成」，点击网页的「在侧边栏打开」前确认侧栏关闭，点击后核对真实 `SIDE_PANEL` 和 Markdown 工作台 1.0.8。输入 Markdown 并确认预览。刷新固定链接应显示「应用已安装」，安装记录、发行摘要、唯一成功事务和草稿保持一致。
- **无接收端**时，从另一个全新隔离资料打开同一链接。页面应显示 `E_NO_RECEIVER` 和当前资料未连接 GrayDove 的说明，提供固定发行下载、手动导入帮助和「重新连接并重试」。
- **公开更新后**，在 EGO `prod` 读回原商店商品 ID、已启用状态、实际安装路径和网页通道文件，使用该目录对读正式 HTTPS 固定入口。确认 DOM 的唯一 `opendesk-id` 来自该商店 ID，页面成功回执与原生侧栏显示的 1.0.8 一致。有旧安装时保留原数据并复查「应用已安装」路径。记录实际通道和页面回执。
- 普通固定版本详情应通过「review」检查，并在配套浏览器中点「安装到浏览器」，确认直接打开原生审阅。
- 快装地址检查输出应为 `quick-install`。公开上线验收使用正式 HTTPS 地址，在独立网络上运行同一 ZIP 的原生门禁。局域网回归使用 [Markdown 工作台 1.0.8 自动安装](http://192.168.28.244:43136/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1)。
- 替换市场服务后，核对原网址返回新快照，确认旧启动项已退役。如果需要跨设备验收，从另一台可达设备复查固定入口。
- 记录通过的地址、模式、扩展实际 ID、版本与验收结果。固定 ID 通道必须匹配配置。动态发现通道应在两个解压路径与独立空白资料中验证不同 ID 均能安装、打开应用，并验证多个副本同时启用时不会自动安装。核对网页脚本与当前源码一致，下载的 ZIP 与已验收字节一致。

```bash
fixed_release_url="${public_https_origin}/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1"
CHROME_BIN="$chrome_for_testing" node tests/framework/market-lan-quick-native.mjs "$out/opendesk-browser-production.zip" "$fixed_release_url" "$out/market-quick-install" --standard-zip
```

## 6. Chrome Web Store 后台

- [ ] 用 §0 的 `cws:package -- --verify` 核对即将上传的 ZIP，再记录 Draft 上传及安装测试回执。
- [ ] 商品名称和描述准确。
- [ ] 128×128 正式图标、至少一张 1280×800 真实核心流程截图（最多五张）；宣传图/视频为可选。
- [ ] 支持邮箱 `thinkido666@gmail.com` 已核对可收信；网站如填写须可用。
- [ ] 隐私政策 URL 可公开访问。
- [ ] Privacy 字段与真实数据流一致。
- [ ] 单一主要用途明确；按真实执行路径填写 Remote Code，准确披露 Native/AI 的安装、账号、联网与第三方费用条件。
- [ ] 开发者注册、发布资格和两步验证已核实。
- [ ] 每项敏感权限都有合理说明。
- [ ] Trader / Non-Trader 和地区要求已确认。
- [ ] Distribution 国家/地区和可见范围正确。
- [ ] 付费、广告或联盟计划如不存在，不做不实声明；如存在，完成相应披露。
- [ ] 发布负责人确认后才点击 Submit for Review。

## 7. 审核和正式发布

- [ ] 保存提交时间和后台状态。
- [ ] 开启重要审核通知。
- [ ] 保存 Google 审核意见和通知。
- [ ] 若被拒绝，记录具体政策条款、修复 commit 和新 ZIP。
- [ ] 审核通过后决定立即发布或延迟发布。
- [ ] 正式发布后从公开商店页面安装验证。
- [ ] 记录商品 URL、商品 ID、版本和发布时间。
- [ ] 记录首发用户反馈与重大问题。

## 8. 回滚与事故响应

- 保留上一已发布版本的源 commit、ZIP 和 SHA-256。
- 保留审核往来和发布记录。
- 发现严重问题时先评估暂停发布、提交修复版本或联系 Google 支持。
- 不覆盖历史发布记录。
- 不把旧 ZIP 重新标记成新版本。
- 不通过修改扩展 ID、删除用户数据或强制重置来掩盖升级问题。

## 9. 账号与密钥安全

本仓库只记录非敏感发布状态。Google 登录凭证、商店密钥、支付服务商密钥、个人身份资料和用户数据必须保存在受控密码管理器或密钥系统，不得提交到 Git。
