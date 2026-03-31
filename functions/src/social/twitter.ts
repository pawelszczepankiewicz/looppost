import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { decrypt } from '../utils/encryption';

interface PublishResult {
  platformPostId: string;
  publishedUrl: string;
}

async function uploadMediaToTwitter(
  accessToken: string,
  imageBuffer: Buffer
): Promise<string> {
  // X media upload uses v1.1 endpoint with chunked upload
  const initRes = await fetch('https://upload.twitter.com/1.1/media/upload.json', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      command: 'INIT',
      total_bytes: imageBuffer.length.toString(),
      media_type: 'image/png',
    }),
  });

  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`X Media INIT ${initRes.status}: ${errText || '(empty response)'}`);
  }

  const initText = await initRes.text();
  if (!initText) {
    throw new Error(`X Media INIT: empty response body (status ${initRes.status})`);
  }

  let initData: any;
  try {
    initData = JSON.parse(initText);
  } catch {
    throw new Error(`X Media INIT: invalid JSON (status ${initRes.status}): ${initText.slice(0, 200)}`);
  }

  const mediaId = initData.media_id_string;
  if (!mediaId) {
    throw new Error(`X Media INIT: no media_id_string in response: ${initText.slice(0, 200)}`);
  }

  // APPEND
  const formData = new FormData();
  formData.append('command', 'APPEND');
  formData.append('media_id', mediaId);
  formData.append('segment_index', '0');
  formData.append('media_data', imageBuffer.toString('base64'));

  const appendRes = await fetch('https://upload.twitter.com/1.1/media/upload.json', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${accessToken}` },
    body: formData,
  });

  if (!appendRes.ok) {
    const errText = await appendRes.text();
    throw new Error(`X Media APPEND ${appendRes.status}: ${errText || '(empty response)'}`);
  }

  // FINALIZE
  const finalizeRes = await fetch('https://upload.twitter.com/1.1/media/upload.json', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      command: 'FINALIZE',
      media_id: mediaId,
    }),
  });

  if (!finalizeRes.ok) {
    const errText = await finalizeRes.text();
    throw new Error(`X Media FINALIZE ${finalizeRes.status}: ${errText || '(empty response)'}`);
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
      console.warn(`X media upload failed, publishing text-only:`, (mediaErr as Error).message);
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
