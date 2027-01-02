import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessAvailabilityManager } from '@/components/business-directory/business-availability-manager';

export const metadata: Metadata = { title: 'Service Availability | Abudhabi Malayalees' };

// Business Directory Phase 2.2 task 4's own literal
// "/business-settings/availability" — same real Server Component
// session check as every other /business-settings sub-page.
export default async function BusinessAvailabilitySettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/availability');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Service Availability</h1>
            <p className="mt-1 text-text-secondary">Set the days and hours each of your services can be booked.</p>
            <Link href="/business-settings/bookings" className="inline-flex min-h-11 items-center mt-1 text-sm text-gold hover:underline">
              View bookings &rarr;
            </Link>
          </div>
          <BusinessAvailabilityManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
