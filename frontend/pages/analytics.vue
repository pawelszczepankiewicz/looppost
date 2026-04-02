<script setup lang="ts">
import { useAnalytics } from '~/composables/useAnalytics';
import { useTierGate } from '~/composables/useTierGate';
import { useCampaignsStore } from '~/stores/campaigns';
import { downloadCsv } from '~/utils/csvExport';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const { metrics, loading, fetchMetrics, bestTimes, bestTimesLoading, fetchBestTimes, benchmarks, benchmarksLoading, fetchBenchmarks } = useAnalytics();
const { isBusinessPlus } = useTierGate();
const campaignsStore = useCampaignsStore();

const selectedBenchmarkCampaign = ref('');

function onBenchmarkCampaignChange() {
  fetchBenchmarks(selectedBenchmarkCampaign.value || undefined);
}

onMounted(() => {
  fetchMetrics();
  campaignsStore.listen();
  if (isBusinessPlus.value) {
    fetchBestTimes();
    fetchBenchmarks();
  }
});

function exportCsv() {
  if (!metrics.value) return;
  const m = metrics.value;
  const headers = ['Metric', 'Value'];
  const rows: (string | number)[][] = [
    ['Total Impressions', m.totalImpressions],
    ['Total Clicks', m.totalClicks],
    ['Total Likes', m.totalLikes],
    ['Total Shares', m.totalShares],
    ['Total Comments', m.totalComments],
    ['Avg Engagement Rate', `${(m.avgEngagementRate * 100).toFixed(2)}%`],
    ['Avg Performance Score', m.avgPerformanceScore.toFixed(2)],
    ['Post Count', m.postCount],
  ];
  for (const [platform, data] of Object.entries(m.platformBreakdown)) {
    rows.push([`${platform} — Posts`, data.posts]);
    rows.push([`${platform} — Impressions`, data.impressions]);
    rows.push([`${platform} — Avg Engagement`, `${(data.engagement * 100).toFixed(2)}%`]);
  }
  downloadCsv('analytics-export.csv', headers, rows);
}
</script>

<template>
  <div>
    <h1 class="mb-lg">Analytics</h1>

    <div v-if="loading" style="text-align: center; padding: 3rem">
      <LoadingSpinner />
    </div>

    <template v-else-if="metrics && metrics.postCount > 0">
      <div class="grid-4 mb-lg">
        <MetricCard label="Total Impressions" :value="metrics.totalImpressions" />
        <MetricCard label="Total Clicks" :value="metrics.totalClicks" />
        <MetricCard label="Total Likes" :value="metrics.totalLikes" />
        <MetricCard label="Total Shares" :value="metrics.totalShares" />
      </div>

      <div class="grid-2 mb-lg">
        <MetricCard label="Avg Engagement Rate" :value="metrics.avgEngagementRate" format="percent" />
        <MetricCard label="Avg Performance Score" :value="metrics.avgPerformanceScore" format="raw" />
      </div>

      <BaseCard v-if="Object.keys(metrics.platformBreakdown).length > 0" class="mb-lg">
        <h3 class="mb-md">Platform Breakdown</h3>
        <div class="grid-3">
          <BaseCard
            v-for="(data, platform) in metrics.platformBreakdown"
            :key="platform"
            padding="sm"
          >
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem">
              <PlatformIcon :platform="platform as any" :size="24" />
              <strong style="text-transform: capitalize">{{ platform }}</strong>
            </div>
            <p class="text-secondary" style="font-size: 0.875rem">
              {{ data.posts }} posts &middot;
              {{ data.impressions.toLocaleString() }} impressions &middot;
              {{ (data.engagement * 100).toFixed(2) }}% avg engagement
            </p>
          </BaseCard>
        </div>
      </BaseCard>
      <!-- Pro Features -->
      <ProFeatureInline feature-name="Export CSV" class="mb-lg">
        <div style="display: flex; justify-content: flex-end" class="mb-lg">
          <BaseButton variant="secondary" @click="exportCsv">Export CSV</BaseButton>
        </div>
      </ProFeatureInline>

      <ProFeatureInline feature-name="Best Time to Post" class="mb-lg">
        <BaseCard class="mb-lg">
          <LoadingSpinner v-if="bestTimesLoading" />
          <BestTimeHeatmap v-else-if="bestTimes" :heatmap="bestTimes" />
          <p v-else class="text-muted">Not enough data to determine best posting times yet.</p>
        </BaseCard>
      </ProFeatureInline>

      <ProFeatureInline feature-name="Performance Benchmarks" class="mb-lg">
        <BaseCard class="mb-lg">
          <div class="benchmark-controls mb-md">
            <h3 class="benchmark-controls__title">Performance Benchmarks</h3>
            <select
              v-model="selectedBenchmarkCampaign"
              class="benchmark-controls__select"
              @change="onBenchmarkCampaignChange"
            >
              <option value="">Org-wide (no campaign)</option>
              <option
                v-for="c in campaignsStore.campaigns"
                :key="c.id"
                :value="c.id"
              >{{ c.name }}</option>
            </select>
          </div>
          <LoadingSpinner v-if="benchmarksLoading" />
          <BenchmarkComparison
            v-else-if="benchmarks"
            :org-avg="benchmarks.orgAvg"
            :campaign-avg="benchmarks.campaignAvg"
          />
          <p v-else class="text-muted">Not enough data for benchmarks yet.</p>
        </BaseCard>
      </ProFeatureInline>
    </template>

    <!-- Empty state -->
    <BaseCard v-else class="empty-state">
      <h2 class="mb-sm">No Analytics Data Yet</h2>
      <p class="text-muted mb-md">Analytics become available after your first posts are published and engagement data is collected. The system pulls metrics every 6 hours.</p>
      <div class="empty-state__steps">
        <p class="text-secondary">1. Create and launch a campaign</p>
        <p class="text-secondary">2. AI generates and publishes content</p>
        <p class="text-secondary">3. Metrics are pulled automatically</p>
        <p class="text-secondary">4. Insights feed back into the next iteration</p>
      </div>
      <BaseButton variant="secondary" class="mt-lg" @click="navigateTo('/campaigns')">Go to Campaigns</BaseButton>
    </BaseCard>
  </div>
</template>

<style lang="scss" scoped>
.benchmark-controls {
  display: flex;
  align-items: center;
  gap: $space-md;

  &__title {
    @include heading-style;
    font-size: $font-size-base;
    white-space: nowrap;
  }

  &__select {
    font-family: $font-family;
    font-size: $font-size-sm;
    font-weight: 700;
    padding: $space-xs $space-md;
    border: $border-style;
    background: $color-surface;
    color: $color-text;
    cursor: pointer;
    min-width: 200px;

    &:focus {
      outline: 2px solid $color-primary;
      outline-offset: -2px;
    }
  }
}

.empty-state {
  text-align: center;
  padding: $space-xl;

  &__steps {
    display: flex;
    flex-direction: column;
    gap: $space-sm;
    margin-top: $space-lg;
    text-align: left;
    max-width: 400px;
    margin-left: auto;
    margin-right: auto;

    p {
      font-size: $font-size-sm;
      padding: $space-sm;
      border-bottom: 1px solid $color-border;
      font-weight: 700;
    }
  }
}
</style>
