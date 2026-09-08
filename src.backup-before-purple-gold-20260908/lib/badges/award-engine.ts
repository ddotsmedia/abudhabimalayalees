import { and, eq, gt, isNull, or, sql, count } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { badges, memberBadges, members, classifieds, businessReviews, classifiedRatings, conversations, sellerPerformance, businesses, jobs, events, verificationBadges, memberSkills, profileEngagementMetrics } from '@/server/db/schema';
import type { BadgeCriteria } from './criteria';

const notExpired = or(isNull(verificationBadges.expiresAt), gt(verificationBadges.expiresAt, new Date()));

type Ids = { userId: string; memberId: string };

type RawSignals = {
  classifiedsCount: number;
  reviewsWrittenCount: number;
  businessOwnerCount: number;
  jobsPostedCount: number;
  eventsOrganizedCount: number;
  verifiedTypes: Set<string>;
  sellerAvgRating: number;
  sellerTotalRatings: number;
  conversationPartnersAny: number;
  conversationPartnersSeller: number;
  earlyAdopterRank: number;
  profileCompletenessScore: number;
  skillsCount: number;
  accountAgeDays: number;
  daysSinceLogin: number | null;
};

// Profile Enhancement Phase 2.6 task 4 — one round of real queries per
// (member, check), shared across all 15 badges' criteria evaluation
// rather than re-querying per badge (this function is called from
// several routers' mutations — see BLOCKERS.md for the list — so
// keeping it to one batch of queries matters for those hot paths).
async function loadRawSignals(db: typeof Db, { userId, memberId }: Ids): Promise<RawSignals> {
  const [
    [{ value: classifiedsCount }],
    [{ value: classifiedRatingsWritten }],
    [{ value: businessReviewsWritten }],
    [{ value: businessOwnerCount }],
    [{ value: jobsPostedCount }],
    [{ value: eventsOrganizedCount }],
    verifiedRows,
    [sellerRow],
    conversationsAsBuyer,
    conversationsAsSeller,
    [{ rank: earlyAdopterRank }],
    [memberRow],
    [{ value: skillsCount }],
    [engagementRow],
  ] = await Promise.all([
    db.select({ value: count() }).from(classifieds).where(eq(classifieds.posterId, userId)),
    db.select({ value: count() }).from(classifiedRatings).where(eq(classifiedRatings.reviewerId, userId)),
    db.select({ value: count() }).from(businessReviews).where(eq(businessReviews.reviewerId, userId)),
    db.select({ value: count() }).from(businesses).where(eq(businesses.ownerId, userId)),
    db.select({ value: count() }).from(jobs).where(eq(jobs.posterId, userId)),
    db.select({ value: count() }).from(events).where(eq(events.organizerId, userId)),
    db.select({ badgeType: verificationBadges.badgeType }).from(verificationBadges).where(and(eq(verificationBadges.userId, userId), notExpired)),
    db.select({ avgRating: sellerPerformance.avgRating, totalRatings: sellerPerformance.totalRatings }).from(sellerPerformance).where(eq(sellerPerformance.sellerId, userId)).limit(1),
    db.select({ counterpart: conversations.sellerId }).from(conversations).where(eq(conversations.buyerId, userId)),
    db.select({ counterpart: conversations.buyerId }).from(conversations).where(eq(conversations.sellerId, userId)),
    // `::int`, not bare `count(*) + 1` — Postgres `count()` is `bigint`,
    // which postgres-js otherwise hands back as a JS `bigint` (breaks
    // `<=` comparisons against a plain `number` below without an
    // explicit cast, same reasoning analytics.ts's own raw queries
    // already cast `avg_price`/etc. to `::float`).
    db.execute<{ rank: number }>(sql`select (count(*) + 1)::int as rank from ${members} where ${members.createdAt} < (select created_at from ${members} where id = ${memberId})`),
    db.select({ createdAt: members.createdAt, profileCompletenessScore: members.profileCompletenessScore }).from(members).where(eq(members.id, memberId)).limit(1),
    db.select({ value: count() }).from(memberSkills).where(eq(memberSkills.memberId, memberId)),
    db.select({ lastLogin: profileEngagementMetrics.lastLogin }).from(profileEngagementMetrics).where(eq(profileEngagementMetrics.memberId, memberId)).limit(1),
  ]);

  const now = Date.now();
  const accountAgeDays = memberRow ? (now - memberRow.createdAt.getTime()) / 86_400_000 : 0;
  const daysSinceLogin = engagementRow?.lastLogin ? (now - engagementRow.lastLogin.getTime()) / 86_400_000 : null;

  return {
    classifiedsCount,
    reviewsWrittenCount: classifiedRatingsWritten + businessReviewsWritten,
    businessOwnerCount,
    jobsPostedCount,
    eventsOrganizedCount,
    verifiedTypes: new Set(verifiedRows.map((r) => r.badgeType)),
    sellerAvgRating: sellerRow?.avgRating ?? 0,
    sellerTotalRatings: sellerRow?.totalRatings ?? 0,
    conversationPartnersAny: new Set([...conversationsAsBuyer.map((r) => r.counterpart), ...conversationsAsSeller.map((r) => r.counterpart)]).size,
    conversationPartnersSeller: new Set(conversationsAsSeller.map((r) => r.counterpart)).size,
    earlyAdopterRank: earlyAdopterRank ?? Number.MAX_SAFE_INTEGER,
    profileCompletenessScore: memberRow?.profileCompletenessScore ?? 0,
    skillsCount,
    accountAgeDays,
    daysSinceLogin,
  };
}

export type BadgeSignalResult = { current: number; target: number; met: boolean };

