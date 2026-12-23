<template>
  <div class="chat-input">
    <div v-if="files.length" class="chat-input__files">
      <ChatAttachments v-model:files="files" />
    </div>
    <textarea ref="textareaRef" v-model="text" class="chat-input__textarea" :placeholder="placeholder"
      @keydown="onKeydown" />
    <div class="chat-input__footer">
      <div class="chat-input__actions">
        <slot name="actions" />
      </div>
      <div class="chat-input__btn" :class="{ 'is-disabled': !loading && !canSend, 'is-stop': loading }"
        v-html="loading ? iconStop : iconSend" @click="loading ? emit('stop') : canSend && doSend()" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { InputContent, UserMessage } from 'chat-ag-ui-engine'
import ChatAttachments from './chat-attachments.vue'
import iconSend from '@/assets/send.svg?raw'
import iconStop from '@/assets/stop.svg?raw'

defineOptions({ name: 'ChatInput' })

interface AttachmentFile {
  url?: string
  filename?: string
  mimetype?: string
  size?: number
}

const props = withDefaults(defineProps<{
  loading?: boolean
  placeholder?: string
}>(), { loading: false, placeholder: 'Shift + Enter 可换行' })

const files = defineModel<AttachmentFile[]>('files', { default: () => [] })

const emit = defineEmits<{
  send: [userMessage: UserMessage | null, toastText: string]
  stop: []
}>()

const text = ref('')
const textareaRef = ref<HTMLTextAreaElement>()

const canSend = computed(() => text.value.trim() !== '' || files.value.length > 0)

const doSend = () => {
  if (props.loading) {
    emit('send', null, '请等待回答完成哦')
    return
  }
  const trimmed = text.value.trim()
  if (!trimmed && !files.value.length) {
    emit('send', null, '请输入内容')
    return
  }
  // 有附件时 content 为 InputContent[]，纯文本时为 string
  const contents: InputContent[] = trimmed ? [{ type: 'text', text: trimmed }] : []
  const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif']
  for (const file of files.value) {
    const ext = file.filename?.split('.').pop()?.toLowerCase() ?? ''
    // 与 chat-attachment 一致：mimetype 缺失时按后缀兜底判图片
    const isImage = file.mimetype?.startsWith('image/') || imageExts.includes(ext)
    const source = { type: 'url' as const, value: file.url ?? '' }
    contents.push(isImage
      ? { type: 'image', source }
      : { type: 'document', source, metadata: { mimeType: file.mimetype, filename: file.filename, size: file.size } })
  }
  const userMessage: UserMessage = {
    id: crypto.randomUUID(),
    role: 'user',
    timestamp: Date.now(),
    content: files.value.length ? contents : trimmed
  }
  emit('send', userMessage, text.value)
  text.value = ''
  files.value = []
}

const onKeydown = (e: KeyboardEvent) => {
  // 输入法组合期间的 Enter 是确认候选词，不发送
  if (e.isComposing) return
  // Ctrl/Cmd+Enter 发送；Enter 发送（Shift+Enter 换行）
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
    e.preventDefault()
    doSend()
  }
}

// 自动增高：先复位再按内容测量，110px 封顶后内部滚动；清空时随 watch 复位
watch(text, () => nextTick(() => {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 110)}px`
}))
</script>

<style scoped lang="scss">
@use '@/styles/mixins' as *;

.chat-input {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #fff;

  &:focus-within {
    border-color: #1677ff;
    box-shadow: 0 0 0 3px rgba(22, 119, 255, 0.1);
  }

  &__files {
    margin-top: -7px;
    margin-bottom: 8px;
  }

  &__textarea {
    display: block;
    box-sizing: border-box;
    width: 100%;
    min-height: 66px;
    max-height: 110px;
    padding: 0;
    border: none;
    outline: none;
    background: transparent;
    font-size: 14px;
    line-height: 22px;
    color: rgba(0, 0, 0, 0.9);
    resize: none;
    overflow-y: auto;

    @include thin-scrollbar;

    &::placeholder {
      color: rgba(156, 163, 175)
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
  }

  &__actions {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__btn {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 32px;
    height: 32px;
    color: #1677ff;
    cursor: pointer;

    &.is-disabled {
      color: #d9d9d9;
      cursor: not-allowed;
    }

    &.is-stop {
      color: rgba(0, 0, 0, 0.9);
    }

    :deep(svg) {
      display: block;
      width: 100%;
      height: 100%;
    }
  }
}
</style>
