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
