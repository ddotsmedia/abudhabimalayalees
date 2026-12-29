import { Queue, type ConnectionOptions } from 'bullmq';

// Registration Phase 8.5 — first real use of the `bullmq` dependency this
// app has carried since the Phase 0 scaffold ("Redis + BullMQ, wired for
// future notification jobs, nothing queued yet" — CLAUDE.md). This phase
// is that future use case.
//
// BullMQ requires its own connection with `maxRetriesPerRequest: null`
// (a hard requirement for its blocking commands — it throws at
// construction time otherwise); `src/lib/redis.ts`'s shared client
// doesn't set that (it's tuned for the rate-limiter's short-lived
// EVAL/TTL calls instead). Passing a *plain options object* here rather
// than a real `ioredis` `Redis` instance is also load-bearing, not just
// a style choice — bullmq pins its own internal `ioredis@5.10.1`
// (confirmed in its own package.json), one patch behind this app's
// top-level `ioredis@^5.11.1`; the two `Redis` classes are structurally
// incompatible in `tsc`'s eyes (a protected-property mismatch on
// `AbstractConnector`), so handing bullmq an instance built from this
// app's own `ioredis` fails to typecheck. Letting bullmq construct its
// own client from plain connection options sidesteps the version clash
// entirely. See BLOCKERS.md.
export function parseConnectionOptions(): ConnectionOptions {
  const url = process.env.REDIS_URL;
  if (!url) throw new Error('REDIS_URL is not set');
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    password: parsed.password || undefined,
    maxRetriesPerRequest: null,
  };
}

export const EMAIL_CAMPAIGNS_QUEUE = 'email-campaigns';

export const emailCampaignQueue = new Queue(EMAIL_CAMPAIGNS_QUEUE, { connection: parseConnectionOptions() });

// Business Directory Phase 1.2 task 5 — "auto-approved after 2h" needs a
// real delayed job, not a cron sweep (this app has no scheduling infra
// beyond BullMQ itself, first introduced in Registration Phase 8.5). A
// separate queue from `email-campaigns` since this is a distinct concern
// with its own worker/failure semantics, not another email send.
export const REVIEW_MODERATION_QUEUE = 'review-moderation';

export const reviewModerationQueue = new Queue(REVIEW_MODERATION_QUEUE, { connection: parseConnectionOptions() });

// Business Directory Phase 1.3 task 2 — "compute nightly." First real
// use of BullMQ's repeatable-job scheduler (`upsertJobScheduler`) in
// this app; every prior BullMQ use (Registration Phase 8.5, Business
// Directory Phase 1.2) was a one-off delayed job, not a recurring cron.
export const REVIEW_BADGES_QUEUE = 'review-badges';

export const reviewBadgesQueue = new Queue(REVIEW_BADGES_QUEUE, { connection: parseConnectionOptions() });

// Business Directory Phase 2.3 task 2 — "reminderBooking: send 24h/1h
// before." Two delayed jobs per booking (own queue, not
// `review-moderation`'s — a different domain/failure surface), with
// deterministic per-booking, per-milestone job ids so
// `cancelBookingReminders` can remove a specific still-pending reminder
// by id when a booking is cancelled before it fires.
export const BOOKING_REMINDERS_QUEUE = 'booking-reminders';

export const bookingRemindersQueue = new Queue(BOOKING_REMINDERS_QUEUE, { connection: parseConnectionOptions() });

// SEO Phase 4.2 task 3 — "on business-profile-update, enqueue a real
// sync job." Own queue (not `review-badges`'s or any other existing
// one) since this is its own domain/failure surface, same "one queue
// per real feature" convention every queue above already follows. The
// job itself (see gmb-sync-worker.ts) short-circuits to a no-op given
// this app's real `not_connected`/GOOGLE_BUSINESS_PROFILE_ENABLED=false
// state in every environment right now (see src/lib/
// google-business-profile.ts's own reconciliation) — but the
// enqueue/trigger logic in updateMyBusiness is real and independently
// testable without Google ever being reachable.
export const GMB_SYNC_QUEUE = 'gmb-sync';

export const gmbSyncQueue = new Queue(GMB_SYNC_QUEUE, { connection: parseConnectionOptions() });

// SEO Phase 4.2 task 4 ("optional") — the daily GMB reviews/Q&A
// read-back scaffold's own queue, same "own queue per domain" reasoning
// as GMB_SYNC_QUEUE right above (a recurring read-back job is a
// different concern/failure surface from an update-triggered sync
// push, even though both are GMB-related). Kept minimal/scaffold-only
// per this task's own explicit "optional" framing — see
// gmb-read-back-worker.ts.
export const GMB_READBACK_QUEUE = 'gmb-readback';

export const gmbReadbackQueue = new Queue(GMB_READBACK_QUEUE, { connection: parseConnectionOptions() });

// Profile Enhancement Phase 1.1 task 5 — "regenerate suggestions weekly."
// Own queue/repeatable scheduler, same shape as REVIEW_BADGES_QUEUE
// (Business Directory Phase 1.3, the first recurring-cron precedent in
// this app) — a distinct domain/failure surface from every other queue
// above, and its own live Claude Haiku spend shouldn't share a failure
// mode with, say, email sends.
export const PROFILE_AI_SUGGESTIONS_QUEUE = 'profile-ai-suggestions';

export const profileAiSuggestionsQueue = new Queue(PROFILE_AI_SUGGESTIONS_QUEUE, { connection: parseConnectionOptions() });

