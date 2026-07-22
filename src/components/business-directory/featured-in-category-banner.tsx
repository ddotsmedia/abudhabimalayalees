import { Sparkles } from 'lucide-react';
import { getServerCaller } from '@/lib/trpc/server';
import { BusinessCard } from '@/components/business-directory/business-card';
import { CardCarousel } from '@/components/directory/card-carousel';

// Business Directory Phase 12.1 task 3 -- "each category page shows
// 'Featured in [Category]' banner with businesses." Same real-Server-
// Component, render-nothing-if-empty posture as `FeaturedSuppliersCarousel`.
export async function FeaturedInCategoryBanner({ categorySlug, categoryName }: { categorySlug: string; categoryName: string }) {
  const caller = await getServerCaller();
  const featured = await caller.featured.getFeaturedForCategory({ categorySlug });
  if (featured.length === 0) return null;

  return (
    <div className="mt-6">
      <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
        <Sparkles className="size-4.5 text-gold" />
        Featured in {categoryName}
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
