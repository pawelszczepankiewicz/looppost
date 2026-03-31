import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { stripe } from '../config/stripe';
import { requireAuth, requireOwner } from '../middleware/auth';

export const createPortalSession = onCall(async (request) => {
  const ctx = await requireAuth(request);
  requireOwner(ctx);

  const orgDoc = await db.collection('organizations').doc(ctx.orgId).get();
  const customerId = orgDoc.data()!.stripeCustomerId;

  if (!customerId) {
    throw new HttpsError('failed-precondition', 'No billing account. Subscribe first.');
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.APP_URL}/billing`,
  });

  return { url: session.url };
});
