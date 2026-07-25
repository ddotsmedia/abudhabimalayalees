import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { TimelineManager } from '@/components/profile/timeline-manager';

export const metadata: Metadata = { title: 'Career Timeline | Abu Dhabi Malayalees' };

export default function TimelinePage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Career Timeline</h1>
            <p className="mt-1 text-text-secondary">
              Add jobs, education, certifications, awards, and volunteer work to build your professional story.
            </p>
          </div>
          <TimelineManager />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
