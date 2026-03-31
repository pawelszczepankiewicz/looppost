# 4. AI Pipelines, Learning Engine & Autonomous Loop

## Content Generation Pipeline

### Prompt Templates

```typescript
// functions/src/ai/prompts/postGeneration.ts

export function buildGenerationPrompt(params: {
  campaign: Campaign;
  platform: string;
  previousInsights: Insight[];
  learningEntries: LearningEntry[];
  variantCount: number;
}): string {
  const { campaign, platform, previousInsights, learningEntries, variantCount } = params;

  const platformConstraints = {
    twitter: 'Maximum 280 characters. Use punchy, concise language. Hashtags count toward limit.',
    facebook: 'Optimal length: 40-80 words. Can use line breaks for readability. Emojis welcome.',
    linkedin: 'Professional tone. 150-300 words optimal. Use formatting (line breaks, bullet points).',
  };

  const insightsSummary = previousInsights.length > 0
    ? previousInsights.map(i => `- ${i.summary}`).join('\n')
    : 'No previous performance data yet. This is the first iteration.';

  const learningPatterns = learningEntries
    .filter(e => e.platformApplicability.includes(platform) && e.confidence > 0.6)
    .slice(0, 10)
    .map(e => `- ${e.pattern} (confidence: ${(e.confidence * 100).toFixed(0)}%)`)
    .join('\n');

  return `You are a social media marketing expert creating content for ${platform}.

## Campaign Brief
- Goal: ${campaign.goal}
- Target Audience: ${campaign.targetAudience}
- Tone: ${campaign.tone}
- Topics: ${campaign.topics.join(', ')}
- Call to Action: ${campaign.callToAction}
${campaign.linkUrl ? `- Link: ${campaign.linkUrl}` : ''}

## Platform: ${platform.toUpperCase()}
${platformConstraints[platform as keyof typeof platformConstraints]}

## Performance Insights from Previous Iterations
${insightsSummary}

## Known Winning Patterns
${learningPatterns || 'No patterns established yet.'}

## Instructions
Generate exactly ${variantCount} distinct post variants for ${platform}.

Each variant MUST:
1. Be unique in approach (e.g., question-based, statistic-based, story-based, direct CTA)
2. Follow platform constraints above
3. Incorporate winning patterns where applicable
4. Include the call to action naturally

For each variant, also suggest an image concept (1 sentence) that would complement the text.

## Output Format (strict JSON)
{
  "variants": [
    {
      "text": "The post text content",
      "approach": "question-based",
      "imagePrompt": "A detailed image generation prompt for this post",
      "tags": ["question", "engagement", "cta"]
    }
  ]
}`;
}
```

### Generate Variants Function

