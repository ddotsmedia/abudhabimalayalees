import type { Metadata } from 'next';
import { HeartPulse } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { LlhRegistrationForm } from '@/components/llh/llh-registration-form';
import { LlhBenefitsGrid } from '@/components/llh/llh-benefits-grid';
import { LlhFaq } from '@/components/llh/llh-faq';

export const metadata: Metadata = {
  title: 'Abudhabi Malayalees - LLH Privilege Card Registration',
  description: 'Register your interest in the LLH hospital-partnership program.',
};

// LLH Privilege Card Registration — Modern UI Redesign. Green (`success`
// token, #2E7D32) rather than this app's usual gold, per the task's
// literal theme ask — see llh-registration-form.tsx's own comment.
export default function LlhRegistrationPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <section className="bg-success/5 px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-success/15">
              <HeartPulse className="size-7 text-success" strokeWidth={1.75} />
            </span>
            <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
              LLH Privilege Card
            </h1>
            <p className="max-w-xl text-text-secondary sm:text-lg">
              Register your interest in the LLH hospital-partnership program and unlock exclusive healthcare
              savings for you and your family across the UAE.
            </p>
            <a
              href="#register"
              className="mt-2 rounded-lg bg-success px-5 py-2.5 text-sm font-medium text-success-foreground shadow-sm transition-colors hover:bg-success/90"
            >
              Register now
            </a>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
            <div className="text-center">
              <h2 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Card Benefits</h2>
              <p className="mt-1 text-text-secondary">Everything your privilege card unlocks.</p>
            </div>
            <LlhBenefitsGrid />
          </div>
        </section>

        <section id="register" className="scroll-mt-6 bg-success/5 px-4 py-14 sm:px-6">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
            <div className="text-center">
              <h2 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Register in 3 Steps</h2>
              <p className="mt-1 text-text-secondary">
                Our community team will follow up with you directly once your registration is confirmed.
              </p>
            </div>
            <LlhRegistrationForm />
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
            <div className="text-center">
              <h2 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Frequently Asked Questions</h2>
            </div>
            <LlhFaq />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
