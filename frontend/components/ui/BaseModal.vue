<script setup lang="ts">
const props = defineProps<{
  open: boolean;
  title?: string;
}>();

const emit = defineEmits<{
  close: [];
}>();
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-overlay" @click.self="emit('close')">
        <div class="modal">
          <div v-if="title" class="modal__header">
            <h3>{{ title }}</h3>
            <button class="modal__close" @click="emit('close')">&times;</button>
          </div>
          <div class="modal__body">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: $space-lg;
}

.modal {
  @include card;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;

  &__header {
    @include flex-between;
    padding: $space-lg;
    border-bottom: 1px solid $color-border;
  }

  &__close {
    background: none;
    border: $border-style;
    font-size: 1.25rem;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #000000;
    &:hover {
      background: #000000;
      color: #FFFFFF;
    }
  }

  &__body { padding: $space-lg; }
}

.modal-enter-active, .modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-from, .modal-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .modal-overlay {
    padding: $space-sm;
    align-items: flex-start;
    padding-top: $space-lg;
  }

  .modal {
    max-width: 100%;
    max-height: calc(100vh - 2rem);

    &__header { padding: $space-md; }
    &__body { padding: $space-md; }
  }
}
</style>
