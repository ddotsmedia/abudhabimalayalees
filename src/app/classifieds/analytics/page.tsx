import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PriceHeatmapLazy } from '@/components/classifieds/price-heatmap-lazy';

export const metadata: Metadata = {
  title: 'Market Trends | Abudhabi Malayalees Classifieds',
  description: 'Price distribution and trends across community classifieds, by category and area.',
};

// Classifieds Phase 8.3 — public, no auth required (task 5).
export default function ClassifiedsAnalyticsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
          <Link href="/classifieds" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to classifieds
          </Link>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground sm:text-3xl">Market Trends</h1>
          <p className="mt-2 text-text-secondary">
            Price patterns across active classifieds — filter by category and area to see how listings are priced.
          </p>
          <div className="mt-8">
            <PriceHeatmapLazy />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
