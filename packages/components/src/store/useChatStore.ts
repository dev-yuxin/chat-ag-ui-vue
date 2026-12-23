import { computed, markRaw, shallowRef, triggerRef } from 'vue'
import { defineStore } from 'pinia'
import { ChatEngine } from 'chat-ag-ui-engine'

export const useChatStore = defineStore('chat', () => {
  // markRaw：引擎是带内部状态的可变类实例，禁止被 Vue 代理
  const engine = markRaw(new ChatEngine())
  // 引擎原地修改同一 state 对象，reactive() 感知不到变更；shallowRef + 订阅时 triggerRef 驱动更新
  const state = shallowRef(engine.getState())
  engine.subscribe(() => triggerRef(state))

  // 方法与引擎 API 完全一致，直接绑定转发
  return {
    state,
    // 引擎原地修改消息数组，引用不变会导致 Vue 跳过列表更新；
    // computed 依赖 state，每次通知产生新数组引用。只读快照，勿直接增删
    messages: computed(() => [...state.value.messages]),
    getState: engine.getState.bind(engine),
    onCustomEvent: engine.onCustomEvent.bind(engine),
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
