import { coverageRatio, keywordOverlap, recencyScore, daysBetween, toScore100, type MemberProfileForScoring } from '@/lib/recommendations/scoring';

// Hyper-Personalization Phase 3.3 task 2 — a deliberately separate
// weighting/composition from src/lib/recommendations/scoring.ts's own
// WEIGHTS: that file already bakes recency into one composite "match"
// score per its own task spec; this task names 3 independent scoring
// factors (profile match, recency, engagement) plus a 4th that's a
// selection strategy, not a per-item weight (diversity, handled in
// generate.ts's round-robin merge, not here). Reuses the same low-level
// primitives (coverageRatio/jaccard/keywordOverlap/recencyScore) so the
// underlying math can't drift between the two features, but composes
// them fresh.
export const FEED_WEIGHTS = {
  match: 0.6,
  recency: 0.25,
  engagement: 0.15,
} as const;

// Task 2's own literal "recency (decay over 7 days)" — a single window
// for every item type, deliberately different from recommendations.ts's
// own per-type windows (30/90/60 days), since that file was never given
// an explicit window and picked one per entity's natural content
// lifespan, whereas this task specifies one number outright. See
// BLOCKERS.md.
const RECENCY_WINDOW_DAYS = 7;

export type MatchResult = { ratio: number; reasons: string[] };

function locationSubstringMatch(memberArea: string | null, targetArea: string | null): boolean {
  return !!memberArea && !!targetArea && targetArea.toLowerCase().includes(memberArea.toLowerCase());
}

export function matchJob(job: { skills: string[] | null; area: string; industry: string | null; title: string }, member: MemberProfileForScoring): MatchResult {
  const jobSkills = (job.skills ?? []).map((s) => s.toLowerCase());
  const memberSkillSet = new Set(member.skillNames.map((s) => s.toLowerCase()));
  const skillRatio = coverageRatio(jobSkills, memberSkillSet);
  const matchedSkillCount = jobSkills.filter((s) => memberSkillSet.has(s)).length;

  const locationMatch = locationSubstringMatch(member.uaeArea, job.area) ? 1 : 0;
  const industryRatio = keywordOverlap(`${member.occupation ?? ''} ${member.company ?? ''}`, `${job.industry ?? ''} ${job.title}`);

  const ratio = skillRatio * 0.5 + locationMatch * 0.25 + industryRatio * 0.25;

  const reasons: string[] = [];
  if (matchedSkillCount > 0) reasons.push(`Matches ${matchedSkillCount} of your skill${matchedSkillCount === 1 ? '' : 's'}`);
  if (locationMatch) reasons.push(`In ${member.uaeArea}`);
  if (industryRatio > 0) reasons.push('Related to your profession');

  return { ratio, reasons };
}

export function matchBusiness(business: { category: string; area: string | null; name: string }, member: MemberProfileForScoring): MatchResult {
  const memberBlob = `${member.occupation ?? ''} ${member.interestsAreas ?? ''} ${member.skillNames.join(' ')}`;
  const interestRatio = keywordOverlap(memberBlob, `${business.category} ${business.name}`);
  const locationMatch = locationSubstringMatch(member.uaeArea, business.area) ? 1 : 0;
  const industryRatio = keywordOverlap(member.occupation ?? '', business.category);

  const ratio = interestRatio * 0.5 + locationMatch * 0.25 + industryRatio * 0.25;

  const reasons: string[] = [];
  if (interestRatio > 0) reasons.push('Matches your interests');
  if (locationMatch) reasons.push(`In ${member.uaeArea}`);
  if (industryRatio > 0) reasons.push('Related to your profession');

  return { ratio, reasons };
}