```typescript
// functions/src/ai/generateVariants.ts
import Anthropic from '@anthropic-ai/sdk';
import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { buildGenerationPrompt } from './prompts/postGeneration';
import { checkUsageLimit, incrementUsage } from '../middleware/tierCheck';
import { TIER_LIMITS } from '../config/constants';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export const generateVariants = onMessagePublished(
  { topic: 'campaign.generate', timeoutSeconds: 300 },
  async (event) => {
    const { campaignId } = event.data.message.json;
    const db = getFirestore();

    // Load campaign
    const campaignRef = db.collection('campaigns').doc(campaignId);
    const campaign = (await campaignRef.get()).data() as Campaign;

    if (campaign.status !== 'active') return;

    // Check usage limits
    await checkUsageLimit(campaign.orgId, 'aiCallsPerMonth');

    // Load org for tier info
    const org = (await db.collection('organizations').doc(campaign.orgId).get()).data()!;
    const variantCount = TIER_LIMITS[org.tier as keyof typeof TIER_LIMITS].variantsPerGeneration;

    // Load previous insights (last 3 iterations)
    const insightsSnap = await campaignRef.collection('insights')
      .orderBy('iteration', 'desc')
      .limit(3)
      .get();
    const insights = insightsSnap.docs.map(d => d.data() as Insight);

    // Load learning data
    const learningSnap = await db.collection('learning_data')
      .doc(campaign.orgId)
      .collection('entries')
      .orderBy('confidence', 'desc')
      .limit(20)
      .get();
    const learningEntries = learningSnap.docs.map(d => d.data() as LearningEntry);

    // Generate for each platform
    for (const platform of campaign.platforms) {
      const prompt = buildGenerationPrompt({
        campaign,
        platform,
        previousInsights: insights,
        learningEntries,
        variantCount,
      });

      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
      });

      const content = response.content[0];
      if (content.type !== 'text') continue;

      // Parse response
      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) continue;
      const parsed = JSON.parse(jsonMatch[0]);

      // Write variants to Firestore
      const batch = db.batch();
      for (const variant of parsed.variants) {
        const variantRef = campaignRef.collection('variants').doc();
        batch.set(variantRef, {
          campaignId,
          iteration: campaign.iteration,
          textContent: {
            facebook: platform === 'facebook' ? variant.text : null,
            twitter: platform === 'twitter' ? variant.text : null,
            linkedin: platform === 'linkedin' ? variant.text : null,
          },
          imagePrompt: variant.imagePrompt,
          imageUrl: null,
          imagePath: null,
          tags: variant.tags,
          parentVariantId: null,
          status: 'generated',
          createdAt: FieldValue.serverTimestamp(),
        });

        // If image generation requested, publish to image topic
        // (handled after batch commit)
      }
      await batch.commit();

      await incrementUsage(campaign.orgId, 'aiCallsThisMonth');
    }

    // Trigger image generation
    const { PubSub } = await import('@google-cloud/pubsub');
    const pubsub = new PubSub();
    await pubsub.topic('image.generate').publishMessage({
      json: { campaignId, iteration: campaign.iteration },
    });

    // Schedule publishing
    await pubsub.topic('campaign.publish').publishMessage({
      json: { campaignId, iteration: campaign.iteration },
    });
  }
);
```

## Image Generation System

```typescript
// functions/src/ai/generateImages.ts
import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { checkUsageLimit, incrementUsage } from '../middleware/tierCheck';

export const generateImages = onMessagePublished(
  { topic: 'image.generate', timeoutSeconds: 540, memory: '1GiB' },
  async (event) => {
    const { campaignId, iteration } = event.data.message.json;
    const db = getFirestore();
    const storage = getStorage().bucket();

    // Get variants that need images
    const variantsSnap = await db.collection('campaigns').doc(campaignId)
      .collection('variants')
      .where('iteration', '==', iteration)
      .where('imageUrl', '==', null)
      .where('imagePrompt', '!=', null)
      .get();

    const campaign = (await db.collection('campaigns').doc(campaignId).get()).data()!;

    for (const variantDoc of variantsSnap.docs) {
      const variant = variantDoc.data();

      try {
        await checkUsageLimit(campaign.orgId, 'imagesPerMonth');

        // Call Stability AI API
        const response = await fetch(
          'https://api.stability.ai/v2beta/stable-image/generate/sd3',
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${process.env.STABILITY_API_KEY}`,
              'Content-Type': 'application/json',
              'Accept': 'image/*',
            },
            body: JSON.stringify({
              prompt: variant.imagePrompt,
              output_format: 'png',
              aspect_ratio: '1:1',  // Square works across all platforms
            }),
          }
        );

        if (!response.ok) {
          throw new Error(`Stability API error: ${response.status}`);
        }

        const imageBuffer = Buffer.from(await response.arrayBuffer());

        // Upload to Firebase Storage
        const storagePath = `campaigns/${campaignId}/variants/${variantDoc.id}.png`;
        const file = storage.file(storagePath);
        await file.save(imageBuffer, {
          metadata: { contentType: 'image/png' },
        });
        await file.makePublic();

        const imageUrl = `https://storage.googleapis.com/${storage.name}/${storagePath}`;

        // Update variant
        await variantDoc.ref.update({
          imageUrl,
          imagePath: storagePath,
        });

        await incrementUsage(campaign.orgId, 'imagesThisMonth');

      } catch (err) {
        console.error(`Image generation failed for variant ${variantDoc.id}:`, err);
        // Non-fatal: post can still publish without image
      }
    }
  }
);
```

## Analytics Pipeline

### Metrics Ingestion

```typescript
// functions/src/analytics/ingest.ts
import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getFacebookMetrics } from '../social/facebook';
import { getTwitterMetrics } from '../social/twitter';
import { getLinkedInMetrics } from '../social/linkedin';

