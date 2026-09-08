import { Worker } from 'bullmq';
import { FEED_QUEUE, feedQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { generateFeedForAllMembers } from '@/lib/feed/generate';
import { db } from '@/server/db';

const JOB_NAME = 'compute_feed';
const SCHEDULER_ID = 'daily-feed';
// Task 4's own literal "daily at 6am" — later than the existing
// 2am/3am nightly sweeps (review-badges, recommendations), so no
// change needed there; this one just runs at its own explicitly
// requested time.
const DAILY_CRON = '0 6 * * *';

let started = false;

export function startFeedWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    FEED_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return generateFeedForAllMembers(db);
      throw new Error(`Unknown feed job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[feed] job ${job?.id} (${job?.name}) failed:`, err);
  });

  // `upsertJobScheduler` is idempotent on `SCHEDULER_ID` — safe to call
  // on every process boot without creating duplicate recurring jobs.
  feedQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: DAILY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[feed] failed to register daily scheduler:', err));

  console.log('[feed] worker started, daily schedule registered');
}
