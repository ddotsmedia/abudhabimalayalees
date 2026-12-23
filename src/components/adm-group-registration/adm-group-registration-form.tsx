'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConsentCheckbox } from '@/components/consent-checkbox';
import { FIELD, FIELD_LABEL, FieldError, PANEL, PRIMARY, WhatsappField } from '@/components/registration/fields';
import { groupJoinLink } from '@/lib/community-contact';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { MEMBER_STORAGE_KEY, formatMemberNo } from '@/lib/member-number';
import { KERALA_DISTRICTS, LLH_AREAS, LOCATION_MAX, OTHER_AREA, formatKeralaLocation } from '@/lib/llh-options';

type FieldKey = 'fullName' | 'whatsapp' | 'area' | 'district' | 'profession' | 'consent';
type Errors = Partial<Record<FieldKey, string>>;
const FOCUS_ID: Record<FieldKey, string> = {
  fullName: 'fullName',
  whatsapp: 'whatsapp',
  area: 'area-0',
  district: 'district',
  profession: 'profession',
  consent: 'adm-consent',
};

const NO_SIGNS = 'Please remove the < and > signs.';

export function AdmGroupRegistrationForm() {
  const submit = trpc.admGroupRegistrations.create.useMutation();
  const [errors, setErrors] = useState<Errors>({});
  const [fullName, setFullName] = useState('');
  const [whatsappDigits, setWhatsappDigits] = useState('');
  const [area, setArea] = useState('');
  const [otherArea, setOtherArea] = useState('');
  const [district, setDistrict] = useState('');
  const [town, setTown] = useState('');
  const [profession, setProfession] = useState('');
  const [consent, setConsent] = useState(false);

  const whatsappNumber = `+971${whatsappDigits}`;
  const uaeLocation = area === OTHER_AREA ? otherArea.replace(/[<>]/g, '').trim() : area;
  const clearError = (key: FieldKey) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submit.isPending) return;
    const found: Errors = {};
    if (fullName.trim().length < 2) found.fullName = 'Enter your full name.';
    else if (/[<>]/.test(fullName)) found.fullName = NO_SIGNS;
    if (!normalizeUaeWhatsapp(whatsappNumber)) found.whatsapp = 'Enter a UAE mobile number, such as 50 123 4567.';
    if (uaeLocation.length < 2) found.area = area === OTHER_AREA ? 'Type your area.' : 'Choose your area.';
    if (!district) found.district = 'Choose your district.';
    if (profession.trim().length < 2) found.profession = 'Enter your profession.';
    else if (/[<>]/.test(profession)) found.profession = NO_SIGNS;
    if (!consent) found.consent = 'Please accept the Privacy Policy to continue.';
    setErrors(found);
    const first = (Object.keys(found) as FieldKey[])[0];
    if (first) {
      document.getElementById(first === 'area' && area === OTHER_AREA ? 'otherArea' : FOCUS_ID[first])?.focus();
      return;
    }
    submit.mutate(
      { fullName: fullName.trim(), whatsappNumber, uaeLocation, keralaLocation: formatKeralaLocation(town.replace(/[<>]/g, ''), district), profession: profession.trim(), consent: true },
      {
        onSuccess: ({ memberNo }) => {
          try {
            sessionStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify({ memberNo, whatsappDigits }));
          } catch {
            // Storage can be blocked; the person then types the number on the card form.
          }
        },
      }
    );
  };

  if (submit.data) {
    return <SuccessPanel memberNo={submit.data.memberNo} alreadyRegistered={submit.data.alreadyRegistered} name={fullName.trim()} />;
  }

  return (
    <form onSubmit={onSubmit} noValidate className={cn(PANEL, 'flex flex-col gap-5 px-[18px] py-[22px] md:p-8')}>
      <div>
        <Label htmlFor="fullName" className={FIELD_LABEL}>Full name</Label>
        <Input
          id="fullName"
          autoComplete="name"
          maxLength={200}
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearError('fullName');
          }}
          placeholder="Anoop Kumar Nair"
          aria-invalid={!!errors.fullName}
          aria-describedby={errors.fullName ? 'fullName-err fullName-hint' : 'fullName-hint'}
          className={FIELD}
        />
        <p id="fullName-hint" className="mt-1.5 text-[13px] text-text-secondary">Type it as shown on your Emirates ID.</p>
        <FieldError id="fullName-err">{errors.fullName}</FieldError>
      </div>

      <WhatsappField
        digits={whatsappDigits}
        onChange={(d) => {
          setWhatsappDigits(d);
          clearError('whatsapp');
        }}
        error={errors.whatsapp}
        hint="Use the number you check most."
      />

      <div>
        <p id="area-label" className={cn(FIELD_LABEL, 'text-foreground')}>Where do you live?</p>
        <div role="group" aria-labelledby="area-label" aria-describedby={errors.area ? 'area-err' : undefined} className="flex flex-wrap gap-2">
          {LLH_AREAS.map((option, i) => (
            <button
              key={option}
              id={`area-${i}`}
              type="button"
              aria-pressed={area === option}
              onClick={() => {
                setArea(option);
                clearError('area');
              }}
              className={cn(
                'min-h-11 rounded-full border px-4 text-[15px] transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none',
                area === option ? 'border-[#0b4da2] bg-[#0b4da2] text-white' : 'border-input bg-card text-foreground hover:border-[#0b4da2]'
              )}
            >
              {option}
            </button>
          ))}
        </div>
        {area === OTHER_AREA && (
          <Input
            id="otherArea"
            aria-label="Your area"
            maxLength={LOCATION_MAX}
            value={otherArea}
            onChange={(e) => {
              setOtherArea(e.target.value);
              clearError('area');
            }}
            placeholder="Type your area"
            aria-invalid={!!errors.area}
            aria-describedby={errors.area ? 'area-err' : undefined}
            className={cn(FIELD, 'mt-2.5')}
          />
        )}
        <FieldError id="area-err">{errors.area}</FieldError>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
        <div>
          <Label htmlFor="district" className={FIELD_LABEL}>Home district in Kerala</Label>
          <select
            id="district"
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              clearError('district');
            }}
            aria-invalid={!!errors.district}
            aria-describedby={errors.district ? 'district-err' : undefined}
            className={cn(FIELD, 'w-full border border-input bg-card text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive')}
          >
            <option value="">Choose a district</option>
            {KERALA_DISTRICTS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <FieldError id="district-err">{errors.district}</FieldError>
        </div>
        <div>
          <Label htmlFor="town" className={FIELD_LABEL}>Town or village (optional)</Label>
          <Input id="town" maxLength={90} value={town} onChange={(e) => setTown(e.target.value)} placeholder="Guruvayur" className={FIELD} />
        </div>
      </div>

      <div>
        <Label htmlFor="profession" className={FIELD_LABEL}>Profession</Label>
        <Input
          id="profession"
          maxLength={150}
          value={profession}
          onChange={(e) => {
            setProfession(e.target.value);
            clearError('profession');
          }}
          placeholder="Accountant"
          aria-invalid={!!errors.profession}
          aria-describedby={errors.profession ? 'profession-err profession-hint' : 'profession-hint'}
          className={FIELD}
        />
        <p id="profession-hint" className="mt-1.5 text-[13px] text-text-secondary">You can also write business, housewife or student.</p>
        <FieldError id="profession-err">{errors.profession}</FieldError>
      </div>

      <ConsentCheckbox
        id="adm-consent"
        checked={consent}
        onChange={(v) => {
          setConsent(v);
          clearError('consent');
        }}
        error={errors.consent}
        purpose="to process my group membership"
      />
      {submit.error && <p role="alert" className="text-sm text-error">{submit.error.message}</p>}
      <Button type="submit" disabled={submit.isPending} className={cn(PRIMARY, 'sm:self-start')}>
        {submit.isPending ? 'Submitting…' : 'Register and get my number'}
      </Button>
    </form>
  );
}

