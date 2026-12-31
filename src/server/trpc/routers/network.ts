import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, eq, gt, ne, or } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { admGroupRegistrations, events, networkBlocks, networkConnections as links, networkPosts as posts, networkProfiles as profiles, networkReports, networkRsvps, networkSaves, networkViews } from '@/server/db/schema';
import type { ProfileChanges } from '@/server/db/schema/network';
import { WORK_KEYS, workStatus } from '@/lib/work-status';
import { NETWORK_AREAS, NETWORK_DISTRICTS, NETWORK_EXPERIENCE, NETWORK_INDUSTRIES, NETWORK_LANGUAGES } from '@/lib/network-options';
import { blockedWith, canBrowse, isListed } from '@/lib/network';
import { hasContact } from '@/lib/network-contact';
import { noticeMemberId } from '@/lib/notice-member';
import { checkRateLimit } from '@/lib/rate-limit';
import { stripTags } from '@/lib/strip-tags';
import { normalizeUaeMobile } from '@/lib/uae-phone';
import { deletePrivateFile, PrivateUploadError, savePrivateFile } from '@/lib/private-storage';
import { sendNotification } from '@/lib/notifications';
import { findMembership } from '@/server/group-membership';
import { getBooleanSetting } from '@/lib/settings';
import { prefillFrom } from '@/lib/network-prefill';

const text = (min: number, max: number) => z.string().max(max + 1000).transform(stripTags).pipe(z.string().trim().min(min).max(max));
const flag = z.boolean().default(false);
const input = z.object({
  displayName: text(2, 80), jobTitle: text(2, 100), skills: text(0, 300),
  about: text(0, 600).default(''), work: text(0, 800).default(''), education: text(0, 300).default(''),
  languages: z.array(z.enum(NETWORK_LANGUAGES)).max(NETWORK_LANGUAGES.length).default([]),
  district: z.enum(['', ...NETWORK_DISTRICTS]).default(''),
  whatsapp: z.string().trim().max(20).default(''),
  /** A new square photo as base64, or null to remove the old one. Left out: no change. */
  photo: z.string().max(1_500_000).nullable().optional(),
  industry: z.enum(NETWORK_INDUSTRIES), area: z.enum(NETWORK_AREAS), experience: z.enum(NETWORK_EXPERIENCE),
  workStatus: z.enum(['', ...WORK_KEYS]).default(''),
  lookingForWork: flag, hiring: flag, visible: flag,
  helpCv: flag, helpMentoring: flag, helpCareer: flag, helpInterview: flag, helpReferral: flag, helpBusiness: flag, helpNewcomer: flag, helpVisa: flag,
  weeklyEmail: flag,
  showMemberBadge: flag,
});
/** Only these are read by an admin, with the photo. Changing a tick box does not need a new check. */
const CHECKED = ['displayName', 'jobTitle', 'skills', 'about', 'work', 'education'] as const;
const byId = z.object({ id: z.string().uuid() });
const no = (message: string, code: 'BAD_REQUEST' | 'CONFLICT' | 'NOT_FOUND' | 'FORBIDDEN' | 'TOO_MANY_REQUESTS' = 'BAD_REQUEST') => new TRPCError({ code, message });

async function limit(key: string, max: number) {
  if (!(await checkRateLimit(`network:${key}`, max, 24 * 60 * 60)).allowed) throw no('Too many tries today. Please try again tomorrow.', 'TOO_MANY_REQUESTS');
}

/** The other member, only if the caller may see other members and that member is shown. */
async function target(ctx: { db: typeof Db; userId: string; session: { user: { role?: string | null } } }, profileId: string) {
  const [mine] = await ctx.db.select().from(profiles).where(eq(profiles.userId, ctx.userId)).limit(1);
  if (!canBrowse(mine ?? null, ctx.session.user.role === 'admin')) throw no('Join the network first.', 'FORBIDDEN');
  const [other] = await ctx.db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1);
  if (!other || !isListed(other) || other.userId === ctx.userId || (await blockedWith(ctx.userId)).includes(other.userId)) throw no('This member is not in the network any more.', 'NOT_FOUND');
  return { mine: mine ?? null, other };
}