export function matchEvent(event: { category: string; title: string; city: string | null }, member: MemberProfileForScoring): MatchResult {
  const memberBlob = `${member.occupation ?? ''} ${member.interestsAreas ?? ''} ${member.skillNames.join(' ')}`;
  const interestRatio = keywordOverlap(memberBlob, `${event.category} ${event.title}`);
  const locationMatch = locationSubstringMatch(member.uaeArea, event.city) ? 1 : 0;
  const industryRatio = keywordOverlap(member.occupation ?? '', event.category);

  const ratio = interestRatio * 0.5 + locationMatch * 0.25 + industryRatio * 0.25;

  const reasons: string[] = [];
  if (interestRatio > 0) reasons.push('Matches your interests');
  if (locationMatch) reasons.push(`Near ${member.uaeArea}`);
  if (industryRatio > 0) reasons.push('Related to your profession');

  return { ratio, reasons };
}

// Posts/announcements have no location or industry field at all (see
// posts.ts) — the full weight goes to interest-keyword overlap rather
// than splitting it across components that don't apply, same
// "substitute what the entity actually has" reasoning
// recommendations.ts already used for businesses/events lacking a
// skills concept.
export function matchPost(post: { title: string; excerpt: string | null; category: string; tags: string[] | null }, member: MemberProfileForScoring): MatchResult {
  const memberBlob = `${member.occupation ?? ''} ${member.interestsAreas ?? ''} ${member.skillNames.join(' ')}`;
  const postBlob = `${post.title} ${post.excerpt ?? ''} ${post.category} ${(post.tags ?? []).join(' ')}`;
  const interestRatio = keywordOverlap(memberBlob, postBlob);

  const reasons: string[] = [];
  if (interestRatio > 0) reasons.push('Matches your interests');

  return { ratio: interestRatio, reasons };
}

// Classifieds share the exact same `uaeAreaEnum` as `members` (unlike
// jobs/businesses/events, which are free text) — an exact match, not a
// substring check, is the correct comparison here.
export function matchClassified(classified: { category: string; title: string; description: string; uaeArea: string }, member: MemberProfileForScoring): MatchResult {
  const memberBlob = `${member.occupation ?? ''} ${member.interestsAreas ?? ''} ${member.skillNames.join(' ')}`;
  const interestRatio = keywordOverlap(memberBlob, `${classified.category} ${classified.title} ${classified.description}`);
  const locationMatch = !!member.uaeArea && member.uaeArea === classified.uaeArea ? 1 : 0;

  const ratio = interestRatio * 0.7 + locationMatch * 0.3;

  const reasons: string[] = [];
  if (interestRatio > 0) reasons.push('Matches your interests');
  if (locationMatch) reasons.push(`In ${member.uaeArea}`);

  return { ratio, reasons };
}

// Recency for every type except events uses "days since created" — for
// events, task 4's own established precedent (recommendations.ts,
// Phase 3.1) reinterprets recency as "how soon it's happening," which
// still applies here; only the window width changes to this task's own
// literal 7 days ("happening within the next week" instead of Phase
// 3.1's 60-day window). See BLOCKERS.md.
export function recencyForCreatedAt(now: Date, createdAt: Date): number {
  return recencyScore(daysBetween(now, createdAt), RECENCY_WINDOW_DAYS);
}

export function recencyForUpcoming(now: Date, startDate: Date): number {
  return recencyScore(daysBetween(startDate, now), RECENCY_WINDOW_DAYS);
}

// Relative popularity within this sweep's own candidate pool for a
// type, not an absolute view-count threshold — a job with 50 views
// shouldn't be judged by the same absolute scale as a post with 5,000,
// so each type's own max caps its own normalization.
export function engagementScore(views: number, maxViewsInPool: number): number {
  if (maxViewsInPool <= 0) return 0;
  return Math.max(0, Math.min(1, views / maxViewsInPool));
}

export function combineFeedScore(match: number, recency: number, engagement: number): number {
  return toScore100(match * FEED_WEIGHTS.match + recency * FEED_WEIGHTS.recency + engagement * FEED_WEIGHTS.engagement);
}
