# OpenDesk App Factory · 研发与分发合规门槛 R2

> 目的：在宿主小应用、独立 Chrome/Edge 扩展和云服务之间做正确选择；不是商店政策法律意见。

## 1. 形态选择

|选择|适用条件|不适用条件|
|---|---|---|
|OpenDesk 宿主小应用|主要价值依赖 OpenDesk SDK/Side Panel/统一 UI；目标用户已是 OpenDesk 用户；内部/早期验证|必须独立获客、必须在其他浏览器生态独立安装|
|独立 Chrome/Edge 扩展|单一明确用途、独立市场搜索需求、权限可显著裁剪、无需依赖 OpenDesk 私有 Host|必须复制整个宿主权限；核心功能依赖未公开 API 或远程执行代码|
|宿主+独立双发行|同一核心产品确有两类用户，核心逻辑可共享、适配层隔离，分别构建、权限、隐私声明、商店包|只为了扩大安装量而双发；两个版本无法独立测试/更新|
|云服务|确有跨设备、团队协作、定时运行或规模化数据处理需求，且付费能覆盖服务成本|仅为增加账号系统、遥测或远程配置而云化|

## 2. 必须逐项验证

1. **单一用途**：商店描述、用户任务、界面和权限是否指向同一核心目的；不可把平台门户/多工具集合包装成单用途扩展。
2. **最小权限**：从零生成独立 manifest；禁止直接复制 OpenDesk 主 manifest 的 all_urls、debugger、cookies、proxy、webRequest、nativeMessaging 等权限。每个权限写出对应用户动作、替代方案和撤销路径。
3. **远程代码**：不得默认远程加载或执行未随审核包提交的可执行逻辑；远程数据/配置与远程代码严格区分。任何动态脚本、eval/new Function、远程模块和解释执行均需单独审查当前商店政策。
4. **重复内容**：不得把相同功能、相同 UI 或轻微改名的多个扩展作为规模化上架策略；每个产品须有独立用户任务、独立描述和可验证差异。
5. **构建隔离**：每个产品固定源目录、依赖锁、manifest、权限快照、构建产物 SHA、SBOM/许可证清单、测试回执；不得把宿主开发权限带进发行包。
6. **更新**：更新前检查版本、来源、签名/摘要、权限差异、变更说明；失败回滚；用户可暂停或撤销；禁止静默扩大权限。
7. **账号授权**：默认本地优先；云账号按目的收集最少字段；OAuth scope 最小化；撤回同意后停止采集/同步并提供数据导出/删除策略。
8. **数据与遥测**：分析默认关闭或明确同意；不得收集网页正文、表单、凭据或完整 URL 作为默认遥测；提供关闭与删除路径。
9. **安全与供应链**：依赖锁定、漏洞扫描、许可证、构建可复现、来源可追溯；远程配置不能绕过已审核的功能边界。

## 3. R2 对现有架构的裁决

- 当前主 manifest 是宿主完整能力集，不是可发行的最小权限模板。
- 现有 build/pack/verify 和小应用构建脚本可作为参考，但独立扩展构建隔离、权限裁剪和商店审核状态未由本轮实际执行证明。
- 不批准为了 App Factory 重构通用安装器、SDK 或动态分发。
- 在两个真实独立产品消费者提出相同缺口前，不启动通用裁剪构建系统。
- 第一批仅以 OPP-022/OPP-024/AF-AI-PROMPT 的用户实验为先；如需独立分发，先做一个最小 manifest 原型并逐项审查。

## 4. 审查依据入口

Chrome Web Store Developer Program Policies: https://developer.chrome.com/docs/webstore/program-policies/  
Chrome extension MV3 migration / remote hosted code: https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code  
Microsoft Edge Add-ons policies: https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/policies  
Microsoft Edge extension manifest permissions: https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/developer-guide/manifest-permissions
