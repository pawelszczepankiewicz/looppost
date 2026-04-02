<script setup lang="ts">
import { formatNumber } from '~/utils/formatters';

const props = defineProps<{
  label: string;
  value: number;
  format?: 'number' | 'percent' | 'raw';
  trend?: number;
}>();

const displayValue = computed(() => {
  if (props.format === 'percent') return `${(props.value * 100).toFixed(2)}%`;
  if (props.format === 'raw') return Number.isInteger(props.value) ? props.value.toString() : props.value.toFixed(2);
  return formatNumber(props.value);
});
</script>

<template>
  <BaseCard class="metric-card">
    <span class="metric-card__label text-muted">{{ label }}</span>
    <span class="metric-card__value">{{ displayValue }}</span>
    <span
      v-if="trend !== undefined"
      class="metric-card__trend"
      :class="trend >= 0 ? 'text-success' : 'text-danger'"
    >
      {{ trend >= 0 ? '+' : '' }}{{ (trend * 100).toFixed(1) }}%
    </span>
  </BaseCard>
</template>

<style lang="scss" scoped>
.metric-card {
  display: flex;
  flex-direction: column;
  gap: $space-xs;

  &__label { font-size: $font-size-sm; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; }
  &__value { font-size: $font-size-3xl; font-weight: 700; letter-spacing: -0.02em; }
  &__trend { font-size: $font-size-sm; font-weight: 700; }
}
</style>
