# OpenDesk Browser 流程图索引

[框架全景与源码入口](../README.md) · [网页 Cookie JSON 导入](../web-to-extension.zh-CN.md)

## 先看当前框架

| 要回答的问题 | 放大原图 | 读图提示 |
| --- | --- | --- |
| 项目装在哪里、谁负责执行 | [框架全景](browser-overview.svg) | 横向读一行，纵向比较 Controller、Page、Sidebar Tool。最后一行是已有网站接入。 |
| 网页发起后，谁能写入 Cookie | [本页 JSON 导入时序](cookie-page-import.svg) | 从上往下读。网页收到打开提示后，可信侧栏仍需领取原文、审阅和确认。 |

![框架全景。三类开发项目和已有网站接入共用可信侧栏、后台及按需启用的本机连接。](browser-overview.svg)

![网页 Cookie 导入时序。隔离脚本暂存内容，后台处理原文领取，用户在可信侧栏确认，Cookie 服务写入并读回。](cookie-page-import.svg)

## 原有四张图

以下保留 2026-10-14 的 SVG 原图与文件名，适合追溯旧版迁移。当时图中的虚线表示设计建议。判断现有接口时请查对应的 API 和源码。

| 原编号 | 原图 | 适合查什么 |
| --- | --- | --- |
| 图一 | [旧版 src-bex 调用链](legacy-src-bex-calls.svg) | 旧后台控制脚本、页面注入及事件转发。[旧框架说明](../legacy-src-bex-framework.md) |
| 图二 | [新版多运行世界](current-execution-worlds.svg) | Controller Worker、页面用户脚本、侧栏沙箱和后台的位置。[执行关系](../current-and-target-framework.md) |
| 图三 | [Legacy → Current 职责映射](legacy-current-mapping.svg) | 原有用途由哪个模块承接。[14 个用户场景](../legacy-to-target-map.md) |
| 图四 | [跨运行世界通信](cross-world-messaging.svg) | 网页 SDK、任务和工具消息如何转发。[跨环境通信历史核查](../page-ui-cross-world-communication.zh-CN.md) |

**图四有一项后续变化。** 现在[正式安装的独立 Page 脚本](../../../api/page-userscript.zh-CN.md#已安装-page-的固定-task-审批请求)可以请求审批预先声明的固定任务。普通网站、子帧和开发预览没有这项能力。网页 Cookie 按钮走专用导入协议，不能借它执行任意脚本。

## 追到接口和源码

- [Controller API](../../../api/controller.zh-CN.md) · [Page API](../../../api/page-userscript.zh-CN.md) · [侧栏工具 API](../../../api/sidebar-tools.zh-CN.md)
- [Browser SDK 操作定义](../../../../src/framework/sdk/browser-contract.js) · [网页 SDK 事件传输](../../../../src/framework/sdk/transport.js) · [隔离脚本转发](../../../../src/agents/page-relay.js) · [工具 iframe 通信桥](../../../../src/sidebar-tools/bridge.js)
- [框架功能树的历史快照](../framework-feature-progress-tree-20261013.zh-CN.md) · [验证范围与证据复用](../../../framework/testing-guide.md)
