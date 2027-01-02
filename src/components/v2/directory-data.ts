import { socialLinks } from '@/server/db/schema/social-links';
import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/server/db';
import { isOpenBusiness } from '@/lib/business-hours';
import { businesses, businessCategories, businessReviews } from '@/server/db/schema';
import { BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';

export const PAGE_SIZE = 12;
export type Sort = 'recommended' | 'newest' | 'az';
export type View = 'grid' | 'list' | 'map';
export type DirectoryParams = { search?: string; area?: string; category?: string; verified?: boolean; open?: boolean; wa?: boolean; sort: Sort; view: View; page: number };

const LEGACY: Record<string, string> = { healthcare: 'medical', medical: 'medical', restaurant: 'restaurant' };

export function parseParams(sp: Record<string, string | string[] | undefined>): DirectoryParams {
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined))?.trim() || undefined;
  const sort = one('sort');
  const view = one('view');
  const page = Number(one('page'));
  return {
    search: one('search')?.slice(0, 100),
    area: one('area')?.slice(0, 120),
    category: one('category')?.slice(0, 160),
    verified: one('verified') === '1',
    open: one('open') === '1',
    wa: one('wa') === '1',
    sort: sort === 'newest' || sort === 'az' ? sort : 'recommended',
    view: view === 'list' || view === 'map' ? view : 'grid',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

const published = eq(businesses.status, 'published');

// the category slug matches the tree node + all descendants, or the legacy enum value that maps to it
export async function categoryFilter(slug: string): Promise<SQL | undefined> {
  const all = await db.select({ id: businessCategories.id, slug: businessCategories.slug, parentId: businessCategories.parentId }).from(businessCategories);
  const root = all.find((c) => c.slug === slug);
  const ids = new Set<string>();
  if (root) {
    ids.add(root.id);
    let grew = true;
    while (grew) {
      grew = false;
      for (const c of all) if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) { ids.add(c.id); grew = true; }
    }
  }
  const conds: SQL[] = [];
  if (ids.size) conds.push(inArray(businesses.categoryId, [...ids]));
  // bulk-imported businesses only carry the legacy enum value, so accept it directly as well
  const legacy = LEGACY[slug] ?? ((BUSINESS_CATEGORY_VALUES as readonly string[]).includes(slug) ? slug : undefined);
  if (legacy) conds.push(sql`${businesses.category}::text = ${legacy}`);
  if (!conds.length) return sql`false`;
  return or(...conds);
}

