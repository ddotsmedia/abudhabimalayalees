import { and, desc, eq, isNotNull } from 'drizzle-orm';
import { db } from '@/server/db';
import { members, user, emailCampaignLogs } from '@/server/db/schema';
import { computeAndPersistEngagementMetrics } from '@/lib/engagement-metrics';
import { sendEmail } from '@/lib/email';
import { appUrl, unsubscribeFooter } from '@/lib/email-footer';

// Profile Enhancement Phase 1.5 task 5 — "targeted email to medium/high
// churn risk." A real recurring cooldown, not Phase 1.4's own
// once-ever milestone-email idempotency: churn risk is an ongoing
// STATE (a member can stay at-risk for months), not a one-time crossing
// event, so re-notifying periodically is the correct behavior — capped
// to once per COOLDOWN_DAYS via the most recent
// 'reengagement_churn_risk' log row's own timestamp, not a plain
// existence check.
const COOLDOWN_DAYS = 30;

async function wasRecentlyNotified(userId: string): Promise<boolean> {
  const [lastLog] = await db
    .select({ sentAt: emailCampaignLogs.sentAt })
    .from(emailCampaignLogs)
    .where(and(eq(emailCampaignLogs.userId, userId), eq(emailCampaignLogs.campaignType, 'reengagement_churn_risk')))
    .orderBy(desc(emailCampaignLogs.sentAt))
    .limit(1);
  if (!lastLog) return false;
  return Date.now() - lastLog.sentAt.getTime() < COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
}

async function sendReengagementEmail(userId: string, name: string, email: string): Promise<void> {
  await sendEmail({
    to: email,
    subject: "We've missed you! Check out these opportunities",
    html: `<p>Hi ${name},</p><p>It's been a while — here's what you might have missed on Abu Dhabi Malayalees:</p><ul><li><a href="${appUrl()}/jobs">New job postings</a></li><li><a href="${appUrl()}/classifieds">Fresh classifieds listings</a></li><li><a href="${appUrl()}/directory">Members in the community directory</a></li></ul><p><a href="${appUrl()}/profile">Update your profile &rarr;</a></p>${unsubscribeFooter(userId)}`,
  });
  await db.insert(emailCampaignLogs).values({ userId, campaignType: 'reengagement_churn_risk' });
}

// Only real (non-CSV-imported) members are processed — same "no one who
// could ever receive this" reasoning every prior weekly sweep in this
// app (Phase 1.1/1.3) already established for `userId: null` rows.
export async function runEngagementSweep(): Promise<{ membersProcessed: number; emailed: number; skipped: number }> {
  const rows = await db
    .select({ memberId: members.id, userId: members.userId, name: user.name, email: user.email, emailNotifications: user.emailNotifications })
    .from(members)
    .innerJoin(user, eq(user.id, members.userId))
    .where(isNotNull(members.userId));

  let emailed = 0;
  let skipped = 0;

  for (const row of rows) {
    if (!row.userId) {
      skipped++;
      continue;
    }
    try {
      const result = await computeAndPersistEngagementMetrics(db, row.memberId);
      if (!result || result.churnRisk === 'low') {
        skipped++;
        continue;
      }
      if (!row.emailNotifications) {
        skipped++;
        continue;
      }
      if (await wasRecentlyNotified(row.userId)) {
        skipped++;
        continue;
      }

      await sendReengagementEmail(row.userId, row.name, row.email);
      emailed++;
    } catch (err) {
      console.error(`[engagement-sweep] failed for member ${row.memberId}:`, err);
      skipped++;
    }
  }

  return { membersProcessed: rows.length, emailed, skipped };
}
