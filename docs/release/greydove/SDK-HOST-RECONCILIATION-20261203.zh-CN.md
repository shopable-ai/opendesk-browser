# GrayDove 宿主能力与 SDK 对账 · 2026-12-04

本轮已在现有 main 安全提交固定 FingerprintJS、TabDepot 宿主发行门禁和 SDK 契约修复，使用原隔离入口生成下一实际候选，并在该 ZIP 的真实 Side Panel 完成 P1 代表闭环。**83 项批准合同与运行时对账通过；这不代表全量 Native 矩阵或 P0 全部验收完成。** 未推送、未上传商店、未开展全量正式验收。

## 1. 最终候选及复核入口

| 身份 | 实值 |
| --- | --- |
| 构建源码提交 | `792d99a8e89472fded7fa113359d31376e5d17be` |
| 版本、ZIP | GrayDove 2.0.8；[opendesk-browser-production.zip](../../../work/graydove-final-20261204-792d99a8/checked/opendesk-browser-production.zip)；5,027,945 字节 |
| ZIP SHA-256 | `8ba4507afd6032a0c4734ce5acaf0ec2b8f9dfeda751f4809593bb36b83a3aae` |
| packageHash | `74485fb8e56821d529b378c2dccc2beb672b4974eeb9d539b911f7753668a4b2` |
| FingerprintJS / MIT SHA-256 | `386b8580574061dfa38ab8076a583e4d9cd9b23574ca33652aa222b623e331b8` / `b7eeaf845cbd307fbabdde266a01c632ab9ca30d08355dbfc7acc463b5ea8ee9` |
| 随附工具 | TabDepot 1.0.3；ID `tab-shelf`；能力 `tabs.shelf` |
| 工具文件/包 SHA-256 | `cfe199853cc9cd39cdd5a0cbf57d67083c0271c1bd483ba58baa5ea2f574a563` |
| Chrome、实际扩展 ID | 156.0.8078.4；`obnpnhfbmbllfjhabdcdflkmfpdkkjej` |
| TabDepot 安装 epoch | `8e26b49f-32d9-4913-b4ea-956d00470002` |

通过 `npm run cws:package -- --check-only --commit <上述提交> --host-tool <已验1.0.3绝对路径> --out <独立目录>` 生成。随附工具经过声明 SHA 核对；不声称外部 1.0.3 JSON 来自源码提交树。隔离 npm ci/build/pack 和固定源码、最终 SW/侧栏可执行注册核验均通过。[候选身份](../../../work/sdk-graydove-final-20261204/candidate.json)、[原入口check-only回执](../../../work/sdk-graydove-final-20261204/cws-check-only.json)、[宿主回执](../../../work/sdk-graydove-final-20261204/release-host-pass.json)、[固定资源 VM 回执](../../../work/sdk-graydove-final-20261204/fingerprint-candidate.json)。checked 目录保留 build/pack、required-host-capabilities 和 host-tools，**没有 cws-release.json**，check-only 不构成商店放行。

固定 vendor 77348 字节取自此前另一台电脑实际送审 2.0.5，保留 MIT 版权、按需加载、monitoring:false/debug:false 及禁止上游 npm 混入 bundle 的门禁。维护仍走[原资源说明](../../../src/libs/README.md)与原复现脚本，未创建新打包器。

发行链提交为 2ac384de9、路径误判修复为 8d2ca9450、SDK修复/构建源码为 792d99a8e；后续证据文档提交不改变该构建身份。主工作区大量并行业务修改未批量暂存；TabDepot 当前 1.0.4/改名包、WebFlow pins、UI、AI 工具、CI workflow 等未提交改动保留。日常 watcher PID66940 及 root dist/development、dist/production、node_modules、.wxt 未由本轮覆盖。本轮隔离测试资源的清理见[清理回执](../../../work/sdk-graydove-final-20261204/native-cleanup.json)。

## 2. 批准合同、注册和消费者

