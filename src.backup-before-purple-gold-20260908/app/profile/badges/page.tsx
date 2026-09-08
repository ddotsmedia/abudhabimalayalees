import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BadgesGrid } from '@/components/profile/badges-grid';

export const metadata: Metadata = { title: 'Badges & Achievements | Abu Dhabi Malayalees' };

export default function BadgesPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Badges & Achievements</h1>
            <p className="mt-1 text-text-secondary">Earn badges by being active on Abu Dhabi Malayalees.</p>
          </div>
          <BadgesGrid />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
