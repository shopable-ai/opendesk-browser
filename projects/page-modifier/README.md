# Page Modifier · 网页内容修改器

在 OpenDesk Browser「扩展」里导入本目录的 `page-modifier.opendesk-tool.json` 并完成安装审阅。按 Chrome 提示启用 OpenDesk 的 User Scripts，并核对安装审阅所示的网页模块访问范围。打开目标网页及 Page Modifier 侧栏，添加规则，然后观察网页文字变化。点击「完整管理页」可在标签页管理同一份规则。工具内的「当前网站」和「全部网站」只控制规则匹配；[收窄 Chrome 访问权限会暂停整个网页模块](TECHNICAL-DESIGN.zh-CN.md#chrome-站点访问权限)。

- [R1 需求与范围](REQUIREMENTS.zh-CN.md)
- [技术设计与已知边界](TECHNICAL-DESIGN.zh-CN.md)
- [测试、同源预览与验收](TEST-ACCEPTANCE.zh-CN.md)

在仓库根目录运行：

```sh
npm run test --prefix projects/page-modifier
npm run build --prefix projects/page-modifier
node scripts/build-sidebar-tool.mjs projects/page-modifier --check-project
```
