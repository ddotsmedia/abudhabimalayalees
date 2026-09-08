import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { SecurityMfaCard } from '@/components/account/security-mfa-card';

export const metadata: Metadata = { title: 'Security | Abu Dhabi Malayalees' };

// Signed-in gate: middleware.ts (cookie-presence redirect, matches
// /profile's own pattern) plus every mutation this page's card calls is
// itself session-protected server-side by the two-factor plugin.
export default function AccountSecurityPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Security</h1>
          <p className="mt-1 mb-6 text-text-secondary">Manage how you sign in to your account.</p>
          <SecurityMfaCard />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
