import { and, eq, ne, sql } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, memberSkills, skills, jobs } from '@/server/db/schema';
import type { CareerLevel } from '@/lib/career-level';

// Profile Enhancement Phase 1.3 task 1 — "ML model trained on member
// data... predict missing high-value skills." No ML training/serving
// infrastructure exists anywhere in this app (no Python, no model
// artifacts, no offline training job), and adding one for a top-10
// ranked list would be wildly disproportionate to "one feature per
// prompt." Same reconciliation posture as Classifieds Phase 9.3's own
// "fraud detection" (shipped as deterministic scored rules, explicitly
// disclosed as not real AI/LLM, not silently rebranded). This is a
// deterministic, explainable correlation-and-scoring procedure over two
// REAL data sources already in this schema — member/skill co-occurrence
// and actual job-posting skill requirements (task 3's own "use job
// postings as training data," taken literally: `jobs.skills` is a real
// text[] column) — not a static/fabricated list. See BLOCKERS.md.
export type SkillRecommendation = {
  skillId: string;
  name: string;
  slug: string;
  category: string | null;
  confidence: number; // 0-100
  reason: string;
};

const publicMemberWhere = and(eq(members.showOnDirectory, true), eq(members.isPubliclyVisible, true), eq(members.profileVisibility, 'public'));

// career_level and job_experience_level are two independently-evolved
// enums (see Registration Phase 2.1's own note on why career_level was
// never a reuse of this one) — 'entrepreneur' has no real job-board
// equivalent (job postings are inherently written for employees), so it
// intentionally has no mapping; those members simply get occupation-only
// job-market matching instead of an invented "any" fallback.
const CAREER_TO_JOB_EXPERIENCE: Partial<Record<CareerLevel, string>> = {
  entry: 'entry',
  mid: 'mid',
  senior: 'senior',
  exec: 'executive',
};

const TOP_N = 10;
// Filters out near-zero statistical noise rather than padding the list
// out to a fixed count with low-signal picks — a member with too little
// peer/job-market data to correlate against honestly gets fewer than 5
// results (or none), not fabricated ones.
const MIN_CONFIDENCE = 5;
const PEER_WEIGHT = 0.6;
const JOB_WEIGHT = 0.4;

