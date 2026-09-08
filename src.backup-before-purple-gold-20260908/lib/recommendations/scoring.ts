import { tokenize } from '@/lib/profile-embeddings/tfidf';

// Hyper-Personalization Phase 3.1 task 2 — task's own literal weights
// (skill match 40, location 20, industry 20, recency 10, mutual
// connections 10) don't sum to something achievable here: no
// connections/follow system exists anywhere in this app (confirmed
// absent — Registration Phase 7.4's discovery.getRecommendations and
// profile-engagement-metrics.ts both already dropped "mutual
// connections" for the exact same reason). Rather than repeat Phase
// 2.1's own "caps at 85, not 100" gap, the remaining 4 weights are
// proportionally redistributed so a real 100% match is still reachable
// (40/20/20/10 of 90 -> ~44.4/22.2/22.2/11.1 of 100). See BLOCKERS.md.
export const WEIGHTS = {
  primary: 40 / 90, // "skill match" (or its per-type substitute below)
  location: 20 / 90,
  industry: 20 / 90,
  recency: 10 / 90,
} as const;

export type ScoreResult = { score: number; reasons: string[] };

// Exported (was module-private) so Hyper-Personalization Phase 3.3's
// feed scoring (src/lib/feed/scoring.ts) can reuse the exact same
// primitives instead of a second, independently-drifting copy — that
// feature composes its own top-level match/recency/engagement weights
// on top of these, rather than reusing this file's own WEIGHTS/score*
// functions (which already bake recency into a single composite score,
// a different shape from what Phase 3.3's task literally asks for).
export function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

