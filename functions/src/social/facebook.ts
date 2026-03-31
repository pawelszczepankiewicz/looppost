import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { decrypt } from '../utils/encryption';

interface PublishResult {
  platformPostId: string;
  publishedUrl: string;
}

export async function publishToFacebook(
  accountId: string,
  text: string,
  imageUrl?: string
): Promise<PublishResult> {
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const account = accountDoc.data()!;
  const accessToken = decrypt(account.accessTokenEncrypted);
  const pageId = account.platformUserId;

  let response: Response;

  if (imageUrl) {
    response = await fetch(`https://graph.facebook.com/v19.0/${pageId}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: imageUrl,
        message: text,
        access_token: accessToken,
      }),
    });
  } else {
    response = await fetch(`https://graph.facebook.com/v19.0/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        access_token: accessToken,
      }),
    });
  }

  const data = await response.json();
  if (data.error) {
    throw new Error(`Facebook API: ${data.error.message}`);
  }

  await accountDoc.ref.update({
    lastPublishedAt: FieldValue.serverTimestamp(),
    lastError: null,
  });

  return {
    platformPostId: data.id,
    publishedUrl: `https://facebook.com/${data.id}`,
  };
}

export async function getFacebookMetrics(
  accountId: string,
  platformPostId: string
): Promise<Record<string, number>> {
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const accessToken = decrypt(accountDoc.data()!.accessTokenEncrypted);

  const fields = 'impressions,reach,clicks,reactions.summary(true),shares,comments.summary(true)';
  const response = await fetch(
    `https://graph.facebook.com/v19.0/${platformPostId}?fields=${fields}&access_token=${accessToken}`
  );

  const data = await response.json();
  if (data.error) {
    throw new Error(`Facebook Metrics: ${data.error.message}`);
  }

  return {
    impressions: data.impressions || 0,
    reach: data.reach || 0,
    clicks: data.clicks || 0,
    likes: data.reactions?.summary?.total_count || 0,
    shares: data.shares?.count || 0,
    comments: data.comments?.summary?.total_count || 0,
  };
}
