import * as functionsV1 from 'firebase-functions/v1';
import { db } from '../config/firebase';

export const onUserDeleted = functionsV1.auth.user().onDelete(async (user) => {
  const userDoc = await db.collection('users').doc(user.uid).get();
  if (!userDoc.exists) return;

  const userData = userDoc.data()!;
  const orgId = userData.orgId;

  // Check if user is the owner
  if (userData.role === 'owner' && orgId) {
    // Mark org campaigns as paused
    const campaignsSnap = await db.collection('campaigns')
      .where('orgId', '==', orgId)
      .where('status', '==', 'active')
      .get();

    const batch = db.batch();
    for (const doc of campaignsSnap.docs) {
      batch.update(doc.ref, { status: 'paused' });
    }

    // Remove user profile
    batch.delete(db.collection('users').doc(user.uid));

    // Remove from org members
    batch.delete(db.collection('organizations').doc(orgId).collection('members').doc(user.uid));

    await batch.commit();
  } else {
    // Just remove user profile and member entry
    const batch = db.batch();
    batch.delete(db.collection('users').doc(user.uid));
    if (orgId) {
      batch.delete(db.collection('organizations').doc(orgId).collection('members').doc(user.uid));
    }
    await batch.commit();
  }
});
