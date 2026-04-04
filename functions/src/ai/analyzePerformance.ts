import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { anthropic } from '../config/claude';
import { buildAnalysisPrompt } from './prompts/analysis';
import { parseJsonFromText } from '../utils/helpers';
import { logError } from '../utils/logError';

async function updateLearningEntry(
  orgId: string,
  campaignId: string,
  pattern: string,
  platforms: string[],
  sampleSize: number
): Promise<void> {
  const entriesRef = db.collection('learning_data').doc(orgId).collection('entries');

  // Check if similar pattern exists
  const existing = await entriesRef
    .where('pattern', '==', pattern)
    .limit(1)
    .get();

  if (!existing.empty) {
    const entry = existing.docs[0];
    const data = entry.data();
    await entry.ref.update({
      confidence: Math.min(1, data.confidence + 0.1),
      sampleSize: data.sampleSize + sampleSize,
      lastValidatedAt: FieldValue.serverTimestamp(),
    });
  } else {
    await entriesRef.add({
      orgId,
      campaignId,
      pattern,
      confidence: 0.5,
      sampleSize,
      tags: [],
      avgEngagementRate: 0,
      platformApplicability: platforms,
      createdAt: FieldValue.serverTimestamp(),
      lastValidatedAt: FieldValue.serverTimestamp(),
    });
  }
}

export const analyzePerformance = onMessagePublished(
  {
    topic: 'analytics.analyze',
    timeoutSeconds: 300,
    memory: '1GiB',
    maxInstances: 10,
  },
  async (event) => {
    const campaignsSnap = await db.collection('campaigns')
      .where('status', '==', 'active')
      .get();

    for (const campaignDoc of campaignsSnap.docs) {
      const campaign = campaignDoc.data();

      // Analyze the PREVIOUS iteration's variants — they have published posts with metrics.
      // The current iteration's variants were just created and have no analytics yet.
      const analysisIteration = campaign.iteration - 1;
      if (analysisIteration < 0) continue;

      // Skip if we already generated an insight for this iteration
      const existingInsight = await campaignDoc.ref.collection('insights')
        .where('iteration', '==', analysisIteration)
        .limit(1)
        .get();
      if (!existingInsight.empty) continue;

      const variantsSnap = await campaignDoc.ref.collection('variants')
        .where('iteration', '==', analysisIteration)
        .get();

      if (variantsSnap.empty) continue;

      // Get latest analytics for each variant
      const variantPerformance: any[] = [];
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

      try {
        const prompt = buildAnalysisPrompt({
          campaign: {
            goal: campaign.goal,
            targetAudience: campaign.targetAudience,
            iteration: campaign.iteration,
          },
          variantPerformance,
        });

        const response = await anthropic.messages.create({
          model: 'claude-sonnet-4-6',
          max_tokens: 4096,
          messages: [{ role: 'user', content: prompt }],
        });

        const content = response.content[0];
        if (content.type !== 'text') continue;

        const analysis = parseJsonFromText(content.text);
        if (!analysis) continue;

        // Store insight
        await campaignDoc.ref.collection('insights').add({
          iteration: analysisIteration,
          type: 'performance_summary',
          summary: analysis.summary || '',
          details: {
            topPerformingVariants: analysis.topVariants || [],
            bottomPerformingVariants: analysis.bottomVariants || [],
            winningPatterns: analysis.winningPatterns || [],
            losingPatterns: analysis.losingPatterns || [],
            platformBreakdown: analysis.platformBreakdown || {},
          },
          directives: analysis.directives || [],
          createdAt: FieldValue.serverTimestamp(),
        });

        // Ensure learning_data parent document exists
        const learningDocRef = db.collection('learning_data').doc(campaign.orgId);
        await learningDocRef.set({ orgId: campaign.orgId }, { merge: true });

        // Update learning data with winning patterns
        for (const pattern of (analysis.winningPatterns || [])) {
          await updateLearningEntry(
            campaign.orgId,
            campaignDoc.id,
            pattern,
            campaign.platforms,
            variantPerformance.length
          );
        }
      } catch (err) {
        logError('analyzePerformance', err, { campaignId: campaignDoc.id });
      }
    }
  }
);