const METRIC_FETCHERS = {
  facebook: getFacebookMetrics,
  twitter: getTwitterMetrics,
  linkedin: getLinkedInMetrics,
};

export const ingestAnalytics = onMessagePublished(
  { topic: 'analytics.ingest', timeoutSeconds: 300 },
  async (event) => {
    const db = getFirestore();

    // Find all published posts in active campaigns that need metrics
    const campaignsSnap = await db.collection('campaigns')
      .where('status', '==', 'active')
      .get();

    for (const campaignDoc of campaignsSnap.docs) {
      const postsSnap = await campaignDoc.ref.collection('posts')
        .where('status', '==', 'published')
        .where('platformPostId', '!=', null)
        .get();

      for (const postDoc of postsSnap.docs) {
        const post = postDoc.data();

        try {
          const fetcher = METRIC_FETCHERS[post.platform as keyof typeof METRIC_FETCHERS];
          const metrics = await fetcher(post.socialAccountId, post.platformPostId);

          const impressions = metrics.impressions || 1;
          const engagementRate =
            (metrics.likes + metrics.shares + metrics.comments + metrics.clicks) / impressions;

          // Performance score: weighted normalized score
          const performanceScore = Math.min(100, Math.round(
            (engagementRate * 1000) +              // Engagement rate weight
            (Math.log10(impressions + 1) * 10) +   // Reach bonus
            (metrics.clicks * 2) +                  // Click weight
            (metrics.shares * 5)                    // Virality weight
          ));

          // Write analytics snapshot
          await campaignDoc.ref.collection('analytics').add({
            postId: postDoc.id,
            variantId: post.variantId,
            platform: post.platform,
            impressions: metrics.impressions,
            reach: metrics.reach,
            clicks: metrics.clicks,
            likes: metrics.likes,
            shares: metrics.shares,
            comments: metrics.comments,
            engagementRate,
            performanceScore,
            pulledAt: FieldValue.serverTimestamp(),
          });

        } catch (err) {
          console.error(`Metrics pull failed for post ${postDoc.id}:`, err);
        }
      }
    }

    // After ingestion, trigger analysis
    const { PubSub } = await import('@google-cloud/pubsub');
    const pubsub = new PubSub();
    await pubsub.topic('analytics.analyze').publishMessage({
      json: { triggeredBy: 'scheduled-ingest' },
    });
  }
);
```

### Scheduled Analytics Pull

```typescript
// functions/src/analytics/scheduled.ts
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { PubSub } from '@google-cloud/pubsub';

