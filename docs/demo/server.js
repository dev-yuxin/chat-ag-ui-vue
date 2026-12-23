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
