import { Worker } from 'bullmq';
import { GMB_SYNC_QUEUE, parseConnectionOptions } from '@/server/jobs/queue';
import { performGmbSync } from '@/server/jobs/gmb-sync';

let started = false;

// SEO Phase 4.2 task 3 — same one-off-delayed-job Worker shape as
// booking-reminders-worker.ts (not review-badges-worker.ts's own
// upsertJobScheduler recurring cron — this queue has no recurring
// schedule of its own, only real update-triggered enqueues from
// businesses.updateMyBusiness). Every real job processed by this
// worker right now resolves via performGmbSync's own first branch
// (`isGmbEnabled()` false → `{synced:false, reason:'not_configured'}`)
// without ever reaching Google — see gmb-sync.ts.
export function startGmbSyncWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    GMB_SYNC_QUEUE,
    async (job) => {
      const { businessId } = job.data as { businessId: string };
      if (job.name === 'sync_business') return performGmbSync(businessId);
      throw new Error(`Unknown gmb-sync job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[gmb-sync] job ${job?.id} (${job?.name}) failed:`, err);
  });

  console.log('[gmb-sync] worker started');
}
