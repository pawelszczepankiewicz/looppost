import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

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

export const getAggregatedAnalytics = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId } = request.data as { campaignId?: string };

  let campaignDocs: FirebaseFirestore.QueryDocumentSnapshot[];

  if (campaignId) {
    const doc = await db.collection('campaigns').doc(campaignId).get();
    if (!doc.exists || doc.data()!.orgId !== ctx.orgId) {
      throw new HttpsError('not-found', 'Campaign not found');
    }
    campaignDocs = [doc as any];
  } else {
    const snap = await db.collection('campaigns')
      .where('orgId', '==', ctx.orgId)
      .get();
    campaignDocs = snap.docs;
  }

  const result: AggregatedMetrics = {
    totalImpressions: 0,
    totalClicks: 0,
    totalLikes: 0,
    totalShares: 0,
    totalComments: 0,
    avgEngagementRate: 0,
    avgPerformanceScore: 0,
    postCount: 0,
    platformBreakdown: {},
  };

  let engagementSum = 0;
  let scoreSum = 0;

  for (const campaignDoc of campaignDocs) {
    // Get latest analytics per post (deduped by postId)
    const analyticsSnap = await campaignDoc.ref.collection('analytics')
      .orderBy('pulledAt', 'desc')
      .get();

    const seenPosts = new Set<string>();

    for (const doc of analyticsSnap.docs) {
      const data = doc.data();
      if (seenPosts.has(data.postId)) continue;
      seenPosts.add(data.postId);

      result.totalImpressions += data.impressions || 0;
      result.totalClicks += data.clicks || 0;
      result.totalLikes += data.likes || 0;
      result.totalShares += data.shares || 0;
      result.totalComments += data.comments || 0;
      engagementSum += data.engagementRate || 0;
      scoreSum += data.performanceScore || 0;
      result.postCount++;

      const platform = data.platform;
      if (!result.platformBreakdown[platform]) {
        result.platformBreakdown[platform] = { impressions: 0, engagement: 0, posts: 0 };
      }
      result.platformBreakdown[platform].impressions += data.impressions || 0;
      result.platformBreakdown[platform].engagement += data.engagementRate || 0;
      result.platformBreakdown[platform].posts++;
    }
  }

  if (result.postCount > 0) {
    result.avgEngagementRate = engagementSum / result.postCount;
    result.avgPerformanceScore = scoreSum / result.postCount;

    for (const platform of Object.keys(result.platformBreakdown)) {
      const pb = result.platformBreakdown[platform];
      if (pb.posts > 0) {
        pb.engagement = pb.engagement / pb.posts;
      }
    }
  }

  return result;
});
