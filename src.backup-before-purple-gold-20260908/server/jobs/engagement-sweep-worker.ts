import { Worker } from 'bullmq';
import { ENGAGEMENT_SWEEP_QUEUE, engagementSweepQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { runEngagementSweep } from '@/server/jobs/engagement-sweep';

const JOB_NAME = 'run_engagement_sweep';
const SCHEDULER_ID = 'weekly-engagement-sweep';
// Tuesday 5am — staggered after Monday 4am's skill-recommendations
// sweep (Phase 1.3) and Sunday 3am's profile-suggestions recompute
// (Phase 1.1), same "low-traffic, staggered from sibling weekly jobs"
// reasoning every recurring job in this app already follows.
const WEEKLY_CRON = '0 5 * * 2';

let started = false;

export function startEngagementSweepWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    ENGAGEMENT_SWEEP_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return runEngagementSweep();
      throw new Error(`Unknown engagement sweep job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[engagement-sweep] job ${job?.id} (${job?.name}) failed:`, err);
  });

  engagementSweepQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: WEEKLY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[engagement-sweep] failed to register weekly scheduler:', err));

  console.log('[engagement-sweep] worker started, weekly schedule registered');
}
