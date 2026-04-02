import { onRequest } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import { db } from '../config/firebase';
import { stripe } from '../config/stripe';
import { logError } from '../utils/logError';

const PRICE_TO_TIER: Record<string, string> = {
  'price_1TGjzGD9xHjsHM0qscSwE1dq': 'business',
  'price_1TGjzDD9xHjsHM0qUiHwhu9T': 'enterprise',
};

function mapPriceToTier(priceId: string): string {
  return PRICE_TO_TIER[priceId] || 'free';
}

async function syncSubscription(
  orgId: string,
  subscription: Stripe.Subscription
): Promise<void> {
  const priceId = subscription.items.data[0].price.id;
  const tier = mapPriceToTier(priceId);

  const batch = db.batch();

  batch.update(db.collection('subscriptions').doc(orgId), {
    stripeSubscriptionId: subscription.id,
    stripePriceId: priceId,
    status: subscription.status,
    tier,
    currentPeriodStart: new Date(subscription.current_period_start * 1000),
    currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    updatedAt: FieldValue.serverTimestamp(),
  });

  batch.update(db.collection('organizations').doc(orgId), { tier });

  await batch.commit();
}

async function findOrgByCustomer(customerId: string): Promise<string | null> {
  const snap = await db.collection('organizations')
    .where('stripeCustomerId', '==', customerId)
    .limit(1)
    .get();
  return snap.empty ? null : snap.docs[0].id;
}

export const stripeWebhook = onRequest(
  { cors: false },
  async (req, res) => {
    const sig = req.headers['stripe-signature'] as string;
    if (!sig) {
      res.status(400).send('Missing stripe-signature');
      return;
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET || ''
      );
    } catch (err) {
      logError('stripeWebhook', err, { eventType: 'signature_verification' });
      res.status(400).send('Signature verification failed');
      return;
    }

    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          const orgId = session.metadata?.orgId;
          if (orgId && session.subscription) {
            const subscription = await stripe.subscriptions.retrieve(
              session.subscription as string
            );
            await syncSubscription(orgId, subscription);
          }
          break;
        }

        case 'customer.subscription.updated':
        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          const orgId = await findOrgByCustomer(subscription.customer as string);
          if (orgId) {
            await syncSubscription(orgId, subscription);
          }
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object as Stripe.Invoice;
          const orgId = await findOrgByCustomer(invoice.customer as string);
          if (orgId) {
            await db.collection('subscriptions').doc(orgId).update({
              status: 'past_due',
              updatedAt: FieldValue.serverTimestamp(),
            });
          }
          break;
        }
      }
    } catch (err) {
      logError('stripeWebhook', err, { eventType: event.type });
    }

    res.json({ received: true });
  }
);
