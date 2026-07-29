import { Worker } from 'bullmq';
import { VERIFICATION_EXPIRY_QUEUE, verificationExpiryQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { expireStaleVerifications } from '@/lib/verification-expiry';
import { db } from '@/server/db';

const JOB_NAME = 'expire_verifications';
const SCHEDULER_ID = 'daily-verification-expiry';
// 2:30am — alongside the existing 2am review-badges sweep, staggered so
// the two don't overlap.
const DAILY_CRON = '30 2 * * *';

let started = false;

export function startVerificationExpiryWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    VERIFICATION_EXPIRY_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return expireStaleVerifications(db);
      throw new Error(`Unknown verification-expiry job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[verification-expiry] job ${job?.id} (${job?.name}) failed:`, err);
  });

  verificationExpiryQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: DAILY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[verification-expiry] failed to register daily scheduler:', err));

  console.log('[verification-expiry] worker started, daily schedule registered');
}
