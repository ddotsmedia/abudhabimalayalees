import { redis } from '@/lib/redis';
import { getSetting } from '@/lib/settings';

// Atomic fixed-window counter: INCRBY then (only on the first hit in the
// window) EXPIRE, as a single Lua script so a crash between the two
// commands can't leave a key with no TTL. Simpler than a sliding-window
// log and precise enough for a low-frequency form like LLH registration
// — see BLOCKERS.md for why a fixed window was chosen over sliding.
// INCRBY (not INCR) so a single call can account for a whole batch at
// once (Classifieds Phase 6 bulk upload: one request creates up to 10
// rows against a 50/day budget) — INCRBY with amount=1 is identical to
// INCR for every pre-existing single-unit caller, so this is additive,
// not a behavior change. See BLOCKERS.md.
const INCRBY_WITH_EXPIRE = `
local current = redis.call('INCRBY', KEYS[1], ARGV[2])
if current == tonumber(ARGV[2]) then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return current
`;

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

export async function checkRateLimit(key: string, limit: number, windowSeconds: number, amount = 1): Promise<RateLimitResult> {
  const count = (await redis.eval(INCRBY_WITH_EXPIRE, 1, key, windowSeconds, amount)) as number;
  if (count <= limit) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const ttl = await redis.ttl(key);
  return { allowed: false, retryAfterSeconds: ttl > 0 ? ttl : windowSeconds };
}

// Admin Panel Upgrade — a curated subset of this app's 24 checkRateLimit
// call sites made admin-configurable via /admin/settings (`name` is the
// settings key suffix, e.g. "register" -> rate_limit:register). Every
// other call site stays hardcoded — retrofitting all 24 was materially
// more scope than this task's "genuinely missing pieces" framing
// covers, and most of them (per-IP geo/OCR/upload limits) are abuse
// guards an admin has no real reason to tune. Falls back to the
// caller's own hardcoded default whenever no override exists or the
// stored override fails to parse.
export async function checkConfigurableRateLimit(name: string, key: string, fallbackLimit: number, fallbackWindowSeconds: number): Promise<RateLimitResult> {
  let limit = fallbackLimit;
  let windowSeconds = fallbackWindowSeconds;

  const override = await getSetting(`rate_limit:${name}`);
  if (override) {
    try {
      const parsed = JSON.parse(override) as { limit?: number; windowSeconds?: number };
      if (typeof parsed.limit === 'number' && parsed.limit > 0) limit = parsed.limit;
      if (typeof parsed.windowSeconds === 'number' && parsed.windowSeconds > 0) windowSeconds = parsed.windowSeconds;
    } catch {
      // Malformed override — ignore and use the hardcoded fallback.
    }
  }

  return checkRateLimit(key, limit, windowSeconds);
}

export function formatRetryAfter(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  if (minutes <= 1) return 'a minute';
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? 'an hour' : `${hours} hours`;
}
