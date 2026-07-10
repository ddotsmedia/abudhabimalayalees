import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/trpc/trpc';
import { llhRegistrations } from '@/server/db/schema';
import { llhStatusEnum } from '@/server/db/schema/enums';
import { normalizeEmiratesId, normalizeUaeWhatsapp } from '@/lib/llh-validation';

const ADMIN_PAGE_SIZE = 30;

// Postgres unique_violation — see llh_registrations_emirates_id_number_unique
// (schema-level constraint backstops the pre-check below against a race
// between two concurrent submissions of the same Emirates ID).
const UNIQUE_VIOLATION = '23505';

export const llhRegistrationsRouter = createTRPCRouter({
  // Public — no login required, matches a lead-capture-style program
  // registration rather than user-generated content (no legacy source to
  // check against, confirmed with the user directly — see BLOCKERS.md).
  create: publicProcedure
    .input(
      z.object({
        fullName: z.string().trim().min(2).max(200),
        whatsappNumber: z.string().trim().min(8).max(20),
        emiratesIdNumber: z.string().trim().min(10).max(20),
        uaeLocation: z.string().trim().min(2).max(120),
        keralaLocation: z.string().trim().min(2).max(120),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const emiratesIdNumber = normalizeEmiratesId(input.emiratesIdNumber);
      if (!emiratesIdNumber) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Enter a valid Emirates ID in the format 784-YYYY-XXXXXXX-X.',
        });
      }

      const whatsappNumber = normalizeUaeWhatsapp(input.whatsappNumber);
      if (!whatsappNumber) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Mobile number must be in a format +971501234567 — local 05X format is not accepted.',
        });
      }

      const [existing] = await ctx.db
        .select({ id: llhRegistrations.id })
        .from(llhRegistrations)
        .where(eq(llhRegistrations.emiratesIdNumber, emiratesIdNumber))
        .limit(1);
      if (existing) {
        throw new TRPCError({ code: 'CONFLICT', message: 'This Emirates ID is already registered.' });
      }

      try {
        const [created] = await ctx.db
          .insert(llhRegistrations)
          .values({
            fullName: input.fullName,
            whatsappNumber,
            emiratesIdNumber,
            uaeLocation: input.uaeLocation,
            keralaLocation: input.keralaLocation,
          })
          .returning({ id: llhRegistrations.id });

        return created;
      } catch (err) {
        if (err && typeof err === 'object' && 'code' in err && err.code === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'This Emirates ID is already registered.' });
        }
        throw err;
      }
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
        conditions.push(
          or(ilike(llhRegistrations.fullName, term), ilike(llhRegistrations.emiratesIdNumber, term))!
        );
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
