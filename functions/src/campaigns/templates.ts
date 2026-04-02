import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';
import { requireTier } from '../middleware/tierCheck';

export const saveAsTemplate = onCall(async (request) => {
  const ctx = await requireAuth(request);
  requireTier(ctx.tier, 'business');

  const { campaignId, name } = request.data;
  if (!campaignId || !name) {
    throw new HttpsError('invalid-argument', 'campaignId and name are required');
  }

  const campaignDoc = await db.collection('campaigns').doc(campaignId).get();
  if (!campaignDoc.exists) {
    throw new HttpsError('not-found', 'Campaign not found');
  }

  const campaign = campaignDoc.data()!;
  if (campaign.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Campaign does not belong to your organization');
  }

  const templateRef = db.collection('templates').doc(ctx.orgId).collection('items').doc();
  await templateRef.set({
    name,
    orgId: ctx.orgId,
    createdBy: ctx.uid,
    goal: campaign.goal,
    targetAudience: campaign.targetAudience,
    tone: campaign.tone,
    topics: campaign.topics,
    callToAction: campaign.callToAction,
    linkUrl: campaign.linkUrl || null,
    platforms: campaign.platforms,
    postsPerDay: campaign.postsPerDay,
    variantsPerIteration: campaign.variantsPerIteration,
    language: campaign.language || 'English',
    imageDirection: campaign.imageDirection || '',
    knowledgeBaseUrls: campaign.knowledgeBaseUrls || [],
    includeHashtags: campaign.includeHashtags || false,
    recycleTopPosts: campaign.recycleTopPosts || false,
    recycleCooldownDays: campaign.recycleCooldownDays || 30,
    createdAt: FieldValue.serverTimestamp(),
  });

  return { templateId: templateRef.id };
});

export const getTemplates = onCall(async (request) => {
  const ctx = await requireAuth(request);
  requireTier(ctx.tier, 'business');

  const snap = await db.collection('templates').doc(ctx.orgId)
    .collection('items')
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();

  return {
    templates: snap.docs.map(d => ({ id: d.id, ...d.data() })),
  };
});

export const deleteTemplate = onCall(async (request) => {
  const ctx = await requireAuth(request);
  requireTier(ctx.tier, 'business');

  const { templateId } = request.data;
  if (!templateId) {
    throw new HttpsError('invalid-argument', 'templateId is required');
  }

  const ref = db.collection('templates').doc(ctx.orgId).collection('items').doc(templateId);
  const doc = await ref.get();

  if (!doc.exists) {
    throw new HttpsError('not-found', 'Template not found');
  }

  await ref.delete();
  return { success: true };
});
