import { and, count, eq, gt, inArray, ne, notInArray } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { networkConnections as c, networkProfiles as p, user } from '@/server/db/schema';
import { blockedWith } from '@/lib/network';
import { sendEmail } from '@/lib/email';

/** Monday mail to members who ticked it. Counts only, no names, and nothing is sent when there is no news. */
export async function sendNetworkWeekly(db: typeof Db): Promise<{ sent: number }> {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const readers = await db
    .select({ userId: p.userId, industry: p.industry, email: user.email })
    .from(p)
    .innerJoin(user, eq(user.id, p.userId))
    .where(and(eq(p.weeklyEmail, true), eq(p.status, 'approved'), eq(p.visible, true)));
  let sent = 0;
  for (const r of readers) {
    const hidden = await blockedWith(r.userId);
    const [[fresh], [waiting]] = await Promise.all([
      db.select({ n: count() }).from(p).where(and(eq(p.status, 'approved'), eq(p.visible, true), eq(p.industry, r.industry), ne(p.userId, r.userId), gt(p.approvedAt, since), hidden.length ? notInArray(p.userId, hidden) : undefined)),
      // Only requests from members who are still shown, as the page lists them.
      db.select({ n: count() }).from(c).where(and(eq(c.toUserId, r.userId), eq(c.status, 'pending'), inArray(c.fromUserId, db.select({ id: p.userId }).from(p).where(and(eq(p.status, 'approved'), eq(p.visible, true)))))),
    ]);
    if (!fresh?.n && !waiting?.n) continue;
    const lines = [
      fresh?.n ? `<li>${fresh.n} new or updated ${fresh.n === 1 ? 'member' : 'members'} in your line of work</li>` : '',
      waiting?.n ? `<li>${waiting.n} connect ${waiting.n === 1 ? 'request is' : 'requests are'} waiting for you</li>` : '',
    ].join('');
    try {
      await sendEmail({ to: r.email, subject: 'Your week on the Professional Network', html: `<p>This week on the Abudhabi Malayalees Professional Network:</p><ul>${lines}</ul><p><a href="https://abudhabimalayalees.com/network">Open the network</a></p><p>To stop these emails, untick the weekly email box in <a href="https://abudhabimalayalees.com/network/profile">My profile</a>.</p>` });
      sent++;
    } catch (err) {
      console.error('Network weekly email failed:', err instanceof Error ? err.message : 'unknown error');
    }
  }
  return { sent };
}
