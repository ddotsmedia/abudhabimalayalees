import { eq, isNotNull } from 'drizzle-orm';
import { db } from '@/server/db';
import { members, user, emailCampaignLogs } from '@/server/db/schema';
import { sendEmail } from '@/lib/email';
import { appUrl, unsubscribeFooter } from '@/lib/email-footer';
import { computeSkillRecommendations } from '@/lib/skill-recommendations';

// Profile Enhancement Phase 1.3 task 5 — "weekly email: 3 new skills
// trending in your industry." Sends the member's current top 3 live
// recommendations (see skill-recommendations-worker.ts for the weekly
// schedule) rather than diffing against a stored history of what was
// emailed last week — no such history table exists, and the natural
// "new" mechanism here is that a skill drops out of future runs the
// moment the member adds it (computeSkillRecommendations already
// excludes held skills), same posture as Phase 1.1's own weekly
// recompute having no dedupe-against-last-run logic either. See
// BLOCKERS.md.
const TOP_N_FOR_EMAIL = 3;

async function logSend(userId: string): Promise<void> {
  await db.insert(emailCampaignLogs).values({ userId, campaignType: 'skill_recommendations' });
}

// Only members with a real `userId` are processed — same "no one who
// could ever see or act on this" reasoning Phase 1.1's own weekly sweep
// already established for CSV-imported, admin-curated rows.
export async function sendSkillRecommendationEmails(): Promise<{ membersProcessed: number; sent: number; skipped: number }> {
  const rows = await db
    .select({
      memberId: members.id,
      userId: members.userId,
      name: user.name,
      email: user.email,
      emailNotifications: user.emailNotifications,
    })
    .from(members)
    .innerJoin(user, eq(user.id, members.userId))
    .where(isNotNull(members.userId));

  let sent = 0;
  let skipped = 0;

  for (const row of rows) {
    if (!row.userId) {
      skipped++;
      continue;
    }
    try {
      if (!row.emailNotifications) {
        skipped++;
        continue;
      }

      const recommendations = await computeSkillRecommendations(db, row.memberId);
      const top = recommendations.slice(0, TOP_N_FOR_EMAIL);
      if (top.length === 0) {
        skipped++;
        continue;
      }

      const itemsHtml = top.map((r) => `<li><strong>${r.name}</strong> — ${r.reason}</li>`).join('');
      const label = top.length === 1 ? '1 new skill' : `${top.length} new skills`;

      await sendEmail({
        to: row.email,
        subject: `${label} trending in your industry`,
        html: `<p>Hi ${row.name},</p><p>Based on your profile and what similar members and employers are looking for, here ${
          top.length === 1 ? 'is a skill' : 'are some skills'
        } worth adding to your profile:</p><ul>${itemsHtml}</ul><p><a href="${appUrl()}/complete-profile">Add to your profile &rarr;</a></p>${unsubscribeFooter(row.userId)}`,
      });
      await logSend(row.userId);
      sent++;
    } catch (err) {
      console.error(`[skill-recommendations] failed for member ${row.memberId}:`, err);
      skipped++;
    }
  }

  return { membersProcessed: rows.length, sent, skipped };
}
