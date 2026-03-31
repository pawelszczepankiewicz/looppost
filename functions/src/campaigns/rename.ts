import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

export const renameCampaign = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId, name } = request.data as { campaignId: string; name: string };

  if (!campaignId) {
    throw new HttpsError('invalid-argument', 'campaignId is required');
  }

  if (!name || typeof name !== 'string' || name.trim().length < 1 || name.trim().length > 100) {
    throw new HttpsError('invalid-argument', 'Name must be 1–100 characters');
  }

  const campaignRef = db.collection('campaigns').doc(campaignId);
  const campaignDoc = await campaignRef.get();

  if (!campaignDoc.exists) {
    throw new HttpsError('not-found', 'Campaign not found');
  }

  if (campaignDoc.data()!.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Not your campaign');
  }

  await campaignRef.update({
    name: name.trim(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { success: true };
});
