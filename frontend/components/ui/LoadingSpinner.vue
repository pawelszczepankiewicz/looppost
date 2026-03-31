<script setup lang="ts">
withDefaults(defineProps<{
  size?: 'sm' | 'md' | 'lg';
}>(), {
  size: 'md',
});
</script>

<template>
  <div class="spinner" :class="`spinner--${size}`" />
</template>

<style lang="scss" scoped>
.spinner {
  border: 3px solid #000000;
  border-top-color: $color-primary;
  border-radius: 0;
  animation: spin 0.7s linear infinite;

  &--sm { width: 20px; height: 20px; }
  &--md { width: 32px; height: 32px; }
  &--lg { width: 48px; height: 48px; }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
