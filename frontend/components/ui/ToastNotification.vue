<script setup lang="ts">
import { useUiStore } from '~/stores/ui';

const uiStore = useUiStore();
</script>

<template>
  <Teleport to="body">
    <div class="toasts">
      <TransitionGroup name="toast">
        <div
          v-for="toast in uiStore.toasts"
          :key="toast.id"
          class="toast"
          :class="`toast--${toast.type}`"
        >
          <span>{{ toast.message }}</span>
          <button class="toast__close" @click="uiStore.removeToast(toast.id)">&times;</button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
.toasts {
  position: fixed;
  top: $space-lg;
  right: $space-lg;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  gap: $space-sm;
}

.toast {
  @include flex-between;
  padding: $space-md $space-lg;
  border-radius: 0;
  border: $border-style;
  min-width: 300px;
  box-shadow: $shadow-md;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;

  &--success { background: $color-success; color: #000000; }
  &--error { background: $color-danger; color: #FFFFFF; }
  &--warning { background: $color-warning; color: #000000; }
  &--info { background: $color-secondary; color: #FFFFFF; }

  &__close {
    background: none;
    border: none;
    color: inherit;
    font-size: 1.25rem;
    margin-left: $space-md;
  }
}

.toast-enter-active { transition: all 0.3s ease; }
.toast-leave-active { transition: all 0.2s ease; }
.toast-enter-from { transform: translateX(100%); opacity: 0; }
.toast-leave-to { opacity: 0; }
</style>