// Ratio of `a`'s items present in `b` — used for skill-overlap style
// checks where "how many of the job's required skills does this member
// have" is the meaningful direction, not a symmetric Jaccard index.
export function coverageRatio(a: string[], b: Set<string>): number {
  if (a.length === 0) return 0;
  const matched = a.filter((x) => b.has(x)).length;
  return matched / a.length;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const x of a) if (b.has(x)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

// Keyword-overlap ratio for free-text "industry/interest" style
// comparisons where no clean shared enum exists — deliberately simpler
// than Profile Enhancement Phase 2.7's full TF-IDF engine (that
// feature's own job is nuanced text similarity; this one just needs a
// coarse "do these two blobs share real words" signal), reusing the
// same tokenizer for consistency rather than reinventing one.
export function keywordOverlap(textA: string, textB: string): number {
  const tokensA = new Set(tokenize(textA));
  const tokensB = new Set(tokenize(textB));
  return jaccard(tokensA, tokensB);
}

// Linear decay to 0 over `windowDays` — simple and predictable, same
// "no library, hand-rolled" posture as Profile Enhancement Phase 2.7's
// TF-IDF engine for this task's own "no external API needed" spirit
// (recommendation scoring wasn't asked to call anything external
// either).
export function recencyScore(daysAgo: number, windowDays: number): number {
  if (daysAgo < 0) return 0; // future-dated edge case, defensive only
  return clamp01(1 - daysAgo / windowDays);
}

export function daysBetween(a: Date, b: Date): number {
  return (a.getTime() - b.getTime()) / 86_400_000;
}

export function toScore100(weighted: number): number {
  return Math.round(clamp01(weighted) * 100);
}

// --- Type-specific scorers -------------------------------------------

export type MemberProfileForScoring = {
  uaeArea: string | null;
  occupation: string | null;
  company: string | null;
  interestsAreas: string | null;
  skillNames: string[];
};

export function scoreJob(
  job: { skills: string[] | null; area: string; industry: string | null; title: string; createdAt: Date },
  member: MemberProfileForScoring,
  now: Date,
): ScoreResult {
  const jobSkills = job.skills ?? [];
  const memberSkillSet = new Set(member.skillNames.map((s) => s.toLowerCase()));
  const skillRatio = coverageRatio(
    jobSkills.map((s) => s.toLowerCase()),
    memberSkillSet,
  );
  const matchedSkillCount = jobSkills.filter((s) => memberSkillSet.has(s.toLowerCase())).length;

  const locationMatch = !!member.uaeArea && job.area.toLowerCase().includes(member.uaeArea.toLowerCase()) ? 1 : 0;

  const industryRatio = keywordOverlap(`${member.occupation ?? ''} ${member.company ?? ''}`, `${job.industry ?? ''} ${job.title}`);

  const daysAgo = daysBetween(now, job.createdAt);
  const recency = recencyScore(daysAgo, 30);

  const weighted = skillRatio * WEIGHTS.primary + locationMatch * WEIGHTS.location + industryRatio * WEIGHTS.industry + recency * WEIGHTS.recency;

  const reasons: string[] = [];
  if (matchedSkillCount > 0) reasons.push(`Matches ${matchedSkillCount} of your skill${matchedSkillCount === 1 ? '' : 's'}`);
  if (locationMatch) reasons.push(`In ${member.uaeArea}`);
  if (industryRatio > 0) reasons.push('Related to your profession');
  if (recency > 0.5) reasons.push('Recently posted');

  return { score: toScore100(weighted), reasons };
}

export function scoreBusiness(
  business: { category: string; area: string | null; name: string; createdAt: Date },
  member: MemberProfileForScoring,
  now: Date,
): ScoreResult {
  const memberBlob = `${member.occupation ?? ''} ${member.interestsAreas ?? ''} ${member.skillNames.join(' ')}`;
  const businessBlob = `${business.category} ${business.name}`;
  const interestRatio = keywordOverlap(memberBlob, businessBlob);

  const locationMatch = !!member.uaeArea && !!business.area && business.area.toLowerCase().includes(member.uaeArea.toLowerCase()) ? 1 : 0;

  // Coarser than interestRatio above — a direct occupation-vs-category
  // keyword check, a deliberately distinct (if approximate) signal from
  // the fuzzier full-blob overlap; businesses have no true "industry"
  // field to compare against, see BLOCKERS.md.
  const industryRatio = keywordOverlap(member.occupation ?? '', business.category);

  const daysAgo = daysBetween(now, business.createdAt);
  const recency = recencyScore(daysAgo, 90);

  const weighted = interestRatio * WEIGHTS.primary + locationMatch * WEIGHTS.location + industryRatio * WEIGHTS.industry + recency * WEIGHTS.recency;

  const reasons: string[] = [];
  if (interestRatio > 0) reasons.push('Matches your interests');
  if (locationMatch) reasons.push(`In ${member.uaeArea}`);
  if (industryRatio > 0) reasons.push('Related to your profession');
  if (recency > 0.5) reasons.push('New on the directory');

  return { score: toScore100(weighted), reasons };
}

export function scoreConnection(
  candidate: { uaeArea: string | null; occupation: string | null; careerLevel: string | null; skillNames: string[]; daysSinceLogin: number | null },
  member: MemberProfileForScoring & { careerLevel: string | null },
): ScoreResult {
  const memberSkillSet = new Set(member.skillNames.map((s) => s.toLowerCase()));
  const candidateSkillSet = new Set(candidate.skillNames.map((s) => s.toLowerCase()));
  const sharedSkillCount = [...memberSkillSet].filter((s) => candidateSkillSet.has(s)).length;
  const skillRatio = jaccard(memberSkillSet, candidateSkillSet);

  const locationMatch = !!member.uaeArea && member.uaeArea === candidate.uaeArea ? 1 : 0;

  const industryRatio =
    member.careerLevel && member.careerLevel === candidate.careerLevel ? 1 : keywordOverlap(member.occupation ?? '', candidate.occupation ?? '');

  const recency = candidate.daysSinceLogin == null ? 0 : recencyScore(candidate.daysSinceLogin, 30);

  const weighted = skillRatio * WEIGHTS.primary + locationMatch * WEIGHTS.location + industryRatio * WEIGHTS.industry + recency * WEIGHTS.recency;

  const reasons: string[] = [];
  if (sharedSkillCount > 0) reasons.push(`${sharedSkillCount} shared skill${sharedSkillCount === 1 ? '' : 's'}`);
  if (locationMatch) reasons.push(`Also in ${member.uaeArea}`);
  if (industryRatio > 0) reasons.push('Similar profession');
  if (recency > 0.5) reasons.push('Recently active');

  return { score: toScore100(weighted), reasons };
}

export function scoreEvent(
  event: { category: string; title: string; city: string | null; startDate: Date },
  member: MemberProfileForScoring,
  now: Date,
): ScoreResult {
  const memberBlob = `${member.occupation ?? ''} ${member.interestsAreas ?? ''} ${member.skillNames.join(' ')}`;
  const interestRatio = keywordOverlap(memberBlob, `${event.category} ${event.title}`);

  const locationMatch = !!member.uaeArea && !!event.city && event.city.toLowerCase().includes(member.uaeArea.toLowerCase()) ? 1 : 0;

  const industryRatio = keywordOverlap(member.occupation ?? '', event.category);

  // "Activity recency" reinterpreted for events as "how soon it's
  // happening," not "how recently it was created" — an upcoming event
  // is what a member actually acts on; a decay curve on creation date
  // would rank a stale, long-past-created-but-still-upcoming event
  // exactly the same as a genuinely fresh one. See BLOCKERS.md.
  const daysUntil = daysBetween(event.startDate, now);
  const recency = recencyScore(daysUntil, 60);

  const weighted = interestRatio * WEIGHTS.primary + locationMatch * WEIGHTS.location + industryRatio * WEIGHTS.industry + recency * WEIGHTS.recency;

  const reasons: string[] = [];
  if (interestRatio > 0) reasons.push('Matches your interests');
  if (locationMatch) reasons.push(`Near ${member.uaeArea}`);
  if (industryRatio > 0) reasons.push('Related to your profession');
  if (recency > 0.5) reasons.push('Happening soon');

  return { score: toScore100(weighted), reasons };
}
