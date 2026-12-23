import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  // GitHub Pages 项目页路径 https://<user>.github.io/chat-ag-ui-vue/
  base: '/chat-ag-ui-vue/',
  title: 'Chat AG UI Vue',
  themeConfig: {
    sidebar: [
      {
        items: [
          { text: 'AG-UI 协议', link: '/guide/ag-ui' },
          { text: 'useChatStore', link: '/guide/useChatStore' },
          { text: 'ChatScroll', link: '/guide/chat-scroll' },
          { text: 'ChatInput', link: '/guide/chat-input' },
          { text: 'ChatMessage', link: '/guide/chat-message' },
          { text: '综合案例', link: '/guide/demo' },
        ]
      }
    ]
  },
  vite: {
    // 组件库入口引入了 css，SSR 时需交给 vite 处理而不是 node 直接加载
    ssr: { noExternal: ['chat-ag-ui-vue'] }
  }
})
