# Page Modifier R1 验收记录

按 [R1 需求](REQUIREMENTS.zh-CN.md) 验收。模拟预览、原生安装和真实网页运行分别取证。

| 验证 | 已观察到的结果 |
| --- | --- |
| Node 与 jsdom | 0.1.6 共 51/51：规则 7/7、DOM 与网页运行时 23/23、管理界面与存储 21/21。覆盖增量 DOM、原文所有权、读取超时与迟到响应、结构变更洪峰、两端管理、CAS、草稿及保存失败。验证了键盘与指针控件保留文字、同名规则的排序回执、加载中和无适用规则的状态、切站清除旧提示、SPA 的迟到状态回执。 |
| 平台定向回归 | 组合包 11/11、路由来源 1/1；Page Module 安装和延迟激活测试 100/104，4 项已有伴随模块用例失败，见下文。 |
| ego 交互预览 | 0.1.2（TaskSpace 89）点击验证 360px 侧栏、864px 管理页、空状态、搜索、共享捕获规则和保存失败提示。0.1.6（TaskSpace 91）通过实际点击新增普通规则，预览 `Apple Apple → OpenAI OpenAI`（2 个匹配），保存后在侧栏与 PC 管理页读回同一规则，并通过 PC 搜索找到规则。两次均使用模拟存储与权限，已释放 TaskSpace。 |
| 正式包 | `page-modifier` 0.1.6，Page revision 7，103,529 字节；原打包器生成、验证、晋升及逐字节检查通过。SHA-256：`cd4aa8ec63d1cd76819487f2187f396db898418a7a6e60bdf902223bb82310f2`。 |
| 真实 Chrome 安装 | 隔离 production 的 Chrome for Testing 155.0.8059.39，扩展 ID `iiggafpldemobchglcldjajfbjocopni`。0.1.0 经真实 Side Panel、Chrome User Scripts 同意和 OpenDesk 安装审阅。最终 0.1.6 从 0.1.4 经同一入口审阅更新，审阅页、安装回读与正式包 SHA 一致；Chrome 权限未增加，新网页模块注册成功。 |
| 真实网页闭环 | 0.1.1 在升级后新打开的文档通过：规则串联和换序、PC 搜索与编辑、侧栏读回、禁用与删除、本站和全局暂停、保留网页新内容、动态新增、SPA、编辑区排除、跨域名和捕获组、关闭侧栏后继续运行、刷新仍生效。最终 0.1.6 对应 SHA 复验通过：既有链式及捕获规则、精确 hostname、初始和动态键盘及指针控件排除、网站暂停恢复原文及继续应用（同一文档）、侧栏和 PC 同读三条保留规则。回执状态为 `CORE_PASS`，完整验收仍有缺项。 |
| Chrome 重启持久化 | 最终 0.1.6 在隔离 Profile 经原安装入口安装，两个测试域名各保存一条规则。完整退出 Chrome 后只重启一次；启动进程 PID 从 83755 变为 83996，Profile 路径、设备和 inode 均相同。重开两个本地网页，各自在新文档自动替换，侧栏读回同样的两条规则。回执：`PERSISTENCE_PASS`。 |
| Chrome 网站访问撤权 | 在该次重启后的现有会话，从「在所有网站上允许」改为只允许两个本地测试地址。原先已替换的两个文档都在原 token 内恢复。Chrome 两处授权最初均为真，移除 127.0.0.1 后回读为假、localhost 仍为真；新打开的两处网页均显示原文。网页模块按整段安装审阅范围停止，保留地址未继续运行。回执：`CHROME_WITHDRAWAL_FAIL_CLOSED`，详见[权限边界](TECHNICAL-DESIGN.zh-CN.md#chrome-站点访问权限)。 |

0.1.3 在同一 Chrome 会话经真实审阅更新，未扩大 Chrome grants。升级后新文档复验通过：规则保留、默认域名、侧栏新增与串联替换、自定义点击控件恢复且原处理器收到可信点击、本站暂停与恢复、PC 入口与规则读回、网页刷新后自动替换。0.1.4 同会话更新后，复验了串联、捕获组、精确域名、交互控件恢复及两端读取同一份规则。

0.1.6 升级前已打开的旧文档返回通用 `E_PAGE_AUTHORIZATION`，界面提示检查权限并在刚更新的情况下刷新。`E_APP_PAGE_RELOAD_REQUIRED` 指同一安装令牌下仍存在上一浏览器会话的旧执行；普通包升级不符合该条件。专用提示在真实 Chrome 标为 `NOT_TESTED`。网页中修改规则、禁用或暂停时，不依赖该提示，也不要求刷新。

前一轮更广的框架测试 167/174：四项 companion/User Scripts fixture、三项开发与侧栏布局断言未通过。`app:update` 发布命令另因 48px header 样式断言失败中止：CSS 和断言与本轮起始 HEAD 字节相同，该断言在其 HEAD 对象也失败。随后完成项目、受影响平台和路由回归，通过同一打包器显式晋升；`app:update -- page-modifier --check` 返回 `ALREADY_CURRENT`。定向回归结果只覆盖表中范围。

在仓库根目录运行：

```sh
npm run test --prefix projects/page-modifier
node --test --test-name-pattern 'Page Modifier admits' tests/environment/bundle-provenance.test.mjs
node scripts/build-sidebar-tool.mjs projects/page-modifier --check-project
node scripts/preview/build-preview.mjs --tool page-modifier --surface side-panel --scenario empty --theme light --width 360 --out artifacts/sidebar-tools/page-modifier/preview.html
```

正式浏览器测试使用独立源码快照生成的 production 产物和对应构建回执，拒绝共享 `dist`。传入正式包 SHA-256；驱动使用原 Chrome 开关和原 OpenDesk 安装审阅。一个会话完成日常流程，只为验证关闭浏览器后回读规则而重启一次：

```sh
node projects/page-modifier/tests/chrome-acceptance.mjs \
  "$CFT_BINARY" "$ISOLATED_PRODUCTION" "$NEW_EVIDENCE_DIRECTORY" \
  projects/page-modifier/page-modifier.opendesk-tool.json \
  "$PRODUCTION_BUILD_RECEIPT" "$REVIEWED_PACKAGE_SHA256"
```

只需验证整浏览器重启时，可以在上述命令末尾加 `--persistence-only`。此模式安装同一个受审阅包，创建两条规则，在同一隔离 Profile 重启一次并回读；不重复一般浏览器流程。

本机 Node 日志和预览位于仓库的 `artifacts/sidebar-tools/page-modifier/`。`native-evidence/` 中保存 `0.1.6-native.json`（最终包核心闭环）、`0.1.6-chrome-restart-persistence.json`（规则与网页重启回读）、`0.1.6-chrome-restart-launcher.json`（进程与 Profile）及 `0.1.6-chrome-site-withdrawal.json`（原生撤权）。Chrome 隔离会话已正常退出并清理 Profile。各步骤以对应候选的 SHA 和回执中的检查项为准。

## 0.1.6 独立复评

| 维度 | 分数 | 复评依据 |
| --- | ---: | --- |
| 产品需求完整度 | 98 | 控件排除、切站提示与无适用规则状态均已修复并有回归证据。 |
| 交互设计 | 98 | 两个管理界面共用规则，区分站点设置、实际规则与已知失败；同源预览已实际点击。 |
| 技术架构 | 95 | 正则执行有界、节点身份与存储冲突处理明确；积压恢复、独立轮询与 `designMode` 状态存在[已知限制](TECHNICAL-DESIGN.zh-CN.md)。 |
| 代码质量 | 95 | 独立复查未发现阻断问题，定向行为测试均通过。 |
| 测试覆盖与真实验收 | 94 | Tesla：最终 SHA 的核心流程和同 Profile 重启通过；保留 Chrome 授权的对照站也停止运行，专用旧文档分支未触发，平台回归非全绿。 |
| 安全性与权限设计 | 94 | Sagan：真实撤权后停止替换并恢复两份旧文档，最终更新未扩大授权；授予与撤销的粒度、专用旧文档分支、极端 DOM 积压时的恢复边界仍有缺项。 |

算术平均 `574 ÷ 6 = 95.67`。测试与真实验收、安全与权限两项低于 95，R1 尚未达到完整验收门槛。要让保留授权的站点继续运行，需要 Page Authority 支持在已审阅范围内按站点生效和撤销，再用同一轮 Chrome 测试同时验证撤销站和保留站。专用旧文档提示需待 Chrome 自然产生对应旧执行时验证。已通过的核心流程和重启无需重复执行。
