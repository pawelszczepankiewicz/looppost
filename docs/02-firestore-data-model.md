# 2. Firestore Data Model

## Collection Map

```
firestore/
├── users/{userId}
├── organizations/{orgId}
│   ├── /members/{userId}
├── subscriptions/{orgId}
├── social_accounts/{accountId}
├── campaigns/{campaignId}
│   ├── /variants/{variantId}
│   ├── /posts/{postId}
│   ├── /analytics/{snapshotId}
│   └── /insights/{insightId}
└── learning_data/{orgId}/entries/{entryId}
```

## Collection: `users`

```typescript
// Document ID: Firebase Auth UID
interface User {
  email: string;
  displayName: string;
  photoURL: string | null;
  orgId: string;                  // Reference to organization
  role: 'owner' | 'member';
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
  onboardingComplete: boolean;
}
```

## Collection: `organizations`

```typescript
// Document ID: auto-generated
interface Organization {
  name: string;
  ownerId: string;                // User who created it
  stripeCustomerId: string | null;
  tier: 'free' | 'business' | 'enterprise';
  createdAt: Timestamp;
  settings: {
    defaultTone: string;          // e.g., 'professional', 'casual'
    defaultLanguage: string;      // e.g., 'en'
    autoPublish: boolean;         // Auto-publish or require approval
    selfPromoEnabled: boolean;    // Self-promotion mode toggle
  };
  usage: {
    postsThisMonth: number;
    aiCallsThisMonth: number;
    imagesThisMonth: number;
    usageResetAt: Timestamp;      // First of each month
  };
}

// Subcollection: organizations/{orgId}/members/{userId}
interface OrgMember {
  role: 'owner' | 'member';
  joinedAt: Timestamp;
}
```

## Collection: `subscriptions`

```typescript
// Document ID: orgId (1:1 with organization)
interface Subscription {
  orgId: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  stripePriceId: string;
  status: 'active' | 'past_due' | 'canceled' | 'trialing' | 'incomplete';
  tier: 'free' | 'business' | 'enterprise';
  currentPeriodStart: Timestamp;
  currentPeriodEnd: Timestamp;
  cancelAtPeriodEnd: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

## Collection: `social_accounts`

```typescript
// Document ID: auto-generated
interface SocialAccount {
  orgId: string;
  platform: 'facebook' | 'twitter' | 'linkedin';
  platformUserId: string;        // Platform's user/page ID
  platformUserName: string;      // Display name on platform
  accountType: 'page' | 'profile';  // FB page vs profile, etc.

  // Encrypted tokens — NEVER exposed to client
  accessTokenEncrypted: string;
  refreshTokenEncrypted: string | null;
  tokenExpiresAt: Timestamp | null;

  isActive: boolean;
  connectedAt: Timestamp;
  lastPublishedAt: Timestamp | null;
  lastError: string | null;      // Last error message for debugging
}
```

**Security note**: `accessTokenEncrypted` and `refreshTokenEncrypted` are AES-256-GCM encrypted. The encryption key is stored only in Cloud Functions environment. Firestore rules DENY client reads of token fields — clients only see non-sensitive fields via a callable function that strips tokens.

## Collection: `campaigns`

```typescript
// Document ID: auto-generated
interface Campaign {
  orgId: string;
  createdBy: string;             // userId

  // Campaign definition
  name: string;
  goal: string;                  // e.g., "Drive traffic to landing page"
  targetAudience: string;        // e.g., "SaaS founders, 25-45"
  tone: string;                  // e.g., "professional but witty"
  topics: string[];              // Key themes
  callToAction: string;          // e.g., "Sign up for free trial"
  linkUrl: string | null;        // URL to promote

  // Platform config
  platforms: ('facebook' | 'twitter' | 'linkedin')[];
  socialAccountIds: string[];    // Which connected accounts to use

  // Scheduling
  postsPerDay: number;           // 1-10
  preferredTimes: string[];      // e.g., ["09:00", "14:00", "18:00"] UTC
  timezone: string;              // e.g., "America/New_York"

  // State machine
  status: 'draft' | 'active' | 'paused' | 'completed' | 'failed';
  iteration: number;             // Current loop iteration (starts at 1)
  maxIterations: number | null;  // null = run indefinitely

  // Self-promo flag
  isSelfPromo: boolean;

  // Timestamps
  createdAt: Timestamp;
  updatedAt: Timestamp;
  launchedAt: Timestamp | null;
  pausedAt: Timestamp | null;
  nextGenerationAt: Timestamp | null;  // When next batch generates
}
```

### Subcollection: `campaigns/{campaignId}/variants`

```typescript
// Document ID: auto-generated
interface PostVariant {
  campaignId: string;
  iteration: number;             // Which loop iteration generated this

  // Content
  textContent: {
    facebook: string | null;
    twitter: string | null;      // ≤280 chars
    linkedin: string | null;
  };
  imagePrompt: string | null;    // Prompt used for image generation
  imageUrl: string | null;       // Firebase Storage URL
  imagePath: string | null;      // Storage path for cleanup

  // Metadata
  tags: string[];                // AI-generated tags for learning
  parentVariantId: string | null;// If mutated from a winning variant

  // Status
  status: 'generated' | 'approved' | 'published' | 'failed';
  createdAt: Timestamp;
}
```

### Subcollection: `campaigns/{campaignId}/posts`

```typescript
// Document ID: auto-generated
interface Post {
  campaignId: string;
  variantId: string;
  orgId: string;

