import { Worker } from 'bullmq';
import { PROFILE_AI_SUGGESTIONS_QUEUE, profileAiSuggestionsQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { recomputeAllProfileSuggestions } from '@/server/jobs/profile-ai-suggestions';

const JOB_NAME = 'recompute_profile_suggestions';
const SCHEDULER_ID = 'weekly-profile-ai-suggestions';
// Sunday 3am — same "low-traffic, staggered from the 2am review-badges
// job" reasoning every other nightly/weekly job in this app already
// follows.
const WEEKLY_CRON = '0 3 * * 0';

let started = false;

export function startProfileAiSuggestionsWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    PROFILE_AI_SUGGESTIONS_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return recomputeAllProfileSuggestions();
      throw new Error(`Unknown profile AI suggestions job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[profile-ai-suggestions] job ${job?.id} (${job?.name}) failed:`, err);
  });

  profileAiSuggestionsQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: WEEKLY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[profile-ai-suggestions] failed to register weekly scheduler:', err));

  console.log('[profile-ai-suggestions] worker started, weekly schedule registered');
}
