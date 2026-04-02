import { onCall } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';
import { requireTier } from '../middleware/tierCheck';

export const getBestTimesToPost = onCall(async (request) => {
  const ctx = await requireAuth(request);
  requireTier(ctx.tier, 'business');

  // Get all campaigns for org
  const campaignsSnap = await db.collection('campaigns')
    .where('orgId', '==', ctx.orgId)
    .get();

  // 7 days × 24 hours matrix: { totalEngagement, count }
  const matrix: Array<Array<{ total: number; count: number }>> = Array.from(
    { length: 7 },
    () => Array.from({ length: 24 }, () => ({ total: 0, count: 0 }))
  );

  for (const campaignDoc of campaignsSnap.docs) {
    const postsSnap = await campaignDoc.ref.collection('posts')
      .where('status', '==', 'published')
      .get();

    for (const postDoc of postsSnap.docs) {
      const post = postDoc.data();
      if (!post.publishedAt) continue;

      const publishedDate = post.publishedAt.toDate();
      const dayOfWeek = publishedDate.getDay(); // 0=Sun
      const hour = publishedDate.getHours();

      // Get analytics for this post
      const analyticsSnap = await campaignDoc.ref.collection('analytics')
        .where('postId', '==', postDoc.id)
        .limit(1)
        .get();

      if (analyticsSnap.empty) continue;
      const analytics = analyticsSnap.docs[0].data();

      matrix[dayOfWeek][hour].total += analytics.engagementRate || 0;
      matrix[dayOfWeek][hour].count += 1;
    }
  }

  // Compute averages
  const heatmap = matrix.map(day =>
    day.map(cell => cell.count > 0 ? cell.total / cell.count : 0)
  );

  return { heatmap };
});
