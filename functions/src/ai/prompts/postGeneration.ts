interface GenerationPromptParams {
  campaign: {
    goal: string;
    targetAudience: string;
    tone: string;
    topics: string[];
    callToAction: string;
    linkUrl: string | null;
  };
  platform: string;
  previousInsights: Array<{ summary: string; directives: string[] }>;
  learningEntries: Array<{ pattern: string; confidence: number; platformApplicability: string[] }>;
  variantCount: number;
}

const PLATFORM_CONSTRAINTS: Record<string, string> = {
  twitter: 'Maximum 280 characters. Punchy, concise language. Hashtags count toward limit.',
  facebook: 'Optimal length: 40-80 words. Line breaks for readability. Emojis welcome.',
  linkedin: 'Professional tone. 150-300 words optimal. Formatting (line breaks, bullet points).',
};

export function buildGenerationPrompt(params: GenerationPromptParams): string {
  const { campaign, platform, previousInsights, learningEntries, variantCount } = params;

  const insightsSummary = previousInsights.length > 0
    ? previousInsights.map(i => `- ${i.summary}`).join('\n')
    : 'No previous performance data yet. This is the first iteration.';

  const directivesList = previousInsights
    .flatMap(i => i.directives || [])
    .slice(0, 10)
    .map(d => `- ${d}`)
    .join('\n');

  const patterns = learningEntries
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
${PLATFORM_CONSTRAINTS[platform] || ''}

## Performance Insights from Previous Iterations
${insightsSummary}

## Directives to Apply
${directivesList || 'None yet.'}

## Known Winning Patterns
${patterns || 'No patterns established yet.'}

## Instructions
Generate exactly ${variantCount} distinct post variants for ${platform}.

Each variant MUST:
1. Be unique in approach (e.g., question-based, statistic-based, story-based, direct CTA)
2. Follow platform constraints above
3. Incorporate winning patterns where applicable
4. Include the call to action naturally

For each variant, also suggest an image concept (1 sentence) that would complement the text.

## Output Format (strict JSON, no markdown fences)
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
