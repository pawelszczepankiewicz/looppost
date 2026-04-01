export const TIER_LIMITS = {
  free: {
    postsPerMonth: 15,
    aiCallsPerMonth: 50,
    imagesPerMonth: 10,
    connectedAccounts: 1,
    campaignsActive: 1,
    variantsPerGeneration: 2,
    platforms: ['twitter'] as string[],
  },
  business: {
    postsPerMonth: 300,
    aiCallsPerMonth: 500,
    imagesPerMonth: 100,
    connectedAccounts: 3,
    campaignsActive: 3,
    variantsPerGeneration: 5,
    platforms: ['facebook', 'twitter', 'linkedin'] as string[],
  },
  enterprise: {
    postsPerMonth: 1000,
    aiCallsPerMonth: 1000,
    imagesPerMonth: 500,
    connectedAccounts: 10,
    campaignsActive: 10,
    variantsPerGeneration: 10,
    platforms: ['facebook', 'twitter', 'linkedin'] as string[],
  },
} satisfies Record<string, {
  postsPerMonth: number;
  aiCallsPerMonth: number;
  imagesPerMonth: number;
  connectedAccounts: number;
  campaignsActive: number;
  variantsPerGeneration: number;
  platforms: string[];
}>;

export type Tier = keyof typeof TIER_LIMITS;

export const STRIPE_PRICES: Record<string, string> = {
  business_monthly: process.env.STRIPE_PRICE_BUSINESS_MONTHLY || 'price_1TGjzGD9xHjsHM0qscSwE1dq',
  business_yearly: process.env.STRIPE_PRICE_BUSINESS_YEARLY || 'price_business_yearly',
  enterprise_monthly: process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY || 'price_1TGjzDD9xHjsHM0qUiHwhu9T',
  enterprise_yearly: process.env.STRIPE_PRICE_ENTERPRISE_YEARLY || 'price_enterprise_yearly',
};

export const RATE_LIMITS = {
  facebook: { perHour: 25, perDay: 100 },
  twitter: { perHour: 15, perDay: 50 },
  linkedin: { perHour: 20, perDay: 100 },
} as const;

export type Platform = 'facebook' | 'twitter' | 'linkedin';
export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed' | 'failed';
export type PostStatus = 'scheduled' | 'pending_approval' | 'publishing' | 'published' | 'failed' | 'rate_limited' | 'canceled' | 'deleted_from_platform';
export type VariantStatus = 'generated' | 'approved' | 'rejected' | 'published' | 'failed';
