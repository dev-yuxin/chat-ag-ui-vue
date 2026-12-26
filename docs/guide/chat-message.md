# ChatMessage

单条 AGUIMessage 消息渲染，内部集成 MarkdownRender 和 ChatAttachment 。

MarkdownRender 请参见 [markstream-vue](https://github.com/Simon-He95/markstream-vue) 。

## 属性

| 属性名           | 类型                            | 默认值 | 说明   |
| ---------------- | ------------------------------- | ------ | --------------- |
| message          | AGUIMessage                     | —      | 消息对象，按 role 分发渲染 |
| hasBubble        | boolean                         | false  | 是否套气泡；附件卡片和自定义组件不受影响 |
| placement        | 'left' \| 'right'               | 'left' | 内容对齐方向 |
| customComponents | Record<string, CustomComponent> | {}     | 自定义组件映射 |
| disabled         | boolean                         | false  | 是否禁用（常用于工具） |

## 插槽

| 插槽名 | 说明                              |
| ------ | --------------------------------- |
| top    | 消息内容上方，作用域参数：message |
| bottom | 消息内容下方，作用域参数：message |

## customComponents
```ts
import { Component } from 'vue'
import { ActivityMessage, AssistantMessage, ToolCall, ToolMessage } from 'chat-ag-ui-engine'

// {toolCallName} 对应 customComponents 的键
export type ToolCallComponentProps = {
  message: AssistantMessage // 所属消息
  toolCall: ToolCall // 工具调用
  disabled: boolean // 该消息是否被禁用
}

// {toolCallName}-result 对应 customComponents 的键
export type ToolResultComponentProps = {
  message: ToolMessage // 所属消息
  content: string // 工具结果，可以是普通文本也可以是 json 字符串
  disabled: boolean // 该消息是否被禁用
}

// {activityType} 对应 customComponents 的键
export type ActivityComponentProps = {
  message: ActivityMessage // 所属消息
  content: Record<string, any> // 快照
  disabled: boolean // 该消息是否被禁用
}

export type CustomComponent =
  | Component<ToolCallComponentProps>
  | Component<ToolResultComponentProps>
  | Component<ActivityComponentProps>

```

工具组件在 toolCall 出现时即挂载，`toolCall.function.arguments` 流式追加，可能为空或不完整 JSON。自定义组件需容忍不完整入参，自行决定渲染时机（如解析成功后再渲染表单）。

## ChatMessages

AGUIMessage 消息列表渲染。默认用户消息带 bubble 靠右，其它消息靠左。

| 属性名           | 类型                            | 默认值 | 说明   |
| ---------------- | ------------------------------- | ------ | --------------- |
| messages          | AGUIMessage[]                   | —      | 消息列表，逐条按 role 分发渲染 |
| customComponents | Record<string, CustomComponent> | {}     | 自定义组件映射 |
| disabled         | boolean \| string[] \| "onlyLast" | "onlyLast"  | bool 全量禁用/启用；string[] 按 id 禁用；onlyLast 仅最后一条可用 |


| 插槽名 | 说明                              |
| ------ | --------------------------------- |
| top    | 消息内容上方，作用域参数：message |
| bottom | 消息内容下方，作用域参数：message |