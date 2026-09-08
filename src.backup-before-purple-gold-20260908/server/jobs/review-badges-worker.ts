import { Worker } from 'bullmq';
import { REVIEW_BADGES_QUEUE, reviewBadgesQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { recomputeAllReviewBadges } from '@/server/jobs/review-badges';

const JOB_NAME = 'compute_badges';
const SCHEDULER_ID = 'nightly-review-badges';
// 2am — same "middle of the night, low-traffic" reasoning as any batch
// job; this app has no other cron to stagger against.
const NIGHTLY_CRON = '0 2 * * *';

let started = false;

export function startReviewBadgesWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    REVIEW_BADGES_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return recomputeAllReviewBadges();
      throw new Error(`Unknown review badges job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[review-badges] job ${job?.id} (${job?.name}) failed:`, err);
  });

  // `upsertJobScheduler` is idempotent on `SCHEDULER_ID` — safe to call
  // on every process boot without creating duplicate recurring jobs
  // (BullMQ dedupes by scheduler id, not by call count).
  reviewBadgesQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: NIGHTLY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[review-badges] failed to register nightly scheduler:', err));

  console.log('[review-badges] worker started, nightly schedule registered');
}
