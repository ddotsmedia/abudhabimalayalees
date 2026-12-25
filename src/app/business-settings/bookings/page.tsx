import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessBookingsManager } from '@/components/business-directory/business-bookings-manager';

export const metadata: Metadata = { title: 'Bookings | Abudhabi Malayalees' };

export default async function BusinessBookingsSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/bookings');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Bookings</h1>
            <p className="mt-1 text-text-secondary">Confirm, cancel, or complete bookings made on your services.</p>
            <Link href="/business-settings/availability" className="inline-flex min-h-11 items-center mt-1 text-sm text-gold hover:underline">
              Manage availability &rarr;
            </Link>
          </div>
          <BusinessBookingsManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
