import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessVideoManager } from '@/components/business-directory/business-video-manager';
import { BusinessTourManager } from '@/components/business-directory/business-tour-manager';

export const metadata: Metadata = { title: 'Business Media | Abudhabi Malayalees' };

// Registration Phase 6.3 — same real Server Component session check as
// /business-register (not middleware.ts, which only does an optimistic
// cookie-presence redirect for a fixed prefix list) — see that page's
// own comment for why this is the established pattern for business
// self-service pages in this app.
export default async function BusinessMediaSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-settings/media');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Business Media</h1>
            <p className="mt-1 text-text-secondary">Review and manage the intro video on your registered businesses.</p>
            <Link href="/business-settings" className="inline-flex min-h-11 items-center mt-1 text-sm text-gold hover:underline">
              Manage social media links &rarr;
            </Link>
          </div>
          <BusinessVideoManager />

          {/* FEATURE: 360° Virtual Tours — same page as video since both
              are business self-service media, no separate settings page
              needed for a feature this size. */}
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">Virtual Tour</h2>
            <p className="mt-1 text-text-secondary">Upload 360° panorama photos to build a virtual tour of your business.</p>
          </div>
          <BusinessTourManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
