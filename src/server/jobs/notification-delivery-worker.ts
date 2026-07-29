import { Worker } from 'bullmq';
import { NOTIFICATION_DELIVERY_QUEUE, parseConnectionOptions } from '@/server/jobs/queue';
import { deliverQueuedNotification, type SendNotificationInput } from '@/lib/notifications';
import { db } from '@/server/db';

const JOB_NAME = 'deliver_notification';

let started = false;

// Engagement Phase 5, re-prompted — one delayed job per quiet-hours-
// deferred notification (see queue.ts's own comment on why this
// replaces the task's literal "every 5 min" polling sweep). No repeat
// scheduler here — every job is a one-off `.add(..., {delay})` call
// from src/lib/notifications.ts's own sendNotification.
export function startNotificationDeliveryWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    NOTIFICATION_DELIVERY_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return deliverQueuedNotification(db, job.data as SendNotificationInput);
      throw new Error(`Unknown notification-delivery job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[notification-delivery] job ${job?.id} (${job?.name}) failed:`, err);
  });

  console.log('[notification-delivery] worker started');
}
