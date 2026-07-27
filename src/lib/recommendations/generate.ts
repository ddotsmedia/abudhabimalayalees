import { and, eq, gte, inArray, isNull, or } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import {
  members,
  memberSkills,
  skills,
  jobs,
  businesses,
  events,
  profileEngagementMetrics,
  recommendations,
} from '@/server/db/schema';
import { scoreJob, scoreBusiness, scoreConnection, scoreEvent, type MemberProfileForScoring } from './scoring';

const LIMIT_PER_TYPE = 10;

const publicMemberWhere = and(eq(members.showOnDirectory, true), eq(members.isPubliclyVisible, true), eq(members.profileVisibility, 'public'));

type SharedCandidates = Awaited<ReturnType<typeof loadSharedCandidates>>;

// Hyper-Personalization Phase 3.1 task 4 — loaded ONCE per sweep (not
// once per member) so the daily all-members cron and the per-save
// single-member recompute share the same shape without an N+1 refetch;
// same "load shared candidate lists once, score per member" approach
// Registration Phase 7.4's discoveryRouter already established.
async function loadSharedCandidates(db: typeof Db, now: Date) {
  const notExpired = or(isNull(jobs.expiresAt), gte(jobs.expiresAt, now));

  const jobRows = await db
    .select({ id: jobs.id, title: jobs.title, skills: jobs.skills, area: jobs.area, industry: jobs.industry, createdAt: jobs.createdAt })
    .from(jobs)
    .where(and(eq(jobs.status, 'published'), notExpired));

  const businessRows = await db
    .select({ id: businesses.id, name: businesses.name, category: businesses.category, area: businesses.area, createdAt: businesses.createdAt })
    .from(businesses)
    .where(eq(businesses.status, 'published'));

  const eventRows = await db
    .select({ id: events.id, title: events.title, category: events.category, city: events.city, startDate: events.startDate })
    .from(events)
    .where(and(eq(events.status, 'published'), gte(events.startDate, now)));

  const memberRows = await db
    .select({ id: members.id, uaeArea: members.uaeArea, occupation: members.occupation, careerLevel: members.careerLevel })
    .from(members)
    .where(publicMemberWhere);

  const memberIds = memberRows.map((m) => m.id);
  const skillRows = memberIds.length
    ? await db
        .select({ memberId: memberSkills.memberId, name: skills.name })
        .from(memberSkills)
        .innerJoin(skills, eq(memberSkills.skillId, skills.id))
        .where(inArray(memberSkills.memberId, memberIds))
    : [];
  const skillNamesByMember = new Map<string, string[]>();
  for (const row of skillRows) {
    if (!skillNamesByMember.has(row.memberId)) skillNamesByMember.set(row.memberId, []);
    skillNamesByMember.get(row.memberId)!.push(row.name);
  }

  const engagementRows = memberIds.length
    ? await db.select({ memberId: profileEngagementMetrics.memberId, lastLogin: profileEngagementMetrics.lastLogin }).from(profileEngagementMetrics).where(inArray(profileEngagementMetrics.memberId, memberIds))
    : [];
  const lastLoginByMember = new Map(engagementRows.map((r) => [r.memberId, r.lastLogin]));

  return { jobRows, businessRows, eventRows, memberRows, skillNamesByMember, lastLoginByMember };
}

// Exported (was module-private) so Hyper-Personalization Phase 3.3's
// feed generation (src/lib/feed/generate.ts) can reuse this exact
// member-profile shape/query instead of a second, independently-
// drifting copy.
export async function loadMemberProfile(db: typeof Db, memberId: string): Promise<(MemberProfileForScoring & { careerLevel: string | null }) | null> {
  const [row] = await db
    .select({ uaeArea: members.uaeArea, occupation: members.occupation, company: members.company, interestsAreas: members.interestsAreas, careerLevel: members.careerLevel })
    .from(members)
    .where(eq(members.id, memberId))
    .limit(1);
  if (!row) return null;
  const skillRows = await db
    .select({ name: skills.name })
    .from(memberSkills)
    .innerJoin(skills, eq(memberSkills.skillId, skills.id))
    .where(eq(memberSkills.memberId, memberId));
  return { ...row, skillNames: skillRows.map((s) => s.name) };
}

