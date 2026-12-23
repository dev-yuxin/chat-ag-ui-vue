# 综合案例

<script setup>
import ChatDemo from '../demo/demo.vue'
</script>

先启动脚本 `server.js` 模拟本地 SSE 服务，再发送消息体验。

<ClientOnly>
  <ChatDemo />
</ClientOnly>

## server.js
```js
// 综合案例本地 SSE 服务（零依赖）
// 启动：仓库根目录执行 node docs/demo/server.js
// 接口：POST http://localhost:3001/sse
//   - 普通对话 payload: { threadId, messages } => 固定 md 文本流 + greet 工具调用
//   - 工具提交 payload: { threadId, toolCallId, arguments } => Activity 流程 + ToolResult
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'

const PORT = 3001

// 固定返回的一大段 markdown 文本（不关心用户发了什么）
const MD_TEXT = `# AG-UI 综合案例

这是一段**固定返回**的 Markdown 文本：无论你发送什么内容，服务端都会以 SSE 流式输出下面这篇文档，用于演示 \`ChatMessages\` 的富文本渲染能力。

## 协议简介

AG-UI（Agent-User Interaction Protocol）标准化了 *AI Agent 后端* 与 *前端 UI* 之间的实时通信：

- **生命周期事件**：RUN_STARTED / RUN_FINISHED / RUN_ERROR
- **文本消息事件**：TEXT_MESSAGE_START → CONTENT → END
- **工具调用事件**：TOOL_CALL_START → ARGS → END → RESULT
- **活动事件**：ACTIVITY_SNAPSHOT / ACTIVITY_DELTA（JSON Patch 增量）

> 精简版协议保留了上述核心事件，足以覆盖流式聊天、生成式 UI 与人机协作（Human-in-the-loop）等场景。

## 代码示例

前端通过引擎发起一轮对话：

\`\`\`ts
const engine = new ChatEngine()
engine.subscribe((state) => console.log(state.status))
await engine.send('/sse', {
  threadId: engine.getState().threadId,
  messages: engine.getState().messages,
})
\`\`\`

## 事件对照表

| 事件 | 关键字段 | 渲染结果 |
| --- | --- | --- |
| TEXT_MESSAGE_CONTENT | delta | Markdown 增量拼接 |
| TOOL_CALL_END | toolCallId | 挂载工具组件（名字表单） |
| ACTIVITY_DELTA | patch | 流程步骤状态更新 |
| TOOL_CALL_RESULT | content | 工具结果卡片 |

## 接下来

文本输出结束后，会收到一个名为 \`greet\` 的工具调用：请在下方表单中输入名字（默认 **张三**，必填），点击「确定」后服务端将依次执行三个流程，并返回问候结果。详见 [chat-ag-ui-engine](https://github.com/dev-yuxin/chat-ag-ui-engine)。
`

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 按固定长度切块，模拟流式增量
function chunks(str, size) {
  const list = []
  for (let i = 0; i < str.length; i += size) list.push(str.slice(i, i + size))
  return list
}

