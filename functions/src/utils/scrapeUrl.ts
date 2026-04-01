/**
 * Fetches a URL and extracts text content, stripping HTML.
 * Used to populate knowledge base context for AI generation.
 */
export async function scrapeUrl(url: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'LoopPost/1.0 (content-automation)' },
    });
    clearTimeout(timeout);

    if (!response.ok) return '';

    const html = await response.text();

    // Strip script/style tags and their content, then strip remaining HTML tags
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<nav[\s\S]*?<\/nav>/gi, '')
      .replace(/<footer[\s\S]*?<\/footer>/gi, '')
      .replace(/<header[\s\S]*?<\/header>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim();

    // Truncate to ~3000 chars to keep prompt reasonable
    return text.slice(0, 3000);
  } catch {
    return '';
  }
}

export async function scrapeUrls(urls: string[]): Promise<string> {
  const results = await Promise.allSettled(
    urls.map(async (url) => {
      const content = await scrapeUrl(url);
      return content ? `[Source: ${url}]\n${content}` : '';
    })
  );

  return results
    .map(r => r.status === 'fulfilled' ? r.value : '')
    .filter(Boolean)
    .join('\n\n');
}
