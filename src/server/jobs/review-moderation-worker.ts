import { Worker } from 'bullmq';
import { REVIEW_MODERATION_QUEUE, parseConnectionOptions } from '@/server/jobs/queue';
import { autoApproveReview } from '@/server/jobs/review-moderation';

// Business Directory Phase 1.2 — started once from the root
// `instrumentation.ts`, same "no second PM2 process for a worker"
// reasoning as Registration Phase 8.5's email-campaigns worker. See
// BLOCKERS.md for why a second PM2 app wasn't added instead.
let started = false;

export function startReviewModerationWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    REVIEW_MODERATION_QUEUE,
    async (job) => {
      const { reviewId } = job.data as { reviewId: string };
      if (job.name === 'auto_approve') return autoApproveReview(reviewId);
      throw new Error(`Unknown review moderation job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[review-moderation] job ${job?.id} (${job?.name}) failed:`, err);
  });

  console.log('[review-moderation] worker started');
}
