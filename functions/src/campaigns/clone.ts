import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';
import { checkActiveCampaignLimit } from '../middleware/tierCheck';
import type { Tier } from '../config/constants';

export const cloneCampaign = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId } = request.data as { campaignId: string };

  if (!campaignId) {
    throw new HttpsError('invalid-argument', 'campaignId is required');
  }

  const campaignDoc = await db.collection('campaigns').doc(campaignId).get();
  if (!campaignDoc.exists) {
    throw new HttpsError('not-found', 'Campaign not found');
  }

  const source = campaignDoc.data()!;
  if (source.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Not your campaign');
  }

  // New clone is always a draft, so no active limit check needed

  const cloneRef = db.collection('campaigns').doc();
  await cloneRef.set({
    orgId: ctx.orgId,
    createdBy: ctx.uid,
    name: `${source.name} (Copy)`,
    goal: source.goal,
    targetAudience: source.targetAudience,
    tone: source.tone,
    topics: source.topics,
    callToAction: source.callToAction,
    linkUrl: source.linkUrl || null,
    platforms: source.platforms,
    socialAccountIds: source.socialAccountIds,
    postsPerDay: source.postsPerDay,
    preferredTimes: source.preferredTimes,
    timezone: source.timezone,
    status: 'draft',
    iteration: 0,
    maxIterations: null,
    isSelfPromo: false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    launchedAt: null,
    pausedAt: null,
    nextGenerationAt: null,
  });

  return { campaignId: cloneRef.id };
});
