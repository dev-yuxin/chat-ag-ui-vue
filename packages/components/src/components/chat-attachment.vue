<template>
  <div class="chat-attachment" :class="{ 'is-clickable': src }" @click="onClick"
    @mouseenter="hovered = true" @mouseleave="hovered = false">
    <div class="chat-attachment__left">
      <img v-if="isImage && src && !failed" :src="src" class="chat-attachment__icon" @error="failed = true" />
      <span v-else class="chat-attachment__icon" v-html="icon" />
    </div>
    <div class="chat-attachment__meta">
      <div class="chat-attachment__name" :title="filename">{{ filename }}</div>
      <div class="chat-attachment__size">{{ sizeText }}</div>
    </div>
    <div v-if="removable" v-show="hovered" class="chat-attachment__remove" v-html="iconClose"
      @click.stop="emit('remove', id)"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import { fileExt, isImageFile } from './utils'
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
  id?: string
  url?: string
  base64?: string
  filename?: string
  mimetype?: string
  size?: number
  lastModified?: number
  removable?: boolean
}>(), { id: '', url: '', base64: '', filename: '', mimetype: '', size: 0, lastModified: 0, removable: false })

const emit = defineEmits<{ remove: [id: string] }>()

// 未传 id 时本地生成兜底，删除事件以 id 为准
const localId = uuidv4()
const id = computed(() => props.id || localId)

// url 优先；小文件只有 base64 时拼 data URL 供预览/下载
const src = computed(() => props.url
  || (props.base64 ? `data:${props.mimetype || 'application/octet-stream'};base64,${props.base64}` : ''))

const ext = computed(() => fileExt(props.filename))

const isImage = computed(() => isImageFile(props.filename, props.mimetype))

// svg 顶层打开会执行内嵌脚本，点击一律走下载，仅缩略图预览
const isSvg = computed(() => props.mimetype.includes('svg') || ext.value === 'svg')

// 移入显示删除按钮，移出隐藏；触屏点按卡片触发模拟 mouseenter 并粘住，点按他处移出
const hovered = ref(false)

const failed = ref(false)
// src 变化（如流式补全）后重试加载
watch(src, () => (failed.value = false))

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

// 满 1MB 转 MB，满 1KB 转 KB，否则按字节；size 缺省时按 base64 长度估算（扣除 padding）
const sizeText = computed(() => {
  let size = props.size
  if (!size && props.base64) {
    const padding = props.base64.endsWith('==') ? 2 : props.base64.endsWith('=') ? 1 : 0
    size = Math.floor(props.base64.length * 3 / 4) - padding
  }
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  if (size >= 1024) return `${Math.round(size / 1024)} KB`
  return `${size} B`
})

const onClick = () => {
  if (!src.value) return
  // 图片新页签打开预览，不触发下载；svg 落入下方下载分支
  if (isImage.value && !isSvg.value) {
    // base64 来源：浏览器禁止顶层导航到 data: URL，转 Blob URL 打开
    if (!props.url && props.base64) {
      try {
        const bytes = Uint8Array.from(atob(props.base64), (c) => c.charCodeAt(0))
        const blob = new Blob([bytes], { type: props.mimetype || `image/${ext.value}` })
        const blobUrl = URL.createObjectURL(blob)
        window.open(blobUrl, '_blank', 'noopener')
        // 延时释放，给新页签留加载时间
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
      } catch {
        // 非法 base64 静默忽略
      }
      return
    }
    window.open(src.value, '_blank', 'noopener')
    return
  }
  const a = document.createElement('a')
  a.href = src.value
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
}
</style>
