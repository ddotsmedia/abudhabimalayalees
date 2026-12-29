import { and, asc, count, desc, eq, gt, ilike, inArray, ne, notInArray, or, sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { admGroupRegistrations, networkConnections as c, events, networkBlocks, networkPosts as posts, networkProfiles as p, networkRsvps, networkSaves, networkViews, user } from '@/server/db/schema';
import { NETWORK_AREAS, NETWORK_DISTRICTS, NETWORK_EXPERIENCE, NETWORK_HELP, NETWORK_INDUSTRIES, NETWORK_LANGUAGES } from '@/lib/network-options';

export const NETWORK_PAGE_SIZE = 24;
export const FILTER_KEYS = ['area', 'industry', 'help', 'experience', 'language', 'district', 'status'] as const;
export type NetworkFilter = Record<(typeof FILTER_KEYS)[number], string[]> & { q: string; page: number; savedBy?: string; viewer?: string };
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
export function publicProfile(r: Profile, accountImage: string | null, approvedMember = false) {
  const { userId: _u, note: _n, whatsapp: _w, photo: _p, changes: _c, cv: _cv, weeklyEmail: _e, showMemberBadge, ...rest } = r;
  return { ...rest, image: photoOf(r, accountImage), member: approvedMember && showMemberBadge };
}
export type PublicProfile = ReturnType<typeof publicProfile>;

/** Which of these accounts hold an approved group membership. Only used for the opt-in badge. */
export async function approvedMembers(userIds: string[]): Promise<Set<string>> {
  if (!userIds.length) return new Set();
  const rows = await db.select({ id: admGroupRegistrations.userId }).from(admGroupRegistrations).where(and(inArray(admGroupRegistrations.userId, userIds), eq(admGroupRegistrations.status, 'completed')));
  return new Set(rows.map((r) => r.id!));
}

const pick = <T extends string>(all: readonly T[], wanted: string[]) => all.filter((a) => wanted.includes(a));

export async function listNetwork(f: NetworkFilter) {
  const like = `%${f.q.replace(/[\\%_]/g, '\\$&')}%`;
  const [areas, industries, experience, languages, districts] = [pick(NETWORK_AREAS, f.area), pick(NETWORK_INDUSTRIES, f.industry), pick(NETWORK_EXPERIENCE, f.experience), pick(NETWORK_LANGUAGES, f.language), pick(NETWORK_DISTRICTS, f.district)];
  const helps = NETWORK_HELP.filter((h) => f.help.includes(h.key));
  const hidden = f.viewer ? await blockedWith(f.viewer) : [];
  const where = and(
    hidden.length ? notInArray(p.userId, hidden) : undefined,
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
  const members = await approvedMembers(rows.map((r) => r.p.userId));
  return { total: total?.n ?? 0, rows: rows.map((r) => publicProfile(r.p, r.image, members.has(r.p.userId))) };
}

/** Account ids this member blocked, or was blocked by. Neither side sees the other anywhere. */
export async function blockedWith(userId: string): Promise<string[]> {
  const rows = await db.select().from(networkBlocks).where(or(eq(networkBlocks.userId, userId), eq(networkBlocks.blockedId, userId)));
  return rows.map((r) => (r.userId === userId ? r.blockedId : r.userId));
}

/** People this member blocked, to undo it. */
export async function myBlocks(userId: string) {
  return db.select({ userId: networkBlocks.blockedId, name: sql<string>`coalesce(${p.displayName}, 'A former member')`, profileId: p.id }).from(networkBlocks).leftJoin(p, eq(p.userId, networkBlocks.blockedId)).where(eq(networkBlocks.userId, userId));
}

/** Members in the same line of work, from the same district, or sharing a less common language, not yet connected. */
export async function suggestedFor(mine: Profile, hidden: string[]) {
  const langs = mine.languages.filter((l) => l !== 'Malayalam' && l !== 'English');
  const lang = langs.length ? sql`${p.languages} && ARRAY[${sql.join(langs.map((l) => sql`${l}`), sql`, `)}]::text[]` : sql`false`;
  const district = mine.district ? sql`${p.district} = ${mine.district}` : sql`false`;
  const score = sql<number>`(case when ${p.industry} = ${mine.industry} then 3 else 0 end) + (case when ${district} then 2 else 0 end) + (case when ${lang} then 1 else 0 end)`;
  const rows = await db
    .select({ p, image: user.image })
    .from(p)
    .innerJoin(user, eq(user.id, p.userId))
    .where(and(
      eq(p.status, 'approved'), eq(p.visible, true), ne(p.userId, mine.userId), sql`${score} > 0`,
      hidden.length ? notInArray(p.userId, hidden) : undefined,
      sql`not exists (select 1 from network_connections n where (n.from_user_id = ${mine.userId} and n.to_user_id = ${p.userId}) or (n.to_user_id = ${mine.userId} and n.from_user_id = ${p.userId}))`
    ))
    .orderBy(desc(score), desc(p.approvedAt))
    .limit(4);
  const members = await approvedMembers(rows.map((r) => r.p.userId));
  return rows.map((r) => publicProfile(r.p, r.image, members.has(r.p.userId)));
}

/** Members who saw this profile in the last seven days. */
export async function viewsThisWeek(profileId: string) {
  const [row] = await db.select({ n: sql<number>`count(distinct ${networkViews.viewerId})::int` }).from(networkViews).where(and(eq(networkViews.profileId, profileId), sql`${networkViews.day} > current_date - 7`));
  return row?.n ?? 0;
}

const author = { name: p.displayName, job: p.jobTitle, profileId: p.id };
/** Approved posts by shown members, plus this viewer's own (with its state). */
const readable = (viewer: string, hidden: string[]) => and(
  or(eq(posts.userId, viewer), and(eq(posts.status, 'approved'), eq(p.status, 'approved'), eq(p.visible, true))),
  hidden.length ? notInArray(posts.userId, hidden) : undefined
);

export async function helpBoard(viewer: string) {
  const hidden = await blockedWith(viewer);
  const fields = { id: posts.id, userId: posts.userId, parentId: posts.parentId, text: posts.text, status: posts.status, note: posts.note, createdAt: posts.createdAt, ...author };
  const asks = await db.select(fields).from(posts).innerJoin(p, eq(p.userId, posts.userId)).where(and(eq(posts.kind, 'help'), readable(viewer, hidden))).orderBy(desc(posts.createdAt)).limit(50);
  const replies = asks.length ? await db.select(fields).from(posts).innerJoin(p, eq(p.userId, posts.userId)).where(and(eq(posts.kind, 'reply'), inArray(posts.parentId, asks.map((a) => a.id)), readable(viewer, hidden))).orderBy(asc(posts.createdAt)) : [];
  const clean = ({ userId, ...r }: (typeof asks)[number]) => ({ ...r, mine: userId === viewer });
  return asks.map((a) => ({ ...clean(a), replies: replies.filter((r) => r.parentId === a.id).map(clean) }));
}

export async function recommendationsFor(profileId: string, viewer: string) {
  const hidden = await blockedWith(viewer);
  const rows = await db.select({ id: posts.id, userId: posts.userId, text: posts.text, status: posts.status, note: posts.note, ...author }).from(posts).innerJoin(p, eq(p.userId, posts.userId)).where(and(eq(posts.kind, 'recommendation'), eq(posts.profileId, profileId), readable(viewer, hidden))).orderBy(desc(posts.createdAt)).limit(20);
  return rows.map(({ userId, profileId: from, ...r }) => ({ ...r, from, mine: userId === viewer }));
}

/** Coming events marked as networking, with who said they are going. */
export async function meetups(viewer: string) {
  return db
    .select({ id: events.id, title: events.title, startDate: events.startDate, venue: events.venue, city: events.city, going: sql<number>`count(${networkRsvps.userId})::int`, me: sql<boolean>`coalesce(bool_or(${networkRsvps.userId} = ${viewer}), false)` })
    .from(events)
    .leftJoin(networkRsvps, eq(networkRsvps.eventId, events.id))
    .where(and(eq(events.status, 'published'), eq(events.category, 'networking'), gt(events.endDate, new Date())))
    .groupBy(events.id)
    .orderBy(asc(events.startDate))
    .limit(30);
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
    .select({ id: c.id, status: c.status, purpose: c.purpose, from: c.fromUserId, p, image: user.image })
    .from(c)
    .innerJoin(p, eq(p.userId, sql`case when ${c.fromUserId} = ${userId} then ${c.toUserId} else ${c.fromUserId} end`))
    .innerJoin(user, eq(user.id, p.userId))
    .where(and(or(eq(c.fromUserId, userId), eq(c.toUserId, userId)), eq(p.status, 'approved'), eq(p.visible, true)))
    .orderBy(desc(c.createdAt))
    .limit(200);
  const hidden = await blockedWith(userId);
  return rows.filter((r) => !hidden.includes(r.p.userId)).map((r) => ({ id: r.id, status: r.status, purpose: r.purpose, hasCv: r.status === 'accepted' && !!r.p.cv, sent: r.from === userId, profile: publicProfile(r.p, r.image), whatsapp: r.status === 'accepted' ? r.p.whatsapp : null }));
}
