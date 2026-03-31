import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

export const deleteCampaign = onCall(async (request) => {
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

  if (campaign.status === 'active') {
    throw new HttpsError('failed-precondition', 'Pause the campaign before deleting');
  }

  // Delete subcollections (variants, posts, analytics, insights)
  const subcollections = ['variants', 'posts', 'analytics', 'insights'];
  for (const sub of subcollections) {
    const snap = await campaignRef.collection(sub).limit(500).get();
    if (!snap.empty) {
      const batch = db.batch();
      snap.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    }
  }

  await campaignRef.delete();
  return { success: true };
});
