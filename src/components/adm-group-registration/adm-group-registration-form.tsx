'use client';

import { RETRY_ON_RESTART } from '@/lib/retry-on-restart';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConsentCheckbox } from '@/components/consent-checkbox';
import { CONSENT_ERROR, ConsentText, FIELD, FIELD_LABEL, FieldError, PANEL, PRIMARY, WHATSAPP_ERROR, WhatsappField, serverError } from '@/components/registration/fields';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { formatMemberNo, rememberMember } from '@/lib/member-number';
import { LOCATION_MAX } from '@/lib/llh-options';
import { HOME_MAX, formatHome } from '@/lib/home';

type FieldKey = 'fullName' | 'whatsapp' | 'area' | 'country' | 'state' | 'place' | 'profession' | 'consent';
type Errors = Partial<Record<FieldKey, string>>;

const NO_SIGNS = 'Please remove the < and > signs.';
const NAME_MISMATCH = 'This WhatsApp number is registered under a different name. Enter the same name as before, or send us a WhatsApp message.';
const plain = (v: string) => v.replace(/[<>]/g, '').trim();

export function AdmGroupRegistrationForm() {
  const submit = trpc.admGroupRegistrations.create.useMutation(RETRY_ON_RESTART);
  const utils = trpc.useUtils();
  const [errors, setErrors] = useState<Errors>({});
  const [fullName, setFullName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [area, setArea] = useState('');
  const [country, setCountry] = useState('');
  const [homeState, setHomeState] = useState('');
  const [place, setPlace] = useState('');
  const [profession, setProfession] = useState('');
  const [consent, setConsent] = useState(false);
  const uaeLocation = plain(area);
  const home = { country: plain(country), state: plain(homeState), place: plain(place) };
  const clearError = (key: FieldKey) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submit.isPending) return;
    const found: Errors = {};
    if (fullName.trim().length < 2) found.fullName = 'Enter your full name.';
    else if (/[<>]/.test(fullName)) found.fullName = NO_SIGNS;
    if (!normalizeUaeWhatsapp(whatsappNumber)) found.whatsapp = WHATSAPP_ERROR;
    if (uaeLocation.length < 2) found.area = 'Enter the area where you live.';
    if (home.country.length < 2) found.country = 'Enter your home country.';
    if (home.state.length < 2) found.state = 'Enter your home state.';
    if (home.place.length < 2) found.place = 'Enter your home town or village.';
    if (profession.trim().length < 2) found.profession = 'Enter your job, or business, or housewife.';
    else if (/[<>]/.test(profession)) found.profession = NO_SIGNS;
    if (!consent) found.consent = CONSENT_ERROR;
    setErrors(found);
    const first = (Object.keys(found) as FieldKey[])[0];
    if (first) {
      document.getElementById(first === 'consent' ? 'adm-consent' : first)?.focus();
      return;
    }
    submit.mutate(
      { fullName: fullName.trim(), whatsappNumber, uaeLocation, keralaLocation: formatHome(home), homeCountry: home.country, homeState: home.state, profession: profession.trim(), consent: true },
      {
        onSuccess: ({ memberNo, editToken }) => {
          rememberMember(memberNo, whatsappNumber, editToken ?? undefined);
          void utils.admGroupRegistrations.mine.invalidate();
        },
      }
    );
  };

  if (submit.data) {
    return <SuccessPanel memberNo={submit.data.memberNo} alreadyRegistered={submit.data.alreadyRegistered} name={fullName.trim()} savedToProfile={submit.data.savedToProfile} groupUrl={submit.data.groupUrl} />;
  }

  return (
    <form onSubmit={onSubmit} noValidate className={cn(PANEL, 'flex flex-col gap-5 px-[18px] py-[22px] md:p-8')}>
      <p className="text-[15px] text-text-secondary">Registered before? <Link href="/edit-registration" className="font-semibold text-[#0b4da2] underline">Edit your details</Link>{' · '}<Link href="/find-my-number" className="font-semibold text-[#0b4da2] underline">Forgot your number?</Link></p>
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
          aria-invalid={!!errors.fullName}
          aria-describedby={errors.fullName ? 'fullName-err fullName-hint' : 'fullName-hint'}
          className={FIELD}
        />
        <p id="fullName-hint" className="mt-1.5 text-[13px] text-text-secondary">Write your full name as on your Emirates ID.</p>
        <FieldError id="fullName-err">{errors.fullName}</FieldError>
      </div>

      <WhatsappField
        value={whatsappNumber}
        onChange={(d) => {
          setWhatsappNumber(d);
          clearError('whatsapp');
        }}
        error={errors.whatsapp}
        hint="Use the number you normally use."
      />

      <div>
        <Label htmlFor="area" className={FIELD_LABEL}>Area where you live in Abu Dhabi</Label>
        <Input
          id="area"
          maxLength={LOCATION_MAX}
          value={area}
          onChange={(e) => {
            setArea(e.target.value);
            clearError('area');
          }}
          aria-invalid={!!errors.area}
          aria-describedby={errors.area ? 'area-err' : undefined}
          className={FIELD}
        />
        <FieldError id="area-err">{errors.area}</FieldError>
      </div>

      <div>
        <Label htmlFor="country" className={FIELD_LABEL}>Home country</Label>
        <Input
          id="country"
          autoComplete="off"
          maxLength={HOME_MAX.country}
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            clearError('country');
          }}
          aria-invalid={!!errors.country}
          aria-describedby={errors.country ? 'country-err country-hint' : 'country-hint'}
          className={FIELD}
        />
        <p id="country-hint" className="mt-1.5 text-[13px] text-text-secondary">Type the country shown on your passport.</p>
        <FieldError id="country-err">{errors.country}</FieldError>
      </div>

      <div>
        <Label htmlFor="state" className={FIELD_LABEL}>Home state</Label>
        <Input
          id="state"
          autoComplete="off"
          maxLength={HOME_MAX.state}
          value={homeState}
          onChange={(e) => {
            setHomeState(e.target.value);
            clearError('state');
          }}
          aria-invalid={!!errors.state}
          aria-describedby={errors.state ? 'state-err' : undefined}
          className={FIELD}
        />
        <FieldError id="state-err">{errors.state}</FieldError>
      </div>

      <div>
        <Label htmlFor="place" className={FIELD_LABEL}>Home town or village</Label>
        <Input
          id="place"
          autoComplete="off"
          maxLength={HOME_MAX.place}
          value={place}
          onChange={(e) => {
            setPlace(e.target.value);
            clearError('place');
          }}
          aria-invalid={!!errors.place}
          aria-describedby={errors.place ? 'place-err' : undefined}
          className={FIELD}
        />
        <FieldError id="place-err">{errors.place}</FieldError>
      </div>

      <div>
        <Label htmlFor="profession" className={FIELD_LABEL}>Job / business / housewife</Label>
        <Input
          id="profession"
          maxLength={150}
          value={profession}
          onChange={(e) => {
            setProfession(e.target.value);
            clearError('profession');
          }}
          aria-invalid={!!errors.profession}
          aria-describedby={errors.profession ? 'profession-err' : undefined}
          className={FIELD}
        />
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
      >
        <ConsentText purpose="for group membership" />
      </ConsentCheckbox>
      {submit.error && <p role="alert" className="text-sm text-error">{submit.error.data?.code === 'CONFLICT' ? NAME_MISMATCH : serverError(submit.error.data?.code)}</p>}
      <Button type="submit" disabled={submit.isPending} className={cn(PRIMARY, 'sm:self-start')}>
        {submit.isPending ? 'Sending…' : 'Register and get your number'}
      </Button>
    </form>
  );
}

