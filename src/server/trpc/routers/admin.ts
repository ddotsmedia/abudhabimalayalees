import { count } from 'drizzle-orm';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { members, businesses, jobs, galleryImages, events } from '@/server/db/schema';

// Counts span every domain table, so this lives on its own router rather
// than being bolted onto one of members/businesses/jobs/gallery/events.
export const adminRouter = createTRPCRouter({
  dashboardCounts: adminProcedure.query(async ({ ctx }) => {
    const [[membersTotal], [businessesTotal], [jobsTotal], [galleryTotal], [eventsTotal]] = await Promise.all([
      ctx.db.select({ total: count() }).from(members),
      ctx.db.select({ total: count() }).from(businesses),
      ctx.db.select({ total: count() }).from(jobs),
      ctx.db.select({ total: count() }).from(galleryImages),
      ctx.db.select({ total: count() }).from(events),
    ]);

    return {
      members: membersTotal?.total ?? 0,
      businesses: businessesTotal?.total ?? 0,
      jobs: jobsTotal?.total ?? 0,
      galleryImages: galleryTotal?.total ?? 0,
      events: eventsTotal?.total ?? 0,
    };
  }),
});
