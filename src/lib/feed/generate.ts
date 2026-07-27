import { and, eq, gte, inArray, isNull, or } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, jobs, businesses, events, posts, classifieds, feedItems } from '@/server/db/schema';
import { loadMemberProfile } from '@/lib/recommendations/generate';
import {
  matchJob,
  matchBusiness,
  matchEvent,
  matchPost,
  matchClassified,
  recencyForCreatedAt,
  recencyForUpcoming,
  engagementScore,
  combineFeedScore,
} from './scoring';

// Hyper-Personalization Phase 3.3 task 2 — "generate top 50 items per
// user." Per-type candidate pools are capped generously above that (so
// diversity selection below has enough of each type to choose from),
// the final round-robin merge is what actually enforces 50.
const CANDIDATES_PER_TYPE = 40;
const FEED_SIZE = 50;

const publicMemberWhere = and(eq(members.showOnDirectory, true), eq(members.isPubliclyVisible, true), eq(members.profileVisibility, 'public'));

type FeedType = 'job' | 'business' | 'event' | 'post' | 'classified' | 'announcement';

type ScoredItem = { type: FeedType; itemId: string; score: number; reason: string };

type SharedCandidates = Awaited<ReturnType<typeof loadSharedFeedCandidates>>;

// Loaded ONCE per sweep (not once per member), same "shared candidate
// lists, score per member" approach recommendations.ts's own
// loadSharedCandidates already established.
async function loadSharedFeedCandidates(db: typeof Db, now: Date) {
  const notExpired = or(isNull(jobs.expiresAt), gte(jobs.expiresAt, now));

  const jobRows = await db
    .select({ id: jobs.id, title: jobs.title, skills: jobs.skills, area: jobs.area, industry: jobs.industry, createdAt: jobs.createdAt, views: jobs.views })
    .from(jobs)
    .where(and(eq(jobs.status, 'published'), notExpired));

  const businessRows = await db
    .select({ id: businesses.id, name: businesses.name, category: businesses.category, area: businesses.area, createdAt: businesses.createdAt, views: businesses.views })
    .from(businesses)
    .where(eq(businesses.status, 'published'));

  const eventRows = await db
    .select({ id: events.id, title: events.title, category: events.category, city: events.city, startDate: events.startDate, views: events.views })
    .from(events)
    .where(and(eq(events.status, 'published'), gte(events.startDate, now)));

  // Posts and announcements are the same table, split by category (see
  // enums.ts's own FEED_ITEM_TYPE_VALUES comment).
  const postRows = await db
    .select({ id: posts.id, title: posts.title, excerpt: posts.excerpt, category: posts.category, tags: posts.tags, createdAt: posts.createdAt, views: posts.views })
    .from(posts)
    .where(eq(posts.status, 'published'));

  const classifiedRows = await db
    .select({ id: classifieds.id, title: classifieds.title, description: classifieds.description, category: classifieds.category, uaeArea: classifieds.uaeArea, createdAt: classifieds.createdAt, views: classifieds.viewCount })
    .from(classifieds)
    .where(and(eq(classifieds.status, 'active'), eq(classifieds.needsReview, false)));

  const memberRows = await db.select({ id: members.id }).from(members).where(publicMemberWhere);

  return {
    jobRows,
    businessRows,
    eventRows,
    postRows: postRows.filter((p) => p.category !== 'announcements'),
    announcementRows: postRows.filter((p) => p.category === 'announcements'),
    classifiedRows,
    memberRows,
  };
}

function maxOf(nums: number[]): number {
  return nums.length ? Math.max(...nums) : 0;
}

