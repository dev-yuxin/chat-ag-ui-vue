import { computed, markRaw, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { ChatEngine } from 'chat-ag-ui-engine'

export const useChatStore = defineStore('chat', () => {
  // markRaw：引擎是带内部状态的可变类实例，禁止被 Vue 代理
  const engine = markRaw(new ChatEngine())
  // 引擎不可变更新，每次变更产生新 state 对象；订阅时重新取 getState() 赋给 shallowRef 驱动更新
  const state = shallowRef(engine.getState())
  engine.subscribe(() => { state.value = engine.getState() })

  // 方法与引擎 API 完全一致，直接绑定转发
  return {
    state,
    // 引擎每次变更产生新 messages 数组，computed 依赖 state 取最新引用。只读，勿直接增删
    messages: computed(() => state.value.messages),
    getState: engine.getState.bind(engine),
    registerCustomReducer: engine.registerCustomReducer.bind(engine),
    setStatus: engine.setStatus.bind(engine),
    pushUserMessage: engine.pushUserMessage.bind(engine),
    setArguments: engine.setArguments.bind(engine),
    setMessages: engine.setMessages.bind(engine),
    setThreadId: engine.setThreadId.bind(engine),
    reset: engine.reset.bind(engine),
    send: engine.send.bind(engine),
    stop: engine.stop.bind(engine),
  }
})
