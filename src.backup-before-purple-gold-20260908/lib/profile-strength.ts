import { count, desc, eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, memberSkills, socialLinks, profileStrengthLog, type ProfileStrengthBreakdown } from '@/server/db/schema';

// Profile Enhancement Phase 1.4 tasks 1/2 — a deliberately separate,
// parallel score from src/lib/profile-completeness.ts (Registration
// Phase 2.1), not a rebuild of it: different weights, different fields
// (bio/education/experience/social vs. career_level/professionalSummary/
// interests/location), a real milestone-email trigger the old one never
// had, and a dedicated history log. The old score still gates
// /complete-profile's own submit threshold and feeds discovery scoring
// elsewhere — left untouched. See BLOCKERS.md.
export const STRENGTH_WEIGHTS: ProfileStrengthBreakdown = {
  photo: 20,
  bio: 20,
  skills: 15,
  education: 15,
  experience: 15,
  social: 15,
};

export const MAX_PROFILE_STRENGTH = Object.values(STRENGTH_WEIGHTS).reduce((a, b) => a + b, 0);

// Hyper-Personalization Phase 3.2 — exported (was module-private) so
// members.advancedSearch's SQL-level score computation (needed for a
// batched, N+1-free `min_profile_strength` filter/sort across a page of
// search results, unlike this file's own per-member `loadStrengthInputs`
// query) can reuse the exact same thresholds instead of a second,
// independently-drifting copy of these magic numbers.
export const BIO_MIN_LENGTH = 50;
export const MIN_SKILLS = 3;
export const MIN_SOCIAL_LINKS = 2;

export type ProfileStrengthInputs = {
  photo: string | null;
  bio: string | null;
  education: string | null;
  experience: string | null;
  skillsCount: number;
  socialLinksCount: number;
};

export function computeProfileStrengthBreakdown(inputs: ProfileStrengthInputs): ProfileStrengthBreakdown {
  return {
    photo: inputs.photo ? STRENGTH_WEIGHTS.photo : 0,
    bio: (inputs.bio?.trim().length ?? 0) > BIO_MIN_LENGTH ? STRENGTH_WEIGHTS.bio : 0,
    skills: inputs.skillsCount >= MIN_SKILLS ? STRENGTH_WEIGHTS.skills : 0,
    education: inputs.education?.trim() ? STRENGTH_WEIGHTS.education : 0,
    experience: inputs.experience?.trim() ? STRENGTH_WEIGHTS.experience : 0,
    social: inputs.socialLinksCount >= MIN_SOCIAL_LINKS ? STRENGTH_WEIGHTS.social : 0,
  };
}

export function sumBreakdown(breakdown: ProfileStrengthBreakdown): number {
  return Object.values(breakdown).reduce((a, b) => a + b, 0);
}

export type NextStepItem = {
  key: keyof ProfileStrengthBreakdown;
  label: string;
  points: number;
  jumpTo: string;
};

// `action` is the short imperative phrase slotted into the motivational
// sentence ("Add education to reach 75%") — kept separate from `label`
// (the fuller checklist wording, e.g. "Add at least 3 skills") since the
// two read naturally in different sentence shapes.
const STEP_META: Record<keyof ProfileStrengthBreakdown, { label: string; action: string; jumpTo: string }> = {
  photo: { label: 'Add a profile photo', action: 'Add a profile photo', jumpTo: '/profile#photo' },
  bio: { label: 'Write a bio (50+ characters)', action: 'Write a bio', jumpTo: '/profile#bio' },
  skills: { label: 'Add at least 3 skills', action: 'Add a few more skills', jumpTo: '/complete-profile#skillSearch' },
  education: { label: 'Add your education', action: 'Add education', jumpTo: '/profile#education' },
  experience: { label: 'Add your work experience', action: 'Add work experience', jumpTo: '/profile#experience' },
  social: { label: 'Add at least 2 social links', action: 'Add social links', jumpTo: '/profile#social-links' },
};

