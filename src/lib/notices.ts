import { and, count, desc, eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { communityNotices as notices } from '@/server/db/schema';

export const NOTICE_PAGE = 15;

/** Approved notices. Nothing here selects who sent them. */
export async function listNotices({ kind, page }: { kind?: string; page: number }) {
  const where = and(eq(notices.status, 'approved'), kind ? eq(notices.kind, kind) : undefined);
  const [[{ n }], rows] = await Promise.all([
    db.select({ n: count() }).from(notices).where(where),
    db.select({ id: notices.id, kind: notices.kind, title: notices.title, details: notices.details, at: notices.createdAt }).from(notices).where(where).orderBy(desc(notices.createdAt)).limit(NOTICE_PAGE).offset((page - 1) * NOTICE_PAGE),
  ]);
  return { rows, pages: Math.max(1, Math.ceil(n / NOTICE_PAGE)) };
}

export async function myNotices(userId: string) {
  return db.select({ id: notices.id, title: notices.title, status: notices.status, note: notices.note, at: notices.createdAt }).from(notices).where(eq(notices.ownerId, userId)).orderBy(desc(notices.createdAt)).limit(20);
}
