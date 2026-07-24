import { Worker } from 'bullmq';
import { SKILL_RECOMMENDATIONS_QUEUE, skillRecommendationsQueue, parseConnectionOptions } from '@/server/jobs/queue';
import { sendSkillRecommendationEmails } from '@/server/jobs/skill-recommendations';

const JOB_NAME = 'send_skill_recommendation_emails';
const SCHEDULER_ID = 'weekly-skill-recommendations';
// Monday 4am — staggered an hour after Phase 1.1's own Sunday 3am
// profile-suggestions recompute, same "low-traffic, staggered from
// sibling weekly jobs" reasoning every recurring job in this app
// already follows.
const WEEKLY_CRON = '0 4 * * 1';

let started = false;

export function startSkillRecommendationsWorker(): void {
  if (started) return;
  started = true;

  const worker = new Worker(
    SKILL_RECOMMENDATIONS_QUEUE,
    async (job) => {
      if (job.name === JOB_NAME) return sendSkillRecommendationEmails();
      throw new Error(`Unknown skill recommendations job: ${job.name}`);
    },
    { connection: parseConnectionOptions() }
  );

  worker.on('failed', (job, err) => {
    console.error(`[skill-recommendations] job ${job?.id} (${job?.name}) failed:`, err);
  });

  skillRecommendationsQueue
    .upsertJobScheduler(SCHEDULER_ID, { pattern: WEEKLY_CRON }, { name: JOB_NAME })
    .catch((err) => console.error('[skill-recommendations] failed to register weekly scheduler:', err));

  console.log('[skill-recommendations] worker started, weekly schedule registered');
}
