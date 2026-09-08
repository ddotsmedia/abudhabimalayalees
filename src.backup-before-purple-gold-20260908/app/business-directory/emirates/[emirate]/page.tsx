import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { EmirateBusinessGrid } from '@/components/business-directory/emirate-business-grid';
import { BusinessDirectoryMap } from '@/components/business-directory/business-directory-map';
import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { getServerCaller } from '@/lib/trpc/server';
import { getServerLocale } from '@/lib/i18n/server';
import { getPageMetadata, getSiteUrl } from '@/lib/metadata';
import { buildBreadcrumbSchema, buildLocationCollectionSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { UAE_EMIRATE_VALUES } from '@/server/db/schema/enums';
import { emirateToSlug, slugToEmirate } from '@/lib/emirate-slug';

// SEO Phase 7.7 task 6 — 7 real emirates, a fixed closed list (unlike
// `area`, which Business Directory Phase 10.1's own schema comment
// deliberately keeps free-text) — a perfect fit for build-time static
// params, same as any other small/fixed enum-driven route set in this
// app.
export function generateStaticParams() {
  return UAE_EMIRATE_VALUES.map((e) => ({ emirate: emirateToSlug(e) }));
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ emirate: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const { emirate: slug } = await params;
  const emirate = slugToEmirate(slug);
  if (!emirate) return getPageMetadata({ pageType: 'notFound', entityLabel: 'Location' });
  const { lang } = await searchParams;
  const locale = await getServerLocale(lang);
  const caller = await getServerCaller();
  const data = await caller.businesses.getLocationPageData({ emirate });
  return getPageMetadata({
    pageType: 'businessEmirate',
    emirate,
    totalCount: data.totalCount,
    topCategoryLabel: data.topCategory ? (CATEGORY_LABELS[data.topCategory] ?? data.topCategory) : null,
    path: `/business-directory/emirates/${slug}`,
    locale,
  });
}

export default async function EmirateBusinessDirectoryPage({ params }: { params: Promise<{ emirate: string }> }) {
  const { emirate: slug } = await params;
  const emirate = slugToEmirate(slug);
  if (!emirate) notFound();

  // No `?lang=` handling here -- unlike /categories/[slug] or
  // /business-directory/[id], this page has no real per-request
  // translated body copy (only generateMetadata's own og:locale reads
  // it, per SEO Phase 7.4's own "only vary og:locale on pages with real
  // translated content" honesty rule).
  const caller = await getServerCaller();
  const data = await caller.businesses.getLocationPageData({ emirate });
  // Small page-1 slice for the ItemList/schema below only -- the real,
  // filterable, paginated grid is `EmirateBusinessGrid` (a separate
  // client-side `businesses.list` call), same "schema reflects what's
  // on the page, not a full unpaginated crawl" posture
  // `buildLocationCollectionSchema`'s own comment documents.
  const firstPage = await caller.businesses.list({ emirate, page: 1 });

  const topCategoryLabel = data.topCategory ? (CATEGORY_LABELS[data.topCategory] ?? data.topCategory) : null;
  const heading = topCategoryLabel ? `Best ${topCategoryLabel} in ${emirate}` : `Malayalee-Owned Businesses in ${emirate}`;

  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = safeBuildSchema(() =>
    buildBreadcrumbSchema([
      { name: 'Business Directory', url: `${siteUrl}/business-directory` },
      { name: emirate, url: `${siteUrl}/business-directory/emirates/${slug}` },
    ])
  );
  const collectionJsonLd = safeBuildSchema(() =>
    buildLocationCollectionSchema({ emirate, totalCount: data.totalCount, businesses: firstPage.items.map((b) => ({ id: b.id, name: b.name })) })
  );

  return (
    <>
      <SiteHeader />
      {breadcrumbJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(breadcrumbJsonLd)} />}
      {collectionJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(collectionJsonLd)} />}
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-center gap-1 text-sm text-text-secondary">
            <Link href="/business-directory" className="hover:text-gold hover:underline">
              Business Directory
            </Link>
            <span>/</span>
            <span className="text-foreground">{emirate}</span>
          </nav>
          <h1 className="mt-2 font-heading text-3xl font-semibold text-foreground sm:text-4xl">{heading}</h1>
          <p className="mx-auto mt-2 max-w-2xl text-text-secondary">
            {data.totalCount > 0
              ? `${data.totalCount} Malayalee-owned business${data.totalCount === 1 ? '' : 'es'} listed in ${emirate}, UAE.`
              : `New Malayalee-owned business listings in ${emirate}, UAE are added regularly — check back soon, or be the first to register yours.`}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {UAE_EMIRATE_VALUES.map((e) => (
              <Link
                key={e}
                href={`/business-directory/emirates/${emirateToSlug(e)}`}
                className={`rounded-full border px-3 py-1.5 text-sm ${
                  e === emirate ? 'border-gold bg-gold/10 text-gold' : 'border-border bg-background text-foreground hover:border-gold hover:text-gold'
                }`}
              >
                {e}
              </Link>
            ))}
          </div>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          {/* Map with pins, scoped to this emirate — reuses the existing
              directory-wide map component (Business Directory Phase
              10.3) as-is (it already sizes/styles its own container),
              just fixed to this emirate instead of a UI-picked filter.
              Degrades to no map (list-only) if no Mapbox token is
              configured, same as everywhere else this component is
              used — see that component's own comment. */}
          <BusinessDirectoryMap filters={{ emirate }} />

          <div className="mt-8">
            <EmirateBusinessGrid emirate={emirate} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