export function evaluateCriteria(criteria: BadgeCriteria, s: RawSignals): BadgeSignalResult {
  switch (criteria.type) {
    case 'verification_badges': {
      const current = criteria.requires.filter((r) => s.verifiedTypes.has(r)).length;
      return { current, target: criteria.requires.length, met: current >= criteria.requires.length };
    }
    case 'classifieds_count':
      return { current: s.classifiedsCount, target: criteria.threshold, met: s.classifiedsCount >= criteria.threshold };
    case 'reviews_written':
      return { current: s.reviewsWrittenCount, target: criteria.threshold, met: s.reviewsWrittenCount >= criteria.threshold };
    case 'conversation_partners': {
      const current = criteria.role === 'seller' ? s.conversationPartnersSeller : s.conversationPartnersAny;
      return { current, target: criteria.threshold, met: current >= criteria.threshold };
    }
    case 'seller_rating':
      return {
        current: s.sellerAvgRating,
        target: criteria.minAvgRating,
        met: s.sellerAvgRating >= criteria.minAvgRating && s.sellerTotalRatings >= criteria.minRatings,
      };
    case 'business_owner':
      return { current: s.businessOwnerCount, target: criteria.threshold, met: s.businessOwnerCount >= criteria.threshold };
    case 'jobs_posted':
      return { current: s.jobsPostedCount, target: criteria.threshold, met: s.jobsPostedCount >= criteria.threshold };
    case 'events_organized':
      return { current: s.eventsOrganizedCount, target: criteria.threshold, met: s.eventsOrganizedCount >= criteria.threshold };
    case 'early_adopter':
      return { current: s.earlyAdopterRank, target: criteria.rank, met: s.earlyAdopterRank <= criteria.rank };
    case 'profile_completeness':
      return { current: s.profileCompletenessScore, target: criteria.threshold, met: s.profileCompletenessScore >= criteria.threshold };
    case 'skills_count':
      return { current: s.skillsCount, target: criteria.threshold, met: s.skillsCount >= criteria.threshold };
    case 'active_recency': {
      const ageMet = s.accountAgeDays >= criteria.minAccountAgeDays;
      const recentMet = s.daysSinceLogin != null && s.daysSinceLogin <= criteria.maxDaysSinceLogin;
      return { current: (ageMet ? 1 : 0) + (recentMet ? 1 : 0), target: 2, met: ageMet && recentMet };
    }
    case 'total_activities': {
      const current = s.classifiedsCount + s.reviewsWrittenCount + s.jobsPostedCount + s.eventsOrganizedCount + s.businessOwnerCount;
      return { current, target: criteria.threshold, met: current >= criteria.threshold };
    }
  }
}

// Profile Enhancement Phase 2.6 task 3/4 — the actual award action.
// Idempotent (`onConflictDoNothing` on the (member, badge) unique
// constraint) so calling it repeatedly, or from multiple mutations in
// quick succession, never double-awards or throws.
export async function checkAndAwardBadges(db: typeof Db, ids: Ids) {
  const [allBadges, earnedRows, signals] = await Promise.all([
    db.select().from(badges),
    db.select({ badgeId: memberBadges.badgeId }).from(memberBadges).where(eq(memberBadges.memberId, ids.memberId)),
    loadRawSignals(db, ids),
  ]);

  const earnedIds = new Set(earnedRows.map((r) => r.badgeId));
  const newlyQualified = allBadges
    .filter((b) => !earnedIds.has(b.id))
    .map((b) => ({ badge: b, result: evaluateCriteria(b.criteria, signals) }))
    .filter((x) => x.result.met);

  if (newlyQualified.length === 0) return [];

  const inserted = await db
    .insert(memberBadges)
    .values(newlyQualified.map(({ badge, result }) => ({ memberId: ids.memberId, badgeId: badge.id, metadata: result })))
    .onConflictDoNothing({ target: [memberBadges.memberId, memberBadges.badgeId] })
    .returning();

  return inserted.map((row) => ({ ...row, badge: newlyQualified.find((x) => x.badge.id === row.badgeId)!.badge }));
}

// Profile Enhancement Phase 2.6 task 4 — "on key actions (post, review,
// profile update), check if user qualifies for new badges." A thin,
// self-resolving wrapper so each call site (classifieds.create,
// classifieds.addRating, businesses.registerBusiness,
// businesses.submitReview, jobs.create, events.create — see
// BLOCKERS.md for why this specific set and not literally every
// mutation in the app) is a single `await` with no member-lookup
// boilerplate of its own, and a badge-engine failure (or a caller with
// no member row yet — e.g. an account that posted a job without ever
// completing /complete-profile) never breaks the real mutation it's
// attached to.
export async function awardBadgesForUser(db: typeof Db, userId: string): Promise<void> {
  try {
    const [memberRow] = await db.select({ id: members.id }).from(members).where(eq(members.userId, userId)).limit(1);
    if (!memberRow) return;
    await checkAndAwardBadges(db, { userId, memberId: memberRow.id });
  } catch (err) {
    console.error('[badges] awardBadgesForUser failed', err);
  }
}

export async function getBadgeProgress(db: typeof Db, ids: Ids) {
  const [allBadges, earnedRows, signals] = await Promise.all([
    db.select().from(badges),
    db.select({ badgeId: memberBadges.badgeId, earnedAt: memberBadges.earnedAt }).from(memberBadges).where(eq(memberBadges.memberId, ids.memberId)),
    loadRawSignals(db, ids),
  ]);
  const earnedMap = new Map(earnedRows.map((r) => [r.badgeId, r.earnedAt]));

  return allBadges.map((badge) => {
    const result = evaluateCriteria(badge.criteria, signals);
    const earnedAt = earnedMap.get(badge.id) ?? null;
    return { badge, earned: earnedAt != null, earnedAt, current: result.current, target: result.target };
  });
}
