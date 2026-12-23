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

// Both forms are in Malayalam (owner decision, 2026-12-23), so server refusals are worded here by code.
const SERVER_ERRORS: Record<string, string> = {
  TOO_MANY_REQUESTS: 'കൂടുതൽ തവണ ശ്രമിച്ചു. കുറച്ച് സമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.',
  CONFLICT: 'ഈ വാട്സ്ആപ്പ് നമ്പറിൽ കാർഡിന് നേരത്തെ അപേക്ഷിച്ചിട്ടുണ്ട്. ഒരു കുടുംബത്തിന് ഒരു കാർഡ് മതി.',
  NOT_FOUND: 'മെമ്പർഷിപ്പ് നമ്പറും വാട്സ്ആപ്പ് നമ്പറും ഞങ്ങളുടെ രേഖകളുമായി യോജിക്കുന്നില്ല. രണ്ടും പരിശോധിക്കുക, അല്ലെങ്കിൽ ആദ്യം ഗ്രൂപ്പിൽ രജിസ്റ്റർ ചെയ്യുക.',
};
export const serverError = (code: string | undefined) => SERVER_ERRORS[code ?? ''] ?? 'അയയ്ക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കുക.';

export const WHATSAPP_ERROR = 'ശരിയായ യുഎഇ മൊബൈൽ നമ്പർ നൽകുക. ഉദാഹരണം: +971501234567.';
export const CONSENT_ERROR = 'തുടരാൻ സ്വകാര്യതാ നയം അംഗീകരിക്കുക.';

export function ConsentText({ purpose }: { purpose: string }) {
  return (
    <>
      ഞാൻ <Link href="/privacy" target="_blank" className="underline">സ്വകാര്യതാ നയം</Link> അംഗീകരിക്കുന്നു. എന്റെ വിവരങ്ങൾ {purpose} ഉപയോഗിക്കാൻ സമ്മതിക്കുന്നു.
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
      <Label htmlFor="whatsapp" className={FIELD_LABEL}>വാട്സ്ആപ്പ് നമ്പർ</Label>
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
