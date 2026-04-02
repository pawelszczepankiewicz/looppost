import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { decrypt } from '../utils/encryption';

interface PublishResult {
  platformPostId: string;
  publishedUrl: string;
}

async function registerLinkedInImageUpload(
  accessToken: string,
  authorUrn: string
): Promise<{ uploadUrl: string; asset: string }> {
  const response = await fetch('https://api.linkedin.com/v2/assets?action=registerUpload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      registerUploadRequest: {
        recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
        owner: authorUrn,
        serviceRelationships: [{
          relationshipType: 'OWNER',
          identifier: 'urn:li:userGeneratedContent',
        }],
      },
    }),
  });

  const data = await response.json();
  const uploadMechanism = data.value.uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'];

  return {
    uploadUrl: uploadMechanism.uploadUrl,
    asset: data.value.asset,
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

  let mediaAsset: string | undefined;

  if (imageUrl) {
    const { uploadUrl, asset } = await registerLinkedInImageUpload(accessToken, authorUrn);

    // Download image and upload to LinkedIn
    const imageResponse = await fetch(imageUrl);
    const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());

    await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'image/png',
      },
      body: imageBuffer,
    });

    mediaAsset = asset;
  }

  const shareBody: Record<string, unknown> = {
    author: authorUrn,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: { text },
        shareMediaCategory: mediaAsset ? 'IMAGE' : 'NONE',
        ...(mediaAsset ? {
          media: [{
            status: 'READY',
            media: mediaAsset,
          }],
        } : {}),
      },
    },
    visibility: {
      'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
    },
  };

  const response = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify(shareBody),
  });

  const data = await response.json();
  if (data.status && data.status >= 400) {
    throw new Error(`LinkedIn API: ${data.message || 'Unknown error'}`);
  }

  await accountDoc.ref.update({
    lastPublishedAt: FieldValue.serverTimestamp(),
    lastError: null,
  });

  const postId = data.id;
  return {
    platformPostId: postId,
    publishedUrl: `https://www.linkedin.com/feed/update/${postId}`,
  };
}

export async function getLinkedInMetrics(
  accountId: string,
  platformPostId: string
): Promise<Record<string, number>> {
  const accountDoc = await db.collection('social_accounts').doc(accountId).get();
  const accessToken = decrypt(accountDoc.data()!.accessTokenEncrypted);

  // Try the versioned Community Management API first (richer data)
  try {
    const metadataRes = await fetch(
      `https://api.linkedin.com/rest/socialMetadata/${encodeURIComponent(platformPostId)}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'LinkedIn-Version': '202401',
          'X-Restli-Protocol-Version': '2.0.0',
        },
      }
    );

    if (metadataRes.ok) {
      const meta = await metadataRes.json();
      const stats = meta.totalShareStatistics || {};
      return {
        impressions: stats.impressionCount || 0,
        reach: stats.uniqueImpressionsCount || 0,
        clicks: stats.clickCount || 0,
        likes: meta.reactionsCount ?? stats.likeCount ?? 0,
        shares: meta.repostsCount ?? stats.shareCount ?? 0,
        comments: meta.commentsCount ?? stats.commentCount ?? 0,
      };
    }

    console.warn(
      `LinkedIn socialMetadata ${metadataRes.status} for ${platformPostId}, ` +
      `falling back to socialActions`
    );
  } catch (err) {
    console.warn(
      `LinkedIn socialMetadata failed for ${platformPostId}:`,
      (err as Error).message
    );
  }

  // Fallback: legacy socialActions endpoint
  const response = await fetch(
    `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(platformPostId)}` +
    `?count=true`,
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
      },
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `LinkedIn Metrics ${response.status}: ${errText.slice(0, 300)}`
    );
  }

  const data = await response.json();

  return {
    impressions: 0,
    reach: 0,
    clicks: 0,
    likes: data.likesSummary?.totalLikes || 0,
    shares: data.sharesSummary?.totalShares || 0,
    comments: data.commentsSummary?.totalFirstLevelComments || 0,
  };
}
