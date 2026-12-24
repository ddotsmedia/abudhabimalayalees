import { findMembership, linkMembership, registerGroupMember } from '@/server/group-membership';
import { getGroupInvite } from '@/server/group-invite';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, desc, eq } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import { admGroupRegistrations, llhRegistrations, registrationEvents, members } from '@/server/db/schema';
import { llhStatusEnum } from '@/server/db/schema/enums';
import { parseMemberNo } from '@/lib/member-number';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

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

      const member = await registerGroupMember(
        ctx.db,
        { fullName: input.fullName, whatsappNumber, uaeLocation: input.uaeLocation, keralaLocation: input.keralaLocation, profession: input.profession },
        ctx.userId
      );
      return { ...member, groupUrl: await getGroupInvite() };
    }),

  /** The signed-in person's own membership, for the profile, the dashboard and the card form. */
  mine: protectedProcedure.query(async ({ ctx }) => {
    const member = await findMembership(ctx.db, ctx.userId);
    if (!member) return null;
    const [card] = await ctx.db.select({ status: llhRegistrations.status }).from(llhRegistrations).where(eq(llhRegistrations.whatsappNumber, member.whatsappNumber)).limit(1);
    return { memberNo: member.memberNo, whatsappNumber: member.whatsappNumber, cardApplied: !!card, status: member.status, cardStatus: card?.status ?? null, fullName: member.fullName, cardCode: member.cardCode, since: member.since };
  }),

  /**
   * From the profile. With a number and its WhatsApp number: ties an existing membership to the account (same check as the card form).
   * Without: finds the person's number, or gives them one, from the details they signed up with.
   */
  claim: protectedProcedure
    .input(z.object({ membershipNumber: z.string().trim().max(20), whatsappNumber: z.string().trim().max(20) }).optional())
    .mutation(async ({ ctx, input }) => {
    const limit = await checkRateLimit(`adm-group:claim:user:${ctx.userId}`, GENERAL_LIMIT, WINDOW_SECONDS);
    if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many attempts. Please try again in about ${formatRetryAfter(limit.retryAfterSeconds)}.` });
    const mine = await findMembership(ctx.db, ctx.userId);
    if (mine) return { memberNo: mine.memberNo };
    if (input) {
      const memberNo = parseMemberNo(input.membershipNumber);
      const phone = normalizeUaeWhatsapp(input.whatsappNumber);
      const linked = memberNo && phone ? await linkMembership(ctx.db, ctx.userId, memberNo, phone) : null;
      if (!linked) throw new TRPCError({ code: 'NOT_FOUND', message: 'This membership number and WhatsApp number do not match our records.' });
      return { memberNo: linked.memberNo };
    }
    const [me] = await ctx.db.select().from(members).where(eq(members.userId, ctx.userId)).limit(1);
    const whatsappNumber = normalizeUaeWhatsapp(me?.whatsapp ?? '') ?? normalizeUaeWhatsapp(me?.phone ?? '');
    // Not enough on the account (for example a Google sign-up): the page sends them to the registration form.
    if (!me || !whatsappNumber || !me.uaeArea || !me.keralaDistrict) return { memberNo: null };
    const { memberNo, savedToProfile } = await registerGroupMember(
      ctx.db,
      { fullName: me.name.slice(0, 200), whatsappNumber, uaeLocation: me.uaeArea, keralaLocation: me.keralaDistrict, profession: (me.occupation || 'Not given').slice(0, 150) },
      ctx.userId
    );
    if (!savedToProfile) throw new TRPCError({ code: 'CONFLICT', message: 'This number is already saved in another account.' });
    return { memberNo };
    }),

  // Admin-only from here — role==='admin' enforced by adminProcedure
  // itself, same as every other admin router in this codebase.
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
      await ctx.db.delete(registrationEvents).where(and(eq(registrationEvents.kind, 'group'), eq(registrationEvents.registrationId, input.id)));
      return deleted;
    }),
});
