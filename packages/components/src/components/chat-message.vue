<template>
  <div class="chat-message" :class="{ 'is-right': placement === 'right' }">
    <slot name="top" :message="message" />
    <div class="chat-message__body">
      <!-- UserMessage：文本直接渲染，image/document 用附件卡片 -->
      <template v-if="message.role === 'user'">
        <template v-for="(item, i) in userContents" :key="i">
          <div v-if="item.type === 'text'" class="chat-message__text" :class="{ 'is-bubble': hasBubble }">
            {{ item.text }}
          </div>
          <ChatAttachment v-else :url="item.source.value" :filename="item.metadata?.filename ?? ''"
            :mimetype="item.metadata?.mimeType || (item.type === 'image' ? 'image/' : '')"
            :size="item.metadata?.size ?? 0" />
        </template>
      </template>
      <!-- AssistantMessage：content 走 markdown，toolCalls 按函数名找自定义组件 -->
      <template v-else-if="message.role === 'assistant'">
        <!-- MarkdownRender 内部 inheritAttrs:false，气泡 class 放在自己的包裹层上更稳妥 -->
        <div v-if="message.content" class="chat-message__markdown" :class="{ 'is-bubble': hasBubble }">
          <MarkdownRender :content="message.content" :show-tooltips="false" />
        </div>
        <template v-for="toolCall in message.toolCalls ?? []" :key="toolCall.id">
          <!-- streaming 期间 arguments 可能不完整，END 后再挂载工具组件 -->
          <component :is="customComponents[toolCall.function.name]"
            v-if="customComponents[toolCall.function.name] && !toolCall.streaming"
            :message="message" :tool-call="toolCall" :disabled="disabled" />
        </template>
      </template>
      <!-- ToolMessage：按 {toolCallName}-result 找自定义组件 -->
      <template v-else-if="message.role === 'tool'">
        <component :is="customComponents[`${message.toolCallName}-result`]"
          v-if="customComponents[`${message.toolCallName}-result`]" :message="message" :content="message.content"
          :disabled="disabled" />
      </template>
      <!-- ActivityMessage：按 activityType 找自定义组件 -->
      <template v-else-if="message.role === 'activity'">
        <component :is="customComponents[message.activityType]" v-if="customComponents[message.activityType]"
          :message="message" :content="message.content" :disabled="disabled" />
      </template>
    </div>
    <slot name="bottom" :message="message" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { MarkdownRender } from 'markstream-vue'
import type { AGUIMessage, InputContent } from 'chat-ag-ui-engine'
import ChatAttachment from './chat-attachment.vue'
import type { CustomComponent } from './types'

defineOptions({ name: 'ChatMessage' })

const props = withDefaults(defineProps<{
  message: AGUIMessage
  hasBubble?: boolean
  placement?: "left" | "right"
  customComponents?: Record<string, CustomComponent>
  disabled?: boolean
}>(), {
  hasBubble: false,
  placement: 'left',
  customComponents: () => ({}),
  disabled: false
})

// string content 归一为 text 项，与 InputContent[] 统一走 v-for
const userContents = computed<InputContent[]>(() => {
  if (props.message.role !== 'user') return []
  return typeof props.message.content === 'string'
    ? [{ type: 'text', text: props.message.content }]
    : props.message.content
})
</script>

<style scoped lang="scss">
.chat-message {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;


  &__body {
    display: flex;
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
    min-width: 0;
  }

  &.is-right &__body {
    align-items: flex-end;
  }

  &__text {
    max-width: 70%;
    font-size: 14px;
    line-height: 22px;
    color: rgba(0, 0, 0, 0.9);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .is-bubble {
    padding: 10px;
    border-radius: 6px;
    background-color: #eaf1fe;
  }
}
</style>
