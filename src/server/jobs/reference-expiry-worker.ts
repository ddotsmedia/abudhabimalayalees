import { Worker } from 'bullmq';
import { REFERENCE_EXPIRY_QUEUE, referenceExpiryQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { expireStaleReferenceRequests } from '@/lib/reference-expiry';
import { db } from '@/server/db';

const JOB_NAME = 'expire_reference_requests';
const SCHEDULER_ID = 'daily-reference-expiry';
// 2:45am — same 2am-ish window as the other lightweight nightly sweeps,
// staggered from verification-expiry's 2:30am.
const DAILY_CRON = '45 2 * * *';

let started = false;

export function startReferenceExpiryWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    REFERENCE_EXPIRY_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return expireStaleReferenceRequests(db);
      throw new Error(`Unknown reference-expiry job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[reference-expiry] job ${job?.id} (${job?.name}) failed:`, err);
  });

  referenceExpiryQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: DAILY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[reference-expiry] failed to register daily scheduler:', err));

  console.log('[reference-expiry] worker started, daily schedule registered');
}
