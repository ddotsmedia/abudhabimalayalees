import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { VerifySection } from '@/components/profile/verify-section';

export const metadata: Metadata = { title: 'Identity Verification | Abu Dhabi Malayalees' };

export default function VerifyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Identity Verification</h1>
            <p className="mt-1 text-text-secondary">
              Verify your email, phone, identity document, and employment to build trust with other members.
            </p>
          </div>
          <VerifySection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
