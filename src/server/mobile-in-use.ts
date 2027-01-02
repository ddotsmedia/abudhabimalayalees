import { and, isNotNull, ne, sql } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, user } from '@/server/db/schema';

export const MOBILE_TAKEN = 'This mobile number is already registered. Please log in instead.';

/** Does another website account already use this mobile number? Older numbers were typed freely, so the last nine digits are compared. */
export async function mobileInUse(db: typeof Db, phone: string, exceptUserId: string | null): Promise<boolean> {
  const last9 = phone.replace(/\D/g, '').slice(-9);
  const same = (column: typeof members.phone | typeof user.phoneNumber) => sql`right(regexp_replace(${column}, '[^0-9]', '', 'g'), 9) = ${last9}`;
  const [member] = await db.select({ id: members.id }).from(members).where(and(isNotNull(members.userId), exceptUserId ? ne(members.userId, exceptUserId) : undefined, same(members.phone))).limit(1);
  if (member) return true;
  const [account] = await db.select({ id: user.id }).from(user).where(and(exceptUserId ? ne(user.id, exceptUserId) : undefined, same(user.phoneNumber))).limit(1);
  return !!account;
}
