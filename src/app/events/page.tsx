import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { EventsBrowser } from '@/components/events/events-browser';
import { getPageMetadata } from '@/lib/metadata';
import { getUiVersion } from '@/lib/ui-version';
import { V2Events } from '@/components/v2/v2-events';

// SEO Phase 7.4 — this page's pre-existing static object had only
// title/description, no OG/Twitter/canonical/robots. Migrated onto the
// centralized builder the same way businessList/memberList were in SEO
// Phase 1.3, rather than hand-adding 4 more fields to this one-off
// literal (title/description content unchanged, format only).
export const metadata: Metadata = getPageMetadata({ pageType: 'eventsList' });

export default async function EventsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await getUiVersion()) === 'v2') {
    return (
      <>
        <SiteHeader />
        <V2Events searchParams={await searchParams} />
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">Events</h1>
          <p className="mt-2 text-text-secondary">
            Cultural nights, festivals and community gatherings hosted by Abu Dhabi Malayalees.
          </p>
        </div>
        <EventsBrowser />
      </main>
      <SiteFooter />
    </>
  );
}
