import * as functionsV1 from 'firebase-functions/v1';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { getNextMonthReset } from '../utils/helpers';

export const onUserCreated = functionsV1.auth.user().onCreate(async (user) => {
  const batch = db.batch();

  // Create organization
  const orgRef = db.collection('organizations').doc();
  batch.set(orgRef, {
    name: `${user.displayName || user.email?.split('@')[0] || 'My'}'s Organization`,
    ownerId: user.uid,
    stripeCustomerId: null,
    tier: 'free',
    createdAt: FieldValue.serverTimestamp(),
    settings: {
      defaultTone: 'professional',
      defaultLanguage: 'en',
      autoPublish: false,
      selfPromoEnabled: false,
    },
    usage: {
      postsThisMonth: 0,
      aiCallsThisMonth: 0,
      imagesThisMonth: 0,
      usageResetAt: getNextMonthReset(),
    },
  });

  // Create user profile
  batch.set(db.collection('users').doc(user.uid), {
    email: user.email || '',
    displayName: user.displayName || '',
    photoURL: user.photoURL || null,
    orgId: orgRef.id,
    role: 'owner',
    createdAt: FieldValue.serverTimestamp(),
    lastLoginAt: FieldValue.serverTimestamp(),
    onboardingComplete: false,
  });

  // Add user as org member
  batch.set(orgRef.collection('members').doc(user.uid), {
    role: 'owner',
    joinedAt: FieldValue.serverTimestamp(),
  });

  // Create free subscription record
  batch.set(db.collection('subscriptions').doc(orgRef.id), {
    orgId: orgRef.id,
    stripeCustomerId: '',
    stripeSubscriptionId: '',
    stripePriceId: '',
    status: 'active',
    tier: 'free',
    currentPeriodStart: FieldValue.serverTimestamp(),
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();
});
