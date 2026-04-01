export function buildImagePrompt(basePrompt: string, platform: string, imageDirection?: string): string {
  const platformStyle: Record<string, string> = {
    twitter: 'Clean, high-contrast, minimal text overlay. Square or 16:9 aspect ratio.',
    facebook: 'Vibrant, eye-catching. Works well as a preview image. Square format preferred.',
    linkedin: 'Professional, clean, corporate-friendly. Subtle branding. Square format.',
  };

  const direction = imageDirection ? ` Creative direction: ${imageDirection}.` : '';

  return `${basePrompt}.${direction} Style: ${platformStyle[platform] || 'Modern, clean, professional.'}. No text in image. High quality, photorealistic or modern illustration style.`;
}
