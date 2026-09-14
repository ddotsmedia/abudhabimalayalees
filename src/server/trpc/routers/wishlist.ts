import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { z } from 'zod';
import { db } from '@/server/db';

export const wishlistRouter = createTRPCRouter({
  add: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ ctx, input }) =>
      db.wishlists.create({
        data: { userId: ctx.user.id, businessId: input.id }
      }).catch(() => null)
    ),
  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ ctx, input }) =>
      db.wishlists.deleteMany({
        where: { userId: ctx.user.id, businessId: input.id }
      })
    ),
  all: protectedProcedure
    .query(({ ctx }) =>
      db.wishlists.findMany({
        where: { userId: ctx.user.id },
        include: { business: true }
      })
    ),
  is: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(({ ctx, input }) =>
      db.wishlists.findFirst({
        where: { userId: ctx.user.id, businessId: input.id }
      }).then(Boolean)
    ),
});
