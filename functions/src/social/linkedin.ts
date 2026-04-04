import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { decrypt } from '../utils/encryption';
import { logError } from '../utils/logError';

interface PublishResult {
  platformPostId: string;
  publishedUrl: string;
}

async function initializeLinkedInImageUpload(
  accessToken: string,
  authorUrn: string
): Promise<{ uploadUrl: string; imageUrn: string }> {
  const response = await fetch('https://api.linkedin.com/rest/images?action=initializeUpload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'LinkedIn-Version': '202504',
    },
    body: JSON.stringify({
      initializeUploadRequest: {
        owner: authorUrn,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`LinkedIn Image Init ${response.status}: ${errText}`);
  }

  const data = await response.json();
  return {
    uploadUrl: data.value.uploadUrl,
    imageUrn: data.value.image,
  };
}

export async function publishToLinkedIn(
  accountId: string,
  text: string,
  imageUrl?: string
): Promise<PublishResult> {
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const account = accountDoc.data()!;
  const accessToken = decrypt(account.accessTokenEncrypted);
  const authorUrn = `urn:li:person:${account.platformUserId}`;

  let imageUrn: string | undefined;

  if (imageUrl) {
    try {
      const { uploadUrl, imageUrn: urn } = await initializeLinkedInImageUpload(accessToken, authorUrn);

      // Download image and upload to LinkedIn
      const imageResponse = await fetch(imageUrl);
      const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());

      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'image/png',
        },
        body: imageBuffer,
      });

      if (!uploadRes.ok) {
        logError('publishToLinkedIn', new Error(`Image upload PUT ${uploadRes.status}`), { accountId }, 'warn');
      } else {
        imageUrn = urn;
      }
    } catch (err) {
      // Non-fatal: publish text-only if image upload fails
      logError('publishToLinkedIn', err, { accountId, step: 'imageUpload' }, 'warn');
    }
  }

  const postBody: Record<string, unknown> = {
    author: authorUrn,
    commentary: text,
    visibility: 'PUBLIC',
    distribution: {
      feedDistribution: 'MAIN_FEED',
    },
    lifecycleState: 'PUBLISHED',
  };

  if (imageUrn) {
    postBody.content = {
      media: {
        id: imageUrn,
      },
    };
  }

  const response = await fetch('https://api.linkedin.com/rest/posts', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'LinkedIn-Version': '202504',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify(postBody),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`LinkedIn API ${response.status}: ${errText}`);
  }

  // The POST /rest/posts returns the post URN in the x-restli-id header
  const postUrn = response.headers.get('x-restli-id') || '';

  await accountDoc.ref.update({
    lastPublishedAt: FieldValue.serverTimestamp(),
    lastError: null,
  });

  return {
    platformPostId: postUrn,
    publishedUrl: `https://www.linkedin.com/feed/update/${postUrn}`,
  };
}

export async function getLinkedInMetrics(
  accountId: string,
  platformPostId: string
): Promise<Record<string, number>> {
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const accessToken = decrypt(accountDoc.data()!.accessTokenEncrypted);

  const restHeaders = {
    'Authorization': `Bearer ${accessToken}`,
    'LinkedIn-Version': '202504',
    'X-Restli-Protocol-Version': '2.0.0',
  };

  let likes = 0;
  let comments = 0;
  let shares = 0;

  // 1. Try /rest/socialMetadata — returns reactions, comments, reposts in one call
  try {
    const metadataRes = await fetch(
      `https://api.linkedin.com/rest/socialMetadata/${encodeURIComponent(platformPostId)}`,
      { headers: restHeaders }
    );

    if (metadataRes.ok) {
      const meta = await metadataRes.json();
      // reactionSummaries is an array of { reactionType, count }
      if (meta.reactionSummaries) {
        likes = meta.reactionSummaries.reduce((sum: number, r: { count?: number }) => sum + (r.count || 0), 0);
      }
      comments = meta.commentSummary?.totalFirstLevelComments || meta.commentsCount || 0;
      shares = meta.repostsCount || 0;

      return { impressions: 0, reach: 0, clicks: 0, likes, shares, comments };
    }

    logError('getLinkedInMetrics', new Error(`socialMetadata returned ${metadataRes.status}`), { platformPostId, step: 'socialMetadata' }, 'warn');
  } catch (err) {
    logError('getLinkedInMetrics', err, { platformPostId, step: 'socialMetadata' }, 'warn');
  }

  // 2. Fallback: /rest/reactions FINDER — available with w_member_social scope
  try {
    const reactionsRes = await fetch(
      `https://api.linkedin.com/rest/reactions/(entity:${encodeURIComponent(platformPostId)})?q=entity&count=0`,
      { headers: restHeaders }
    );

    if (reactionsRes.ok) {
      const data = await reactionsRes.json();
      likes = data.paging?.total || data.elements?.length || 0;
    } else {
      logError('getLinkedInMetrics', new Error(`reactions FINDER returned ${reactionsRes.status}`), { platformPostId, step: 'reactions' }, 'warn');
    }
  } catch (err) {
    logError('getLinkedInMetrics', err, { platformPostId, step: 'reactions' }, 'warn');
  }

  // 3. Fallback: /rest/comments FINDER for comment count
  try {
    const commentsRes = await fetch(
      `https://api.linkedin.com/rest/socialActions/${encodeURIComponent(platformPostId)}/comments?count=0`,
      { headers: restHeaders }
    );

    if (commentsRes.ok) {
      const data = await commentsRes.json();
      comments = data.paging?.total || data.elements?.length || 0;
    }
  } catch (err) {
    logError('getLinkedInMetrics', err, { platformPostId, step: 'comments' }, 'warn');
  }

  return { impressions: 0, reach: 0, clicks: 0, likes, shares, comments };
}