function SuccessPanel({ memberNo, alreadyRegistered, name, savedToProfile, groupUrl }: { memberNo: number; alreadyRegistered: boolean; name: string; savedToProfile: boolean; groupUrl: string }) {
  const number = formatMemberNo(memberNo);
  const [copyLabel, setCopyLabel] = useState('Copy number');
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setCopyLabel('Copied');
    } catch {
      setCopyLabel('Could not copy. Please write it down');
    }
  };

  const wide = 'h-auto min-h-12 w-full py-2.5 text-center text-base font-semibold whitespace-normal';
  return (
    <div className={cn(PANEL, 'px-[18px] py-[22px] md:p-8')}>
      <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-40 font-heading text-[1.625rem] leading-tight font-semibold text-foreground outline-none">
        {alreadyRegistered ? 'You are already a member' : 'Registration complete'}
      </h2>
      <p className="mt-1.5 text-text-secondary">This is your permanent membership number.{' '}
        {savedToProfile ? (
          <>You can always see it in your <Link href="/profile" className="font-semibold text-[#0b4da2] underline">profile</Link>.</>
        ) : (
          'Take a screenshot or copy it.'
        )}
      </p>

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
        {!savedToProfile && (
          <Link href="/register" className={cn(buttonVariants({ variant: 'outline' }), wide)}>Create your login</Link>
        )}
        <Link href="/adm-llh-privilege-card#register" className={cn(buttonVariants(), wide, 'bg-[#0b4da2] text-white hover:bg-[#083c80]')}>
          Apply for the LLH Privilege Card
        </Link>
        <a
          href={groupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants(), wide, 'bg-[#137a3d] text-white hover:bg-[#0f6231]')}
        >
          Join the WhatsApp group
        </a>
        <Link href="/network/profile" className={cn(buttonVariants({ variant: 'outline' }), wide)}>Create a professional profile</Link>
        <Link href="/edit-registration" className={cn(buttonVariants({ variant: 'outline' }), wide)}>Edit your details</Link>
        <a href="/api/contact-card" download className={cn(buttonVariants({ variant: 'outline' }), wide)}>
          Save our number
        </a>
      </div>
    </div>
  );
}
