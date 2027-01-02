'use client';

import Link from 'next/link';
import { formatWhatsappInput } from '@/lib/llh-validation';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

// Shared by the group registration and LLH Privilege Card forms.
export const PRIMARY = 'h-12 px-6 text-base font-semibold bg-[#0b4da2] text-white hover:bg-[#083c80]';
export const FIELD = 'h-12 rounded-[10px] px-3.5 text-base md:text-base';
export const PANEL = 'rounded-2xl border border-border bg-card';
export const FIELD_LABEL = 'mb-1.5 text-[15px] font-semibold';

// Both forms are in English (owner decision, 2027-01-01); server refusals are worded here by code.
const SERVER_ERRORS: Record<string, string> = {
  TOO_MANY_REQUESTS: 'Too many attempts. Please wait a while and try again.',
  CONFLICT: 'This WhatsApp number has already applied for the card. One card covers the whole family.',
  NOT_FOUND: 'This membership number and WhatsApp number do not match our records. Check both, or register for the group first.',
};
export const serverError = (code: string | undefined) => SERVER_ERRORS[code ?? ''] ?? 'Could not send. Please try again.';

export const WHATSAPP_ERROR = 'Enter a valid UAE mobile number. Example: +971501234567.';
export const CONSENT_ERROR = 'Please accept the privacy policy to continue.';

export function ConsentText({ purpose }: { purpose: string }) {
  return (
    <>
      I accept the <Link href="/privacy" target="_blank" className="underline">Privacy Policy</Link> and agree to my details being used {purpose}.
    </>
  );
}

export function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return <p id={id} role="alert" className="mt-1.5 text-sm text-error">{children}</p>;
}

export function WhatsappField({ value, onChange, error, hint }: { value: string; onChange: (value: string) => void; error?: string; hint: string }) {
  return (
    <div>
      <Label htmlFor="whatsapp" className={FIELD_LABEL}>WhatsApp number</Label>
      <Input
        id="whatsapp"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={value}
        onChange={(e) => onChange(formatWhatsappInput(e.target.value))}
        placeholder="+9715xxxxxxxx"
        aria-invalid={!!error}
        aria-describedby={error ? 'whatsapp-err whatsapp-hint' : 'whatsapp-hint'}
        className={FIELD}
      />
      <p id="whatsapp-hint" className="mt-1.5 text-[13px] text-text-secondary">{hint}</p>
      <FieldError id="whatsapp-err">{error}</FieldError>
    </div>
  );
}
