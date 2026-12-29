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
import { LOCATION_MAX, formatKeralaLocation } from '@/lib/llh-options';

type FieldKey = 'fullName' | 'whatsapp' | 'area' | 'town' | 'district' | 'profession' | 'consent';
type Errors = Partial<Record<FieldKey, string>>;

const NO_SIGNS = '< > എന്നീ ചിഹ്നങ്ങൾ ഒഴിവാക്കുക.';
const NAME_MISMATCH = 'ഈ വാട്സ്ആപ്പ് നമ്പർ മറ്റൊരു പേരിൽ രജിസ്റ്റർ ചെയ്തിട്ടുണ്ട്. ആദ്യം നൽകിയ അതേ പേര് എഴുതുക, അല്ലെങ്കിൽ വാട്സ്ആപ്പിൽ ഞങ്ങൾക്ക് മെസ്സേജ് അയയ്ക്കുക.';
const plain = (v: string) => v.replace(/[<>]/g, '').trim();

export function AdmGroupRegistrationForm() {
  const submit = trpc.admGroupRegistrations.create.useMutation(RETRY_ON_RESTART);
  const utils = trpc.useUtils();
  const [errors, setErrors] = useState<Errors>({});
  const [fullName, setFullName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [area, setArea] = useState('');
  const [district, setDistrict] = useState('');
  const [town, setTown] = useState('');
  const [profession, setProfession] = useState('');
  const [consent, setConsent] = useState(false);
  const uaeLocation = plain(area);
  const keralaLocation = formatKeralaLocation(plain(town), plain(district));
  const clearError = (key: FieldKey) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submit.isPending) return;
    const found: Errors = {};
    if (fullName.trim().length < 2) found.fullName = 'നിങ്ങളുടെ മുഴുവൻ പേര് എഴുതുക.';
    else if (/[<>]/.test(fullName)) found.fullName = NO_SIGNS;
    if (!normalizeUaeWhatsapp(whatsappNumber)) found.whatsapp = WHATSAPP_ERROR;
    if (uaeLocation.length < 2) found.area = 'താമസിക്കുന്ന സ്ഥലം എഴുതുക.';
    if (plain(town).length < 2) found.town = 'നാട്ടിലെ സ്ഥലം എഴുതുക.';
    if (plain(district).length < 2) found.district = 'ജില്ല എഴുതുക.';
    if (profession.trim().length < 2) found.profession = 'ജോലി, ബിസിനസ് അല്ലെങ്കിൽ വീട്ടമ്മ എന്ന് എഴുതുക.';
    else if (/[<>]/.test(profession)) found.profession = NO_SIGNS;
    if (!consent) found.consent = CONSENT_ERROR;
    setErrors(found);
    const first = (Object.keys(found) as FieldKey[])[0];
    if (first) {
      document.getElementById(first === 'consent' ? 'adm-consent' : first)?.focus();
      return;
    }
    submit.mutate(
      { fullName: fullName.trim(), whatsappNumber, uaeLocation, keralaLocation, profession: profession.trim(), consent: true },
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
      <p className="text-[15px] text-text-secondary">നേരത്തെ രജിസ്റ്റർ ചെയ്തവരാണോ? <Link href="/edit-registration" className="font-semibold text-[#0b4da2] underline">വിവരങ്ങൾ തിരുത്തുക</Link>{' · '}<Link href="/find-my-number" className="font-semibold text-[#0b4da2] underline">നമ്പർ മറന്നോ?</Link></p>
      <div>
        <Label htmlFor="fullName" className={FIELD_LABEL}>മുഴുവൻ പേര്</Label>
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
        <p id="fullName-hint" className="mt-1.5 text-[13px] text-text-secondary">എമിറേറ്റ്സ് ഐഡിയിൽ ഉള്ളതുപോലെ മുഴുവൻ പേര് ഇംഗ്ലീഷിൽ എഴുതുക.</p>
        <FieldError id="fullName-err">{errors.fullName}</FieldError>
      </div>

      <WhatsappField
        value={whatsappNumber}
        onChange={(d) => {
          setWhatsappNumber(d);
          clearError('whatsapp');
        }}
        error={errors.whatsapp}
        hint="നിങ്ങൾ സ്ഥിരമായി ഉപയോഗിക്കുന്ന നമ്പർ നൽകുക."
      />

      <div>
        <Label htmlFor="area" className={FIELD_LABEL}>അബുദാബിയിൽ താമസിക്കുന്ന സ്ഥലം</Label>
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

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
        <div>
          <Label htmlFor="town" className={FIELD_LABEL}>നാട്ടിലെ സ്ഥലം</Label>
          <Input
            id="town"
            maxLength={70}
            value={town}
            onChange={(e) => {
              setTown(e.target.value);
              clearError('town');
            }}
            aria-invalid={!!errors.town}
            aria-describedby={errors.town ? 'town-err town-hint' : 'town-hint'}
            className={FIELD}
          />
          <p id="town-hint" className="mt-1.5 text-[13px] text-text-secondary">ഗ്രാമത്തിന്റെയോ പട്ടണത്തിന്റെയോ പേര് എഴുതുക.</p>
          <FieldError id="town-err">{errors.town}</FieldError>
        </div>
        <div>
          <Label htmlFor="district" className={FIELD_LABEL}>ജില്ല</Label>
          <Input
            id="district"
            maxLength={40}
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              clearError('district');
            }}
            aria-invalid={!!errors.district}
            aria-describedby={errors.district ? 'district-err' : undefined}
            className={FIELD}
          />
          <FieldError id="district-err">{errors.district}</FieldError>
        </div>
      </div>

      <div>
        <Label htmlFor="profession" className={FIELD_LABEL}>ജോലി / ബിസിനസ് / വീട്ടമ്മ</Label>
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
        <ConsentText purpose="ഗ്രൂപ്പ് അംഗത്വത്തിനായി" />
      </ConsentCheckbox>
      {submit.error && <p role="alert" className="text-sm text-error">{submit.error.data?.code === 'CONFLICT' ? NAME_MISMATCH : serverError(submit.error.data?.code)}</p>}
      <Button type="submit" disabled={submit.isPending} className={cn(PRIMARY, 'sm:self-start')}>
        {submit.isPending ? 'അയയ്ക്കുന്നു…' : 'രജിസ്റ്റർ ചെയ്ത് നമ്പർ നേടുക'}
      </Button>
    </form>
  );
}

