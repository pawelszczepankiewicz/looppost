export function buildImagePrompt(basePrompt: string, platform: string, imageDirection?: string, allowTextInImage?: boolean): string {
  const platformStyle: Record<string, string> = {
    twitter: 'Clean, high-contrast. Square or 16:9 aspect ratio.',
    facebook: 'Vibrant, eye-catching. Works well as a preview image. Square format preferred.',
    linkedin: 'Professional, clean, corporate-friendly. Subtle branding. Square format.',
  };

  const direction = imageDirection ? ` Creative direction: ${imageDirection}.` : '';
  const textRule = allowTextInImage ? '' : ' Do not include any text, words, letters, or numbers in the image.';

  return `${basePrompt}.${direction} Style: ${platformStyle[platform] || 'Modern, clean, professional.'}.${textRule} High quality, photorealistic or modern illustration style.`;
}
