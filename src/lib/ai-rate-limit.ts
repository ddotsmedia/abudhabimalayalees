import { TRPCError } from '@trpc/server';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Every AI-backed procedure (paid Anthropic calls) goes through this, so a
// scripted client can't run up the API bill. Public procedures key on the
// caller IP, protected ones on the user id. Default: 20 calls per hour.
const AI_LIMIT = 20;
const AI_WINDOW_SECONDS = 60 * 60;

export async function enforceAiRateLimit(scope: string, key: string): Promise<void> {
  const result = await checkRateLimit(`ai:${scope}:${key}`, AI_LIMIT, AI_WINDOW_SECONDS);
  if (!result.allowed) {
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: `Too many AI requests. Please try again in about ${formatRetryAfter(result.retryAfterSeconds)}.`,
    });
  }
}
