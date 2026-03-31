import { onCall } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth, requireOwner } from '../middleware/auth';

export const bootstrapSelfPromotion = onCall(async (request) => {
  const ctx = await requireAuth(request);
  requireOwner(ctx);

  const campaignRef = db.collection('campaigns').doc();
  await campaignRef.set({
    orgId: ctx.orgId,
    createdBy: ctx.uid,
    name: 'Self-Promotion: AI Marketing Platform',
    goal: 'Drive signups and awareness for our AI-powered social media marketing platform',
    targetAudience: 'Small business owners, marketing managers, solopreneurs, SaaS founders aged 25-55 who manage their own social media',
    tone: 'confident, helpful, data-driven, slightly provocative',
    topics: [
      'AI-powered marketing automation',
      'Social media ROI optimization',
      'Time savings from automation',
      'Data-driven content strategy',
      'Competitive advantage through AI',
    ],
    callToAction: 'Start your free trial today',
    linkUrl: process.env.APP_URL || null,
    platforms: ['facebook', 'twitter', 'linkedin'],
    socialAccountIds: [], // Must be populated with connected accounts
    postsPerDay: 3,
    preferredTimes: ['09:00', '13:00', '18:00'],
    timezone: 'UTC',
    status: 'draft',
    iteration: 0,
    maxIterations: null,
    isSelfPromo: true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    launchedAt: null,
    pausedAt: null,
    nextGenerationAt: null,
  });

  return { campaignId: campaignRef.id };
});
