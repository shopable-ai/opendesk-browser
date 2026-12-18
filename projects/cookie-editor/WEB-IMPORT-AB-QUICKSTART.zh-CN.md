# Cookie Editor 开发版 A/B 手测

本机 A/B 测试页提供「在 B 确认导入 1 条测试 Cookie」。A 发起，B 校验请求并显示确认，用户同意后由 B 设置自己的测试 Cookie。Cookie Editor 的内嵌 JSON 按钮仍按当前主机校验。「仅导入 B（localhost）」和「混合导入 A + B」用于验证整批拒绝。

| 当前可验证的网页行为 | 操作入口 | 通过条件 |
| --- | --- | --- |
| 网页拒绝跨主机导入 | A 网页的「仅导入 B（localhost）」 | 关闭「网页直接导入」时，侧栏显示整批未写入。开启时，A 网页显示拒绝提示，侧栏保持关闭。B 刷新仍显示未登录。 |
| 同主机网页单击导入 | 在 A 开启「网页直接导入」，关闭侧栏，再点 A 网页的「仅导入 A（127.0.0.1）· 免再次确认样本」 | 侧栏保持关闭，原网页收到成功反馈，A 回读匹配一条样本。 |

## A 发起，B 确认的手测

按下方「启动」运行夹具，然后在 ego 打开终端输出的 A 和 B。这个流程由两个本机网站配合完成，可以关着 Cookie Editor 侧栏操作。

1. 先看 B 显示「模拟未登录」，两站 `/observe` 均为 `received: []`。用新夹具进程可取得新样本。
2. 在 A 点击 **在 B 确认导入 1 条测试 Cookie**。B 显示带完整来源、目标和条数的确认页。此时两站仍零写入。点击 **取消**，看到「导入已取消」。刷新 B，仍为模拟未登录。
3. 从「返回 A 重新发起」回到 A，再点同一按钮，在 B 点击 **确认导入**。刷新原 B 标签页，页面显示「模拟已登录」。B 的 `/observe` 只有本轮 `<前缀>_target_handoff`，且 `count: 1`、`expectedValue: true`。A 的回读与基线一致。
4. 请求两步各有一个五分钟有效、一次性使用的凭据。取消会消耗确认凭据。出现「导入请求已过期或已使用」时，从 A 重新发起。

### 实际站点接入

B 的维护方需要提供自己的确认和会话端点。A 通过受信的站点集成取得 B 签发的短期一次性请求，只把请求凭据提交给 B。B 校验精确来源、请求有效期以及自身的会话授权。用户在 B 同意后，B 消耗请求并通过自己的 HTTPS 响应设置自身的 Cookie。真实登录由 B 的身份系统核验。本机夹具只演示固定的合成样本，Cookie Editor 的网页 JSON 协议仍仅支持当前主机。

## 启动

在两个终端进入仓库 `/Users/shopme/Documents/workspace/opendesk-browser`。终端 1 启动本机夹具，保持运行。终端输出的 `a` 是 A（`127.0.0.1`），`b` 是 B（`localhost`），`prefix` 是这次的合成 Cookie 前缀。

~~~sh
cd /Users/shopme/Documents/workspace/opendesk-browser
node projects/cookie-editor/tests/page-import-ab-fixture.mjs
~~~

如果已经在启用新版 Cookie Editor 的 ego Profile 打开 A 和 B，直接用这两个标签页继续。下面的终端 2 用于用固定的 Chrome for Testing `155.0.8059.39` 验收独立候选。先在候选源码目录运行 `npm run build:dev`，再将 `candidate` 指向该构建的 `dist/development`。启动器新建临时 Profile，退出后回收。

~~~sh
cd /Users/shopme/Documents/workspace/opendesk-browser
candidate="/absolute/path/to/candidate/dist/development"
cft="$PWD/tests/.cache/m5-browsers/155.0.8059.39/chrome-mac-arm64/Google Chrome for Testing.app"
python3 /Users/shopme/.codex/browser-testing/launch.py --executable "$cft" \
  "--load-extension=$candidate" "--disable-extensions-except=$candidate" about:blank
~~~

1. 在同一测试 Profile 先打开 `b`，看到 **模拟未登录 · 未收到测试 Cookie**。再用新标签打开 `a`。两站的「查看测试 Cookie 请求回读」初始均显示 `received: []`。[B 起始截图](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/B-baseline.png)
2. 保持 A 在前台，打开 Cookie Editor 原生侧栏。首次出现「Cookie 管理授权」时，核对授权说明并点 **允许授权**。等授权弹窗消失后回到 A。需要核对授权时，在右上齿轮展开「Cookie 授权」。[授权按钮](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/P0-02-missing-write-authorization.png)

常规手测沿用临时 Profile 的默认 Chrome「在所有网站上允许」，可执行下面的网页按钮测试。

## 从 A 网页发起并验证跨主机拒绝

每次点完 A 的按钮，等到回执后再切 B 点 **刷新状态**。批次带有 `localhost` 时，A、B 均零新增，B 继续显示「模拟未登录」。关闭「网页直接导入」时，侧栏显示「本次整批未写入」。开启时，A 网页显示拒绝提示，侧栏保持关闭。

