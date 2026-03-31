import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';

export interface AuthContext {
  uid: string;
  orgId: string;
  role: string;
  tier: string;
}

export async function requireAuth(request: CallableRequest): Promise<AuthContext> {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be logged in');
  }

  const uid = request.auth.uid;
  const userDoc = await db.collection('users').doc(uid).get();
  if (!userDoc.exists) {
    throw new HttpsError('not-found', 'User profile not found');
  }

  const userData = userDoc.data()!;
  const orgId = userData.orgId;
  if (!orgId) {
    throw new HttpsError('failed-precondition', 'No organization linked');
  }

  const orgDoc = await db.collection('organizations').doc(orgId).get();
  if (!orgDoc.exists) {
    throw new HttpsError('not-found', 'Organization not found');
  }

  return {
    uid,
    orgId,
    role: userData.role,
    tier: orgDoc.data()!.tier,
  };
}

export function requireOwner(ctx: AuthContext): void {
  if (ctx.role !== 'owner') {
    throw new HttpsError('permission-denied', 'Owner access required');
  }
}
