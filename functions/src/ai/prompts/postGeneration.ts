interface BrandVoice {
  brandName: string;
  voiceDescription: string;
  keyPhrases: string[];
  wordsToAvoid: string[];
}

interface GenerationPromptParams {
  campaign: {
    goal: string;
    targetAudience: string;
    tone: string;
    topics: string[];
    callToAction: string;
    linkUrl: string | null;
    language?: string;
    imageDirection?: string;
    includeHashtags?: boolean;
  };
  platform: string;
  previousInsights: Array<{ summary: string; directives: string[] }>;
  learningEntries: Array<{ pattern: string; confidence: number; platformApplicability: string[] }>;
  variantCount: number;
  knowledgeBase?: string;
  brandVoice?: BrandVoice;
}

const PLATFORM_CONSTRAINTS: Record<string, string> = {
  twitter: 'Maximum 280 characters. Punchy, concise language. Hashtags count toward limit. For longer thoughts, structure as a thread (first tweet hooks, subsequent tweets elaborate). End threads with a clear CTA.',
  facebook: 'Optimal length: 40-80 words. Line breaks for readability. Emojis welcome. Write conversationally — ask questions, use "you" language, encourage comments. First line is critical (appears before "See more").',
  linkedin: 'Professional tone. 150-300 words optimal. Formatting (line breaks, bullet points). Open with a strong hook in the first 2 lines (before "...see more" truncation). Use white space between paragraphs. End with a question or CTA to drive comments.',
};

export function buildGenerationPrompt(params: GenerationPromptParams): string {
  const { campaign, platform, previousInsights, learningEntries, variantCount, knowledgeBase, brandVoice } = params;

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

  const today = new Date().toISOString().split('T')[0];

  return `You are a social media marketing expert creating content for ${platform}.

## Current Date
Today is ${today}. Always reference the correct year and context when writing time-sensitive content.

## Campaign Brief
- Goal: ${campaign.goal}
- Target Audience: ${campaign.targetAudience}
- Tone: ${campaign.tone}
- Topics: ${campaign.topics.join(', ')}
- Call to Action: ${campaign.callToAction}
${campaign.linkUrl ? `- Link: ${campaign.linkUrl}` : ''}

## Platform: ${platform.toUpperCase()}
${PLATFORM_CONSTRAINTS[platform] || ''}

${knowledgeBase ? `## Knowledge Base (product/brand context — use this as source of truth)\n${knowledgeBase}\n` : ''}${brandVoice ? `## Brand Voice
- Brand Name: ${brandVoice.brandName}
- Voice: ${brandVoice.voiceDescription}
${brandVoice.keyPhrases.length > 0 ? `- Key Phrases to incorporate: ${brandVoice.keyPhrases.join(', ')}\n` : ''}${brandVoice.wordsToAvoid.length > 0 ? `- Words/Phrases to AVOID: ${brandVoice.wordsToAvoid.join(', ')}\n` : ''}
` : ''}## Performance Insights from Previous Iterations
${insightsSummary}

## Directives to Apply
${directivesList || 'None yet.'}

## Known Winning Patterns
${patterns || 'No patterns established yet.'}

## Language
Write ALL post content in ${campaign.language || 'English'}. This is mandatory — every variant must be in this language.

## Instructions
Generate exactly ${variantCount} distinct post variants for ${platform}.

Each variant MUST:
1. Be unique in approach (e.g., question-based, statistic-based, story-based, direct CTA)
2. Follow platform constraints above
3. Incorporate winning patterns where applicable
4. Include the call to action naturally

For each variant, also suggest an image concept (1 sentence) that would complement the text.${campaign.imageDirection ? `\n5. Image concepts MUST follow this direction: ${campaign.imageDirection}` : ''}${campaign.includeHashtags ? `\n${campaign.imageDirection ? '6' : '5'}. Include 3-5 relevant hashtags, platform-appropriate (for Twitter, count toward 280 char limit; for LinkedIn, place at end; for Facebook, use sparingly — 1-2 max)` : ''}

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
