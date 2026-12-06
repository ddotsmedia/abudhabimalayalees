import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { JobsBrowser } from '@/components/jobs/jobs-browser';
import { getPageMetadata } from '@/lib/metadata';
import { getUiVersion } from '@/lib/ui-version';
import { V2Jobs } from '@/components/v2/v2-jobs';

// SEO Phase 1.1 task 2 — same "route the existing real static metadata
// through the centralized getPageMetadata" treatment as /classifieds.
export const metadata: Metadata = getPageMetadata({ pageType: 'jobsList' });

export default async function JobsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await getUiVersion()) === 'v2') {
    return (
      <>
        <SiteHeader />
        <V2Jobs searchParams={await searchParams} />
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            Jobs Board
          </h1>
          <p className="mt-2 text-text-secondary">
            Job openings posted by the Malayalee community in Abu Dhabi.
          </p>
        </div>
        <Suspense fallback={null}>
          <JobsBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
