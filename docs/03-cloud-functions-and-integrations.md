# 3. Cloud Functions, Integrations & Subscription System

## Auth Hooks

### `onUserCreated` — Firestore trigger on Auth user creation

```typescript
// functions/src/auth/onCreate.ts
import { auth } from 'firebase-functions/v2';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

export const onUserCreated = auth.user().onCreate(async (user) => {
  const db = getFirestore();
  const batch = db.batch();

  // Create organization for the user
  const orgRef = db.collection('organizations').doc();
  batch.set(orgRef, {
    name: `${user.displayName || user.email}'s Organization`,
    ownerId: user.uid,
    stripeCustomerId: null,
    tier: 'free',
    createdAt: FieldValue.serverTimestamp(),
    settings: {
      defaultTone: 'professional',
      defaultLanguage: 'en',
      autoPublish: false,
      selfPromoEnabled: false,
    },
    usage: {
      postsThisMonth: 0,
      aiCallsThisMonth: 0,
      imagesThisMonth: 0,
      usageResetAt: getNextMonthReset(),
    },
  });

  // Create user profile
  batch.set(db.collection('users').doc(user.uid), {
    email: user.email,
    displayName: user.displayName || '',
    photoURL: user.photoURL || null,
    orgId: orgRef.id,
    role: 'owner',
    createdAt: FieldValue.serverTimestamp(),
    lastLoginAt: FieldValue.serverTimestamp(),
    onboardingComplete: false,
  });

  // Create org member entry
  batch.set(orgRef.collection('members').doc(user.uid), {
    role: 'owner',
    joinedAt: FieldValue.serverTimestamp(),
  });

  // Create free subscription record
  batch.set(db.collection('subscriptions').doc(orgRef.id), {
    orgId: orgRef.id,
    stripeCustomerId: '',
    stripeSubscriptionId: '',
    stripePriceId: '',
    status: 'active',
    tier: 'free',
    currentPeriodStart: FieldValue.serverTimestamp(),
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();
});
```

---

## Stripe Integration

### Tier Definitions

```typescript
// functions/src/config/constants.ts
export const TIER_LIMITS = {
  free: {
    postsPerMonth: 30,
    aiCallsPerMonth: 50,
    imagesPerMonth: 10,
    connectedAccounts: 2,
    campaignsActive: 1,
    variantsPerGeneration: 2,
    platforms: ['twitter'],       // Free: X only
  },
  business: {
    postsPerMonth: 300,
    aiCallsPerMonth: 500,
    imagesPerMonth: 100,
    connectedAccounts: 10,
    campaignsActive: 5,
    variantsPerGeneration: 5,
    platforms: ['facebook', 'twitter', 'linkedin'],
  },
  enterprise: {
    postsPerMonth: -1,            // Unlimited
    aiCallsPerMonth: -1,
    imagesPerMonth: -1,
    connectedAccounts: -1,
    campaignsActive: -1,
    variantsPerGeneration: 10,
    platforms: ['facebook', 'twitter', 'linkedin'],
  },
} as const;

export const STRIPE_PRICES = {
  business_monthly: 'price_business_monthly_id',
  business_yearly: 'price_business_yearly_id',
  enterprise_monthly: 'price_enterprise_monthly_id',
  enterprise_yearly: 'price_enterprise_yearly_id',
};
```

### Create Checkout Session

```typescript
// functions/src/stripe/createCheckout.ts
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import Stripe from 'stripe';
import { getFirestore } from 'firebase-admin/firestore';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export const createCheckoutSession = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Must be logged in');

  const { priceId } = request.data;
  const db = getFirestore();

  // Get user's org
  const userDoc = await db.collection('users').doc(request.auth.uid).get();
  const orgId = userDoc.data()!.orgId;
  const orgDoc = await db.collection('organizations').doc(orgId).get();

  // Get or create Stripe customer
  let customerId = orgDoc.data()!.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: request.auth.token.email,
      metadata: { orgId, firebaseUid: request.auth.uid },
    });
    customerId = customer.id;
    await orgDoc.ref.update({ stripeCustomerId: customerId });
  }

  // Create checkout session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    mode: 'subscription',
    success_url: `${process.env.APP_URL}/billing?success=true`,
    cancel_url: `${process.env.APP_URL}/billing?canceled=true`,
    metadata: { orgId },
  });

  return { sessionId: session.id, url: session.url };
});
```

### Stripe Webhook Handler

```typescript
// functions/src/stripe/webhook.ts
import { onRequest } from 'firebase-functions/v2/https';
import Stripe from 'stripe';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export const stripeWebhook = onRequest(async (req, res) => {
  const sig = req.headers['stripe-signature']!;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    res.status(400).send('Webhook signature verification failed');
    return;
  }

  const db = getFirestore();

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const orgId = session.metadata!.orgId;
      const subscription = await stripe.subscriptions.retrieve(
        session.subscription as string
      );
      await syncSubscription(db, orgId, subscription);
      break;
    }

    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      // Find org by stripe customer ID
      const orgsSnap = await db.collection('organizations')
        .where('stripeCustomerId', '==', subscription.customer)
        .limit(1).get();

      if (!orgsSnap.empty) {
        const orgId = orgsSnap.docs[0].id;
        await syncSubscription(db, orgId, subscription);
      }
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      const orgsSnap = await db.collection('organizations')
        .where('stripeCustomerId', '==', invoice.customer)
        .limit(1).get();

      if (!orgsSnap.empty) {
        const orgId = orgsSnap.docs[0].id;
        await db.collection('subscriptions').doc(orgId).update({
          status: 'past_due',
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      break;
    }
  }

  res.json({ received: true });
});

