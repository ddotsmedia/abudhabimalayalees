import { and, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { db } from '@/server/db';
import { networkProfiles as p, user } from '@/server/db/schema';
import { NETWORK_AREAS, NETWORK_HELP, NETWORK_INDUSTRIES } from '@/lib/network-options';

export const NETWORK_PAGE_SIZE = 24;
export type NetworkFilter = { q: string; area: string[]; industry: string[]; help: string[]; page: number };

export async function myNetworkProfile(userId: string): Promise<typeof p.$inferSelect | null> {
  const [row] = await db.select().from(p).where(eq(p.userId, userId)).limit(1);
  return row ?? null;
}

/** Who may see other members: an admin, or a member who has been approved and shows their own profile. */
export const canBrowse = (mine: Awaited<ReturnType<typeof myNetworkProfile>>, admin: boolean) => admin || !!(mine?.approvedAt && mine.visible && mine.status !== 'rejected');

export async function listNetwork({ q, area, industry, help, page }: NetworkFilter) {
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const areas = NETWORK_AREAS.filter((a) => area.includes(a));
  const industries = NETWORK_INDUSTRIES.filter((i) => industry.includes(i));
  const helps = NETWORK_HELP.filter((h) => help.includes(h.key));
  const where = and(
    eq(p.status, 'approved'),
    eq(p.visible, true),
    q ? or(ilike(p.jobTitle, like), ilike(p.skills, like), ilike(p.displayName, like)) : undefined,
    areas.length ? inArray(p.area, areas) : undefined,
    industries.length ? inArray(p.industry, industries) : undefined,
    helps.length ? or(...helps.map((h) => eq(p[h.key], true))) : undefined
  );
  const [rows, [total]] = await Promise.all([
    db.select({ p, photo: user.image }).from(p).innerJoin(user, eq(user.id, p.userId)).where(where).orderBy(desc(p.approvedAt), p.id).limit(NETWORK_PAGE_SIZE).offset((page - 1) * NETWORK_PAGE_SIZE),
    db.select({ n: count() }).from(p).where(where),
  ]);
  // Only what a card shows leaves here: no account id, phone or email.
  return { total: total?.n ?? 0, rows: rows.map(({ p: { userId: _, note: __, ...r }, photo }) => ({ ...r, photo })) };
}
