import { eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, user } from '@/server/db/schema';

/**
 * Notices are filed under a member record, and an email sign-up may not have one yet.
 * A record made here is private: it must never put anyone on a public list.
 */
export async function noticeMemberId(db: typeof Db, userId: string): Promise<string | null> {
  const find = () => db.select({ id: members.id }).from(members).where(eq(members.userId, userId)).limit(1);
  const [have] = await find();
  if (have) return have.id;
  const [u] = await db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, userId)).limit(1);
  if (!u) return null;
  await db.insert(members).values({ userId, name: u.name, email: u.email, isPubliclyVisible: false, showOnDirectory: false, profileVisibility: 'private' }).onConflictDoNothing();
  return (await find())[0]?.id ?? null;
}
