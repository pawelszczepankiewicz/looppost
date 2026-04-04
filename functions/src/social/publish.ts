import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { publishToFacebook } from './facebook';
import { publishToTwitter } from './twitter';
import { publishToLinkedIn } from './linkedin';
import { checkUsageLimit, incrementUsage } from '../middleware/tierCheck';
import { canPublish } from '../middleware/rateLimit';
import { withRetry } from '../utils/retry';
import { logError } from '../utils/logError';
import type { Platform } from '../config/constants';

const PUBLISHERS: Record<Platform, (id: string, text: string, img?: string) => Promise<{ platformPostId: string; publishedUrl: string }>> = {
  facebook: publishToFacebook,
  twitter: publishToTwitter,
  linkedin: publishToLinkedIn,
};

async function publishSinglePost(postId: string, campaignId: string): Promise<void> {
  const postRef = db.collection('campaigns').doc(campaignId).collection('posts').doc(postId);
  const postDoc = await postRef.get();
  const post = postDoc.data()!;

  // Idempotency: skip if already published or currently publishing
  if (post.status === 'published' || post.status === 'publishing' || post.status === 'canceled') {
    return;
  }

  // Skip rejected variants
  if (post.status === 'rejected') {
    return;
  }

  // Check monthly post limit before publishing
  try {
    await checkUsageLimit(post.orgId, 'postsPerMonth');
  } catch {
    logError('publishPosts', new Error('Monthly post limit reached'), { postId, orgId: post.orgId }, 'warn');
    await postRef.update({ status: 'rate_limited' });
    return;
  }

  // Check rate limit — reschedule instead of silently skipping
  const rateCheck = await canPublish(post.socialAccountId, post.platform as Platform);
  if (!rateCheck.allowed) {
    logError('publishPosts', new Error(`Rate limited: ${rateCheck.reason}`), { postId, platform: post.platform, socialAccountId: post.socialAccountId }, 'warn');
    await postRef.update({ status: 'rate_limited' });
    return;
  }

  await postRef.update({ status: 'publishing' });

  const publisher = PUBLISHERS[post.platform as Platform];

  try {
    const result = await withRetry(
      () => publisher(post.socialAccountId, post.textContent, post.imageUrl || undefined),
      { maxAttempts: 3, baseDelayMs: 2000 }
    );

    await postRef.update({
      status: 'published',
      platformPostId: result.platformPostId,
      publishedUrl: result.publishedUrl,
      publishedAt: FieldValue.serverTimestamp(),
    });

    // Update variant status to published
    if (post.variantId) {
      const variantRef = db.collection('campaigns').doc(campaignId).collection('variants').doc(post.variantId);
      await variantRef.update({ status: 'published' });
    }

    await incrementUsage(post.orgId, 'postsThisMonth');
  } catch (err) {
    const error = err as Error;
    logError('publishPosts', error, { postId, campaignId, platform: post.platform, socialAccountId: post.socialAccountId });

    await postRef.update({
      status: 'failed',
      failureReason: error.message,
    });

    await db.collection('social_accounts').doc(post.socialAccountId).update({
      lastError: error.message,
    });
  }
}

export const publishPosts = onMessagePublished(
  {
    topic: 'campaign.publish',
    timeoutSeconds: 300,
    memory: '512MiB',
  },
  async (event) => {
    const { campaignId, iteration } = event.data.message.json;

    // Recover posts stuck in 'publishing' for >30 minutes (crashed mid-publish)
    const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000);
    const stuckSnap = await db.collection('campaigns').doc(campaignId)
      .collection('posts')
      .where('status', '==', 'publishing')
      .get();

    for (const stuckDoc of stuckSnap.docs) {
      const updatedAt = stuckDoc.data().updatedAt?.toDate?.() || stuckDoc.data().createdAt?.toDate?.();
      if (updatedAt && updatedAt < thirtyMinAgo) {
        logError('publishPosts', new Error('Recovering stuck publishing post'), { postId: stuckDoc.id, campaignId }, 'warn');
        await stuckDoc.ref.update({ status: 'scheduled' });
      }
    }

    // Get all scheduled + rate_limited posts for this campaign iteration
    const postsSnap = await db.collection('campaigns').doc(campaignId)
      .collection('posts')
      .where('status', 'in', ['scheduled', 'rate_limited'])
      .get();

    // Publish sequentially to respect rate limits
    for (const postDoc of postsSnap.docs) {
      await publishSinglePost(postDoc.id, campaignId);
    }
  }
);
