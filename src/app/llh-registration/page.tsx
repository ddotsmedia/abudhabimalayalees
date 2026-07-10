import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { LlhRegistrationForm } from '@/components/llh/llh-registration-form';

export const metadata: Metadata = {
  title: 'Abudhabi Malayalees - LLH Privilege Card Registration',
  description: 'Register your interest in the LLH hospital-partnership program.',
};

export default function LlhRegistrationPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">
            Abudhabi Malayalees - LLH Privilege Card Registration
          </h1>
          <p className="mt-1 mb-6 text-text-secondary">
            Register your interest in the LLH hospital-partnership program. Our community team will follow up
            with you directly.
          </p>
          <LlhRegistrationForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
