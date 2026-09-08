import { Worker } from 'bullmq';
import { TRUST_SCORE_QUEUE, trustScoreQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { recomputeTrustScoresForAllMembers } from '@/lib/trust-score';
import { db } from '@/server/db';

const JOB_NAME = 'recompute_trust_scores';
const SCHEDULER_ID = 'daily-trust-score';
// Task's own literal "Daily cron 6 AM" — 15 minutes after the existing
// feed sweep (also 6am) so the two full-table scans don't overlap.
const DAILY_CRON = '15 6 * * *';

let started = false;

export function startTrustScoreWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    TRUST_SCORE_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return recomputeTrustScoresForAllMembers(db);
      throw new Error(`Unknown trust-score job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[trust-score] job ${job?.id} (${job?.name}) failed:`, err);
  });

  trustScoreQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: DAILY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[trust-score] failed to register daily scheduler:', err));

  console.log('[trust-score] worker started, daily schedule registered');
}
