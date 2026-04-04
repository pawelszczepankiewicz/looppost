interface AnalysisPromptParams {
  campaign: {
    goal: string;
    targetAudience: string;
    iteration: number;
  };
  variantPerformance: Array<{
    variantId: string;
    text: Record<string, string | null>;
    tags: string[];
    metrics: {
      impressions: number;
      clicks: number;
      likes: number;
      shares: number;
      comments: number;
      engagementRate: number;
      performanceScore: number;
      platform: string;
    };
  }>;
}

export function buildAnalysisPrompt(params: AnalysisPromptParams): string {
  const { campaign, variantPerformance } = params;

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

## Output Format (strict JSON, no markdown fences)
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

const PLATFORM_CONSTRAINTS: Record<string, string> = {
  twitter: 'Maximum 280 characters. Punchy, concise language. Hashtags count toward limit.',
  facebook: 'Optimal length: 40-80 words. Line breaks for readability. Emojis welcome. Conversational tone.',
  linkedin: 'Professional tone. 150-300 words optimal. Formatting with line breaks and bullet points. Open with a strong hook.',
};

export function buildMutationPrompt(
  topVariants: Array<{ textContent: Record<string, string | null>; tags: string[] }>,
  insight: { summary: string; directives: string[] } | null,
  platform: string,
  variantCount?: number,
  language?: string
): string {
  return `You are an expert at evolving social media content for ${platform}.

## Target Platform: ${platform.toUpperCase()}
${PLATFORM_CONSTRAINTS[platform] || ''}

## Winning Content (Top Performers)
${topVariants.map(v => {
    const text = v.textContent?.[platform] || Object.values(v.textContent || {}).find(t => t) || '';
    return `- Text: ${text}\n  Tags: ${v.tags?.join(', ')}`;
  }).join('\n')}

## Performance Insights
${insight ? insight.summary : 'No insights yet.'}

## Directives to Follow
${insight ? insight.directives.map(d => `- ${d}`).join('\n') : 'None yet.'}

## Language
Write ALL content in ${language || 'English'}.

## Instructions
Create exactly ${variantCount || 5} total mutations for ${platform}. Mutations should:
1. Preserve what worked (the core message and approach)
2. Apply the improvement directives
3. Follow the platform constraints above
4. Introduce small creative variations (different hook, different CTA phrasing, etc.)

## Output (strict JSON, no markdown fences)
{
  "mutations": [
    {
      "parentVariantId": "original-variant-id",
      "text": "The mutated post text for ${platform}",
      "approach": "evolved-question",
      "imagePrompt": "Updated image prompt",
      "tags": ["mutation", "question", "evolved"]
    }
  ]
}`;
}
