import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';
import { checkActiveCampaignLimit, checkPlatformAccess } from '../middleware/tierCheck';
import { campaignSchema } from '../utils/validators';
import { TIER_LIMITS, type Tier } from '../config/constants';

export const createCampaign = onCall(async (request) => {
  const ctx = await requireAuth(request);

  // Validate input
  const validated = campaignSchema.parse(request.data);

  // Check active campaign limit
  await checkActiveCampaignLimit(ctx.orgId, ctx.tier as Tier);

  // Check platform access
  for (const platform of validated.platforms) {
    checkPlatformAccess(ctx.tier as Tier, platform);
  }

  const campaignRef = db.collection('campaigns').doc();
  await campaignRef.set({
    orgId: ctx.orgId,
    createdBy: ctx.uid,
    name: validated.name,
    goal: validated.goal,
    targetAudience: validated.targetAudience,
    tone: validated.tone,
    topics: validated.topics,
    callToAction: validated.callToAction,
    linkUrl: validated.linkUrl || null,
    platforms: validated.platforms,
    socialAccountIds: validated.socialAccountIds,
    postsPerDay: validated.postsPerDay,
    preferredTimes: validated.preferredTimes,
    timezone: validated.timezone,
    status: 'draft',
    iteration: 0,
    maxIterations: null,
    isSelfPromo: false,
    autoApprove: validated.autoApprove,
    variantsPerIteration: Math.min(validated.variantsPerIteration, TIER_LIMITS[ctx.tier as Tier].variantsPerGeneration),
    language: validated.language,
    imageDirection: validated.imageDirection || '',
    knowledgeBaseUrls: validated.knowledgeBaseUrls || [],
    includeHashtags: validated.includeHashtags || false,
    allowTextInImage: validated.allowTextInImage || false,
    imagePlatforms: validated.imagePlatforms?.length ? validated.imagePlatforms : validated.platforms,
    recycleTopPosts: validated.recycleTopPosts || false,
    recycleCooldownDays: validated.recycleCooldownDays || 30,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    launchedAt: null,
    pausedAt: null,
    nextGenerationAt: null,
  });

  return { campaignId: campaignRef.id };
});