async function syncSubscription(
  db: FirebaseFirestore.Firestore,
  orgId: string,
  subscription: Stripe.Subscription
) {
  const priceId = subscription.items.data[0].price.id;
  const tier = mapPriceToTier(priceId);

  const batch = db.batch();

  batch.update(db.collection('subscriptions').doc(orgId), {
    stripeSubscriptionId: subscription.id,
    stripePriceId: priceId,
    status: subscription.status,
    tier,
    currentPeriodStart: new Date(subscription.current_period_start * 1000),
    currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    updatedAt: FieldValue.serverTimestamp(),
  });

  batch.update(db.collection('organizations').doc(orgId), { tier });

  await batch.commit();
}

function mapPriceToTier(priceId: string): string {
  // Map Stripe price IDs to tier names
  if (priceId.includes('business')) return 'business';
  if (priceId.includes('enterprise')) return 'enterprise';
  return 'free';
}
```

### Tier Enforcement Middleware

```typescript
// functions/src/middleware/tierCheck.ts
import { getFirestore } from 'firebase-admin/firestore';
import { TIER_LIMITS } from '../config/constants';
import { HttpsError } from 'firebase-functions/v2/https';

export async function checkUsageLimit(
  orgId: string,
  resource: 'postsPerMonth' | 'aiCallsPerMonth' | 'imagesPerMonth'
): Promise<void> {
  const db = getFirestore();
  const orgDoc = await db.collection('organizations').doc(orgId).get();
  const org = orgDoc.data()!;

  const tier = org.tier as keyof typeof TIER_LIMITS;
  const limit = TIER_LIMITS[tier][resource];

  if (limit === -1) return; // Unlimited

  const usageKey = resource.replace('PerMonth', 'ThisMonth');
  const currentUsage = org.usage[usageKey] || 0;

  if (currentUsage >= limit) {
    throw new HttpsError(
      'resource-exhausted',
      `Monthly ${resource} limit reached (${limit}). Upgrade your plan.`
    );
  }
}

export async function incrementUsage(
  orgId: string,
  resource: 'postsThisMonth' | 'aiCallsThisMonth' | 'imagesThisMonth',
  amount: number = 1
): Promise<void> {
  const db = getFirestore();
  await db.collection('organizations').doc(orgId).update({
    [`usage.${resource}`]: FieldValue.increment(amount),
  });
}
```

---

## Social Media Integrations

### OAuth Flow Architecture

```
User clicks "Connect Facebook"
    → Frontend opens popup to: /api/social/oauth/facebook/start
    → Cloud Function redirects to Facebook OAuth consent page
    → User authorizes
    → Facebook redirects to: /api/social/oauth/facebook/callback
    → Cloud Function:
        1. Exchanges code for access token
        2. Encrypts token with AES-256-GCM
        3. Stores encrypted token in Firestore
        4. Returns HTML that closes popup and notifies parent window
```

### Token Encryption

```typescript
// functions/src/utils/encryption.ts
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env.TOKEN_ENCRYPTION_KEY!, 'hex'); // 32 bytes