如果侧栏显示「网页导入已过期」，刷新 A，等侧栏显示当前主机后，再点一次网页按钮。复用已有测试页时，请用导入前的 A、B 请求结果作对照。要从 B 未登录重新开始测试，可另启一份带新样本前缀的本机夹具。

可在每次回执后查看两站的请求回读。A 只在同站正对照后新增一条，B 在所有网页导入步骤均显示 `received: []`。

| 确认设置 | 依次在 A 点什么 | 同站正对照的回执 |
| --- | --- | --- |
| 关闭网页直接导入 | **仅导入 B（localhost）** → **混合导入 A + B（127.0.0.1、localhost）** → **仅导入 A（127.0.0.1）· 默认确认样本** | 侧栏出现「导入本页 Cookie」，点 **确认导入** 后「已核实写入 1 条」。只新增到 A。 |
| 开启网页直接导入 | **仅导入 B（localhost）** → **混合导入 A + B（127.0.0.1、localhost）** → **仅导入 A（127.0.0.1）· 免再次确认样本** | A 网页直接显示写入回执。只新增到 A，B 仍未登录。 |

两行之间留在 A，点侧栏右上齿轮，开启 **网页直接导入**，再关闭整个侧栏。设置按 A 的协议、主机和端口生效。

### 旧版侧栏直导截图（2026-12-16）

按点击顺序对照截图。默认确认的混合批次为 [A 按钮](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/W02-A-click.png) → [侧栏拒绝](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/W02-rejected.png) → [B 刷新](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/W02-B-signed-out.png)。免再次确认的混合批次为 [A 按钮](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/W04-A-click.png) → [侧栏拒绝](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/W04-rejected.png) → [B 刷新](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/W04-B-signed-out.png)。[同站确认面板](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/W05-preview.png) · [同站免确认回执](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/W06-written.png)

## 原生侧栏手动导入的诊断对照

这组历史测试用于验证 B 能收到合成测试 Cookie，以及「模拟已登录」和请求回读能正确显示。下载和粘贴只出现在这组诊断对照中。

1. 先看 B 仍未登录，再回到 A。从 A 的「A 原生侧栏导入用的 JSON」下载 **allowed.json** 并复制文件内容。保持 A 原标签前台，草稿打开后留在原页面。点 Cookie 列表上方的 **向上箭头「导入 Cookie」**，粘贴到 **或粘贴 Cookie 内容**，核对 `domain: localhost`，点 **确认导入**。[B 导入前](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/M04-b-before.png) → [粘贴和提交](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/M04-draft.png)
2. 侧栏显示 **已确认导入 1 条 Cookie** 后，再切 B 点 **刷新状态**。B 显示 **模拟已登录 · 已收到测试 Cookie**。两站的 DevTools「应用 → Cookie」按终端的 `prefix` 核对，A 保持两条同站对照，B 只新增一条 `…_manual_allowed`。打开请求回读，B 的 `/observe` 显示该条 `count: 1`、`expectedValue: true`，A 的请求回读保持原样。[侧栏回执](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/M04-terminal-receipt.png) → [B 刷新](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/M04-b-after.png) → [B 请求回读](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/M04-b-observe.png)

**复现截图顶部的「访问受限」**。在 `chrome://extensions` 打开 GrayDove Developer 详情，将「网站访问」切到 **在特定网站上允许**，添加 `http://127.0.0.1` 和 `https://localhost`，均省略端口。截图使用的是这两条规则，所以会显示全局横幅。保留 Cookie Editor 写权和 Chrome 的 `cookies` 权限，即可在横幅显示时提交。B 写入检查 `https://localhost/*`，B 首页继续用夹具输出的 HTTP 地址观察非 Secure 样本。[添加 B HTTPS 权限](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/M01-chrome-restore-b.png)

关闭测试 Chrome，再在终端 1 按 Ctrl+C 停止夹具。

## 本轮原始记录

2026-12-16 在已打开 A/B 的 ego Default Profile 中复测。A 网页首轮零写入且 B 保持未登录，刷新 A 后复现完整跨主机拒绝文案。手动诊断中，原生侧栏确认导入 1 条，B 刷新后实际携带唯一正确的测试 Cookie，A 保留已有同站对照。 [网页范围拒绝截图](../../artifacts/cookie-editor-page-import/ego-user-ab-20261216/06-a-exact-scope-rejection.png) · [手动导入录屏与记录](../../artifacts/cookie-editor-page-import/ego-user-ab-20261216/验收记录.md)

独立候选扩展 ID 为 `kbagbmdaendopnlojmhechjgldphdndj`，包 SHA-256 为 `3b8b7814e6467a823ab930b09eb00a888a68b5bb0fc256ca83a2c701d406465f`。逐项报告记录了实际 Profile、A/B Origin、权限、按前缀过滤的原生存储及两站 `/observe`。Chrome 主机权限缺失已复测，原生授权弹窗点「拒绝」仍为 `NOT_TESTED`，当前候选检查已有主机权限。[实际加载的 manifest](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/source/dist/development-developer/manifest.json) · [构建校验](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/build/build-development-developer.json) · [原生报告](../../artifacts/cookie-editor-page-import/cross-site-20261216/guided-ab.L0MB7B/native-final/report.json) · [历史验收](WEB-IMPORT-ACCEPTANCE.zh-CN.md)
