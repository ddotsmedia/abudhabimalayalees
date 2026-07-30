import { eq, count, and } from 'drizzle-orm';
import { db } from '@/server/db';
import { user, members, memberSkills, emailCampaignLogs } from '@/server/db/schema';
import type { EMAIL_CAMPAIGN_TYPE_VALUES } from '@/server/db/schema/enums';
import { sendEmail } from '@/lib/email';
import { computeCompletenessScore } from '@/lib/profile-completeness';
import { appUrl, unsubscribeFooter } from '@/lib/email-footer';
import { emailCampaignQueue } from '@/server/jobs/queue';
import { getSetting } from '@/lib/settings';

// Admin Panel Upgrade — resolves an admin-editable override for one of
// this file's own hardcoded email templates (/admin/settings' "Email
// Templates" section), falling back to the literal hardcoded
// subject/html when no override exists. `{{name}}`/`{{url}}`/`{{score}}`
// are the only placeholders substituted — deliberately simple
// string-replace, not a real template engine, since these two emails
// are the only consumers.
function applyPlaceholders(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), template);
}

async function resolveTemplate(key: string, fallbackSubject: string, fallbackHtml: string, vars: Record<string, string>): Promise<{ subject: string; html: string }> {
  const [subjectOverride, bodyOverride] = await Promise.all([getSetting(`email_template:${key}_subject`), getSetting(`email_template:${key}_body`)]);
  return {
    subject: applyPlaceholders(subjectOverride ?? fallbackSubject, vars),
    html: applyPlaceholders(bodyOverride ?? fallbackHtml, vars),
  };
}

const WELCOME_DELAY_MS = 1000;
const REMINDER_DELAY_MS = 3 * 24 * 60 * 60 * 1000;
const REMINDER_THRESHOLD = 50;

// Registration Phase 8.5 task 2 — called unconditionally from
// src/lib/auth.ts's existing `databaseHooks.user.create.after` hook for
// every new signup. Both jobs are enqueued together at signup time
// (rather than the reminder being scheduled by a separate cron sweep)
// since "3 days after signup" is naturally a per-user delay, not a batch
// condition — BullMQ's own delayed-job support covers it directly.
// Stable per-user job IDs make a duplicate call a no-op (BullMQ ignores
// an `add` with a jobId already present in the queue) rather than a
// double-send. Hit a real bug writing this: BullMQ rejects a custom
// jobId containing `:` outright ("Custom Id cannot contain :", confirmed
// live — a real signup 500'd on it), so the separator is `-`, not the
// `:` used elsewhere in this app for Redis rate-limit keys (a different
// system with no such restriction).
export async function enqueueSignupCampaigns(userId: string): Promise<void> {
  await emailCampaignQueue.add('welcome', { userId }, { jobId: `welcome-${userId}`, delay: WELCOME_DELAY_MS });
  await emailCampaignQueue.add('profile_incomplete', { userId }, { jobId: `reminder-${userId}`, delay: REMINDER_DELAY_MS });
}

async function getUserRow(userId: string) {
  const [row] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
  return row ?? null;
}

async function logSend(userId: string, campaignType: (typeof EMAIL_CAMPAIGN_TYPE_VALUES)[number]) {
  await db.insert(emailCampaignLogs).values({ userId, campaignType });
}

export async function sendWelcomeEmail(userId: string): Promise<{ sent: boolean }> {
  const u = await getUserRow(userId);
  if (!u || !u.emailNotifications) return { sent: false };

  const completeProfileUrl = `${appUrl()}/complete-profile`;
  const { subject, html } = await resolveTemplate(
    'welcome',
    `Welcome to Abu Dhabi Malayalees, ${u.name}!`,
    `<p>Hi {{name}},</p><p>Welcome to the Abu Dhabi Malayalees community! Let's get your profile set up so other members can find and connect with you.</p><p><a href="{{url}}">Complete your profile &rarr;</a></p>`,
    { name: u.name, url: completeProfileUrl }
  );
  await sendEmail({ to: u.email, subject, html: `${html}${unsubscribeFooter(userId)}` });
  await logSend(userId, 'welcome');
  return { sent: true };
}