async function tell(db: typeof Db, userId: string, title: string) {
  const memberId = await noticeMemberId(db, userId);
  if (memberId) await sendNotification(db, { memberId, type: 'message', title: title.slice(0, 200), content: null, link: '/network/connections' }).catch((err) => console.error('Network notice failed:', err instanceof Error ? err.message : 'unknown error'));
}

/** Writing for other members needs an approved, shown profile. */
async function writer(ctx: { db: typeof Db; userId: string }) {
  const [mine] = await ctx.db.select().from(profiles).where(eq(profiles.userId, ctx.userId)).limit(1);
  if (!mine || !isListed(mine)) throw no('Your profile must be approved and shown first.', 'FORBIDDEN');
  return mine;
}

export const networkRouter = createTRPCRouter({
  /** Copies the WhatsApp number and area from the member's own group registration into their profile. */
  useRegistration: protectedProcedure.mutation(async ({ ctx }) => {
    await limit(`sync:${ctx.userId}`, 10);
    const member = await findMembership(ctx.db, ctx.userId);
    const [mine] = await ctx.db.select().from(profiles).where(eq(profiles.userId, ctx.userId)).limit(1);
    if (!member || !mine) throw no('Nothing to copy.', 'NOT_FOUND');
    const [full] = await ctx.db.select().from(admGroupRegistrations).where(eq(admGroupRegistrations.id, member.id)).limit(1);
    const { whatsapp, area } = prefillFrom(full!);
    const [taken] = await ctx.db.select({ id: profiles.id }).from(profiles).where(and(eq(profiles.whatsapp, whatsapp), ne(profiles.userId, ctx.userId))).limit(1);
    if (taken) throw no('This WhatsApp number is already on another profile.', 'CONFLICT');
    await ctx.db.update(profiles).set({ whatsapp, ...(area ? { area } : {}), updatedAt: mine.updatedAt }).where(eq(profiles.id, mine.id));
    return { ok: true };
  }),

  save: protectedProcedure.input(input).mutation(async ({ ctx, input: { photo, whatsapp, ...sent } }) => {
    // The work answer, when given, decides "Open to work". Somebody without a job is not offering one.
    const v = { ...sent, lookingForWork: workStatus(sent.workStatus)?.looking ?? sent.lookingForWork, hiring: sent.workStatus !== 'looking' && sent.hiring };
    if (CHECKED.some((k) => hasContact(v[k]))) throw no('Please remove phone numbers, email addresses and web addresses.');
    const number = whatsapp ? normalizeUaeMobile(whatsapp) : null;
    if (whatsapp && !number) throw no('Write the WhatsApp number as +9715xxxxxxxx.');
    await limit(`user:${ctx.userId}`, 10);
    if (number) {
      const [taken] = await ctx.db.select({ id: profiles.id }).from(profiles).where(and(eq(profiles.whatsapp, number), ne(profiles.userId, ctx.userId))).limit(1);
      if (taken) throw no('This WhatsApp number is already on another profile.', 'CONFLICT');
    }
    const [old] = await ctx.db.select().from(profiles).where(eq(profiles.userId, ctx.userId)).limit(1);
    if (!old && ctx.session.user.role !== 'admin' && (await getBooleanSetting('feature_flag:network_members_only', false))) {
      const member = await findMembership(ctx.db, ctx.userId);
      if (!member || member.status === 'rejected') throw no('Join the Abudhabi Malayalees group first, then create your profile.', 'FORBIDDEN');
    }
    let ref: string | null | undefined = photo === null ? null : undefined;
    if (photo) {
      const sharp = (await import('sharp')).default;
      const clean = await sharp(Buffer.from(photo, 'base64'), { limitInputPixels: 16_000_000 }).rotate().resize(400, 400, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer().catch(() => { throw no('This photo could not be read. Please choose another.'); });
      ref = (await savePrivateFile(clean, { folder: 'network-photos', maxBytes: 1024 * 1024, allowed: ['image/jpeg'] })).ref;
    }
    const waitingPhoto = old?.changes?.photo;
    if (old?.status === 'approved') {
      // Checked text and a new photo wait for an admin; everything else applies now.
      const edits: ProfileChanges = Object.fromEntries(CHECKED.filter((k) => v[k] !== old[k]).map((k) => [k, v[k]]));
      const nextPhoto = ref ?? (photo === null ? undefined : waitingPhoto);
      if (nextPhoto) edits.photo = nextPhoto;
      const changes = Object.keys(edits).length ? edits : null;
      const now = Object.fromEntries(Object.entries(v).filter(([k]) => !(CHECKED as readonly string[]).includes(k))) as Omit<typeof v, (typeof CHECKED)[number]>;
      await ctx.db.update(profiles).set({ ...now, whatsapp: number, changes, note: null, updatedAt: new Date(), ...(photo === null ? { photo: null } : {}) }).where(eq(profiles.id, old.id));
      if (waitingPhoto && waitingPhoto !== nextPhoto) await deletePrivateFile(waitingPhoto);
      if (photo === null) await deletePrivateFile(old.photo);
      return { pending: !!changes };
    }
    const row = { ...v, whatsapp: number, updatedAt: new Date(), status: 'pending', note: null, changes: null, ...(ref !== undefined ? { photo: ref } : {}) };
    await ctx.db.insert(profiles).values({ ...row, userId: ctx.userId }).onConflictDoUpdate({ target: profiles.userId, set: row });
    if (ref !== undefined) await deletePrivateFile(old?.photo);
    return { pending: true };
  }),
  remove: protectedProcedure.mutation(async ({ ctx }) => {
    const gone = await ctx.db.transaction(async (tx) => {
      await tx.delete(links).where(or(eq(links.fromUserId, ctx.userId), eq(links.toUserId, ctx.userId)));
      await tx.delete(networkSaves).where(eq(networkSaves.userId, ctx.userId));
      await tx.delete(posts).where(eq(posts.userId, ctx.userId));
      await tx.delete(networkViews).where(eq(networkViews.viewerId, ctx.userId));
      await tx.delete(networkRsvps).where(eq(networkRsvps.userId, ctx.userId));
      return tx.delete(profiles).where(eq(profiles.userId, ctx.userId)).returning({ photo: profiles.photo, changes: profiles.changes, cv: profiles.cv });
    });
    await deletePrivateFile(gone[0]?.photo);
    await deletePrivateFile(gone[0]?.changes?.photo);
    await deletePrivateFile(gone[0]?.cv);
    return { ok: true as const };
  }),
  connect: protectedProcedure.input(byId.extend({ guidance: z.boolean().default(false) })).mutation(async ({ ctx, input: { id, guidance } }) => {
    const { mine, other } = await target(ctx, id);
    // The other member sees this profile, so it must be an approved one.
    if (!mine || !isListed(mine)) throw no('Your profile must be approved and shown before you connect.', 'FORBIDDEN');
    if (guidance && !other.helpMentoring) throw no('This member does not offer mentoring now.');
    await limit(`connect:${ctx.userId}`, 10);
    const [back] = await ctx.db.select({ id: links.id }).from(links).where(and(eq(links.fromUserId, other.userId), eq(links.toUserId, ctx.userId))).limit(1);
    if (back) throw no('This member already sent you a request. See My connections.', 'CONFLICT');
    const made = await ctx.db.insert(links).values({ fromUserId: ctx.userId, toUserId: other.userId, purpose: guidance ? 'guidance' : '' }).onConflictDoNothing().returning({ id: links.id });
    if (made.length) await tell(ctx.db, other.userId, guidance ? `${mine.displayName} is asking for your guidance` : `${mine.displayName} wants to connect with you`);
    return { ok: true as const };
  }),
  answer: protectedProcedure.input(byId.extend({ accept: z.boolean() })).mutation(async ({ ctx, input: { id, accept } }) => {
    const [done] = await ctx.db.update(links).set({ status: accept ? 'accepted' : 'declined' }).where(and(eq(links.id, id), eq(links.toUserId, ctx.userId), eq(links.status, 'pending'))).returning({ from: links.fromUserId });
    if (!done) throw no('This request is not waiting any more.', 'NOT_FOUND');
    if (accept) await tell(ctx.db, done.from, 'Your connect request was accepted');
    return { ok: true as const };
  }),
  /** Either side can end a connection. A declined request can only be cleared by the person who declined it. */
  disconnect: protectedProcedure.input(byId).mutation(async ({ ctx, input: { id } }) => {
    const [gone] = await ctx.db.delete(links).where(and(eq(links.id, id), or(eq(links.toUserId, ctx.userId), and(eq(links.fromUserId, ctx.userId), ne(links.status, 'declined'))))).returning({ id: links.id });
    if (!gone) throw no('Not found', 'NOT_FOUND');
    return { ok: true as const };
  }),
  keep: protectedProcedure.input(byId.extend({ saved: z.boolean() })).mutation(async ({ ctx, input: { id, saved } }) => {
    if (saved) {
      await target(ctx, id);
      await ctx.db.insert(networkSaves).values({ userId: ctx.userId, profileId: id }).onConflictDoNothing();
    } else await ctx.db.delete(networkSaves).where(and(eq(networkSaves.userId, ctx.userId), eq(networkSaves.profileId, id)));
    return { ok: true as const };
  }),
  report: protectedProcedure.input(byId.extend({ reason: text(5, 300) })).mutation(async ({ ctx, input: { id, reason } }) => {
    await target(ctx, id);
    await limit(`report:${ctx.userId}`, 5);
    await ctx.db.insert(networkReports).values({ profileId: id, reporterId: ctx.userId, reason }).onConflictDoNothing();
    return { ok: true as const };
  }),
  /** Ends any connection, saved entry and view between the two, and hides each from the other. */
  block: protectedProcedure.input(byId).mutation(async ({ ctx, input: { id } }) => {
    const { mine, other } = await target(ctx, id);
    await ctx.db.transaction(async (tx) => {
      await tx.insert(networkBlocks).values({ userId: ctx.userId, blockedId: other.userId }).onConflictDoNothing();
      await tx.delete(links).where(or(and(eq(links.fromUserId, ctx.userId), eq(links.toUserId, other.userId)), and(eq(links.fromUserId, other.userId), eq(links.toUserId, ctx.userId))));
      await tx.delete(networkSaves).where(and(eq(networkSaves.userId, ctx.userId), eq(networkSaves.profileId, other.id)));
      await tx.delete(networkSaves).where(and(eq(networkSaves.userId, other.userId), eq(networkSaves.profileId, mine?.id ?? other.id)));
    });
    return { ok: true as const };
  }),
  unblock: protectedProcedure.input(z.object({ userId: z.string().min(1).max(100) })).mutation(async ({ ctx, input: { userId } }) => {
    await ctx.db.delete(networkBlocks).where(and(eq(networkBlocks.userId, ctx.userId), eq(networkBlocks.blockedId, userId)));
    return { ok: true as const };
  }),
  /** A help request. Public to members only after an admin approves it. */
  ask: protectedProcedure.input(z.object({ text: text(10, 500) })).mutation(async ({ ctx, input }) => {
    await writer(ctx);
    if (hasContact(input.text)) throw no('Please remove phone numbers, email addresses and web addresses.');
    await limit(`post:${ctx.userId}`, 5);
    await ctx.db.insert(posts).values({ userId: ctx.userId, kind: 'help', text: input.text });
    return { ok: true as const };
  }),
  reply: protectedProcedure.input(byId.extend({ text: text(2, 500) })).mutation(async ({ ctx, input }) => {
    await writer(ctx);
    if (hasContact(input.text)) throw no('Please remove phone numbers, email addresses and web addresses.');
    const [askPost] = await ctx.db.select().from(posts).where(and(eq(posts.id, input.id), eq(posts.kind, 'help'), eq(posts.status, 'approved'))).limit(1);
    if (!askPost || (await blockedWith(ctx.userId)).includes(askPost.userId)) throw no('This request is not there any more.', 'NOT_FOUND');
    await limit(`post:${ctx.userId}`, 5);
    await ctx.db.insert(posts).values({ userId: ctx.userId, kind: 'reply', parentId: askPost.id, text: input.text });
    return { ok: true as const };
  }),
  /** Only connected members may recommend each other. Writing again replaces the old one and waits again. */
  recommend: protectedProcedure.input(byId.extend({ text: text(10, 500) })).mutation(async ({ ctx, input }) => {
    await writer(ctx);
    const { other } = await target(ctx, input.id);
    if (hasContact(input.text)) throw no('Please remove phone numbers, email addresses and web addresses.');
    const [joined] = await ctx.db.select({ id: links.id }).from(links).where(and(eq(links.status, 'accepted'), or(and(eq(links.fromUserId, ctx.userId), eq(links.toUserId, other.userId)), and(eq(links.fromUserId, other.userId), eq(links.toUserId, ctx.userId))))).limit(1);
    if (!joined) throw no('Connect with this member first.', 'FORBIDDEN');
    await limit(`post:${ctx.userId}`, 5);
    const row = { text: input.text, status: 'pending', note: null, createdAt: new Date() };
    await ctx.db.insert(posts).values({ ...row, userId: ctx.userId, kind: 'recommendation', profileId: other.id }).onConflictDoUpdate({ target: [posts.userId, posts.profileId], set: row });
    return { ok: true as const };
  }),
  /** The writer can remove their own; the member recommended can remove a recommendation about them. */
  removePost: protectedProcedure.input(byId).mutation(async ({ ctx, input: { id } }) => {
    const [mine] = await ctx.db.select({ id: profiles.id }).from(profiles).where(eq(profiles.userId, ctx.userId)).limit(1);
    const own = mine ? or(eq(posts.userId, ctx.userId), eq(posts.profileId, mine.id)) : eq(posts.userId, ctx.userId);
    const [gone] = await ctx.db.delete(posts).where(and(eq(posts.id, id), ctx.session.user.role === 'admin' ? undefined : own)).returning({ id: posts.id });
    if (!gone) throw no('Not found', 'NOT_FOUND');
    return { ok: true as const };
  }),
  rsvp: protectedProcedure.input(byId.extend({ going: z.boolean() })).mutation(async ({ ctx, input: { id, going } }) => {
    if (!going) {
      await ctx.db.delete(networkRsvps).where(and(eq(networkRsvps.eventId, id), eq(networkRsvps.userId, ctx.userId)));
      return { ok: true as const };
    }
    await writer(ctx);
    const [event] = await ctx.db.select({ id: events.id }).from(events).where(and(eq(events.id, id), eq(events.status, 'published'), eq(events.category, 'networking'), gt(events.endDate, new Date()))).limit(1);
    if (!event) throw no('This meetup is not open any more.', 'NOT_FOUND');
    await ctx.db.insert(networkRsvps).values({ eventId: id, userId: ctx.userId }).onConflictDoNothing();
    return { ok: true as const };
  }),
  /** A CV is a private PDF that only accepted connections can open. null removes it. */
  cv: protectedProcedure.input(z.object({ data: z.string().max(2_900_000).nullable() })).mutation(async ({ ctx, input: { data } }) => {
    const mine = await writer(ctx);
    await limit(`cv:${ctx.userId}`, 5);
    const ref = data === null ? null : (await savePrivateFile(Buffer.from(data, 'base64'), { folder: 'network-cv', maxBytes: 2 * 1024 * 1024, allowed: ['application/pdf'] }).catch((err) => { throw no(err instanceof PrivateUploadError ? 'Please choose a PDF file of 2MB or smaller.' : 'Could not save the file. Please try again.'); })).ref;
    await ctx.db.update(profiles).set({ cv: ref }).where(eq(profiles.id, mine.id));
    await deletePrivateFile(mine.cv);
    return { ok: true as const };
  }),
  /** Takes a profile out of the network. The member sees that it was removed and may send it again. */
  adminHide: adminProcedure.input(byId).mutation(async ({ ctx, input: { id } }) => {
    const [gone] = await ctx.db.update(profiles).set({ status: 'rejected', approvedAt: null, note: 'Removed by our team.', changes: null, updatedAt: new Date() }).where(eq(profiles.id, id)).returning({ id: profiles.id });
    if (!gone) throw no('Not found', 'NOT_FOUND');
    await ctx.db.delete(networkReports).where(eq(networkReports.profileId, id));
    return { ok: true as const };
  }),
});
