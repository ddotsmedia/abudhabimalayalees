import Link from 'next/link';
import { pageMetadata } from '@/lib/page-metadata';
import { Building2, ArrowRight } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Card, CardContent } from '@/components/ui/card';
import { getServerCaller } from '@/lib/trpc/server';

export const metadata = pageMetadata({
  title: 'Businesses by Industry',
  description: 'Browse Malayalee-owned businesses in the UAE by industry.',
  path: '/industries',
  // Kept out of search until the industry pages have businesses to show.
  noindex: true,
});

// Business Directory Phase 10.4 task 4 -- "/industries (list all)."
// Server-rendered (no client interactivity needed -- 5 curated rows,
// same "small reference list, no pagination" posture as
// `categories.getHierarchy`'s own 170-row payload).
export default async function IndustriesIndexPage() {
  const caller = await getServerCaller();
  const industryList = await caller.pages.listIndustries();

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">Browse by Industry</h1>
          <p className="mt-2 text-text-secondary">Curated landing pages for the UAE&apos;s major industries.</p>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {industryList.map((industry) => (
              <Link key={industry.slug} href={`/industries/${industry.slug}`}>
                <Card className="h-full rounded-lg shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md">
                  <CardContent className="flex flex-col gap-3 p-6">
                    <span className="flex size-11 items-center justify-center rounded-full border border-gold text-gold">
                      <Building2 className="size-5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <h2 className="font-heading text-lg font-semibold text-foreground">{industry.name}</h2>
                      {industry.description && <p className="mt-1 text-sm text-text-secondary">{industry.description}</p>}
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <span className="text-sm text-text-secondary">
                        {industry.businessCount} business{industry.businessCount === 1 ? '' : 'es'}
                      </span>
                      <ArrowRight className="size-4 text-gold" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
