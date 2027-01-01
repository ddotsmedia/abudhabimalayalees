import { and, eq, isNull, sql } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import type { db as Db } from '@/server/db';
import { admGroupRegistrations } from '@/server/db/schema';
import { sendWelcomeMessage } from '@/lib/ddotscrm';

/** Compared as text: a new version starts a few seconds before its database update, when this status name may not exist yet. */
export const notRejected = sql`${admGroupRegistrations.status}::text <> 'rejected'`;

type Details = { fullName: string; whatsappNumber: string; uaeLocation: string; keralaLocation: string; profession: string; homeCountry?: string; homeState?: string };
export type Membership = { id: string; memberNo: number; alreadyRegistered: boolean; /** Is this the number in the signed-in person's profile? */ savedToProfile: boolean };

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

/** Ties an existing membership to an account. Both numbers must match, and it must not belong to another account. */
export async function linkMembership(db: typeof Db, userId: string, memberNo: number, whatsappNumber: string) {
  const [row] = await db
    .update(admGroupRegistrations)
    .set({ userId })
    .where(and(eq(admGroupRegistrations.memberNo, memberNo), eq(admGroupRegistrations.whatsappNumber, whatsappNumber), isNull(admGroupRegistrations.userId)))
    .returning({ memberNo: admGroupRegistrations.memberNo });
  return row ?? null;
}

/**
 * The one place a membership number is given out. One WhatsApp number = one membership number, for good:
 * registering again returns the same one. When the person is signed in it is tied to the account, so it is always in the profile.
 * Someone else's number is never given out: the name must match.
 */
export async function registerGroupMember(db: typeof Db, d: Details, userId: string | null): Promise<Membership> {
  const membership = await db.transaction(async (tx): Promise<Membership> => {
    // Two taps on "submit" at the same moment must not create two numbers.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'adm-member:' + d.whatsappNumber}))`);
    if (userId) await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'adm-member-user:' + userId}))`);
    const mine = userId ? await findMembership(tx as unknown as typeof Db, userId) : null;
    if (mine?.whatsappNumber === d.whatsappNumber) return { id: mine.id, memberNo: mine.memberNo, alreadyRegistered: true, savedToProfile: true };

    const rows = await tx.select().from(admGroupRegistrations).where(eq(admGroupRegistrations.whatsappNumber, d.whatsappNumber)).orderBy(admGroupRegistrations.memberNo);
    if (rows.length > 0) {
      const row = rows.find((r) => sameName(r.fullName, d.fullName));
      if (!row) throw new TRPCError({ code: 'CONFLICT', message: NAME_MISMATCH });
      const link = !!userId && !mine && !row.userId;
      if (link) await tx.update(admGroupRegistrations).set({ userId }).where(eq(admGroupRegistrations.id, row.id));
      return { id: row.id, memberNo: row.memberNo, alreadyRegistered: true, savedToProfile: link };
    }

    const [created] = await tx
      .insert(admGroupRegistrations)
      .values({ ...d, userId: mine ? null : userId })
      .returning({ id: admGroupRegistrations.id, memberNo: admGroupRegistrations.memberNo });
    return { ...created, alreadyRegistered: false, savedToProfile: !!userId && !mine };
  });
  // Only once per number, after it is really saved. Not awaited: the person should not wait for WhatsApp.
  if (!membership.alreadyRegistered) void sendWelcomeMessage({ ...d, memberNo: membership.memberNo });
  return membership;
}
