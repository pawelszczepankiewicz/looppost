<script setup lang="ts">
import { Line } from 'vue-chartjs';

const props = defineProps<{
  labels: string[];
  datasets: Array<{ label: string; data: number[]; borderColor?: string }>;
}>();

const chartData = computed(() => ({
  labels: props.labels,
  datasets: props.datasets.map((ds, i) => ({
    ...ds,
    borderColor: ds.borderColor || ['#000000', '#00FF66', '#3B82F6'][i % 3],
    backgroundColor: 'transparent',
    tension: 0.3,
    pointRadius: 3,
  })),
}));

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' as const },
  },
  scales: {
    y: {
      beginAtZero: true,
      grid: { color: '#CCCCCC', lineWidth: 1 },
      border: { color: '#000000', width: 2 },
    },
    x: {
      grid: { color: '#CCCCCC', lineWidth: 1 },
      border: { color: '#000000', width: 2 },
    },
  },
};
</script>

<template>
  <div class="chart-wrapper">
    <Line :data="chartData" :options="chartOptions" />
  </div>
</template>

<style lang="scss" scoped>
.chart-wrapper {
  height: 300px;
  position: relative;
  border: $border-style;
  padding: $space-md;
}
</style>
