'use client';

import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

// Shared by the group registration and LLH Privilege Card forms.
export const PRIMARY = 'h-12 px-6 text-base font-semibold bg-[#0b4da2] text-white hover:bg-[#083c80]';
export const FIELD = 'h-12 rounded-[10px] px-3.5 text-base md:text-base';
export const PANEL = 'rounded-2xl border border-border bg-card';
export const FIELD_LABEL = 'mb-1.5 text-[15px] font-semibold';

export function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return <p id={id} role="alert" className="mt-1.5 text-sm text-error">{children}</p>;
}

const formatMobile = (d: string) => [d.slice(0, 2), d.slice(2, 5), d.slice(5)].filter(Boolean).join(' ');

/** Digits after +971. Accepts +971…, 971… or local 05X…. */
function localDigits(raw: string) {
  const digits = raw.replace(/\D/g, '');
  const local = digits.startsWith('971') ? digits.slice(3) : digits.startsWith('0') ? digits.slice(1) : digits;
  return local.slice(0, 9);
}

export function WhatsappField({ digits, onChange, error, hint }: { digits: string; onChange: (digits: string) => void; error?: string; hint: string }) {
  return (
    <div>
      <Label htmlFor="whatsapp" className={FIELD_LABEL}>WhatsApp number</Label>
      <div className="flex">
        <span className="flex h-12 shrink-0 items-center rounded-l-[10px] border border-r-0 border-input bg-muted px-3.5 text-foreground">+971</span>
        <Input
          id="whatsapp"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          value={formatMobile(digits)}
          onChange={(e) => onChange(localDigits(e.target.value))}
          placeholder="50 123 4567"
          aria-invalid={!!error}
          aria-describedby={error ? 'whatsapp-err whatsapp-hint' : 'whatsapp-hint'}
          className={cn(FIELD, 'rounded-l-none')}
        />
      </div>
      <p id="whatsapp-hint" className="mt-1.5 text-[13px] text-text-secondary">{hint}</p>
      <FieldError id="whatsapp-err">{error}</FieldError>
    </div>
  );
}
