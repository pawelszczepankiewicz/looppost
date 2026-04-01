import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';
import { campaignUpdateSchema } from '../utils/validators';
import { TIER_LIMITS, type Tier } from '../config/constants';

export const updateCampaign = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId, updates } = request.data as { campaignId: string; updates: unknown };

  if (!campaignId) {
    throw new HttpsError('invalid-argument', 'campaignId is required');
  }

  if (!updates || typeof updates !== 'object' || Object.keys(updates as object).length === 0) {
    throw new HttpsError('invalid-argument', 'At least one field to update is required');
  }

  const parsed = campaignUpdateSchema.safeParse(updates);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues.map(i => i.message).join(', '));
  }

  const campaignRef = db.collection('campaigns').doc(campaignId);
  const campaignDoc = await campaignRef.get();

  if (!campaignDoc.exists) {
    throw new HttpsError('not-found', 'Campaign not found');
  }

  if (campaignDoc.data()!.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Not your campaign');
  }

  // Clamp variantsPerIteration to tier max
  if (parsed.data.variantsPerIteration != null) {
    const tierMax = TIER_LIMITS[ctx.tier as Tier].variantsPerGeneration;
    parsed.data.variantsPerIteration = Math.min(parsed.data.variantsPerIteration, tierMax);
  }

  await campaignRef.update({
    ...parsed.data,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { success: true };
});
