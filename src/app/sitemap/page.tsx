import Link from 'next/link';
import { pageMetadata } from '@/lib/page-metadata';
import { Map as MapIcon, Building2, FolderTree, Layers } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import type { CategoryNode } from '@/server/trpc/routers/categories';

export const metadata = pageMetadata({
  title: 'Sitemap',
  description: 'All public pages on Abudhabi Malayalees: businesses, categories and industries.',
  path: '/sitemap',
});

// Business Directory Phase 13.2 task 4 — the human-readable
// `/sitemap` page, a real Server Component (no client interactivity —
// same posture as `/industries`'s own server-rendered index). Doesn't
// collide with the `/sitemap.xml` metadata-route file (task 1) or the
// `/sitemap_index.xml`/`/sitemaps/*.xml` route handlers (task 2) —
// `/sitemap` (no extension) is a genuinely distinct App Router path
// segment from all of them.
//
// Reuses this app's own existing data + existing ranking, not a new
// bespoke query:
//  - categories: `categories.getHierarchy` (same procedure the
//    client-side `CategoryTreeBrowser` widget already uses), rendered
//    fully expanded here (no collapse state — a sitemap page's whole
//    point is showing everything at once, unlike that widget's
//    progressive-disclosure browsing UX).
//  - "top businesses": `businesses.list` with its own default input
//    (page 1, no filters) — that procedure's own existing default sort
//    (`isFeatured` desc, then verification-level desc, then name asc,
//    see businesses.ts's own `list` procedure) *is* this app's
//    existing "top businesses" ranking; not a new signal invented for
//    this page.
//  - industries: `pages.listIndustries`, same procedure `/industries`
//    itself already renders.
function CategoryTreeSection({ nodes }: { nodes: CategoryNode[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {nodes.map((node) => (
        <li key={node.id}>
          <Link
            href={`/categories/${node.slug}`}
            className={`block truncate py-1 text-sm hover:text-gold hover:underline ${
              node.level === 1 ? 'font-semibold text-foreground' : 'text-text-secondary'
            }`}
            style={{ paddingLeft: (node.level - 1) * 16 }}
          >
            {node.name}
          </Link>
          {node.children.length > 0 && <CategoryTreeSection nodes={node.children} />}
        </li>
      ))}
    </ul>
  );
}

export default async function SitemapPage() {
  const caller = await getServerCaller();
  const [categoryTree, topBusinesses, industryList] = await Promise.all([
    caller.categories.getHierarchy(),
    caller.businesses.list({}),
    caller.pages.listIndustries(),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full border border-gold text-gold">
            <MapIcon className="size-5" strokeWidth={1.75} />
          </div>
          <h1 className="mt-3 font-heading text-3xl font-semibold text-foreground sm:text-4xl">Sitemap</h1>
          <p className="mx-auto mt-2 max-w-2xl text-text-secondary">
            A human-readable map of businesses, product categories, and industries on Abudhabi Malayalees. Looking for the
            machine-readable versions? See{' '}
            <Link href="/sitemap.xml" className="text-gold hover:underline">
              sitemap.xml
            </Link>{' '}
            or{' '}
            <Link href="/sitemap_index.xml" className="text-gold hover:underline">
              sitemap_index.xml
            </Link>
            .
          </p>
        </div>

        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-3">
          <section className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <Building2 className="size-4 text-gold" strokeWidth={1.75} />
              <h2 className="font-heading text-base font-semibold text-foreground">Businesses</h2>
            </div>
            {topBusinesses.items.length === 0 ? (
              <p className="text-sm text-text-secondary">No published businesses yet.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {topBusinesses.items.map((business) => (
                  <li key={business.id}>
                    <Link href={`/business-directory/${business.id}`} className="block truncate py-1 text-sm text-text-secondary hover:text-gold hover:underline">
                      {business.name}
                      {business.area ? <span className="text-text-secondary/70"> — {business.area}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/business-directory" className="inline-flex min-h-11 items-center mt-3 text-sm text-gold hover:underline">
              View full directory &rarr;
            </Link>
          </section>

          <section className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <FolderTree className="size-4 text-gold" strokeWidth={1.75} />
              <h2 className="font-heading text-base font-semibold text-foreground">Product Categories</h2>
            </div>
            {categoryTree.length === 0 ? (
              <p className="text-sm text-text-secondary">No categories yet.</p>
            ) : (
              <div className="max-h-96 overflow-y-auto">
                <CategoryTreeSection nodes={categoryTree} />
              </div>
            )}
          </section>

          <section className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <Layers className="size-4 text-gold" strokeWidth={1.75} />
              <h2 className="font-heading text-base font-semibold text-foreground">Industries</h2>
            </div>
            {industryList.length === 0 ? (
              <p className="text-sm text-text-secondary">No industries yet.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {industryList.map((industry) => (
                  <li key={industry.slug}>
                    <Link href={`/industries/${industry.slug}`} className="block truncate py-1 text-sm text-text-secondary hover:text-gold hover:underline">
                      {industry.name}
                      <span className="text-text-secondary/70">
                        {' '}
                        ({industry.businessCount} business{industry.businessCount === 1 ? '' : 'es'})
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/industries" className="inline-flex min-h-11 items-center mt-3 text-sm text-gold hover:underline">
              View all industries &rarr;
            </Link>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
