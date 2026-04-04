import type { Timestamp } from 'firebase/firestore';

export type Platform = 'facebook' | 'twitter' | 'linkedin';
export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed' | 'failed';
export type Tier = 'free' | 'business' | 'enterprise';

export interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  orgId: string;
  role: 'owner' | 'member';
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
  onboardingComplete: boolean;
}

export interface Organization {
  id: string;
  name: string;
  ownerId: string;
  stripeCustomerId: string | null;
  tier: Tier;
  createdAt: Timestamp;
  settings: {
    defaultTone: string;
    defaultLanguage: string;
    autoPublish: boolean;
    selfPromoEnabled: boolean;
    brandVoice?: {
      brandName: string;
      voiceDescription: string;
      keyPhrases: string[];
      wordsToAvoid: string[];
    };
  };
  usage: {
    postsThisMonth: number;
    aiCallsThisMonth: number;
    imagesThisMonth: number;
    usageResetAt: Timestamp;
  };
}

export interface Subscription {
  orgId: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  status: string;
  tier: Tier;
  currentPeriodEnd: Timestamp | null;
  cancelAtPeriodEnd: boolean;
}

export interface SocialAccount {
  id: string;
  orgId: string;
  platform: Platform;
  platformUserId: string;
  platformUserName: string;
  accountType: 'page' | 'profile';
  isActive: boolean;
  connectedAt: Timestamp;
  lastPublishedAt: Timestamp | null;
  lastError: string | null;
}

export interface Campaign {
  id: string;
  orgId: string;
  createdBy: string;
  name: string;
  goal: string;
  targetAudience: string;
  tone: string;
  topics: string[];
  callToAction: string;
  linkUrl: string | null;
  platforms: Platform[];
  socialAccountIds: string[];
  postsPerDay: number;
  preferredTimes: string[];
  timezone: string;
  status: CampaignStatus;
  iteration: number;
  maxIterations: number | null;
  isSelfPromo: boolean;
  autoApprove: boolean;
  variantsPerIteration: number;
  language: string;
  imageDirection: string;
  knowledgeBaseUrls: string[];
  includeHashtags: boolean;
  allowTextInImage: boolean;
  imagePlatforms: Platform[];
  recycleTopPosts: boolean;
  recycleCooldownDays: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  launchedAt: Timestamp | null;
  nextGenerationAt: Timestamp | null;
}

export interface CampaignTemplate {
  id: string;
  name: string;
  orgId: string;
  createdBy: string;
  goal: string;
  targetAudience: string;
  tone: string;
  topics: string[];
  callToAction: string;
  linkUrl: string | null;
  platforms: Platform[];
  postsPerDay: number;
  variantsPerIteration: number;
  language: string;
  imageDirection: string;
  knowledgeBaseUrls: string[];
  includeHashtags: boolean;
  allowTextInImage: boolean;
  imagePlatforms: Platform[];
  recycleTopPosts: boolean;
  recycleCooldownDays: number;
  createdAt: Timestamp;
}

export interface PostVariant {
  id: string;
  campaignId: string;
  iteration: number;
  textContent: Record<string, string | null>;
  imageUrl: string | null;
  tags: string[];
  parentVariantId: string | null;
  status: string;
  createdAt: Timestamp;
}

export interface Post {
  id: string;
  campaignId: string;
  variantId: string;
  platform: Platform;
  socialAccountId: string;
  platformPostId: string | null;
  publishedUrl: string | null;
  textContent: string;
  imageUrl: string | null;
  status: string;
  publishedAt: Timestamp | null;
  failureReason: string | null;
  isRecycled?: boolean;
  originalPostId?: string | null;
}

export interface AnalyticsSnapshot {
  id: string;
  postId: string;
  variantId: string;
  platform: Platform;
  impressions: number;
  reach: number;
  clicks: number;
  likes: number;
  shares: number;
  comments: number;
  engagementRate: number;
  performanceScore: number;
  pulledAt: Timestamp;
}

export interface Insight {
  id: string;
  iteration: number;
  type: string;
  summary: string;
  details: {
    topPerformingVariants: string[];
    bottomPerformingVariants: string[];
    winningPatterns: string[];
    losingPatterns: string[];
    platformBreakdown: Record<string, { avgEngagement: number; bestTimeSlot: string }>;
  };
  directives: string[];
  createdAt: Timestamp;
}

export const TIER_LIMITS = {
  free: { postsPerMonth: 15, aiCallsPerMonth: 50, imagesPerMonth: 10, connectedAccounts: 1, campaignsActive: 1, platforms: ['twitter'] as string[] },
  business: { postsPerMonth: 300, aiCallsPerMonth: 500, imagesPerMonth: 100, connectedAccounts: 3, campaignsActive: 3, platforms: ['facebook', 'twitter', 'linkedin'] as string[] },
  enterprise: { postsPerMonth: 1000, aiCallsPerMonth: 1000, imagesPerMonth: 500, connectedAccounts: 10, campaignsActive: 10, platforms: ['facebook', 'twitter', 'linkedin'] as string[] },
} as const;
