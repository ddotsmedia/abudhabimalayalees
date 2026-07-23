import { eq, and, gte } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, products, productCategories, industries, classifieds, posts } from '@/server/db/schema';

// Business Directory Phase 13.2 — shared data-fetching for every
// sitemap surface (the combined `/sitemap.xml`, the hand-rolled
// `/sitemap_index.xml` + its 4 per-type child route handlers, and the
// human-readable `/sitemap` HTML page all need the same "which URLs
// are publicly real right now" answer). Centralized here rather than
// duplicated 5+ times so the gating rules (published businesses,
// active products under a published business) live in exactly one
// place. Queries `db` directly, not a `getServerCaller()` tRPC round
// trip — `src/app/sitemap.ts`/the route handlers below aren't real
// per-request React Server Components with header context the way
// page.tsx files are (same reasoning `src/server/jobs/email-
// campaigns.ts` already uses `db` directly rather than a tRPC caller).

// Same fallback convention as `src/lib/fraud-detection.ts` line ~87 —
// reused verbatim, not reinvented, per this project's own established
// "one env var, one fallback" pattern for building absolute URLs.
export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com';
}

export type SitemapBusinessEntry = { id: string; updatedAt: Date };
export type SitemapCategoryEntry = { slug: string };
export type SitemapIndustryEntry = { slug: string };
export type SitemapProductEntry = { businessId: string; productId: string; updatedAt: Date };
export type SitemapClassifiedEntry = { id: string; updatedAt: Date };
export type SitemapNewsEntry = { slug: string; updatedAt: Date };

// Every published business — same `status: 'published'` gate every
// other public business query in this app already uses (`businesses.
// list`, `businesses.getById`, etc).
export async function getSitemapBusinesses(): Promise<SitemapBusinessEntry[]> {
  const rows = await db
    .select({ id: businesses.id, updatedAt: businesses.updatedAt })
    .from(businesses)
    .where(eq(businesses.status, 'published'));
  return rows;
}

// Every product category, all 3 levels — `/categories/[slug]` renders
// for any level (a Level 1 node shows its Level 2 children, a Level 3
// leaf shows its own descendant-aggregated products), so every row in
// the tree is a real, publicly-viewable URL, not just the leaves.
// `product_categories` has no `updatedAt` column (only `createdAt` —
// see product-categories.ts), and this reference data has no edit UI
// this phase or any prior one, so `createdAt` would never actually
// reflect a modification — omitted rather than fabricated, same
// posture as Business Directory Phase 11.1's "don't fake categories."
export async function getSitemapCategories(): Promise<SitemapCategoryEntry[]> {
  const rows = await db.select({ slug: productCategories.slug }).from(productCategories);
  return rows;
}

// Same reasoning as categories — `industries` also has only
// `createdAt`, not `updatedAt` (see industries.ts), so `lastmod` is
// omitted here too rather than fabricated.
export async function getSitemapIndustries(): Promise<SitemapIndustryEntry[]> {
  const rows = await db.select({ slug: industries.slug }).from(industries);
  return rows;
}

// Every publicly-viewable product: `isActive` on the product itself
// AND its parent business is `status: 'published'` — a product can't
// be reached at its real URL
// (`/business-directory/[businessId]/products/[productId]`) at all if
// the parent business itself isn't published, mirroring the same
// two-level gate `/business-directory/[id]/products/[productId]`'s own
// page already enforces.
export async function getSitemapProducts(): Promise<SitemapProductEntry[]> {
  const rows = await db
    .select({ productId: products.id, businessId: products.businessId, updatedAt: products.updatedAt })
    .from(products)
    .innerJoin(businesses, eq(products.businessId, businesses.id))
    .where(and(eq(products.isActive, true), eq(businesses.status, 'published')));
  return rows;
}

// SEO Phase 3.1 — every publicly-viewable classified: same real gate
// `classifieds.ts` router's own `list` procedure already enforces
// (`status: 'active'` AND not-yet-expired AND `needsReview: false` —
// confirmed by reading that procedure directly, not assumed), so a
// sitemap entry is never emitted for a listing that `/classifieds`
// itself wouldn't surface. Real URL: `/classifieds/[id]`. `updatedAt`
// is a real column on `classifieds`, used for `lastmod` — same
// convention as businesses/products.
export async function getSitemapClassifieds(): Promise<SitemapClassifiedEntry[]> {
  const notExpired = gte(classifieds.expiresAt, new Date());
  const rows = await db
    .select({ id: classifieds.id, updatedAt: classifieds.updatedAt })
    .from(classifieds)
    .where(and(eq(classifieds.status, 'active'), notExpired, eq(classifieds.needsReview, false)));
  return rows;
}

// SEO Phase 3.1 — every publicly-viewable news post: same real gate
// `news.ts` router's own `list`/`getBySlug` procedures already enforce
// (`status: 'published'` — confirmed by reading both procedures
// directly). Real URL: `/news/[slug]`. `updatedAt` used for `lastmod`
// (same convention as businesses/products), not `publishedAt` —
// `updatedAt` reflects the true last real modification (an edit after
// publish bumps `updatedAt` but not `publishedAt`).
export async function getSitemapNews(): Promise<SitemapNewsEntry[]> {
  const rows = await db
    .select({ slug: posts.slug, updatedAt: posts.updatedAt })
    .from(posts)
    .where(eq(posts.status, 'published'));
  return rows;
}

// --- Hand-rolled XML building, shared by `/sitemap_index.xml` and its
// 4 per-type child route handlers (`src/app/sitemaps/*.xml/route.ts`)
// — the one place this task's "hand-roll a real route handler
// returning a `Response`" ask is implemented, so the actual
// `<sitemapindex>`/`<urlset>` XML string assembly isn't duplicated 5
// times. Next's own `sitemap.ts` convention (used by the combined
// `/sitemap.xml`) builds its own XML internally — this hand-rolled
// path is only for the surfaces task 2 explicitly asks for.

type XmlUrlEntry = { loc: string; lastmod?: Date; changefreq?: string; priority?: number };

// Minimal XML-entity escaping for the 5 characters XML itself
// reserves — every `loc` here is a URL Next's own encodeURI-safe
// template strings already produce (uuids/slugs, no raw user free text
// ever flows into a sitemap `<loc>` in this app), but escaping is
// still applied rather than assumed-safe, standard XML-output hygiene.
function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildUrlsetXml(entries: XmlUrlEntry[]): string {
  const urls = entries
    .map((e) => {
      const parts = [`    <loc>${escapeXml(e.loc)}</loc>`];
      if (e.lastmod) parts.push(`    <lastmod>${e.lastmod.toISOString()}</lastmod>`);
      if (e.changefreq) parts.push(`    <changefreq>${e.changefreq}</changefreq>`);
      if (e.priority != null) parts.push(`    <priority>${e.priority.toFixed(1)}</priority>`);
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildSitemapIndexXml(sitemapUrls: string[]): string {
  const entries = sitemapUrls
    .map((url) => `  <sitemap>\n    <loc>${escapeXml(url)}</loc>\n  </sitemap>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>\n`;
}

export const XML_RESPONSE_HEADERS = { 'Content-Type': 'application/xml; charset=utf-8' } as const;
