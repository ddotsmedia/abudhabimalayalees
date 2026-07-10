'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { normalizeEmiratesId, normalizeUaeWhatsapp } from '@/lib/llh-validation';

// Exactly 5 fields, per the corrected requirement (2026-07-10) — no
// email/DOB/gender/notes inputs. See BLOCKERS.md.
export function LlhRegistrationForm() {
  const submit = trpc.llhRegistrations.create.useMutation();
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

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2 || !uaeLocation.trim() || !keralaLocation.trim()) {
      setFormError('Fill in your name, UAE location, and Kerala location.');
      return;
    }
    if (!normalizeEmiratesId(emiratesIdNumber)) {
      setFormError('Enter a valid Emirates ID in the format 784-YYYY-XXXXXXX-X.');
      return;
    }
    const whatsappNumber = `+971${whatsappDigits}`;
    if (!normalizeUaeWhatsapp(whatsappNumber)) {
      setFormError('Mobile number must be in a format +971501234567 — enter your 9-digit UAE mobile number after the +971 prefix.');
      return;
    }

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
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <CheckCircle2 className="size-10 text-gold" strokeWidth={1.5} />
        <p className="font-heading text-lg font-semibold text-foreground">Registration received</p>
        <p className="text-sm text-text-secondary">
          Thank you — someone from the community team will contact you soon.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="fullName">Full name (as per Emirates ID)</Label>
        <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            Mobile number must be in a format +971501234567 — UAE mobile numbers only (05X local format is not accepted).
          </p>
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
        </div>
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

      {formError && <p className="text-sm text-error">{formError}</p>}

      <Button type="submit" disabled={submit.isPending} className="w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {submit.isPending ? 'Submitting...' : 'Submit registration'}
      </Button>
    </form>
  );
}
