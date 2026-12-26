<template>
  <div v-if="ready" class="name-form">
    <div class="name-form__row">
      <input v-model="name" class="name-form__input" type="text" placeholder="请输入名字（必填）"
        :disabled="disabled" @keyup.enter="submit" />
      <button class="name-form__btn" type="button" :disabled="disabled" @click="submit">确定</button>
    </div>
    <p v-if="error" class="name-form__error">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type { AssistantMessage, ToolCall } from 'chat-ag-ui-engine'
import { useChatStore } from 'chat-ag-ui-vue'
import { SSE_URL } from './mock-sse'

defineOptions({ name: 'NameForm' })

const props = defineProps<{
  message: AssistantMessage
  toolCall: ToolCall
  disabled: boolean
}>()

const parseName = (json: string) => {
  try {
    return JSON.parse(json)?.name || ''
  } catch {
    return ''
  }
}

const store = useChatStore()
const ready = ref(false)
const name = ref('')
const error = ref('')

// 锁存：首次脱离 pending/streaming 才渲染表单并解析默认名（此时 arguments 已完整），后续多轮不回退
watch(() => store.state.status, (s) => {
  if (ready.value || s === 'pending' || s === 'streaming') return
  ready.value = true
  name.value = parseName(props.toolCall.function.arguments)
}, { immediate: true })

const submit = async () => {
  if (props.disabled) return
  if (!name.value.trim()) {
    error.value = '请输入名字后再提交'
    return
  }
  error.value = ''
  const args = JSON.stringify({ name: name.value.trim() })
  store.setArguments(props.message.id, props.toolCall.id, args)
  try {
    await store.send(SSE_URL, { threadId: store.state.threadId, toolCallId: props.toolCall.id, arguments: args })
  } catch {
    // 协议/网络错误已由 store 置 error 态，底部 tip 统一提示
  }
}
</script>

<style scoped lang="scss">
.name-form {
  &,
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  width: 100%;
  max-width: 360px;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #fafafa;

  &__row {
    display: flex;
    gap: 8px;
  }

  &__input {
    flex: 1;
    min-width: 0;
    padding: 6px 10px;
    border: 1px solid #d9d9d9;
    border-radius: 6px;
    outline: none;
    font: inherit;
    font-size: 14px;

    &:focus {
      border-color: #1677ff;
    }

    &:disabled {
      background: #f5f5f5;
      color: rgba(0, 0, 0, 0.45);
      cursor: not-allowed;
    }
  }

  &__btn {
    padding: 6px 16px;
    border: none;
    border-radius: 6px;
    background: #1677ff;
    color: #fff;
    font: inherit;
    font-size: 14px;
    cursor: pointer;

    &:hover {
      background: #4096ff;
    }

    &:disabled {
      background: #a0cfff;
      cursor: not-allowed;
    }
  }

  &__error {
    margin: 8px 0 0;
    color: #cf1322;
    font-size: 12px;
  }
}
</style>
