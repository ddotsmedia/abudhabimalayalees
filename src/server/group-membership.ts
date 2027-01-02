import { and, eq, isNull, sql } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import type { db as Db } from '@/server/db';
import { admGroupRegistrations, memberRequests, user } from '@/server/db/schema';
import { readEditToken } from '@/server/member-edit';

/** Compared as text: a new version starts a few seconds before its database update, when this status name may not exist yet. */
export const notRejected = sql`${admGroupRegistrations.status}::text <> 'rejected'`;

type Details = { fullName: string; whatsappNumber: string; uaeLocation: string; keralaLocation: string; profession: string; homeCountry?: string; homeState?: string };
export type Membership = { id: string; memberNo: number; alreadyRegistered: boolean; /** Is this the number in the signed-in person's profile? */ savedToProfile: boolean; /** Waiting for an admin to confirm this account is the member. */ linkWaiting?: boolean };

export const NAME_MISMATCH = 'This WhatsApp number is already registered under a different name.';
export const sameName = (a: string, b: string) => a.trim().replace(/\s+/g, ' ').toLowerCase() === b.trim().replace(/\s+/g, ' ').toLowerCase();

export async function findMembership(db: typeof Db, userId: string) {
  const [row] = await db
    .select({ id: admGroupRegistrations.id, memberNo: admGroupRegistrations.memberNo, whatsappNumber: admGroupRegistrations.whatsappNumber, fullName: admGroupRegistrations.fullName, cardCode: admGroupRegistrations.cardCode, since: admGroupRegistrations.submittedAt, status: admGroupRegistrations.status })
    .from(admGroupRegistrations)
    .where(eq(admGroupRegistrations.userId, userId))
    .limit(1);
  return row ?? null;
}

/**
 * Ties an existing, unowned membership to an account. Only proof that cannot be picked up from knowing the person
 * links at once: the edit key of the device that registered, or an account whose confirmed phone is that number.
 * Anything else waits for an admin.
 */
async function linkOrAsk(db: typeof Db, userId: string, row: { id: string; whatsappNumber: string }, editKey?: string): Promise<'linked' | 'waiting'> {
  const [account] = await db.select({ phone: user.phoneNumber, verified: user.phoneNumberVerified }).from(user).where(eq(user.id, userId));
  if ((editKey && readEditToken(editKey) === row.id) || (account?.verified && account.phone === row.whatsappNumber)) {
    await db.update(admGroupRegistrations).set({ userId }).where(and(eq(admGroupRegistrations.id, row.id), isNull(admGroupRegistrations.userId)));
    await db.delete(memberRequests).where(and(eq(memberRequests.kind, 'link'), eq(memberRequests.userId, userId)));
    return 'linked';
  }
  // One request per account at a time.
  await db.delete(memberRequests).where(and(eq(memberRequests.kind, 'link'), eq(memberRequests.userId, userId)));
  await db.insert(memberRequests).values({ kind: 'link', registrationId: row.id, userId });
  return 'waiting';
}

/** The person gave a membership number and its WhatsApp number. Null when they do not match an unowned membership. */
export async function linkMembership(db: typeof Db, userId: string, memberNo: number, whatsappNumber: string, editKey?: string) {
  const [row] = await db
    .select({ id: admGroupRegistrations.id, memberNo: admGroupRegistrations.memberNo, whatsappNumber: admGroupRegistrations.whatsappNumber })
    .from(admGroupRegistrations)
    .where(and(eq(admGroupRegistrations.memberNo, memberNo), eq(admGroupRegistrations.whatsappNumber, whatsappNumber), isNull(admGroupRegistrations.userId)))
    .limit(1);
  if (!row) return null;
  return { memberNo: row.memberNo, waiting: (await linkOrAsk(db, userId, row, editKey)) === 'waiting' };
}

/**
 * The one place a membership number is given out. One WhatsApp number = one membership number, for good:
 * registering again returns the same one. When the person is signed in it is tied to the account, so it is always in the profile.
 * Someone else's number is never given out: the name must match.
 */
export async function registerGroupMember(db: typeof Db, d: Details, userId: string | null, editKey?: string): Promise<Membership> {
  return db.transaction(async (tx) => {
    // Two taps on "submit" at the same moment must not create two numbers.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'adm-member:' + d.whatsappNumber}))`);
    if (userId) await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'adm-member-user:' + userId}))`);
    const mine = userId ? await findMembership(tx as unknown as typeof Db, userId) : null;
    if (mine?.whatsappNumber === d.whatsappNumber) return { id: mine.id, memberNo: mine.memberNo, alreadyRegistered: true, savedToProfile: true };

    const rows = await tx.select().from(admGroupRegistrations).where(eq(admGroupRegistrations.whatsappNumber, d.whatsappNumber)).orderBy(admGroupRegistrations.memberNo);
    if (rows.length > 0) {
      const row = rows.find((r) => sameName(r.fullName, d.fullName));
      if (!row) throw new TRPCError({ code: 'CONFLICT', message: NAME_MISMATCH });
      const asked = userId && !mine && !row.userId ? await linkOrAsk(tx as unknown as typeof Db, userId, row, editKey) : null;
      return { id: row.id, memberNo: row.memberNo, alreadyRegistered: true, savedToProfile: asked === 'linked', linkWaiting: asked === 'waiting' };
    }

    const [created] = await tx
      .insert(admGroupRegistrations)
      .values({ ...d, userId: mine ? null : userId })
      .returning({ id: admGroupRegistrations.id, memberNo: admGroupRegistrations.memberNo });
    return { ...created, alreadyRegistered: false, savedToProfile: !!userId && !mine };
  });
}
