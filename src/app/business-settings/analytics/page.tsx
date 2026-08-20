import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessAnalyticsManager } from '@/components/business-directory/business-analytics-manager';

export const metadata: Metadata = { title: 'Analytics | Abu Dhabi Malayalees' };

// FEATURE: Business Analytics Dashboard — same real Server Component
// session check + "/business-settings/<feature>" sub-route convention
// as every sibling page under this hub (media, inquiries, availability,
// bookings, products, services, verification).
export default async function BusinessAnalyticsSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/analytics');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Analytics</h1>
            <p className="mt-1 text-text-secondary">Real views, inquiries, and conversion data for your registered businesses.</p>
          </div>
          <BusinessAnalyticsManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
