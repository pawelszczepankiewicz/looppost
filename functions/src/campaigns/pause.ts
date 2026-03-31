import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

export const pauseCampaign = onCall(async (request) => {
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

  if (campaign.status !== 'active') {
    throw new HttpsError('failed-precondition', 'Campaign is not active');
  }

  await campaignRef.update({
    status: 'paused',
    pausedAt: FieldValue.serverTimestamp(),
    nextGenerationAt: null,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { success: true };
});
