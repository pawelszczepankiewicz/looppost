import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { FieldValue } from 'firebase-admin/firestore';
import { PubSub } from '@google-cloud/pubsub';
import { db } from '../config/firebase';
import { anthropic } from '../config/claude';
import { checkSafeguards } from './safeguards';
import { buildMutationPrompt } from '../ai/prompts/analysis';
import { parseJsonFromText } from '../utils/helpers';
import { incrementUsage } from '../middleware/tierCheck';
import { recycleTopPosts } from '../campaigns/recycle';
import { logError } from '../utils/logError';

const pubsub = new PubSub();

/**
 * Main autonomous loop orchestrator.
 * Triggered every 4 hours by Cloud Scheduler.
 *
 * Loop: find due campaigns → check safeguards → mutate or generate → publish → schedule next
 */
export const loopOrchestrator = onMessagePublished(
  {
    topic: 'campaign.iterate',
    timeoutSeconds: 540,
    memory: '1GiB',
  },
  async (event) => {
    const now = new Date();

    const campaignsSnap = await db.collection('campaigns')
      .where('status', '==', 'active')
      .where('nextGenerationAt', '<=', now)
      .get();

    for (const campaignDoc of campaignsSnap.docs) {
      const campaign = campaignDoc.data();

      try {
        // Check safeguards
        const safeguard = await checkSafeguards(campaign.orgId, campaignDoc.id);
        if (!safeguard.canProceed) {
          console.log(`Safeguard blocked ${campaignDoc.id}: ${safeguard.reason}`);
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
          // First iteration: generate fresh
          await pubsub.topic('campaign.generate').publishMessage({
            json: { campaignId: campaignDoc.id },
          });
        } else {
          // Subsequent: mutate winners
          await mutateWinningVariants(campaignDoc.id, campaign);
        }

        // Recycle top posts if enabled
        if (campaign.recycleTopPosts) {
          try {
            await recycleTopPosts(campaignDoc.id, campaign);
          } catch (recycleErr) {
            logError('loopOrchestrator', recycleErr, { campaignId: campaignDoc.id });
          }
        }

        // Schedule next iteration
        const hoursUntilNext = Math.max(4, 24 / (campaign.postsPerDay || 1));
        const nextGen = new Date(now.getTime() + hoursUntilNext * 60 * 60 * 1000);

        await campaignDoc.ref.update({
          nextGenerationAt: nextGen,
          updatedAt: FieldValue.serverTimestamp(),
        });
      } catch (err) {
        logError('loopOrchestrator', err, { campaignId: campaignDoc.id });
      }
    }
  }
);

async function mutateWinningVariants(campaignId: string, campaign: any): Promise<void> {
  const campaignRef = db.collection('campaigns').doc(campaignId);

  // Get top-performing analytics
  const analyticsSnap = await campaignRef.collection('analytics')
    .orderBy('performanceScore', 'desc')
    .limit(15)
    .get();

  if (analyticsSnap.empty) {
    // No analytics yet — skip this cycle. Generating without feedback
    // would double-increment the iteration counter. The campaign will
    // be retried on the next orchestrator tick once analytics arrive.
    console.log(`Skipping mutation for ${campaignId}: no analytics yet`);
    return;
  }

  // Build a lookup of accountId → platform
  const accountPlatforms: Record<string, string> = {};
  for (const accountId of campaign.socialAccountIds || []) {
    const accountDoc = await db.collection('social_accounts').doc(accountId).get();
    if (!accountDoc.exists || !accountDoc.data()!.isActive) continue;
    accountPlatforms[accountId] = accountDoc.data()!.platform;
  }

  // Get latest insight
  const insightsSnap = await campaignRef.collection('insights')
    .orderBy('createdAt', 'desc')
    .limit(1)
    .get();
  const insight = insightsSnap.empty ? null : insightsSnap.docs[0].data();

  // Group analytics by platform and get top variant IDs per platform
  const analyticsByPlatform: Record<string, string[]> = {};
  for (const doc of analyticsSnap.docs) {
    const data = doc.data();
    const platform = data.platform as string;
    if (!analyticsByPlatform[platform]) analyticsByPlatform[platform] = [];
    analyticsByPlatform[platform].push(data.variantId);
  }

  const newIteration = campaign.iteration + 1;
  const batch = db.batch();
  const platforms = campaign.platforms as string[] || [];
  const imagePlatforms: string[] = campaign.imagePlatforms?.length
    ? campaign.imagePlatforms
    : platforms;
  let generatedAny = false;

  // Generate mutations per platform with platform-specific context
  for (const platform of platforms) {
    // Get top variant IDs for this platform (deduplicated, max 3)
    const platformVariantIds = [...new Set(analyticsByPlatform[platform] || [])].slice(0, 3);

    // Fall back to overall top variants if no platform-specific analytics
    const variantIds = platformVariantIds.length > 0
      ? platformVariantIds
      : [...new Set(analyticsSnap.docs.map(d => d.data().variantId))].slice(0, 3);

    const topVariants: any[] = [];
    for (const vid of variantIds) {
      const vDoc = await campaignRef.collection('variants').doc(vid).get();
      if (vDoc.exists) topVariants.push({ id: vid, ...vDoc.data() });
    }

    if (topVariants.length === 0) continue;

    const prompt = buildMutationPrompt(
      topVariants,
      insight as any,
      platform,
      campaign.variantsPerIteration,
      campaign.language
    );

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];
    if (content.type !== 'text') continue;

    const parsed = parseJsonFromText(content.text);
    if (!parsed?.mutations) continue;

    for (const mutation of parsed.mutations) {
      const variantRef = campaignRef.collection('variants').doc();
      batch.set(variantRef, {
        campaignId,
        iteration: newIteration,
        textContent: {
          facebook: platform === 'facebook' ? mutation.text : null,
          twitter: platform === 'twitter' ? mutation.text : null,
          linkedin: platform === 'linkedin' ? mutation.text : null,
        },
        imagePrompt: imagePlatforms.includes(platform) ? (mutation.imagePrompt || null) : null,
        imageUrl: null,
        imagePath: null,
        tags: mutation.tags || [],
        parentVariantId: mutation.parentVariantId || null,
        status: campaign.autoApprove ? 'approved' : 'generated',
        createdAt: FieldValue.serverTimestamp(),
      });

      // Create posts for matching accounts
      for (const [accountId, accountPlatform] of Object.entries(accountPlatforms)) {
        if (accountPlatform !== platform) continue;

        const postRef = campaignRef.collection('posts').doc();
        batch.set(postRef, {
          campaignId,
          variantId: variantRef.id,
          orgId: campaign.orgId,
          platform,
          socialAccountId: accountId,
          platformPostId: null,
          publishedUrl: null,
          textContent: mutation.text,
          imageUrl: null,
          status: campaign.autoApprove ? 'scheduled' : 'pending_approval',
          scheduledFor: FieldValue.serverTimestamp(),
          publishedAt: null,
          failureReason: null,
          createdAt: FieldValue.serverTimestamp(),
        });
      }
    }

    generatedAny = true;
    await incrementUsage(campaign.orgId, 'aiCallsThisMonth');
  }

  if (!generatedAny) return;

  batch.update(campaignRef, {
    iteration: newIteration,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();

  // Trigger image generation (which triggers publishing when done)
  await pubsub.topic('image.generate').publishMessage({
    json: { campaignId, iteration: newIteration },
  });
}