// Profile Enhancement Phase 1.3 task 5 — "weekly email... 3 new skills
// trending in your industry." Own queue, same "distinct domain/failure
// surface" reasoning as PROFILE_AI_SUGGESTIONS_QUEUE right above — a
// deterministic DB query + email send shouldn't share a failure mode
// with that queue's own live Claude Haiku calls, even though both are
// weekly member sweeps.
export const SKILL_RECOMMENDATIONS_QUEUE = 'skill-recommendations';

export const skillRecommendationsQueue = new Queue(SKILL_RECOMMENDATIONS_QUEUE, { connection: parseConnectionOptions() });

// Profile Enhancement Phase 1.5 task 5 — weekly engagement/churn-risk
// recompute + re-engagement email sweep. Own queue, same "distinct
// domain/failure surface" reasoning as every other weekly-sweep queue
// above.
export const ENGAGEMENT_SWEEP_QUEUE = 'engagement-sweep';

export const engagementSweepQueue = new Queue(ENGAGEMENT_SWEEP_QUEUE, { connection: parseConnectionOptions() });

// Hyper-Personalization Phase 3.1 task 4 — "run on profile update AND
// daily cron." Own queue, same "distinct domain/failure surface"
// reasoning as every other queue above — the daily all-members sweep
// shouldn't share a failure mode with, say, email sends, even though
// both are scheduled recomputes. The profile-update half of task 4 is a
// direct in-process call (`generateRecommendationsForMember`, see
// members.ts/profile.ts), not routed through this queue — no BullMQ
// hop is needed for a single member's own save to recompute their own
// recommendations, only the cross-member daily sweep benefits from a
// background job.
export const RECOMMENDATIONS_QUEUE = 'recommendations';

export const recommendationsQueue = new Queue(RECOMMENDATIONS_QUEUE, { connection: parseConnectionOptions() });

// Hyper-Personalization Phase 3.3 task 4 — "regenerate feeds daily at
// 6am, and on-demand when profile updates." Own queue, same "distinct
// domain/failure surface" reasoning as every other queue above — a
// separate feature/scoring engine from RECOMMENDATIONS_QUEUE even
// though both are member-personalization sweeps. Same split as that
// queue too: the profile-update half of task 4 is a direct in-process
// call (`generateFeedForMember`, see members.ts), not routed through
// this queue — only the cross-member daily sweep needs a background job.
export const FEED_QUEUE = 'feed';

export const feedQueue = new Queue(FEED_QUEUE, { connection: parseConnectionOptions() });

// Advanced Security Phase 4, re-prompted — Feature 1's "verification
// expires after 1 year" daily sweep. Own queue, same "distinct domain/
// failure surface" reasoning as every other queue above.
export const VERIFICATION_EXPIRY_QUEUE = 'verification-expiry';

export const verificationExpiryQueue = new Queue(VERIFICATION_EXPIRY_QUEUE, { connection: parseConnectionOptions() });

// Advanced Security Phase 4, re-prompted — Feature 3's 30-day reference-
// request-window daily sweep. Own queue, same reasoning.
export const REFERENCE_EXPIRY_QUEUE = 'reference-expiry';

export const referenceExpiryQueue = new Queue(REFERENCE_EXPIRY_QUEUE, { connection: parseConnectionOptions() });

// Advanced Security Phase 4, re-prompted — Feature 4's "daily cron 6am
// (recalc activity_bonus for all members)." Own queue, same reasoning —
// the other 4 trust-score bonuses are recomputed live on every read/
// trigger call site (verification approval, reference submit, skill
// add/remove, profile update), so this sweep exists specifically to
// refresh the one bonus (activity) that decays purely with the passage
// of time and would otherwise go stale for an inactive member with no
// other trigger firing.
export const TRUST_SCORE_QUEUE = 'trust-score';

export const trustScoreQueue = new Queue(TRUST_SCORE_QUEUE, { connection: parseConnectionOptions() });

// Engagement Phase 5, re-prompted — Feature 4's own quiet-hours
// deferral. Task's own literal plan is a `respect-quiet-hours: every 5
// min` polling sweep, but a per-notification delayed job (BullMQ's own
// native mechanism, already this app's established tool for "fire once
// at a precise future time" — see booking-reminders-worker.ts) delivers
// the exact same "queued during quiet hours, sent right at the end of
// the window" behavior with no polling latency and no extra recurring
// job; a 5-minute sweep would also just rediscover jobs this queue
// already knows about. See BLOCKERS.md.
export const NOTIFICATION_DELIVERY_QUEUE = 'notification-delivery';

export const notificationDeliveryQueue = new Queue(NOTIFICATION_DELIVERY_QUEUE, { connection: parseConnectionOptions() });

// Engagement Phase 5, re-prompted — Feature 4's daily/weekly digest
// emails. One queue for both repeatable schedules (not two) — they're
// the same domain/failure surface (a digest email), just a different
// cadence and lookback window.
export const NOTIFICATION_DIGEST_QUEUE = 'notification-digest';

export const notificationDigestQueue = new Queue(NOTIFICATION_DIGEST_QUEUE, { connection: parseConnectionOptions() });

// Advanced Business Directory Listing Page, deferred-items follow-up —
// the hourly trending-score recompute (src/lib/trending-score.ts). Own
// queue, same "distinct domain/failure surface" reasoning as every
// other recurring-sweep queue above; this is the first *hourly* (not
// nightly/weekly) repeatable schedule in this app.
export const TRENDING_SCORE_QUEUE = 'trending-score';

export const trendingScoreQueue = new Queue(TRENDING_SCORE_QUEUE, { connection: parseConnectionOptions() });

export const NETWORK_WEEKLY_QUEUE = 'network-weekly';

export const networkWeeklyQueue = new Queue(NETWORK_WEEKLY_QUEUE, { connection: parseConnectionOptions() });
