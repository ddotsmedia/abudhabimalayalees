'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Download, MessageCircle, Phone } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { ConsentCheckbox } from '@/components/consent-checkbox';
import { COMMUNITY_CONTACT, waLink } from '@/lib/community-contact';

const CONFIRMATION_WHATSAPP_NUMBER = COMMUNITY_CONTACT.phone.replace(/\D/g, '');

export function AdmGroupRegistrationForm() {
  const submit = trpc.admGroupRegistrations.create.useMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [whatsappDigits, setWhatsappDigits] = useState('');
  const [uaeLocation, setUaeLocation] = useState('');
  const [keralaLocation, setKeralaLocation] = useState('');
  const [profession, setProfession] = useState('');
  const [consent, setConsent] = useState(false);

  const onWhatsappChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    // Accept +971…, 971…, or local 05X… (leading 0 dropped; +971 prefix is fixed in the UI).
    const withoutCountryCode = digits.startsWith('971')
      ? digits.slice(3)
      : digits.startsWith('0')
        ? digits.slice(1)
        : digits;
    setWhatsappDigits(withoutCountryCode.slice(0, 9));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2 || !uaeLocation.trim() || !keralaLocation.trim() || !profession.trim()) {
      setFormError('Fill in your name, UAE location, Kerala location, and profession.');
      return;
    }
    if (!consent) {
      setFormError('Please accept the Privacy Policy to continue.');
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
        uaeLocation: uaeLocation.trim(),
        keralaLocation: keralaLocation.trim(),
        profession: profession.trim(),
        consent: true,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit. Check your inputs.');
    }
  };

  if (submit.isSuccess && submit.data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <CheckCircle2 className="size-10 text-gold" strokeWidth={1.5} />
        <p className="font-heading text-lg font-semibold text-gold-foreground">Registration received</p>
        <p className="text-sm text-text-secondary">
          Thank you for registering for ADM group membership. Confirm with our community team on WhatsApp to
          finish the process.
        </p>
        <div className="mt-2 flex w-full items-start gap-3 rounded-xl border border-gold/40 bg-gold/10 p-4 text-left">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold text-gold-foreground">
            <Phone className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs font-semibold tracking-wider text-gold uppercase">Before sending your message</p>
            <p className="text-sm text-text-secondary">Please save this number in your phone:</p>
            <a
              href={`tel:+${CONFIRMATION_WHATSAPP_NUMBER}`}
              className="font-heading text-xl font-bold tracking-wide text-foreground hover:text-gold"
            >
              +971 50 937 9212
            </a>
          </div>
        </div>
        <div className="mt-2 flex w-full flex-col gap-3 text-left">
          <p className="text-xs font-semibold tracking-wider text-gold uppercase">Step 1</p>
          <Button
            render={<a href="/api/contact-card" download />}
            className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto"
          >
            <Download className="size-4" />
            Save our number
          </Button>
          <p className="text-xs font-semibold tracking-wider text-gold uppercase">Step 2</p>
          <Button
            render={<a href={waLink('Hi, I just registered on Abu Dhabi Malayalees. Please save this number to get updates.')} target="_blank" rel="noopener noreferrer" />}
            className="w-full bg-[#25D366] text-white hover:bg-[#25D366]/85 sm:w-auto"
          >
            <MessageCircle className="size-4" />
            Open WhatsApp
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
      </div>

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
          UAE mobile number — enter as 050 123 4567 or +971 50 123 4567.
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

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="profession">Profession</Label>
        <Input id="profession" value={profession} onChange={(e) => setProfession(e.target.value)} placeholder="e.g. Accountant" required />
      </div>

      {formError && <p className="text-sm text-error">{formError}</p>}

      <ConsentCheckbox id="adm-consent" checked={consent} onChange={setConsent} purpose="to process my community group registration" />
      <Button type="submit" disabled={submit.isPending} className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {submit.isPending ? 'Submitting...' : 'Submit registration'}
      </Button>
    </form>
  );
}
