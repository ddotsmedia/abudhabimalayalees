export const dynamic = 'force-dynamic';
import type { MetadataRoute } from 'next';
import {
  getSiteUrl,
  getSitemapBusinesses,
  getSitemapCategories,
  getSitemapIndustries,
  getSitemapProducts,
  getSitemapClassifieds,
  getSitemapNews,
  getSitemapJobs,
  getSitemapMembers,
  getSitemapEvents,
  getSitemapInfo,
  getSitemapQuestions,
  SITEMAP_PAGES,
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
//
// SEO Phase 7.6 — 3 genuine gaps against this task's own (mislabeled
// "Phase 7.3," see PROMPTS.md) brief closed here in sync with
// `/sitemap_index.xml` + its 3 new per-type children (this file's own
// header comment above already establishes the two are meant to
// describe the same real URLs identically — a prior phase already
// caught+fixed a priority-mismatch bug from forgetting to update both,
// not repeated here): jobs (`priority: 0.9`, `daily`), profiles
// (`priority: 0.7`, `weekly`, handle-first URL with `/directory/[id]`
// fallback), events (`priority: 0.6`, `weekly`) — all 3 numbers are
// this task's own explicit brief values. Categories' priority is also
// bumped `0.5` -> `0.7` here (see `src/app/sitemaps/categories.xml/
// route.ts`'s own comment for why this isn't overriding a deliberate
// prior decision). `images` (Next's native `MetadataRoute.Sitemap`
// per-entry `images: string[]` field, confirmed to exist in Next's own
// installed type declarations, not assumed) added for businesses
// (`logoUrl`), profiles (`photo`), and events (`featuredImage`) — only
// where a real, non-fabricated image column exists on the underlying
// row; jobs/categories/industries/products/classifieds/news have none,
// so none of those gained an `images` array. See BLOCKERS.md #240.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [businessList, categoryList, industryList, productList, classifiedList, newsList, jobList, memberList, eventList, infoList, questionList] =
    await Promise.all([
      getSitemapBusinesses(),
      getSitemapCategories(),
      getSitemapIndustries(),
      getSitemapProducts(),
      getSitemapClassifieds(),
      getSitemapNews(),
      getSitemapJobs(),
      getSitemapMembers(),
      getSitemapEvents(),
      getSitemapInfo(),
      getSitemapQuestions(),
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

  // Audit F11 — public section hubs, mirrored in src/app/sitemaps/hubs.xml.
  const hubEntries: MetadataRoute.Sitemap = SITEMAP_PAGES.map((path) => ({
    url: `${siteUrl}${path}`,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const businessEntries: MetadataRoute.Sitemap = businessList.map((b) => ({
    url: `${siteUrl}/business-directory/${b.id}`,
    lastModified: b.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.8,
    ...(b.logoUrl ? { images: [b.logoUrl] } : {}),
  }));

  // SEO Phase 7.6 — priority bumped `0.5` -> `0.7`, this task's own
  // explicit new number (see `src/app/sitemaps/categories.xml/
  // route.ts`'s own comment for why this isn't overriding a deliberate
  // prior decision).
  const categoryEntries: MetadataRoute.Sitemap = categoryList.map((c) => ({
    url: `${siteUrl}/categories/${c.slug}`,
    changeFrequency: 'monthly',
    priority: 0.7,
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

  // SEO Phase 7.6 — jobs: `priority: 0.9`, `changeFrequency: 'daily'`,
  // this task's own explicit numbers. Real URL: `/jobs/[id]`.
  const jobEntries: MetadataRoute.Sitemap = jobList.map((j) => ({
    url: `${siteUrl}/jobs/${j.id}`,
    lastModified: j.updatedAt,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // SEO Phase 7.6 — public member profiles: `priority: 0.7`,
  // `changeFrequency: 'weekly'`, this task's own explicit numbers.
  // Handle-first URL with `/directory/[id]` fallback — the same
  // Registration Phase 2.4 convention every other member-facing link
  // in this app already follows (see `src/app/sitemaps/profiles.xml/
  // route.ts`'s own comment).
  const memberEntries: MetadataRoute.Sitemap = memberList.map((m) => ({
    url: m.profileHandle ? `${siteUrl}/${m.profileHandle}` : `${siteUrl}/directory/${m.id}`,
    lastModified: m.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.7,
    ...(m.photo ? { images: [m.photo] } : {}),
  }));

  // SEO Phase 7.6 — events: `priority: 0.6`, `changeFrequency:
  // 'weekly'`, this task's own explicit numbers. Real URL:
  // `/events/[id]` (see `src/app/sitemaps/events.xml/route.ts`'s own
  // comment for why `[id]`, not the table's own unused `slug` column).
  const eventEntries: MetadataRoute.Sitemap = eventList.map((e) => ({
    url: `${siteUrl}/events/${e.id}`,
    lastModified: e.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.6,
    ...(e.featuredImage ? { images: [e.featuredImage] } : {}),
  }));

  const infoEntries: MetadataRoute.Sitemap = [
    ...[...new Set(infoList.map((g) => g.category))].map((category) => ({ url: `${siteUrl}/info/${category}`, changeFrequency: 'weekly' as const, priority: 0.6 })),
    ...infoList.map((g) => ({ url: `${siteUrl}/info/${g.category}/${g.slug}`, lastModified: g.updatedAt, changeFrequency: 'monthly' as const, priority: 0.8 })),
  ];

  return [
    ...homepageEntry,
    ...hubEntries,
    ...infoEntries,
    ...questionList.map((q) => ({ url: `${siteUrl}/ask/${q.slug}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...businessEntries,
    ...categoryEntries,
    ...industryEntries,
    ...productEntries,
    ...classifiedEntries,
    ...newsEntries,
    ...jobEntries,
    ...memberEntries,
    ...eventEntries,
  ];
}
