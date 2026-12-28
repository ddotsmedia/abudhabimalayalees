import { and, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { networkConnections as c, networkProfiles as p, networkSaves, user } from '@/server/db/schema';
import { NETWORK_AREAS, NETWORK_DISTRICTS, NETWORK_EXPERIENCE, NETWORK_HELP, NETWORK_INDUSTRIES, NETWORK_LANGUAGES } from '@/lib/network-options';

export const NETWORK_PAGE_SIZE = 24;
export const FILTER_KEYS = ['area', 'industry', 'help', 'experience', 'language', 'district', 'status'] as const;
export type NetworkFilter = Record<(typeof FILTER_KEYS)[number], string[]> & { q: string; page: number; savedBy?: string };
export type Profile = typeof p.$inferSelect;

export async function myNetworkProfile(userId: string): Promise<Profile | null> {
  const [row] = await db.select().from(p).where(eq(p.userId, userId)).limit(1);
  return row ?? null;
}

/** Who may see other members: an admin, or a member who has been approved and shows their own profile. */
export const canBrowse = (mine: Profile | null, admin: boolean) => admin || !!(mine?.approvedAt && mine.visible && mine.status !== 'rejected');

export const isListed = (r: Profile) => r.status === 'approved' && r.visible;

/** A photo the member uploaded, or else the one on their account. */
export const photoOf = (r: Pick<Profile, 'id' | 'photo' | 'updatedAt'>, accountImage: string | null) => (r.photo ? `/api/network/photo/${r.id}?v=${r.updatedAt.getTime()}` : accountImage);

/** Only what a page shows leaves here: no account id, phone number, note or file reference. */
export function publicProfile(r: Profile, accountImage: string | null) {
  const { userId: _u, note: _n, whatsapp: _w, photo: _p, ...rest } = r;
  return { ...rest, image: photoOf(r, accountImage) };
}
export type PublicProfile = ReturnType<typeof publicProfile>;

const pick = <T extends string>(all: readonly T[], wanted: string[]) => all.filter((a) => wanted.includes(a));

export async function listNetwork(f: NetworkFilter) {
  const like = `%${f.q.replace(/[\\%_]/g, '\\$&')}%`;
  const [areas, industries, experience, languages, districts] = [pick(NETWORK_AREAS, f.area), pick(NETWORK_INDUSTRIES, f.industry), pick(NETWORK_EXPERIENCE, f.experience), pick(NETWORK_LANGUAGES, f.language), pick(NETWORK_DISTRICTS, f.district)];
  const helps = NETWORK_HELP.filter((h) => f.help.includes(h.key));
  const where = and(
    eq(p.status, 'approved'),
    eq(p.visible, true),
    f.q ? or(ilike(p.jobTitle, like), ilike(p.skills, like), ilike(p.displayName, like)) : undefined,
    areas.length ? inArray(p.area, areas) : undefined,
    industries.length ? inArray(p.industry, industries) : undefined,
    experience.length ? inArray(p.experience, experience) : undefined,
    districts.length ? inArray(p.district, districts) : undefined,
    languages.length ? sql`${p.languages} && ARRAY[${sql.join(languages.map((l) => sql`${l}`), sql`, `)}]::text[]` : undefined,
    f.status.includes('looking') ? eq(p.lookingForWork, true) : undefined,
    f.status.includes('hiring') ? eq(p.hiring, true) : undefined,
    helps.length ? or(...helps.map((h) => eq(p[h.key], true))) : undefined,
    f.savedBy ? inArray(p.id, db.select({ id: networkSaves.profileId }).from(networkSaves).where(eq(networkSaves.userId, f.savedBy))) : undefined
  );
  const [rows, [total]] = await Promise.all([
    db.select({ p, image: user.image }).from(p).innerJoin(user, eq(user.id, p.userId)).where(where).orderBy(desc(p.approvedAt), p.id).limit(NETWORK_PAGE_SIZE).offset((f.page - 1) * NETWORK_PAGE_SIZE),
    db.select({ n: count() }).from(p).where(where),
  ]);
  return { total: total?.n ?? 0, rows: rows.map((r) => publicProfile(r.p, r.image)) };
}

export async function networkCounts() {
  const [row] = await db
    .select({ members: count(), hiring: sql<number>`count(*) filter (where ${p.hiring})::int`, looking: sql<number>`count(*) filter (where ${p.lookingForWork})::int` })
    .from(p)
    .where(and(eq(p.status, 'approved'), eq(p.visible, true)));
  return row ?? { members: 0, hiring: 0, looking: 0 };
}

/** My requests both ways. A WhatsApp number leaves the database only for an accepted one. */
export async function myConnections(userId: string) {
  const rows = await db
    .select({ id: c.id, status: c.status, from: c.fromUserId, p, image: user.image })
    .from(c)
    .innerJoin(p, eq(p.userId, sql`case when ${c.fromUserId} = ${userId} then ${c.toUserId} else ${c.fromUserId} end`))
    .innerJoin(user, eq(user.id, p.userId))
    .where(and(or(eq(c.fromUserId, userId), eq(c.toUserId, userId)), sql`${p.approvedAt} is not null and ${p.status} <> 'rejected' and ${p.visible}`))
    .orderBy(desc(c.createdAt))
    .limit(200);
  return rows.map((r) => ({ id: r.id, status: r.status, sent: r.from === userId, profile: publicProfile(r.p, r.image), whatsapp: r.status === 'accepted' ? r.p.whatsapp : null }));
}
