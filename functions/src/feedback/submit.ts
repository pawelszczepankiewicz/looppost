import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';

export const submitFeedback = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { whatIsGood, whatToImprove, rating } = request.data as {
    whatIsGood: string;
    whatToImprove: string;
    rating?: number;
  };

  if (!whatIsGood && !whatToImprove) {
    throw new HttpsError('invalid-argument', 'Please provide at least one field');
  }

  await db.collection('feedback').add({
    userId: ctx.uid,
    orgId: ctx.orgId,
    whatIsGood: whatIsGood || '',
    whatToImprove: whatToImprove || '',
    rating: rating || null,
    createdAt: FieldValue.serverTimestamp(),
  });

  return { success: true };
});
