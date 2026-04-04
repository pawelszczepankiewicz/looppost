import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { decrypt } from '../utils/encryption';
import { logError } from '../utils/logError';

interface PublishResult {
  platformPostId: string;
  publishedUrl: string;
}

async function uploadMediaToTwitter(
  accessToken: string,
  imageBuffer: Buffer
): Promise<string> {
  // X API v2 simple media upload
  const response = await fetch('https://api.x.com/2/media/upload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      media_data: imageBuffer.toString('base64'),
      media_category: 'tweet_image',
      media_type: 'image/png',
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`X Media Upload ${response.status}: ${errText || '(empty response)'}`);
  }

  const data = await response.json();
  const mediaId = data.data?.id;
  if (!mediaId) {
    throw new Error(`X Media Upload: no media id in response: ${JSON.stringify(data).slice(0, 200)}`);
  }

  return mediaId;
}

export async function publishToTwitter(
  accountId: string,
  text: string,
  imageUrl?: string
): Promise<PublishResult> {
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const account = accountDoc.data()!;
  const accessToken = decrypt(account.accessTokenEncrypted);

  const headers = {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  let mediaId: string | undefined;

  if (imageUrl) {
    try {
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        console.warn(`Failed to download image for tweet: ${imageResponse.status}`);
      } else {
        const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
        mediaId = await uploadMediaToTwitter(accessToken, imageBuffer);
      }
    } catch (mediaErr) {
      // Non-fatal: publish text-only tweet if image upload fails
      logError('publishToTwitter', mediaErr, { accountId, step: 'mediaUpload' }, 'warn');
    }
  }

  const tweetBody: Record<string, unknown> = { text };
  if (mediaId) {
    tweetBody.media = { media_ids: [mediaId] };
  }

  console.log(`Publishing tweet for account ${accountId}, text length: ${text.length}`);

  const response = await fetch('https://api.twitter.com/2/tweets', {
    method: 'POST',
    headers,
    body: JSON.stringify(tweetBody),
  });

  const responseText = await response.text();
  console.log(`X API response: ${response.status} — ${responseText.slice(0, 300)}`);

  if (!response.ok) {
    let detail = responseText;
    try {
      const errJson = JSON.parse(responseText);
      detail = errJson.detail || errJson.title || errJson.errors?.[0]?.message || responseText;
    } catch {}
    throw new Error(`X API ${response.status}: ${detail}`);
  }

  let data: any;
  try {
    data = JSON.parse(responseText);
  } catch {
    throw new Error(`X API: Invalid response (${response.status}): ${responseText.slice(0, 200)}`);
  }

  if (data.errors) {
    throw new Error(`X API: ${data.errors[0].message}`);
  }

  await accountDoc.ref.update({
    lastPublishedAt: FieldValue.serverTimestamp(),
    lastError: null,
  });

  const tweetId = data.data.id;
  return {
    platformPostId: tweetId,
    publishedUrl: `https://x.com/${account.platformUserName}/status/${tweetId}`,
  };
}

export async function getTwitterMetrics(
  accountId: string,
  platformPostId: string
): Promise<Record<string, number>> {
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const accessToken = decrypt(accountDoc.data()!.accessTokenEncrypted);

  const response = await fetch(
    `https://api.twitter.com/2/tweets/${platformPostId}?tweet.fields=public_metrics,non_public_metrics`,
    { headers: { 'Authorization': `Bearer ${accessToken}` } }
  );

  const data = await response.json();
  if (data.errors) {
    throw new Error(`X Metrics: ${data.errors[0].message}`);
  }

  const pub = data.data?.public_metrics || {};
  const nonPub = data.data?.non_public_metrics || {};

  return {
    impressions: pub.impression_count || 0,
    reach: pub.impression_count || 0,
    clicks: nonPub.url_link_clicks || 0,
    likes: pub.like_count || 0,
    shares: (pub.retweet_count || 0) + (pub.quote_count || 0),
    comments: pub.reply_count || 0,
  };
}
