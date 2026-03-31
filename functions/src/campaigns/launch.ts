import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { PubSub } from '@google-cloud/pubsub';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';
import { checkActiveCampaignLimit } from '../middleware/tierCheck';
import type { Tier } from '../config/constants';

const pubsub = new PubSub();

export const launchCampaign = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId } = request.data as { campaignId: string };

  if (!campaignId) {
    throw new HttpsError('invalid-argument', 'campaignId is required');
  }

  const campaignRef = db.collection('campaigns').doc(campaignId);
  const campaignDoc = await campaignRef.get();

  if (!campaignDoc.exists) {
    throw new HttpsError('not-found', 'Campaign not found');
  }

  const campaign = campaignDoc.data()!;

  if (campaign.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Not your campaign');
  }

  if (campaign.status !== 'draft' && campaign.status !== 'paused') {
    throw new HttpsError('failed-precondition', `Cannot launch campaign in "${campaign.status}" status`);
  }

  // Check limits only when launching (not when resuming from paused)
  if (campaign.status === 'draft') {
    await checkActiveCampaignLimit(ctx.orgId, ctx.tier as Tier);
  }

  await campaignRef.update({
    status: 'active',
    launchedAt: campaign.launchedAt || FieldValue.serverTimestamp(),
    pausedAt: null,
    nextGenerationAt: FieldValue.serverTimestamp(), // Generate immediately
    updatedAt: FieldValue.serverTimestamp(),
  });

  // Trigger first generation
  await pubsub.topic('campaign.generate').publishMessage({
    json: { campaignId },
  });

  return { success: true };
});
