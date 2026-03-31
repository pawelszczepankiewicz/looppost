import { getFunctions, httpsCallable } from 'firebase/functions';

interface AggregatedMetrics {
  totalImpressions: number;
  totalClicks: number;
  totalLikes: number;
  totalShares: number;
  totalComments: number;
  avgEngagementRate: number;
  avgPerformanceScore: number;
  postCount: number;
  platformBreakdown: Record<string, {
    impressions: number;
    engagement: number;
    posts: number;
  }>;
}

export function useAnalytics() {
  const metrics = ref<AggregatedMetrics | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchMetrics(campaignId?: string) {
    loading.value = true;
    error.value = null;
    try {
      const functions = getFunctions();
      const fn = httpsCallable(functions, 'getAggregatedAnalytics');
      const result = await fn({ campaignId });
      metrics.value = result.data as AggregatedMetrics;
    } catch (err: any) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  return { metrics, loading, error, fetchMetrics };
}
