import { Worker } from 'bullmq';
import { db } from '@/server/db';
import { TRENDING_SCORE_QUEUE, trendingScoreQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { recomputeTrendingScores } from '@/lib/trending-score';

const JOB_NAME = 'recompute_trending';
const SCHEDULER_ID = 'hourly-trending-score';
const HOURLY_CRON = '0 * * * *';

let started = false;

export function startTrendingScoreWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    TRENDING_SCORE_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return recomputeTrendingScores(db);
      throw new Error(`Unknown trending-score job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[trending-score] job ${job?.id} (${job?.name}) failed:`, err);
  });

  trendingScoreQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: HOURLY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[trending-score] failed to register hourly scheduler:', err));

  console.log('[trending-score] worker started, hourly schedule registered');
}
