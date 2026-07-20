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
