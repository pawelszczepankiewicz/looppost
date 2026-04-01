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

export function buildMutationPrompt(
  topVariants: Array<{ textContent: Record<string, string | null>; tags: string[] }>,
  insight: { summary: string; directives: string[] } | null,
  variantCount?: number
): string {
  return `You are an expert at evolving social media content.

## Winning Content (Top Performers)
${topVariants.map(v => {
    const texts = Object.entries(v.textContent || {}).filter(([, t]) => t).map(([p, t]) => `${p}: ${t}`).join(' | ');
    return `- Text: ${texts}\n  Tags: ${v.tags?.join(', ')}`;
  }).join('\n')}

## Performance Insights
${insight ? insight.summary : 'No insights yet.'}

## Directives to Follow
${insight ? insight.directives.map(d => `- ${d}`).join('\n') : 'None yet.'}

## Instructions
Create exactly ${variantCount || 5} total mutations from the winning content. Mutations should:
1. Preserve what worked (the core message and approach)
2. Apply the improvement directives
3. Introduce small creative variations (different hook, different CTA phrasing, etc.)

## Output (strict JSON, no markdown fences)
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
}
