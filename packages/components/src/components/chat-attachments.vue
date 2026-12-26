<template>
  <div class="chat-attachments">
    <div v-show="canLeft" class="chat-attachments__arrow" v-html="iconLeft"
      @click="trackRef?.scrollBy({ left: -176, behavior: 'smooth' })" />
    <div ref="trackRef" class="chat-attachments__track" @scroll="update">
      <ChatAttachment v-for="file in files" :key="file.id" v-bind="file" removable
        @remove="id => files = files.filter(f => f.id !== id)" />
    </div>
    <div v-show="canRight" class="chat-attachments__arrow" v-html="iconRight"
      @click="trackRef?.scrollBy({ left: 176, behavior: 'smooth' })" />
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import ChatAttachment from './chat-attachment.vue'
import type { AttachmentFile } from './types'
import iconLeft from '@/assets/arrow-left.svg?raw'
import iconRight from '@/assets/arrow-right.svg?raw'

defineOptions({ name: 'ChatAttachments' })

const files = defineModel<AttachmentFile[]>('files', { default: () => [] })

// 为缺 id 的附件原地补 id，列表 key 与删除都以 id 为准
watch(files, (list) => {
  for (const f of list) if (!f.id) f.id = uuidv4()
}, { immediate: true, deep: true })

const trackRef = ref<HTMLElement>()
const canLeft = ref(false)
const canRight = ref(false)

// 留 1px 容差，避免亚像素渲染导致箭头闪烁
const update = () => {
  const el = trackRef.value
  if (!el) return
  canLeft.value = el.scrollLeft > 1
  canRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
}

// 容器宽度变化（如窗口缩放）时重算箭头显隐
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(update)
  observer.observe(trackRef.value!)
})
onBeforeUnmount(() => observer?.disconnect())

// 附件增减改变内容宽度，等 DOM 更新后重算
watch(() => files.value.length, () => nextTick(update))
</script>

<style scoped lang="scss">
.chat-attachments {
  display: flex;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  width: 100%;

  &__arrow {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    // 抵消轨道顶部 7px 留白，使箭头居中于 52px 卡片而非 59px 整体
    margin-top: 7px;
    width: 24px;
    height: 24px;
    border: 1px solid #f0f0f0;
    border-radius: 50%;
    background: #fff;
    color: #595959;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
    cursor: pointer;

    :deep(svg) {
      display: block;
      width: 14px;
      height: 14px;
    }
  }

  &__track {
    display: flex;
    flex: 1;
    gap: 8px;
    box-sizing: border-box;
    min-width: 0;
    // 给附件右上角悬浮删除按钮（-7px）留出空间，避免被滚动容器裁剪
    padding: 7px 7px 0 0;
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    // 附件卡片固定宽度，溢出时横向滚动而不是被压缩
    >* {
      flex-shrink: 0;
    }
  }
}
</style>