  // Publishing
  platform: 'facebook' | 'twitter' | 'linkedin';
  socialAccountId: string;
  platformPostId: string | null; // ID returned by platform after publish
  publishedUrl: string | null;   // Direct link to the post

  // Content snapshot (what was actually published)
  textContent: string;
  imageUrl: string | null;

  // Status
  status: 'scheduled' | 'publishing' | 'published' | 'failed';
  scheduledFor: Timestamp;
  publishedAt: Timestamp | null;
  failureReason: string | null;

  createdAt: Timestamp;
}
```

### Subcollection: `campaigns/{campaignId}/analytics`

```typescript
// Document ID: auto-generated (one per metric pull)
interface AnalyticsSnapshot {
  postId: string;
  variantId: string;
  platform: 'facebook' | 'twitter' | 'linkedin';

  // Metrics
  impressions: number;
  reach: number;
  clicks: number;
  likes: number;
  shares: number;           // retweets for X
  comments: number;
  engagementRate: number;   // (likes+shares+comments+clicks) / impressions

  // Computed score (used by learning engine)
  performanceScore: number; // 0-100 normalized score

  pulledAt: Timestamp;      // When this snapshot was taken
}
```

### Subcollection: `campaigns/{campaignId}/insights`

```typescript
// Document ID: auto-generated
interface Insight {
  iteration: number;
  type: 'performance_summary' | 'pattern_detected' | 'recommendation';

  // AI-generated content
  summary: string;              // Human-readable insight
  details: {
    topPerformingVariants: string[];   // variantIds
    bottomPerformingVariants: string[];
    winningPatterns: string[];   // e.g., ["questions in opening", "emoji usage"]
    losingPatterns: string[];
    platformBreakdown: Record<string, {
      avgEngagement: number;
      bestTimeSlot: string;
    }>;
  };

  // Actionable directives for next generation
  directives: string[];          // e.g., ["Use more questions", "Shorter posts on X"]

  createdAt: Timestamp;
}
```

## Collection: `learning_data`

```typescript
// Document: learning_data/{orgId}
// Subcollection: learning_data/{orgId}/entries/{entryId}
interface LearningEntry {
  orgId: string;
  campaignId: string;

  // Pattern data
  pattern: string;               // e.g., "posts with questions get 2x engagement"
  confidence: number;            // 0-1 score
  sampleSize: number;            // Number of posts this is based on
  tags: string[];                // Categorization tags

  // Performance context
  avgEngagementRate: number;
  platformApplicability: ('facebook' | 'twitter' | 'linkedin')[];

  createdAt: Timestamp;
  lastValidatedAt: Timestamp;    // When pattern was last confirmed
}
```

## Composite Indexes Required

```
// campaigns: query active campaigns by org
campaigns: orgId ASC, status ASC, nextGenerationAt ASC

// posts: query posts for analytics ingestion
campaigns/{id}/posts: status ASC, publishedAt ASC

// analytics: query latest metrics for a variant
campaigns/{id}/analytics: variantId ASC, pulledAt DESC

// social_accounts: query by org and platform
social_accounts: orgId ASC, platform ASC, isActive ASC

// learning_data: query patterns by org with high confidence
learning_data/{id}/entries: confidence DESC, lastValidatedAt DESC
```

## Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper: check if user is authenticated
    function isAuth() {
      return request.auth != null;
    }

    // Helper: get user's org
    function userOrg() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.orgId;
    }

    // Helper: check org membership
    function isOrgMember(orgId) {
      return isAuth() && userOrg() == orgId;
    }

    // Helper: check org owner
    function isOrgOwner(orgId) {
      return isAuth()
        && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.orgId == orgId
        && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'owner';
    }

    // Users: read/write own document only
    match /users/{userId} {
      allow read: if isAuth() && request.auth.uid == userId;
      allow write: if isAuth() && request.auth.uid == userId;
    }

    // Organizations: members can read, owner can write
    match /organizations/{orgId} {
      allow read: if isOrgMember(orgId);
      allow update: if isOrgOwner(orgId);
      // create/delete handled by Cloud Functions only

      match /members/{memberId} {
        allow read: if isOrgMember(orgId);
      }
    }

    // Subscriptions: members can read, writes via Cloud Functions only
    match /subscriptions/{orgId} {
      allow read: if isOrgMember(orgId);
      allow write: if false; // Cloud Functions only
    }

    // Social accounts: org members can read (tokens stripped by callable)
    // ALL writes via Cloud Functions (token encryption)
    match /social_accounts/{accountId} {
      allow read: if isAuth()
        && isOrgMember(resource.data.orgId)
        // NEVER expose encrypted tokens to client
        && !('accessTokenEncrypted' in resource.data);
      allow write: if false; // Cloud Functions only
    }

    // Campaigns: org members can read, create requires auth
    match /campaigns/{campaignId} {
      allow read: if isAuth() && isOrgMember(resource.data.orgId);
      allow create: if isAuth() && isOrgMember(request.resource.data.orgId);
      allow update: if isAuth() && isOrgMember(resource.data.orgId);
      allow delete: if isOrgOwner(resource.data.orgId);

      // Subcollections: same org access
      match /{subcol}/{docId} {
        allow read: if isAuth()
          && isOrgMember(get(/databases/$(database)/documents/campaigns/$(campaignId)).data.orgId);
        allow write: if false; // Cloud Functions only
      }
    }

    // Learning data: org members read, Cloud Functions write
    match /learning_data/{orgId} {
      allow read: if isOrgMember(orgId);
      allow write: if false;

      match /entries/{entryId} {
        allow read: if isOrgMember(orgId);
        allow write: if false;
      }
    }
  }
}
```