export async function generateRecommendationsForMember(db: typeof Db, memberId: string, shared?: SharedCandidates): Promise<void> {
  const now = new Date();
  const profile = await loadMemberProfile(db, memberId);
  if (!profile) return;

  const candidates = shared ?? (await loadSharedCandidates(db, now));

  const jobScored = candidates.jobRows.map((j) => {
    const { score, reasons } = scoreJob(j, profile, now);
    return { targetId: j.id, score, reason: reasons.join('; ') };
  });

  const businessScored = candidates.businessRows.map((b) => {
    const { score, reasons } = scoreBusiness(b, profile, now);
    return { targetId: b.id, score, reason: reasons.join('; ') };
  });

  const eventScored = candidates.eventRows.map((e) => {
    const { score, reasons } = scoreEvent(e, profile, now);
    return { targetId: e.id, score, reason: reasons.join('; ') };
  });

  const connectionScored = candidates.memberRows
    .filter((m) => m.id !== memberId)
    .map((m) => {
      const { score, reasons } = scoreConnection(
        {
          uaeArea: m.uaeArea,
          occupation: m.occupation,
          careerLevel: m.careerLevel,
          skillNames: candidates.skillNamesByMember.get(m.id) ?? [],
          daysSinceLogin: (() => {
            const lastLogin = candidates.lastLoginByMember.get(m.id);
            return lastLogin ? (now.getTime() - lastLogin.getTime()) / 86_400_000 : null;
          })(),
        },
        profile,
      );
      return { targetId: m.id, score, reason: reasons.join('; ') };
    });

  await pruneAndUpsert(db, memberId, 'job', jobScored);
  await pruneAndUpsert(db, memberId, 'business', businessScored);
  await pruneAndUpsert(db, memberId, 'event', eventScored);
  await pruneAndUpsert(db, memberId, 'connection', connectionScored);
}

async function pruneAndUpsert(
  db: typeof Db,
  memberId: string,
  type: 'job' | 'business' | 'connection' | 'event',
  scored: { targetId: string; score: number; reason: string }[],
): Promise<void> {
  const top = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, LIMIT_PER_TYPE);

  for (const item of top) {
    await db
      .insert(recommendations)
      .values({ memberId, type, targetId: item.targetId, score: item.score.toFixed(2), reason: item.reason })
      .onConflictDoUpdate({
        target: [recommendations.memberId, recommendations.type, recommendations.targetId],
        set: { score: item.score.toFixed(2), reason: item.reason },
      });
  }

  const topIds = top.map((t) => t.targetId);
  const existing = await db
    .select({ id: recommendations.id, targetId: recommendations.targetId })
    .from(recommendations)
    .where(and(eq(recommendations.memberId, memberId), eq(recommendations.type, type), eq(recommendations.dismissed, false)));
  const staleIds = existing.filter((row) => !topIds.includes(row.targetId)).map((row) => row.id);
  if (staleIds.length) {
    await db.delete(recommendations).where(inArray(recommendations.id, staleIds));
  }
}

// Hyper-Personalization Phase 3.1 task 4 — the daily BullMQ sweep.
// Shared candidate lists are loaded once and reused across every
// member, not refetched per member.
export async function generateRecommendationsForAllMembers(db: typeof Db): Promise<{ membersProcessed: number }> {
  const now = new Date();
  const shared = await loadSharedCandidates(db, now);
  for (const member of shared.memberRows) {
    await generateRecommendationsForMember(db, member.id, shared);
  }
  return { membersProcessed: shared.memberRows.length };
}
