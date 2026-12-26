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
import type { ContentPart, UserMessage } from 'chat-ag-ui-engine'
import { v4 as uuidv4 } from 'uuid'
import ChatAttachments from './chat-attachments.vue'
import type { AttachmentFile } from './types'
import { isImageFile } from './utils'
import iconSend from '@/assets/send.svg?raw'
import iconStop from '@/assets/stop.svg?raw'

defineOptions({ name: 'ChatInput' })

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
  if (!canSend.value) {
    emit('send', null, '请输入内容')
    return
  }
  // 有附件时 content 为 ContentPart[]，纯文本时为 string
  const contents: ContentPart[] = trimmed ? [{ type: 'text', text: trimmed }] : []
  for (const file of files.value) {
    const isImage = isImageFile(file.filename, file.mimetype)
    // url 优先；仅 base64 的小文件走 data 源（引擎要求 mimeType 必填）
    const source = file.url || !file.base64
      ? { type: 'url' as const, value: file.url ?? '' }
      : { type: 'data' as const, value: file.base64, mimeType: file.mimetype ?? '' }
    const metadata = { mimeType: file.mimetype, filename: file.filename, size: file.size, lastModified: file.lastModified }
    contents.push(isImage
      ? { type: 'image', id: file.id, source, metadata }
      : { type: 'document', id: file.id, source, metadata })
  }
  const userMessage: UserMessage = {
    id: uuidv4(),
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
