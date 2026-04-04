import { onSchedule } from 'firebase-functions/v2/scheduler';
import { FieldValue } from 'firebase-admin/firestore';
import { PubSub } from '@google-cloud/pubsub';
import { db } from '../config/firebase';
import { decrypt, encrypt } from '../utils/encryption';
import { logError } from '../utils/logError';

const pubsub = new PubSub();

// Main loop heartbeat — every 4 hours
export const loopTick = onSchedule(
  { schedule: 'every 4 hours', timeoutSeconds: 60 },
  async () => {
    await pubsub.topic('campaign.iterate').publishMessage({
      json: { triggeredBy: 'scheduler', timestamp: new Date().toISOString() },
    });
  }
);

// Monthly usage reset — first of each month
export const monthlyUsageReset = onSchedule(
  { schedule: '0 0 1 * *', timeoutSeconds: 120 },
  async () => {
    try {
      const orgsSnap = await db.collection('organizations').get();

      // Firestore batches have a 500-operation limit — chunk accordingly
      const BATCH_SIZE = 499;
      for (let i = 0; i < orgsSnap.docs.length; i += BATCH_SIZE) {
        const batch = db.batch();
        const chunk = orgsSnap.docs.slice(i, i + BATCH_SIZE);

        for (const orgDoc of chunk) {
          batch.update(orgDoc.ref, {
            'usage.postsThisMonth': 0,
            'usage.aiCallsThisMonth': 0,
            'usage.imagesThisMonth': 0,
            'usage.usageResetAt': FieldValue.serverTimestamp(),
          });
        }

        await batch.commit();
      }
    } catch (err) {
      logError('monthlyUsageReset', err);
    }
  }
);

// Token refresh — every 30 minutes, refresh tokens expiring within 1 hour
export const tokenRefresh = onSchedule(
  { schedule: 'every 30 minutes', timeoutSeconds: 120 },
  async () => {
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

    const accountsSnap = await db.collection('social_accounts')
      .where('isActive', '==', true)
      .where('tokenExpiresAt', '<=', oneHourFromNow)
      .get();

    for (const accountDoc of accountsSnap.docs) {
      const account = accountDoc.data();
      if (!account.refreshTokenEncrypted) continue;

      try {
        const refreshToken = decrypt(account.refreshTokenEncrypted);
        let newTokenData: any;

        if (account.platform === 'twitter') {
          const res = await fetch('https://api.twitter.com/2/oauth2/token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'Authorization': `Basic ${Buffer.from(
                `${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`
              ).toString('base64')}`,
            },
            body: new URLSearchParams({
              grant_type: 'refresh_token',
              refresh_token: refreshToken,
            }),
          });
          newTokenData = await res.json();
        } else if (account.platform === 'linkedin') {
          const res = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              grant_type: 'refresh_token',
              refresh_token: refreshToken,
              client_id: process.env.LI_CLIENT_ID!,
              client_secret: process.env.LI_CLIENT_SECRET!,
            }),
          });
          newTokenData = await res.json();
        }

        if (newTokenData?.access_token) {
          const updates: Record<string, unknown> = {
            accessTokenEncrypted: encrypt(newTokenData.access_token),
            lastError: null,
          };

          if (newTokenData.refresh_token) {
            updates.refreshTokenEncrypted = encrypt(newTokenData.refresh_token);
          }

          if (newTokenData.expires_in) {
            updates.tokenExpiresAt = new Date(Date.now() + newTokenData.expires_in * 1000);
          }

          await accountDoc.ref.update(updates);
        } else {
          // API returned an error (e.g. invalid_grant, expired refresh token)
          const errMsg = newTokenData?.error_description || newTokenData?.error || 'No access_token in refresh response';
          logError('tokenRefresh', new Error(errMsg), { accountId: accountDoc.id, platform: account.platform }, 'warn');
          await accountDoc.ref.update({
            lastError: `Token refresh failed: ${errMsg}`,
          });
        }
      } catch (err) {
        logError('tokenRefresh', err, { accountId: accountDoc.id });
        await accountDoc.ref.update({
          lastError: `Token refresh failed: ${(err as Error).message}`,
        });
      }
    }
  }
);