function SuccessPanel({ memberNo, alreadyRegistered, name }: { memberNo: number; alreadyRegistered: boolean; name: string }) {
  const number = formatMemberNo(memberNo);
  const [copyLabel, setCopyLabel] = useState('Copy my number');
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setCopyLabel('Copied');
    } catch {
      setCopyLabel("Couldn't copy. Please write it down");
    }
  };

  const wide = 'h-12 w-full text-base font-semibold';
  return (
    <div className={cn(PANEL, 'px-[18px] py-[22px] md:p-8')}>
      <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-40 font-heading text-[1.625rem] leading-tight font-semibold text-foreground outline-none">
        {alreadyRegistered ? 'You are already a member' : 'You are registered'}
      </h2>
      <p className="mt-1.5 text-text-secondary">This is your membership number. Take a screenshot or copy it.</p>

      <div className="mx-auto mt-6 flex max-w-[420px] items-center gap-4 rounded-2xl border-[1.5px] border-[#f2c14e] bg-[linear-gradient(120deg,#04042b_0_52%,#0a2f7c_100%)] p-5 text-white">
        <Image src="/brand-mark.webp" alt="" width={64} height={64} className="size-16 shrink-0 object-contain" />
        <div className="min-w-0">
          <p className="text-[13px] text-[#c9d0ec]">Abudhabi Malayalees member</p>
          <p data-testid="member-number" className="text-[1.75rem] leading-tight font-bold tracking-wide text-[#f2c14e]">{number}</p>
          <p className="truncate font-semibold">{name}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2.5">
        <Button type="button" variant="outline" onClick={copy} className={wide}>
          <span aria-live="polite">{copyLabel}</span>
        </Button>
        <Link href="/adm-llh-privilege-card#register" className={cn(buttonVariants(), PRIMARY, 'w-full')}>
          Apply for the LLH Privilege Card
        </Link>
        <a
          href={groupJoinLink(`Hi, I registered as a group member (${number}). Please add me to the WhatsApp group.`)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants(), wide, 'bg-[#137a3d] text-white hover:bg-[#0f6231]')}
        >
          Join our WhatsApp group
        </a>
        <a href="/api/contact-card" download className={cn(buttonVariants({ variant: 'outline' }), wide)}>
          Save our number
        </a>
      </div>
    </div>
  );
}
