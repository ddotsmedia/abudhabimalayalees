import { redis } from '@/lib/redis';

// Atomic fixed-window counter: INCR then (only on the first hit in the
// window) EXPIRE, as a single Lua script so a crash between the two
// commands can't leave a key with no TTL. Simpler than a sliding-window
// log and precise enough for a low-frequency form like LLH registration
// — see BLOCKERS.md for why a fixed window was chosen over sliding.
const INCR_WITH_EXPIRE = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return current
`;

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

export async function checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const count = (await redis.eval(INCR_WITH_EXPIRE, 1, key, windowSeconds)) as number;
  if (count <= limit) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const ttl = await redis.ttl(key);
  return { allowed: false, retryAfterSeconds: ttl > 0 ? ttl : windowSeconds };
}

export function formatRetryAfter(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  if (minutes <= 1) return 'a minute';
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? 'an hour' : `${hours} hours`;
}
