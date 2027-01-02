import { PageFaq } from '@/components/seo/page-faq';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getPageMetadata } from '@/lib/metadata';
import { V2Events } from '@/components/v2/v2-events';

// SEO Phase 7.4 — this page's pre-existing static object had only
// title/description, no OG/Twitter/canonical/robots. Migrated onto the
// centralized builder the same way businessList/memberList were in SEO
// Phase 1.3, rather than hand-adding 4 more fields to this one-off
// literal (title/description content unchanged, format only).
export const metadata: Metadata = getPageMetadata({ pageType: 'eventsList' });

export default async function EventsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <>
      <SiteHeader />
      <V2Events searchParams={await searchParams} />
      <PageFaq page="events" />
      <SiteFooter />
    </>
  );
}
