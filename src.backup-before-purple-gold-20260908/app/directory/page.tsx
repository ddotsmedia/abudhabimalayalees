import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DirectoryBrowser } from '@/components/directory/directory-browser';
import { DirectoryHeading } from '@/components/directory/directory-heading';
import { getPageMetadata } from '@/lib/metadata';

// SEO Phase 1.3 — routed through the same centralized getPageMetadata
// every other list page in this app uses (classifieds/jobs), rather
// than the standalone literal this file had before (out of scope for
// SEO Phase 1.1/1.2, which didn't touch this file — see BLOCKERS.md).
// Title format changes from the old pipe separator to this file's dash
// convention as a result; content is otherwise unchanged.
export const metadata: Metadata = getPageMetadata({ pageType: 'memberList' });

export default function DirectoryPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background outline-none">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <DirectoryHeading />
        </div>
        <Suspense fallback={null}>
          <DirectoryBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
