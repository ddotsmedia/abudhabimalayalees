import Link from 'next/link';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { BusinessComparisonView, type ComparisonBusiness } from '@/components/business-directory/business-comparison-view';
import { ComparisonPdfButton } from '@/components/business-directory/comparison-pdf-button';

export const metadata: Metadata = { title: 'Compare Businesses | Abudhabi Malayalees' };

// Business Directory Phase 13.1 task 2 -- "reads the `businesses` query
// param (comma-separated UUIDs, expects 2-3), calls
// `comparison.compareBusinesses`, and renders" the side-by-side view.
// `getServerCaller` carries the real visitor session through to
// `compareBusinesses` the same way every other server-rendered page in
// this app does -- an anonymous visitor here gets exactly the same
// `contactInfoVisible: false` gate as loading `/business-directory/[id]`
// itself anonymously, never a leak.
export default async function CompareBusinessesPage({
  searchParams,
}: {
  searchParams: Promise<{ businesses?: string }>;
}) {
  const { businesses: businessesParam } = await searchParams;
  const ids = (businessesParam ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  let rows: ComparisonBusiness[] | null = null;
  let errorMessage: string | null = null;

  if (ids.length < 2 || ids.length > 3) {
    errorMessage = 'Pick 2-3 businesses to compare — use the "Compare" button on a business profile.';
  } else {
    const caller = await getServerCaller();
    try {
      rows = await caller.comparison.compareBusinesses({ businessIds: ids });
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
          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Compare Businesses</h1>
              <p className="mt-1 text-text-secondary">A side-by-side look at rating, credentials, products, and pricing.</p>
            </div>
            {rows && <ComparisonPdfButton businessIds={ids} />}
          </div>

          <div className="mt-8">
            {errorMessage ? (
              <p className="text-text-secondary">{errorMessage}</p>
            ) : rows ? (
              <BusinessComparisonView businesses={rows} />
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
