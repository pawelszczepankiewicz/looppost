import { db } from '../config/firebase';
import { TIER_LIMITS, type Tier } from '../config/constants';

interface SafeguardResult {
  canProceed: boolean;
  reason?: string;
}

export async function checkSafeguards(
  orgId: string,
  campaignId: string
): Promise<SafeguardResult> {
  const orgDoc = await db.collection('organizations').doc(orgId).get();
  if (!orgDoc.exists) return { canProceed: false, reason: 'Organization not found' };

  const org = orgDoc.data()!;
  const tier = org.tier as Tier;
  const limits = TIER_LIMITS[tier];

  // 1. Monthly post limit
  if (limits.postsPerMonth !== -1 && (org.usage?.postsThisMonth || 0) >= limits.postsPerMonth) {
    return { canProceed: false, reason: 'Monthly post limit reached' };
  }

  // 2. AI usage limit
  if (limits.aiCallsPerMonth !== -1 && (org.usage?.aiCallsThisMonth || 0) >= limits.aiCallsPerMonth) {
    return { canProceed: false, reason: 'Monthly AI usage limit reached' };
  }

  // 3. Anti-spam: max 10 posts per campaign per day
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentPostsSnap = await db.collection('campaigns').doc(campaignId)
    .collection('posts')
    .where('status', '==', 'published')
    .where('publishedAt', '>=', oneDayAgo)
    .count()
    .get();

  if (recentPostsSnap.data().count >= 10) {
    return { canProceed: false, reason: 'Daily post limit per campaign (anti-spam)' };
  }

  // 4. Subscription must be active
  const subDoc = await db.collection('subscriptions').doc(orgId).get();
  if (subDoc.exists) {
    const sub = subDoc.data()!;
    if (sub.status !== 'active' && sub.status !== 'trialing') {
      return { canProceed: false, reason: 'Subscription not active' };
    }
  }

  // 5. At least one active social account
  const accountsSnap = await db.collection('social_accounts')
    .where('orgId', '==', orgId)
    .where('isActive', '==', true)
    .limit(1)
    .get();

  if (accountsSnap.empty) {
    return { canProceed: false, reason: 'No active social accounts connected' };
  }

  return { canProceed: true };
}
