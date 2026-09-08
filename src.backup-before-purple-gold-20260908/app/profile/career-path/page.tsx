import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CareerPathSection } from '@/components/profile/career-path-section';

export const metadata: Metadata = { title: 'Career Path Suggestions | Abu Dhabi Malayalees' };

export default function CareerPathPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <CareerPathSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
