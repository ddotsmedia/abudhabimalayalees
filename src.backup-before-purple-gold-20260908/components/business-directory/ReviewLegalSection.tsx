'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronDown, PartyPopper } from 'lucide-react';
import type { inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '@/server/trpc/root';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';

// Same real-inferred-tRPC-output pattern `src/lib/schema.ts` already
// established, rather than a second hand-typed shape that could drift
// from `getRegistrationSummary`'s real return value.
type RouterOutputs = inferRouterOutputs<AppRouter>;
type RegistrationSummary = RouterOutputs['businesses']['getRegistrationSummary'];

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Business Registration Steps 5-7 — Step 7 "Review & Legal Agreement."
// Same settings-card-section pattern as the rest of this file, rendered
// last in the per-business stack. `getRegistrationSummary` aggregates
// everything the accordion below shows in one round trip.
export function ReviewLegalSection({ businessId }: { businessId: string }) {
  const { data: summary, isLoading } = trpc.businesses.getRegistrationSummary.useQuery({ businessId });

  if (isLoading) {
    return (
      <div className="border-t border-border pt-4">
        <Skeleton className="h-40 rounded-lg" />
      </div>
    );
  }
  if (!summary) return null;

  if (summary.business.registrationCompletedAt) {
    return <RegistrationCompleteBanner completedAt={summary.business.registrationCompletedAt as unknown as string} />;
  }

  return <ReviewLegalForm businessId={businessId} summary={summary} />;
}

function RegistrationCompleteBanner({ completedAt }: { completedAt: string }) {
  const when = new Date(completedAt);
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-success/30 bg-success/5 p-6 text-center">
      <PartyPopper className="size-8 text-success" strokeWidth={1.75} />
      <p className="font-heading text-base font-semibold text-foreground">Registration complete!</p>
      <p className="text-sm text-text-secondary">
        Every step was submitted on {Number.isNaN(when.getTime()) ? 'file' : when.toLocaleDateString()}. Our team will review any documents still pending and reach out if anything else is needed.
      </p>
    </div>
  );
}

