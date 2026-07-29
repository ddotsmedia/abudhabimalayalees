import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ReferencesSection } from '@/components/profile/references-section';

export const metadata: Metadata = { title: 'Professional References | Abu Dhabi Malayalees' };

export default function ReferencesPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <ReferencesSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