export async function getDirectory(p: DirectoryParams) {
  const filters: (SQL | undefined)[] = [published];
  if (p.search) {
    const q = `%${p.search.replace(/[%_]/g, '\\$&')}%`;
    filters.push(or(ilike(businesses.name, q), ilike(businesses.description, q), ilike(businesses.area, q)));
  }
  if (p.area) filters.push(ilike(businesses.area, p.area.replace(/[%_]/g, '\\$&')));
  if (p.verified) filters.push(eq(businesses.verificationStatus, 'verified'));
  if (p.category) filters.push(await categoryFilter(p.category));
  if (p.wa) filters.push(sql`coalesce(${businesses.whatsapp}, '') ~ '[0-9]'`);
  if (p.open) {
    const all = await db.select({ id: businesses.id, hours: businesses.structuredHours, holidays: businesses.holidayHours }).from(businesses).where(published);
    const ids = all.filter((b) => isOpenBusiness(b.hours, b.holidays)).map((b) => b.id);
    filters.push(ids.length ? inArray(businesses.id, ids) : sql`false`);
  }
  const where = and(...filters);

  const order = p.sort === 'newest' ? [desc(businesses.createdAt)] : p.sort === 'az' ? [asc(businesses.name)] : [desc(businesses.isFeatured), desc(sql`${businesses.verificationStatus} = 'verified'`), desc(businesses.createdAt)];

  const [[{ total }], rows, [{ withCoords }], areaRows, tileRows, featured, catRows] = await Promise.all([
    db.select({ total: count() }).from(businesses).where(where),
    db
      .select({
        id: businesses.id, name: businesses.name, description: businesses.description, category: businesses.category, categoryId: businesses.categoryId, area: businesses.area, emirate: businesses.emirate,
        phone: businesses.phone, whatsapp: businesses.whatsapp, logoUrl: businesses.logoUrl, coverImageUrl: businesses.coverImageUrl,
        latitude: businesses.latitude, longitude: businesses.longitude, createdAt: businesses.createdAt, isFeatured: businesses.isFeatured, hours: businesses.structuredHours, holidays: businesses.holidayHours,
        verified: sql<boolean>`${businesses.verificationStatus} = 'verified'`,
      })
      .from(businesses)
      .where(where)
      .orderBy(...order)
      .limit(p.view === 'map' ? 200 : PAGE_SIZE)
      .offset(p.view === 'map' ? 0 : (p.page - 1) * PAGE_SIZE),
    db.select({ withCoords: count() }).from(businesses).where(and(published, sql`${businesses.latitude} is not null and ${businesses.longitude} is not null`)),
    db.select({ area: businesses.area, n: count() }).from(businesses).where(and(published, sql`${businesses.area} is not null and ${businesses.area} <> ''`)).groupBy(businesses.area).orderBy(desc(count())).limit(12),
    db.select({ categoryId: businesses.categoryId, legacy: sql<string>`${businesses.category}::text`, n: count() }).from(businesses).where(published).groupBy(businesses.categoryId, businesses.category),
    db
      .select({ id: businesses.id, name: businesses.name, category: businesses.category, area: businesses.area })
      .from(businesses)
      .where(and(published, or(eq(businesses.isFeatured, true), eq(businesses.verificationStatus, 'verified'))))
      .orderBy(desc(businesses.isFeatured), desc(businesses.verifiedAt), desc(businesses.createdAt))
      .limit(3),
    db.select({ id: businessCategories.id, slug: businessCategories.slug, name: businessCategories.name, parentId: businessCategories.parentId }).from(businessCategories).orderBy(asc(businessCategories.name)),
  ]);

  // category tiles = root categories with counts including all descendants
  const roots = catRows.filter((c) => !c.parentId);
  const childrenOf = (id: string): string[] => [id, ...catRows.filter((c) => c.parentId === id).flatMap((c) => childrenOf(c.id))];
  const tiles = roots.map((r) => {
    const ids = new Set(childrenOf(r.id));
    return { slug: r.slug, name: r.name, n: tileRows.filter((t) => t.categoryId && ids.has(t.categoryId)).reduce((s, t) => s + t.n, 0) };
  });

  const activeCategory = p.category ? catRows.find((c) => c.slug === p.category)?.name ?? p.category : undefined;
  return { total, rows: rows.map(({ hours, holidays, ...r }) => ({ ...r, openNow: isOpenBusiness(hours, holidays) })), hasCoords: withCoords > 0, areas: areaRows.map((a) => a.area as string), tiles, featured, activeCategory };
}

export async function getBusinessProfile(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [b] = await db.select().from(businesses).where(and(eq(businesses.id, id), published)).limit(1);
  if (!b) return null;
  const [[agg], similar, social] = await Promise.all([
    db
      .select({ n: count(), avg: sql<number | null>`avg(${businessReviews.rating})`, r5: sql<number>`count(*) filter (where ${businessReviews.rating} = 5)`, r4: sql<number>`count(*) filter (where ${businessReviews.rating} = 4)`, r3: sql<number>`count(*) filter (where ${businessReviews.rating} = 3)`, r2: sql<number>`count(*) filter (where ${businessReviews.rating} = 2)`, r1: sql<number>`count(*) filter (where ${businessReviews.rating} = 1)` })
      .from(businessReviews)
      .where(and(eq(businessReviews.businessId, id), eq(businessReviews.moderationStatus, 'approved'))),
    db
      .select({ id: businesses.id, name: businesses.name, category: businesses.category, area: businesses.area, latitude: businesses.latitude, longitude: businesses.longitude })
      .from(businesses)
      .where(and(published, ne(businesses.id, id), b.categoryId ? eq(businesses.categoryId, b.categoryId) : sql`${businesses.category} = ${b.category}`))
      .orderBy(desc(businesses.createdAt))
      .limit(20),
    db.select().from(socialLinks).where(eq(socialLinks.businessId, id)),
  ]);

  // nearest first when both have coordinates, otherwise newest
  const dist = (s: { latitude: number | null; longitude: number | null }) =>
    b.latitude != null && b.longitude != null && s.latitude != null && s.longitude != null ? Math.hypot(s.latitude - b.latitude, s.longitude - b.longitude) : Infinity;
  const nearest = [...similar].sort((x, y) => dist(x) - dist(y)).slice(0, 4);
  return { b, agg: { n: agg.n, avg: agg.avg == null ? null : Number(agg.avg), bars: [Number(agg.r5), Number(agg.r4), Number(agg.r3), Number(agg.r2), Number(agg.r1)] }, similar: nearest, social };
}
