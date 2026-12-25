import { publicMemberWhere } from '@/lib/member-privacy';
import { eq, and, desc, gte, inArray, or, isNull } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, products, productCategories, classifieds, posts, jobs, members, events, infoArticles, communityQuestions } from '@/server/db/schema';
import { getServerCaller } from '@/lib/trpc/server';

// Business Directory Phase 13.2 — shared data-fetching for every
// sitemap surface (the combined `/sitemap.xml`, the hand-rolled
// `/sitemap_index.xml` + its per-type child route handlers, and the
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

export type SitemapBusinessEntry = { id: string; updatedAt: Date; logoUrl: string | null; name: string };
export type SitemapCategoryEntry = { slug: string };
export type SitemapIndustryEntry = { slug: string };
export type SitemapProductEntry = { businessId: string; productId: string; updatedAt: Date };
export type SitemapClassifiedEntry = { id: string; updatedAt: Date };
export type SitemapNewsEntry = { slug: string; title: string; updatedAt: Date };
// SEO Phase 7.6 — jobs has no image column at all (checked jobs.ts
// directly before assuming one — the brief's own <image:image> ask
// only applies "where there's a real field", and there isn't one
// here), so no image field is carried on this entry type.
export type SitemapJobEntry = { id: string; updatedAt: Date };
// `profileHandle`/`photo`/`name` carried through so the route handler
// can build the real handle-first canonical URL (Registration Phase
// 2.4's own convention, e.g. `similar-profiles-section.tsx` line ~46)
// and a real <image:image> from the member's actual `photo` column
// (not fabricated) with `name` as `image:title`.
export type SitemapMemberEntry = { id: string; profileHandle: string | null; updatedAt: Date; photo: string | null; name: string };
// `featuredImage`/`title` carried through the same way, from events'
// real `featuredImage` column.
export type SitemapEventEntry = { id: string; updatedAt: Date; featuredImage: string | null; title: string };

// Every published business — same `status: 'published'` gate every
// other public business query in this app already uses (`businesses.
// list`, `businesses.getById`, etc). `logoUrl`/`name` added in SEO
// Phase 7.6 to back a real <image:image> entry (a business's own
// uploaded logo, not a fabricated field).
export async function getSitemapBusinesses(): Promise<SitemapBusinessEntry[]> {
  const rows = await db
    .select({ id: businesses.id, updatedAt: businesses.updatedAt, logoUrl: businesses.logoUrl, name: businesses.name })
    .from(businesses)
    .where(eq(businesses.status, 'published'));
  return rows.map((r) => ({ ...r, logoUrl: r.logoUrl && absolute(r.logoUrl) }));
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
/** Only categories with an active product in them or below them: most of the tree is empty, and empty pages hurt the whole site. */
export async function getSitemapCategories(): Promise<SitemapCategoryEntry[]> {
  const [tree, used] = await Promise.all([
    db.select({ id: productCategories.id, parentId: productCategories.parentId, slug: productCategories.slug }).from(productCategories),
    db
      .selectDistinct({ id: products.categoryId })
      .from(products)
      .innerJoin(businesses, eq(products.businessId, businesses.id))
      .where(and(eq(products.isActive, true), eq(businesses.status, 'published'))),
  ]);
  return keepUsedBranches(tree, used.map((u) => u.id)).map((c) => ({ slug: c.slug }));
}

export function keepUsedBranches<T extends { id: string; parentId: string | null }>(tree: T[], usedIds: (string | null)[]): T[] {
  const byId = new Map(tree.map((c) => [c.id, c]));
  const keep = new Set<string>();
  for (const start of usedIds) {
    for (let c = start ? byId.get(start) : undefined; c && !keep.has(c.id); c = c.parentId ? byId.get(c.parentId) : undefined) keep.add(c.id);
  }
  return tree.filter((c) => keep.has(c.id));
}

export async function hasProducts(categoryIds: string[]): Promise<boolean> {
  if (categoryIds.length === 0) return false;
  const [row] = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(businesses, eq(products.businessId, businesses.id))
    .where(and(inArray(products.categoryId, categoryIds), eq(products.isActive, true), eq(businesses.status, 'published')))
    .limit(1);
  return !!row;
}

// Same reasoning as categories — `industries` also has only
// `createdAt`, not `updatedAt` (see industries.ts), so `lastmod` is
// omitted here too rather than fabricated.
export async function getSitemapIndustries(): Promise<SitemapIndustryEntry[]> {
  const list = await (await getServerCaller()).pages.listIndustries();
  return list.filter((i) => i.businessCount > 0).map((i) => ({ slug: i.slug }));
}

export async function getSitemapInfo() {
  return db
    .select({ slug: infoArticles.slug, category: infoArticles.category, title: infoArticles.title, updatedAt: infoArticles.updatedAt })
    .from(infoArticles)
    .where(eq(infoArticles.status, 'published'))
    .orderBy(desc(infoArticles.publishedAt));
}

/** Questions the community asked and an admin approved. */
export async function getSitemapQuestions() {
  return db.select({ slug: communityQuestions.slug, title: communityQuestions.title, at: communityQuestions.createdAt }).from(communityQuestions).where(eq(communityQuestions.status, 'approved')).orderBy(desc(communityQuestions.createdAt)).limit(5000);
}

/** Fixed public pages, for both sitemaps. */
export const SITEMAP_PAGES = [
  '/adm-group-registration', '/adm-llh-privilege-card', '/jobs', '/business-directory', '/healthcare', '/events', '/community', '/classifieds', '/news', '/info', '/norka', '/travel', '/ask', '/notices', '/associations', '/register-organisation', '/partners', '/rooms',
  '/industries', '/gallery', '/membership', '/about', '/contact', '/advertise', '/privacy', '/terms',
] as const;

const absolute = (url: string) => (/^https?:/i.test(url) ? url : `${getSiteUrl()}${url.startsWith('/') ? '' : '/'}${url}`);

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
    .select({ slug: posts.slug, title: posts.title, updatedAt: posts.updatedAt })
    .from(posts)
    .where(eq(posts.status, 'published'))
    .orderBy(desc(posts.publishedAt));
  return rows;
}

