# OpenDesk 应用市场网页直装

## 现在怎么装

同一局域网内的电脑可以打开 [Markdown 工作台 1.0.8 快装链接](http://192.168.28.244:43136/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1)。GrayDove 是 Chrome 扩展本体，Markdown 工作台是它侧边栏里的应用。初次装扩展和打开链接装应用是两件事。

- **已经加载 43136 配套 GrayDove**。打开快装链接即可安装符合条件的固定版本。看到「安装完成」后，可在 OpenDesk 侧边栏使用。再次打开同一链接时，已经安装的同一发行会显示已安装。
- **只有 Chrome 商店版 GrayDove**。当前快装地址面向一份不同 ID 的局域网配套扩展。参加内测时，在独立 Chrome 测试个人资料中加载配套包，再开链接。即使商店版与配套包都显示 2.0.10，也要核对扩展 ID。 [商店版实物与渠道核验](../../.runtime/market-production-20261213/README.zh-CN.md)
- **尚未安装 GrayDove**。① 下载 [43136 配套 ZIP](http://192.168.28.244:43136/downloads/GrayDove-LAN-Quick-43136.zip) 并与维护者通过可信渠道提供的 SHA-256 核对。② 解压 ZIP。③ 在专用测试资料打开 `chrome://extensions`，启用开发者模式，点「加载已解压的扩展程序」，选中含 `manifest.json` 的 `extension` 目录，确认启用且 ID 为 `ieokabonhaegodpfhdcakhdpmkdeaehk`。④ 打开快装链接。Chrome 安装扩展本体这一步需要用户操作。

**自动安装的条件。** 页面和配套扩展的地址、目标扩展 ID 必须吻合。链接指向具体应用及版本，带 `?install=1`，发行摘要与扩展内置记录一致，且应用符合自动安装范围。普通详情页、未随扩展内置的版本、同名应用换版，或包含额外权限、网页／后台组件或任务委托的版本，应点击「安装到浏览器」进入 OpenDesk 侧边栏审阅，由用户确认。已停用、卸载清理未完成或原事务结果不明时，先按页面提示管理或核对原状态。来源或摘要不匹配仍须通过相应渠道的发行核验。 [自动安装实现](../../src/marketplace/link-actions.js) · [网页交接](../../src/market-site/client.js)

**IP 或端口变化。** 当前配套构建锁定一套协议、私网 IPv4 和端口。任一项变更都要同步更新网站、配套扩展和分享链接。浏览器看到的最终地址仍须与扩展记录完全一致。局域网审阅下载另外核对扩展预置的发行 ID、版本、字节数和 SHA-256。 [通道构建](../../scripts/market-channel.mjs) · [扩展来源校验](../../src/marketplace/external.js) · [发行下载核验](../../src/marketplace/distribution.js)

## 三种方案

| 方案与状态 | 已加载 43136 配套扩展 | 只有商店版 GrayDove | 未安装 GrayDove | 地址变更与依赖 |
| --- | --- | --- | --- | --- |
| A. 局域网配套包，跨机已有实测 | 1 步，打开快装链接 | 4 步，按上方说明下载、解压、加载配套扩展、打开链接 | 同样 4 步 | 一项地址变化就要同步重配两端并重发链接。依赖同一局域网可达、可信配套制品和允许加载解压扩展的桌面 Chrome |
| B. GrayDove 内启用局域网并配对，拟议 | 有兼容新版后走首次配对。内测期间继续用 A | 更新到支持配对的同条目新版后，首次打开详情 → 在 GrayDove 确认配对 → 重开固定快装链接，约 3 步。已配对后 1 步 | 先从 Chrome 商店安装支持配对的 GrayDove，再走首次约 3 步 | 换地址后使用新链接和可信配对资料重新确认，无需为每台服务器重打扩展包。依赖新版本、可信的发行身份及实际网站访问权限 |
| C. 正式 HTTPS 市场，待部署和验收 | 先装正式商店版，再回固定详情 | 同条目更新后，合资格版本打开链接 1 步。审阅路径为开详情 → 点安装 → 在侧栏确认，3 步 | 打开详情 → 去商店点添加并确认 → 回到详情重开，首次 3 个阶段。须审阅的应用再点安装和确认 | 正式域名固定时可更换后端 IP。更换域名需要同步网站、扩展 Manifest 和通道配置，并发布同条目新版。依赖公网 HTTPS、真实商店条目和审核发布 |

**B 的权限边界。** 初次确认应在 GrayDove 工具栏或设置页进行，可用 `activeTab` 在用户主动调用后读取当前标签页。配对资料由维护者经独立可信方式提供，绑定精确地址以及允许的发行身份与摘要，保存在当前浏览器资料中，并提供撤销入口。首版可复用既有发行摘要校验。网页提供的自报摘要或 HTTP 页面内的配对码不能单独建立信任。

已配对后，可设计为在有网站访问权限时由扩展动态注册随包内容脚本，向扩展发内部消息。每次触发仍核对活动顶层文档、完整地址（含端口）、固定发行与摘要；撤销后注销对应脚本并在处理端拒绝旧授权。配套 Manifest 已声明 `scripting`、`activeTab` 和 `<all_urls>`，但 Chrome 可按站点限制访问，实际授权需在目标商店版核对。单次 `activeTab` 授权无法覆盖日后独立打开链接，补授网站访问需要用户操作。`externally_connectable` 是构建时的 Manifest 声明，运行时保存一个地址或申请主机权限都无法改变网页外部消息的准入规则。B 的内容脚本、撤销、Chrome 实测与商店审核均待实施。 [动态注册的现有实现](../../src/page-events/content-script-registration.js) · [Chrome 网页外部连接](https://developer.chrome.com/docs/extensions/reference/manifest/externally-connectable) · [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) · [Chrome scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting)

**C 的发布衔接。** 将正式 HTTPS Origin、真实扩展 ID、同 ID 的 Chrome 商店获取链接和核验日期一起填入受审配置，用它生成网站和扩展。在网页上保留「获取 GrayDove」和回到同一固定详情的路径。正式配置目前四项均为空；当前商店条目作为同条目升级的目标，正式 HTTPS 交接和安装仍待实测。 [生产通道配置](../../src/marketplace/channel-config.json) · [GrayDove 商店条目](https://chromewebstore.google.com/detail/graydove/nclbdhaenlgemeljnnieohoaneebplod) · [发布检查清单](../release/greydove/RELEASE-CHECKLIST.zh-CN.md)

## 评分与必过项

五项各 0–10 分，等权。局域网体验按配置成本及配好后打开链接的便捷程度评分，普通用户步骤从只有商店版或尚未安装出发，维护成本越低分越高。B、C 按设计目标估分。必过项独立判断，须在没有正式域名时从另一台同网设备用真实 Chrome 打开链接并读回安装记录。

| 综合排序 | 方案 | 局域网直装体验 | 普通用户步骤 | 地址变更适应性 | 正式发布衔接 | 维护成本 | 加总 / 50 | 平均 / 10 | 局域网必过项 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | B. 局域网配对 | 9 | 8 | 8 | 9 | 5 | 39 | **7.8** | 待实现、待跨机实测 |
| 2 | C. 正式 HTTPS | 0 | 10 | 10 | 10 | 8 | 38 | **7.6** | 不满足，作正式发布通道 |
| 3 | A. 局域网配套包 | 8 | 4 | 3 | 5 | 7 | 27 | **5.4** | 通过，Mac24Dev 本轮实装读回 1.0.8 |

B 的算式为 (9 + 8 + 8 + 9 + 5) ÷ 5 = 39 ÷ 5 = **7.8**。当前内测采用 A，因为它已达到局域网安装必过项。B 通过跨机验收后可减少普通内测用户的首次配置负担。C 服务正式商店用户，可与 B 的验证并行准备。

## 验收与入口收敛

1. **先交付 A。** 从 Mac24Dev 复查快装页与同端口 ZIP 均为 HTTP 200。远端下载、服务端下载和快照原件的 ZIP SHA-256 均为 `f80be581ac77d336be63e36191db8deeb4ee04a0b927ece28e63a2f5d942de73`。下方验证命令本轮输出 `quick-install`、扩展版本 2.0.10 和预期 ID。原 Chrome 回执记录了安装成功。本轮在 Mac24Dev 用同版本 Chrome for Testing 156.0.8078.4 和临时空白个人资料复跑，打开链接前无该应用记录，打开后网页显示「安装完成」，实际扩展 ID 为 `ieokabonhaegodpfhdcakhdpmkdeaehk`，从扩展存储读回 `markdown-workbench@1.0.8`。此项验证了安装，侧栏打开和实际使用可另做手测。 [原生回执](../../.runtime/market-lan-quick-20261214/native-receipt.json)
2. **维持单一运行入口。** 2026-12-14 初查时旧 43135 因并行任务短暂在线。收尾时从 Mac24Dev 复查，43133–43135 均连接失败，43136 的入口和 ZIP 为 HTTP 200。本机也仅见 43136 监听。旧快照和历史回执离线留档，内测统一分享本页的 43136 链接。
3. **再验证 B。** 用另一台同网电脑、独立资料和接近商店发行的新版，无正式域名地完成首次配对。配对后单独重开链接，直接读回正确版本并能从侧边栏打开。换 IP、换端口、撤销配对或换成未受信任的发行时，旧授权下不发生新安装；用新地址重新配对后恢复。另核对未配对、拒绝网站访问、摘要不符和须审阅应用各有可见结果。
4. **正式发布阶段验证 C。** 生产通道核验完成后，用一份只有生产商店版旧版的个人资料验证同条目更新、扩展 ID 与数据保留。再用一份没有 GrayDove 的个人资料验证从官方商店获取、回到原固定详情、快装或审阅安装。网页回执、侧栏安装结果和打开应用三者需一致。局域网的验收记录单独保留。

```bash
npm run verify:market-entry -- development \
  'http://192.168.28.244:43136/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1' \
  .runtime/market-lan-quick-20261214/extension
```
