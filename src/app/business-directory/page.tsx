import { PageFaq } from '@/components/seo/page-faq';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getPageMetadata } from '@/lib/metadata';
import { V2Directory } from '@/components/v2/v2-directory';

// SEO Phase 1.3 — this file had NO metadata export at all before this
// (a real gap this phase's own required canonical work surfaced — see
// BLOCKERS.md), routed through the same centralized getPageMetadata
// every other list page in this app uses.
export const metadata: Metadata = getPageMetadata({ pageType: 'businessList' });

export default async function BusinessDirectoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <>
      <SiteHeader />
      <V2Directory searchParams={await searchParams} />
      <PageFaq page="directory" />
      <SiteFooter />
    </>
  );
}
