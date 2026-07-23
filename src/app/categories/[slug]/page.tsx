import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { CategoryProductsGrid } from '@/components/business-directory/category-products-grid';
import { FeaturedInCategoryBanner } from '@/components/business-directory/featured-in-category-banner';
import { getServerLocale } from '@/lib/i18n/server';
import { translate } from '@/lib/i18n/translate';
import { buildHreflangAlternates, getSiteUrl } from '@/lib/metadata';

// Business Directory Phase 10.2 task 4 — "/categories/[slug] shows all
// products in that category + subcategories," a genuinely new route
// (no prior phase built anything under /categories). Server-rendered
// shell (category resolution, 404, breadcrumb, subcategory links) —
// same server-shell-plus-client-grid split as every other business-
// directory detail page in this app (e.g.
// /business-directory/[id]/products) — plus a client
// `CategoryProductsGrid` for the actual filterable/paginated product
// listing, which needs real interactivity the same way `ProductsGrid`
// does.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const caller = await getServerCaller();
  const page = await caller.categories.getCategoryPage({ slug });
  if (!page) return { title: 'Category | Abu Dhabi Malayalees' };
  return {
    title: `${page.category.name} | Abu Dhabi Malayalees`,
    description: page.category.description ?? `Browse ${page.category.name} products from Malayalee-owned businesses.`,
    // SEO Phase 7.1 — this page never went through the centralized
    // `getPageMetadata` (it predates that helper's pageType union), so
    // hreflang is added directly here rather than migrating this page's
    // whole metadata shape as a side effect of one unrelated feature.
    alternates: { canonical: `${getSiteUrl()}/categories/${slug}`, languages: buildHreflangAlternates(`/categories/${slug}`) },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { slug } = await params;
  // SEO Phase 7.1 -- see business-directory/[id]/page.tsx's own comment
  // on the `?lang=` hreflang alternate-URL scheme.
  const { lang } = await searchParams;
  const locale = await getServerLocale(lang);
  const caller = await getServerCaller();
  const page = await caller.categories.getCategoryPage({ slug });
  if (!page) notFound();

  const { category, breadcrumb, children, descendantIds } = page;

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          {/* Breadcrumb — top-level ancestor first, ending at this
              category's own name (not a link, same "current page isn't
              a link to itself" convention breadcrumbs elsewhere in this
              app already follow). */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-text-secondary">
            <Link href="/business-directory" className="hover:text-gold hover:underline">
              {translate(locale, 'categories.businessDirectoryLink')}
            </Link>
            {breadcrumb.map((ancestor) => (
              <span key={ancestor.id} className="flex items-center gap-1">
                <span>/</span>
                <Link href={`/categories/${ancestor.slug}`} className="hover:text-gold hover:underline">
                  {ancestor.name}
                </Link>
              </span>
            ))}
            <span>/</span>
            <span className="text-foreground">{category.name}</span>
          </nav>

          <h1 className="mt-3 font-heading text-2xl font-semibold text-foreground sm:text-3xl">{category.name}</h1>
          {category.description && <p className="mt-1 max-w-2xl text-text-secondary">{category.description}</p>}

          {/* Business Directory Phase 12.1 task 3 -- "Featured in
              [Category]" banner, placed right below the heading/
              description and above the subcategory links -- the most
              prominent position on this page. */}
          <FeaturedInCategoryBanner categorySlug={category.slug} categoryName={category.name} />

          {/* Subcategory links — task 4's own "subcategory links,"
              direct children only (not every descendant — a Level 1
              page links to its Level 2 children, not straight to
              Level 3 leaves, so a visitor drills down one level at a
              time). Omitted entirely for a Level 3 (leaf) category,
              which has none. */}
          {children.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {children.map((child) => (
                <Link
                  key={child.id}
                  href={`/categories/${child.slug}`}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:border-gold hover:text-gold"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-8">
            <CategoryProductsGrid categoryIds={descendantIds} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
