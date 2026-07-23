import type { MetadataRoute } from 'next';
import {
  getSiteUrl,
  getSitemapBusinesses,
  getSitemapCategories,
  getSitemapIndustries,
  getSitemapProducts,
  getSitemapClassifieds,
  getSitemapNews,
} from '@/lib/sitemap';

// Business Directory Phase 13.2 task 1 — the combined `/sitemap.xml`,
// using Next 16's native `src/app/sitemap.ts` (`MetadataRoute.Sitemap`)
// convention rather than hand-rolling this one — Next auto-serves it
// at `/sitemap.xml` with the correct `<urlset>` XML and
// `application/xml` content-type, the idiomatic approach for a single
// combined sitemap. The separate hand-rolled `/sitemap_index.xml` +
// per-type child route handlers (task 2, `src/app/sitemap_index.xml/
// route.ts`) exist alongside this for the real `<sitemapindex>` shape
// task 2 explicitly asks for — this file and that one intentionally
// duplicate the same underlying rows via the shared `src/lib/
// sitemap.ts` helpers, not the same file, since Next's own multi-
// sitemap convention (`generateSitemaps()`) produces `/sitemap/0.xml`
// -style paths rather than the named-index shape task 2 asks for. See
// that route handler's own comment for the fuller reconciliation.
//
// Real URLs only — every entry below reads from the live DB via the
// same gating (`published` businesses, `isActive` products under a
// `published` business) every public query in this app already
// enforces. Task's own "/products/[id] if publicly viewable" is
// reconciled to this app's real nested route,
// `/business-directory/[businessId]/products/[productId]` — no top-
// level `/products/[id]` page exists (only `/products/compare`, from
// Business Directory Phase 13.1). See BLOCKERS.md #165.
//
// `revalidate = 3600` — unbriefed but necessary: this file has no
// `headers()`/`cookies()` call (unlike every other page in this app,
// which is why they're all dynamic-by-default per-request renders —
// see this app's own real build output, where `/sitemap.xml` was the
// only sitemap-family route Next marked `○` static instead of `ƒ`
// dynamic). Left un-annotated, Next statically renders this file once
// at build time and serves that same snapshot forever — a real
// business publishing or a product going active/inactive between
// deploys would never show up in `/sitemap.xml` until the next
// `pnpm build`. An hourly ISR revalidation keeps it acceptably fresh
// for a sitemap (crawlers re-fetch periodically anyway, not on every
// publish) without going fully dynamic/per-request. See BLOCKERS.md
// #165.
//
// SEO Phase 3.1 — this task's own brief cites "Phase 6.2" as the prior
// sitemap work; no sitemap-related work exists anywhere at Phase 6.2 in
// this project's real history — the actual prior work is Business
// Directory Phase 13.2 (the file this comment block already documents
// above). Same "brief cites a phase number that doesn't match reality"
// pattern this project has hit before (e.g. Business Directory Phase
// 13.1's own "Phase 6.4" mismatch). Logged, not blocked on — see
// BLOCKERS.md #173.
//
// This phase closes a real gap Phase 13.2 left: the combined
// `/sitemap.xml` had no homepage entry and no classifieds/news entries
// at all. Added below: the homepage (`priority: 1.0`, bare `siteUrl`,
// no DB query), classifieds (`priority: 0.7`, `changeFrequency:
// 'daily'` — new listings appear often, per this task's own reasoning),
// and news (`priority: 0.6`, `changeFrequency: 'weekly'` — undocumented
// by the brief, chosen because articles don't change after publishing
// but new ones appear periodically, a slower cadence than classifieds'
// constant listing churn). Business entries' priority is bumped `0.7`
// → `0.8` per this task's own explicit new number, overriding Phase
// 13.2's guess. Categories/industries/products are untouched — this
// task doesn't name them, so Phase 13.2's existing `monthly`/`0.5` and
// `weekly`/`0.6` values stand. See BLOCKERS.md #174.
//
// 50k-URL cap (task 4) — real production row counts (checked directly,
// see BLOCKERS.md #175 for the exact numbers) are tiny (single digits
// to low hundreds across every entity type combined), nowhere close to
// Google's 50,000-URL-per-sitemap limit. No pagination/splitting logic
// is built for a scale that doesn't exist — if any single entity type
// ever approached that count, the natural place to split would be that
// type's own per-type child sitemap under `src/app/sitemaps/*.xml/`
// (already split by entity type since Phase 13.2), not this combined
// file. Same "don't over-engineer for a scale that doesn't exist"
// posture as Business Directory Phase 13.1's own scale reconciliation.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [businessList, categoryList, industryList, productList, classifiedList, newsList] = await Promise.all([
    getSitemapBusinesses(),
    getSitemapCategories(),
    getSitemapIndustries(),
    getSitemapProducts(),
    getSitemapClassifieds(),
    getSitemapNews(),
  ]);

  // SEO Phase 3.1 task 2 — the site's own root URL, previously entirely
  // absent from its own sitemap. No DB query — just `siteUrl` itself.
  const homepageEntry: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: 'daily',
      priority: 1.0,
    },
  ];

  const businessEntries: MetadataRoute.Sitemap = businessList.map((b) => ({
    url: `${siteUrl}/business-directory/${b.id}`,
    lastModified: b.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const categoryEntries: MetadataRoute.Sitemap = categoryList.map((c) => ({
    url: `${siteUrl}/categories/${c.slug}`,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  const industryEntries: MetadataRoute.Sitemap = industryList.map((i) => ({
    url: `${siteUrl}/industries/${i.slug}`,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  // Products get the same `weekly` cadence as businesses (not
  // specified by the brief — documented choice, see BLOCKERS.md #165):
  // unit price/MOQ/availability on a live B2B catalog row can change
  // about as often as a business's own listing details, so there's no
  // principled reason to give products a slower cadence. Priority
  // slightly below businesses (0.6 vs 0.7) — a product page is one
  // level deeper in the site's own hierarchy than the business page it
  // belongs to.
  const productEntries: MetadataRoute.Sitemap = productList.map((p) => ({
    url: `${siteUrl}/business-directory/${p.businessId}/products/${p.productId}`,
    lastModified: p.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.6,
  }));

  // SEO Phase 3.1 task 2 — classifieds: `priority: 0.7`,
  // `changeFrequency: 'daily'`, both this task's own explicit numbers.
  // Real URL: `/classifieds/[id]`.
  const classifiedEntries: MetadataRoute.Sitemap = classifiedList.map((c) => ({
    url: `${siteUrl}/classifieds/${c.id}`,
    lastModified: c.updatedAt,
    changeFrequency: 'daily',
    priority: 0.7,
  }));

  // SEO Phase 3.1 task 2 — news: `priority: 0.6` (task's own explicit
  // number), `changeFrequency: 'weekly'` (undocumented by the brief —
  // see this file's header comment for the reasoning). Real URL:
  // `/news/[slug]`.
  const newsEntries: MetadataRoute.Sitemap = newsList.map((n) => ({
    url: `${siteUrl}/news/${n.slug}`,
    lastModified: n.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.6,
  }));

  return [
    ...homepageEntry,
    ...businessEntries,
    ...categoryEntries,
    ...industryEntries,
    ...productEntries,
    ...classifiedEntries,
    ...newsEntries,
  ];
}
