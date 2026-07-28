'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { normalizeEmiratesId, normalizeUaeWhatsapp } from '@/lib/llh-validation';

// LLH Privilege Card Registration — Modern UI Redesign. Still exactly the
// same 5 fields as before (2026-07-10's own "no email/DOB/gender/notes"
// correction still applies — this task only asked for a UI redesign, not
// a schema/field change) and the same `llhRegistrations.create` mutation
// with identical validation messages; only the presentation changed, split
// across 3 steps with a review screen before submit. Green (`--success`,
// #2E7D32) rather than this app's usual gold, per the task's own literal
// theme ask — reuses the existing design-system token instead of a new
// hardcoded hex, same "no ad-hoc brand color" precedent as Registration
// Phase 6.2's cover-banner gradient.
const STEPS = ['Personal Details', 'Contact & Location', 'Review & Submit'] as const;

export function LlhRegistrationForm() {
  const submit = trpc.llhRegistrations.create.useMutation();
  const [step, setStep] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [whatsappDigits, setWhatsappDigits] = useState('');
  const [emiratesIdNumber, setEmiratesIdNumber] = useState('');
  const [uaeLocation, setUaeLocation] = useState('');
  const [keralaLocation, setKeralaLocation] = useState('');

  const onWhatsappChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    // If the user pastes a full number (with or without the +971), strip
    // the country code back off — the prefix is fixed in the UI already.
    const withoutCountryCode = digits.startsWith('971') ? digits.slice(3) : digits;
    setWhatsappDigits(withoutCountryCode.slice(0, 9));
  };

  const validateStep1 = (): string | null => {
    if (fullName.trim().length < 2) return 'Enter your full name as it appears on your Emirates ID.';
    if (!normalizeEmiratesId(emiratesIdNumber)) return 'Enter a valid Emirates ID in the format 784-YYYY-XXXXXXX-X.';
    return null;
  };

  const validateStep2 = (): string | null => {
    const whatsappNumber = `+971${whatsappDigits}`;
    if (!normalizeUaeWhatsapp(whatsappNumber)) {
      return 'Mobile number must be in a format +971501234567 — enter your 9-digit UAE mobile number after the +971 prefix.';
    }
    if (!uaeLocation.trim()) return 'Enter where you live in the UAE.';
    if (!keralaLocation.trim()) return 'Enter your native place in Kerala.';
    return null;
  };

  const goNext = () => {
    const error = step === 0 ? validateStep1() : validateStep2();
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const goBack = () => {
    setFormError(null);
    setStep((s) => Math.max(s - 1, 0));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const whatsappNumber = `+971${whatsappDigits}`;
    try {
      await submit.mutateAsync({
        fullName: fullName.trim(),
        whatsappNumber,
        emiratesIdNumber: emiratesIdNumber.trim(),
        uaeLocation: uaeLocation.trim(),
        keralaLocation: keralaLocation.trim(),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit. Check your inputs.');
    }
  };

  if (submit.isSuccess) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-success/20 bg-success/5 p-8 text-center shadow-sm sm:p-10">
        <span className="flex size-16 items-center justify-center rounded-full bg-success/15">
          <CheckCircle2 className="size-10 text-success" strokeWidth={1.5} />
        </span>
        <div>
          <p className="font-heading text-xl font-semibold text-foreground">Registration received!</p>
          <p className="mt-1 text-sm text-text-secondary">
            Thank you, {fullName.trim().split(' ')[0]} — your LLH Privilege Card registration is confirmed.
          </p>
        </div>
        <div className="w-full rounded-xl border border-border bg-card p-4 text-left text-sm text-text-secondary">
          <p className="font-medium text-foreground">What happens next</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            <li>• Our community team will verify your details within 2-3 business days.</li>
            <li>• You&apos;ll be contacted on WhatsApp (+971{whatsappDigits}) once your card is ready.</li>
            <li>• Keep your Emirates ID handy when you collect or activate your card.</li>
            <li>• This one card covers your whole family — no need to register anyone else.</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <StepIndicator currentStep={step} />

      {step === 0 && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fullName">Full name (as per Emirates ID)</Label>
            <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Anoop Kumar Nair" required />
            <p className="text-xs text-text-secondary">Enter your name exactly as printed on your Emirates ID.</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="emiratesId">Emirates ID number</Label>
            <Input
              id="emiratesId"
              value={emiratesIdNumber}
              onChange={(e) => setEmiratesIdNumber(e.target.value)}
              placeholder="784-YYYY-XXXXXXX-X"
              required
            />
            <p className="text-xs text-text-secondary">15 digits, starting with 784. Dashes are optional.</p>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="whatsapp">WhatsApp number</Label>
            <div className="flex items-center gap-2">
              <span className="flex h-8 shrink-0 items-center rounded-lg border border-input bg-muted px-2.5 text-base text-foreground md:text-sm">
                +971
              </span>
              <Input
                id="whatsapp"
                type="tel"
                inputMode="numeric"
                value={whatsappDigits}
                onChange={(e) => onWhatsappChange(e.target.value)}
                placeholder="501234567"
                maxLength={9}
                required
              />
            </div>
            <p className="text-xs text-text-secondary">
              UAE mobile numbers only (05X local format is not accepted) — we&apos;ll contact you here.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="uaeLocation">Where do you live in the UAE?</Label>
              <Input id="uaeLocation" value={uaeLocation} onChange={(e) => setUaeLocation(e.target.value)} placeholder="e.g. Musaffah, Abu Dhabi" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="keralaLocation">Native place in Kerala</Label>
              <Input id="keralaLocation" value={keralaLocation} onChange={(e) => setKeralaLocation(e.target.value)} placeholder="e.g. Thrissur" required />
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <ReviewStep
          fullName={fullName}
          whatsappDigits={whatsappDigits}
          emiratesIdNumber={emiratesIdNumber}
          uaeLocation={uaeLocation}
          keralaLocation={keralaLocation}
          onEditStep={setStep}
        />
      )}

      {formError && (
        <p role="alert" className="text-sm text-error">
          {formError}
        </p>
      )}
      {submit.error && !formError && (
        <p role="alert" className="text-sm text-error">
          {submit.error.message}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        {step > 0 ? (
          <Button type="button" variant="outline" onClick={goBack} disabled={submit.isPending}>
            <ChevronLeft className="size-4" />
            Back
          </Button>
        ) : (
          <span />
        )}

        {step < STEPS.length - 1 ? (
          <Button type="button" onClick={goNext} className="bg-success text-success-foreground hover:bg-success/90">
            Next
            <ChevronRight className="size-4" />
          </Button>
        ) : (
          <Button type="submit" disabled={submit.isPending} className="bg-success text-success-foreground hover:bg-success/90">
            {submit.isPending ? 'Submitting...' : 'Submit registration'}
          </Button>
        )}
      </div>
    </form>
  );
}

function StepIndicator({ currentStep }: { currentStep: number }) {
  return (
    <ol className="flex items-center" aria-label="Registration steps">
      {STEPS.map((label, i) => {
        const isComplete = i < currentStep;
        const isActive = i === currentStep;
        return (
          <li key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium ${
                  isComplete
                    ? 'bg-success text-success-foreground'
                    : isActive
                      ? 'border-2 border-success text-success'
                      : 'border-2 border-border text-text-secondary'
                }`}
              >
                {isComplete ? <CheckCircle2 className="size-4" /> : i + 1}
              </span>
              <span className={`hidden text-xs font-medium sm:block ${isActive || isComplete ? 'text-foreground' : 'text-text-secondary'}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && <span className={`mx-2 h-0.5 flex-1 ${isComplete ? 'bg-success' : 'bg-border'}`} />}
          </li>
        );
      })}
    </ol>
  );
}

function ReviewStep({
  fullName,
  whatsappDigits,
  emiratesIdNumber,
  uaeLocation,
  keralaLocation,
  onEditStep,
}: {
  fullName: string;
  whatsappDigits: string;
  emiratesIdNumber: string;
  uaeLocation: string;
  keralaLocation: string;
  onEditStep: (step: number) => void;
}) {
  const rows: { label: string; value: string; step: number }[] = [
    { label: 'Full name', value: fullName, step: 0 },
    { label: 'Emirates ID', value: emiratesIdNumber, step: 0 },
    { label: 'WhatsApp', value: `+971${whatsappDigits}`, step: 1 },
    { label: 'UAE location', value: uaeLocation, step: 1 },
    { label: 'Kerala native place', value: keralaLocation, step: 1 },
  ];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-secondary">Please review your details before submitting.</p>
      <div className="flex flex-col divide-y divide-border rounded-xl border border-border">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">{row.label}</p>
              <p className="truncate text-sm font-medium text-foreground">{row.value || '—'}</p>
            </div>
            <button
              type="button"
              onClick={() => onEditStep(row.step)}
              className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-success hover:bg-success/10"
            >
              <Pencil className="size-3" />
              Edit
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
