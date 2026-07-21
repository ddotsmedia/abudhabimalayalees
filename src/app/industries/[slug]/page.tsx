import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowRight, Search } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Button } from '@/components/ui/button';
import { getServerCaller } from '@/lib/trpc/server';
import { BusinessCard } from '@/components/business-directory/business-card';
import { CardCarousel } from '@/components/directory/card-carousel';
import { ProductCard } from '@/components/business-directory/products-grid';
import { slugify } from '@/lib/emirate-slug';

// Business Directory Phase 10.4 -- one dynamic route serves every
// industry (task 2's own 5 named slugs plus any future one seeded into
// `industries`), same "dynamic [slug] route over N static files"
// convention as `/categories/[slug]`.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const caller = await getServerCaller();
  const page = await caller.pages.getIndustryPage({ industrySlug: slug });
  if (!page) return { title: 'Industry | Abu Dhabi Malayalees' };

  const title = `${page.industry.name} Suppliers in UAE | Abu Dhabi Malayalees`;
  const description =
    page.industry.description ?? `Discover ${page.industry.name} businesses and suppliers across the UAE on Abu Dhabi Malayalees.`;

  // Task 5's own explicit "og:title, og:description" ask -- no page in
  // this app sets Open Graph fields yet (checked before writing this),
  // so this is a genuinely new addition, not a reuse of an existing
  // pattern.
  return {
    title,
    description,
    openGraph: { title, description, type: 'website' },
  };
}

export default async function IndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const caller = await getServerCaller();
  const page = await caller.pages.getIndustryPage({ industrySlug: slug });
  if (!page) notFound();

  const { industry, stats, featuredBusinesses, popularProducts, categoryBreakdown, searchHref } = page;

  // Task 5's own "schema.org structured data" -- a CollectionPage
  // wrapping an ItemList of the featured businesses, the standard
  // schema.org shape for a curated directory/listing page. `<` is
  // escaped so a business name containing it can never prematurely
  // close the `<script>` tag this gets embedded in.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${industry.name} Suppliers in UAE`,
    description: industry.description ?? undefined,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: featuredBusinesses.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'LocalBusiness',
          name: b.name,
          url: `https://abudhabimalayalees.com/business-directory/${b.id}`,
        },
      })),
    },
  };
  const jsonLdString = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return (
    <>
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString }} />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <p className="text-sm text-text-secondary">
            <Link href="/industries" className="hover:text-gold hover:underline">
              Industries
            </Link>{' '}
            / <span className="text-foreground">{industry.name}</span>
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            {industry.name} Suppliers in UAE
          </h1>
          {industry.description && <p className="mx-auto mt-2 max-w-2xl text-text-secondary">{industry.description}</p>}
          <Link href={searchHref}>
            <Button className="mt-5 bg-gold text-foreground hover:bg-gold/85">
              <Search className="size-4" />
              Search {industry.name} businesses
            </Button>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
          {/* Task 3's own "industry stats (# of businesses, # of products)." */}
          <div className="mb-10 grid grid-cols-2 gap-4 sm:max-w-md">
            <div className="rounded-lg border border-border bg-card p-4 text-center">
              <p className="font-heading text-2xl font-semibold text-gold">{stats.businessCount}</p>
              <p className="text-sm text-text-secondary">Business{stats.businessCount === 1 ? '' : 'es'}</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-4 text-center">
              <p className="font-heading text-2xl font-semibold text-gold">{stats.productCount}</p>
              <p className="text-sm text-text-secondary">Product{stats.productCount === 1 ? '' : 's'}</p>
            </div>
          </div>

          {/* Task 3's own "featured verified businesses (carousel)." */}
          <section className="mb-12">
            <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Featured Businesses</h2>
            {featuredBusinesses.length === 0 ? (
              <p className="text-sm text-text-secondary">No published businesses in this industry yet.</p>
            ) : (
              <CardCarousel>
                {featuredBusinesses.map((b) => (
                  <div key={b.id} className="w-40 shrink-0 snap-start">
                    <BusinessCard business={b} />
                  </div>
                ))}
              </CardCarousel>
            )}
          </section>

          {/* Task 1's "category breakdown" / task 3's "popular
              categories grid." Product-taxonomy-anchored industries get
              real subcategory links; the rest fall back to a real
              emirate breakdown (see pages.ts's own comment). */}
          <section className="mb-12">
            <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">
              {categoryBreakdown.type === 'product_category' ? 'Popular Categories' : 'Businesses by Emirate'}
            </h2>
            {categoryBreakdown.items.length === 0 ? (
              <p className="text-sm text-text-secondary">No breakdown available yet.</p>
            ) : categoryBreakdown.type === 'product_category' ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {categoryBreakdown.items.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/categories/${item.slug}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground hover:border-gold hover:text-gold"
                  >
                    {item.name}
                    <span className="text-xs text-text-secondary">{item.count}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {categoryBreakdown.items.map((item) => (
                  <Link
                    key={item.name}
                    href={`/business-directory?emirate=${slugify(item.name)}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground hover:border-gold hover:text-gold"
                  >
                    {item.name}
                    <span className="text-xs text-text-secondary">{item.count}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Task 1's "popular products." */}
          <section>
            <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Popular Products</h2>
            {popularProducts.length === 0 ? (
              <p className="text-sm text-text-secondary">No products listed in this industry yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {popularProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>

          <div className="mt-10 flex justify-center">
            <Link href={searchHref} className="flex items-center gap-1 text-sm font-medium text-gold hover:underline">
              View all {industry.name} businesses
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
