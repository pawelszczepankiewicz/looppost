<script setup lang="ts">
const props = defineProps<{
  heatmap: number[][]; // 7 days × 24 hours
}>();

const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hourLabels = Array.from({ length: 24 }, (_, i) =>
  i === 0 ? '12a' : i < 12 ? `${i}a` : i === 12 ? '12p' : `${i - 12}p`
);

const maxVal = computed(() => {
  let max = 0;
  for (const row of props.heatmap) {
    for (const val of row) {
      if (val > max) max = val;
    }
  }
  return max || 1;
});

function cellColor(val: number): string {
  if (val === 0) return '#E5E5E5';
  const ratio = val / maxVal.value;
  if (ratio < 0.33) return '#FFD600';
  if (ratio < 0.66) return '#66FF99';
  return '#00FF66';
}
</script>

<template>
  <div class="heatmap">
    <h3 class="heatmap__title mb-md">Best Times to Post</h3>
    <div class="heatmap__grid">
      <!-- Corner cell -->
      <div class="heatmap__corner" />
      <!-- Hour headers -->
      <div v-for="h in hourLabels" :key="h" class="heatmap__hour">{{ h }}</div>
      <!-- Rows -->
      <template v-for="(row, dayIdx) in heatmap" :key="dayIdx">
        <div class="heatmap__day">{{ dayLabels[dayIdx] }}</div>
        <div
          v-for="(val, hourIdx) in row"
          :key="`${dayIdx}-${hourIdx}`"
          class="heatmap__cell"
          :style="{ backgroundColor: cellColor(val) }"
          :title="`${dayLabels[dayIdx]} ${hourLabels[hourIdx]}: ${(val * 100).toFixed(1)}% avg engagement`"
        />
      </template>
    </div>
    <div class="heatmap__legend">
      <span class="text-muted">Low</span>
      <div class="heatmap__legend-bar" />
      <span class="text-muted">High</span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.heatmap {
  &__title {
    @include heading-style;
    font-size: $font-size-base;
  }

  &__grid {
    display: grid;
    grid-template-columns: 40px repeat(24, 1fr);
    gap: 1px;
    background: $color-border-light;
    border: $border-style;
  }

  &__corner {
    background: $color-surface;
  }

  &__hour {
    background: #000000;
    color: #FFFFFF;
    font-size: 0.5625rem;
    font-weight: 700;
    text-align: center;
    padding: 2px 0;
  }

  &__day {
    background: #000000;
    color: #FFFFFF;
    font-size: $font-size-xs;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 $space-xs;
  }

  &__cell {
    aspect-ratio: 1;
    min-height: 20px;
    cursor: default;
    transition: opacity $transition-fast;

    &:hover { opacity: 0.7; }
  }

  &__legend {
    display: flex;
    align-items: center;
    gap: $space-sm;
    margin-top: $space-sm;
    font-size: $font-size-xs;
  }

  &__legend-bar {
    height: 8px;
    width: 120px;
    background: linear-gradient(to right, #E5E5E5, #FFD600, #66FF99, #00FF66);
    border: 1px solid $color-border;
  }
}
</style>
