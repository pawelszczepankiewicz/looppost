import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

/**
 * One-off fix: update variant statuses to 'published' when their posts are already published.
 * Can be removed after running once.
 */
export const fixVariantStatuses = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId } = request.data as { campaignId: string };

  if (!campaignId) {
    throw new HttpsError('invalid-argument', 'campaignId is required');
  }

  const campaignDoc = await db.collection('campaigns').doc(campaignId).get();
  if (!campaignDoc.exists) {
    throw new HttpsError('not-found', 'Campaign not found');
  }
  if (campaignDoc.data()!.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Not your campaign');
  }

  const campaignRef = db.collection('campaigns').doc(campaignId);

  const postsSnap = await campaignRef.collection('posts')
    .where('status', '==', 'published')
    .get();

  const variantIds = [...new Set(postsSnap.docs.map(d => d.data().variantId).filter(Boolean))];

  let updated = 0;
  for (const vid of variantIds) {
    const vRef = campaignRef.collection('variants').doc(vid as string);
    const vDoc = await vRef.get();
    if (vDoc.exists && vDoc.data()!.status !== 'published') {
      await vRef.update({ status: 'published' });
      updated++;
    }
  }

  return { success: true, updated, total: variantIds.length };
});
