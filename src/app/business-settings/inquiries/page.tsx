import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessInquiriesManager } from '@/components/business-directory/business-inquiries-manager';

export const metadata: Metadata = { title: 'Inquiries | Abu Dhabi Malayalees' };

// Business Directory Phase 11.3 task 5 -- the business dashboard inbox
// for `inquiries.getInquiries`, same "/business-settings/<feature>"
// sub-route + real session-check convention as every sibling page
// under this hub (availability, bookings, media, products, services,
// verification).
export default async function BusinessInquiriesSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/inquiries');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Inquiries</h1>
            <p className="mt-1 text-text-secondary">
              Leads submitted through the &quot;Contact Supplier&quot; button on your business and product pages.
            </p>
          </div>
          <BusinessInquiriesManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
