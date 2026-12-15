---
name: opendesk-marketplace-release-candidate
description: 为 OpenDesk 市场管理员从已审正式 Sidebar App 包构建隔离网页发行候选、保留固定历史并做候选及 HTTP 只读核验。适用于市场候选构建、固定下载验真和构建重试。
---

# 构建和核验 OpenDesk 市场发行候选

从仓库根工作。拿到项目路径、正式包路径与独立审批回执中的应用 ID、版本和 SHA-256。升级场景另取可信的完整上次站点、旧版版本和独立回执 SHA。当前机上可用一个已运行市场作为只读证据，先用 `site-build.json` 绑定同一份完整输入和 HTTP 结果。

1. 读 [发版手册的预检与候选步骤](../../../docs/architecture/browser-framework/app-market-admin-release.zh-CN.md#1-受理和预检) 并在受审输入运行 `node scripts/build-sidebar-tool.mjs <项目路径> --check-project`，已有同输入回执可复用。运行 `node scripts/build-official-tools.mjs --check`，用独立回执校验已选正式包的 ID、版本和 SHA-256，再核对审核来源、权限和站点差异。晋升正式包用原打包 Skill。
2. 在任务专用 `work/` 目录复制上一完整站点为种子，将 `OPENDESK_MARKET_SITE_OUTPUT` 指向该副本并按手册用现有 `scripts/build-market-site.mjs` 构建。保持上一站点、`dist/development` 和现有服务资源。已有签名渠道需要已批准 envelope 和公钥输入。保存与当前发布 build ID 绑定的完整种子目录清单供下一步校验。
3. 用 `node scripts/verify-market-release.mjs --site <候选目录> --package <正式包> --sha256 <审批回执摘要> --previous <版本=SHA256> --history <上一已批准catalog.json>` 读回候选。应用首版可略去 `--previous`，需要单独核验多条历史时逐条传入。渠道重建须通过 `--history` 的固定历史、下载和套装检查，另核对批准范围之外的目录变更。同一命令将 `--site` 换为 `--origin` 即可核对已运行市场的公开路由。保留构建回执、核验 JSON、已测项和待测项。相同输入重试应回到同一 build ID。同版本异字节失败时保留输出，核对原包或递增版本重新审核。
4. 以 [发行验收表](../../../docs/architecture/browser-framework/app-market-release-acceptance.zh-CN.md) 交付结果。候选就绪范围到本地构建和只读核验。正式渠道的签名、托管切换和 Chrome 正向验收按手册与真实责任人执行。在线作者上传、审核和正式上架的启用合同见 [RESERVED.md](../opendesk-marketplace-publish/RESERVED.md)。
