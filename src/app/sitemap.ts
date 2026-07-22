import type { MetadataRoute } from 'next';
import { getSiteUrl, getSitemapBusinesses, getSitemapCategories, getSitemapIndustries, getSitemapProducts } from '@/lib/sitemap';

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
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [businessList, categoryList, industryList, productList] = await Promise.all([
    getSitemapBusinesses(),
    getSitemapCategories(),
    getSitemapIndustries(),
    getSitemapProducts(),
  ]);

  const businessEntries: MetadataRoute.Sitemap = businessList.map((b) => ({
    url: `${siteUrl}/business-directory/${b.id}`,
    lastModified: b.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.7,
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

  return [...businessEntries, ...categoryEntries, ...industryEntries, ...productEntries];
}
