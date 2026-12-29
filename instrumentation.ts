// Registration Phase 8.5 — boots the BullMQ email-campaigns worker once
// when this app's Node.js server process starts (skipped on the Edge
// runtime, which `middleware.ts` uses and which can't run a persistent
// Worker). See src/server/jobs/email-campaigns-worker.ts.
// Business Directory Phase 1.2 — same reasoning, second worker for the
// review auto-approval delayed queue.
// Business Directory Phase 1.3 — third worker, the nightly review-badge
// recompute (a BullMQ repeatable job, not another delayed one-off).
// Business Directory Phase 2.3 — fourth worker, 24h/1h booking reminders.
// SEO Phase 4.2 — fifth/sixth workers: gmb-sync (update-triggered,
// no-op in every real environment right now since GOOGLE_BUSINESS_PROFILE_ENABLED
// is unset) and gmb-readback (an "optional" daily scaffold, same real
// reasoning — see src/lib/google-business-profile.ts and BLOCKERS.md).
// Profile Enhancement Phase 1.1 — seventh worker, the weekly AI profile
// suggestions recompute (no-op in every real environment right now since
// ANTHROPIC_API_KEY is unset — see src/lib/ai/profile-optimizer.ts and
// BLOCKERS.md).
// Profile Enhancement Phase 1.3 — eighth worker, the weekly skill-
// recommendation email sweep (deterministic DB correlation, not
// AI-dependent — unlike the seventh worker above, this one is fully
// live in every environment regardless of ANTHROPIC_API_KEY).
// Profile Enhancement Phase 1.5 — ninth worker, the weekly engagement/
// churn-risk recompute + re-engagement email sweep.
// Hyper-Personalization Phase 3.1 — tenth worker, the daily
// recommendations sweep (all-members recompute; the single-member,
// per-save recompute path doesn't go through this queue at all — see
// src/server/jobs/recommendations-worker.ts).
// Hyper-Personalization Phase 3.3 — eleventh worker, the daily 6am feed
// sweep (same all-members-recompute/per-save-in-process split as the
// tenth worker above — see src/server/jobs/feed-worker.ts).
// Advanced Security Phase 4, re-prompted — twelfth/thirteenth/fourteenth
// workers: verification-expiry (2:30am, marks year-old approved
// verifications expired), reference-expiry (2:45am, marks lapsed 30-day
// reference requests expired), trust-score (6:15am, the daily
// activity_bonus recompute for all members).
// Engagement Phase 5, re-prompted — fifteenth/sixteenth workers:
// notification-delivery (one-off delayed jobs for quiet-hours-deferred
// notifications, no repeat schedule of its own) and notification-digest
// (daily 6am + weekly Monday 6am digest emails).
// Advanced Business Directory Listing Page, deferred-items follow-up —
// seventeenth worker: trending-score (hourly, recomputes the real
// trailing-24h "views gained" score the 'trending' sort now uses,
// replacing the old lifetime-views proxy).
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startEmailCampaignWorker } = await import('@/server/jobs/email-campaigns-worker');
    startEmailCampaignWorker();
    const { startReviewModerationWorker } = await import('@/server/jobs/review-moderation-worker');
    startReviewModerationWorker();
    const { startReviewBadgesWorker } = await import('@/server/jobs/review-badges-worker');
    startReviewBadgesWorker();
    const { startBookingRemindersWorker } = await import('@/server/jobs/booking-reminders-worker');
    startBookingRemindersWorker();
    const { startGmbSyncWorker } = await import('@/server/jobs/gmb-sync-worker');
    startGmbSyncWorker();
    const { startGmbReadbackWorker } = await import('@/server/jobs/gmb-readback-worker');
    startGmbReadbackWorker();
    const { startProfileAiSuggestionsWorker } = await import('@/server/jobs/profile-ai-suggestions-worker');
    startProfileAiSuggestionsWorker();
    const { startSkillRecommendationsWorker } = await import('@/server/jobs/skill-recommendations-worker');
    startSkillRecommendationsWorker();
    const { startEngagementSweepWorker } = await import('@/server/jobs/engagement-sweep-worker');
    startEngagementSweepWorker();
    const { startRecommendationsWorker } = await import('@/server/jobs/recommendations-worker');
    startRecommendationsWorker();
    const { startFeedWorker } = await import('@/server/jobs/feed-worker');
    startFeedWorker();
    const { startVerificationExpiryWorker } = await import('@/server/jobs/verification-expiry-worker');
    startVerificationExpiryWorker();
    const { startReferenceExpiryWorker } = await import('@/server/jobs/reference-expiry-worker');
    startReferenceExpiryWorker();
    const { startTrustScoreWorker } = await import('@/server/jobs/trust-score-worker');
    startTrustScoreWorker();
    const { startNotificationDeliveryWorker } = await import('@/server/jobs/notification-delivery-worker');
    startNotificationDeliveryWorker();
    const { startNetworkWeeklyWorker } = await import('@/server/jobs/network-weekly-worker');
    startNetworkWeeklyWorker();
    const { startNotificationDigestWorker } = await import('@/server/jobs/notification-digest-worker');
    startNotificationDigestWorker();
    const { startTrendingScoreWorker } = await import('@/server/jobs/trending-score-worker');
    startTrendingScoreWorker();
  }
}
