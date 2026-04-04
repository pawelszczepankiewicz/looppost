import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

export const markPostDeleted = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId, postId } = request.data as {
    campaignId: string;
    postId: string;
  };

  if (!campaignId || !postId) {
    throw new HttpsError('invalid-argument', 'campaignId and postId are required');
  }

  const campaignDoc = await db.collection('campaigns').doc(campaignId).get();
  if (!campaignDoc.exists) {
    throw new HttpsError('not-found', 'Campaign not found');
  }
  if (campaignDoc.data()!.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Not your campaign');
  }

  const postRef = db.collection('campaigns').doc(campaignId).collection('posts').doc(postId);
  const postDoc = await postRef.get();
  if (!postDoc.exists) {
    throw new HttpsError('not-found', 'Post not found');
  }

  const allowedStatuses = ['published', 'failed', 'rate_limited'];
  if (!allowedStatuses.includes(postDoc.data()!.status)) {
    throw new HttpsError('failed-precondition', 'Post cannot be deleted in its current status');
  }

  const post = postDoc.data()!;

  await postRef.update({
    status: 'deleted_from_platform',
    updatedAt: FieldValue.serverTimestamp(),
  });

  // If all posts for this variant are now deleted/canceled/failed, mark the variant too
  if (post.variantId) {
    const siblingPosts = await db.collection('campaigns').doc(campaignId)
      .collection('posts')
      .where('variantId', '==', post.variantId)
      .get();

    const allGone = siblingPosts.docs.every(d => {
      const s = d.id === postId ? 'deleted_from_platform' : d.data().status;
      return ['deleted_from_platform', 'canceled', 'failed'].includes(s);
    });

    if (allGone) {
      await db.collection('campaigns').doc(campaignId)
        .collection('variants').doc(post.variantId)
        .update({ status: 'deleted_from_platform' });
    }
  }

  return { success: true };
});