// Runs every 6 hours
export const scheduledAnalyticsPull = onSchedule(
  { schedule: 'every 6 hours', timeoutSeconds: 60 },
  async () => {
    const pubsub = new PubSub();
    await pubsub.topic('analytics.ingest').publishMessage({
      json: { triggeredBy: 'scheduler' },
    });
  }
);
```

## Learning Engine

### Performance Analysis (Claude)

```typescript
// functions/src/ai/analyzePerformance.ts
import Anthropic from '@anthropic-ai/sdk';
import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export const analyzePerformance = onMessagePublished(
  { topic: 'analytics.analyze', timeoutSeconds: 300 },
  async (event) => {
    const db = getFirestore();

    // Process each active campaign
    const campaignsSnap = await db.collection('campaigns')
      .where('status', '==', 'active')
      .get();

    for (const campaignDoc of campaignsSnap.docs) {
      const campaign = campaignDoc.data();

      // Get all variants for current iteration
      const variantsSnap = await campaignDoc.ref.collection('variants')
        .where('iteration', '==', campaign.iteration)
        .get();

      if (variantsSnap.empty) continue;

      // Get latest analytics for each variant
      const variantPerformance = [];
      for (const variantDoc of variantsSnap.docs) {
        const analyticsSnap = await campaignDoc.ref.collection('analytics')
          .where('variantId', '==', variantDoc.id)
          .orderBy('pulledAt', 'desc')
          .limit(1)
          .get();

        if (!analyticsSnap.empty) {
          variantPerformance.push({
            variantId: variantDoc.id,
            text: variantDoc.data().textContent,
            tags: variantDoc.data().tags,
            metrics: analyticsSnap.docs[0].data(),
          });
        }
      }

      if (variantPerformance.length === 0) continue;

      // Build analysis prompt
      const analysisPrompt = buildAnalysisPrompt(campaign, variantPerformance);

      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 4096,
        messages: [{ role: 'user', content: analysisPrompt }],
      });

      const content = response.content[0];
      if (content.type !== 'text') continue;

      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) continue;
      const analysis = JSON.parse(jsonMatch[0]);

      // Store insight
      await campaignDoc.ref.collection('insights').add({
        iteration: campaign.iteration,
        type: 'performance_summary',
        summary: analysis.summary,
        details: {
          topPerformingVariants: analysis.topVariants,
          bottomPerformingVariants: analysis.bottomVariants,
          winningPatterns: analysis.winningPatterns,
          losingPatterns: analysis.losingPatterns,
          platformBreakdown: analysis.platformBreakdown || {},
        },
        directives: analysis.directives,
        createdAt: FieldValue.serverTimestamp(),
      });

      // Update learning data
      for (const pattern of analysis.winningPatterns) {
        await updateLearningEntry(db, campaign.orgId, campaignDoc.id, {
          pattern,
          isPositive: true,
          platforms: campaign.platforms,
          sampleSize: variantPerformance.length,
        });
      }
    }
  }
);

function buildAnalysisPrompt(
  campaign: any,
  variantPerformance: any[]
): string {
  return `You are a data-driven social media analyst. Analyze the performance of content variants.

## Campaign
- Goal: ${campaign.goal}
- Audience: ${campaign.targetAudience}
- Iteration: ${campaign.iteration}

## Variant Performance Data
${JSON.stringify(variantPerformance, null, 2)}

## Instructions
Analyze the performance data and identify:
1. Which variants performed best and why
2. What patterns correlate with high engagement
3. What patterns correlate with low engagement
4. Specific, actionable directives for the next content generation

## Output Format (strict JSON)
{
  "summary": "2-3 sentence overview of performance",
  "topVariants": ["variantId1"],
  "bottomVariants": ["variantId3"],
  "winningPatterns": ["Pattern description 1", "Pattern description 2"],
  "losingPatterns": ["Pattern description 1"],
  "platformBreakdown": {
    "twitter": { "avgEngagement": 0.05, "bestTimeSlot": "09:00" }
  },
  "directives": [
    "Use more question-based openings",
    "Keep X posts under 200 characters",
    "Include statistics when possible"
  ]
}`;
}