// Registration Phase 8.5 task 1 — the live score, not the stored
// `members.profileCompletenessScore` column, for the same reason
// Phase 7.1's `profile.getCompletionProgress` recomputes it live: that
// column is documented (Phase 2.1) to go stale between saves, which
// would make "3 days after signup if profile < 50%" check a stale
// number instead of the member's real current completeness.
async function getLiveMemberScore(userId: string): Promise<number> {
  const [memberRow] = await db.select().from(members).where(eq(members.userId, userId)).limit(1);
  if (!memberRow) return 0;

  const [skillsRow] = await db.select({ total: count() }).from(memberSkills).where(eq(memberSkills.memberId, memberRow.id));

  return computeCompletenessScore({
    photo: memberRow.photo,
    uaeArea: memberRow.uaeArea,
    careerLevel: memberRow.careerLevel,
    professionalSummary: memberRow.professionalSummary,
    interestsAreas: memberRow.interestsAreas,
    skillsCount: skillsRow?.total ?? 0,
  });
}

export async function sendIncompleteProfileReminder(userId: string): Promise<{ sent: boolean; score: number }> {
  const u = await getUserRow(userId);
  if (!u || !u.emailNotifications) return { sent: false, score: -1 };

  const score = await getLiveMemberScore(userId);
  if (score >= REMINDER_THRESHOLD) return { sent: false, score };

  const completeProfileUrl = `${appUrl()}/complete-profile`;
  const { subject, html } = await resolveTemplate(
    'profile_incomplete',
    `Your profile is ${score}% complete — finish it to get discovered`,
    `<p>Hi {{name}},</p><p>Your Abu Dhabi Malayalees profile is only {{score}}% complete. Members with a complete profile get discovered more often in the directory.</p><p><a href="{{url}}">Finish your profile &rarr;</a></p>`,
    { name: u.name, url: completeProfileUrl, score: String(score) }
  );
  await sendEmail({ to: u.email, subject, html: `${html}${unsubscribeFooter(userId)}` });
  await logSend(userId, 'profile_incomplete');
  return { sent: true, score };
}

const MILESTONE_CAMPAIGN_TYPE = {
  50: 'profile_strength_50',
  75: 'profile_strength_75',
  90: 'profile_strength_90',
} as const;

// Profile Enhancement Phase 1.4 task 5 — sent inline from
// profile.calculateStrength the moment a crossing is detected (see
// calculateAndLogProfileStrength in src/lib/profile-strength.ts), not a
// scheduled sweep: a milestone crossing is a discrete per-member event,
// not a batch condition, same reasoning Phase 8.5 gave for enqueueing
// its own welcome/reminder jobs at signup time rather than a cron scan.
// `emailCampaignLogs` is the real idempotency guard here (one row per
// milestone type, ever) — calculateAndLogProfileStrength's own
// crossing detection decides WHEN to attempt a send, this check decides
// whether one has already gone out, so a re-triggered call (e.g. a
// member's score briefly dipping and re-crossing) can't double-send.
export async function sendProfileStrengthMilestoneEmail(userId: string, milestone: 50 | 75 | 90, score: number): Promise<{ sent: boolean }> {
  const u = await getUserRow(userId);
  if (!u || !u.emailNotifications) return { sent: false };

  const campaignType = MILESTONE_CAMPAIGN_TYPE[milestone];
  const [alreadySent] = await db.select({ id: emailCampaignLogs.id }).from(emailCampaignLogs).where(and(eq(emailCampaignLogs.userId, userId), eq(emailCampaignLogs.campaignType, campaignType))).limit(1);
  if (alreadySent) return { sent: false };

  const profileUrl = `${appUrl()}/profile`;
  await sendEmail({
    to: u.email,
    subject: `Your profile is ${milestone}% complete!`,
    html: `<p>Hi ${u.name},</p><p>Nice work — your Abu Dhabi Malayalees profile just reached ${score}% strength. A more complete profile gets discovered more often by other members and businesses.</p><p><a href="${profileUrl}">Keep going &rarr;</a></p>${unsubscribeFooter(userId)}`,
  });
  await logSend(userId, campaignType);
  return { sent: true };
}
