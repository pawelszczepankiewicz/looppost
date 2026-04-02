import { onRequest } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import * as crypto from 'crypto';
import { logError } from '../utils/logError';

/**
 * Facebook Data Deletion Callback
 *
 * When a user removes the app from their Facebook settings,
 * Facebook sends a signed request to this endpoint.
 * We delete all Facebook-related data for that user and return
 * a confirmation code + status URL.
 *
 * https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback/
 */

function parseSignedRequest(signedRequest: string, appSecret: string): any | null {
  const [encodedSig, payload] = signedRequest.split('.');
  if (!encodedSig || !payload) return null;

  const sig = Buffer.from(encodedSig.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  const data = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));

  const expectedSig = crypto
    .createHmac('sha256', appSecret)
    .update(payload)
    .digest();

  if (!crypto.timingSafeEqual(sig, expectedSig)) return null;

  return data;
}

export const facebookDataDeletion = onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method not allowed');
    return;
  }

  const signedRequest = req.body?.signed_request;
  if (!signedRequest) {
    res.status(400).json({ error: 'Missing signed_request' });
    return;
  }

  const appSecret = process.env.FB_APP_SECRET;
  if (!appSecret) {
    logError('facebookDataDeletion', new Error('FB_APP_SECRET not configured'));
    res.status(500).json({ error: 'Server configuration error' });
    return;
  }

  const data = parseSignedRequest(signedRequest, appSecret);
  if (!data || !data.user_id) {
    res.status(400).json({ error: 'Invalid signed request' });
    return;
  }

  const fbUserId = String(data.user_id);
  const confirmationCode = crypto.randomBytes(16).toString('hex');

  try {
    // Find and delete all Facebook social accounts for this user
    const accountsSnap = await db.collection('social_accounts')
      .where('platform', '==', 'facebook')
      .where('platformUserId', '==', fbUserId)
      .get();

    const batch = db.batch();
    const orgIds: string[] = [];

    for (const doc of accountsSnap.docs) {
      orgIds.push(doc.data().orgId);
      batch.delete(doc.ref);
    }

    // Store deletion request for status tracking
    batch.set(db.collection('_data_deletion_requests').doc(confirmationCode), {
      platform: 'facebook',
      platformUserId: fbUserId,
      orgIds,
      accountsDeleted: accountsSnap.size,
      status: 'completed',
      requestedAt: FieldValue.serverTimestamp(),
      completedAt: FieldValue.serverTimestamp(),
    });

    await batch.commit();

    console.log(`Facebook data deletion: removed ${accountsSnap.size} accounts for FB user ${fbUserId}`);

    // Facebook expects this exact JSON response format
    const statusUrl = `${process.env.APP_URL || 'https://looppost.cloud'}/data-deletion?code=${confirmationCode}`;
    res.json({
      url: statusUrl,
      confirmation_code: confirmationCode,
    });
  } catch (err) {
    logError('facebookDataDeletion', err);
    res.status(500).json({ error: 'Deletion failed' });
  }
});
