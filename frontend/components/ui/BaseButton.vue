<script setup lang="ts">
const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
}>(), {
  variant: 'primary',
  size: 'md',
  loading: false,
  disabled: false,
  type: 'button',
});
</script>

<template>
  <button
    :type="type"
    class="btn"
    :class="[`btn--${variant}`, `btn--${size}`]"
    :disabled="disabled || loading"
  >
    <span v-if="loading" class="btn__spinner" />
    <slot />
  </button>
</template>

<style lang="scss" scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: $space-sm;
  border: $border-style;
  border-radius: 0;
  font-weight: 700;
  font-family: $font-family;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  cursor: pointer;
  transition: all $transition-fast;
  box-shadow: $shadow-sm;

  &:hover:not(:disabled) {
    transform: translate(-2px, -2px);
    box-shadow: $shadow-md;
  }

  &:active:not(:disabled) {
    transform: translate(0, 0);
    box-shadow: none;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &--sm { padding: $space-xs $space-sm; font-size: $font-size-sm; }
  &--md { padding: $space-sm $space-lg; font-size: $font-size-base; }
  &--lg { padding: $space-md $space-xl; font-size: $font-size-lg; }

  &--primary {
    background: $color-primary;
    color: #000000;
    &:hover:not(:disabled) { background: #000000; color: $color-primary; }
  }

  &--secondary {
    background: $color-surface;
    color: $color-text;
    &:hover:not(:disabled) { background: #000000; color: #FFFFFF; }
  }

  &--danger {
    background: $color-danger;
    color: #FFFFFF;
    &:hover:not(:disabled) { background: #000000; color: $color-danger; }
  }

  &--ghost {
    background: transparent;
    color: $color-text;
    border-color: transparent;
    box-shadow: none;
    &:hover:not(:disabled) {
      background: #000000;
      color: #FFFFFF;
      border-color: #000000;
      box-shadow: none;
      transform: none;
    }
  }

  &__spinner {
    width: 16px;
    height: 16px;
    border: 2px solid transparent;
    border-top-color: currentColor;
    border-radius: 0;
    animation: spin 0.6s linear infinite;
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
