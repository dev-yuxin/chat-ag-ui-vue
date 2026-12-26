import type { App } from 'vue'
import { MarkdownRender } from 'markstream-vue'
import ChatScroll from './components/chat-scroll.vue'
import ChatAttachment from './components/chat-attachment.vue'
import ChatAttachments from './components/chat-attachments.vue'
import ChatInput from './components/chat-input.vue'
import ChatMessage from './components/chat-message.vue'
import ChatMessages from './components/chat-messages.vue'
import './styles/index.scss'

export { ChatAttachment, ChatAttachments, ChatInput, ChatMessage, ChatMessages, ChatScroll, MarkdownRender }
export { useChatStore } from './store/useChatStore'
export type { AttachmentFile } from './components/types'


export default {
  install(app: App) {
    app.component('ChatScroll', ChatScroll)
    app.component('ChatAttachment', ChatAttachment)
    app.component('ChatAttachments', ChatAttachments)
    app.component('ChatInput', ChatInput)
    app.component('ChatMessage', ChatMessage)
    app.component('ChatMessages', ChatMessages)
    app.component('MarkdownRender', MarkdownRender)
  }
}