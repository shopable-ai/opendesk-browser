# Markdown Viewer · Markdown 实时阅读器 R1.2

任务：OD-MARKDOWN-VIEWER-REAL-BROWSER-ACCEPTANCE-R1.1

目标：用户直接打开本地 .md / .markdown，AI 或编辑器保存后原地址自动更新 HTML；不修改文件、不运行本地服务、不上传文档。此项目为 OpenDesk 内置可信内容入口，不是独立编辑器或独立扩展。

## 使用

1. 按仓库根目录现有构建流程生成并加载 OpenDesk MV3 扩展。
2. Chrome 打开 chrome://extensions；Edge 打开 edge://extensions；进入本扩展详情并开启「允许访问文件网址」。
3. 直接打开 file:///.../example.md。阅读器提供目录、原文、更新开关、状态、宽度、主题和代码复制。
4. 在外部编辑器保存，前台每秒检测；内容相同不重绘，失败保留旧文并重试。第一次无法渲染时仍可阅读原文。后台暂停，切回立即读取。权限被关闭时可在扩展选项页检查并按提示恢复。

打开 [Markdown 格式指南](examples/markdown-format-guide.zh-CN.md) 试读。请在已允许访问文件网址的 Chrome 或 Edge 中通过 ⌘O（macOS）或 Ctrl+O（Windows/Linux）打开本地文件；保留项目目录结构，以便相对链接和图片正常显示。试验保存刷新时请使用副本。

## 为什么随浏览器扩展交付

Markdown Viewer 是一个**独立维护、随 OpenDesk 交付的第一方内置功能**。它的入口是用户打开本地文件，不是用户打开侧栏。业务源码、样式、解析器、测试和预览都在本项目；OpenDesk 只负责把它编译、接入浏览器并提供权限状态。R1.2 是阅读器的功能版本，Chrome/Edge 管理页显示的是整套 OpenDesk 扩展的版本。

| 问题 | 当前边界 |
| --- | --- |
| 谁负责自动打开？ | [浏览器 Manifest](../../manifest.json) 在本地文件的顶层页面接入[独立内容脚本入口](../../src/entrypoints/markdown-viewer.js)。[阅读器](src/view.js)核对 Markdown 路径、纯文本类型和页面结构，再用页面已加载的文本做首屏渲染。网页和原始地址保持在同一标签。 |
| 谁读取外部保存后的内容？ | 阅读器通过既有 [OpenDesk 后台入口](../../src/sw.js)调用本项目的[只读服务](src/service.js)。消息不携带文件路径；服务从浏览器提供的发送者信息取得地址，确认文件访问已授权，读取前后都核对标签仍是同一份活动文档。无需额外本机服务，也不给普通工具开放任意本地读文件接口。 |
| 谁负责样式、目录和实时更新？ | 都由本项目负责。前台最多一个在途读取，按约 1 秒间隔检查，内容不变就不重绘；切到后台暂停，切回立即检查。解析器和高亮代码在专用内容脚本里，后台只做必要的文件读取。 |
| 构建与设置为什么有接线？ | 构建声明固定脚本及其来源校验；扩展设置页显示 Chrome/Edge 的文件访问状态。两处都不维护 Markdown 渲染规则。Chrome/Edge 的文件访问开关作用于整套扩展；阅读器的「暂停更新」只暂停当前阅读会话，不等于撤销该授权。 |

普通侧栏应用适合「主动打开工具，再选文件」，也可独立导入和升级。但当前沙箱合同不提供「用户打开本地 Markdown 时自动接管并持续读取同一文档」的入口。单独做一个 Chrome/Edge 扩展也能达到类似体验，仍须单独安装和授权、维护另一套发布；只有需要脱离 OpenDesk 或单独升级时，这个代价才有意义。

**性能取舍。** 内置的主要收益是操作更少，首屏直接使用浏览器已经加载的文本。独立 Chrome 扩展也能采用同一条执行路径，没有证据表明内置本身更快。普通 HTTP(S) 页不会加载阅读器脚本；现有清单则会在允许访问的本地文件顶层匹配该脚本，其他本地文件由入口判定后退出。这是当前可进一步测量的额外成本。[已有双浏览器验收](ACCEPTANCE-R1.1.zh-CN.md)衡量的是保存到呈现和阅读位置，没有比较开关阅读器时的网页启动、CPU 或内存。

**后续设计。** 保持「项目拥有业务、浏览器拥有入口和权限」的边界。若需要独立管理，优先在现有设置里增加阅读器自己的启停，并验证关闭后停止渲染和读取、恢复后能重新打开原文件；它与 Chrome/Edge 的整套扩展文件授权分开。性能优化先量首屏、非 Markdown 本地文件和前后台读取次数；若非 Markdown 本地页的注入开销明显，再评估先运行轻量判定、只给合格的页面加载解析器，保留现有地址、权限、文件名和真实浏览器兼容性。只有第二个功能也需要同样受限的本地文档读取时，才评估提取公共接口。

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

- R1.2 新增中文格式指南，覆盖只读待办和可横向滚动的 GFM 表格；修复文末章节无法对齐窗口顶部时的目录高亮与保存后阅读位置恢复。阅读器随 OpenDesk 浏览器扩展编译，使用其 MV3 `manifest.json`，没有独立可导入的工具 JSON。
- R1.1 修复了首次渲染失败时原文消失、任务列表复选框重复和带片段地址的初读位置回退；限制渲染节点数，代码复制反馈显示在对应代码块旁。
- 新版本超过渲染上限时，上次可读正文仍可浏览，「原文」显示最新文本。实时更新继续检查文件，内容不变时不重复执行已知无法完成的渲染。
- 目标、边界及验收清单见 [需求基线](REQUIREMENTS.zh-CN.md)；浏览器、构建、评分和原件限制见 [R1.1 验收记录](ACCEPTANCE-R1.1.zh-CN.md)。