// SEO Phase 7.6 — every publicly-viewable job posting: same real gate
// `jobs.ts` router's own public `list`/`getById` procedures already
// enforce (`status: 'published'` AND not-yet-expired, where
// "not-yet-expired" is `expiresAt IS NULL OR expiresAt >= now()` —
// confirmed by reading `jobs.ts` directly, the exact `notExpired`
// condition it already builds, reused verbatim here rather than
// reinvented). Real URL: `/jobs/[id]`. `jobStatusEnum` is
// `['draft','published','closed','expired']` — there is no literal
// `'active'` value the brief's own prose assumes; `'published'` is the
// real "live and publicly visible" state, same value gate every other
// public job query in this app already uses.
export async function getSitemapJobs(): Promise<SitemapJobEntry[]> {
  const notExpired = or(isNull(jobs.expiresAt), gte(jobs.expiresAt, new Date()));
  const rows = await db
    .select({ id: jobs.id, updatedAt: jobs.updatedAt })
    .from(jobs)
    .where(and(eq(jobs.status, 'published'), notExpired!));
  return rows;
}

// SEO Phase 7.6 — every publicly-viewable member profile: same real
// gate `members.ts` router's own fully-public (no `ctx.userId`) list
// query already uses (line ~1294 of that router: `showOnDirectory:
// true` AND `isPubliclyVisible: true` AND `profileVisibility:
// 'public'`) — a route handler has no request/session context the way
// a page.tsx does, so this always uses the unauthenticated-viewer
// branch of that gate, never the `members_only`/`private`-if-owner
// branches `members.getById` applies for a real logged-in viewer.
// Respects Registration Phase 1.5's visibility tiers rather than
// bypassing them for the sake of a bigger sitemap. `profileHandle`/
// `photo`/`name` carried through for the route handler to build the
// real canonical URL + <image:image> (see `SitemapMemberEntry`'s own
// comment).
export async function getSitemapMembers(): Promise<SitemapMemberEntry[]> {
  const rows = await db
    .select({ id: members.id, profileHandle: members.profileHandle, updatedAt: members.updatedAt, photo: members.photo, name: members.name })
    .from(members)
    .where(publicMemberWhere);
  return rows;
}

