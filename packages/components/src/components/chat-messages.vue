<template>
  <div class="chat-messages">
    <ChatMessage
      v-for="(message, index) in messages"
      :key="message.id"
      :message="message"
      :has-bubble="message.role === 'user'"
      :placement="message.role === 'user' ? 'right' : 'left'"
      :custom-components="customComponents"
      :disabled="isDisabled(message, index)"
    >
      <template #top="{ message }">
        <slot name="top" :message="message"></slot>
      </template>
      <template #bottom="{ message }">
        <slot name="bottom" :message="message"></slot>
      </template>
    </ChatMessage>
  </div>
</template>

<script setup lang="ts">
import ChatMessage from './chat-message.vue'
import type { AGUIMessage } from 'chat-ag-ui-engine'
import type { CustomComponent } from './types'

defineOptions({ name: 'ChatMessages' })

const props = withDefaults(defineProps<{
  messages: AGUIMessage[]
  customComponents?: Record<string, CustomComponent>
  disabled?: boolean | string[] | "onlyLast"
}>(), {
  messages: () => ([]),
  customComponents: () => ({}),
  disabled: "onlyLast"
})

// bool 全量禁用/启用；string[] 按 id 禁用；onlyLast 仅最后一条可用
function isDisabled(message: AGUIMessage, index: number) {
  if (typeof props.disabled === 'boolean') return props.disabled
  if (props.disabled === 'onlyLast') return index !== props.messages.length - 1
  return props.disabled.includes(message.id)
}
</script>

<style scoped lang="scss">
.chat-messages {
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-sizing: border-box;
}
</style>
