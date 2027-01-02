import { findMembership, linkMembership, registerGroupMember, sameName } from '@/server/group-membership';
import { editMember, editToken, readEditToken } from '@/server/member-edit';
import { rejectionMessage } from '@/server/rejection';
import { getGroupInvite } from '@/server/group-invite';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, desc, eq } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import { admGroupRegistrations, llhRegistrations, registrationEvents, members, networkProfiles, memberRequests } from '@/server/db/schema';
import type { db as Db } from '@/server/db';
import { prefillFrom } from '@/lib/network-prefill';
import { KERALA_DISTRICT_VALUES, llhStatusEnum } from '@/server/db/schema/enums';
import { HOME_MAX } from '@/lib/home';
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

/** The member's own network profile, and whether its number or area no longer matches the registration. */
async function networkState(db: typeof Db, userId: string, memberId: string) {
  const [mine] = await db.select({ status: networkProfiles.status, visible: networkProfiles.visible, whatsapp: networkProfiles.whatsapp, area: networkProfiles.area }).from(networkProfiles).where(eq(networkProfiles.userId, userId)).limit(1);
  if (!mine) return null;
  const [m] = await db.select().from(admGroupRegistrations).where(eq(admGroupRegistrations.id, memberId)).limit(1);
  const now = prefillFrom(m!);
  return { status: mine.status, visible: mine.visible, differs: (!!mine.whatsapp && mine.whatsapp !== now.whatsapp) || (!!now.area && mine.area !== now.area) };
}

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
        homeCountry: plainText(HOME_MAX.country).optional(),
        homeState: plainText(HOME_MAX.state).optional(),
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
        { fullName: input.fullName, whatsappNumber, uaeLocation: input.uaeLocation, keralaLocation: input.keralaLocation, profession: input.profession, homeCountry: input.homeCountry, homeState: input.homeState },
        ctx.userId
      );
      // Only a brand new registration gives the key to edit it: knowing somebody's name and number is not enough.
      return { ...member, editToken: member.alreadyRegistered ? null : editToken(member.id), groupUrl: await getGroupInvite() };
    }),

  /** A forgotten number: the full name and the WhatsApp number together bring it back. Nothing else is returned. */
  findNumber: publicProcedure
    .input(z.object({ fullName: plainText(200), whatsappNumber: z.string().trim().max(20) }))
    .mutation(async ({ ctx, input }) => {
      const whatsappNumber = normalizeUaeWhatsapp(input.whatsappNumber);
      const noMatch = new TRPCError({ code: 'NOT_FOUND', message: 'This name and WhatsApp number do not match our records.' });
      if (!whatsappNumber) throw noMatch;
      for (const [key, limit] of [[`ip:${ctx.clientIp}`, 10], [`phone:${whatsappNumber}`, 8]] as const) {
        const r = await checkRateLimit(`adm-group:find:${key}`, limit, WINDOW_SECONDS);
        if (!r.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many attempts. Please try again in about ${formatRetryAfter(r.retryAfterSeconds)}.` });
      }
      const rows = await ctx.db
        .select({ memberNo: admGroupRegistrations.memberNo, fullName: admGroupRegistrations.fullName, status: admGroupRegistrations.status })
        .from(admGroupRegistrations)
        .where(eq(admGroupRegistrations.whatsappNumber, whatsappNumber))
        .orderBy(admGroupRegistrations.memberNo);
      const row = rows.find((r) => sameName(r.fullName, input.fullName));
      if (!row) throw noMatch;
      return row;
    }),

  /** For a partner shop: is this an approved member? Yes or no, never who. */
  check: publicProcedure.input(z.object({ membershipNumber: z.string().trim().max(20) })).mutation(async ({ ctx, input }) => {
    const r = await checkRateLimit(`adm-group:check:ip:${ctx.clientIp}`, 40, WINDOW_SECONDS);
    if (!r.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many checks. Please try again in about ${formatRetryAfter(r.retryAfterSeconds)}.` });
    const memberNo = parseMemberNo(input.membershipNumber);
    if (!memberNo) return { valid: false };
    const [row] = await ctx.db.select({ status: admGroupRegistrations.status }).from(admGroupRegistrations).where(eq(admGroupRegistrations.memberNo, memberNo)).limit(1);
    return { valid: row?.status === 'completed' };
  }),

  /** The saved details, only for the browser that registered (edit key) or the signed-in owner. Null for everybody else. */
  openForEdit: publicProcedure.input(z.object({ token: z.string().max(200).optional() })).mutation(async ({ ctx, input }) => {
    const id = (input.token && readEditToken(input.token)) || (ctx.userId ? (await findMembership(ctx.db, ctx.userId))?.id : null);
    if (!id) return null;
    const [row] = await ctx.db
      .select({ rejection: rejectionMessage('group'), memberNo: admGroupRegistrations.memberNo, fullName: admGroupRegistrations.fullName, whatsappNumber: admGroupRegistrations.whatsappNumber, uaeLocation: admGroupRegistrations.uaeLocation, keralaLocation: admGroupRegistrations.keralaLocation, profession: admGroupRegistrations.profession, homeCountry: admGroupRegistrations.homeCountry, homeState: admGroupRegistrations.homeState })
      .from(admGroupRegistrations)
      .where(eq(admGroupRegistrations.id, id))
      .limit(1);
    return row ?? null;
  }),

  /** Members correct their own details. With only the two numbers as proof, the WhatsApp number itself cannot be changed. */
  edit: publicProcedure
    .input(
      z.object({
        token: z.string().max(200).optional(),
        proof: z.object({ membershipNumber: z.string().trim().max(20), whatsappNumber: z.string().trim().max(20) }).optional(),
        changes: z.object({ fullName: plainText(200), uaeLocation: plainText(120), keralaLocation: plainText(120), profession: plainText(150), homeCountry: plainText(HOME_MAX.country), homeState: plainText(HOME_MAX.state), whatsappNumber: z.string().trim().max(20) }).partial(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const tooMany = (seconds: number) => new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many attempts. Please try again in about ${formatRetryAfter(seconds)}.` });
      const general = await checkRateLimit(`adm-group:edit:ip:${ctx.clientIp}`, 15, WINDOW_SECONDS);
      if (!general.allowed) throw tooMany(general.retryAfterSeconds);

      if (input.proof) {
        const phone = normalizeUaeWhatsapp(input.proof.whatsappNumber);
        const memberNo = parseMemberNo(input.proof.membershipNumber);
        const noMatch = new TRPCError({ code: 'NOT_FOUND', message: 'This membership number and WhatsApp number do not match our records.' });
        if (!phone || !memberNo) throw noMatch;
        // Membership numbers run in order, so guessing one for a known phone number must stay hopeless.
        const guesses = await checkRateLimit(`adm-group:edit:phone:${phone}`, 6, 24 * WINDOW_SECONDS);
        if (!guesses.allowed) throw tooMany(guesses.retryAfterSeconds);
        const [row] = await ctx.db.select({ id: admGroupRegistrations.id }).from(admGroupRegistrations).where(and(eq(admGroupRegistrations.memberNo, memberNo), eq(admGroupRegistrations.whatsappNumber, phone))).limit(1);
        if (!row) throw noMatch;
        // The two numbers are not proof enough to change anything: an admin checks with the member first.
        const changes = Object.fromEntries(Object.entries(input.changes).filter(([k, v]) => v && k !== 'whatsappNumber')) as Record<string, string>;
        if (Object.keys(changes).length === 0) return { memberNo, changed: false, waiting: false };
        await ctx.db.transaction(async (tx) => {
          await tx.delete(memberRequests).where(and(eq(memberRequests.kind, 'edit'), eq(memberRequests.registrationId, row.id)));
          await tx.insert(memberRequests).values({ kind: 'edit', registrationId: row.id, changes });
        });
        return { memberNo, changed: false, waiting: true };
      }

      const id = (input.token && readEditToken(input.token)) || (ctx.userId ? (await findMembership(ctx.db, ctx.userId))?.id : null);
      if (!id) throw new TRPCError({ code: 'NOT_FOUND', message: 'Registration not found' });
      const whatsappNumber = input.changes.whatsappNumber ? normalizeUaeWhatsapp(input.changes.whatsappNumber) : undefined;
      if (whatsappNumber === null) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Enter the WhatsApp number as +9715xxxxxxxx.' });
      return { ...(await editMember(ctx.db, id, { ...input.changes, whatsappNumber }, null)), waiting: false };
    }),

  /** The signed-in person's own membership, for the profile, the dashboard and the card form. */
  mine: protectedProcedure.query(async ({ ctx }) => {
    const member = await findMembership(ctx.db, ctx.userId);
    if (!member) return null;
    const [card] = await ctx.db.select({ status: llhRegistrations.status, note: rejectionMessage('llh') }).from(llhRegistrations).where(eq(llhRegistrations.whatsappNumber, member.whatsappNumber)).limit(1);
    const [own] = member.status === 'rejected' ? await ctx.db.select({ note: rejectionMessage('group') }).from(admGroupRegistrations).where(eq(admGroupRegistrations.id, member.id)).limit(1) : [];
    return { rejection: own?.note ?? null, cardRejection: card?.note ?? null, memberNo: member.memberNo, whatsappNumber: member.whatsappNumber, cardApplied: !!card, status: member.status, cardStatus: card?.status ?? null, fullName: member.fullName, cardCode: member.cardCode, since: member.since, network: await networkState(ctx.db, ctx.userId, member.id) };
  }),

  /** Is the signed-in person waiting for an admin to link their membership? */
  linkWaiting: protectedProcedure.query(async ({ ctx }) => (await ctx.db.$count(memberRequests, and(eq(memberRequests.kind, 'link'), eq(memberRequests.userId, ctx.userId)))) > 0),

  /**
   * From the profile. With a number and its WhatsApp number: ties an existing membership to the account (same check as the card form).
   * Without: finds the person's number, or gives them one, from the details they signed up with.
   */
  claim: protectedProcedure
    .input(z.object({ membershipNumber: z.string().trim().max(20), whatsappNumber: z.string().trim().max(20), editKey: z.string().max(200).optional() }).optional())
    .mutation(async ({ ctx, input }): Promise<{ memberNo: number | null; waiting?: boolean }> => {
    const limit = await checkRateLimit(`adm-group:claim:user:${ctx.userId}`, GENERAL_LIMIT, WINDOW_SECONDS);
    if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Too many attempts. Please try again in about ${formatRetryAfter(limit.retryAfterSeconds)}.` });
    const mine = await findMembership(ctx.db, ctx.userId);
    if (mine) return { memberNo: mine.memberNo };
    if (input) {
      const memberNo = parseMemberNo(input.membershipNumber);
      const phone = normalizeUaeWhatsapp(input.whatsappNumber);
      const linked = memberNo && phone ? await linkMembership(ctx.db, ctx.userId, memberNo, phone, input.editKey) : null;
      if (!linked) throw new TRPCError({ code: 'NOT_FOUND', message: 'This membership number and WhatsApp number do not match our records.' });
      return linked.waiting ? { memberNo: null, waiting: true } : { memberNo: linked.memberNo };
    }
    const [me] = await ctx.db.select().from(members).where(eq(members.userId, ctx.userId)).limit(1);
    const whatsappNumber = normalizeUaeWhatsapp(me?.whatsapp ?? '') ?? normalizeUaeWhatsapp(me?.phone ?? '');
    // Not enough on the account (for example a Google sign-up): the page sends them to the registration form.
    if (!me || !whatsappNumber || !me.uaeArea || !(KERALA_DISTRICT_VALUES as readonly string[]).includes(me.keralaDistrict ?? '')) return { memberNo: null };
    const { memberNo, savedToProfile, linkWaiting } = await registerGroupMember(
      ctx.db,
      { fullName: me.name.slice(0, 200), whatsappNumber, uaeLocation: me.uaeArea, keralaLocation: me.keralaDistrict!, profession: (me.occupation || 'Not given').slice(0, 150) },
      ctx.userId
    );
    if (linkWaiting) return { memberNo: null, waiting: true };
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