function ReviewLegalForm({ businessId, summary }: { businessId: string; summary: RegistrationSummary }) {
  const utils = trpc.useUtils();
  const containerRef = useRef<HTMLDivElement>(null);

  const [accurateInfo, setAccurateInfo] = useState(false);
  const [termsOfService, setTermsOfService] = useState(false);
  const [privacyPolicy, setPrivacyPolicy] = useState(false);
  const [documentVerification, setDocumentVerification] = useState(false);
  const [communicationConsent, setCommunicationConsent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const accept = trpc.businesses.acceptLegalAgreements.useMutation({
    onSuccess: () => {
      utils.businesses.getRegistrationSummary.invalidate({ businessId });
      utils.businesses.getMyBusinesses.invalidate();
    },
    onError: (err) => setFormError(err.message),
  });

  const allMandatoryChecked = accurateInfo && termsOfService && privacyPolicy && documentVerification;

  const onSubmit = () => {
    setFormError(null);
    if (!allMandatoryChecked) return;
    accept.mutate({ businessId, accurateInfo: true, termsOfService: true, privacyPolicy: true, documentVerification: true, communicationConsent });
  };

  // Step 7's own "Cmd/Ctrl+Enter shortcut" — scoped to this section's
  // own container (not the whole document), so it only fires while a
  // user is actually interacting with this review card. Same "keep a
  // ref current via its own dependency-free effect, attach the real
  // listener once" pattern `business-register-form.tsx`'s own
  // `saveDraftNowRef` already established, so the listener always calls
  // the latest `onSubmit` closure without needing to re-attach/detach
  // on every keystroke of the checkboxes above.
  const onSubmitRef = useRef(onSubmit);
  useEffect(() => {
    onSubmitRef.current = onSubmit;
  });
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        onSubmitRef.current();
      }
    };
    el.addEventListener('keydown', onKeyDown);
    return () => el.removeEventListener('keydown', onKeyDown);
  }, []);

  const documentCount = summary.documents.length + (summary.licenses.length > 0 ? 1 : 0);

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4" ref={containerRef} tabIndex={-1}>
      <p className="text-sm font-medium text-foreground">Review &amp; Legal Agreement</p>

      <div className="flex flex-col gap-2">
        <AccordionSection title="Business info" sectionId={`business-info-${businessId}`}>
          <p>{summary.business.name}</p>
          {summary.business.description && <p className="text-text-secondary">{summary.business.description}</p>}
        </AccordionSection>
        <AccordionSection title="Location" sectionId={`location-section-${businessId}`}>
          <p>
            {summary.business.address || 'No address on file'} — {summary.business.emirate}
          </p>
          {summary.locations.length > 0 && <p className="text-text-secondary">{summary.locations.length} additional location{summary.locations.length === 1 ? '' : 's'}</p>}
        </AccordionSection>
        <AccordionSection title="Owner" sectionId={`owner-section-${businessId}`}>
          {summary.owner ? (
            <>
              <p>{summary.owner.fullName || 'Name not yet entered'}</p>
              <p className="text-text-secondary">{summary.owner.idDocumentUrl ? 'ID document on file' : 'No ID document uploaded yet'}</p>
              <p className="text-text-secondary">{summary.owner.signatureUrl ? 'Signature on file' : 'No signature saved yet'}</p>
            </>
          ) : (
            <p className="text-text-secondary">No owner information entered yet.</p>
          )}
        </AccordionSection>
        <AccordionSection title="Services" sectionId={`services-section-${businessId}`}>
          <p>{summary.business.specializationTags.length > 0 ? summary.business.specializationTags.join(', ') : 'No specialization tags added yet'}</p>
          <p className="text-text-secondary">{(summary.business.amenities ?? []).length} amenities selected</p>
        </AccordionSection>
        <AccordionSection title="Documents" sectionId={`documents-section-${businessId}`}>
          <p>{documentCount} document{documentCount === 1 ? '' : 's'} on file</p>
          <p className="text-text-secondary">{summary.certifications.length} certification{summary.certifications.length === 1 ? '' : 's'}</p>
        </AccordionSection>
        <AccordionSection title="Verification" sectionId={`verification-section-${businessId}`}>
          <p className="capitalize">{summary.business.verificationStatus}</p>
        </AccordionSection>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
        <LegalCheckbox
          checked={accurateInfo}
          onChange={setAccurateInfo}
          label="I confirm all information is accurate"
          detail="You're confirming that everything entered across this registration — business details, location, owner information, and uploaded documents — is true and correct to the best of your knowledge."
        />
        <LegalCheckbox
          checked={termsOfService}
          onChange={setTermsOfService}
          label={
            <>
              I agree to the{' '}
              <Link href="/terms-of-service" target="_blank" className="text-gold-text hover:underline">
                Terms of Service
              </Link>
            </>
          }
          detail="Standard terms governing your use of this business directory, including listing accuracy requirements and removal policy."
        />
        <LegalCheckbox
          checked={privacyPolicy}
          onChange={setPrivacyPolicy}
          label={
            <>
              I agree to the{' '}
              <Link href="/privacy-policy" target="_blank" className="text-gold-text hover:underline">
                Privacy Policy
              </Link>
            </>
          }
          detail="How submitted data (including any owner ID / bank details) is stored, encrypted, and used — see the linked policy for the full text."
        />
        <LegalCheckbox
          checked={documentVerification}
          onChange={setDocumentVerification}
          label="I authorize document verification"
          detail="Our team (or an automated OCR/AI check) may review uploaded documents to confirm authenticity before your listing goes live."
        />
        <LegalCheckbox
          checked={communicationConsent}
          onChange={setCommunicationConsent}
          label="I consent to email & WhatsApp updates (optional)"
          detail="Optional — decline and you can still complete registration. You'll only receive account-critical messages either way."
        />
      </div>

      {formError && (
        <p role="alert" className="text-sm text-error">
          {formError}
        </p>
      )}

      <Button
        type="button"
        disabled={!allMandatoryChecked || accept.isPending}
        onClick={onSubmit}
        className="min-h-12 w-full bg-gold text-foreground hover:bg-gold/85 disabled:opacity-50 sm:w-auto"
      >
        {accept.isPending ? 'Submitting registration...' : 'Complete Registration'}
      </Button>
      <p className="text-xs text-text-secondary">Tip: press {typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac') ? 'Cmd' : 'Ctrl'}+Enter to submit.</p>
    </div>
  );
}

function AccordionSection({ title, sectionId, children }: { title: string; sectionId: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-lg border border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 text-sm font-medium text-foreground">
        <span className="flex items-center gap-2">
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
          {title}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection(sectionId);
          }}
          className="text-xs font-normal text-gold-text hover:underline"
        >
          Edit {title}
        </button>
      </summary>
      <div className="flex flex-col gap-1 px-3 pb-3 text-xs text-foreground">{children}</div>
    </details>
  );
}

function LegalCheckbox({ checked, onChange, label, detail }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; detail: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-start gap-2 text-sm text-foreground">
        <Checkbox checked={checked} onCheckedChange={(c) => onChange(c === true)} className="mt-0.5" />
        <span className="flex items-center gap-1.5">
          {checked && <CheckCircle2 className="size-3.5 shrink-0 text-success" />}
          {label}
        </span>
      </label>
      <details className="ml-6">
        <summary className="cursor-pointer text-xs text-text-secondary">Read more</summary>
        <p className="mt-1 text-xs text-text-secondary">{detail}</p>
      </details>
    </div>
  );
}