唯一矩阵现在是 **83 项 = 81 项公开注册 + 2 项可信 Host-only**；实际 Registry/Facade 81 项。[矩阵命令](../../../work/sdk-graydove-final-20261204/matrix-check.json)、[冻结检查器](../../../work/sdk-graydove-final-20261204/freeze-check.json)和[原生成器一致性检查](../../../work/sdk-graydove-final-20261204/developer-check.json)均实际退出 0；1,830 项 Chromium 发现没有扩成批准名单。检查器仍拒绝伪造操作、来源字节漂移、公开 Host-only 及用批准子集隐藏真实运行时。

2026-12-03 曾未找到三项 fingerprint 公共开放的历史批准，事实保留。2026-12-04 用户明确委托 leader 选择推荐方案，本轮选择原 SDK 受控开放并登记当前决定。工具须声明 browser.fingerprint.control，apply/readback 还须声明 browser.page.environment.read，并具有原独立逐站控制/环境读取授权；Chrome 权限和真实安装身份/epoch、Origin/Document、实例围栏不变。restore 保留原控制能力要求；缺权限或未知恢复不得报告已验证恢复。三项不能接收任意 CDP、脚本、原生 ID，地理位置仍不支持。

独立审查发现 getStatus 曾忽略环境读取依赖，导致 callableNow:true 后执行拒绝。本轮在原 Registry 与 Host 状态计算中补齐依赖和站点状态，不移除授权检查。真实 Browser Fingerprint 消费者本来同时声明两项能力；其 apply/readback/restore 留在原项目。来源 SHA、精确 Schema、原生映射、生成文档和类型均同步。

[唯一执行手册](../../api/browser-sdk-execution-manual.zh-CN.md)与[唯一矩阵](../../api/browser-sdk-interface-matrix.json)继续持有合同；[逐项同候选账本](../../../work/sdk-graydove-final-20261204/candidate-operation-evidence.json)仅是证据输出。当前账本：SOURCE_WIRED 83，模块/包层 BUILD_PASS 83，有界 NODE_PASS 23，代表 NATIVE_PASS 6。每项保留权限、世界、源码/bundle、消费者和剩余原因；**没有完整 Native 矩阵 PASS**。历史 80 项 Node 缺20、Build缺21、Native缺80 独立保留；新增三项不继承旧记录。

消费者对账保留 Bookmark Manager（书签、当前页）、AI VIP Share（Cookie、网络、标签）、Cookie Editor（Cookie adapter、storage transport）、AI Proxy（受管代理）、Stay Focus（站点预算）、Browser Fingerprint（环境控制）的具体源码引用。namespace 引用不证明每个方法已消费，源码消费者不等于本候选已安装运行。TabDepot 是独立固定 service，不冒充公开 Browser SDK。

## 3. 同候选 P1 真实流程与负例

| 实际入口和动作 | 结果与边界 |
| --- | --- |
| 真实 Side Panel「扩展」导入审阅/安装 | SDK 探针和 TabDepot 1.0.3 安装后正常打开；审阅展示版本及收纳权限说明，包 SHA/能力声明核对；真实 SIDE_PANEL context 独立登记，普通扩展页仅用于产品按钮打开侧栏 |
| SDK 能力、当前页、存储、自有标签 | 从已安装沙箱调用；localhost 当前页返回 opaque refs；写读/重开读；create只新增1个正确URL，getOwned读回 |
| 工具隔离 | 另一工具同 key 为空；旧引用返回 E_TAB_REF_INVALID，无新增标签。原实例同时被关闭，故不声称独立并发租户证明 |
| Worker 重启 | 原生 stopped/running 事件可见；旧 ref 拒绝、存储保留、标签无额外变化，不要求 targetId 改变 |
| 新增环境读取能力负例 | 真实安装缺环境读取声明的探针（也未授予站点同意）；getStatus不可调用，apply返回 E_TOOL_CAPABILITY_REQUIRED；网页UA/语言/时区/视口、标签、已附加debugger目标快照均无变化。有效站点授权下的原因隔离另有Node Host用例 |
| TabDepot收纳→关闭/重开侧栏 | 两个受控HTTP网页准确保存，原标签保留；实际关闭后SIDE_PANEL contexts为空，重新打开读取同目录 |
| 单项/整目录恢复 | 单项只新增目标1页，目录仍2项；整目录只新增2页并按合同清空目录 |
| 保存失败 | 本Profile只注入一次archive写失败，从真实UI触发；持久可见错误，原标签保留、写入1次/关闭0次，1000ms有界观察无自动重试；结束恢复注入 |

