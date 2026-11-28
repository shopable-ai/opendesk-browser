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

0.1.3 在同一 Chrome 会话经真实审阅更新，未扩大 Chrome grants。升级后新文档复验通过：规则保留、默认域名、侧栏新增与串联替换、自定义点击控件恢复且原处理器收到可信点击、本站暂停与恢复、PC 入口与规则读回、网页刷新后自动替换。0.1.4 同会话更新后，复验了串联、捕获组、精确域名、交互控件恢复及两端读取同一份规则。

0.1.6 升级前已打开的旧文档返回通用 `E_PAGE_AUTHORIZATION`，界面提示检查权限并在刚更新的情况下刷新；专用的 `E_APP_PAGE_RELOAD_REQUIRED` 回执标记 `NOT_TESTED`。Chrome 的网站访问控件仅完成只读核查，未在既有宽授权下找到仅撤目标站点的入口，未执行原生单站撤权（`NOT_TESTED`）。原运行进程只提供会清理 Profile 的退出入口，没有保留同一 Profile 的重启入口；保存回执后已正常退出并清理。整浏览器同 Profile 重启回读为 `NOT_TESTED`。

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

本机 Node 日志和预览位于仓库的 `artifacts/sidebar-tools/page-modifier/`。最终候选原生回执为其 `native-evidence/0.1.6-native.json`，权限界面只读核查为 `native-evidence/chrome-site-access-assessment.json`，会话退出回执为 `native-evidence/chrome-session-cleanup.json`。各步骤以对应候选的 SHA 及回执中的检查项为准。

## 0.1.6 独立复评

| 维度 | 分数 | 复评依据 |
| --- | ---: | --- |
| 产品需求完整度 | 98 | 控件排除、切站提示与无适用规则状态均已修复并有回归证据。 |
| 交互设计 | 98 | 两个管理界面共用规则，区分站点设置、实际规则与已知失败；同源预览已实际点击。 |
| 技术架构 | 95 | 正则执行有界、节点身份与存储冲突处理明确；积压恢复、独立轮询与 `designMode` 状态存在[已知限制](TECHNICAL-DESIGN.zh-CN.md)。 |
| 代码质量 | 95 | 独立复查未发现阻断问题，定向行为测试均通过。 |
| 测试覆盖与真实验收 | 92 | 最终 SHA 有真实核心回执；无整浏览器重启、Chrome 单站撤权和专用旧文档提示回执。 |
| 安全性与权限设计 | 93 | 未发现 Authority 绕过，最终更新未扩大授权；实际 Chrome 单站撤权仍缺证据。 |

算术平均 `571 ÷ 6 = 95.17`。测试与真实验收、安全与权限两项低于 95，R1 完整验收未通过。仍需在可保留同一测试 Profile 的环境里完成一次关闭及重新启动回读，并用真实 Chrome 权限操作补齐撤权证据；专用升级提示需在旧文档实际返回对应错误时验证。现有核心流程无需重复安装或重跑来补分。
