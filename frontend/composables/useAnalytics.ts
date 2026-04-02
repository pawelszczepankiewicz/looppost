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

interface BenchmarkData {
  orgAvg: {
    avgImpressions: number;
    avgClicks: number;
    avgLikes: number;
    avgComments: number;
    avgEngagement: number;
    postCount: number;
  };
  campaignAvg: {
    avgImpressions: number;
    avgClicks: number;
    avgLikes: number;
    avgComments: number;
    avgEngagement: number;
    postCount: number;
  } | null;
}

export function useAnalytics() {
  const metrics = ref<AggregatedMetrics | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const bestTimes = ref<number[][] | null>(null);
  const bestTimesLoading = ref(false);

  const benchmarks = ref<BenchmarkData | null>(null);
  const benchmarksLoading = ref(false);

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

  async function fetchBestTimes() {
    bestTimesLoading.value = true;
    try {
      const functions = getFunctions();
      const fn = httpsCallable(functions, 'getBestTimesToPost');
      const result = await fn({});
      bestTimes.value = (result.data as any).heatmap;
    } catch {
      // Silently fail — feature may not be available for tier
    } finally {
      bestTimesLoading.value = false;
    }
  }

  async function fetchBenchmarks(campaignId?: string) {
    benchmarksLoading.value = true;
    try {
      const functions = getFunctions();
      const fn = httpsCallable(functions, 'getPerformanceBenchmarks');
      const result = await fn({ campaignId });
      benchmarks.value = result.data as BenchmarkData;
    } catch {
      // Silently fail — feature may not be available for tier
    } finally {
      benchmarksLoading.value = false;
    }
  }

  return {
    metrics, loading, error, fetchMetrics,
    bestTimes, bestTimesLoading, fetchBestTimes,
    benchmarks, benchmarksLoading, fetchBenchmarks,
  };
}
