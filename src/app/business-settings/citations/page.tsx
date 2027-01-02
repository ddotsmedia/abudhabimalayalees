import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CitationTrackerManager } from '@/components/business-directory/citation-tracker-manager';

export const metadata: Metadata = { title: 'Citation Tracker | Abudhabi Malayalees' };

// SEO Phase 7.7 — same real Server Component session check as every
// other /business-settings/* page (see business-settings/verification/
// page.tsx's own comment for why this is the established pattern here).
export default async function BusinessCitationsSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/citations');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Citation Tracker</h1>
            <p className="mt-1 text-text-secondary">
              Track your business&apos;s listings on Google Maps, Apple Maps, Yandex Maps, Waze, and major social/review
              directories — consistent citations across the web are a real local-SEO ranking signal.
            </p>
            <Link href="/business-settings" className="inline-flex min-h-11 items-center mt-1 text-sm text-gold hover:underline">
              Back to business settings &rarr;
            </Link>
          </div>
          <CitationTrackerManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
