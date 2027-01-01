import { PageFaq } from '@/components/seo/page-faq';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getPageMetadata } from '@/lib/metadata';
import { V2Jobs } from '@/components/v2/v2-jobs';

// SEO Phase 1.1 task 2 — same "route the existing real static metadata
// through the centralized getPageMetadata" treatment as /classifieds.
export const metadata: Metadata = getPageMetadata({ pageType: 'jobsList' });

export default async function JobsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <>
      <SiteHeader />
      <V2Jobs searchParams={await searchParams} />
      <PageFaq page="jobs" />
      <SiteFooter />
    </>
  );
}
