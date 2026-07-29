import { and, eq, gte, isNull } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, user, notificationPreferences, notifications } from '@/server/db/schema';
import { sendEmail } from '@/lib/email';

function renderDigestHtml(memberName: string, windowLabel: string, items: { title: string; content: string | null; createdAt: Date }[]): string {
  const rows = items
    .map((n) => `<li><strong>${n.title}</strong>${n.content ? ` — ${n.content}` : ''} <span style="color:#8a8a8a;font-size:12px">(${new Date(n.createdAt).toLocaleString()})</span></li>`)
    .join('');
  return `<p>Hi ${memberName}, here's what you missed ${windowLabel} on Abu Dhabi Malayalees:</p><ul>${rows}</ul>`;
}

// Engagement Phase 5, re-prompted — shared by both the daily and weekly
// digest sweeps (same "one function, two schedules" reasoning this
// codebase already uses elsewhere) — only the eligibility column and
// lookback window differ between them.
export async function sendDigestSweep(db: typeof Db, opts: { digestField: 'dailyDigest' | 'weeklyDigest'; lookbackMs: number; windowLabel: string }): Promise<{ sent: number }> {
  const since = new Date(Date.now() - opts.lookbackMs);

  const eligible = await db
    .select({ memberId: notificationPreferences.memberId })
    .from(notificationPreferences)
    .where(eq(notificationPreferences[opts.digestField], true));

  let sent = 0;
  for (const { memberId } of eligible) {
    const items = await db
      .select({ title: notifications.title, content: notifications.content, createdAt: notifications.createdAt })
      .from(notifications)
      .where(and(eq(notifications.memberId, memberId), eq(notifications.read, false), isNull(notifications.deletedAt), gte(notifications.createdAt, since)));
    if (items.length === 0) continue;

    const [member] = await db.select({ name: members.name, userId: members.userId }).from(members).where(eq(members.id, memberId)).limit(1);
    if (!member?.userId) continue;
    const [owner] = await db.select({ email: user.email }).from(user).where(eq(user.id, member.userId)).limit(1);
    if (!owner?.email) continue;

    await sendEmail({
      to: owner.email,
      subject: opts.digestField === 'dailyDigest' ? 'Your daily digest' : 'Your weekly digest',
      html: renderDigestHtml(member.name, opts.windowLabel, items),
    });
    sent++;
  }

  return { sent };
}
