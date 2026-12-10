# GrayDove 发布记录与证据账本

> 每个 Chrome Web Store 候选在 ZIP 预检时建立记录，并追加同一 ZIP 的上传、审核和发布回执。版本、源码提交或 ZIP 字节变化时建立新的候选记录，保留历史证据。

## 1. 当前状态

- 已知审核事件：`2.0.6` 于 2026-12-02 收到 Red Titanium 拒绝，见 [§7](#7-2026-12-02-可读性修复与归档预检)。
- 首次审核通过时间：留存记录未给出。2.0.5 已上线，见 §8。
- 首次正式发布：尚未记录
- 当前已发布版本：未知/尚未核实
- 当前商店商品 ID：未知/尚未核实

以上不是对账号或商店状态的断言；需要由发布负责人在 Developer Dashboard 核对。

## 2. 发布记录模板

复制以下区块，为每次发布新增一个版本记录：

```markdown
## Release <版本号> — <日期>

### 商品身份
- 商品名称：
- Chrome Web Store 商品 ID：
- 商店 URL：
- 发布类型：Standard / Developer
- 发布范围：公开 / 不公开列出 / 其他：

### 源码与构建身份
- 远端分支：
- Git commit SHA：
- 构建工作区状态及源码副本路径：
- ZIP 内 Manifest version / version_name：
- package-lock 身份：
- Node 版本：
- 构建时间：
- 构建回执：
- packageHash：
- ZIP 路径：
- ZIP SHA-256：
- 上一次实际送审 ZIP SHA-256：
- 产品范围指纹、差异报告及确认人：
- 出包回执（cws-release.json）：
- 宿主承诺声明 SHA、host-tools 包 SHA 与 required-host-capabilities.json 检查结果：
- 上传前对实际文件的复验（commit、SHA-256、退出码）：

### 验证证据
- 源码检查：
- 定向测试：
- 完整测试：
- 包验证：
- 最终 ZIP 可读性检查（命令、退出码、日志）：
- 旧包负例（版本、路径、SHA-256、退出码、诊断及日志）：
- 真实 Chrome 版本：
- 干净 Profile 安装：
- 核心功能验收：
- 权限/撤权验收：
- 未测试项目：

### 商店审核
- Draft 上传时间与安装测试回执：
- 正式提交时间：
- 审核状态：
- 审核反馈：
- 修复 commit：
- 再提交时间：
- 审核通过时间：
- 正式发布时间：

### 发布后
- 用户可见版本：
- 主要反馈：
- 已知问题：
- 回滚/修复计划：
- 负责人：
```

## 3. 证据规则

- 每条发行候选记录绑定一个明确的构建 commit 和生产 ZIP。历史样本若含工作区输入差异，保留基线、差异及验证范围。
- ZIP SHA-256 必须对实际上传文件计算。
- packageHash 必须来自该候选包的实际验证回执。
- 测试结果必须注明实际运行的命令、环境和候选身份。
- 真实 Chrome 验收不能由 Node 测试替代。
- 商店审核通过不能由上传成功替代。
- 审核通过但尚未正式发布，不能标记为 PUBLISHED。
- 旧记录只追加更正说明，不覆盖原始事实。

## 4. 隐私与安全

不要在此记录中放入 Google 登录凭证、开发者账号密码、银行卡信息、支付服务商密钥、个人身份证件、家庭地址、私人电话号码或用户数据。只保存非敏感状态、版本和证据引用。


## 5. 候选 0.1.0 — 2026-11-17（仅供验收，未提交商店）

- 显示名：**GreyDove（灰鸽）**；简称 GreyDove。首发 Standard，Developer 仅内部。
- 支持邮箱：`thinkido666@gmail.com`；中文短描述和完整介绍来自用户，见 STORE-LISTING.md。发布者显示名称、官网、隐私政策 URL、地区与账号资格仍待确认。
- 状态：**SOURCE / COMPONENT / BUILD / PACKAGE PASS；CHROME NOT_TESTED；STORE NOT_SUBMITTED。** 未提交 Git、未推送、未访问商店后台。商店现有商品/版本状态仍未知。

### 冻结身份与范围

- 分支基线：本地 main `0faddb6bb7293705bc6b4c257d8cea4936aab619`。
- 不是干净 commit 的发行：基线加 40 个明确发布 overlay 路径（含文档、品牌源文件、构建/校验、测试和标题），保留实际文件哈希；没有创建 Git 分支或 worktree。
- 33 个未完成的并行工作区路径未纳入候选，尤其开发界面新菜单、控制器及 watcher 相关改动。它们在主工作区原样保留。**本次 PASS 不表示整个 dirty 工作区可以生产打包。**
- Standard 冻结目录：`work/greydove-release-prep-20261117-r5/`；Developer 使用其独立 APFS 副本 `work/greydove-release-prep-20261117-r5-developer/`，不共享可写 node_modules、public 或输出。
- 逐文件身份、overlay 和排除路径：[snapshot.json](../../../work/greydove-release-prep-20261117-r5/evidence/snapshot.json)。两版 823 项 build sourceInputs 完全相同，构建中来源漂移为空。
- Node `v26.3.1`；锁文件 SHA-256 `aec02708c6fb888b365e8fbd37fb7e16e2e320e48c693ac07d924842488f4d20`。
- 构建完成：2026-11-17 19:15:23 +08:00；版本 `0.1.0`。若后台已有商品，上传前核对其版本和商品 ID，不能假定是新商品。

### 最终 Standard ZIP

- [opendesk-browser-production.zip](../../../work/greydove-release-prep-20261117-r5/artifacts/opendesk-browser-production.zip)
- 大小：**3,544,782 B**；143 个文件。
- ZIP SHA-256：`a970ee5b0cd348ff89255f7b629585b83d582c48392bee5c1aa59e678a986c79`
- packageHash：`7662b40ca7a56565a2c2204400d42241fa47e3f8a577da6ec47f5c3a43a6e5e3`
- [原 pack 回执](../../../work/greydove-release-prep-20261117-r5/evidence/packages/pack-production.json)、[ZIP 逐文件核验](../../../work/greydove-release-prep-20261117-r5/evidence/standard-zip-verification.json)。ZIP 每个文件大小/哈希与原 build 报告一致；不是仅检查目录名。
- 六个 PNG 均被 icons / action.default_icon 引用，通知图标保持原大小/哈希；无 WebP 母版、source map、额外 CSS 或 Standard 浏览器编译器资源。

### 验证证据

- 34/34 定向测试：[targeted-tests.log](../../../work/greydove-release-prep-20261117-r5/evidence/targeted-tests.log)。覆盖品牌来源/PNG/Manifest 拒绝场景、发行差异、React 单一 CSS 归属、文档导航、默认离线 React 与显式 pinned 网络导入。
- 源码检查：r3 `check-source` 检查 1406 文件通过；后续仅修改默认 React 示例、对应测试及商品显示名，相关源码由上述最终测试编译/渲染，最终 Manifest 由原严格验证器校验。没有把旧检查冒称为 r5 全量 CI。
- [Standard production 原构建回执](../../../work/greydove-release-prep-20261117-r5/evidence/builds/build-production.json)：PASS，原 build → verify → pack，无预算/CSP/权限放宽。
- [Developer production 原构建回执](../../../work/greydove-release-prep-20261117-r5-developer/evidence/builds/build-production-developer.json)：PASS，153 文件、九个正式编译器资源，packageHash `3141b64d28d68fb0e06cbfa7a03e0f4bafbf3a1d587caae3e84a8cf8d682fc55`。未制作 Developer 商店 ZIP。
- [两版资源实测](../../../work/greydove-release-prep-20261117-r5/evidence/brand-edition-verification.json)：各 11 个固定资源大小/哈希通过；六个 PNG 与唯一源目录逐字节相同，七个品牌源文件（含母版）全部纳入构建输入追踪。
- Standard tool-shell 3,081,121 B，原 3 MiB 上限 3,145,728 B，余量 64,607 B；原 soft review 提示仍保留，不声称体积已有充裕余量。
- 根完整 npm test / 全量 CI、Chrome 安装/运行/权限撤销、真实截图、最低 Chrome 138/当前稳定版、Native 配对、升级路径与商店审核均 **NOT_TESTED / NOT_SUBMITTED**。

### 已处理与未关闭事项

- 工作流 CSS 改由现有 React 样式 owner 内嵌，消除未引用 CSS 产物；没有移动原业务样式或创建第二套加载器。
- 示例浏览入口指向同目录说明页；默认 React 示例使用 Math.max，保留显式网络 Import 的同源/锁定测试和原功能。没有给安全 scanner 添加 URL 或构造器白名单。
- r1/r2 全工作区快照的体积及构造器失败与 r3 默认示例字符串失败保留在对应 evidence；r4 通过但显示名不完整，已由本 r5 双语名称候选取代，不上传旧 ZIP。
- 日常运行证据：开始时观察到 dev watcher PID94541；收尾时未检测到 dev/wxt 或 43119/43120 监听，本轮未执行停启，退出原因未知。源码和冻结 ZIP 不表示当前浏览器已应用更新。
- 下一步依次完成：同包真实 Chrome 核心操作/权限验收和截图；其余可见品牌复核；敏感权限/数据流、Native/AI 条件及可公开访问隐私政策；发布者/账号/地区核对；安全保存最终源码后，再批准商店上传和提交。

## 6. 候选 0.1.0 — 2026-11-18（GrayDove Standard，未提交商店）

- 状态：**SOURCE / COMPONENT / BUILD / PACKAGE PASS；CHROME NOT_TESTED；STORE NOT_SUBMITTED。** 本轮完成编译和上架材料整理，未提交 Git、推送、访问商店后台或上传。
- ZIP 内名称及简称均为 **GrayDove**，版本 `0.1.0`，Standard / production。Developer 未制作商店包；没有改变扩展协议、权限、CSP 或体积预算。
- 支持邮箱沿用已确认的 `thinkido666@gmail.com`；发布者显示名称、公开隐私政策 URL、目标地区及账号资格仍未知。

### 冻结身份与构建

- 已重新抓取 origin/main；本地 main `cdff7e777d45c7b3d0867042f0483a2c72c0b629`，origin/main `3a9677ab4`（完整 SHA 见快照），本地领先 3、落后 0。
- 独立源码副本：[work/graydove-cws-20261118/](../../../work/graydove-cws-20261118/)。基线加 37 个明确发布覆盖路径，32 个未完成并行路径未纳入；完整路径、28,052 个冻结文件身份和依赖记录见 [snapshot.json](../../../work/graydove-cws-20261118/evidence/snapshot.json)。未创建 Git 分支或 worktree，未覆盖日常 `dist/development`、主仓库依赖或开发输出。
- 使用原 `scripts/build.mjs production` → `verify-package.mjs` → `pack.mjs production`，独立守卫端口 43130、独立输出和证据目录。锁定依赖由候选内 `npm ci --ignore-scripts --no-audit --no-fund` 安装；离线缓存不足后正常下载成功，局域网代理探测失败，未改代理配置。
- Node `v26.3.1`；package-lock SHA-256 `aec02708c6fb888b365e8fbd37fb7e16e2e320e48c693ac07d924842488f4d20`。实际构建输入 824 项，构建中来源漂移为空。
- 材料准备完成：2026-11-18 01:45:38 +08:00。

### 本轮交付

- [GrayDove-0.1.0-chrome-web-store.zip](../../../artifacts/graydove/0.1.0-20261118/GrayDove-0.1.0-chrome-web-store.zip)：**3,544,670 B，143 文件**。
- ZIP SHA-256：`30f316f6022432e6d15731de6002ea4efa9e612a0c977f6e813bcea7a70fb906`。
- packageHash：`8a4740c69d3a6a52fc68298907332abf2b22bf1153a00519b3d92ded4bd6fbf2`。
- 同目录包含同源 128×128 商店图标、中英文复制文案、已知/待补字段、SHA256SUMS、[上架准备说明](../../../artifacts/graydove/0.1.0-20261118/README.zh-CN.md) 和 [release.json](../../../artifacts/graydove/0.1.0-20261118/release.json)。只上传 ZIP，其余是独立商店材料；中文文案不代表已完成 Chrome i18n 或商店本地化。
- 最终交付 ZIP 与原打包器输出逐字节一致；ZIP 每个文件大小/SHA-256、路径、CRC、精确资源集合及六个同源品牌 PNG 均通过，无 source map 或品牌母版。

### 本轮验证与限制

- [源码检查](../../../work/graydove-cws-20261118/evidence/source-check.log)：1407 文件及原合同检查通过；[品牌拼写](../../../work/graydove-cws-20261118/evidence/brand-check.log)通过。
- [16 项定向检查](../../../work/graydove-cws-20261118/evidence/targeted-tests.log)：16 通过、0 失败，覆盖图标来源/Manifest 拒绝场景、发行资源差异、React 样式打包、离线默认示例及显式锁定网络导入。
- [构建回执](../../../work/graydove-cws-20261118/evidence/builds/build-production.json)、[严格包验证](../../../work/graydove-cws-20261118/evidence/verify-production.log)、[原打包回执](../../../work/graydove-cws-20261118/evidence/packages/pack-production.json)、[ZIP 核验](../../../work/graydove-cws-20261118/evidence/zip-verification.json)均通过。
- 原体积 soft review 提示保留；tool-shell 3,081,121 B / 3,145,728 B，上限余量 64,607 B，没有放宽预算来完成构建。
- 完整 CI、同候选真实 Chrome 安装/核心操作/权限撤销、真实商店截图、最低 Chrome 138/当前稳定版、Native 配对和升级路径均 **NOT_RUN / NOT_TESTED**；没有商店上传、审核或公开发布回执。
- 提交前仍需：同包 Chrome 验收和至少一张 1280×800 真实截图；公开隐私政策及准确数据、权限、远程代码/Native/AI 披露；发布者、账号资格、两步验证、Trader 和地区核对。后台商品 ID 和已有版本未核实，不能假定 `0.1.0` 可以升级现有商品。

## 7. 2026-12-02 可读性修复与归档预检

- `2.0.6` 当日收到 Red Titanium 拒绝。反馈指向 `libs/packages/fingerprintjs.js` 中用 Base64 表示的 FingerprintJS CSS 选择器。修复提交 `e7f6cf1d09b89fd4ac57d717de378acda29c780b` 将其改为可读 CSS 字面量，并保留 `agents/page-agent.js` 中可读的 `Command`/`RulePlan` 校验定义。页面代理这一项来自仓库回归预检范围。
- 这次是发布回归。2.0.5 的实际送审候选曾把相关选择器改成明文，当时的修复只进入那份 ZIP。2.0.6 常规构建重新带入了原依赖，FingerprintJS 文件与被拒的 2.0.4 逐字节相同。发布记录使用 ZIP 的 SHA-256 区分同版本号的不同归档。
- 旧包负例为 Mac96 的 [2.0.6 原始归档](../../../artifacts/graydove/2.0.6-20261201/GrayDove-2.0.6-chrome-web-store.zip)，ZIP 内版本 `2.0.6` / `v2.0.6`，SHA-256 `1f5b1e63ab45f36fe55683d5fb89d3971c1f0f9e8b3e3baffaf30e6bc80e5292`，与[原打包记录](../../../artifacts/graydove/2.0.6-20261201/release.json)一致。当前 `cws:readability` 返回退出码 1，日志同时报告 FingerprintJS 选择器和页面代理校验定义两项诊断。
- 从与远端修复提交一致的源码完成的完整构建，版本 `2.0.7`，ZIP SHA-256 `25da9321574f4a9cfafadb548ee149f17194ca84e208fa71749ad13053d310ad`，`packageHash` `b83c449c4491306ce96a6fbf3db6ccbdd1823b1dccc8cf164c087bcd79987bce`。复核确认构建回执中的 884 个输入与 `e7f6cf1d0` 完全一致。`cws:package` 和最终 ZIP 可读性检查均通过。对比实际送审 2.0.6，新增 11 个文件、另有 30 个文件内容变化，增量包含浏览器编译器资源。
- 独立送审复核推荐四文件最小包 `GrayDove-2.0.7-chrome-web-store.zip`，SHA-256 `391dd9acf3af6f7dd333ad22774c03b3591f645c3a584b1662c7e2cd7bc8db5d`。以实际被拒的 2.0.6 为底本，151 个 ZIP 条目均保留，仅变更 `manifest.json`、`libs/packages/fingerprintjs.js`、`agents/page-agent.js`、`libs/builtin-resources.json`。Manifest 只改两个版本字段，ZIP 可读性检查通过。送审对话已在该候选的解包内容上验证 Chrome 148 的公网页和 Chrome 138 的独立测试页原生侧栏流程。上传、送审及审核状态以开发者后台回执为准。
- Mac96 的工作区构建归档为 [2.0.7 已留存归档](../../../artifacts/cws-readability-2.0.7.JmJbXs/opendesk-browser-production.zip)，ZIP 内版本 `2.0.7` / `v2.0.7`，SHA-256 `97cc6ccaa3e6291d84ee7361b1b3f26ac02d3b4d8466f02b7ac20cd18130d8c8`，`packageHash` `29a336fbe4705c8d4b8de9dea9606a562dfe889424d0796dbd8c4a9a3c0abf27`。ZIP 的 162 个文件与[构建回执](../../../artifacts/cws-readability-2.0.7.JmJbXs/evidence/build-production.json)逐文件匹配，ZIP SHA-256 与[打包回执](../../../artifacts/cws-readability-2.0.7.JmJbXs/evidence/pack-production.json)一致。`cws:readability` 返回退出码 0，两项检查通过。
- 回执的构建输入与 `e7f6cf1d0` 相比，包含 `official-pages/sources.json`、`scripts/bundle-provenance.mjs`、`src/page-events/web-task-ingress.js` 三处已跟踪文件差异，以及本机未跟踪的依赖和元数据输入。此 ZIP 的可读性结果仅绑定上述 SHA-256。后续发行按[检查清单 §0](RELEASE-CHECKLIST.zh-CN.md#0-standard-商店包预检)从固定提交生成新候选，并记录其独立身份。
- 本轮在 Mac96 使用 Node `v24.16.0` 离线复核，将两份诊断、SHA-256 和构建输入比对保存到 [work/graydove-cws-preflight-20261202/](../../../work/graydove-cws-preflight-20261202/)。原对话和独立送审复核的 ZIP 身份与结论列于上文。Mac96 工作区归档未纳入 Chrome 冒烟，商店状态依据实际后台回执更新。


## 8. 2026-12-03 FingerprintJS 固定资源来源复核

- 2026-11-28 的送审记录留存了实际文件路径、SHA-256 和后台的 `Pending review` 状态，当时启用了审核通过后自动发布。12 月 1 日和 12 月 2 日的后续商店记录均确认线上版本为 `2.0.5`。送审与上线记录共同构成该归档的证据链。Google 的留存回执未提供归档哈希。
- 归档 `GrayDove-2.0.5-chrome-web-store.zip` 位于 2026-11-27 的 Codex 发布任务输出。Manifest 版本 `2.0.5 / 2.0.5`，ZIP SHA-256 `d7f8e40b5006217d825eeb76f06f571de0c4d494564be7cbf2cdaf436ec84174`，其脚本 SHA-256 `386b8580574061dfa38ab8076a583e4d9cd9b23574ca33652aa222b623e331b8`。Mac96 常规构建另有同版本 ZIP，SHA-256 `d64014532226ab212bd2ccaee6bf9bec625dc953ce4e24958a1474424124f3f3`，内含编码选择器。
- 复用已上线 2.0.5 的 FingerprintJS 脚本和 MIT 许可。当前的 `agents/page-agent.js` 仍独立保留可读定义及最终 ZIP 检查。来源、精确 SHA-256 和复现步骤见 [FingerprintJS 维护说明](../../../src/libs/README.md)。


## 9. 2026-12-03 正式发布链集成复核

- 本地生产重建已验收。正式构建、同提交 CI、商店审核及上线待证。复核时官方 `main` 是 `68a53a45505695a74a79cf35272edcc2f04d302b`，尚缺固定资源和门禁。维护者尚未给出下一实际发行版本及对应提交。当前门禁在此提交上以退出码 1 停止，诊断为 `Selected commit lacks required CWS source: scripts/cws-package.mjs`。
- 官方提交加本地发行补丁，在两个独立的干净源码快照上按锁文件重编，产出相同的本地 Standard 2.0.7 / v2.0.7。5,027,335 B，162 项。ZIP SHA-256 `8a3380c279b057aa2766cb6c10ba1654af4b344b70c76faa10d555c2f95efd74`，包内 Manifest SHA-256 `2334671b04088a847cea6067b2fdfec8e624fcee1a8c481fae16a74aebb33aac`。FingerprintJS 5.3.0 和 MIT 许可分别为 `386b8580574061dfa38ab8076a583e4d9cd9b23574ca33652aa222b623e331b8`、`b7eeaf845cbd307fbabdde266a01c632ab9ca30d08355dbfc7acc463b5ea8ee9`。包内资源、源码锁、构建与打包回执逐字节核对通过。
- 相比 §7 上次实际送审归档，本地重建新增 11 项，删除 0 项，另有 32 项内容变化。Manifest 与市场渠道一致。范围差异包括浏览器组件编译资源及 ChatGPT Conversation 0.2.3 任务声明，交维护者审阅后对实际发行提交重新计算范围。
- 历史 2.0.4 和 2.0.6 的 FingerprintJS 文件逐字节相同，两份归档的可读性检查均退出 1。分别只恢复历史 FingerprintJS 或 page-agent，以及替换可读脚本同时改内置资源清单，三次实际 `pack` 都退出 1，且无候选 ZIP 或成功回执。旧脚本回写至固定源码也被生产构建拒绝。
- 此次重建 ZIP 与已验收 Chrome 158.0.8127.91 / 138.0.7204.183 的本地归档逐字节相同。原生证据对应同一内容，属于此前跑次。待实际发行 ZIP 生成后，用届时稳定版及 Chrome 138 重新走侧栏。最近相关 CI 的 D1 失败且没有产物。独立的本地基线与发行补丁都复现 D1 33 项失败。[最近相关 GitHub Actions 作业](https://github.com/shopable-ai/opendesk-browser/actions/runs/46925565829/job/143619176017)
- 发布负责人需留存已选同一 ZIP 的 SHA-256、选包和上传回执、实际送审时间与状态、审核决定（包括 Red Titanium 是否重现）、上线版本及可取得的商店分发资源身份。正式构建和商店状态按对应回执更新。[发布检查清单](RELEASE-CHECKLIST.zh-CN.md)


## 10. 2026-12-04 固定资源与 TabDepot 同候选收束（本地 check-only）

- 固定源码提交 `792d99a8e89472fded7fa113359d31376e5d17be`，现有 main；发行链提交 `2ac384de9`、路径检查修复 `8d2ca9450`。保留并行改动，没有创建分支/worktree/PR，未推送。
- 使用原 `npm run cws:package -- --check-only --commit … --host-tool … --out …`，隔离安装、构建、打包及宿主门禁通过。GrayDove Standard 2.0.8，5,027,945 B；[最终 ZIP](../../../work/graydove-final-20261204-792d99a8/checked/opendesk-browser-production.zip) SHA-256 `8ba4507afd6032a0c4734ce5acaf0ec2b8f9dfeda751f4809593bb36b83a3aae`；packageHash `74485fb8e56821d529b378c2dccc2beb672b4974eeb9d539b911f7753668a4b2`。
- ZIP 中固定 FingerprintJS 77,348 B / SHA `386b8580574061dfa38ab8076a583e4d9cd9b23574ca33652aa222b623e331b8`；MIT SHA `b7eeaf845cbd307fbabdde266a01c632ab9ca30d08355dbfc7acc463b5ea8ee9`。版权、按需加载与禁用 monitoring/debug 保留。宿主回执核对886项sourceInputs、317个仓库bundle源码，固定SW与侧栏可执行注册通过。
- 随附 `host-tools/tab-shelf.opendesk-tool.json`：TabDepot 1.0.3、tabs.shelf，文件/包 SHA `cfe199853cc9cd39cdd5a0cbf57d67083c0271c1bd483ba58baa5ea2f574a563`；来自owner已验文件并由提交内声明固定，不声称该外部包来自Git树。当前工作区并行1.0.4/改名包未晋升为已验1.0.3。
- SDK唯一矩阵实际通过：83项合同、81公开注册、2 Host-only。按本次用户委托选择受控开放三项指纹控制，保留历史审批未核验的事实；修正apply/readback环境读取能力及独立站点同意依赖，独立复核P1/P2为0。完整debugger发行审查仍未执行。
- 同一ZIP、Chrome156.0.8078.4、实际扩展ID `obnpnhfbmbllfjhabdcdflkmfpdkkjej`：从真实Side Panel安装工具，SDK代表操作/工具隔离/Worker重启旧引用拒绝、缺环境读取能力拒绝、TabDepot收纳保留原标签/重开读回/单项及整目录恢复/单次保存失败无关闭无自动重试均通过。103项同候选定向Node、77项环境Host/指纹Driver和15项矩阵/生成目录测试通过。
- [同候选报告与逐项剩余范围](SDK-HOST-RECONCILIATION-20261203.zh-CN.md)、[证据文件SHA索引](../../../work/sdk-graydove-final-20261204/evidence-index.json)、[83项操作账本](../../../work/sdk-graydove-final-20261204/candidate-operation-evidence.json)。源码/模块构建83、有界Node23、代表Native6分列，不能称全量Native或P0全部验收完成。
- 没有生成cws-release.json。可选原生菜单/权限拒绝与撤回、指纹成功控制及撤权全流程、完整消费者/Document/epoch/并发租户矩阵、商店ID原位升级和Chrome138/稳定版均NOT_TESTED；完整敏感权限发行审查与商店放行未完成。旧d86…菜单反馈失败继续保留。本轮不上传、不发布、不开展全量正式验收。
- 本轮CFT/Profile和fixture服务已关闭；日常watcher PID66940与root输出/依赖未由本轮覆盖。证据文档提交不改变上述构建源码和ZIP身份。§9旧源码缺发行入口的诊断为历史状态，本候选已包含该入口；相关CI workflow并行草案仍缺匹配host-tool材料，不宣称CI已接通。


## 11. 2026-12-11 线上 `2.0.8 -> 2.0.9_0` 跨版本升级 `E_BUILTIN_VERSION_UNAVAILABLE` 根因分析与架构治本

### 线上真实回归事实

- 对 EGO 浏览器从商店安装的 GrayDove `2.0.9_0`（扩展 ID `nclbdhaenlgemeljnnieohoaneebplod`，12 月 7 日构建）取证确认：
  - 老用户从 `2.0.8` 原位升级后，IndexedDB `frameworkKV -> page-installed-v1` 保存的 `USER_SCRIPT` 组合哈希为 `bundleSha256 = cd21c8594c918b695f4211fc3c1610c9327f89291b13a5938159f5e798c867ad`。
  - 商店下发 `2.0.9_0` 实际编译产出的 `USER_SCRIPT` 组合哈希为 `bundleSha256 = b646b9a27ffa427f0083d6a0ed2a81cae7e76ac03e5c3799142c069ae7778246`（由提交 `789c8c93` 在 `src/libs/catalog.js` 加入 `fingerprintjs` 时影响当时尚未剥离 Catalog 依赖的 `page-core.js` 编译字节所致）。
  - 商店实际发布的 `2.0.9_0/sw.js` 构建时仅含早期开发版两条哈希（`332a2166... <-> 302fde4f...`），漏掉了后续才在 `src/libs/identity.js` 补上的 `productionPageBundles` 白名单，导致所有老用户升级时在 `onInstalled(update)` / 启动 `installedPages.reconcile()` 校验失败并报错 `E_BUILTIN_VERSION_UNAVAILABLE`，被撤销 `chrome.userScripts` 注册、标记 `nativeState: "blocked"`（`authorization.status` 仍为 `"active"`），直接影响 `AI New Chat`、`阅读目录`、`AI 对话滚动导航` 等内置页面扩展。
- **为何全新安装 `2.0.9_0` 未复现**：全新安装直接在当前版本下写入 `b646b9a2...` 候选记录并立即与当前包自洽匹配；只有存在跨版本历史持久化 `page-installed-v1` / `page-candidate-v1` 的老用户原位升级才会走历史记录比对路径并踩坑。

### 架构根治与发版硬门禁

- **架构拆分（`src/libs/identity.js`、`installed-programs.js`、`tasks/service.js`、`controller-methods.js`、`sandbox/controller.js`）**：明确分离三层边界，实现 `src/libs/identity.js` **零硬编码历史哈希表**：
  1. **当前扩展包内防篡改完整性**：继续由 `src/libs/loader.js` 对照当前包唯一 `libs/builtin-resources.json`（含 `abi`、`manifest.catalogSha256 === digest(BUILTIN_RUNTIME_CATALOG)` 与逐文件字节/SHA-256、固定 vendor SHA-256）保证，并在执行编译期由 `compileLockedPageSource` 复核源码摘要（不匹配仍报 `E_BUILTIN_HASH`）。
  2. **跨扩展版本运行时兼容性准入（Page 与 Controller / Task 双世界统一）**：`assertPageBuiltinIdentity` / `assertControllerBuiltinIdentity`（共走 `assertCompatibleBuiltinIdentity`）彻底移除易漏维护的静态 `bundleSha256` 白名单与 `compatiblePageCatalogPairs` 清单哈希配对表，仅按显式破坏性契约 `BUILTIN_ABI` 准入，同时强制校验并保留 64 位 `catalogSha256`、`bundleSha256` 取证字段；`installed-programs.js` 的 `verifiedEnvironment` 与可选库核验不再因新增不相关可选库或 WXT/Vite 重编译可选 npm 库而触发 `E_PAGE_ENVIRONMENT` 永久 `suspended`。这样常规版本升级、编译 `page-core.js` / `worker-runtime.js`（历史 `2.0.8` Worker `0d9546d5...` -> `2.0.9_0` `f75e6d97...`）、新增可选库均不再阻断已安装 Page 扩展与已安装 Task / 定时任务 / 云控任务 / App Controller。
  3. **同快照与同会话严格绑定**：`describeFrozenMaterial`（`row.builtinIdentity === candidate.builtinIdentity`）、`verifyTaskCandidate`（新运行回执与结果绑定当前实例）、`startControllerRun`（同会话 preparation 与幂等重复入队）继续使用严格 `assertBuiltinIdentity`。
- **升级自愈测试与自动化发版门禁（`scripts/verify-builtin-upgrade.mjs`）**：
  - 接入 `npm run check`（`verifyBuiltinSourceUpgradeContract`）：锁定 `opendesk-builtins.v10` 默认运行时语义契约（`bootstrapSha256` + `lodash@4.18.1` / `dayjs@1.11.23` / `myUtils@1.0.0`），防止未升 `BUILTIN_ABI` 却破坏默认库；同时校验历史 `2.0.8` / `2.0.9_0` Page 与 Worker 基线兼容。
  - 接入 `npm run verify`、`npm run pack`、`npm run cws:package -- --baseline <上一商店.zip>`（`verifyPackageBuiltinUpgrade`）：直接加载构建产物真实 `libs/builtin-resources.json` 与 Page / Worker 运行时资产，对历史 `2.0.8`（Page `cd21c859...` / Worker `0d9546d5...`）、`2.0.9_0`（Page `b646b9a2...` / Worker `f75e6d97...`）及 `--baseline` ZIP 实测 Page `reconcile()` 自愈恢复 `registered` 及 Task `assertInstalledTask` 准入，不通过直接失败阻断出包。
- **待做实机验收**：本轮改动提供了 Page 与 Controller/Task 全链条代码根治与 Node/构建包门禁；下一发版候选产出标准 ZIP 后，仍须在真实 Chrome / EGO 浏览器保留老版本（`2.0.8` / `2.0.9_0`）配置原位覆盖升级，确认真实内置页面扩展与已安装任务均自愈恢复并正常执行。


## 12. 2026-12-11 全链路跨版本升级隐患深度排查与门禁扩充

- **伴生页面自愈与防误删修复（`src/scripting/user-scripts/installed-programs.js`）**：
  - 修复 `synchronizeAppPages` 两处跨版本/恢复盲区：
    1. 对已安装且有效匹配的停用父应用伴生页（`assertAppParent` 通过、`enabled: false`、`authorization.status: "disabled"`），若因历史 `E_USER_SCRIPTS_UNAVAILABLE` / `E_USER_SCRIPTS_NATIVE` / `E_BUILTIN_VERSION_UNAVAILABLE` 处于 `nativeState: "blocked"`，此前要求 `nativeState === "disabled" && !previous.error`，导致用户重新开启 Chrome「允许用户脚本」开关或升级后同步时被误删除；现已允许结合实时 Chrome 无残留脚本确认（`!scripts.length`）保留该停用授权并交由后续 `reconcile()` 清错复原，同时保持存在残留脚本或父应用 `installEpoch` 轮转时仍按 `E_APP_PAGE_OWNER` 强制退役的原有安全边界。
    2. 对非 `E_APP_PAGE_OWNER` 的存储读异常不再吞错直接删行（与 `waiting-user-scripts` 分支对齐，仅父应用失配才退役）；且当有效停用父应用遭遇 `getScripts` 暂不可用时仅上报 `revocationPending`/`cleanupPending` 而不再旋转或删除记录。
  - 修复 `verifyAppPage` 对同类的有效停用阻塞伴生页（`!scripts.length`）在 `reconcile()` 尚未运行前点击启用的误报阻断；同步保留并发并行会话对 `reconcileOne` 中 `userScriptsSwitchOff` 在 `active(row)` 前判定的修正（保障无 `authorization` 的遗留迁移路径不被破坏）。
- **其余全链路只读核查结论（确认安全或已有契约覆盖）**：
  - **固定框架与供应商二进制（`PAGE_FRAMEWORK_RUNTIMES`、`JQUERY_371`、`E_PAGE_ENVIRONMENT`）**：React 19.2.0 / Vue 3.5.22 与 jQuery 3.7.1 属于仓库冻结的静态 vendor 产物，常规 WXT/Vite 构建不会改变其 SHA-256；`verifiedEnvironment` 锁定其摘要及 `reconcileOne` 对 `E_PAGE_ENVIRONMENT` 挂起 `suspended` 属于 `page-installed-programs.test.mjs` 明确测试的防篡改边界，保持不变。
  - **官方目录升级与 `reading-toc` / `stay-focus` 兼容迁移**：扩展升版时 `preinstall-intent` 返回 `skipped-existing` 保留用户既有工具，`SIDEBAR_TOOL_STORE` 原包哈希与 `installEpoch` 不随内置目录新版号失效，不触发 `E_APP_PAGE_OWNER`；`tasks/service.js` 的 `identityCurrent` / `runtimeCurrent` 与 `app-controller-contract.js` / `controller-methods.js` 均已走 `assertControllerBuiltinIdentity`。
  - **持久化协议与调度/云控**：`CONTRACT_HASH` 与 `sidebarToolPackageContractHash` 仅作同扩展实例实时握手校验，不跨版本锁死存量记录；IndexedDB `v1/v2/v3` 升级沿用 `idb.js` 事务备份保护；`schedule-repository.js` 与 `cloud-control/service.js` 不持有脆弱运行库摘要锁。
- **门禁扩充（`scripts/verify-builtin-upgrade.mjs` & `tests/environment/builtin-upgrade-gate.test.mjs`）**：
  - `verifyPackageBuiltinUpgrade` 现针对全部历史 Page/Worker 基线与 `--baseline` ZIP 实测 4 类跨版本自愈与准入链路：独立 Page 阻塞自愈、`appOwner` Companion（启用态 `blocked + E_BUILTIN_VERSION_UNAVAILABLE` 与停用态 `blocked + E_USER_SCRIPTS_UNAVAILABLE`）经 `synchronizeAppPages() + reconcile()` 自愈、带 `@opendesk-lib`（单库 `cheerio` 及多库 `axios + js-cookie` 在历史摘要不同条件下）Page 自愈，以及带 `appController` 的 Sidebar Tool 准入。
  - 单元测试补充覆盖 `waiting-user-scripts` 升级恢复、停用阻塞伴生页开关关/开恢复及 epoch 撤销边界、内置官方目录升版不触发 `E_APP_PAGE_OWNER`，以及 ABI 越界与单库回执扩权拒绝边界。
- **现有本地构建产物核查说明（不干扰后台 `dev.mjs` watcher）**：
  - 已核实磁盘既有 `dist/production` 建于 `Dec 10 13:09`（当时含旧入口 `ui/marketplace.js` 与旧 `prompt-shortcuts 1.1.28`，而源码 `projects/prompt-shortcuts/tool.config.json` 为 `1.1.30`、`prompt-shortcuts.opendesk-tool.json` 为 `1.1.29`），且后台 `scripts/dev.mjs` 通过 `.wxt/development.lock` 与端口 `127.0.0.1:43120` 独占 `.wxt/public` 与 `dist/development`。因此直接校验既有目录会因已移除 `ui/marketplace.js` 或 dev `development-update.json` 报错，正式发版需先在原终端停止 `dev.mjs` 后再执行 `npm run build && npm run verify && npm run cws:package -- --baseline <上一商店.zip>`。