async function updateLearningEntry(
  db: FirebaseFirestore.Firestore,
  orgId: string,
  campaignId: string,
  data: { pattern: string; isPositive: boolean; platforms: string[]; sampleSize: number }
) {
  const entriesRef = db.collection('learning_data').doc(orgId).collection('entries');

  // Check if similar pattern exists
  const existing = await entriesRef
    .where('pattern', '==', data.pattern)
    .limit(1)
    .get();

  if (!existing.empty) {
    // Update confidence based on repeated observation
    const entry = existing.docs[0];
    const currentData = entry.data();
    const newConfidence = Math.min(1, currentData.confidence + 0.1);
    await entry.ref.update({
      confidence: newConfidence,
      sampleSize: currentData.sampleSize + data.sampleSize,
      lastValidatedAt: FieldValue.serverTimestamp(),
    });
  } else {
    // Create new pattern
    await entriesRef.add({
      orgId,
      campaignId,
      pattern: data.pattern,
      confidence: 0.5,  // Start at 50%
      sampleSize: data.sampleSize,
      tags: [],
      avgEngagementRate: 0,
      platformApplicability: data.platforms,
      createdAt: FieldValue.serverTimestamp(),
      lastValidatedAt: FieldValue.serverTimestamp(),
    });
  }
}
```

## Mutation Engine

```typescript
// functions/src/ai/mutateVariants.ts
import Anthropic from '@anthropic-ai/sdk';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function mutateWinningVariants(campaignId: string): Promise<void> {
  const db = getFirestore();
  const campaignRef = db.collection('campaigns').doc(campaignId);
  const campaign = (await campaignRef.get()).data()!;

  // Get top-performing variants from last iteration
  const analyticsSnap = await campaignRef.collection('analytics')
    .orderBy('performanceScore', 'desc')
    .limit(3)
    .get();

  if (analyticsSnap.empty) return;

  const topVariantIds = [...new Set(analyticsSnap.docs.map(d => d.data().variantId))];

  // Load the actual variant content
  const topVariants = [];
  for (const vid of topVariantIds) {
    const vDoc = await campaignRef.collection('variants').doc(vid).get();
    if (vDoc.exists) topVariants.push({ id: vid, ...vDoc.data() });
  }

  // Load latest insights
  const insightsSnap = await campaignRef.collection('insights')
    .orderBy('createdAt', 'desc')
    .limit(1)
    .get();
  const latestInsight = insightsSnap.empty ? null : insightsSnap.docs[0].data();

  const mutationPrompt = `You are an expert at evolving social media content.

## Winning Content (Top Performers)
${topVariants.map(v => `- Text: ${JSON.stringify(v.textContent)}\n  Tags: ${v.tags?.join(', ')}`).join('\n')}

## Performance Insights
${latestInsight ? latestInsight.summary : 'No insights yet.'}

## Directives to Follow
${latestInsight ? latestInsight.directives.map((d: string) => `- ${d}`).join('\n') : 'None yet.'}

## Instructions
Create evolved versions of the winning content. For each winning variant, create 2 mutations that:
1. Preserve what worked (the core message and approach)
2. Apply the improvement directives
3. Introduce small creative variations (different hook, different CTA phrasing, etc.)

## Output (strict JSON)
{
  "mutations": [
    {
      "parentVariantId": "original-variant-id",
      "text": "The mutated post text",
      "approach": "evolved-question",
      "imagePrompt": "Updated image prompt",
      "tags": ["mutation", "question", "evolved"]
    }
  ]
}`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    messages: [{ role: 'user', content: mutationPrompt }],
  });

  const content = response.content[0];
  if (content.type !== 'text') return;

  const jsonMatch = content.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return;
  const parsed = JSON.parse(jsonMatch[0]);

  const newIteration = campaign.iteration + 1;
  const batch = db.batch();

  for (const mutation of parsed.mutations) {
    const variantRef = campaignRef.collection('variants').doc();
    batch.set(variantRef, {
      campaignId,
      iteration: newIteration,
      textContent: {
        facebook: mutation.text,  // Will be platform-adapted in publish step
        twitter: mutation.text,
        linkedin: mutation.text,
      },
      imagePrompt: mutation.imagePrompt,
      imageUrl: null,
      imagePath: null,
      tags: mutation.tags,
      parentVariantId: mutation.parentVariantId,
      status: 'generated',
      createdAt: FieldValue.serverTimestamp(),
    });
  }

  // Update campaign iteration
  batch.update(campaignRef, {
    iteration: newIteration,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();
}
```

## Autonomous Loop Orchestrator

```typescript
// functions/src/loop/orchestrator.ts
import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { PubSub } from '@google-cloud/pubsub';
import { mutateWinningVariants } from '../ai/mutateVariants';
import { checkSafeguards } from './safeguards';

const pubsub = new PubSub();

/**
 * Main autonomous loop orchestrator.
 * Triggered every 4 hours by Cloud Scheduler via Pub/Sub.
 *
 * LOOP:
 * 1. Find campaigns due for next iteration
 * 2. Check safeguards (rate limits, spam prevention)
 * 3. Analyze performance of current iteration (if data exists)
 * 4. Mutate winning content OR generate fresh (iteration 1)
 * 5. Trigger publishing pipeline
 * 6. Schedule next iteration
 */
export const loopOrchestrator = onMessagePublished(
  { topic: 'campaign.iterate', timeoutSeconds: 540 },
  async (event) => {
    const db = getFirestore();
    const now = new Date();

    // Find campaigns due for iteration
    const campaignsSnap = await db.collection('campaigns')
      .where('status', '==', 'active')
      .where('nextGenerationAt', '<=', now)
      .get();

    for (const campaignDoc of campaignsSnap.docs) {
      const campaign = campaignDoc.data();

      try {
        // Check safeguards
        const safeguardResult = await checkSafeguards(campaign.orgId, campaignDoc.id);
        if (!safeguardResult.canProceed) {
          console.log(`Safeguard blocked campaign ${campaignDoc.id}: ${safeguardResult.reason}`);
          continue;
        }

        // Check max iterations
        if (campaign.maxIterations && campaign.iteration >= campaign.maxIterations) {
          await campaignDoc.ref.update({
            status: 'completed',
            updatedAt: FieldValue.serverTimestamp(),
          });
          continue;
        }

        if (campaign.iteration === 0) {
          // First iteration: generate fresh content
          await pubsub.topic('campaign.generate').publishMessage({
            json: { campaignId: campaignDoc.id },
          });
        } else {
          // Subsequent iterations: mutate based on performance
          await mutateWinningVariants(campaignDoc.id);

          // Also trigger image generation for mutations
          await pubsub.topic('image.generate').publishMessage({
            json: { campaignId: campaignDoc.id, iteration: campaign.iteration + 1 },
          });

          // Trigger publishing
          await pubsub.topic('campaign.publish').publishMessage({
            json: { campaignId: campaignDoc.id, iteration: campaign.iteration + 1 },
          });
        }

        // Schedule next iteration based on campaign frequency
        const hoursUntilNext = 24 / campaign.postsPerDay;
        const nextGen = new Date(now.getTime() + hoursUntilNext * 60 * 60 * 1000);

        await campaignDoc.ref.update({
          nextGenerationAt: nextGen,
          updatedAt: FieldValue.serverTimestamp(),
        });

      } catch (err) {
        console.error(`Loop error for campaign ${campaignDoc.id}:`, err);
        // Don't fail the entire loop for one campaign
      }
    }
  }
);
```

### Safeguards

```typescript
// functions/src/loop/safeguards.ts
import { getFirestore } from 'firebase-admin/firestore';
import { TIER_LIMITS } from '../config/constants';

interface SafeguardResult {
  canProceed: boolean;
  reason?: string;
}

export async function checkSafeguards(
  orgId: string,
  campaignId: string
): Promise<SafeguardResult> {
  const db = getFirestore();
  const org = (await db.collection('organizations').doc(orgId).get()).data()!;
  const tier = org.tier as keyof typeof TIER_LIMITS;
  const limits = TIER_LIMITS[tier];

  // 1. Check monthly post limit
  if (limits.postsPerMonth !== -1 && org.usage.postsThisMonth >= limits.postsPerMonth) {
    return { canProceed: false, reason: 'Monthly post limit reached' };
  }

  // 2. Check AI usage limit
  if (limits.aiCallsPerMonth !== -1 && org.usage.aiCallsThisMonth >= limits.aiCallsPerMonth) {
    return { canProceed: false, reason: 'Monthly AI usage limit reached' };
  }

  // 3. Anti-spam: max 10 posts per account per day
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentPostsSnap = await db.collection('campaigns').doc(campaignId)
    .collection('posts')
    .where('status', '==', 'published')
    .where('publishedAt', '>=', oneDayAgo)
    .count().get();

  if (recentPostsSnap.data().count >= 10) {
    return { canProceed: false, reason: 'Daily post limit (anti-spam)' };
  }

  // 4. Check subscription is active
  const sub = (await db.collection('subscriptions').doc(orgId).get()).data()!;
  if (sub.status !== 'active' && sub.status !== 'trialing') {
    return { canProceed: false, reason: 'Subscription not active' };
  }

  // 5. Check at least one connected account is active
  const accountsSnap = await db.collection('social_accounts')
    .where('orgId', '==', orgId)
    .where('isActive', '==', true)
    .limit(1).get();

  if (accountsSnap.empty) {
    return { canProceed: false, reason: 'No active social accounts' };
  }

  return { canProceed: true };
}
```

### Cloud Scheduler Entry

```typescript
// functions/src/loop/scheduler.ts
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { PubSub } from '@google-cloud/pubsub';

const pubsub = new PubSub();

// Main loop heartbeat — every 4 hours
export const loopTick = onSchedule(
  { schedule: 'every 4 hours', timeoutSeconds: 60 },
  async () => {
    await pubsub.topic('campaign.iterate').publishMessage({
      json: { triggeredBy: 'scheduler', timestamp: new Date().toISOString() },
    });
  }
);

// Analytics pull — every 6 hours
export const analyticsTick = onSchedule(
  { schedule: 'every 6 hours', timeoutSeconds: 60 },
  async () => {
    await pubsub.topic('analytics.ingest').publishMessage({
      json: { triggeredBy: 'scheduler' },
    });
  }
);

// Usage reset — first of each month at midnight UTC
export const monthlyUsageReset = onSchedule(
  { schedule: '0 0 1 * *', timeoutSeconds: 120 },
  async () => {
    const db = getFirestore();
    const orgsSnap = await db.collection('organizations').get();
    const batch = db.batch();

    for (const orgDoc of orgsSnap.docs) {
      batch.update(orgDoc.ref, {
        'usage.postsThisMonth': 0,
        'usage.aiCallsThisMonth': 0,
        'usage.imagesThisMonth': 0,
        'usage.usageResetAt': FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();
  }
);
```

## Self-Promotion Mode

```typescript
// functions/src/campaigns/selfPromo.ts

/**
 * Self-promotion bootstrapping.
 * Called once during initial setup or manually by admin.
 * Creates a campaign that promotes the platform itself.
 */
export async function bootstrapSelfPromotion(orgId: string): Promise<string> {
  const db = getFirestore();

  const campaignRef = db.collection('campaigns').doc();
  await campaignRef.set({
    orgId,
    createdBy: 'system',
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
    linkUrl: 'https://yourplatform.com?utm_source=self_promo',
    platforms: ['facebook', 'twitter', 'linkedin'],
    socialAccountIds: [],  // Must be populated with connected accounts
    postsPerDay: 3,
    preferredTimes: ['09:00', '13:00', '18:00'],
    timezone: 'UTC',
    status: 'draft',  // Activate after connecting accounts
    iteration: 0,
    maxIterations: null,  // Run indefinitely
    isSelfPromo: true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    launchedAt: null,
    pausedAt: null,
    nextGenerationAt: null,
  });

  return campaignRef.id;
}

/**
 * Self-promo learning: the system's campaigns about itself also feed
 * back into the learning engine, so the platform continuously improves
 * its own messaging. This uses the exact same loop as customer campaigns.
 * No special code needed — the isSelfPromo flag is just for filtering
 * in the dashboard.
 */
```
