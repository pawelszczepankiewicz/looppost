import { onRequest } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { encrypt } from '../utils/encryption';
import { randomBytes } from 'crypto';
import { TIER_LIMITS, type Tier } from '../config/constants';
import { logError } from '../utils/logError';

async function checkOAuthLimits(orgId: string, platform: string): Promise<string | null> {
  const orgDoc = await db.collection('organizations').doc(orgId).get();
  if (!orgDoc.exists) return 'Organization not found';
  const tier = (orgDoc.data()!.tier || 'free') as Tier;

  // Check platform access
  if (!TIER_LIMITS[tier].platforms.includes(platform)) {
    return `${platform} is not available on the ${tier} plan. Upgrade to connect this platform.`;
  }

  // Check account limit — exclude existing accounts for this platform
  // so that reconnecting an account doesn't count against the limit.
  const limit = TIER_LIMITS[tier].connectedAccounts;
  if (limit !== -1) {
    const existingForPlatform = await db.collection('social_accounts')
      .where('orgId', '==', orgId)
      .where('platform', '==', platform)
      .where('isActive', '==', true)
      .count()
      .get();
    const totalActive = await db.collection('social_accounts')
      .where('orgId', '==', orgId)
      .where('isActive', '==', true)
      .count()
      .get();
    const netNew = totalActive.data().count - existingForPlatform.data().count;
    if (netNew >= limit) {
      return `Connected account limit reached (${limit}). Upgrade your plan.`;
    }
  }

  return null; // no error
}

// Store OAuth state in Firestore (Cloud Functions are stateless across instances)
const oauthStatesRef = db.collection('_oauth_states');

