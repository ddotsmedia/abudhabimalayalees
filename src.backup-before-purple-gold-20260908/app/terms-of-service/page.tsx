import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = { title: 'Terms of Service | Abu Dhabi Malayalees' };

// Registration Phase 4.3 task 4 — same "bare-minimum placeholder, not a
// reviewed legal document" reasoning as privacy-policy/page.tsx.
export default function TermsOfServicePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Terms of Service</h1>
            <p className="mt-2 text-sm text-text-secondary">
              This is a placeholder policy pending legal review — it has not been reviewed by a lawyer and should not
              be relied on as a binding legal document.
            </p>
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Using this community</h2>
            <p className="text-sm text-foreground/90">
              Abu Dhabi Malayalees is a community directory for Malayalee residents of the UAE. By registering, you
              agree to provide accurate information about yourself and, if applicable, your business, and to keep it
              up to date.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Business listings</h2>
            <p className="text-sm text-foreground/90">
              Business owners are responsible for the accuracy of their listing details and any trade license or
              document they upload. Listings and verification status may be reviewed, and updated or removed, by
              community administrators.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Acceptable use</h2>
            <p className="text-sm text-foreground/90">
              Don&apos;t impersonate others, post false information, or misuse the directory. Accounts that violate
              these terms may be suspended or removed.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Changes</h2>
            <p className="text-sm text-foreground/90">
              These terms may be updated from time to time as the community and platform evolve.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
