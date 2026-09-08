import { Worker } from 'bullmq';
import { GMB_READBACK_QUEUE, gmbReadbackQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { recomputeGmbReadback } from '@/server/jobs/gmb-readback';

const JOB_NAME = 'gmb_readback';
const SCHEDULER_ID = 'daily-gmb-readback';
// Same "middle of the night" reasoning as review-badges-worker.ts's own
// nightly cron, offset an hour later purely to avoid both jobs firing
// in the same instant (neither actually depends on the other's output).
const DAILY_CRON = '0 3 * * *';

let started = false;

// SEO Phase 4.2 task 4 ("optional") — same real `upsertJobScheduler`
// recurring-cron shape as review-badges-worker.ts (Business Directory
// Phase 1.3's own first use of this BullMQ pattern). Kept scaffold-only
// per task 4's explicit "optional" framing and gmb-readback.ts's own
// documented "no real API access, no real table to read results into
// yet" limitation — see BLOCKERS.md.
export function startGmbReadbackWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    GMB_READBACK_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return recomputeGmbReadback();
      throw new Error(`Unknown gmb-readback job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[gmb-readback] job ${job?.id} (${job?.name}) failed:`, err);
  });

  gmbReadbackQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: DAILY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[gmb-readback] failed to register daily scheduler:', err));

  console.log('[gmb-readback] worker started, daily schedule registered');
}