async function generateState(uid: string, orgId: string, platform: string, extra?: Record<string, string>): Promise<string> {
  const state = randomBytes(32).toString('hex');
  await oauthStatesRef.doc(state).set({
    uid, orgId, platform,
    ...extra,
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  return state;
}

async function consumeState(state: string): Promise<{ uid: string; orgId: string; platform: string; [key: string]: any } | null> {
  const doc = await oauthStatesRef.doc(state).get();
  if (!doc.exists) return null;
  const data = doc.data()!;
  // Check expiry
  if (data.expiresAt && data.expiresAt.toDate() < new Date()) {
    await doc.ref.delete();
    return null;
  }
  await doc.ref.delete();
  return data as any;
}

// ─── Facebook OAuth ───

export const facebookOAuthStart = onRequest(async (req, res) => {
  const { uid, orgId } = req.query as { uid: string; orgId: string };
  if (!uid || !orgId) {
    res.status(400).send('Missing uid or orgId');
    return;
  }

  const state = await generateState(uid, orgId, 'facebook');
  const redirectUri = process.env.FB_REDIRECT_URI!;
  const clientId = process.env.FB_APP_ID!;

  const url = `https://www.facebook.com/v19.0/dialog/oauth?` +
    `client_id=${clientId}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${state}` +
    `&scope=pages_manage_posts,pages_read_engagement,pages_show_list`;

  res.redirect(url);
});

export const facebookOAuthCallback = onRequest(async (req, res) => {
  const { code, state } = req.query as { code: string; state: string };

  const pending = await consumeState(state);
  if (!pending) {
    res.status(400).send('Invalid or expired state');
    return;
  }

  // Check tier limits before proceeding
  const limitError = await checkOAuthLimits(pending.orgId, 'facebook');
  if (limitError) {
    res.send(`<script>window.opener.postMessage({type:"oauth-error",platform:"facebook",message:${JSON.stringify(limitError)}},"*");window.close();</script>`);
    return;
  }

  try {
    // Exchange code for access token
    const tokenRes = await fetch(
      `https://graph.facebook.com/v19.0/oauth/access_token?` +
      `client_id=${process.env.FB_APP_ID}` +
      `&client_secret=${process.env.FB_APP_SECRET}` +
      `&redirect_uri=${encodeURIComponent(process.env.FB_REDIRECT_URI!)}` +
      `&code=${code}`
    );
    const tokenData = await tokenRes.json();

    if (tokenData.error) throw new Error(tokenData.error.message);

    // Get long-lived token
    const longRes = await fetch(
      `https://graph.facebook.com/v19.0/oauth/access_token?` +
      `grant_type=fb_exchange_token` +
      `&client_id=${process.env.FB_APP_ID}` +
      `&client_secret=${process.env.FB_APP_SECRET}` +
      `&fb_exchange_token=${tokenData.access_token}`
    );
    const longData = await longRes.json();

    // Get pages the user manages
    const pagesRes = await fetch(
      `https://graph.facebook.com/v19.0/me/accounts?access_token=${longData.access_token}`
    );
    const pagesData = await pagesRes.json();

    const pages = pagesData.data || [];

    if (pages.length === 0) {
      res.send('<script>window.opener.postMessage({type:"oauth-error",platform:"facebook",message:"No Facebook Pages found. You need a Facebook Page to publish content. Personal profiles are not supported by the Facebook API."},"*");window.close();</script>');
      return;
    }

    // Store each page as a social account
    for (const page of pages) {
      const existingSnap = await db.collection('social_accounts')
        .where('orgId', '==', pending.orgId)
        .where('platform', '==', 'facebook')
        .where('platformUserId', '==', page.id)
        .limit(1)
        .get();

      const accountData = {
        orgId: pending.orgId,
        platform: 'facebook' as const,
        platformUserId: page.id,
        platformUserName: page.name,
        accountType: 'page' as const,
        accessTokenEncrypted: encrypt(page.access_token),
        refreshTokenEncrypted: null,
        tokenExpiresAt: null, // Page tokens don't expire if long-lived
        isActive: true,
        connectedAt: FieldValue.serverTimestamp(),
        lastPublishedAt: null,
        lastError: null,
      };

      if (existingSnap.empty) {
        await db.collection('social_accounts').add(accountData);
      } else {
        await existingSnap.docs[0].ref.update(accountData);
      }
    }

    res.send('<script>window.opener.postMessage({type:"oauth-success",platform:"facebook"},"*");window.close();</script>');
  } catch (err) {
    logError('facebookOAuthCallback', err, { platform: 'facebook' });
    res.send('<script>window.opener.postMessage({type:"oauth-error",platform:"facebook"},"*");window.close();</script>');
  }
});

// ─── X (Twitter) OAuth 2.0 PKCE ───

export const twitterOAuthStart = onRequest(async (req, res) => {
  const { uid, orgId } = req.query as { uid: string; orgId: string };
  if (!uid || !orgId) {
    res.status(400).send('Missing uid or orgId');
    return;
  }

  // PKCE challenge — using plain method
  const codeVerifier = randomBytes(32).toString('base64url');
  const state = await generateState(uid, orgId, 'twitter', { codeVerifier });
  const clientId = process.env.X_CLIENT_ID!;
  const redirectUri = process.env.X_REDIRECT_URI!;

  const url = `https://twitter.com/i/oauth2/authorize?` +
    `response_type=code` +
    `&client_id=${clientId}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=tweet.read%20tweet.write%20media.write%20users.read%20offline.access` +
    `&state=${state}` +
    `&code_challenge=${codeVerifier}` +
    `&code_challenge_method=plain`;

  res.redirect(url);
});

export const twitterOAuthCallback = onRequest(async (req, res) => {
  const { code, state } = req.query as { code: string; state: string };

  const pending = await consumeState(state);
  if (!pending) {
    res.status(400).send('Invalid or expired state');
    return;
  }

  // Check tier limits
  const limitError = await checkOAuthLimits(pending.orgId, 'twitter');
  if (limitError) {
    res.send(`<script>window.opener.postMessage({type:"oauth-error",platform:"twitter",message:${JSON.stringify(limitError)}},"*");window.close();</script>`);
    return;
  }

  try {
    const clientId = process.env.X_CLIENT_ID!;
    const clientSecret = process.env.X_CLIENT_SECRET!;
    const redirectUri = process.env.X_REDIRECT_URI!;

    const tokenRes = await fetch('https://api.twitter.com/2/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code_verifier: pending.codeVerifier,
      }),
    });

    const tokenData = await tokenRes.json();
    if (tokenData.error) throw new Error(tokenData.error_description || tokenData.error);

    // Get user info
    const userRes = await fetch('https://api.twitter.com/2/users/me', {
      headers: { 'Authorization': `Bearer ${tokenData.access_token}` },
    });
    const userData = await userRes.json();

    const existingSnap = await db.collection('social_accounts')
      .where('orgId', '==', pending.orgId)
      .where('platform', '==', 'twitter')
      .where('platformUserId', '==', userData.data.id)
      .limit(1)
      .get();

    const accountData = {
      orgId: pending.orgId,
      platform: 'twitter' as const,
      platformUserId: userData.data.id,
      platformUserName: userData.data.username,
      accountType: 'profile' as const,
      accessTokenEncrypted: encrypt(tokenData.access_token),
      refreshTokenEncrypted: tokenData.refresh_token ? encrypt(tokenData.refresh_token) : null,
      tokenExpiresAt: tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000)
        : null,
      isActive: true,
      connectedAt: FieldValue.serverTimestamp(),
      lastPublishedAt: null,
      lastError: null,
    };

    if (existingSnap.empty) {
      await db.collection('social_accounts').add(accountData);
    } else {
      await existingSnap.docs[0].ref.update(accountData);
    }

    res.send('<script>window.opener.postMessage({type:"oauth-success",platform:"twitter"},"*");window.close();</script>');
  } catch (err) {
    logError('twitterOAuthCallback', err, { platform: 'twitter' });
    res.send('<script>window.opener.postMessage({type:"oauth-error",platform:"twitter"},"*");window.close();</script>');
  }
});

