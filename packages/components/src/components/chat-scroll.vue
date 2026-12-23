<template>
  <div class="chat-scroll">
    <div ref="scrollRef" class="chat-scroll__area" @scroll="onScroll">
      <slot />
    </div>
    <div v-show="showToBottom" class="chat-scroll__to-bottom" :class="{ 'is-loading': loading }"
      @click="scrollToBottom()">
      <!-- 外圈旋转（仅加载中显示，静止时用 CSS border） -->
      <span v-if="loading" class="chat-scroll__ring" v-html="iconRing" />
      <!-- 内圈不转 -->
      <span class="chat-scroll__down" v-html="iconArrow" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import iconRing from '@/assets/rotate-ring.svg?raw'
import iconArrow from '@/assets/arrow-down.svg?raw'

defineOptions({ name: 'ChatScroll' })

const props = withDefaults(defineProps<{ loading?: boolean }>(), { loading: false })

const scrollRef = ref<HTMLElement>()
const showToBottom = ref(false)

// column-reverse 布局下 scrollTop 为 0 即在底部，向上滚为负值；
// 贴底时内容增长不会改变 scrollTop，天然实现流式自动跟随
const onScroll = () => {
  showToBottom.value = (scrollRef.value?.scrollTop ?? 0) < -1
}

// 加载中内容持续增长，平滑滚动的目标会落在"点击那一刻"的底部；
// 改用瞬时滚动落底，之后由 column-reverse 布局自动跟随新内容
const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
  scrollRef.value?.scrollTo({ top: 0, behavior: props.loading ? 'auto' : behavior })
}

defineExpose({ scrollToBottom })
</script>

<style scoped lang="scss">
@use '@/styles/mixins' as *;

.chat-scroll {
  position: relative;
  box-sizing: border-box;
  height: 100%;

  &__area {
    display: flex;
    flex-direction: column-reverse;
    height: 100%;
    padding-right: 16px;
    padding-left: 20px;
    overflow-y: auto;

    // column-reverse 下 ::before 排在最底部，撑开剩余空间把内容顶到上方；
    // 内容溢出时无剩余空间，它自动缩为 0，不影响贴底跟随
    &::before {
      content: '';
      flex: 1;
    }

    @include thin-scrollbar;
  }

  &__to-bottom {
    position: absolute;
    z-index: 9999;
    bottom: 50px;
    left: 50%;
    transform: translateX(-50%);
    box-sizing: border-box;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 2px solid #f0f0f0;
    background: #fff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    cursor: pointer;

    &.is-loading {
      border: none;
    }
  }

  &__ring {
    position: absolute;
    inset: 0;
    animation: chat-scroll-spin 1s linear infinite;

    :deep(svg) {
      display: block;
      width: 100%;
      height: 100%;
    }
  }

  &__down {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #595959;

    :deep(svg) {
      display: block;
      width: 20px;
      height: 20px;
    }
  }
}

@keyframes chat-scroll-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
