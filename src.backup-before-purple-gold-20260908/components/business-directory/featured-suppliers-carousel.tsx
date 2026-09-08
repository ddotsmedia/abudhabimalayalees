import { Sparkles } from 'lucide-react';
import { getServerCaller } from '@/lib/trpc/server';
import { BusinessCard } from '@/components/business-directory/business-card';
import { CardCarousel } from '@/components/directory/card-carousel';

// Business Directory Phase 12.1 task 3 -- "/business-directory shows
// 'Featured Suppliers' section (top carousel, 3-5 businesses)." A real
// Server Component (public, curated, cheap admin-managed list -- same
// posture as Business Directory Phase 10.4's own `BrowseByIndustry`)
// rather than a client `trpc` query. Renders nothing at all (no
// reserved space) when no `directory_homepage` slot is currently
// active -- same "only render if there's something to show" convention
// every optional section on this page already follows.
export async function FeaturedSuppliersCarousel() {
  const caller = await getServerCaller();
  const featured = await caller.featured.getFeaturedForHomepage();
  if (featured.length === 0) return null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
      <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
        <Sparkles className="size-4.5 text-gold" />
        Featured Suppliers
      </h2>
      <CardCarousel>
        {featured.map((business) => (
          <div key={business.id} className="w-40 shrink-0 snap-start">
            <BusinessCard business={business} featuredRibbon />
          </div>
        ))}
      </CardCarousel>
    </div>
  );
}
