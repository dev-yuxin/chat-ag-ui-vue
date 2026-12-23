## chat-ag-ui-engine
[chat-ag-ui-engine](https://github.com/dev-yuxin/chat-ag-ui-engine) 是一个框架无关的精简版 AG-UI SDK，保留核心 Event 和 Message ，已可覆盖大部分业务场景。可集成进 Vue / React 等框架。所有类型定义与消息规约请参见 [chat-ag-ui-engine](https://github.com/dev-yuxin/chat-ag-ui-engine) 。

## chat-ag-ui-vue
chat-ag-ui-vue 是对其 Vue 版组件库封装，包含常用聊天界面组件，且不依赖任何第三方组件库（如 element-plus 等，文件上传等功能需要你用插槽自己实现）。 Markdown 流式渲染集成了 [markstream-vue](https://github.com/Simon-He95/markstream-vue) 。

npm workspaces monorepo：

- `packages/components`：组件库（vite + vue3 + pinia + ts + scss），发布名 `chat-ag-ui-vue`
- `docs`：vitepress 文档站（private，不发布）

## 常用命令

```bash
npm install        # 安装依赖（.npmrc 已配置阿里镜像源）
npm run dev        # 构建组件库后启动文档站
npm run build      # 只构建组件库
npm run docs:build # 构建文档站
```

修改组件源码后需重新 `npm run build`，文档站消费的是构建产物。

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

组件使用请参见[文档站](https://dev-yuxin.github.io/chat-ag-ui-vue/)。