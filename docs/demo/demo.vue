<template>
  <div class="demo">
    <ChatScroll class="demo__scroll" :loading="loading">
      <ChatMessages :messages="store.messages" :custom-components="customComponents">
        <template #top="{ message }">
          <div v-if="message.role === 'user' || message.role === 'assistant'" class="demo__header"
            :class="{ 'demo__header--user': message.role === 'user' }">
            <template v-if="message.role === 'assistant'">
              <span class="demo__ai-icon">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
                  <path d="M12 2c.6 4.8 2.4 7.4 10 10-7.6 2.6-9.4 5.2-10 10-.6-4.8-2.4-7.4-10-10 7.6-2.6 9.4-5.2 10-10z" />
                </svg>
              </span>
              <span class="demo__name">AI助手</span>
            </template>
            <span v-else class="demo__name">用户</span>
            <span class="demo__time">{{ formatTime(message.timestamp) }}</span>
          </div>
        </template>
        <template #bottom="{ message }">
          <div v-if="tip && message.id === store.messages[store.messages.length - 1]?.id" class="demo__tip">{{ tip }}</div>
        </template>
      </ChatMessages>
    </ChatScroll>
    <ChatInput v-model:files="files" :loading="loading" @send="onSend" @stop="store.stop()">
      <template #actions>
        <button class="demo__upload" type="button" @click="fileInput?.click()">上传文件</button>
        <input ref="fileInput" type="file" multiple hidden @change="onFileChange" />
      </template>
    </ChatInput>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Component } from 'vue'
import { ChatInput, ChatMessages, ChatScroll, useChatStore } from 'chat-ag-ui-vue'
import type { UserMessage } from 'chat-ag-ui-engine'
import NameForm from './name-form.vue'
import ProcessActivity from './process-activity.vue'
import GreetResult from './greet-result.vue'

defineOptions({ name: 'ChatDemo' })

interface AttachmentFile {
  url: string
  filename: string
  mimetype: string
  size: number
}

const SSE_URL = 'http://localhost:3001/sse'

const store = useChatStore()

// {toolCallName} / {toolCallName}-result / {activityType} 对应自定义组件
const customComponents: Record<string, Component> = {
  greet: NameForm,
  'greet-result': GreetResult,
  process: ProcessActivity,
}

const files = ref<AttachmentFile[]>([])
const fileInput = ref<HTMLInputElement>()

const loading = computed(() => store.state.status === 'pending' || store.state.status === 'streaming')

// pending / error 时在最后一条消息下方显示提示，其余情况不展示
const errorMsg = ref('')
const tip = computed(() => {
  const status = store.state.status
  if (status === 'pending') return '正在思考中，请稍后...'
  if (status === 'error') return errorMsg.value || '网络异常，请稍后再试'
  return ''
})

// 当天显示时分，非当天显示年月日
const formatTime = (timestamp: number) => {
  const d = new Date(timestamp)
  const pad = (n: number) => String(n).padStart(2, '0')
  if (d.toDateString() === new Date().toDateString()) return `${pad(d.getHours())}:${pad(d.getMinutes())}`
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const runSend = async (payload: Record<string, any>) => {
  errorMsg.value = ''
  try {
    await store.send(SSE_URL, payload)
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : String(err)
  }
}

const onSend = (userMessage: UserMessage | null, toast: string) => {
  if (!userMessage) {
    // 发送失败直接 alert 提示
    alert(toast)
    return
  }
  store.pushUserMessage(userMessage)
  runSend({ threadId: store.state.threadId, userMessage })
}

// 本地文件上传简单示意：objectURL 仅本地可见，不真正上传
const onFileChange = () => {
  for (const file of fileInput.value?.files ?? []) {
    files.value.push({
      url: URL.createObjectURL(file),
      filename: file.name,
      mimetype: file.type,
      size: file.size,
    })
  }
  if (fileInput.value) fileInput.value.value = ''
}
</script>

<style scoped lang="scss">
.demo {
  &,
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 600px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #fff;

  &__scroll {
    flex: 1;
    min-height: 0;
  }

  &__header {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 6px;

    &--user {
      justify-content: flex-end;
    }
  }

  &__ai-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 6px;
    background: #1677ff;
    color: #fff;
  }

  &__name {
    font-size: 13px;
    font-weight: 500;
    color: rgba(0, 0, 0, 0.85);
  }

  &__time {
    font-size: 12px;
    color: rgba(0, 0, 0, 0.45);
  }

  &__tip {
    margin-top: 8px;
    color: rgba(0, 0, 0, 0.45);
    font-size: 13px;
  }

  &__upload {
    padding: 4px 12px;
    border: 1px solid #d9d9d9;
    border-radius: 6px;
    background: #fff;
    font: inherit;
    font-size: 13px;
    cursor: pointer;

    &:hover {
      border-color: #1677ff;
      color: #1677ff;
    }
  }
}
</style>
