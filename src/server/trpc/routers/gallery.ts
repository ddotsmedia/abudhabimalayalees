import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { galleryImages } from '@/server/db/schema';

const PAGE_SIZE = 24;

export const galleryRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        tag: z.string().trim().min(1).max(60).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(galleryImages.isPublished, true)];
      if (input.tag) {
        conditions.push(sql`${galleryImages.tags} @> ARRAY[${input.tag}]::text[]`);
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: galleryImages.id,
            title: galleryImages.title,
            caption: galleryImages.caption,
            url: galleryImages.url,
            tags: galleryImages.tags,
            takenAt: galleryImages.takenAt,
            createdAt: galleryImages.createdAt,
          })
          .from(galleryImages)
          .where(where)
          .orderBy(desc(galleryImages.takenAt), desc(galleryImages.createdAt))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(galleryImages).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows,
        page: input.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(galleryImages)
        .where(and(eq(galleryImages.id, input.id), eq(galleryImages.isPublished, true)))
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Image not found' });

      return row;
    }),
});
