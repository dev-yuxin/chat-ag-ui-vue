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
