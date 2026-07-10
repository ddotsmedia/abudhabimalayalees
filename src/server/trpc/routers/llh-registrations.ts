import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/trpc/trpc';
import { llhRegistrations } from '@/server/db/schema';
import { llhGenderEnum, llhStatusEnum } from '@/server/db/schema/enums';

const ADMIN_PAGE_SIZE = 30;

export const llhRegistrationsRouter = createTRPCRouter({
  // Public — no login required, matches a lead-capture-style program
  // registration rather than user-generated content (no legacy source to
  // check against, confirmed with the user directly — see BLOCKERS.md).
  create: publicProcedure
    .input(
      z.object({
        fullName: z.string().trim().min(2).max(200),
        emiratesId: z.string().trim().min(5).max(40),
        phone: z.string().trim().min(5).max(40),
        email: z.string().trim().email().max(255).optional(),
        dateOfBirth: z.string().date().optional(),
        gender: z.enum(llhGenderEnum.enumValues).optional(),
        area: z.string().trim().max(120).optional(),
        notes: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [created] = await ctx.db
        .insert(llhRegistrations)
        .values({
          fullName: input.fullName,
          emiratesId: input.emiratesId,
          phone: input.phone,
          email: input.email ?? null,
          dateOfBirth: input.dateOfBirth ?? null,
          gender: input.gender ?? null,
          area: input.area ?? null,
          notes: input.notes ?? null,
        })
        .returning({ id: llhRegistrations.id });

      return created;
    }),

  // Admin-only from here — role==='admin' enforced by adminProcedure
  // itself (Phase 7 pattern), not just hidden behind the /admin UI.
  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        status: z.enum(llhStatusEnum.enumValues).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [];
      if (input.search) {
        const term = `%${input.search}%`;
        conditions.push(or(ilike(llhRegistrations.fullName, term), ilike(llhRegistrations.emiratesId, term))!);
      }
      if (input.status) conditions.push(eq(llhRegistrations.status, input.status));
      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(llhRegistrations)
          .where(where)
          .orderBy(desc(llhRegistrations.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(llhRegistrations).where(where),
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

  // Unpaginated, all fields — backs the CSV export. Always the full list
  // (not whatever's currently filtered/searched in the table), matching
  // "share the complete list with the hospital partner".
  adminListAll: adminProcedure.query(async ({ ctx }) => {
    return ctx.db.select().from(llhRegistrations).orderBy(desc(llhRegistrations.createdAt));
  }),

  adminUpdateStatus: adminProcedure
    .input(z.object({ id: z.string().uuid(), status: z.enum(llhStatusEnum.enumValues) }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(llhRegistrations)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(llhRegistrations.id, input.id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(llhRegistrations)
        .where(eq(llhRegistrations.id, input.id))
        .returning({ id: llhRegistrations.id });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
      return deleted;
    }),
});
