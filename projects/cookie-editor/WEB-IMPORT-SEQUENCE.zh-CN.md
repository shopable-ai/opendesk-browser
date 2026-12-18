# Cookie Editor 网页导入时序提案

当前通用入口从网页发起，默认由用户在可信侧栏确认。下方两个时序均为设计提案。 [现有接入](WEB-IMPORT.zh-CN.md)

## JSON 单次传输，侧栏确认

沿用 `opendesk.cookie-import.v1` 和固定工具 ID `cookie-editor`。后台暂存一份规范化批次，侧栏通过草稿 ID 确认这一批内容。

```mermaid
sequenceDiagram
    actor U as 用户
    participant P as 网页
    participant R as 扩展内容脚本
    participant H as OpenDesk 后台
    participant S as 可信侧栏
    participant C as Chrome Cookie API

    U->>P: 点击「导入本页 Cookie」
    P->>R: 固定协议标记和本页 JSON
    R->>H: 提交一次 JSON 快照
    H->>S: 沿用原点击手势打开侧栏
    H->>H: 校验并冻结批次，绑定原文档和工具
    S->>H: 读取待确认草稿
    H-->>S: 草稿 ID、来源和条数
    alt 用户确认且草稿仍有效
        U->>S: 点击「确认导入」
        S->>H: 确认草稿 ID
        H->>H: 复核页面、工具实例和授权，一次性消费草稿
        H->>C: 调用现有批量写入，逐条查重并读回
        C-->>H: 原生结果
        H-->>S: 显示核实写入数和跳过数
    else 取消、过期或复核失败
        H->>H: 作废草稿
    end
```

## 已授权站点单击导入

首次由用户在可信界面授权某个站点使用「单击导入」。授权绑定站点来源和允许的字段及取值，可随时撤销。以后输入符合授权时，用户只点击网页按钮一次，侧栏直接显示执行结果。

网页控制按钮文案和 JSON。真实点击能证明用户操作过页面，具体同意的写入范围来自先前的可信授权。每次执行仍要复核当前文档、Cookie Editor 写权和授权范围。

```mermaid
sequenceDiagram
    actor U as 用户
    participant P as 网页
    participant R as 扩展内容脚本
    participant H as OpenDesk 后台
    participant S as 可信侧栏
    participant C as Chrome Cookie API

    Note over U,S: 首次在可信界面授权该站单击导入
    U->>P: 点击「导入本页 Cookie」
    P->>R: 固定协议标记和本页 JSON
    R->>H: 提交一次 JSON 快照
    H->>S: 用原点击手势打开侧栏展示进度
    H->>H: 核对原文档、写权和单击授权范围
    alt 匹配已有单击授权
        H->>C: 调用现有批量写入，逐条查重并读回
        C-->>H: 原生结果
        H-->>S: 显示核实写入数和跳过数
    else 无单击授权或输入超出其范围
        H-->>S: 按普通入口校验，符合其规则时进入侧栏审阅
    end
```

两条流程使用同一批量写入接口和可信回执。收到未知回执时，用户先核对实际记录，再决定是否重新发起。
