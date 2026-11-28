# Page Modifier · 网页内容修改器

在 OpenDesk Browser「扩展」里导入本目录的 `page-modifier.opendesk-tool.json` 并完成安装审阅。在 Chrome 启用此 OpenDesk 扩展的 User Scripts 支持，并按需批准目标网站；工具中的「全部网站」只表示匹配已获准的网页。打开目标网页及 Page Modifier 侧栏，添加规则，然后观察网页文字变化。点击「完整管理页」可在标签页管理同一份规则。

- [R1 需求与范围](REQUIREMENTS.zh-CN.md)
- [技术设计与已知边界](TECHNICAL-DESIGN.zh-CN.md)
- [测试、同源预览与验收](TEST-ACCEPTANCE.zh-CN.md)

在仓库根目录运行：

```sh
npm run test --prefix projects/page-modifier
npm run build --prefix projects/page-modifier
node scripts/build-sidebar-tool.mjs projects/page-modifier --check-project
```
