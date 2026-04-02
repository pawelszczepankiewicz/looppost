import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { TIER_LIMITS, type Tier } from '../config/constants';

const TIER_RANK: Record<string, number> = {
  free: 0,
  business: 1,
  enterprise: 2,
};

export function requireTier(currentTier: string, minTier: string): void {
  const current = TIER_RANK[currentTier] ?? 0;
  const required = TIER_RANK[minTier] ?? 0;
  if (current < required) {
    throw new HttpsError(
      'permission-denied',
      `This feature requires ${minTier} plan or higher. Current plan: ${currentTier}.`
    );
  }
}

type UsageResource = 'postsPerMonth' | 'aiCallsPerMonth' | 'imagesPerMonth';
type UsageField = 'postsThisMonth' | 'aiCallsThisMonth' | 'imagesThisMonth';

const RESOURCE_TO_FIELD: Record<UsageResource, UsageField> = {
  postsPerMonth: 'postsThisMonth',
  aiCallsPerMonth: 'aiCallsThisMonth',
  imagesPerMonth: 'imagesThisMonth',
};

export async function checkUsageLimit(
  orgId: string,
  resource: UsageResource
): Promise<void> {
  const orgDoc = await db.collection('organizations').doc(orgId).get();
  const org = orgDoc.data()!;

  const tier = org.tier as Tier;
  const limit = TIER_LIMITS[tier][resource];

  if (limit === -1) return; // Unlimited

  const field = RESOURCE_TO_FIELD[resource];
  const currentUsage = org.usage?.[field] || 0;

  if (currentUsage >= limit) {
    throw new HttpsError(
      'resource-exhausted',
      `Monthly ${resource} limit reached (${limit}). Upgrade your plan.`
    );
  }
}

export async function incrementUsage(
  orgId: string,
  field: UsageField,
  amount: number = 1
): Promise<void> {
  await db.collection('organizations').doc(orgId).update({
    [`usage.${field}`]: FieldValue.increment(amount),
  });
}

export function checkPlatformAccess(tier: Tier, platform: string): void {
  const allowed = TIER_LIMITS[tier].platforms;
  if (!allowed.includes(platform)) {
    throw new HttpsError(
      'permission-denied',
      `Platform "${platform}" not available on ${tier} plan`
    );
  }
}

export async function checkConnectedAccountLimit(orgId: string, tier: Tier): Promise<void> {
  const limit = TIER_LIMITS[tier].connectedAccounts;
  if (limit === -1) return;

  const snap = await db.collection('social_accounts')
    .where('orgId', '==', orgId)
    .where('isActive', '==', true)
    .count()
    .get();

  if (snap.data().count >= limit) {
    throw new HttpsError(
      'resource-exhausted',
      `Connected account limit reached (${limit}). Upgrade your plan.`
    );
  }
}

export async function checkActiveCampaignLimit(orgId: string, tier: Tier): Promise<void> {
  const limit = TIER_LIMITS[tier].campaignsActive;
  if (limit === -1) return;

  const snap = await db.collection('campaigns')
    .where('orgId', '==', orgId)
    .where('status', '==', 'active')
    .count()
    .get();

  if (snap.data().count >= limit) {
    throw new HttpsError(
      'resource-exhausted',
      `Active campaign limit reached (${limit}). Upgrade your plan.`
    );
  }
}