// ─── LinkedIn OAuth ───

export const linkedinOAuthStart = onRequest(async (req, res) => {
  const { uid, orgId } = req.query as { uid: string; orgId: string };
  if (!uid || !orgId) {
    res.status(400).send('Missing uid or orgId');
    return;
  }

  const state = await generateState(uid, orgId, 'linkedin');
  const clientId = process.env.LI_CLIENT_ID!;
  const redirectUri = process.env.LI_REDIRECT_URI!;

  const url = `https://www.linkedin.com/oauth/v2/authorization?` +
    `response_type=code` +
    `&client_id=${clientId}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${state}` +
    `&scope=openid%20profile%20w_member_social`;

  res.redirect(url);
});

export const linkedinOAuthCallback = onRequest(async (req, res) => {
  const { code, state } = req.query as { code: string; state: string };

  const pending = await consumeState(state);
  if (!pending) {
    res.status(400).send('Invalid or expired state');
    return;
  }

  // Check tier limits
  const limitError = await checkOAuthLimits(pending.orgId, 'linkedin');
  if (limitError) {
    res.send(`<script>window.opener.postMessage({type:"oauth-error",platform:"linkedin",message:${JSON.stringify(limitError)}},"*");window.close();</script>`);
    return;
  }

  try {
    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: process.env.LI_REDIRECT_URI!,
        client_id: process.env.LI_CLIENT_ID!,
        client_secret: process.env.LI_CLIENT_SECRET!,
      }),
    });

    const tokenData = await tokenRes.json();
    if (tokenData.error) throw new Error(tokenData.error_description || tokenData.error);

    // Get user profile
    const profileRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { 'Authorization': `Bearer ${tokenData.access_token}` },
    });
    const profileData = await profileRes.json();

    const existingSnap = await db.collection('social_accounts')
      .where('orgId', '==', pending.orgId)
      .where('platform', '==', 'linkedin')
      .where('platformUserId', '==', profileData.sub)
      .limit(1)
      .get();

    const accountData = {
      orgId: pending.orgId,
      platform: 'linkedin' as const,
      platformUserId: profileData.sub,
      platformUserName: profileData.name || profileData.email || '',
      accountType: 'profile' as const,
      accessTokenEncrypted: encrypt(tokenData.access_token),
      refreshTokenEncrypted: tokenData.refresh_token ? encrypt(tokenData.refresh_token) : null,
      tokenExpiresAt: tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000)
        : null,
      isActive: true,
      connectedAt: FieldValue.serverTimestamp(),
      lastPublishedAt: null,
      lastError: null,
    };

    if (existingSnap.empty) {
      await db.collection('social_accounts').add(accountData);
    } else {
      await existingSnap.docs[0].ref.update(accountData);
    }

    res.send('<script>window.opener.postMessage({type:"oauth-success",platform:"linkedin"},"*");window.close();</script>');
  } catch (err) {
    logError('linkedinOAuthCallback', err, { platform: 'linkedin' });
    res.send('<script>window.opener.postMessage({type:"oauth-error",platform:"linkedin"},"*");window.close();</script>');
  }
});
