import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth, requireOwner } from '../middleware/auth';
import { logError } from '../utils/logError';

const CAMPAIGN_SUBCOLLECTIONS = ['variants', 'posts', 'analytics', 'insights'];

async function deleteCollection(ref: FirebaseFirestore.CollectionReference): Promise<number> {
  let deleted = 0;
  let snap = await ref.limit(500).get();
  while (!snap.empty) {
    const batch = db.batch();
    snap.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
    deleted += snap.size;
    snap = await ref.limit(500).get();
  }
  return deleted;
}

export const purgeAccount = onCall(
  { timeoutSeconds: 300, memory: '512MiB' },
  async (request) => {
    const ctx = await requireAuth(request);
    requireOwner(ctx);

    const { confirmName } = request.data as { confirmName: string };

    if (!confirmName) {
      throw new HttpsError('invalid-argument', 'confirmName is required');
    }

    // Verify org name matches
    const orgDoc = await db.collection('organizations').doc(ctx.orgId).get();
    if (!orgDoc.exists) {
      throw new HttpsError('not-found', 'Organization not found');
    }

    const orgName = orgDoc.data()!.name;
    if (confirmName.trim().toLowerCase() !== orgName.trim().toLowerCase()) {
      throw new HttpsError('failed-precondition', 'Organization name does not match');
    }

    let deletedCampaigns = 0;

    try {
      // 1. Delete all campaigns and their subcollections
      const campaignsSnap = await db.collection('campaigns')
        .where('orgId', '==', ctx.orgId)
        .get();

      for (const campaignDoc of campaignsSnap.docs) {
        for (const sub of CAMPAIGN_SUBCOLLECTIONS) {
          await deleteCollection(campaignDoc.ref.collection(sub));
        }
        await campaignDoc.ref.delete();
        deletedCampaigns++;
      }

      // 2. Delete all templates
      await deleteCollection(
        db.collection('templates').doc(ctx.orgId).collection('items')
      );

      // 3. Reset org usage counters
      await db.collection('organizations').doc(ctx.orgId).update({
        'usage.postsThisMonth': 0,
        'usage.aiCallsThisMonth': 0,
        'usage.imagesThisMonth': 0,
        'usage.usageResetAt': FieldValue.serverTimestamp(),
      });
    } catch (err) {
      logError('purgeAccount', err, { orgId: ctx.orgId });
      throw new HttpsError('internal', 'Failed to purge account. Some data may have been partially deleted.');
    }

    return { success: true, deletedCampaigns };
  }
);
