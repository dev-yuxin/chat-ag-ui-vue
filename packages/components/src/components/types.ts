import type { Component } from 'vue'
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