createServer(async (req, res) => {
  // 引擎 send() 默认 credentials: 'include'，ACAO 必须回显 Origin 且允许凭证
  const cors = {
    'Access-Control-Allow-Origin': req.headers.origin ?? '*',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors)
    res.end()
    return
  }
  if (req.method !== 'POST' || req.url !== '/sse') {
    res.writeHead(404, cors)
    res.end()
    return
  }

  let payload
  try {
    const body = await new Promise((resolve, reject) => {
      let data = ''
      req.on('data', (c) => (data += c))
      req.on('end', () => resolve(data))
      req.on('error', reject)
    })
    payload = JSON.parse(body || '{}')
  } catch {
    res.writeHead(400, cors)
    res.end()
    return
  }

  res.writeHead(200, {
    ...cors,
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })

  // 客户端 stop()/断开后停止写事件
  let closed = false
  res.on('close', () => (closed = true))
  const send = (event) => {
    if (!closed) res.write(`data: ${JSON.stringify({ timestamp: Date.now(), ...event })}\n\n`)
  }

  const threadId = payload.threadId || randomUUID()
  const runId = randomUUID()
  send({ type: 'RUN_STARTED', threadId, runId })

  // 模拟思考耗时：隔 2s 再下发内容，便于观察 pending 提示
  await sleep(2000)
  if (closed) return

  if (!payload.toolCallId) {
    // 普通对话：固定 md 文本流 + greet 工具调用（表单默认值张三）
    const messageId = randomUUID()
    const toolCallId = randomUUID()
    send({ type: 'TEXT_MESSAGE_START', messageId, role: 'assistant' })
    for (const delta of chunks(MD_TEXT, 6)) {
      if (closed) return
      send({ type: 'TEXT_MESSAGE_CONTENT', messageId, delta })
      await sleep(30)
    }
    send({ type: 'TEXT_MESSAGE_END', messageId })
    send({ type: 'TOOL_CALL_START', toolCallId, toolCallName: 'greet', parentMessageId: messageId })
    for (const delta of chunks(JSON.stringify({ name: '张三' }), 4)) {
      if (closed) return
      send({ type: 'TOOL_CALL_ARGS', toolCallId, delta })
      await sleep(60)
    }
    send({ type: 'TOOL_CALL_END', toolCallId })
  } else {
    // 工具提交：payload 携带 toolCallId + arguments
    const { toolCallId } = payload
    let name = ''
    try {
      name = JSON.parse(payload.arguments).name || ''
    } catch {}
    // 第二轮只回传 Activity + Result：toolCall 已在首轮挂载，
    // 不重发 START/ARGS/END，避免多渲染一张表单
    // Activity：流程一 → 流程二 → 流程三
    const messageId = randomUUID()
    const steps = [
      { name: '流程一', status: 'doing' },
      { name: '流程二', status: 'pending' },
      { name: '流程三', status: 'pending' },
    ]
    send({ type: 'ACTIVITY_SNAPSHOT', messageId, activityType: 'process', content: { steps } })
    for (let i = 0; i < steps.length; i++) {
      await sleep(800)
      if (closed) return
      const patch = [{ op: 'replace', path: `/steps/${i}/status`, value: 'done' }]
      if (i + 1 < steps.length) patch.push({ op: 'replace', path: `/steps/${i + 1}/status`, value: 'doing' })
      send({ type: 'ACTIVITY_DELTA', messageId, activityType: 'process', patch })
    }
    send({ type: 'TOOL_CALL_RESULT', messageId: randomUUID(), toolCallId, content: `你好，${name}`, role: 'tool' })
  }

  send({ type: 'RUN_FINISHED', threadId, runId })
  res.end()
}).listen(PORT, () => console.log(`SSE demo server: http://localhost:${PORT}/sse`))
```

## demo.vue
```vue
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
```

## name-form.vue
```vue
<template>
  <div class="name-form">
    <div class="name-form__row">
      <input v-model="name" class="name-form__input" type="text" placeholder="请输入名字（必填）"
        :disabled="disabled || toolCall.streaming" @keyup.enter="submit" />
      <button class="name-form__btn" type="button" :disabled="disabled || toolCall.streaming" @click="submit">确定</button>
    </div>
    <p v-if="error" class="name-form__error">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { AssistantMessage, ToolCall } from 'chat-ag-ui-engine'
import { useChatStore } from 'chat-ag-ui-vue'

defineOptions({ name: 'NameForm' })

const props = defineProps<{
  message: AssistantMessage
  toolCall: ToolCall
  disabled: boolean
}>()

// 默认名字取自入参，挂载时解析一次（组件在 TOOL_CALL_END 后挂载，arguments 已完整）
const parseName = (json: string) => {
  try {
    return JSON.parse(json)?.name || ''
  } catch {
    return ''
  }
}

const SSE_URL = 'http://localhost:3001/sse'
const store = useChatStore()
const name = ref(parseName(props.toolCall.function.arguments))
const error = ref('')

const submit = async () => {
  if (props.disabled || props.toolCall.streaming) return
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
```

## process-activity.vue
```vue
<template>
  <div class="process-activity">
    <div v-for="(step, i) in content.steps" :key="step.name" class="process-activity__step"
      :class="`is-${step.status}`">
      <span class="process-activity__icon">{{ step.status === 'done' ? '✓' : Number(i) + 1 }}</span>
      <span class="process-activity__name">{{ step.name }}</span>
      <span v-if="step.status === 'doing'" class="process-activity__doing">进行中…</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ActivityMessage } from 'chat-ag-ui-engine'

defineOptions({ name: 'ProcessActivity' })

defineProps<{
  message: ActivityMessage
  content: { steps: { name: string; status: string }[] }
  disabled: boolean
}>()
</script>

<style scoped lang="scss">
.process-activity {
  &,
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  max-width: 360px;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #fafafa;

  &__step {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: rgba(0, 0, 0, 0.45);

    &.is-doing {
      color: #1677ff;
    }

    &.is-done {
      color: rgba(0, 0, 0, 0.9);
    }
  }

  &__icon {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border: 1px solid currentcolor;
    border-radius: 50%;
    font-size: 12px;

    .is-done & {
      border-color: #52c41a;
      color: #52c41a;
    }
  }

  &__doing {
    font-size: 12px;
  }
}
</style>
```

## greet-result.vue
```vue
<template>
  <div class="greet-result">{{ content }}</div>
</template>

<script setup lang="ts">
import type { ToolMessage } from 'chat-ag-ui-engine'

defineOptions({ name: 'GreetResult' })

defineProps<{
  message: ToolMessage
  content: string
  disabled: boolean
}>()
</script>

<style scoped lang="scss">
.greet-result {
  box-sizing: border-box;
  width: 100%;
  max-width: 360px;
  padding: 12px;
  border: 1px solid #b7eb8f;
  border-radius: 8px;
  background: #f6ffed;
  color: rgba(0, 0, 0, 0.9);
  font-size: 14px;
}
</style>
```
