import { onSchedule } from 'firebase-functions/v2/scheduler';
import { PubSub } from '@google-cloud/pubsub';

const pubsub = new PubSub();

export const scheduledAnalyticsPull = onSchedule(
  {
    schedule: 'every 6 hours',
    timeoutSeconds: 60,
  },
  async () => {
    await pubsub.topic('analytics.ingest').publishMessage({
      json: { triggeredBy: 'scheduler' },
    });
  }
);
