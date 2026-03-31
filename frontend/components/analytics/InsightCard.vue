<script setup lang="ts">
import type { Insight } from '~/types';
import { formatDateTime } from '~/utils/formatters';

defineProps<{ insight: Insight }>();
</script>

<template>
  <BaseCard class="insight-card">
    <div class="insight-card__header">
      <span class="insight-card__type">{{ insight.type.replace(/_/g, ' ') }}</span>
      <span class="insight-card__date text-muted">{{ formatDateTime(insight.createdAt) }}</span>
    </div>

    <p class="insight-card__summary">{{ insight.summary }}</p>

    <div v-if="insight.details?.winningPatterns?.length" class="insight-card__patterns">
      <strong>Winning Patterns:</strong>
      <ul>
        <li v-for="p in insight.details.winningPatterns" :key="p">{{ p }}</li>
      </ul>
    </div>

    <div v-if="insight.directives?.length" class="insight-card__directives">
      <strong>Next Steps:</strong>
      <ul>
        <li v-for="d in insight.directives" :key="d">{{ d }}</li>
      </ul>
    </div>
  </BaseCard>
</template>

<style lang="scss" scoped>
.insight-card {
  margin-bottom: $space-md;

  &__header { @include flex-between; margin-bottom: $space-sm; }
  &__type { @include brutalist-badge($color-primary); color: #000000; }
  &__date { font-size: $font-size-xs; }
  &__summary { margin-bottom: $space-md; line-height: 1.6; }

  &__patterns, &__directives {
    margin-bottom: $space-sm;
    strong { font-size: $font-size-sm; display: block; margin-bottom: $space-xs; }
    ul { padding-left: $space-lg; }
    li { font-size: $font-size-sm; color: $color-text-secondary; margin-bottom: $space-xs; }
  }
}
</style>
