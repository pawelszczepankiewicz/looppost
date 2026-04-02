import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';

/**
 * Recycle top-performing posts for a campaign.
 * Called by the orchestrator after normal generation when recycleTopPosts is enabled.
 */
export async function recycleTopPosts(campaignId: string, campaign: any): Promise<void> {
  if (!campaign.recycleTopPosts) return;

  const cooldownDays = campaign.recycleCooldownDays || 30;
  const cooldownDate = new Date();
  cooldownDate.setDate(cooldownDate.getDate() - cooldownDays);

  const campaignRef = db.collection('campaigns').doc(campaignId);

  // Find top-performing published posts older than cooldown
  const postsSnap = await campaignRef.collection('posts')
    .where('status', '==', 'published')
    .orderBy('publishedAt', 'asc')
    .get();

  // Filter to posts older than cooldown
  const eligiblePosts = postsSnap.docs.filter(d => {
    const post = d.data();
    if (!post.publishedAt) return false;
    const publishedDate = post.publishedAt.toDate();
    return publishedDate < cooldownDate;
  });

  if (eligiblePosts.length === 0) return;

  // Get analytics for eligible posts and rank by performance
  const postScores: Array<{ postDoc: FirebaseFirestore.QueryDocumentSnapshot; score: number }> = [];

  for (const postDoc of eligiblePosts) {
    const analyticsSnap = await campaignRef.collection('analytics')
      .where('postId', '==', postDoc.id)
      .orderBy('performanceScore', 'desc')
      .limit(1)
      .get();

    const score = analyticsSnap.empty ? 0 : analyticsSnap.docs[0].data().performanceScore || 0;
    postScores.push({ postDoc, score });
  }

  // Take top 3 performers
  postScores.sort((a, b) => b.score - a.score);
  const topPosts = postScores.slice(0, 3);

  if (topPosts.length === 0) return;

  // Build account platform lookup
  const accountPlatforms: Record<string, string> = {};
  for (const accountId of campaign.socialAccountIds || []) {
    const accountDoc = await db.collection('social_accounts').doc(accountId).get();
    if (!accountDoc.exists || !accountDoc.data()!.isActive) continue;
    accountPlatforms[accountId] = accountDoc.data()!.platform;
  }

  const batch = db.batch();

  for (const { postDoc } of topPosts) {
    const originalPost = postDoc.data();

    // Create recycled post
    for (const [accountId, accountPlatform] of Object.entries(accountPlatforms)) {
      if (accountPlatform !== originalPost.platform) continue;

      const newPostRef = campaignRef.collection('posts').doc();
      batch.set(newPostRef, {
        campaignId,
        variantId: originalPost.variantId,
        orgId: campaign.orgId,
        platform: originalPost.platform,
        socialAccountId: accountId,
        platformPostId: null,
        publishedUrl: null,
        textContent: originalPost.textContent,
        imageUrl: originalPost.imageUrl || null,
        status: campaign.autoApprove ? 'scheduled' : 'pending_approval',
        scheduledFor: FieldValue.serverTimestamp(),
        publishedAt: null,
        failureReason: null,
        isRecycled: true,
        originalPostId: postDoc.id,
        createdAt: FieldValue.serverTimestamp(),
      });
    }
  }

  await batch.commit();
}
