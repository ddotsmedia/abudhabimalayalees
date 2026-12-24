import { getGroupInvite } from '@/server/group-invite';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, getTableColumns, ilike, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/trpc/trpc';
import { admGroupRegistrations, llhRegistrations } from '@/server/db/schema';
import { llhStatusEnum } from '@/server/db/schema/enums';
import { parseMemberNo } from '@/lib/member-number';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

const ADMIN_PAGE_SIZE = 30;

// Rate limits for the public create mutation — see SECURITY_AUDIT.md §4
// and BLOCKERS.md for the reasoning behind these specific numbers.
// GENERAL caps total attempts per IP per hour (any outcome — invalid
// input, duplicate, or success) against pure spam/mass-fake-submission.
// DUPLICATE is a separate, stricter budget that only "already registered"
// responses draw from, so a script enumerating registered numbers hits a
// wall fast, well before it can gather many registered/not-registered
// signals — while a legitimate user who mistypes their own ID once or
// twice never notices it.
const GENERAL_LIMIT = 6;
const DUPLICATE_LIMIT = 3;
const WINDOW_SECONDS = 60 * 60;

function rateLimitedError(retryAfterSeconds: number) {
  return new TRPCError({
    code: 'TOO_MANY_REQUESTS',
    message: `Too many attempts. Please try again in about ${formatRetryAfter(retryAfterSeconds)}.`,
  });
}

export const llhRegistrationsRouter = createTRPCRouter({
  // Public — no login required, matches a lead-capture-style program
  // registration rather than user-generated content (no legacy source to
  // check against, confirmed with the user directly — see BLOCKERS.md).
  create: publicProcedure
    .input(
      z.object({
        membershipNumber: z.string().trim().min(1).max(20),
        whatsappNumber: z.string().trim().min(8).max(20),
        consent: z.literal(true, { message: 'Please accept the Privacy Policy to continue.' }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Checked first, before any validation/DB work, so a script
      // fuzzing garbage payloads burns through the same budget as one
      // sending well-formed requests.
      const general = await checkRateLimit(`llh:create:ip:${ctx.clientIp}`, GENERAL_LIMIT, WINDOW_SECONDS);
      if (!general.allowed) {
        throw rateLimitedError(general.retryAfterSeconds);
      }

      const whatsappNumber = normalizeUaeWhatsapp(input.whatsappNumber);
      if (!whatsappNumber) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Enter the WhatsApp number as +9715xxxxxxxx.',
        });
      }

      // Only group members can apply. The number and the WhatsApp number must belong together, and the answer
      // is the same whichever one is wrong, so the form cannot be used to look people up.
      const memberNo = parseMemberNo(input.membershipNumber);
      const [member] = memberNo
        ? await ctx.db
            .select()
            .from(admGroupRegistrations)
            .where(and(eq(admGroupRegistrations.memberNo, memberNo), eq(admGroupRegistrations.whatsappNumber, whatsappNumber)))
            .limit(1)
        : [];
      if (!member) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'This membership number and WhatsApp number do not match our records. Check both, or register as a group member first.',
        });
      }

      const [existing] = await ctx.db
        .select({ id: llhRegistrations.id })
        .from(llhRegistrations)
        .where(eq(llhRegistrations.whatsappNumber, whatsappNumber))
        .limit(1);
      if (existing) {
        // Stricter, separate budget — once it's exhausted, further
        // duplicate hits get the same generic rate-limit message instead
        // of the informative "already registered" response, closing the
        // enumeration oracle for a high-frequency caller without
        // touching the general budget genuine users rely on.
        const duplicate = await checkRateLimit(`llh:create:dup:${ctx.clientIp}`, DUPLICATE_LIMIT, WINDOW_SECONDS);
        if (!duplicate.allowed) {
          throw rateLimitedError(duplicate.retryAfterSeconds);
        }
        throw new TRPCError({ code: 'CONFLICT', message: 'This WhatsApp number is already registered for the card. One card covers the whole family.' });
      }

      {
        const [created] = await ctx.db
          .insert(llhRegistrations)
          .values({
            groupRegistrationId: member.id,
            fullName: member.fullName,
            whatsappNumber,
            uaeLocation: member.uaeLocation,
            keralaLocation: member.keralaLocation,
          })
          .returning({ id: llhRegistrations.id });

        return { ...created, groupUrl: await getGroupInvite() };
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
          or(ilike(llhRegistrations.fullName, term), ilike(llhRegistrations.whatsappNumber, term))!
        );
      }
      if (input.status) conditions.push(eq(llhRegistrations.status, input.status));
      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({ ...getTableColumns(llhRegistrations), memberNo: admGroupRegistrations.memberNo })
          .from(llhRegistrations)
          .leftJoin(admGroupRegistrations, eq(admGroupRegistrations.id, llhRegistrations.groupRegistrationId))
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
