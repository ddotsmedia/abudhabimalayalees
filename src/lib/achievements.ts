import { count, eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, achievementMilestones, conversations, jobApplicationClicks, skillEndorsements } from '@/server/db/schema';
import type { ACHIEVEMENT_TYPE_VALUES } from '@/server/db/schema/enums';
import { sendNotification } from '@/lib/notifications';

export type AchievementType = (typeof ACHIEVEMENT_TYPE_VALUES)[number];

// Task's own literal 12-type list, each with a title/description/emoji
// icon — the task's own worked example set ("🎉 🏆 ⭐ 🎓 🚀 💪").
const ACHIEVEMENT_DEFINITIONS: Record<AchievementType, { title: string; description: string; icon: string }> = {
  profile_complete: { title: 'Profile Complete', description: 'You completed your professional profile.', icon: '🎉' },
  first_job_application: { title: 'First Job Application', description: "You applied to your first job on Abu Dhabi Malayalees.", icon: '🚀' },
  first_endorsement: { title: 'First Endorsement', description: 'Another member endorsed one of your skills.', icon: '⭐' },
  first_connection: { title: 'First Connection', description: 'You started your first conversation with another member.', icon: '🤝' },
  connections_100: { title: '100 Connections', description: "You've connected with 100 different members.", icon: '🏆' },
  verification_level_2: { title: 'Phone Verified', description: 'You verified your phone number.', icon: '📱' },
  verification_level_3: { title: 'Document Verified', description: 'An admin verified your identity document.', icon: '🎓' },
  trust_score_50: { title: 'Trust Score 50', description: 'Your trust score reached 50.', icon: '💪' },
  trust_score_75: { title: 'Trust Score 75', description: 'Your trust score reached 75.', icon: '🌟' },
  trust_score_100: { title: 'Trust Score 100', description: 'Your trust score reached a perfect 100.', icon: '👑' },
  event_attended: { title: 'Event Attended', description: 'You attended a community event.', icon: '🎊' },
  business_listed: { title: 'Business Listed', description: 'You listed your first business.', icon: '🏢' },
  // Admin Panel V2 Phase 1A — two real gaps closed (see enums.ts).
  job_posted: { title: 'Job Posted', description: 'You posted your first job listing.', icon: '💼' },
  first_review_written: { title: 'First Review', description: 'You wrote your first business review.', icon: '📝' },
};

// `unique(memberId, type)` (see achievement-milestones.ts's own schema
// comment) makes this safe to call repeatedly/idempotently from any
// trigger site — onConflictDoNothing means a milestone already earned
// is never re-inserted or re-notified.
async function awardAchievement(db: typeof Db, memberId: string, type: AchievementType, achievementDate: Date = new Date()): Promise<boolean> {
  const def = ACHIEVEMENT_DEFINITIONS[type];
  const [row] = await db
    .insert(achievementMilestones)
    .values({ memberId, type, title: def.title, description: def.description, icon: def.icon, achievementDate })
    .onConflictDoNothing({ target: [achievementMilestones.memberId, achievementMilestones.type] })
    .returning({ id: achievementMilestones.id });

  if (!row) return false;

  await sendNotification(db, {
    memberId,
    type: 'achievement',
    title: `Achievement unlocked: ${def.title}`,
    content: def.description,
    link: '/directory/me/achievements',
  });
  return true;
}

export async function checkProfileCompleteAchievement(db: typeof Db, memberId: string, completenessScore: number): Promise<void> {
  if (completenessScore >= 100) await awardAchievement(db, memberId, 'profile_complete');
}

export async function checkFirstJobApplicationAchievement(db: typeof Db, memberId: string): Promise<void> {
  const [{ value }] = await db.select({ value: count() }).from(jobApplicationClicks).where(eq(jobApplicationClicks.memberId, memberId));
  if (value >= 1) await awardAchievement(db, memberId, 'first_job_application');
}

export async function checkFirstEndorsementAchievement(db: typeof Db, endorsedMemberId: string): Promise<void> {
  const [{ value }] = await db.select({ value: count() }).from(skillEndorsements).where(eq(skillEndorsements.endorsedMemberId, endorsedMemberId));
  if (value >= 1) await awardAchievement(db, endorsedMemberId, 'first_endorsement');
}

// "Connections" substitution — no connections/follow system exists
// anywhere in this app (confirmed absent, same recurring gap
// Registration Phase 7.4/Hyper-Personalization 3.1/the existing
// "Connector" badge all hit before). Reuses that exact same established
// proxy: distinct classifieds-messaging conversation partners (buyer or
// seller side), sourced from `conversations` (keyed by `user.id`, not
// `members.id` — same lookup this table's own schema comment
// documents).
async function countConversationPartners(db: typeof Db, userId: string): Promise<number> {
  const [asBuyer, asSeller] = await Promise.all([
    db.select({ counterpart: conversations.sellerId }).from(conversations).where(eq(conversations.buyerId, userId)),
    db.select({ counterpart: conversations.buyerId }).from(conversations).where(eq(conversations.sellerId, userId)),
  ]);
  return new Set([...asBuyer.map((r) => r.counterpart), ...asSeller.map((r) => r.counterpart)]).size;
}

export async function checkConnectionsAchievements(db: typeof Db, memberId: string): Promise<void> {
  const [member] = await db.select({ userId: members.userId }).from(members).where(eq(members.id, memberId)).limit(1);
  if (!member?.userId) return;
  const partners = await countConversationPartners(db, member.userId);
  if (partners >= 1) await awardAchievement(db, memberId, 'first_connection');
  if (partners >= 100) await awardAchievement(db, memberId, 'connections_100');
}

export async function checkVerificationLevelAchievements(db: typeof Db, memberId: string, verificationLevel: number): Promise<void> {
  if (verificationLevel >= 2) await awardAchievement(db, memberId, 'verification_level_2');
  if (verificationLevel >= 3) await awardAchievement(db, memberId, 'verification_level_3');
}

export async function checkTrustScoreAchievements(db: typeof Db, memberId: string, finalScore: number): Promise<void> {
  if (finalScore >= 50) await awardAchievement(db, memberId, 'trust_score_50');
  if (finalScore >= 75) await awardAchievement(db, memberId, 'trust_score_75');
  if (finalScore >= 100) await awardAchievement(db, memberId, 'trust_score_100');
}

export async function checkBusinessListedAchievement(db: typeof Db, memberId: string): Promise<void> {
  await awardAchievement(db, memberId, 'business_listed');
}

// Admin Panel V2 Phase 1A — same "call unconditionally, the unique
// constraint makes it a no-op after the first real occurrence" pattern
// as checkBusinessListedAchievement above, not a count-based check like
// first_job_application (there's no existing "jobs posted" counter
// table to query, and none is needed — the row itself already proves
// "at least one").
export async function checkJobPostedAchievement(db: typeof Db, memberId: string): Promise<void> {
  await awardAchievement(db, memberId, 'job_posted');
}

export async function checkFirstReviewAchievement(db: typeof Db, memberId: string): Promise<void> {
  await awardAchievement(db, memberId, 'first_review_written');
}

// `event_attended` is real in the schema/enum (task's own literal type)
// but deliberately never triggered anywhere — this app has no event
// RSVP/attendance system at all (`events.ts` only has organizer-side
// create/admin CRUD, no member-facing "I'm going" action), and forcing
// this milestone onto event *creation* would misrepresent "organized"
// as "attended." Left honestly untriggered rather than wired to the
// wrong signal — same "some triggers can't fire because the underlying
// feature doesn't exist" posture as this app's `base_score`/
// `response_time_hours` gaps. See BLOCKERS.md.
