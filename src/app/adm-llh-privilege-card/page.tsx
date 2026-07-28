import type { Metadata } from 'next';
import { HeartPulse, ShieldCheck, Users } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { LlhRegistrationForm } from '@/components/llh/llh-registration-form';
import { LlhFaq } from '@/components/llh/llh-faq';

export const metadata: Metadata = {
  title: 'Abudhabi Malayalees - LLH Privilege Card Registration',
  description: 'Exclusive healthcare benefits for Abu Dhabi Malayalees.',
};

// LLH Privilege Card Registration — Modern UI Redesign v2. Green
// (`success` token, #2E7D32) rather than this app's usual gold, per the
// task's literal theme ask — see llh-registration-form.tsx's own comment.
// v2 task 2's own literal "Remove benefits grid" — the standalone Card
// Benefits section (and its now-unused `llh-benefits-grid.tsx`) is gone;
// the hero below carries the "what you get" messaging instead (card
// highlight + eligibility), per this task's own literal copy.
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
              Exclusive healthcare benefits for Abu Dhabi Malayalees
            </p>
            <span className="rounded-full bg-success px-4 py-1.5 text-sm font-medium text-success-foreground shadow-sm">
              Discounts as per hospital policy
            </span>
            <a
              href="#register"
              className="mt-2 rounded-lg bg-success px-5 py-2.5 text-sm font-medium text-success-foreground shadow-sm transition-colors hover:bg-success/90"
            >
              Register now
            </a>

            <div className="mt-6 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2">
              <div className="flex gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
                <ShieldCheck className="size-5 shrink-0 text-success" strokeWidth={1.75} />
                <div>
                  <p className="font-heading font-semibold text-foreground">Eligibility</p>
                  <p className="mt-1 text-sm text-text-secondary">
                    Abu Dhabi resident visa holder with Emirates ID and valid insurance.
                  </p>
                </div>
              </div>
              <div className="flex gap-3 rounded-2xl border border-success/20 bg-success/5 p-5 shadow-sm">
                <Users className="size-5 shrink-0 text-success" strokeWidth={1.75} />
                <div>
                  <p className="font-heading font-semibold text-foreground">One card per family</p>
                  <p className="mt-1 text-sm text-text-secondary">
                    No need for individual registration of family members.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="register" className="scroll-mt-6 px-4 py-14 sm:px-6">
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

        <section className="bg-success/5 px-4 py-14 sm:px-6">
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
