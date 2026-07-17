import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = { title: 'Privacy Policy | Abu Dhabi Malayalees' };

// Registration Phase 4.3 task 4 — "bare-minimum placeholder if not
// provided by user." Written to genuinely describe what this app
// actually collects (checked against the real schema — email, phone,
// profile/business details, uploaded license images, OCR-extracted
// data), not generic lorem-ipsum, but this is still an unreviewed
// placeholder, not a real legal document — see BLOCKERS.md. Needs an
// actual lawyer's review before anyone relies on it as binding.
export default function PrivacyPolicyPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Privacy Policy</h1>
            <p className="mt-2 text-sm text-text-secondary">
              This is a placeholder policy pending legal review — it has not been reviewed by a lawyer and should not
              be relied on as a binding legal document.
            </p>
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Information we collect</h2>
            <p className="text-sm text-foreground/90">
              When you register and use Abu Dhabi Malayalees, we collect information you provide directly, including
              your name, email address, phone number, profile details (photo, career information, skills, bio), and,
              if you register a business, business details and any trade license or supporting documents you upload.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">How we use it</h2>
            <p className="text-sm text-foreground/90">
              We use this information to operate the community directory and business directory, verify accounts and
              business licenses, display your profile to other members according to your chosen visibility settings,
              and communicate with you about your account.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Document processing</h2>
            <p className="text-sm text-foreground/90">
              Uploaded trade license images are processed using automated text recognition (OCR) to help pre-fill
              license details, which you review and confirm before they are saved.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Your choices</h2>
            <p className="text-sm text-foreground/90">
              You can control who sees your profile and specific fields (email, phone, location) from your profile
              settings. You can contact us to request a copy of your data or its deletion.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Contact</h2>
            <p className="text-sm text-foreground/90">
              Questions about this policy can be sent to the community administrators.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
