import { Worker } from 'bullmq';
import { NOTIFICATION_DIGEST_QUEUE, notificationDigestQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { sendDigestSweep } from '@/lib/notification-digest';
import { db } from '@/server/db';

const DAILY_JOB_NAME = 'send_daily_digest';
const WEEKLY_JOB_NAME = 'send_weekly_digest';
const DAILY_SCHEDULER_ID = 'daily-notification-digest';
const WEEKLY_SCHEDULER_ID = 'weekly-notification-digest';
// Task's own literal "6:00 AM each day" / "Monday 6:00 AM."
const DAILY_CRON = '0 6 * * *';
const WEEKLY_CRON = '0 6 * * 1';

let started = false;

export function startNotificationDigestWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    NOTIFICATION_DIGEST_QUEUE,
    async (job) => {
      if (job.name === DAILY_JOB_NAME) return sendDigestSweep(db, { digestField: 'dailyDigest', lookbackMs: 24 * 60 * 60 * 1000, windowLabel: 'in the last 24 hours' });
      if (job.name === WEEKLY_JOB_NAME) return sendDigestSweep(db, { digestField: 'weeklyDigest', lookbackMs: 7 * 24 * 60 * 60 * 1000, windowLabel: 'this past week' });
      throw new Error(`Unknown notification-digest job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[notification-digest] job ${job?.id} (${job?.name}) failed:`, err);
  });

  notificationDigestQueue
    .upsertJobScheduler(DAILY_SCHEDULER_ID, { pattern: DAILY_CRON }, { name: DAILY_JOB_NAME })
    .catch((err) => console.error('[notification-digest] failed to register daily scheduler:', err));
  notificationDigestQueue
    .upsertJobScheduler(WEEKLY_SCHEDULER_ID, { pattern: WEEKLY_CRON }, { name: WEEKLY_JOB_NAME })
    .catch((err) => console.error('[notification-digest] failed to register weekly scheduler:', err));

  console.log('[notification-digest] worker started, daily+weekly schedules registered');
}
