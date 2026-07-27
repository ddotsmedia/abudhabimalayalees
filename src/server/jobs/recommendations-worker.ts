import { Worker } from 'bullmq';
import { RECOMMENDATIONS_QUEUE, recommendationsQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { generateRecommendationsForAllMembers } from '@/lib/recommendations/generate';
import { db } from '@/server/db';

const JOB_NAME = 'compute_recommendations';
const SCHEDULER_ID = 'daily-recommendations';
// 3am — same "middle of the night, low-traffic" reasoning as the
// existing nightly review-badges sweep (2am); staggered an hour later
// so the two full-table sweeps don't overlap.
const DAILY_CRON = '0 3 * * *';

let started = false;

export function startRecommendationsWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    RECOMMENDATIONS_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return generateRecommendationsForAllMembers(db);
      throw new Error(`Unknown recommendations job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[recommendations] job ${job?.id} (${job?.name}) failed:`, err);
  });

  // `upsertJobScheduler` is idempotent on `SCHEDULER_ID` — safe to call
  // on every process boot without creating duplicate recurring jobs.
  recommendationsQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: DAILY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[recommendations] failed to register daily scheduler:', err));

  console.log('[recommendations] worker started, daily schedule registered');
}
