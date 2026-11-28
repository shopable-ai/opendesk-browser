# Markdown Viewer · Markdown 实时阅读器 R1.1

任务：OD-MARKDOWN-VIEWER-REAL-BROWSER-ACCEPTANCE-R1.1

目标：用户直接打开本地 .md / .markdown，AI 或编辑器保存后原地址自动更新 HTML；不修改文件、不运行本地服务、不上传文档。此项目为 OpenDesk 内置可信内容入口，不是独立编辑器或独立扩展。

## 使用

1. 按仓库根目录现有构建流程生成并加载 OpenDesk MV3 扩展。
2. Chrome 打开 chrome://extensions；Edge 打开 edge://extensions；进入本扩展详情并开启「允许访问文件网址」。
3. 直接打开 file:///.../example.md。阅读器提供目录、原文、更新开关、状态、宽度、主题和代码复制。
4. 在外部编辑器保存，前台每秒检测；内容相同不重绘，失败保留旧文并重试。第一次无法渲染时仍可阅读原文。后台暂停，切回立即读取。权限被关闭时可在扩展选项页检查并按提示恢复。

## 可交互预览

下载 preview/index.html 并直接在浏览器打开，无需服务器。底部测试区模拟保存、删除/恢复及权限变化；正文、目录、主题和更新逻辑使用与正式阅读器同一源代码。预览不读取任何本地文件，不能代替浏览器验收。

修改源文件后在仓库根目录执行：

    node projects/markdown-viewer/preview/build.mjs

## 测试

    node --test projects/markdown-viewer/tests/core.test.mjs
    node --test projects/markdown-viewer/tests/render.test.mjs

后者依赖根仓库现有 jsdom。完整构建按根 package.json 与 AGENTS.md；真实浏览器可执行：

    python3 projects/markdown-viewer/tests/browser-smoke.py /absolute/path/to/unpacked-extension /absolute/path/to/Chrome --evidence artifacts/markdown-viewer/r1.1/chrome
    python3 projects/markdown-viewer/tests/browser-smoke.py /absolute/path/to/unpacked-extension /absolute/path/to/Edge --edge --evidence artifacts/markdown-viewer/r1.1/edge

脚本需要 Python Playwright 1.61 或更新版本和可加载未打包扩展的 Chrome/Edge。它只写临时 Markdown，使用一次性浏览器配置，并在扩展管理页实际切换文件授权和启停。剪贴板用浏览器内粘贴逐字核对；T17/T21 启动有界面的独立配置验证真实标签切换，因此运行时需协调桌面焦点。结果 JSON 和截图保存到指定目录。

## 当前交付状态

- R1.1 修复了首次渲染失败时原文消失、任务列表复选框重复和带片段地址的初读位置回退；限制渲染节点数，代码复制反馈显示在对应代码块旁。
- 新版本超过渲染上限时，上次可读正文仍可浏览，「原文」显示最新文本。实时更新继续检查文件，内容不变时不重复执行已知无法完成的渲染。
- 目标、边界及验收清单见 [需求基线](REQUIREMENTS.zh-CN.md)；浏览器、构建、评分和原件限制见 [R1.1 验收记录](ACCEPTANCE-R1.1.zh-CN.md)。
