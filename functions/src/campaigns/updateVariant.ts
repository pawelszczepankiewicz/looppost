import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { PubSub } from '@google-cloud/pubsub';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

const pubsub = new PubSub();

export const updateVariant = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId, variantId, textContent, status } = request.data as {
    campaignId: string;
    variantId: string;
    textContent?: Record<string, string | null>;
    status?: 'approved' | 'rejected';
  };

  if (!campaignId || !variantId) {
    throw new HttpsError('invalid-argument', 'campaignId and variantId are required');
  }

  // Verify campaign ownership
  const campaignDoc = await db.collection('campaigns').doc(campaignId).get();
  if (!campaignDoc.exists) {
    throw new HttpsError('not-found', 'Campaign not found');
  }
  if (campaignDoc.data()!.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Not your campaign');
  }

  const variantRef = db.collection('campaigns').doc(campaignId).collection('variants').doc(variantId);
  const variantDoc = await variantRef.get();
  if (!variantDoc.exists) {
    throw new HttpsError('not-found', 'Variant not found');
  }

  const updates: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };

  if (textContent) {
    updates.textContent = textContent;

    // Also update the corresponding posts' textContent
    const postsSnap = await db.collection('campaigns').doc(campaignId)
      .collection('posts')
      .where('variantId', '==', variantId)
      .where('status', 'in', ['scheduled', 'pending_approval'])
      .get();

    const batch = db.batch();
    for (const postDoc of postsSnap.docs) {
      const platform = postDoc.data().platform;
      if (textContent[platform]) {
        batch.update(postDoc.ref, { textContent: textContent[platform] });
      }
    }
    await batch.commit();
  }

  if (status) {
    updates.status = status;

    if (status === 'approved') {
      // Move pending_approval posts to scheduled so they get published
      const postsSnap = await db.collection('campaigns').doc(campaignId)
        .collection('posts')
        .where('variantId', '==', variantId)
        .where('status', '==', 'pending_approval')
        .get();

      if (!postsSnap.empty) {
        const batch = db.batch();
        for (const postDoc of postsSnap.docs) {
          batch.update(postDoc.ref, { status: 'scheduled' });
        }
        await batch.commit();

        // Trigger publishing
        await pubsub.topic('campaign.publish').publishMessage({
          json: { campaignId },
        });
      }
    } else if (status === 'rejected') {
      // Cancel associated posts (check both scheduled and pending_approval)
      const postsSnap = await db.collection('campaigns').doc(campaignId)
        .collection('posts')
        .where('variantId', '==', variantId)
        .where('status', 'in', ['scheduled', 'pending_approval'])
        .get();

      const batch = db.batch();
      for (const postDoc of postsSnap.docs) {
        batch.update(postDoc.ref, { status: 'canceled' });
      }
      await batch.commit();
    }
  }

  await variantRef.update(updates);
  return { success: true };
});
