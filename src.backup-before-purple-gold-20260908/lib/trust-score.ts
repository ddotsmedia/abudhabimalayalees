import { and, count, eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, memberSkills, referenceRequests, profileTrustScores, user } from '@/server/db/schema';
import type { TRUST_TIER_VALUES } from '@/server/db/schema/enums';
import { checkTrustScoreAchievements } from '@/lib/achievements';

export type TrustTier = (typeof TRUST_TIER_VALUES)[number];

const ACTIVITY_DECAY_WINDOW_DAYS = 30;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

// Task's own literal tier breakpoints.
export function tierForScore(score: number): TrustTier {
  if (score <= 20) return 'Newcomer';
  if (score <= 40) return 'Active';
  if (score <= 60) return 'Trusted';
  if (score <= 80) return 'Established';
  return 'Ambassador';
}

// No peer-endorsement system exists anywhere in this app (no "endorse
// this skill" action exists on any directory/profile page, and this
// task's own UI spec never asks for one either — only a trust-score
// *display*). Same substitution posture this codebase already uses for
// "mutual connections" (no connections system exists — Hyper-
// Personalization Phase 3.1/Registration Phase 7.4 both dropped/
// redistributed that weight rather than inventing a social graph): the
// member's own listed-skill count (member_skills row count) is the
// closest existing per-member credibility signal, used here as a
// disclosed proxy for "endorsement count." See BLOCKERS.md.
async function getEndorsementBonus(db: typeof Db, memberId: string): Promise<number> {
  const [row] = await db.select({ total: count() }).from(memberSkills).where(eq(memberSkills.memberId, memberId));
  const skillCount = row?.total ?? 0;
  // Task's own literal "endorsement_bonus = count / 10", capped at the
  // column's own documented 0-20 range... no, 0-15 range (task's own
  // schema comment).
  return clamp(Math.floor(skillCount / 10), 0, 15);
}

async function getReferenceBonus(db: typeof Db, memberId: string): Promise<number> {
  const [row] = await db.select({ total: count() }).from(referenceRequests).where(and(eq(referenceRequests.memberId, memberId), eq(referenceRequests.status, 'submitted')));
  const referenceCount = row?.total ?? 0;
  // Task's own literal "reference_bonus = count / 5", capped 0-10.
  return clamp(Math.floor(referenceCount / 5), 0, 10);
}

// "Active member (logged in today)" from the task's own testing
// checklist maps to a full +10 at 0 days since last login, decaying
// linearly to 0 over ACTIVITY_DECAY_WINDOW_DAYS — a smooth curve rather
// than a hard cliff, same shape as recommendations/feed's own recency
// scoring. `Math.max(0, ...)` also defensively absorbs this VPS's own
// documented recency/timezone bug (a `timestamp`-without-timezone
// column read back as if it were UTC can make a just-now login look
// fractionally "in the future" — clamping negative days to 0 treats
// that as maximally recent instead of silently zeroing the bonus, see
// BLOCKERS.md's write-up on the same root cause for Hyper-
// Personalization scoring).
async function getActivityBonus(db: typeof Db, memberId: string, now: Date): Promise<number> {
  const [member] = await db.select({ userId: members.userId }).from(members).where(eq(members.id, memberId)).limit(1);
  if (!member?.userId) return 0;
  const [userRow] = await db.select({ lastLoginAt: user.lastLoginAt }).from(user).where(eq(user.id, member.userId)).limit(1);
  if (!userRow?.lastLoginAt) return 0;
  const daysSince = Math.max(0, (now.getTime() - userRow.lastLoginAt.getTime()) / 86_400_000);
  return Math.round(clamp(1 - daysSince / ACTIVITY_DECAY_WINDOW_DAYS, 0, 1) * 10);
}

// Advanced Security Phase 4, re-prompted — Feature 4's central recompute.
// `bumpEngagement` is only ever true from a real profile-update mutation
// call site (task's own "Profile update (engagement_bonus += 1)"
// trigger) — every other trigger (verification approval, reference
// submit, skill add/remove, the daily cron) recomputes the other 4
// bonuses fresh without touching the running engagement counter, since
// none of those are "a profile update."
export async function recomputeTrustScore(db: typeof Db, memberId: string, opts: { bumpEngagement?: boolean } = {}): Promise<{ finalScore: number; tier: TrustTier }> {
  const now = new Date();

  const [member] = await db.select({ verificationLevel: members.verificationLevel }).from(members).where(eq(members.id, memberId)).limit(1);
  if (!member) return { finalScore: 0, tier: 'Newcomer' };

  const [existing] = await db.select({ engagementBonus: profileTrustScores.engagementBonus }).from(profileTrustScores).where(eq(profileTrustScores.memberId, memberId)).limit(1);

  // Task's own literal "verification_level_bonus = level x 5", capped
  // at the column's documented 0-20 range (level maxes at 4, so this
  // never actually needs clamping, but the cap is explicit anyway).
  const verificationLevelBonus = clamp(member.verificationLevel * 5, 0, 20);
  const endorsementBonus = await getEndorsementBonus(db, memberId);
  const referenceBonus = await getReferenceBonus(db, memberId);
  const activityBonus = await getActivityBonus(db, memberId, now);
  const engagementBonus = clamp((existing?.engagementBonus ?? 0) + (opts.bumpEngagement ? 1 : 0), 0, 10);

  // Task's own schema literally documents `base_score` as a standalone
  // 0-100 column with no trigger/formula named anywhere in this task
  // that ever sets it — kept at 0 (its own declared default), disclosed
  // rather than invented. See BLOCKERS.md.
  const baseScore = 0;
  const finalScore = clamp(baseScore + verificationLevelBonus + endorsementBonus + referenceBonus + activityBonus + engagementBonus, 0, 100);
  const tier = tierForScore(finalScore);

  await db
    .insert(profileTrustScores)
    .values({ memberId, baseScore, verificationLevelBonus, endorsementBonus, referenceBonus, activityBonus, engagementBonus, finalScore, tier, lastUpdated: now })
    .onConflictDoUpdate({
      target: profileTrustScores.memberId,
      set: { baseScore, verificationLevelBonus, endorsementBonus, referenceBonus, activityBonus, engagementBonus, finalScore, tier, lastUpdated: now },
    });

  // Engagement Phase 5, re-prompted — task's own "Trust score 50/75/100"
  // triggers.
  await checkTrustScoreAchievements(db, memberId, finalScore);

  return { finalScore, tier };
}

// The daily 6am cron's own job — every member with a profile row gets a
// fresh activity_bonus (and, for free, every other bonus too, since
// recomputeTrustScore always recomputes all 4 non-engagement bonuses
// live). `bumpEngagement` is never true here — a nightly sweep isn't "a
// profile update."
export async function recomputeTrustScoresForAllMembers(db: typeof Db): Promise<{ membersProcessed: number }> {
  const allMembers = await db.select({ id: members.id }).from(members);
  for (const m of allMembers) {
    await recomputeTrustScore(db, m.id, { bumpEngagement: false });
  }
  return { membersProcessed: allMembers.length };
}
