import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessVerificationManager } from '@/components/business-directory/business-verification-manager';

export const metadata: Metadata = { title: 'Business Verification | Abudhabi Malayalees' };

// Business Directory Phase 8.1 — same real Server Component session
// check as every other /business-settings/* page (see that hub page's
// own comment for why this is the established pattern, not
// middleware.ts's optimistic cookie check).
export default async function BusinessVerificationSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/verification');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Business Verification</h1>
            <p className="mt-1 text-text-secondary">
              Submit your trade license, VAT certificate, or other documents to earn a Verified Supplier badge.
            </p>
            <Link href="/business-settings" className="inline-flex min-h-11 items-center mt-1 text-sm text-gold hover:underline">
              Back to business settings &rarr;
            </Link>
          </div>
          <BusinessVerificationManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