[SDK原生结果](../../../work/sdk-graydove-final-20261204/p1-native.json)、[TabDepot原生结果](../../../work/sdk-graydove-final-20261204/tabdepot-p1-native.json)、[能力负例](../../../work/sdk-graydove-final-20261204/fingerprint-denial-native.json)、[工具身份/epoch/权限/context](../../../work/sdk-graydove-final-20261204/native-identity.json)。Node 使用本候选提交导出的冻结产品源码；[同候选定向Node](../../../work/sdk-graydove-final-20261204/p1-same-candidate-node.tap)、[指纹Driver/Host负例](../../../work/sdk-graydove-final-20261204/fingerprint-control-node.tap)分别保留（103项及77项通过，均零跳过）；[矩阵/生成目录测试](../../../work/sdk-graydove-final-20261204/matrix-generated.tap)15项通过，发行门禁实现和定向测试未改动，先行55项宿主/资源及12项CWS门禁测试保留；最终ZIP已另行执行原门禁。Chrome API mock 与 VM 证据不提升为 Native。

前一 8d2ca945 候选 bd049a55… 的P1先行记录留在 work/sdk-graydove-next-20261204；它未包含后续能力依赖修复，未自动迁移为本候选PASS。初期重开驱动误要求documentId变化、async轮询未正确等待及页面导航竞态已修正；最终结果按实际关闭上下文及重开读回判断，没有为驱动断言改变产品。

## 4. 逐项剩余工作与审批边界

1. **本轮公开范围审批已解决。** 原历史批准仍未核验，不追写历史。debugger敏感权限的完整发行审查、商店审核与范围放行未执行；没有cws-release回执，不提交商店。
2. **原生安全与消费者缺口逐项保留。** 除上述代表动作，其余接口行为、各消费者及权限撤销/旧Document/安装epoch/并发租户/unknown完整原生矩阵为NOT_TESTED；按83行账本逐项推进，优先实际消费者阻塞。指纹成功应用/读回/恢复及原生撤权全流程未在本候选执行。
3. **可选右键菜单未测。** 本候选没有实际原生菜单点击、拒绝/授权/撤权和反馈证据；旧d86候选菜单反馈断言失败继续保留，不提升为PASS。Node权限/失败/不重放负例单列。
4. **发行与兼容范围延期。** 商店ID nclbdhaenlgemeljnnieohoaneebplod原位升级、最低Chrome138/稳定版矩阵、完整Native配对、全仓CI/正式验收、评分和商店上传均未执行。未改并行workflow为已接通：其check-only仍缺匹配--host-tool材料。

## 5. 历史身份保留

旧owner候选源码09ca846640858108f8bb701cd20b841fb235f724，ZIP d86efa7a5cf91a6bcebd92e14a2777d168766db8299b76e23a0167170bdff1bf，packageHash d60e3114263c43aafaccb03e02fe712202566863ce92973fbab1789bd79b7a9c；其FingerprintJS为41925233…、78409字节，不能冒充新固定资源。旧证据在 work/sdk-graydove-audit-20261203、work/tabdepot-graydove-2.0.8.Xu6G60 原样保留。本报告按最新范围更新，不改变旧goal paused/未完成的实读事实；当前chat独立承担本轮结果。
