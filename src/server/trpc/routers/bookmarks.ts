import { z } from 'zod';
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { bookmarks, jobs, events, posts } from '@/server/db/schema';

const CONTENT_TYPE_VALUES = ['job', 'event', 'news'] as const;
type ContentType = (typeof CONTENT_TYPE_VALUES)[number];

// Phase 1 Bookmarks — same toggle/getMyFavoriteIds/getMyFavorites shape
// as businesses.ts's own toggleFavorite/getMyFavoriteIds/getMyFavorites,
// generalized across the 3 target columns instead of one. `column()`
// picks the right nullable FK column for a given contentType so the
// rest of each procedure reads the same regardless of type.
function column(contentType: ContentType) {
  if (contentType === 'job') return bookmarks.jobId;
  if (contentType === 'event') return bookmarks.eventId;
  return bookmarks.newsId;
}

export const bookmarksRouter = createTRPCRouter({
  toggle: protectedProcedure
    .input(z.object({ contentType: z.enum(CONTENT_TYPE_VALUES), contentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const col = column(input.contentType);
      const [existing] = await ctx.db
        .select({ id: bookmarks.id })
        .from(bookmarks)
        .where(and(eq(bookmarks.userId, ctx.userId), eq(col, input.contentId)))
        .limit(1);

      if (existing) {
        await ctx.db.delete(bookmarks).where(eq(bookmarks.id, existing.id));
        return { bookmarked: false };
      }

      await ctx.db.insert(bookmarks).values({
        userId: ctx.userId,
        jobId: input.contentType === 'job' ? input.contentId : null,
        eventId: input.contentType === 'event' ? input.contentId : null,
        newsId: input.contentType === 'news' ? input.contentId : null,
      });
      return { bookmarked: true };
    }),

  // Card-level "is this bookmarked" lookup — one call per page (React
  // Query dedupes identical query key+input across every card that
  // mounts it, same sharing behavior this app's NotificationToastLayer
  // comment already documents), not one call per card.
  getMyBookmarkIds: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ jobId: bookmarks.jobId, eventId: bookmarks.eventId, newsId: bookmarks.newsId })
      .from(bookmarks)
      .where(eq(bookmarks.userId, ctx.userId));
    return {
      jobIds: rows.map((r) => r.jobId).filter((id): id is string => id !== null),
      eventIds: rows.map((r) => r.eventId).filter((id): id is string => id !== null),
      newsIds: rows.map((r) => r.newsId).filter((id): id is string => id !== null),
    };
  }),

  // Backing /dashboard/my-bookmarks — 3 separate joined queries (one
  // per target table) rather than one polymorphic query, since each
  // target has a different card shape; the page merges + sorts them by
  // bookmarkedAt itself.
  getMyBookmarks: protectedProcedure.query(async ({ ctx }) => {
    const [jobRows, eventRows, newsRows] = await Promise.all([
      ctx.db
        .select({
          bookmarkedAt: bookmarks.createdAt,
          id: jobs.id,
          title: jobs.title,
          company: jobs.company,
          area: jobs.area,
          employmentType: jobs.employmentType,
          remoteType: jobs.remoteType,
          industry: jobs.industry,
          salaryMin: jobs.salaryMin,
          salaryMax: jobs.salaryMax,
          salaryCurrency: jobs.salaryCurrency,
          salaryPeriod: jobs.salaryPeriod,
          salaryVisible: jobs.salaryVisible,
          createdAt: jobs.createdAt,
        })
        .from(bookmarks)
        .innerJoin(jobs, eq(jobs.id, bookmarks.jobId))
        .where(and(eq(bookmarks.userId, ctx.userId), isNotNull(bookmarks.jobId)))
        .orderBy(desc(bookmarks.createdAt)),
      ctx.db
        .select({
          bookmarkedAt: bookmarks.createdAt,
          id: events.id,
          title: events.title,
          shortDescription: events.shortDescription,
          category: events.category,
          startDate: events.startDate,
          venue: events.venue,
          city: events.city,
          featuredImage: events.featuredImage,
          isFree: events.isFree,
          priceAmount: events.priceAmount,
          priceCurrency: events.priceCurrency,
        })
        .from(bookmarks)
        .innerJoin(events, eq(events.id, bookmarks.eventId))
        .where(and(eq(bookmarks.userId, ctx.userId), isNotNull(bookmarks.eventId)))
        .orderBy(desc(bookmarks.createdAt)),
      ctx.db
        .select({
          bookmarkedAt: bookmarks.createdAt,
          id: posts.id,
          slug: posts.slug,
          title: posts.title,
          excerpt: posts.excerpt,
          category: posts.category,
          featuredImage: posts.featuredImage,
          publishedAt: posts.publishedAt,
        })
        .from(bookmarks)
        .innerJoin(posts, eq(posts.id, bookmarks.newsId))
        .where(and(eq(bookmarks.userId, ctx.userId), isNotNull(bookmarks.newsId)))
        .orderBy(desc(bookmarks.createdAt)),
    ]);

    return { jobs: jobRows, events: eventRows, news: newsRows };
  }),
});
