import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { pageMetadata } from '@/lib/page-metadata';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import BusinessRegisterSimpleForm from '@/components/business-directory/business-register-simple-form';
import { MyBusinesses } from '@/components/business-directory/my-businesses';
import { BusinessRegisterHeading } from '@/components/business-directory/business-register-heading';

export const metadata = pageMetadata({
  title: 'List Your Business Free',
  description: 'Add your Malayalee business in Abu Dhabi to the directory for free. An admin checks each listing before it is published.',
  path: '/business-register',
});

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
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6 outline-none">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <BusinessRegisterHeading />
          </div>
          <MyBusinesses />
          <BusinessRegisterSimpleForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
