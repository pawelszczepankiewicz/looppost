import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { requireAuth } from '../middleware/auth';
import type { CampaignStatus } from '../config/constants';

const VALID_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  draft: ['active'],
  active: ['paused', 'completed', 'failed'],
  paused: ['active', 'completed'],
  completed: [],
  failed: ['draft'],
};

export function canTransition(from: CampaignStatus, to: CampaignStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) || false;
}

export const updateCampaignStatus = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const { campaignId, status } = request.data as { campaignId: string; status: CampaignStatus };

  if (!campaignId || !status) {
    throw new HttpsError('invalid-argument', 'campaignId and status required');
  }

  const campaignRef = db.collection('campaigns').doc(campaignId);
  const campaign = (await campaignRef.get()).data()!;

  if (campaign.orgId !== ctx.orgId) {
    throw new HttpsError('permission-denied', 'Not your campaign');
  }

  if (!canTransition(campaign.status, status)) {
    throw new HttpsError(
      'failed-precondition',
      `Cannot transition from "${campaign.status}" to "${status}"`
    );
  }

  const updates: Record<string, unknown> = {
    status,
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (status === 'completed') {
    updates.nextGenerationAt = null;
  }

  await campaignRef.update(updates);

  return { success: true };
});