function SuccessPanel({ memberNo, alreadyRegistered, name, savedToProfile, groupUrl }: { memberNo: number; alreadyRegistered: boolean; name: string; savedToProfile: boolean; groupUrl: string }) {
  const number = formatMemberNo(memberNo);
  const [copyLabel, setCopyLabel] = useState('നമ്പർ കോപ്പി ചെയ്യുക');
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setCopyLabel('കോപ്പി ചെയ്തു');
    } catch {
      setCopyLabel('കോപ്പി ചെയ്യാൻ കഴിഞ്ഞില്ല. എഴുതി സൂക്ഷിക്കുക');
    }
  };

  const wide = 'h-auto min-h-12 w-full py-2.5 text-center text-base font-semibold whitespace-normal';
  return (
    <div className={cn(PANEL, 'px-[18px] py-[22px] md:p-8')}>
      <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-40 font-heading text-[1.625rem] leading-tight font-semibold text-foreground outline-none">
        {alreadyRegistered ? 'നിങ്ങൾ നേരത്തെ തന്നെ അംഗമാണ്' : 'രജിസ്ട്രേഷൻ പൂർത്തിയായി'}
      </h2>
      <p className="mt-1.5 text-text-secondary">ഇതാണ് നിങ്ങളുടെ സ്ഥിരം മെമ്പർഷിപ്പ് നമ്പർ.{' '}
        {savedToProfile ? (
          <>നിങ്ങളുടെ <Link href="/profile" className="font-semibold text-[#0b4da2] underline">പ്രൊഫൈലിൽ</Link> ഇത് എപ്പോഴും കാണാം.</>
        ) : (
          'സ്ക്രീൻഷോട്ട് എടുക്കുകയോ കോപ്പി ചെയ്യുകയോ ചെയ്യുക.'
        )}
      </p>

      <div className="mx-auto mt-6 flex max-w-[420px] items-center gap-4 rounded-2xl border-[1.5px] border-[#f2c14e] bg-[linear-gradient(120deg,#04042b_0_52%,#0a2f7c_100%)] p-5 text-white">
        <Image src="/brand-mark.webp" alt="" width={64} height={64} className="size-16 shrink-0 object-contain" />
        <div className="min-w-0">
          <p className="text-[13px] text-[#c9d0ec]">അബുദാബി മലയാളീസ് അംഗം</p>
          <p data-testid="member-number" className="text-[1.75rem] leading-tight font-bold tracking-wide text-[#f2c14e]">{number}</p>
          <p className="truncate font-semibold">{name}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2.5">
        <Button type="button" variant="outline" onClick={copy} className={wide}>
          <span aria-live="polite">{copyLabel}</span>
        </Button>
        {!savedToProfile && (
          <Link href="/register" className={cn(buttonVariants({ variant: 'outline' }), wide)}>ലോഗിൻ ഉണ്ടാക്കുക (Create your login)</Link>
        )}
        <Link href="/adm-llh-privilege-card#register" className={cn(buttonVariants(), wide, 'bg-[#0b4da2] text-white hover:bg-[#083c80]')}>
          LLH പ്രിവിലേജ് കാർഡിന് അപേക്ഷിക്കുക
        </Link>
        <a
          href={groupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants(), wide, 'bg-[#137a3d] text-white hover:bg-[#0f6231]')}
        >
          വാട്സ്ആപ്പ് ഗ്രൂപ്പിൽ ചേരുക
        </a>
        <Link href="/network/profile" className={cn(buttonVariants({ variant: 'outline' }), wide)}>പ്രൊഫഷണൽ പ്രൊഫൈൽ ഉണ്ടാക്കുക (Professional Network)</Link>
        <Link href="/edit-registration" className={cn(buttonVariants({ variant: 'outline' }), wide)}>വിവരങ്ങൾ തിരുത്തുക</Link>
        <a href="/api/contact-card" download className={cn(buttonVariants({ variant: 'outline' }), wide)}>
          ഞങ്ങളുടെ നമ്പർ സേവ് ചെയ്യുക
        </a>
      </div>
    </div>
  );
}
