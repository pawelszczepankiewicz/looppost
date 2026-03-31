import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

export const getCampaignInsights = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId, limit: limitParam } = request.data as { campaignId: string; limit?: number };

  if (!campaignId) {
    throw new HttpsError('invalid-argument', 'campaignId required');
  }

  const campaignDoc = await db.collection('campaigns').doc(campaignId).get();
  if (!campaignDoc.exists || campaignDoc.data()!.orgId !== ctx.orgId) {
    throw new HttpsError('not-found', 'Campaign not found');
  }

  const insightsSnap = await campaignDoc.ref
    .collection('insights')
    .orderBy('createdAt', 'desc')
    .limit(limitParam || 10)
    .get();

  const insights = insightsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  // Also get learning entries for this org
  const learningSnap = await db.collection('learning_data')
    .doc(ctx.orgId)
    .collection('entries')
    .orderBy('confidence', 'desc')
    .limit(20)
    .get();

  const patterns = learningSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  return { insights, patterns };
});