// SEO Phase 7.6 — every publicly-viewable event: same real gate
// `events.ts` router's own public `getById` procedure already enforces
// (`status: 'published'` — confirmed by reading that procedure
// directly). Not additionally filtered by `startDate` — a past
// (`completed`) published event's own detail page remains reachable
// and correct forever (the public `list` procedure's own "upcoming" vs
// "past" split is a UI tab choice, not a visibility gate; both branches
// share the identical `status: 'published'` condition), so a sitemap
// entry is emitted for every published event regardless of whether it
// already happened. `eventStatusEnum` is `['draft','published',
// 'cancelled','completed']` — there is no literal `'active'` value the
// brief's own prose assumes; `'published'` is the real gate. Real URL:
// `/events/[id]` — despite `events` having its own unique `slug`
// column, the actual page route is `/events/[id]/page.tsx`, which reads
// `params.id` and calls `events.getById({ id })`, not a
// slug-based lookup (confirmed by reading that file directly, not
// assumed from the schema's slug column existing).
export async function getSitemapEvents(): Promise<SitemapEventEntry[]> {
  const rows = await db
    .select({ id: events.id, updatedAt: events.updatedAt, featuredImage: events.featuredImage, title: events.title })
    .from(events)
    .where(eq(events.status, 'published'));
  return rows.map((r) => ({ ...r, featuredImage: r.featuredImage && absolute(r.featuredImage) }));
}

// --- Hand-rolled XML building, shared by `/sitemap_index.xml` and its
// per-type child route handlers (`src/app/sitemaps/*.xml/route.ts`)
// — the one place this task's "hand-roll a real route handler
// returning a `Response`" ask is implemented, so the actual
// `<sitemapindex>`/`<urlset>` XML string assembly isn't duplicated
// once per type. Next's own `sitemap.ts` convention (used by the
// combined `/sitemap.xml`) builds its own XML internally — this
// hand-rolled path is only for the surfaces that explicitly ask for
// a real `<sitemapindex>`/hand-rolled child-sitemap shape.

type XmlUrlEntry = {
  loc: string;
  lastmod?: Date;
  changefreq?: string;
  priority?: number;
  // SEO Phase 7.6 — optional <image:image> extension (sitemap.org's
  // image sitemap extension, `image:loc` + `image:title`). Only ever
  // populated by a route handler when a real, non-fabricated image
  // field exists on the underlying row (business logo, event
  // featuredImage, member photo) — never added just because the brief
  // mentions the extension is "optional."
  image?: { loc: string; title?: string };
};

// Minimal XML-entity escaping for the 5 characters XML itself
// reserves — every `loc` here is a URL Next's own encodeURI-safe
// template strings already produce (uuids/slugs, no raw user free text
// ever flows into a sitemap `<loc>` in this app), but escaping is
// still applied rather than assumed-safe, standard XML-output hygiene.
// `image:title` (SEO Phase 7.6) DOES carry real user-entered free text
// (a business/event name, a member's name) — escaped the same way.
function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// SEO Phase 7.6 — `xmlns:image` is always declared on the root
// <urlset>, whether or not any individual entry actually carries an
// <image:image> block (an unused namespace declaration is valid XML
// and this keeps the root tag identical across every sitemap route
// regardless of which specific entries happen to have images this
// build, rather than conditionally toggling the root tag's own
// attributes based on data).
export function buildUrlsetXml(entries: XmlUrlEntry[]): string {
  const urls = entries
    .map((e) => {
      const parts = [`    <loc>${escapeXml(e.loc)}</loc>`];
      if (e.lastmod) parts.push(`    <lastmod>${e.lastmod.toISOString()}</lastmod>`);
      if (e.changefreq) parts.push(`    <changefreq>${e.changefreq}</changefreq>`);
      if (e.priority != null) parts.push(`    <priority>${e.priority.toFixed(1)}</priority>`);
      if (e.image) {
        const titlePart = e.image.title ? `\n      <image:title>${escapeXml(e.image.title)}</image:title>` : '';
        parts.push(`    <image:image>\n      <image:loc>${escapeXml(e.image.loc)}</image:loc>${titlePart}\n    </image:image>`);
      }
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;
}

export function buildSitemapIndexXml(sitemapUrls: string[]): string {
  const entries = sitemapUrls
    .map((url) => `  <sitemap>\n    <loc>${escapeXml(url)}</loc>\n  </sitemap>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>\n`;
}

// SEO Phase 7.6 — added a real `Cache-Control: public, max-age=86400`
// (24h), previously entirely absent (only `Content-Type` existed).
// Applied here, once, in the one shared constant every per-type child
// route handler already imports — not duplicated per-route. This is a
// real HTTP/CDN-facing cache-control header, a different layer than
// Next's own server-side `revalidate`/ISR export (see each route
// handler's own comment on why `revalidate = 3600` was chosen over a
// Redis-backed cache for this route family) — the two work together,
// not in place of each other: `revalidate` bounds how stale the
// server's own regenerated response can be, this header bounds how
// long a downstream browser/CDN may reuse a given response before
// asking again.
export const XML_RESPONSE_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, max-age=86400',
} as const;
