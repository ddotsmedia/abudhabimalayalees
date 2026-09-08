import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MemberAdvancedSearchBrowser } from '@/components/directory/member-search/member-advanced-search-browser';

export const metadata: Metadata = { title: 'Advanced Member Search | Abu Dhabi Malayalees' };

// Hyper-Personalization Phase 3.2 -- a dedicated search page distinct
// from /directory's own plain browse+basic filter, same "separate
// advanced search page" precedent as Business Directory Phase 10.3's
// own /business-directory/search. Lives at /directory/search, not the
// task's own literal "/members/search" -- see
// member-advanced-search-browser.tsx's own comment for why.
export default function MemberSearchPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background outline-none">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Advanced Member Search</h1>
          <p className="mt-2 text-sm text-text-secondary">Find members by skills, industry, location, and personality.</p>
        </div>
        <Suspense fallback={null}>
          <MemberAdvancedSearchBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
