<script setup lang="ts">
import { formatLimit } from '~/utils/formatters';

const props = defineProps<{
  label: string;
  current: number;
  limit: number;
}>();

const percentage = computed(() => {
  if (props.limit === -1) return 0;
  return Math.min(100, (props.current / props.limit) * 100);
});

const isNearLimit = computed(() => percentage.value >= 80);
const isOverLimit = computed(() => percentage.value >= 100);
</script>

<template>
  <div class="usage-bar">
    <div class="usage-bar__header">
      <span>{{ label }}</span>
      <span class="text-muted">{{ current }} / {{ formatLimit(limit) }}</span>
    </div>
    <div class="usage-bar__track">
      <div
        class="usage-bar__fill"
        :class="{ 'is-warning': isNearLimit, 'is-danger': isOverLimit }"
        :style="{ width: `${limit === -1 ? 0 : percentage}%` }"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.usage-bar {
  margin-bottom: $space-md;

  &__header {
    @include flex-between;
    font-size: $font-size-sm;
    font-weight: 700;
    margin-bottom: $space-xs;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  &__track {
    height: 12px;
    background: $color-surface;
    border: $border-style;
    border-radius: 0;
    overflow: hidden;
  }

  &__fill {
    height: 100%;
    background: $color-primary;
    border-radius: 0;
    transition: width 0.3s ease;

    &.is-warning { background: $color-warning; }
    &.is-danger { background: $color-danger; }
  }
}
</style>
