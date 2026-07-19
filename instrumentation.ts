// Registration Phase 8.5 — boots the BullMQ email-campaigns worker once
// when this app's Node.js server process starts (skipped on the Edge
// runtime, which `middleware.ts` uses and which can't run a persistent
// Worker). See src/server/jobs/email-campaigns-worker.ts.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startEmailCampaignWorker } = await import('@/server/jobs/email-campaigns-worker');
    startEmailCampaignWorker();
  }
}
