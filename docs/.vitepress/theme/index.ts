import DefaultTheme from 'vitepress/theme'
import { createPinia } from 'pinia'
import ChatAgUI from 'chat-ag-ui-vue'
// lib 产物的 js 不含 css，需显式引入组件库样式
import 'chat-ag-ui-vue/style.css'
// 修正 VitePress .vp-doc 表格样式对 demo 内 markstream 表格的覆盖
import './custom.css'
import type { Theme } from 'vitepress'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.use(createPinia())
    app.use(ChatAgUI)
  }
} satisfies Theme