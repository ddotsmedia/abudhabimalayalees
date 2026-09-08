import { getServerCaller } from '@/lib/trpc/server';
import { ClassifiedCard } from '@/components/classifieds/classified-card';
import { translate } from '@/lib/i18n/translate';
import type { Locale } from '@/lib/i18n/dictionaries';

// SEO Phase 5.3 task 4/1 -- "/classifieds/[id] shows 3-5 related
// classifieds (same category)... classifieds in same category link to
// similar items." `classifieds.getRelated` already filters by same
// category + same area (see classifieds.ts) and returns up to
// `RELATED_LIMIT` (5) rows -- the filtering logic was already correct.
// What changed this phase: this was a `'use client'` component whose
// list only appeared after a post-hydration `trpc.useQuery` resolved, so
// a plain crawler fetch of the server-rendered HTML saw an empty
// `<aside>` with none of these internal links in it. Converted to a real
// Server Component (same "public, cheap, fetch via getServerCaller"
// posture as `FeaturedSuppliersCarousel`/`BrowseByIndustry`), so the
// related-listing links are present in the actual server-rendered
// response, not just after client-side hydration. `ClassifiedCard`
// itself stays a client component (it owns the favorite-toggle button),
// which is fine -- Next.js server components can render client
// components as children, and the resulting `<a href>` tags still land
// in the initial HTML.
// SEO Phase 7.1 -- `locale` optional (defaults to English), same
// backward-compatible shape as `BusinessAboutSection`'s own addition.
export async function RelatedListings({ listingId, locale = 'en' }: { listingId: string; locale?: Locale }) {
  const caller = await getServerCaller();
  const items = await caller.classifieds.getRelated({ listingId });

  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-heading text-lg font-semibold text-foreground">{translate(locale, 'classifieds.similarListings')}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        {items.map((item) => (
          <ClassifiedCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
