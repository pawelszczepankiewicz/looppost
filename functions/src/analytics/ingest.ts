import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { FieldValue } from 'firebase-admin/firestore';
import { PubSub } from '@google-cloud/pubsub';
import { db } from '../config/firebase';
import { getFacebookMetrics } from '../social/facebook';
import { getTwitterMetrics } from '../social/twitter';
import { getLinkedInMetrics } from '../social/linkedin';
import type { Platform } from '../config/constants';
import { logError } from '../utils/logError';

const pubsub = new PubSub();

const METRIC_FETCHERS: Record<Platform, (accountId: string, postId: string) => Promise<Record<string, number>>> = {
  facebook: getFacebookMetrics,
  twitter: getTwitterMetrics,
  linkedin: getLinkedInMetrics,
};

function computePerformanceScore(metrics: Record<string, number>): number {
  const impressions = metrics.impressions;
  const engagementRate = impressions > 0
    ? (metrics.likes + metrics.shares + metrics.comments + metrics.clicks) / impressions
    : 0;

  return Math.min(100, Math.round(
    (engagementRate * 1000) +
    (Math.log10(impressions + 1) * 10) +
    (metrics.clicks * 2) +
    (metrics.shares * 5)
  ));
}

export const ingestAnalytics = onMessagePublished(
  {
    topic: 'analytics.ingest',
    timeoutSeconds: 300,
    memory: '512MiB',
  },
  async (event) => {
    const campaignsSnap = await db.collection('campaigns')
      .where('status', '==', 'active')
      .get();

    for (const campaignDoc of campaignsSnap.docs) {
      const postsSnap = await campaignDoc.ref.collection('posts')
        .where('status', '==', 'published')
        .get();

      for (const postDoc of postsSnap.docs) {
        const post = postDoc.data();
        if (!post.platformPostId) continue;

        try {
          const fetcher = METRIC_FETCHERS[post.platform as Platform];
          if (!fetcher) continue;

          const metrics = await fetcher(post.socialAccountId, post.platformPostId);

          const engagementRate = metrics.impressions > 0
            ? (metrics.likes + metrics.shares + metrics.comments + metrics.clicks) / metrics.impressions
            : 0;

          const performanceScore = computePerformanceScore(metrics);

          await campaignDoc.ref.collection('analytics').add({
            postId: postDoc.id,
            variantId: post.variantId,
            platform: post.platform,
            impressions: metrics.impressions,
            reach: metrics.reach,
            clicks: metrics.clicks,
            likes: metrics.likes,
            shares: metrics.shares,
            comments: metrics.comments,
            engagementRate,
            performanceScore,
            pulledAt: FieldValue.serverTimestamp(),
          });
        } catch (err) {
          logError('ingestAnalytics', err, { postId: postDoc.id });
        }
      }
    }

    // Trigger analysis after ingestion
    await pubsub.topic('analytics.analyze').publishMessage({
      json: { triggeredBy: 'ingestion-complete' },
    });
  }
);
