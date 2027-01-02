import { createHash } from 'node:crypto';
import { lt, sql } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/get-client-ip';
import { countedPath, visitSource } from '@/lib/visits';
import { db } from '@/server/db';
import { pageViews, visitorDays } from '@/server/db/schema';

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget/i;
const done = () => new Response(null, { status: 204 });
let cleaned = '';

// Counts one page view. Nothing that identifies a person is stored, and failures are ignored.
export async function POST(req: Request) {
  const agent = req.headers.get('user-agent') ?? '';
  const body = (await req.json().catch(() => null)) as { path?: unknown; referrer?: unknown } | null;
  const path = typeof body?.path === 'string' ? countedPath(body.path) : null;
  if (!path || !agent || BOT.test(agent)) return done();
  try {
    const ip = getClientIp(req.headers);
    if (!(await checkRateLimit(`beacon:visit:${ip}`, 300, 60 * 60)).allowed) return done();
    // The admin team's own clicks are not visitors.
    if (req.headers.get('cookie')?.includes('session_token') && (await auth.api.getSession({ headers: req.headers }))?.user.role === 'admin') return done();
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date());
    const source = visitSource(typeof body?.referrer === 'string' ? body.referrer.slice(0, 300) : '', req.headers.get('host') ?? '');
    const code = createHash('sha256').update(`${process.env.BETTER_AUTH_SECRET}|${day}|${ip}|${agent}`).digest('hex').slice(0, 32);
    await db.insert(pageViews).values({ day, path, source, views: 1 }).onConflictDoUpdate({ target: [pageViews.day, pageViews.path, pageViews.source], set: { views: sql`${pageViews.views} + 1` } });
    await db.insert(visitorDays).values({ day, code }).onConflictDoNothing();
    if (cleaned !== day) {
      cleaned = day;
      await db.delete(visitorDays).where(lt(visitorDays.day, sql`current_date - 90`));
    }
  } catch (err) {
    console.error('[visit] could not count:', err);
  }
  return done();
}
