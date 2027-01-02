import { Worker } from 'bullmq';
import { NETWORK_WEEKLY_QUEUE, networkWeeklyQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { sendNetworkWeekly } from '@/lib/network-weekly';
import { db } from '@/server/db';

let started = false;

export function startNetworkWeeklyWorker(): void {
  if (started) return;
  started = true;
  const worker = new Worker(NETWORK_WEEKLY_QUEUE, () => sendNetworkWeekly(db), { connection: parseConnectionOptions() });
  worker.on('failed', (job, err) => console.error(`[network-weekly] job ${job?.id} failed:`, err));
  // Monday 04:00 UTC, 8am in Abu Dhabi.
  networkWeeklyQueue
    .upsertJobScheduler('network-weekly', { pattern: '0 4 * * 1', tz: 'UTC' }, { name: 'network_weekly' })
    .catch((err) => console.error('[network-weekly] failed to register schedule:', err));
}
