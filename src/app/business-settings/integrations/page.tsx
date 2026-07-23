import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessGmbIntegrationManager } from '@/components/business-directory/business-gmb-integration-manager';

export const metadata: Metadata = { title: 'Integrations | Abu Dhabi Malayalees' };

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
            <Link href="/business-settings" className="mt-1 inline-block text-sm text-gold hover:underline">
              Back to business settings &rarr;
            </Link>
          </div>
          <BusinessGmbIntegrationManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
