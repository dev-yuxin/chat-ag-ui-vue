# useChatStore

基于 [chat-ag-ui-engine](https://github.com/dev-yuxin/chat-ag-ui-engine) 二次封装的 Vue 版，api 保持一致。

它是一个 Pinia store，需在已安装 Pinia 的应用中通过 `useChatStore()` 获取。消息、状态等类型定义均来自 `chat-ag-ui-engine`。

## 状态

`store.state` 是响应式的，包含以下字段：

| 字段     | 类型            | 说明                                     |
| -------- | --------------- | ---------------------------------------- |
| messages | `AGUIMessage[]` | 消息列表（用户 / 助手 / 工具 / 活动消息）；渲染绑定请用 `store.messages`，见下 |
| status   | `ChatStatus`    | 会话状态，见下表                         |
| threadId | `string`        | 会话 id，首次 send 后由服务端写入        |
| runId    | `string`        | 当前轮对话 id，RUN_STARTED 写入，结束 / 停止 / 出错时清空 |

`ChatStatus` 取值：

| 值        | 说明                       |
| --------- | -------------------------- |
| idle      | 初始 / 正常结束            |
| pending   | 发送后到收到首个事件       |
| streaming | 收到首个事件到结束         |
| stop      | 用户手动停止               |
| error     | 协议 / 网络错误            |

## 消息列表

`store.messages` 是**只读计算属性**：引擎不可变更新，每次状态变更产生新的 messages 数组，`store.messages` 始终指向最新数组，渲染列表请绑定它：

```vue
<ChatMessages :messages="store.messages" />
```

不要直接 push / splice 等修改；增删消息请用 `pushUserMessage` / `setMessages`。

## 方法

| 方法                                                       | 说明                                                                                                                   |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `send(url, payload?, method?, openWhenHidden?, credentials?, headers?)` | 发起一次 SSE 对话请求，返回 `Promise<void>`。payload 默认 `{}`，默认 `POST`、`credentials: 'include'`、`Content-Type: application/json`。一条连接只允许一轮 run，多轮对话多次 send；pending / streaming 期间重复调用会被忽略；出错时 reject 并置 `error` 态 |
| `stop()`                                                   | 终止当前请求，置 `stop` 态                                                                                             |
| `pushUserMessage(userMessage)`                             | 追加一条用户消息，发送前调用                                                                                           |
| `setArguments(messageId, toolCallId, argumentsStr)`        | 修改指定工具调用的入参（人机协作表单提交）                                                                               |
| `setMessages(messages)`                                    | 替换全部消息，如恢复历史会话                                                                                           |
| `setThreadId(threadId)`                                    | 设置会话 id                                                                                                            |
| `setStatus(status)`                                        | 手动设置状态                                                                                                           |
| `reset()`                                                  | 终止请求并清空全部状态（消息、status、threadId、runId）                                                                  |
| `registerCustomReducer(name, reducer)`                     | 注册 CUSTOM 事件的自定义规约 `(state, event) => ChatState`，按 `event.name` 分发，同名注册覆盖；未注册的 name 会抛异常并置 `error` 态 |
| `getState()`                                               | 获取当前状态对象（与 `state` 同一引用）                                                                                |

## 人机协作

工具调用渲染为表单，用户提交后用 `setArguments` 回写入参，再 `send` 继续对话：

```ts
const args = JSON.stringify({ name: name.value })
store.setArguments(message.id, toolCall.id, args)
await store.send(url, { threadId: store.state.threadId, toolCallId: toolCall.id, arguments: args })
```

完整示例见[综合案例](/guide/demo)。