export async function computeSkillRecommendations(db: typeof Db, memberId: string): Promise<SkillRecommendation[]> {
  const [memberRow] = await db
    .select({ id: members.id, careerLevel: members.careerLevel, occupation: members.occupation })
    .from(members)
    .where(eq(members.id, memberId))
    .limit(1);
  if (!memberRow) return [];

  const heldRows = await db.select({ skillId: memberSkills.skillId }).from(memberSkills).where(eq(memberSkills.memberId, memberId));
  const heldSkillIds = new Set(heldRows.map((r) => r.skillId));

  // --- Signal 1: peer correlation — among other real, publicly visible
  // members sharing this member's career_level, how many hold each
  // skill? Same visibility gate + groupBy/count shape as discovery.ts's
  // own getTrendingSkills, scoped down to a peer cohort instead of the
  // whole directory.
  const peerSignal = new Map<string, { name: string; slug: string; category: string | null; count: number }>();
  let totalPeers = 0;
  if (memberRow.careerLevel) {
    const cohortWhere = and(publicMemberWhere, eq(members.careerLevel, memberRow.careerLevel), ne(members.id, memberId));
    const [{ total }] = await db
      .select({ total: sql<number>`count(*)`.mapWith(Number) })
      .from(members)
      .where(cohortWhere);
    totalPeers = total;

    if (totalPeers > 0) {
      const rows = await db
        .select({
          skillId: skills.id,
          name: skills.name,
          slug: skills.slug,
          category: skills.category,
          usageCount: sql<number>`count(${memberSkills.id})`.mapWith(Number),
        })
        .from(memberSkills)
        .innerJoin(skills, eq(memberSkills.skillId, skills.id))
        .innerJoin(members, eq(memberSkills.memberId, members.id))
        .where(cohortWhere)
        .groupBy(skills.id, skills.name, skills.slug, skills.category);
      for (const r of rows) peerSignal.set(r.skillId, { name: r.name, slug: r.slug, category: r.category, count: r.usageCount });
    }
  }

  // --- Signal 2: job-market correlation — among real published job
  // postings matching this member's mapped experience level and/or
  // occupation, how often does each catalog skill appear in the
  // posting's own free-text `skills` array? `jobs.skills` is member/
  // employer-entered free text, not a catalog FK, so matching is by
  // lowercased name against the (small, ~100-row) skills catalog loaded
  // once below — cheaper and simpler than an IN-list built from a
  // dynamic set, and sidesteps the documented postgres-js `= ANY($array)`
  // driver quirk (Registration Phase 7.3) entirely since no JS array is
  // ever bound as a query parameter here.
  const mappedExperience = memberRow.careerLevel ? CAREER_TO_JOB_EXPERIENCE[memberRow.careerLevel] : undefined;
  const occupationTerm = memberRow.occupation?.trim().toLowerCase() || undefined;

  const jobSkillFreq = new Map<string, number>(); // lower(skill text) -> count
  let totalMatchedJobs = 0;
  if (mappedExperience || occupationTerm) {
    const experienceCond = mappedExperience ? sql`(${jobs.experienceLevel} = ${mappedExperience} or ${jobs.experienceLevel} = 'any')` : sql`true`;
    const occupationCond = occupationTerm ? sql`(lower(${jobs.industry}) like ${'%' + occupationTerm + '%'} or lower(${jobs.title}) like ${'%' + occupationTerm + '%'})` : sql`true`;
    const matchCond = mappedExperience && occupationTerm ? sql`(${experienceCond} or ${occupationCond})` : mappedExperience ? experienceCond : occupationCond;

    const [countRow] = await db.execute<{ total: number }>(sql`
      select count(*)::int as total from ${jobs}
      where ${jobs.status} = 'published' and ${matchCond}
    `);
    totalMatchedJobs = countRow?.total ?? 0;

    if (totalMatchedJobs > 0) {
      const freqRows = await db.execute<{ skill_text: string; freq: number }>(sql`
        select lower(trim(skill_text)) as skill_text, count(*)::int as freq
        from ${jobs}, unnest(${jobs.skills}) as skill_text
        where ${jobs.status} = 'published' and ${matchCond}
        group by 1
      `);
      for (const r of freqRows) jobSkillFreq.set(r.skill_text, r.freq);
    }
  }

  const catalog = jobSkillFreq.size > 0 ? await db.select().from(skills) : [];
  const catalogByLowerName = new Map(catalog.map((s) => [s.name.toLowerCase(), s]));

  // --- Combine ---
  const scored = new Map<string, SkillRecommendation & { peerFrac: number; jobFrac: number }>();

  for (const [skillId, info] of peerSignal) {
    if (heldSkillIds.has(skillId)) continue;
    scored.set(skillId, { skillId, name: info.name, slug: info.slug, category: info.category, confidence: 0, reason: '', peerFrac: info.count / totalPeers, jobFrac: 0 });
  }

  for (const [skillText, freq] of jobSkillFreq) {
    const match = catalogByLowerName.get(skillText);
    if (!match || heldSkillIds.has(match.id)) continue;
    const jobFrac = freq / totalMatchedJobs;
    const existing = scored.get(match.id);
    if (existing) existing.jobFrac = jobFrac;
    else scored.set(match.id, { skillId: match.id, name: match.name, slug: match.slug, category: match.category, confidence: 0, reason: '', peerFrac: 0, jobFrac });
  }

  const results: SkillRecommendation[] = [];
  for (const rec of scored.values()) {
    const hasPeer = totalPeers > 0;
    const hasJob = totalMatchedJobs > 0;
    // Re-weight to whichever signal(s) actually have real data behind
    // them, rather than always dividing by both weights and silently
    // deflating every score when one signal is unavailable (e.g. no
    // career_level set yet, so no peer cohort).
    let raw: number;
    if (hasPeer && hasJob) raw = rec.peerFrac * PEER_WEIGHT + rec.jobFrac * JOB_WEIGHT;
    else if (hasPeer) raw = rec.peerFrac;
    else raw = rec.jobFrac;

    const confidence = Math.round(Math.min(1, raw) * 100);
    if (confidence < MIN_CONFIDENCE) continue;

    const reasons: string[] = [];
    if (rec.peerFrac > 0) reasons.push(`Common among peers at your career level`);
    if (rec.jobFrac > 0) reasons.push(`Frequently requested in job postings matching your profile`);

    results.push({ skillId: rec.skillId, name: rec.name, slug: rec.slug, category: rec.category, confidence, reason: reasons.join(' • ') || 'Trending among similar profiles' });
  }

  return results.sort((a, b) => b.confidence - a.confidence).slice(0, TOP_N);
}