export function encrypt(text: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

export function decrypt(encryptedText: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedText.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
```

### Facebook Integration

```typescript
// functions/src/social/facebook.ts
import { decrypt } from '../utils/encryption';
import { getFirestore } from 'firebase-admin/firestore';

interface FacebookPublishResult {
  platformPostId: string;
  publishedUrl: string;
}

export async function publishToFacebook(
  accountId: string,
  text: string,
  imageUrl?: string
): Promise<FacebookPublishResult> {
  const db = getFirestore();
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const account = accountDoc.data()!;

  const accessToken = decrypt(account.accessTokenEncrypted);
  const pageId = account.platformUserId;

  let response: Response;

  if (imageUrl) {
    // Post with image
    response = await fetch(
      `https://graph.facebook.com/v19.0/${pageId}/photos`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: imageUrl,
          message: text,
          access_token: accessToken,
        }),
      }
    );
  } else {
    // Text-only post
    response = await fetch(
      `https://graph.facebook.com/v19.0/${pageId}/feed`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          access_token: accessToken,
        }),
      }
    );
  }

  const data = await response.json();
  if (data.error) throw new Error(`Facebook API: ${data.error.message}`);

  // Update last published time
  await accountDoc.ref.update({
    lastPublishedAt: FieldValue.serverTimestamp(),
    lastError: null,
  });

  return {
    platformPostId: data.id,
    publishedUrl: `https://facebook.com/${data.id}`,
  };
}

export async function getFacebookMetrics(
  accountId: string,
  platformPostId: string
): Promise<Record<string, number>> {
  const db = getFirestore();
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const accessToken = decrypt(accountDoc.data()!.accessTokenEncrypted);

  const response = await fetch(
    `https://graph.facebook.com/v19.0/${platformPostId}` +
    `?fields=impressions,reach,clicks,reactions.summary(true),` +
    `shares,comments.summary(true)` +
    `&access_token=${accessToken}`
  );

  const data = await response.json();

  return {
    impressions: data.impressions || 0,
    reach: data.reach || 0,
    clicks: data.clicks || 0,
    likes: data.reactions?.summary?.total_count || 0,
    shares: data.shares?.count || 0,
    comments: data.comments?.summary?.total_count || 0,
  };
}
```

### X (Twitter) Integration

```typescript
// functions/src/social/twitter.ts
import { decrypt } from '../utils/encryption';
import OAuth from 'oauth-1.0a';
import crypto from 'crypto';

export async function publishToTwitter(
  accountId: string,
  text: string,
  imageUrl?: string
): Promise<{ platformPostId: string; publishedUrl: string }> {
  const db = getFirestore();
  const account = (await db.collection('social_accounts').doc(accountId).get()).data()!;
  const accessToken = decrypt(account.accessTokenEncrypted);

  // X API v2 uses OAuth 2.0 with PKCE for user context
  const headers = {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  let mediaId: string | undefined;

  if (imageUrl) {
    // Step 1: Upload image via v1.1 media upload
    // Download image, then upload to X media endpoint
    const imageBuffer = await fetch(imageUrl).then(r => r.arrayBuffer());
    const uploadRes = await uploadMediaToTwitter(accessToken, Buffer.from(imageBuffer));
    mediaId = uploadRes.media_id_string;
  }

  // Step 2: Create tweet
  const tweetBody: any = { text };
  if (mediaId) {
    tweetBody.media = { media_ids: [mediaId] };
  }

  const response = await fetch('https://api.twitter.com/2/tweets', {
    method: 'POST',
    headers,
    body: JSON.stringify(tweetBody),
  });

  const data = await response.json();
  if (data.errors) throw new Error(`X API: ${data.errors[0].message}`);

  const tweetId = data.data.id;
  return {
    platformPostId: tweetId,
    publishedUrl: `https://x.com/${account.platformUserName}/status/${tweetId}`,
  };
}

export async function getTwitterMetrics(
  accountId: string,
  platformPostId: string
): Promise<Record<string, number>> {
  const db = getFirestore();
  const account = (await db.collection('social_accounts').doc(accountId).get()).data()!;
  const accessToken = decrypt(account.accessTokenEncrypted);

  const response = await fetch(
    `https://api.twitter.com/2/tweets/${platformPostId}` +
    `?tweet.fields=public_metrics,non_public_metrics`,
    { headers: { 'Authorization': `Bearer ${accessToken}` } }
  );

  const data = await response.json();
  const metrics = data.data.public_metrics;

  return {
    impressions: metrics.impression_count || 0,
    reach: metrics.impression_count || 0, // X doesn't separate reach
    clicks: data.data.non_public_metrics?.url_link_clicks || 0,
    likes: metrics.like_count || 0,
    shares: metrics.retweet_count + (metrics.quote_count || 0),
    comments: metrics.reply_count || 0,
  };
}
```

### LinkedIn Integration

```typescript
// functions/src/social/linkedin.ts
import { decrypt } from '../utils/encryption';

export async function publishToLinkedIn(
  accountId: string,
  text: string,
  imageUrl?: string
): Promise<{ platformPostId: string; publishedUrl: string }> {
  const db = getFirestore();
  const account = (await db.collection('social_accounts').doc(accountId).get()).data()!;
  const accessToken = decrypt(account.accessTokenEncrypted);
  const authorUrn = `urn:li:person:${account.platformUserId}`;

  let shareContent: any = {
    author: authorUrn,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: { text },
        shareMediaCategory: imageUrl ? 'IMAGE' : 'NONE',
      },
    },
    visibility: {
      'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
    },
  };

  if (imageUrl) {
    // LinkedIn requires registering upload, uploading binary, then posting
    const uploadUrl = await registerLinkedInImageUpload(accessToken, authorUrn);
    await uploadImageToLinkedIn(uploadUrl, imageUrl);
    // Add media to share content
    shareContent.specificContent['com.linkedin.ugc.ShareContent'].media = [{
      status: 'READY',
      originalUrl: imageUrl,
    }];
  }

  const response = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify(shareContent),
  });

  const data = await response.json();
  const postId = data.id; // URN format

  return {
    platformPostId: postId,
    publishedUrl: `https://www.linkedin.com/feed/update/${postId}`,
  };
}
```

### Unified Publisher with Retries

```typescript
// functions/src/social/publish.ts
import { publishToFacebook } from './facebook';
import { publishToTwitter } from './twitter';
import { publishToLinkedIn } from './linkedin';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const PUBLISHERS = {
  facebook: publishToFacebook,
  twitter: publishToTwitter,
  linkedin: publishToLinkedIn,
};

