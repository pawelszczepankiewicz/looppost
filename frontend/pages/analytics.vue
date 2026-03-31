<script setup lang="ts">
import { useAnalytics } from '~/composables/useAnalytics';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const { metrics, loading, fetchMetrics } = useAnalytics();

onMounted(() => {
  fetchMetrics();
});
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
