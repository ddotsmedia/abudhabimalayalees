import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { AdmGroupRegistrationForm } from '@/components/adm-group-registration/adm-group-registration-form';

export const metadata: Metadata = {
  title: 'ADM Group Membership Registration | Abu Dhabi Malayalees',
  description: 'Register for Abu Dhabi Malayalees group membership.',
  alternates: { canonical: '/adm-group-registration' },
};

export default function AdmGroupRegistrationPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
            ADM Group Membership Registration
          </h1>
          <p className="mt-1 mb-6 text-text-secondary">
            Register for Abu Dhabi Malayalees group membership. Confirm your registration with our community
            team on WhatsApp once submitted.
          </p>
          <AdmGroupRegistrationForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
