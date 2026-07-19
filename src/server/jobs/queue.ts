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
