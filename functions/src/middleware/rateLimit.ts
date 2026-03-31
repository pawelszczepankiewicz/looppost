import { db } from '../config/firebase';
import { RATE_LIMITS, type Platform } from '../config/constants';

export async function canPublish(
  socialAccountId: string,
  platform: Platform
): Promise<{ allowed: boolean; reason?: string }> {
  const limits = RATE_LIMITS[platform];

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  // Check hourly limit
  const hourlySnap = await db.collectionGroup('posts')
    .where('socialAccountId', '==', socialAccountId)
    .where('status', '==', 'published')
    .where('publishedAt', '>=', oneHourAgo)
    .count()
    .get();

  if (hourlySnap.data().count >= limits.perHour) {
    return { allowed: false, reason: `Hourly rate limit (${limits.perHour}/hr)` };
  }

  // Check daily limit
  const dailySnap = await db.collectionGroup('posts')
    .where('socialAccountId', '==', socialAccountId)
    .where('status', '==', 'published')
    .where('publishedAt', '>=', oneDayAgo)
    .count()
    .get();

  if (dailySnap.data().count >= limits.perDay) {
    return { allowed: false, reason: `Daily rate limit (${limits.perDay}/day)` };
  }

  return { allowed: true };
}