export async function generateFeedForMember(db: typeof Db, memberId: string, shared?: SharedCandidates): Promise<void> {
  const now = new Date();
  const profile = await loadMemberProfile(db, memberId);
  if (!profile) return;

  const candidates = shared ?? (await loadSharedFeedCandidates(db, now));

  const maxJobViews = maxOf(candidates.jobRows.map((j) => j.views));
  const maxBusinessViews = maxOf(candidates.businessRows.map((b) => b.views));
  const maxEventViews = maxOf(candidates.eventRows.map((e) => e.views));
  const maxPostViews = maxOf(candidates.postRows.map((p) => p.views));
  const maxAnnouncementViews = maxOf(candidates.announcementRows.map((p) => p.views));
  const maxClassifiedViews = maxOf(candidates.classifiedRows.map((c) => c.views));

  function buildReason(matchReasons: string[], recency: number, engagement: number): string {
    const reasons = [...matchReasons];
    if (recency > 0.5) reasons.push('Recently posted');
    if (engagement > 0.5) reasons.push('Popular right now');
    return reasons.join('; ');
  }

  const jobScored: ScoredItem[] = candidates.jobRows.map((j) => {
    const { ratio, reasons } = matchJob(j, profile);
    const recency = recencyForCreatedAt(now, j.createdAt);
    const engagement = engagementScore(j.views, maxJobViews);
    return { type: 'job', itemId: j.id, score: combineFeedScore(ratio, recency, engagement), reason: buildReason(reasons, recency, engagement) };
  });

  const businessScored: ScoredItem[] = candidates.businessRows.map((b) => {
    const { ratio, reasons } = matchBusiness(b, profile);
    const recency = recencyForCreatedAt(now, b.createdAt);
    const engagement = engagementScore(b.views, maxBusinessViews);
    return { type: 'business', itemId: b.id, score: combineFeedScore(ratio, recency, engagement), reason: buildReason(reasons, recency, engagement) };
  });

  const eventScored: ScoredItem[] = candidates.eventRows.map((e) => {
    const { ratio, reasons } = matchEvent(e, profile);
    const recency = recencyForUpcoming(now, e.startDate);
    const engagement = engagementScore(e.views, maxEventViews);
    return { type: 'event', itemId: e.id, score: combineFeedScore(ratio, recency, engagement), reason: buildReason(reasons, recency, engagement) };
  });

  const postScored: ScoredItem[] = candidates.postRows.map((p) => {
    const { ratio, reasons } = matchPost(p, profile);
    const recency = recencyForCreatedAt(now, p.createdAt);
    const engagement = engagementScore(p.views, maxPostViews);
    return { type: 'post', itemId: p.id, score: combineFeedScore(ratio, recency, engagement), reason: buildReason(reasons, recency, engagement) };
  });

  const announcementScored: ScoredItem[] = candidates.announcementRows.map((p) => {
    const { ratio, reasons } = matchPost(p, profile);
    const recency = recencyForCreatedAt(now, p.createdAt);
    const engagement = engagementScore(p.views, maxAnnouncementViews);
    return { type: 'announcement', itemId: p.id, score: combineFeedScore(ratio, recency, engagement), reason: buildReason(reasons, recency, engagement) };
  });

  const classifiedScored: ScoredItem[] = candidates.classifiedRows.map((c) => {
    const { ratio, reasons } = matchClassified(c, profile);
    const recency = recencyForCreatedAt(now, c.createdAt);
    const engagement = engagementScore(c.views, maxClassifiedViews);
    return { type: 'classified', itemId: c.id, score: combineFeedScore(ratio, recency, engagement), reason: buildReason(reasons, recency, engagement) };
  });

  const buckets: ScoredItem[][] = [jobScored, businessScored, eventScored, postScored, announcementScored, classifiedScored].map((bucket) =>
    bucket
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, CANDIDATES_PER_TYPE)
  );

  const selected = roundRobinMerge(buckets, FEED_SIZE);
  await upsertAndPrune(db, memberId, selected);
}

// Task 2's own "diversity (mix item types)" — a round-robin merge takes
// one item from each non-empty type bucket in turn (each bucket already
// sorted best-first), so the top of the feed can't be dominated by
// whichever type happens to have the most/highest-scoring candidates
// this sweep, while every type's own best items still surface earliest
// within that type's own turn. Simpler and more predictable than a
// fixed per-type quota, which would either waste slots on types with
// too few real candidates or need its own leftover-redistribution logic.
function roundRobinMerge(buckets: ScoredItem[][], limit: number): ScoredItem[] {
  const result: ScoredItem[] = [];
  const cursors = buckets.map(() => 0);
  let remaining = buckets.reduce((sum, b) => sum + b.length, 0);
  while (result.length < limit && remaining > 0) {
    for (let i = 0; i < buckets.length && result.length < limit; i++) {
      const cursor = cursors[i];
      if (cursor >= buckets[i].length) continue;
      result.push(buckets[i][cursor]);
      cursors[i] = cursor + 1;
      remaining--;
    }
  }
  return result;
}

async function upsertAndPrune(db: typeof Db, memberId: string, selected: ScoredItem[]): Promise<void> {
  for (const item of selected) {
    await db
      .insert(feedItems)
      .values({ memberId, itemType: item.type, itemId: item.itemId, relevanceScore: item.score.toFixed(2), reason: item.reason || null })
      .onConflictDoUpdate({
        target: [feedItems.memberId, feedItems.itemType, feedItems.itemId],
        set: { relevanceScore: item.score.toFixed(2), reason: item.reason || null },
      });
  }

  // Unlike recommendations.ts's dismissed-aware pruning, every row not
  // in this sweep's fresh top-50 selection is removed regardless of
  // `seenAt` — the feed is a rolling daily digest (task 4), not a
  // durably-curated list a member prunes over time. See feed-items.ts's
  // own header comment.
  const selectedIds = selected.map((s) => `${s.type}:${s.itemId}`);
  const existing = await db.select({ id: feedItems.id, itemType: feedItems.itemType, itemId: feedItems.itemId }).from(feedItems).where(eq(feedItems.memberId, memberId));
  const staleIds = existing.filter((row) => !selectedIds.includes(`${row.itemType}:${row.itemId}`)).map((row) => row.id);
  if (staleIds.length) {
    await db.delete(feedItems).where(inArray(feedItems.id, staleIds));
  }
}

// Hyper-Personalization Phase 3.3 task 4 — the daily BullMQ sweep.
// Shared candidate lists are loaded once and reused across every
// member, same reasoning as recommendations.ts's own all-members sweep.
export async function generateFeedForAllMembers(db: typeof Db): Promise<{ membersProcessed: number }> {
  const now = new Date();
  const shared = await loadSharedFeedCandidates(db, now);
  for (const member of shared.memberRows) {
    await generateFeedForMember(db, member.id, shared);
  }
  return { membersProcessed: shared.memberRows.length };
}
