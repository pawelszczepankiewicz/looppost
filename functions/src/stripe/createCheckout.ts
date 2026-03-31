import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { stripe } from '../config/stripe';
import { requireAuth } from '../middleware/auth';

export const createCheckoutSession = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { priceId } = request.data as { priceId: string };

  if (!priceId) {
    throw new HttpsError('invalid-argument', 'priceId is required');
  }

  const orgDoc = await db.collection('organizations').doc(ctx.orgId).get();
  const org = orgDoc.data()!;

  // Get or create Stripe customer
  let customerId = org.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: request.auth!.token.email || '',
      metadata: { orgId: ctx.orgId, firebaseUid: ctx.uid },
    });
    customerId = customer.id;
    await orgDoc.ref.update({ stripeCustomerId: customerId });
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    mode: 'subscription',
    allow_promotion_codes: true,
    success_url: `${process.env.APP_URL}/billing?success=true`,
    cancel_url: `${process.env.APP_URL}/billing?canceled=true`,
    metadata: { orgId: ctx.orgId },
  });

  return { sessionId: session.id, url: session.url };
});
