# AG-UI 协议
## 什么是 AG-UI 协议

AG-UI（Agent-User Interaction Protocol）是一个开放的事件流协议，标准化 **AI Agent 后端与前端 UI 之间的实时通信**，由 CopilotKit 团队发起。本组件库即基于该协议构建。

它与 MCP（Agent ↔ 工具）、A2A（Agent ↔ Agent）互补，补上「Agent ↔ 用户界面」这一层：后端输出统一格式的事件，任何兼容的前端都能渲染，无需为每个 Agent 框架单独适配。

Agent 每次运行（run）通过 HTTP + SSE 向前端推送一串带类型的 JSON 事件，前端按事件增量更新 UI。核心事件：

- **生命周期**：`RUN_STARTED` / `RUN_FINISHED` / `RUN_ERROR`
- **文本消息**：`TEXT_MESSAGE_START` → `TEXT_MESSAGE_CONTENT`（流式增量）→ `TEXT_MESSAGE_END`
- **工具调用**：`TOOL_CALL_START` / `TOOL_CALL_ARGS` / `TOOL_CALL_END`，工具可在前端执行，结果回传 Agent

由此支撑流式聊天、Agent 与 UI 共享状态、生成式 UI、人机协作（用户确认后继续）等交互。

详见 [AG-UI 官方文档](https://docs.ag-ui.com)。

## chat-ag-ui-engine
[chat-ag-ui-engine](https://github.com/dev-yuxin/chat-ag-ui-engine) 是一个框架无关的精简版 AG-UI SDK，保留核心 Event 和 Message ，已可覆盖大部分业务场景。可集成进 Vue / React 等框架。所有类型定义与消息规约请参见 [chat-ag-ui-engine](https://github.com/dev-yuxin/chat-ag-ui-engine) 。

## chat-ag-ui-vue
chat-ag-ui-vue 是对其 Vue 版组件库封装，包含常用聊天界面组件，且不依赖任何第三方组件库（如 element-plus 等，文件上传等功能需要你用插槽自己实现）。 Markdown 流式渲染集成了 [markstream-vue](https://github.com/Simon-He95/markstream-vue) 。

## 快速开始

### 安装

```bash
npm install chat-ag-ui-vue
```

还需安装以下 peer 依赖（项目中已有则跳过）：

```bash
npm install vue pinia markstream-vue
```

### 引入样式与 Pinia

组件样式不会自动注入，需在入口文件手动引入；`useChatStore` 基于 Pinia，需先注册：

```ts
// main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'chat-ag-ui-vue/style.css'
import App from './App.vue'

createApp(App).use(createPinia()).mount('#app')
```

组件使用请参见[综合案例](/guide/demo)。
