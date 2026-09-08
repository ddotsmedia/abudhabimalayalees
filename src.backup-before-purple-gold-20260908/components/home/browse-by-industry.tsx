import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { getServerCaller } from '@/lib/trpc/server';

// Business Directory Phase 10.4 task 4 -- homepage entry point into
// `/industries` (the "or" alternative to a top-nav dropdown; this app
// also got the plain nav link, see site-header.tsx's own PRIMARY_LINKS
// -- both are cheap enough to ship together rather than picking just
// one). A real Server Component (industries are public, curated, cheap
// to fetch server-side -- same posture as `PopularCategories`' own
// static list) rather than a client `trpc` query.
export async function BrowseByIndustry() {
  const caller = await getServerCaller();
  const industryList = await caller.pages.listIndustries();

  return (
    <section className="px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Browse by Industry</h2>
          <Link href="/industries" className="flex items-center gap-1 text-sm font-medium text-gold hover:underline">
            View all industries
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {industryList.map((industry) => (
            <Link key={industry.slug} href={`/industries/${industry.slug}`}>
              <Card className="relative items-center gap-2.5 rounded-lg py-6 text-center shadow-sm ring-border cursor-pointer transition-transform hover:-translate-y-0.5 hover:shadow-md">
                <span className="mx-auto flex size-11 items-center justify-center rounded-full border border-gold text-gold">
                  <Building2 className="size-5" strokeWidth={1.75} />
                </span>
                <span className="text-sm font-medium text-foreground">{industry.name}</span>
                <span className="text-xs text-text-secondary">{industry.businessCount} businesses</span>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
