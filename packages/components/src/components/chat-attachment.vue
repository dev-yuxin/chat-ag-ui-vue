<template>
  <div class="chat-attachment" :class="{ 'is-clickable': url }" @click="onClick">
    <div class="chat-attachment__left">
      <img v-if="isImage && url && !failed" :src="url" class="chat-attachment__icon" @error="failed = true" />
      <span v-else class="chat-attachment__icon" v-html="icon" />
    </div>
    <div class="chat-attachment__meta">
      <div class="chat-attachment__name" :title="filename">{{ filename }}</div>
      <div class="chat-attachment__size">{{ sizeText }}</div>
    </div>
    <div v-if="removable" class="chat-attachment__remove" v-html="iconClose" @click.stop="emit('remove')"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import iconWord from '@/assets/file-word.svg?raw'
import iconPpt from '@/assets/file-ppt.svg?raw'
import iconExcel from '@/assets/file-excel.svg?raw'
import iconPdf from '@/assets/file-pdf.svg?raw'
import iconText from '@/assets/file-text.svg?raw'
import iconDefault from '@/assets/file-default.svg?raw'
import iconImageBroken from '@/assets/file-image-broken.svg?raw'
import iconClose from '@/assets/close.svg?raw'

defineOptions({ name: 'ChatAttachment' })

const props = withDefaults(defineProps<{
  url?: string
  filename?: string
  mimetype?: string
  size?: number
  removable?: boolean
}>(), { url: '', filename: '', mimetype: '', size: 0, removable: false })

const emit = defineEmits<{ remove: [] }>()

const ext = computed(() => props.filename.split('.').pop()?.toLowerCase() ?? '')

// mimetype 缺失时，常用图片后缀也按图片处理
const isImage = computed(() => props.mimetype.startsWith('image/')
  || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'].includes(ext.value))

const failed = ref(false)
// url 变化（如流式补全）后重试加载
watch(() => props.url, () => (failed.value = false))

const icon = computed(() => {
  if (isImage.value && failed.value) return iconImageBroken
  const MIME_ICONS: Record<string, string> = {
    'application/msword': iconWord,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': iconWord,
    'application/vnd.ms-powerpoint': iconPpt,
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': iconPpt,
    'application/vnd.ms-excel': iconExcel,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': iconExcel,
    'application/pdf': iconPdf,
    'text/plain': iconText,
    'text/markdown': iconText,
    'text/csv': iconExcel
  }
  // mimetype 未命中时按文件名后缀兜底
  const EXT_ICONS: Record<string, string> = {
    doc: iconWord, docx: iconWord,
    ppt: iconPpt, pptx: iconPpt,
    xls: iconExcel, xlsx: iconExcel, csv: iconExcel,
    pdf: iconPdf,
    txt: iconText, md: iconText
  }
  return MIME_ICONS[props.mimetype] ?? EXT_ICONS[ext.value] ?? iconDefault
})

// 满 1MB 转 MB，满 1KB 转 KB，否则按字节
const sizeText = computed(() => {
  if (props.size >= 1024 * 1024) return `${(props.size / 1024 / 1024).toFixed(1)} MB`
  if (props.size >= 1024) return `${Math.round(props.size / 1024)} KB`
  return `${props.size} B`
})

const onClick = () => {
  if (!props.url) return
  // 图片新页签打开预览，不触发下载
  if (isImage.value) {
    window.open(props.url, '_blank', 'noopener')
    return
  }
  const a = document.createElement('a')
  a.href = props.url
  a.download = props.filename
  // 跨域资源 download 属性无效，退化为新标签打开
  a.target = '_blank'
  a.rel = 'noopener'
  a.click()
}
</script>

<style scoped lang="scss">
@use '@/styles/mixins' as *;

.chat-attachment {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  width: 168px;
  height: 52px;
  padding: 12px;
  border-radius: 6px;
  background: #f3f3f3;

  &.is-clickable {
    cursor: pointer;
  }

  &__left {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
  }

  &__icon {
    width: 28px;
    height: 28px;
    object-fit: contain;

    :deep(svg) {
      display: block;
      width: 100%;
      height: 100%;
    }
  }

  &__meta {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
  }

  &__name {
    font-size: 14px;
    line-height: 18px;
    color: rgba(0, 0, 0, 0.9);

    @include ellipsis;
  }

  &__size {
    font-size: 12px;
    line-height: 20px;
    color: rgba(0, 0, 0, 0.4);
  }

  &__remove {
    position: absolute;
    top: -7px;
    right: -7px;
    display: none;
    width: 15px;
    height: 15px;
    color: rgba(0, 0, 0, 0.9);
    cursor: pointer;

    :deep(svg) {
      display: block;
      width: 100%;
      height: 100%;
    }
  }

  &:hover &__remove {
    display: block;
  }
}
</style>
