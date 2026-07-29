import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { TrustLeaderboard } from '@/components/directory/trust-leaderboard';

export const metadata: Metadata = { title: 'Professional Trust Leaderboard | Abu Dhabi Malayalees' };

export default function TrustLeaderboardPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background outline-none">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">Professional Trust Leaderboard</h1>
          <p className="mt-2 text-text-secondary">Members ranked by verification, endorsements, references, and activity.</p>
        </div>
        <TrustLeaderboard />
      </main>
      <SiteFooter />
    </>
  );
}
