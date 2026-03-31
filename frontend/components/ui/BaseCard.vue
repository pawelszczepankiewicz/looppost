<script setup lang="ts">
withDefaults(defineProps<{
  padding?: 'sm' | 'md' | 'lg';
}>(), {
  padding: 'md',
});
</script>

<template>
  <div class="card" :class="`card--${padding}`">
    <slot />
  </div>
</template>

<style lang="scss" scoped>
.card {
  @include card;
  &--sm { padding: $space-md; }
  &--md { padding: $space-lg; }
  &--lg { padding: $space-xl; }
}
</style>