// Task 3's "top 3 incomplete items" — ranked by point value, so the
// highest-impact gaps surface first (the same "next steps" logic every
// gamified progress UI in this app already follows, e.g.
// CompletionProgressWidget's own checklist, just re-sorted by impact
// instead of a fixed field order).
export function getNextSteps(breakdown: ProfileStrengthBreakdown, limit = 3): NextStepItem[] {
  return (Object.keys(STRENGTH_WEIGHTS) as Array<keyof ProfileStrengthBreakdown>)
    .filter((key) => breakdown[key] === 0)
    .sort((a, b) => STRENGTH_WEIGHTS[b] - STRENGTH_WEIGHTS[a])
    .slice(0, limit)
    .map((key) => ({ key, label: STEP_META[key].label, points: STRENGTH_WEIGHTS[key], jumpTo: STEP_META[key].jumpTo }));
}

// Task 4's "You're 60% there! Add education to reach 75%" — built from
// the single highest-impact incomplete item, so the number in the copy
// (`score + points`) always matches what completing that ONE item would
// actually earn, rather than a vague/rounded estimate.
export function buildMotivationalMessage(score: number, nextSteps: NextStepItem[]): string {
  if (score >= 100) return "Your profile is fully optimized — you're all set!";
  if (nextSteps.length === 0) return `You're ${score}% there!`;
  const top = nextSteps[0];
  const projected = Math.min(100, score + top.points);
  return `You're ${score}% there! ${STEP_META[top.key].action} to reach ${projected}%.`;
}

async function loadStrengthInputs(db: typeof Db, memberId: string): Promise<ProfileStrengthInputs | null> {
  const [memberRow] = await db
    .select({ photo: members.photo, bio: members.bio, education: members.education, experience: members.experience })
    .from(members)
    .where(eq(members.id, memberId))
    .limit(1);
  if (!memberRow) return null;

  const [[skillsRow], [socialRow]] = await Promise.all([
    db.select({ total: count() }).from(memberSkills).where(eq(memberSkills.memberId, memberId)),
    db.select({ total: count() }).from(socialLinks).where(eq(socialLinks.memberId, memberId)),
  ]);

  return {
    photo: memberRow.photo,
    bio: memberRow.bio,
    education: memberRow.education,
    experience: memberRow.experience,
    skillsCount: skillsRow?.total ?? 0,
    socialLinksCount: socialRow?.total ?? 0,
  };
}

const MILESTONES = [50, 75, 90] as const;

export type ProfileStrengthResult = {
  score: number;
  breakdown: ProfileStrengthBreakdown;
  nextSteps: NextStepItem[];
  message: string;
  crossedMilestones: (typeof MILESTONES)[number][];
};

// Task 1/3's combined "calculate + log" step. Only writes a new
// profile_strength_log row when the score actually differs from the
// most recently logged one for this member — a plain live-compute
// query (e.g. every /profile page view) would otherwise insert an
// identical row on every read, which the milestone-crossing check
// (task 5) doesn't need and the table shouldn't have to carry.
export async function calculateAndLogProfileStrength(db: typeof Db, memberId: string): Promise<ProfileStrengthResult | null> {
  const inputs = await loadStrengthInputs(db, memberId);
  if (!inputs) return null;

  const breakdown = computeProfileStrengthBreakdown(inputs);
  const score = sumBreakdown(breakdown);
  const nextSteps = getNextSteps(breakdown);
  const message = buildMotivationalMessage(score, nextSteps);

  const [lastLog] = await db
    .select({ score: profileStrengthLog.score })
    .from(profileStrengthLog)
    .where(eq(profileStrengthLog.memberId, memberId))
    .orderBy(desc(profileStrengthLog.createdAt))
    .limit(1);

  const previousScore = lastLog?.score ?? 0;
  const crossedMilestones = MILESTONES.filter((m) => previousScore < m && score >= m);

  if (!lastLog || lastLog.score !== score) {
    await db.insert(profileStrengthLog).values({ memberId, score, breakdown });
  }

  return { score, breakdown, nextSteps, message, crossedMilestones };
}
