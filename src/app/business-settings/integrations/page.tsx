import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessGmbIntegrationManager } from '@/components/business-directory/business-gmb-integration-manager';
import { BusinessGmbLinkManager } from '@/components/business-directory/business-gmb-link-manager';

export const metadata: Metadata = { title: 'Integrations | Abudhabi Malayalees' };

// SEO Phase 4.2 task 5 — same real Server Component session check as
// every other /business-settings/* page (see business-settings/
// verification/page.tsx's own comment for why this is the established
// pattern here, not middleware.ts's optimistic cookie check).
export default async function BusinessIntegrationsSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/integrations');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Integrations</h1>
            <p className="mt-1 text-text-secondary">
              Connect your Google Business Profile listing to keep it in sync with your directory profile.
            </p>
            <Link href="/business-settings" className="inline-flex min-h-11 items-center mt-1 text-sm text-gold hover:underline">
              Back to business settings &rarr;
            </Link>
          </div>
          <BusinessGmbIntegrationManager />

          {/* SEO Phase 7.7 task 3 -- the new, simpler, no-Google-account-
              needed alternative right below the OAuth section above:
              a plain owner-typed Google Maps link, no API access
              required. Kept clearly separate from (not merged into)
              BusinessGmbIntegrationManager -- that section is about
              automatic two-way sync; this one is just a public "View
              on Google Maps" button + QR code. */}
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">Google Maps Link</h2>
            <p className="mt-1 text-sm text-text-secondary">
              No Google account connection needed — just paste your own Google Maps listing link. Shown as a
              &quot;View on Google Maps&quot; button with a QR code on your public business profile.
            </p>
          </div>
          <BusinessGmbLinkManager />

          <Link href="/business-settings/citations" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            Manage citation listings (Google Maps, Apple Maps, Facebook, Yelp, and more) &rarr;
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
