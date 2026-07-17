import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessRegisterForm } from '@/components/business-directory/business-register-form';

export const metadata: Metadata = { title: 'Register Your Business | Abu Dhabi Malayalees' };

// Registration Phase 3.1 — self-service business registration didn't
// exist before this phase (see BLOCKERS.md and businesses.ts's own
// registerBusiness comment); this page + BusinessRegisterForm are the
// minimal prerequisite this task needed to host license upload + OCR.
export default async function BusinessRegisterPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/login?redirect=/business-register');
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Register your business</h1>
            <p className="mt-1 text-text-secondary">
              List your business in the community directory and upload your trade license for verification.
            </p>
          </div>
          <BusinessRegisterForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
