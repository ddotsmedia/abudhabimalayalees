import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { businesses } from '@/server/db/schema';
import { BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';

const PAGE_SIZE = 12;

// Same contactInfoVisible pattern as Phase 3's members router (see
// src/server/trpc/routers/members.ts) — reused deliberately, not
// reinvented, per Phase 4 task 6.
function toDetail(row: typeof businesses.$inferSelect, isAuthed: boolean) {
  if (isAuthed) return { ...row, contactInfoVisible: true as const };
  return { ...row, phone: null, whatsapp: null, email: null, contactInfoVisible: false as const };
}

export const businessesRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        category: z.enum(BUSINESS_CATEGORY_VALUES).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(businesses.status, 'published')];
      if (input.category) conditions.push(eq(businesses.category, input.category));
      if (input.search) {
        const term = `%${input.search}%`;
        conditions.push(
          or(
            ilike(businesses.name, term),
            ilike(businesses.description, term),
            ilike(businesses.area, term)
          )!
        );
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: businesses.id,
            name: businesses.name,
            logoUrl: businesses.logoUrl,
            category: businesses.category,
            area: businesses.area,
            isFeatured: businesses.isFeatured,
          })
          .from(businesses)
          .where(where)
          .orderBy(desc(businesses.isFeatured), asc(businesses.name))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businesses).where(where),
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
        .from(businesses)
        .where(and(eq(businesses.id, input.id), eq(businesses.status, 'published')))
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      return toDetail(row, !!ctx.session?.user);
    }),
});