const MAX_RETRIES = 3;

export async function publishPost(postId: string, campaignId: string): Promise<void> {
  const db = getFirestore();
  const postRef = db.collection('campaigns').doc(campaignId)
    .collection('posts').doc(postId);
  const postDoc = await postRef.get();
  const post = postDoc.data()!;

  await postRef.update({ status: 'publishing' });

  const publisher = PUBLISHERS[post.platform as keyof typeof PUBLISHERS];

  let attempt = 0;
  let lastError: Error | null = null;

  while (attempt < MAX_RETRIES) {
    try {
      const result = await publisher(
        post.socialAccountId,
        post.textContent,
        post.imageUrl || undefined
      );

      await postRef.update({
        status: 'published',
        platformPostId: result.platformPostId,
        publishedUrl: result.publishedUrl,
        publishedAt: FieldValue.serverTimestamp(),
      });

      // Increment usage
      await incrementUsage(post.orgId, 'postsThisMonth');
      return;

    } catch (err) {
      lastError = err as Error;
      attempt++;
      if (attempt < MAX_RETRIES) {
        // Exponential backoff: 2s, 4s, 8s
        await new Promise(r => setTimeout(r, 2000 * Math.pow(2, attempt)));
      }
    }
  }

  // All retries failed
  await postRef.update({
    status: 'failed',
    failureReason: lastError?.message || 'Unknown error',
  });

  // Update account with error
  await db.collection('social_accounts').doc(post.socialAccountId).update({
    lastError: lastError?.message,
  });
}
```

### Rate Limiting Per Platform

```typescript
// functions/src/social/rateLimiter.ts

// Platform rate limits (conservative)
const RATE_LIMITS = {
  facebook: { perHour: 25, perDay: 100 },
  twitter: { perHour: 15, perDay: 50 },   // X is strictest
  linkedin: { perHour: 20, perDay: 100 },
};

export async function canPublish(
  orgId: string,
  platform: string,
  socialAccountId: string
): Promise<boolean> {
  const db = getFirestore();

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  // Count posts in last hour for this account
  const hourlySnap = await db.collectionGroup('posts')
    .where('socialAccountId', '==', socialAccountId)
    .where('status', '==', 'published')
    .where('publishedAt', '>=', oneHourAgo)
    .count().get();

  const hourlyCount = hourlySnap.data().count;
  const limits = RATE_LIMITS[platform as keyof typeof RATE_LIMITS];

  if (hourlyCount >= limits.perHour) return false;

  // Count posts in last day
  const dailySnap = await db.collectionGroup('posts')
    .where('socialAccountId', '==', socialAccountId)
    .where('status', '==', 'published')
    .where('publishedAt', '>=', oneDayAgo)
    .count().get();

  return dailySnap.data().count < limits.perDay;
}
```
