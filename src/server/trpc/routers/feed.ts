import { publicMemberWhere } from '@/lib/member-privacy';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure, publicProcedure } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { members, feedItems, jobs, businesses, events, posts, classifieds, achievementMilestones, businessReviews } from '@/server/db/schema';
import { FEED_ITEM_TYPE_VALUES } from '@/server/db/schema/enums';

// Hyper-Personalization Phase 3.3 — task 5's own literal "infinite
// scroll" implies a smallish page size fetched repeatedly, not
// `recommendations`' own page-of-10-with-Previous/Next — kept the same
// 10 either way since that's this app's own established default list
// page size (see RECOMMENDATIONS_PAGE_SIZE in members.ts).
const FEED_PAGE_SIZE = 10;

async function findMemberId(db: typeof Db, userId: string): Promise<string | null> {
  const [row] = await db.select({ id: members.id }).from(members).where(eq(members.userId, userId)).limit(1);
  return row?.id ?? null;
}

export const feedRouter = createTRPCRouter({
  // Task 5's own literal "infinite scroll" maps directly onto tRPC/
  // React Query's own `useInfiniteQuery` convention (a `cursor` input +
  // a returned `nextCursor`) — used here instead of `recommendations`'
  // own manual page-number input, since that idiomatic shape is what
  // lets the client accumulate pages without a `setState`-in-effect
  // pattern (this app's eslint config rejects that, same wall Phase
  // 8.1/8.3 already hit). The cursor is just the 1-based page number
  // under the hood, not a real opaque/keyset cursor — this table has no
  // stable secondary sort key to keyset off, and the member's total
  // feed size (50 by construction) is small enough that offset
  // pagination is not a real performance concern.
  getPersonalizedFeed: protectedProcedure
    .input(
      z.object({
        type: z.enum(FEED_ITEM_TYPE_VALUES).optional(),
        cursor: z.number().int().min(1).default(1),
      })
    )
    .query(async ({ ctx, input }) => {
      const memberId = await findMemberId(ctx.db, ctx.userId);
      if (!memberId) return { items: [], nextCursor: null as number | null };

      const where = input.type ? and(eq(feedItems.memberId, memberId), eq(feedItems.itemType, input.type)) : eq(feedItems.memberId, memberId);

      const rows = await ctx.db
        .select()
        .from(feedItems)
        .where(where)
        .orderBy(desc(feedItems.relevanceScore), desc(feedItems.createdAt))
        .limit(FEED_PAGE_SIZE + 1)
        .offset((input.cursor - 1) * FEED_PAGE_SIZE);

      const hasMore = rows.length > FEED_PAGE_SIZE;
      const page = rows.slice(0, FEED_PAGE_SIZE);

      const idsOf = (t: (typeof FEED_ITEM_TYPE_VALUES)[number]) => page.filter((r) => r.itemType === t).map((r) => r.itemId);
      const jobIds = idsOf('job');
      const businessIds = idsOf('business');
      const eventIds = idsOf('event');
      // 'post' and 'announcement' both live in the `posts` table (see
      // enums.ts's own FEED_ITEM_TYPE_VALUES comment) — fetched with one
      // combined id list, not two separate queries against the same table.
      const postIds = [...idsOf('post'), ...idsOf('announcement')];
      const classifiedIds = idsOf('classified');

      const [jobRows, businessRows, eventRows, postRows, classifiedRows] = await Promise.all([
        jobIds.length ? ctx.db.select({ id: jobs.id, title: jobs.title, company: jobs.company, area: jobs.area }).from(jobs).where(inArray(jobs.id, jobIds)) : Promise.resolve([]),
        businessIds.length
          ? ctx.db.select({ id: businesses.id, name: businesses.name, logoUrl: businesses.logoUrl, category: businesses.category }).from(businesses).where(inArray(businesses.id, businessIds))
          : Promise.resolve([]),
        eventIds.length ? ctx.db.select({ id: events.id, title: events.title, startDate: events.startDate, city: events.city }).from(events).where(inArray(events.id, eventIds)) : Promise.resolve([]),
        postIds.length
          ? ctx.db.select({ id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, featuredImage: posts.featuredImage, publishedAt: posts.publishedAt }).from(posts).where(inArray(posts.id, postIds))
          : Promise.resolve([]),
        classifiedIds.length
          ? ctx.db.select({ id: classifieds.id, title: classifieds.title, price: classifieds.price, uaeArea: classifieds.uaeArea, photoUrls: classifieds.photoUrls }).from(classifieds).where(inArray(classifieds.id, classifiedIds))
          : Promise.resolve([]),
      ]);

      const jobById = new Map(jobRows.map((r) => [r.id, r]));
      const businessById = new Map(businessRows.map((r) => [r.id, r]));
      const eventById = new Map(eventRows.map((r) => [r.id, r]));
      const postById = new Map(postRows.map((r) => [r.id, r]));
      const classifiedById = new Map(classifiedRows.map((r) => [r.id, r]));

      const items = page
        .map((row) => {
          const target =
            row.itemType === 'job'
              ? jobById.get(row.itemId)
              : row.itemType === 'business'
                ? businessById.get(row.itemId)
                : row.itemType === 'event'
                  ? eventById.get(row.itemId)
                  : row.itemType === 'post' || row.itemType === 'announcement'
                    ? postById.get(row.itemId)
                    : classifiedById.get(row.itemId);
          // An item can vanish between generation and read (deleted,
          // unpublished) — silently dropped rather than shown broken,
          // same "target may no longer exist" posture as
          // getRecommendations.
          if (!target) return null;
          return {
            id: row.id,
            type: row.itemType,
            itemId: row.itemId,
            score: Number(row.relevanceScore),
            reasons: row.reason ? row.reason.split('; ').filter(Boolean) : [],
            seenAt: row.seenAt,
            createdAt: row.createdAt,
            target,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      return { items, nextCursor: hasMore ? input.cursor + 1 : null };
    }),

  // Task 5's infinite-scroll UI marks each card seen once it's actually
  // rendered — a batch call (one per loaded page), not one round-trip
  // per card. Ownership enforced via the WHERE clause itself (memberId
  // must match the caller's own row), same pattern as
  // markRecommendationSeen.
  markSeen: protectedProcedure
    .input(z.object({ ids: z.array(z.string().uuid()).min(1).max(50) }))
    .mutation(async ({ ctx, input }) => {
      const memberId = await findMemberId(ctx.db, ctx.userId);
      if (!memberId) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });
      await ctx.db
        .update(feedItems)
        .set({ seenAt: new Date() })
        .where(and(inArray(feedItems.id, input.ids), eq(feedItems.memberId, memberId)));
      return { ids: input.ids };
    }),

  // Engagement Phase 5, re-prompted — Feature 3's community-feed
  // surface for celebrated milestones. Public (task's own dashboard
  // widget mockup shows this to any signed-in visitor browsing the
  // feed, not gated to the achieving member only) — admin-curated via
  // `admin.markAchievementFeatured`, not every achievement automatically.
  getFeaturedAchievements: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ memberName: members.name, achievement: achievementMilestones.title, icon: achievementMilestones.icon, timestamp: achievementMilestones.createdAt })
      .from(achievementMilestones)
      .innerJoin(members, eq(members.id, achievementMilestones.memberId))
      .where(and(eq(achievementMilestones.isFeatured, true), publicMemberWhere))
      .orderBy(desc(achievementMilestones.createdAt))
      .limit(20);

    return { achievements: rows };
  }),

  // Animations & Real-time Phase 1 — "activity feed" scoped to what's
  // real: this app has no generic "post"/like/comment concept anywhere
  // (checked before writing this — `posts` is admin-authored news/
  // announcements, not member posts), so this is NOT a live comment/
  // like stream. It's a merge of 4 genuinely-timestamped public events
  // this app already has real data for: new published businesses, new
  // published jobs, new approved reviews, and featured achievements
  // (reusing `getFeaturedAchievements`'s own query above rather than a
  // second, differently-curated notion of "achievement" activity).
  // Poll-refreshed by the client, not a fabricated live push — same
  // posture as everything else in this phase. See BLOCKERS.md #244.
  getRecentActivity: publicProcedure.query(async ({ ctx }) => {
    const LIMIT = 8;
    const [recentBusinesses, recentJobs, recentReviews, recentAchievements] = await Promise.all([
      ctx.db
        .select({ id: businesses.id, name: businesses.name, category: businesses.category, createdAt: businesses.createdAt })
        .from(businesses)
        .where(eq(businesses.status, 'published'))
        .orderBy(desc(businesses.createdAt))
        .limit(LIMIT),
      ctx.db
        .select({ id: jobs.id, title: jobs.title, company: jobs.company, createdAt: jobs.createdAt })
        .from(jobs)
        .where(eq(jobs.status, 'published'))
        .orderBy(desc(jobs.createdAt))
        .limit(LIMIT),
      ctx.db
        .select({ id: businessReviews.id, businessId: businessReviews.businessId, businessName: businesses.name, rating: businessReviews.rating, createdAt: businessReviews.createdAt })
        .from(businessReviews)
        .innerJoin(businesses, eq(businesses.id, businessReviews.businessId))
        .where(eq(businessReviews.moderationStatus, 'approved'))
        .orderBy(desc(businessReviews.createdAt))
        .limit(LIMIT),
      ctx.db
        .select({ id: achievementMilestones.id, memberName: members.name, achievement: achievementMilestones.title, icon: achievementMilestones.icon, createdAt: achievementMilestones.createdAt })
        .from(achievementMilestones)
        .innerJoin(members, eq(members.id, achievementMilestones.memberId))
        .where(and(eq(achievementMilestones.isFeatured, true), publicMemberWhere))
        .orderBy(desc(achievementMilestones.createdAt))
        .limit(LIMIT),
    ]);

    type ActivityItem =
      | { type: 'business'; id: string; createdAt: Date; name: string; category: string }
      | { type: 'job'; id: string; createdAt: Date; title: string; company: string }
      | { type: 'review'; id: string; createdAt: Date; businessId: string; businessName: string; rating: number }
      | { type: 'achievement'; id: string; createdAt: Date; memberName: string; achievement: string; icon: string | null };

    const items: ActivityItem[] = [
      ...recentBusinesses.map((b): ActivityItem => ({ type: 'business', id: b.id, createdAt: b.createdAt, name: b.name, category: b.category })),
      ...recentJobs.map((j): ActivityItem => ({ type: 'job', id: j.id, createdAt: j.createdAt, title: j.title, company: j.company })),
      ...recentReviews.map((r): ActivityItem => ({ type: 'review', id: r.id, createdAt: r.createdAt, businessId: r.businessId, businessName: r.businessName, rating: r.rating })),
      ...recentAchievements.map((a): ActivityItem => ({ type: 'achievement', id: a.id, createdAt: a.createdAt, memberName: a.memberName, achievement: a.achievement, icon: a.icon })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return { items: items.slice(0, 20) };
  }),
});
