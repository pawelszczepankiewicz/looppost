import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { decrypt } from '../utils/encryption';
import { logError } from '../utils/logError';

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
    // Step 1: Upload photo as unpublished so we get a photo ID
    const photoRes = await fetch(`https://graph.facebook.com/v19.0/${pageId}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: imageUrl,
        published: false,
        access_token: accessToken,
      }),
    });
    const photoData = await photoRes.json();
    if (photoData.error) {
      throw new Error(`Facebook Photo Upload: ${photoData.error.message}`);
    }

    // Step 2: Create a feed post with the uploaded photo attached.
    // This produces a Page Post (not a Photo object) so the Insights edge works.
    response = await fetch(`https://graph.facebook.com/v19.0/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        attached_media: [{ media_fbid: photoData.id }],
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

  // Only request fields that exist on all post types (incl. photo posts).
  // `shares` and `impressions` are NOT available on photo posts.
  let likes = 0;
  let shares = 0;
  let comments = 0;

  try {
    const postResponse = await fetch(
      `https://graph.facebook.com/v19.0/${platformPostId}` +
      `?fields=reactions.summary(true),comments.summary(true)` +
      `&access_token=${accessToken}`
    );
    const postData = await postResponse.json();

    if (!postData.error) {
      likes = postData.reactions?.summary?.total_count || 0;
      comments = postData.comments?.summary?.total_count || 0;
    } else {
      // (#10) permission denied, (#100) nonexisting field (photo-object IDs
      // don't support reactions/comments edges) — log and continue with zeros
      // rather than crashing the analytics pipeline for every old photo post.
      console.warn(`Facebook post fields error ${postData.error.code} for ${platformPostId}: ${postData.error.message}`);
    }
  } catch (err) {
    if ((err as Error).message?.startsWith('Facebook Metrics:')) throw err;
    logError('getFacebookMetrics', err, { platformPostId, step: 'engagement' }, 'warn');
  }

  // Fetch impressions/reach/clicks/shares from the Insights edge (Page posts only)
  let impressions = 0;
  let reach = 0;
  let clicks = 0;

  try {
    const insightsResponse = await fetch(
      `https://graph.facebook.com/v19.0/${platformPostId}/insights` +
      `?metric=post_impressions,post_impressions_unique,post_clicks,post_activity_by_action_type` +
      `&access_token=${accessToken}`
    );
    const insightsData = await insightsResponse.json();

    if (insightsData.data && !insightsData.error) {
      for (const metric of insightsData.data) {
        const value = metric.values?.[0]?.value;
        if (metric.name === 'post_impressions') impressions = value || 0;
        else if (metric.name === 'post_impressions_unique') reach = value || 0;
        else if (metric.name === 'post_clicks') clicks = value || 0;
        else if (metric.name === 'post_activity_by_action_type' && value) {
          shares = value.share || 0;
        }
      }
    }
  } catch (err) {
    logError('getFacebookMetrics', err, { platformPostId, step: 'insights' }, 'warn');
  }

  return { impressions, reach, clicks, likes, shares, comments };
}
