import Link from 'next/link';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { ProductComparisonView, type ComparisonProduct } from '@/components/products/product-comparison-view';

export const metadata: Metadata = { title: 'Compare Products | Abudhabi Malayalees' };

// Business Directory Phase 13.1 task 3 -- "new top-level
// `src/app/products/compare/page.tsx` ... this is genuinely the first
// [top-level /products route]." Same server-shell-plus-presentational-
// view split as `/business-directory/compare` right next to it -- reads
// the `products` query param, calls `comparison.compareProducts`,
// renders the shared desktop-table/mobile-swipe-card view. See
// BLOCKERS.md for the "no existing /products route" note.
export default async function CompareProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ products?: string }>;
}) {
  const { products: productsParam } = await searchParams;
  const ids = (productsParam ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  let rows: ComparisonProduct[] | null = null;
  let errorMessage: string | null = null;

  if (ids.length < 2 || ids.length > 3) {
    errorMessage = 'Pick 2-3 products to compare — use "Compare Selected" on a product listing page.';
  } else {
    const caller = await getServerCaller();
    try {
      rows = await caller.comparison.compareProducts({ productIds: ids });
    } catch (err) {
      errorMessage = err instanceof TRPCError ? err.message : 'Could not load this comparison.';
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
          <Link href="/business-directory" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to business directory
          </Link>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground sm:text-3xl">Compare Products</h1>
          <p className="mt-1 text-text-secondary">A side-by-side look at price, MOQ, lead time, and supplier.</p>

          <div className="mt-8">
            {errorMessage ? (
              <p className="text-text-secondary">{errorMessage}</p>
            ) : rows ? (
              <ProductComparisonView products={rows} />
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
