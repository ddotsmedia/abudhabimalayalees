import { Worker } from 'bullmq';
import { EMAIL_CAMPAIGNS_QUEUE, parseConnectionOptions } from '@/server/jobs/queue';
import { sendWelcomeEmail, sendIncompleteProfileReminder } from '@/server/jobs/email-campaigns';

// Registration Phase 8.5 — started once from the root `instrumentation.ts`
// when this app's single `next start` process boots. There's no second
// PM2 process for a worker (ecosystem.config.js only runs `adm-web`) and
// Next's own `instrumentation.ts` is the documented, official place to
// start a process-lifetime background task inside the same server
// process — same "reuse platform machinery over hand-rolled infra"
// precedent as this app's Better Auth plugin choices elsewhere. See
// BLOCKERS.md for why a second PM2 app wasn't added instead.
//
// `started` guards against a redundant call starting a second Worker on
// the same queue — defensive only (Next calls `register()` once per
// server instance in practice), since BullMQ itself is safe with
// multiple concurrent workers consuming one queue (each job is claimed
// atomically); this also means the design scales cleanly if `adm-web`
// ever runs more than one PM2 instance later.
let started = false;

export function startEmailCampaignWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    EMAIL_CAMPAIGNS_QUEUE,
    async (job) => {
      const { userId } = job.data as { userId: string };
      if (job.name === 'welcome') return sendWelcomeEmail(userId);
      if (job.name === 'profile_incomplete') return sendIncompleteProfileReminder(userId);
      throw new Error(`Unknown email campaign job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[email-campaigns] job ${job?.id} (${job?.name}) failed:`, err);
  });

  console.log('[email-campaigns] worker started');
}
