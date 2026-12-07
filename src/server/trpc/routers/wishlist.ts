import { z } from 'zod';
import { and, desc, eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { wishlists } from '@/server/db/schema/wishlists';
import { businesses } from '@/server/db/schema/businesses';

const idInput = z.object({ id: z.string().uuid() });

// Saved businesses ("wishlist"). Every procedure is scoped to the signed-in user: there is no
// user id input, so one member can never read or change another member's list.
export const wishlistRouter = createTRPCRouter({
  // Idempotent: adding an already-saved business is a no-op. Only published businesses can be saved.
  add: protectedProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    const [biz] = await ctx.db
      .select({ id: businesses.id })
      .from(businesses)
      .where(and(eq(businesses.id, input.id), eq(businesses.status, 'published')))
      .limit(1);
    if (!biz) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    await ctx.db.insert(wishlists).values({ userId: ctx.userId, businessId: input.id }).onConflictDoNothing();
    return { saved: true as const };
  }),

  remove: protectedProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    await ctx.db.delete(wishlists).where(and(eq(wishlists.userId, ctx.userId), eq(wishlists.businessId, input.id)));
    return { saved: false as const };
  }),

  // Newest first. Businesses that were unpublished since saving are hidden (not leaked), not deleted.
  all: protectedProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        id: wishlists.id,
        businessId: wishlists.businessId,
        createdAt: wishlists.createdAt,
        name: businesses.name,
        description: businesses.description,
        category: businesses.category,
      })
      .from(wishlists)
      .innerJoin(businesses, eq(businesses.id, wishlists.businessId))
      .where(and(eq(wishlists.userId, ctx.userId), eq(businesses.status, 'published')))
      .orderBy(desc(wishlists.createdAt)),
  ),

  // Ids of every saved business — one cheap query shared by all heart buttons on a page.
  ids: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.select({ businessId: wishlists.businessId }).from(wishlists).where(eq(wishlists.userId, ctx.userId));
    return rows.map((r) => r.businessId);
  }),

  is: protectedProcedure.input(idInput).query(async ({ ctx, input }) => {
    const [row] = await ctx.db
      .select({ id: wishlists.id })
      .from(wishlists)
      .where(and(eq(wishlists.userId, ctx.userId), eq(wishlists.businessId, input.id)))
      .limit(1);
    return Boolean(row);
  }),
});
