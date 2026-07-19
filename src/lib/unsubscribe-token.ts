import { createHmac, timingSafeEqual } from 'node:crypto';

// Registration Phase 8.5 task 4 — a stateless signed token rather than a
// stored one-time-use row: an unsubscribe link only needs to prove "this
// really is user X's link," not track single-use, and this app already
// has one real secret (BETTER_AUTH_SECRET) it reuses for exactly this
// kind of "sign a value, verify it later" job elsewhere (Better Auth's
// own session/verification tokens). No new table, no migration.
function secret(): string {
  const value = process.env.BETTER_AUTH_SECRET;
  if (!value) throw new Error('BETTER_AUTH_SECRET is not set');
  return value;
}

export function signUnsubscribeToken(userId: string): string {
  const signature = createHmac('sha256', secret()).update(userId).digest('base64url');
  return `${Buffer.from(userId, 'utf8').toString('base64url')}.${signature}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  const [encodedUserId, signature] = token.split('.');
  if (!encodedUserId || !signature) return null;

  let userId: string;
  try {
    userId = Buffer.from(encodedUserId, 'base64url').toString('utf8');
  } catch {
    return null;
  }

  const expected = createHmac('sha256', secret()).update(userId).digest('base64url');
  const provided = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (provided.length !== wanted.length || !timingSafeEqual(provided, wanted)) return null;

  return userId;
}
