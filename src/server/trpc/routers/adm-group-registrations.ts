import { getGroupInvite } from '@/server/group-invite';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/trpc/trpc';
import { admGroupRegistrations } from '@/server/db/schema';
import { llhStatusEnum } from '@/server/db/schema/enums';
import { parseMemberNo } from '@/lib/member-number';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

const ADMIN_PAGE_SIZE = 30;

// Same budget as LLH's general limit (see llh-registrations.ts /
// SECURITY_AUDIT.md §4) — no unique field here to dedupe on (unlike
// LLH's Emirates ID), so there's no separate "duplicate" bucket, just
// this one general per-IP cap against spam.
const GENERAL_LIMIT = 6;
const WINDOW_SECONDS = 60 * 60;

const plainText = (max: number) => z.string().trim().min(2).max(max).regex(/^[^<>]*$/, 'Please remove the < and > signs.');

export const admGroupRegistrationsRouter = createTRPCRouter({
  // Public — no login required, same lead-capture shape as LLH.
  create: publicProcedure
    .input(
      z.object({
        fullName: plainText(200),
        whatsappNumber: z.string().trim().min(8).max(20),
        uaeLocation: plainText(120),
        keralaLocation: plainText(120),
        profession: plainText(150),
        consent: z.literal(true, { message: 'Please accept the Privacy Policy to continue.' }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const general = await checkRateLimit(`adm-group:create:ip:${ctx.clientIp}`, GENERAL_LIMIT, WINDOW_SECONDS);
      if (!general.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Too many attempts. Please try again in about ${formatRetryAfter(general.retryAfterSeconds)}.`,
        });
      }

      const whatsappNumber = normalizeUaeWhatsapp(input.whatsappNumber);
      if (!whatsappNumber) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Enter the WhatsApp number as +9715xxxxxxxx.',
        });
      }

      // Duplicate check (REGISTRATION-AUDIT adm-group :: e): the same person
      // with the same WhatsApp number is not registered twice. Name is compared
      // case- and whitespace-insensitively.
      // They get their existing membership number back, which is also how earlier members find theirs.
      const [existing] = await ctx.db
        .select({ id: admGroupRegistrations.id, memberNo: admGroupRegistrations.memberNo })
        .from(admGroupRegistrations)
        .where(
          and(
            eq(admGroupRegistrations.whatsappNumber, whatsappNumber),
            sql`lower(regexp_replace(trim(${admGroupRegistrations.fullName}), '\\s+', ' ', 'g')) = ${input.fullName.replace(/\s+/g, ' ').toLowerCase()}`
          )
        )
        .orderBy(admGroupRegistrations.memberNo)
        .limit(1);
      if (existing) return { ...existing, alreadyRegistered: true, groupUrl: await getGroupInvite() };

      const [created] = await ctx.db
        .insert(admGroupRegistrations)
        .values({
          fullName: input.fullName,
          whatsappNumber,
          uaeLocation: input.uaeLocation,
          keralaLocation: input.keralaLocation,
          profession: input.profession,
        })
        .returning({ id: admGroupRegistrations.id, memberNo: admGroupRegistrations.memberNo });

      return { ...created, alreadyRegistered: false, groupUrl: await getGroupInvite() };
    }),

  // Admin-only from here — role==='admin' enforced by adminProcedure
  // itself, same as every other admin router in this codebase.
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
        const memberNo = parseMemberNo(input.search);
        conditions.push(
          or(
            ilike(admGroupRegistrations.fullName, term),
            ilike(admGroupRegistrations.profession, term),
            ilike(admGroupRegistrations.whatsappNumber, term),
            memberNo && memberNo < 2 ** 31 ? eq(admGroupRegistrations.memberNo, memberNo) : undefined
          )!
        );
      }
      if (input.status) conditions.push(eq(admGroupRegistrations.status, input.status));
      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(admGroupRegistrations)
          .where(where)
          .orderBy(desc(admGroupRegistrations.submittedAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(admGroupRegistrations).where(where),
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

  // Unpaginated, all fields — backs the CSV export, always the full list.
  adminListAll: adminProcedure.query(async ({ ctx }) => {
    return ctx.db.select().from(admGroupRegistrations).orderBy(desc(admGroupRegistrations.submittedAt));
  }),

  adminUpdateStatus: adminProcedure
    .input(z.object({ id: z.string().uuid(), status: z.enum(llhStatusEnum.enumValues) }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(admGroupRegistrations)
        .set({ status: input.status })
        .where(eq(admGroupRegistrations.id, input.id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(admGroupRegistrations)
        .where(eq(admGroupRegistrations.id, input.id))
        .returning({ id: admGroupRegistrations.id });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
      return deleted;
    }),
});
