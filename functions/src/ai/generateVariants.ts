import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { FieldValue } from 'firebase-admin/firestore';
import { PubSub } from '@google-cloud/pubsub';
import { db } from '../config/firebase';
import { anthropic } from '../config/claude';
import { TIER_LIMITS, type Tier } from '../config/constants';
import { checkUsageLimit, incrementUsage } from '../middleware/tierCheck';
import { buildGenerationPrompt } from './prompts/postGeneration';
import { parseJsonFromText } from '../utils/helpers';
import { scrapeUrls } from '../utils/scrapeUrl';

const pubsub = new PubSub();

export const generateVariants = onMessagePublished(
  {
    topic: 'campaign.generate',
    timeoutSeconds: 300,
    memory: '1GiB',
    maxInstances: 20,
    concurrency: 1,
  },
  async (event) => {
    const { campaignId } = event.data.message.json;
    const campaignRef = db.collection('campaigns').doc(campaignId);
    const campaignDoc = await campaignRef.get();

    if (!campaignDoc.exists) return;
    const campaign = campaignDoc.data()!;

    if (campaign.status !== 'active') return;

    // Check usage limits
    await checkUsageLimit(campaign.orgId, 'aiCallsPerMonth');

    // Get org tier and settings
    const orgDoc = await db.collection('organizations').doc(campaign.orgId).get();
    const orgData = orgDoc.data()!;
    const tier = orgData.tier as Tier;
    const tierMax = TIER_LIMITS[tier].variantsPerGeneration;
    const variantCount = campaign.variantsPerIteration
      ? Math.min(campaign.variantsPerIteration, tierMax)
      : tierMax;
    const autoPublish = orgData.settings?.autoPublish !== false; // default true for backward compat
    const autoApprove = campaign.autoApprove === true;

    // Load previous insights
    const insightsSnap = await campaignRef.collection('insights')
      .orderBy('createdAt', 'desc')
      .limit(3)
      .get();
    const insights = insightsSnap.docs.map(d => d.data());

    // Load learning data
    const learningSnap = await db.collection('learning_data')
      .doc(campaign.orgId)
      .collection('entries')
      .orderBy('confidence', 'desc')
      .limit(20)
      .get();
    const learningEntries = learningSnap.docs.map(d => d.data());

    const newIteration = campaign.iteration + 1;

    // Scrape knowledge base URLs if provided
    const knowledgeBase = (campaign.knowledgeBaseUrls?.length > 0)
      ? await scrapeUrls(campaign.knowledgeBaseUrls)
      : undefined;

    // Read brand voice from org settings
    const brandVoice = orgData.settings?.brandVoice || undefined;

    // Generate for each platform
    for (const platform of campaign.platforms as string[]) {
      const prompt = buildGenerationPrompt({
        campaign: campaign as any,
        platform,
        previousInsights: insights as any[],
        learningEntries: learningEntries as any[],
        variantCount,
        knowledgeBase,
        brandVoice,
      });

      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
      });

      const content = response.content[0];
      if (content.type !== 'text') continue;

      const parsed = parseJsonFromText(content.text);
      if (!parsed?.variants) continue;

      // Write variants and create posts
      const batch = db.batch();

      for (const variant of parsed.variants) {
        const variantRef = campaignRef.collection('variants').doc();
        batch.set(variantRef, {
          campaignId,
          iteration: newIteration,
          textContent: {
            facebook: platform === 'facebook' ? variant.text : null,
            twitter: platform === 'twitter' ? variant.text : null,
            linkedin: platform === 'linkedin' ? variant.text : null,
          },
          imagePrompt: variant.imagePrompt || null,
          imageUrl: null,
          imagePath: null,
          tags: variant.tags || [],
          parentVariantId: null,
          status: autoApprove ? 'approved' : 'generated',
          createdAt: FieldValue.serverTimestamp(),
        });

        // Create post record for publishing
        for (const accountId of campaign.socialAccountIds as string[]) {
          const accountDoc = await db.collection('social_accounts').doc(accountId).get();
          if (!accountDoc.exists) continue;
          if (accountDoc.data()!.platform !== platform) continue;

          const postRef = campaignRef.collection('posts').doc();
          batch.set(postRef, {
            campaignId,
            variantId: variantRef.id,
            orgId: campaign.orgId,
            platform,
            socialAccountId: accountId,
            platformPostId: null,
            publishedUrl: null,
            textContent: variant.text,
            imageUrl: null, // Will be updated after image generation
            status: (autoPublish || autoApprove) ? 'scheduled' : 'pending_approval',
            scheduledFor: FieldValue.serverTimestamp(),
            publishedAt: null,
            failureReason: null,
            createdAt: FieldValue.serverTimestamp(),
          });
        }
      }

      await batch.commit();
      await incrementUsage(campaign.orgId, 'aiCallsThisMonth');
    }

    // Update campaign iteration
    await campaignRef.update({
      iteration: newIteration,
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Trigger image generation (which triggers publishing when done)
    await pubsub.topic('image.generate').publishMessage({
      json: { campaignId, iteration: newIteration },
    });
  }
);
