import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ReferenceSubmitForm } from '@/components/profile/reference-submit-form';

export const metadata: Metadata = { title: 'Submit a Reference | Abu Dhabi Malayalees' };

// Advanced Security Phase 4, re-prompted — Feature 3's public,
// unauthenticated referee-facing page. No auth check anywhere in this
// route — the token itself is the only credential (see referee.ts's own
// comment), same "public link, token-scoped" posture as /unsubscribe.
export default async function ReferenceTokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
          <ReferenceSubmitForm token={token} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
