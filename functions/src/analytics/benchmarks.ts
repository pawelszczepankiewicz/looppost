import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';
import { requireTier } from '../middleware/tierCheck';

export const getPerformanceBenchmarks = onCall(async (request) => {
  const ctx = await requireAuth(request);
  requireTier(ctx.tier, 'business');

  const { campaignId } = request.data || {};

  // Get org-wide metrics
  const campaignsSnap = await db.collection('campaigns')
    .where('orgId', '==', ctx.orgId)
    .get();

  let orgTotalImpressions = 0;
  let orgTotalClicks = 0;
  let orgTotalLikes = 0;
  let orgTotalComments = 0;
  let orgTotalEngagement = 0;
  let orgPostCount = 0;

  let campaignTotalImpressions = 0;
  let campaignTotalClicks = 0;
  let campaignTotalLikes = 0;
  let campaignTotalComments = 0;
  let campaignTotalEngagement = 0;
  let campaignPostCount = 0;

  for (const campaignDoc of campaignsSnap.docs) {
    const analyticsSnap = await campaignDoc.ref.collection('analytics')
      .get();

    for (const aDoc of analyticsSnap.docs) {
      const a = aDoc.data();
      orgTotalImpressions += a.impressions || 0;
      orgTotalClicks += a.clicks || 0;
      orgTotalLikes += a.likes || 0;
      orgTotalComments += a.comments || 0;
      orgTotalEngagement += a.engagementRate || 0;
      orgPostCount++;

      if (campaignId && campaignDoc.id === campaignId) {
        campaignTotalImpressions += a.impressions || 0;
        campaignTotalClicks += a.clicks || 0;
        campaignTotalLikes += a.likes || 0;
        campaignTotalComments += a.comments || 0;
        campaignTotalEngagement += a.engagementRate || 0;
        campaignPostCount++;
      }
    }
  }

  const orgAvg = {
    avgImpressions: orgPostCount > 0 ? orgTotalImpressions / orgPostCount : 0,
    avgClicks: orgPostCount > 0 ? orgTotalClicks / orgPostCount : 0,
    avgLikes: orgPostCount > 0 ? orgTotalLikes / orgPostCount : 0,
    avgComments: orgPostCount > 0 ? orgTotalComments / orgPostCount : 0,
    avgEngagement: orgPostCount > 0 ? orgTotalEngagement / orgPostCount : 0,
    postCount: orgPostCount,
  };

  const campaignAvg = campaignId ? {
    avgImpressions: campaignPostCount > 0 ? campaignTotalImpressions / campaignPostCount : 0,
    avgClicks: campaignPostCount > 0 ? campaignTotalClicks / campaignPostCount : 0,
    avgLikes: campaignPostCount > 0 ? campaignTotalLikes / campaignPostCount : 0,
    avgComments: campaignPostCount > 0 ? campaignTotalComments / campaignPostCount : 0,
    avgEngagement: campaignPostCount > 0 ? campaignTotalEngagement / campaignPostCount : 0,
    postCount: campaignPostCount,
  } : null;

  return { orgAvg, campaignAvg };
});
