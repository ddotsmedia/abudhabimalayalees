import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessVideoManager } from '@/components/business-directory/business-video-manager';

export const metadata: Metadata = { title: 'Business Media | Abu Dhabi Malayalees' };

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
            <Link href="/business-settings" className="mt-1 inline-block text-sm text-gold hover:underline">
              Manage social media links &rarr;
            </Link>
          </div>
          <BusinessVideoManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
