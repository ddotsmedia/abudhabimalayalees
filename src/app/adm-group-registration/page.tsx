import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { AdmGroupRegistrationForm } from '@/components/adm-group-registration/adm-group-registration-form';

export const metadata: Metadata = {
  title: 'Group Membership Registration | Abu Dhabi Malayalees',
  description: 'Register free as an Abu Dhabi Malayalees group member and get your membership number.',
  alternates: { canonical: '/adm-group-registration' },
};

export default function AdmGroupRegistrationPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-10 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
            Join Abudhabi Malayalees
          </h1>
          <p className="mt-1 mb-6 text-text-secondary">
            Register once, free. You get your own membership number, which you also need for the LLH Privilege Card.
          </p>
          <AdmGroupRegistrationForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
