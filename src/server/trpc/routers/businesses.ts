import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/trpc/trpc';
import { businesses } from '@/server/db/schema';
import { BUSINESS_CATEGORY_VALUES, businessStatusEnum } from '@/server/db/schema/enums';

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;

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

  // Admin-only — role==='admin' enforced by adminProcedure itself (Phase 7
  // task 7). Sees every status (draft + published), not just published.
  //
  // No separate approve/reject moderation queue: checked the legacy
  // Business.js model directly (not just this port) — its `status` enum is
  // exactly ['draft', 'published'], no pending/rejected state, despite the
  // model's own comment calling businesses "admin-curated (added/approved
  // via the admin panel)". So "approval" there just means flipping status
  // to published — adminUpdate exposes that as a normal field edit, no
  // dedicated approve/reject procedure invented (Phase 7 task 5,
  // BLOCKERS.md).
  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = input.search
        ? or(ilike(businesses.name, `%${input.search}%`), ilike(businesses.area, `%${input.search}%`))
        : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(businesses)
          .where(where)
          .orderBy(desc(businesses.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businesses).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows,
        page: input.page,
        pageSize: ADMIN_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
      };
    }),

  adminUpdate: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().trim().min(1).max(200).optional(),
        category: z.enum(BUSINESS_CATEGORY_VALUES).optional(),
        description: z.string().trim().max(4000).nullable().optional(),
        logoUrl: z.string().trim().max(2000).nullable().optional(),
        phone: z.string().trim().max(40).nullable().optional(),
        whatsapp: z.string().trim().max(40).nullable().optional(),
        email: z.string().trim().email().nullable().optional(),
        website: z.string().trim().max(200).nullable().optional(),
        area: z.string().trim().max(120).nullable().optional(),
        address: z.string().trim().max(2000).nullable().optional(),
        emirate: z.string().trim().max(60).optional(),
        isFeatured: z.boolean().optional(),
        status: z.enum(businessStatusEnum.enumValues).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(businesses)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(businesses.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(businesses)
        .where(eq(businesses.id, input.id))
        .returning({ id: businesses.id });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      return deleted;
    }),
});
