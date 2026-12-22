'use client';

import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import Image from 'next/image';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConsentCheckbox } from '@/components/consent-checkbox';
import { groupJoinLink } from '@/lib/community-contact';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { KERALA_DISTRICTS, LLH_AREAS, LOCATION_MAX, OTHER_AREA, formatKeralaLocation } from '@/lib/llh-options';

// 2027 redesign. Presentation only: still submits the same 5 fields to `llhRegistrations.create`.
// The eligibility ticks are a self-check in the browser; they are never sent or stored.
const STEPS = ['You', 'Contact', 'Review'] as const;
const ELIGIBILITY = [
  'I have an Abu Dhabi residence visa',
  'I have an Emirates ID',
  'I have valid health insurance',
] as const;

const PRIMARY = 'h-12 px-6 text-base font-semibold bg-[#0b4da2] text-white hover:bg-[#083c80]';
const OUTLINE = 'h-12 px-6 text-base font-semibold';
const FIELD = 'h-12 rounded-[10px] px-3.5 text-base md:text-base';
const PANEL = 'rounded-2xl border border-border bg-card';

type FieldKey = 'eligibility' | 'fullName' | 'consent' | 'whatsapp' | 'area' | 'district';
type Errors = Partial<Record<FieldKey, string>>;

// Element to focus when a field is the first one with an error.
const FOCUS_ID: Record<FieldKey, string> = {
  eligibility: 'eligibility-0',
  fullName: 'fullName',
  consent: 'llh-consent',
  whatsapp: 'whatsapp',
  area: 'area-0',
  district: 'district',
};

const formatMobile = (d: string) => [d.slice(0, 2), d.slice(2, 5), d.slice(5)].filter(Boolean).join(' ');

export function LlhRegistrationForm() {
  const submit = trpc.llhRegistrations.create.useMutation();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});

  const [eligible, setEligible] = useState<boolean[]>(ELIGIBILITY.map(() => false));
  const [fullName, setFullName] = useState('');
  const [consent, setConsent] = useState(false);
  const [whatsappDigits, setWhatsappDigits] = useState('');
  const [area, setArea] = useState('');
  const [otherArea, setOtherArea] = useState('');
  const [district, setDistrict] = useState('');
  const [town, setTown] = useState('');

  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const done = submit.isSuccess;

  // Move focus to the new step's heading so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step, done]);

  const whatsappNumber = `+971${whatsappDigits}`;
  const whatsappValid = normalizeUaeWhatsapp(whatsappNumber) !== null;
  const uaeLocation = area === OTHER_AREA ? otherArea.trim() : area;
  const keralaLocation = formatKeralaLocation(town, district);

  const clearError = (key: FieldKey) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const onWhatsappChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    // Accept +971…, 971…, or local 05X… (the +971 prefix is fixed in the UI).
    const local = digits.startsWith('971') ? digits.slice(3) : digits.startsWith('0') ? digits.slice(1) : digits;
    setWhatsappDigits(local.slice(0, 9));
    clearError('whatsapp');
  };

  const validate = (s: number): Errors => {
    const next: Errors = {};
    if (s === 0) {
      if (!eligible.every(Boolean)) {
        next.eligibility = "Tick all three to continue. If one doesn't apply, message us on WhatsApp.";
      }
      if (fullName.trim().length < 2) next.fullName = 'Enter your full name.';
      if (!consent) next.consent = 'Please accept the Privacy Policy to continue.';
    }
    if (s === 1) {
      if (!whatsappValid) next.whatsapp = 'Enter a UAE mobile number, such as 50 123 4567.';
      if (uaeLocation.length < 2) next.area = area === OTHER_AREA ? 'Type your area.' : 'Choose your area.';
      if (!district) next.district = 'Choose your district.';
    }
    return next;
  };

  const goTo = (s: number) => {
    submit.reset();
    setErrors({});
    setStep(s);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submit.isPending) return;
    const found = validate(step);
    const first = (Object.keys(found) as FieldKey[])[0];
    if (first) {
      setErrors(found);
      document.getElementById(first === 'area' && area === OTHER_AREA ? 'otherArea' : FOCUS_ID[first])?.focus();
      return;
    }
    if (step < STEPS.length - 1) {
      goTo(step + 1);
      return;
    }
    submit.mutate({ fullName: fullName.trim(), whatsappNumber, consent: true, uaeLocation, keralaLocation });
  };

  // Scroll margin clears the sticky site header when the heading takes focus.
  const heading = 'scroll-mt-40 font-heading text-[1.625rem] leading-tight font-semibold text-foreground outline-none';

  return (
    <div className="grid grid-cols-1 items-start gap-7 md:grid-cols-[minmax(0,1fr)_320px] lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className={cn(PANEL, 'min-w-0 px-[18px] py-[22px] md:p-8')}>
        {!done && (
          <p className="mb-6 rounded-[10px] bg-[#eaf2fd] px-4 py-3 text-[15px] font-medium text-[#0a3a7c]">
            Applications will be approved after verification by Abudhabi Malayalees admin team.
          </p>
        )}
        <StepIndicator current={done ? STEPS.length : step} />

        {done ? (
          <SuccessPanel headingRef={headingRef} headingClass={heading} />
        ) : (
          <form onSubmit={onSubmit} noValidate>
            {step === 0 && (
              <div className="flex flex-col gap-5">
                <div>
                  <h2 ref={headingRef} tabIndex={-1} className={heading}>Check you can apply</h2>
                  <p className="mt-1.5 text-text-secondary">Tick all three. We don&apos;t ask for any ID numbers.</p>
                </div>
                <fieldset aria-describedby={errors.eligibility ? 'eligibility-err' : undefined}>
                  <legend className="sr-only">Eligibility</legend>
                  <div className="flex flex-col gap-2.5">
                    {ELIGIBILITY.map((text, i) => (
                      <label
                        key={text}
                        htmlFor={`eligibility-${i}`}
                        className={cn(
                          'flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-3 text-foreground',
                          eligible[i] ? 'border-success bg-success/5' : 'border-border'
                        )}
                      >
                        <input
                          id={`eligibility-${i}`}
                          type="checkbox"
                          checked={eligible[i]}
                          aria-invalid={!!errors.eligibility && !eligible[i]}
                          onChange={(e) => {
                            const { checked } = e.target;
                            setEligible((prev) => prev.map((v, j) => (j === i ? checked : v)));
                            clearError('eligibility');
                          }}
                          className="size-5 shrink-0 accent-success"
                        />
                        {text}
                      </label>
                    ))}
                  </div>
                  <FieldError id="eligibility-err">{errors.eligibility}</FieldError>
                </fieldset>
                <div>
                  <Label htmlFor="fullName" className="mb-1.5 text-[15px] font-semibold">Full name</Label>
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
                <ConsentCheckbox
                  id="llh-consent"
                  checked={consent}
                  onChange={(v) => {
                    setConsent(v);
                    clearError('consent');
                  }}
                  error={errors.consent}
                  purpose="to process my Privilege Card registration"
                />
              </div>
            )}

            {step === 1 && (
              <div className="flex flex-col gap-5">
                <div>
                  <h2 ref={headingRef} tabIndex={-1} className={heading}>How we reach you</h2>
                  <p className="mt-1.5 text-text-secondary">Use the WhatsApp number you check most.</p>
                </div>
                <div>
                  <Label htmlFor="whatsapp" className="mb-1.5 text-[15px] font-semibold">WhatsApp number</Label>
                  <div className="flex">
                    <span className="flex h-12 shrink-0 items-center rounded-l-[10px] border border-r-0 border-input bg-muted px-3.5 text-foreground">
                      +971
                    </span>
                    <Input
                      id="whatsapp"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      value={formatMobile(whatsappDigits)}
                      onChange={(e) => onWhatsappChange(e.target.value)}
                      placeholder="50 123 4567"
                      aria-invalid={!!errors.whatsapp}
                      aria-describedby={errors.whatsapp ? 'whatsapp-err' : 'whatsapp-ok'}
                      className={cn(FIELD, 'rounded-l-none')}
                    />
                  </div>
                  <p id="whatsapp-ok" aria-live="polite" className="text-sm text-success">
                    {whatsappValid && <span className="mt-1.5 block">Number looks right.</span>}
                  </p>
                  <FieldError id="whatsapp-err">{errors.whatsapp}</FieldError>
                </div>
                <div>
                  <p id="area-label" className="mb-1.5 text-[15px] font-semibold text-foreground">Where do you live?</p>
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
                          area === option
                            ? 'border-[#0b4da2] bg-[#0b4da2] text-white'
                            : 'border-input bg-card text-foreground hover:border-[#0b4da2]'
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
                    <Label htmlFor="district" className="mb-1.5 text-[15px] font-semibold">Home district in Kerala</Label>
                    <select
                      id="district"
                      value={district}
                      onChange={(e) => {
                        setDistrict(e.target.value);
                        clearError('district');
                      }}
                      aria-invalid={!!errors.district}
                      aria-describedby={errors.district ? 'district-err' : undefined}
                      className={cn(
                        FIELD,
                        'w-full border border-input bg-card text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive'
                      )}
                    >
                      <option value="">Choose a district</option>
                      {KERALA_DISTRICTS.map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                    <FieldError id="district-err">{errors.district}</FieldError>
                  </div>
                  <div>
                    <Label htmlFor="town" className="mb-1.5 text-[15px] font-semibold">Town or village (optional)</Label>
                    <Input id="town" maxLength={90} value={town} onChange={(e) => setTown(e.target.value)} placeholder="Guruvayur" className={FIELD} />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 ref={headingRef} tabIndex={-1} className={heading}>Check your details</h2>
                <p className="mt-1.5 mb-5 text-text-secondary">Edit anything that isn&apos;t right, then submit.</p>
                <dl className="divide-y divide-border rounded-xl border border-border">
                  {(
                    [
                      ['Full name', fullName.trim(), 0],
                      ['WhatsApp', `+971 ${formatMobile(whatsappDigits)}`, 1],
                      ['Lives in', uaeLocation, 1],
                      ['From', keralaLocation, 1],
                    ] as const
                  ).map(([label, value, target]) => (
                    <div key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <div className="min-w-0">
                        <dt className="text-[13px] text-text-secondary">{label}</dt>
                        <dd className="font-semibold wrap-anywhere text-foreground">{value}</dd>
                      </div>
                      <button
                        type="button"
                        aria-label={`Edit ${label}`}
                        disabled={submit.isPending}
                        onClick={() => goTo(target)}
                        className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-[#0b4da2] hover:underline dark:text-[#7fb0f5]"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {submit.error && (
              <p role="alert" className="mt-5 text-sm text-error">{submit.error.message}</p>
            )}

            <div className="mt-7 flex justify-between gap-3">
              {step > 0 && (
                <Button type="button" variant="outline" className={OUTLINE} disabled={submit.isPending} onClick={() => goTo(step - 1)}>
                  Back
                </Button>
              )}
              <Button
                type="submit"
                disabled={submit.isPending}
                // A double-tap on Continue must not also press Submit on the review step.
                onClick={(e) => {
                  if (e.detail > 1) e.preventDefault();
                }}
                className={cn(PRIMARY, 'ml-auto max-md:flex-1')}
              >
                {step < STEPS.length - 1 ? 'Continue' : submit.isPending ? 'Submitting…' : 'Submit registration'}
              </Button>
            </div>
          </form>
        )}
      </div>

      <aside className="flex min-w-0 flex-col gap-5 md:sticky md:top-24">
        <div className="mx-auto w-full max-w-[380px]">
          <SampleCard name={fullName.trim()} />
          <p className="mt-2 text-center text-[13px] text-text-secondary md:text-left">
            Sample only. Your real card comes after approval.
          </p>
        </div>
        <div className={cn(PANEL, 'hidden p-[22px] md:block')}>
          <h2 className="mb-3.5 font-heading text-[1.1875rem] font-semibold text-foreground">How it works</h2>
          <Timeline first={['Register here', 'Takes about a minute']} />
        </div>
      </aside>
    </div>
  );
}

function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return <p id={id} role="alert" className="mt-1.5 text-sm text-error">{children}</p>;
}

function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="mb-7 grid grid-cols-3 gap-2" aria-label="Registration steps">
      {STEPS.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? 'step' : undefined}
          className={cn(
            'border-t-4 pt-2 text-[13px] md:text-sm',
            i < current && 'border-success text-success',
            i === current && 'border-[#0b4da2] font-semibold text-foreground',
            i > current && 'border-border text-text-secondary'
          )}
        >
          {i + 1}. {label}
        </li>
      ))}
    </ol>
  );
}

function SampleCard({ name }: { name: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex aspect-[1.586] flex-col justify-between overflow-hidden rounded-2xl border-[1.5px] border-[#f2c14e] bg-[linear-gradient(120deg,#04042b_0_52%,#0a2f7c_100%)] px-5 py-[18px] text-white"
    >
      <div className="flex items-start justify-between gap-3">
        <Image src="/llh-emblem-2027.jpg" alt="" width={92} height={92} className="size-[92px] rounded-full" />
        <div className="text-right">
          <p className="font-heading text-[1.625rem] leading-none font-semibold text-[#f2c14e]">2027</p>
          <p className="mt-1 text-xs font-medium text-[#c9d0ec]">Privilege Card</p>
        </div>
      </div>
      <p className="truncate text-lg font-semibold">{name || 'Your name'}</p>
    </div>
  );
}

function Timeline({ first, firstDone = false }: { first: readonly [string, string]; firstDone?: boolean }) {
  const items = [
    first,
    ['Verification and approval', 'By Abudhabi Malayalees admin team'],
    ['WhatsApp update', 'Shared in our WhatsApp group'],
  ] as const;
  return (
    <ol>
      {items.map(([title, detail], i) => (
        <li key={title} className="relative pb-[18px] pl-[30px] last:pb-0">
          {i < items.length - 1 && <span aria-hidden="true" className="absolute top-[22px] -bottom-0.5 left-[9px] w-0.5 bg-border" />}
          <span
            aria-hidden="true"
            className={cn('absolute top-1.5 left-1 size-3 rounded-full border-2', i === 0 && firstDone ? 'border-success bg-success' : 'border-[#0b4da2] bg-card')}
          />
          <p className="font-semibold text-foreground">{title}</p>
          <p className="text-sm text-text-secondary">{detail}</p>
        </li>
      ))}
    </ol>
  );
}

function SuccessPanel({ headingRef, headingClass }: { headingRef: RefObject<HTMLHeadingElement | null>; headingClass: string }) {
  const [shareLabel, setShareLabel] = useState('Share with a friend');

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      // Rejects when the person closes the share sheet; nothing to report.
      await navigator.share({ title: 'LLH Privilege Card 2027', url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareLabel('Link copied');
    } catch {
      setShareLabel("Couldn't copy the link");
    }
  };

  const wide = 'h-12 w-full text-base font-semibold';
  return (
    <div>
      <h2 ref={headingRef} tabIndex={-1} className={headingClass}>Registration received</h2>
      <p className="mt-1.5 text-text-secondary">Thank you. Join our WhatsApp group for further updates.</p>
      <div className="mt-6 mb-7 flex flex-col gap-2.5">
        <a
          href={groupJoinLink()}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants(), wide, 'bg-[#137a3d] text-white hover:bg-[#0f6231]')}
        >
          Join our WhatsApp group
        </a>
        <a href="/api/contact-card" download className={cn(buttonVariants({ variant: 'outline' }), wide)}>
          Save our number
        </a>
        <Button type="button" variant="outline" onClick={share} className={wide}>
          <span aria-live="polite">{shareLabel}</span>
        </Button>
      </div>
      <h3 className="mb-3.5 font-heading text-[1.1875rem] font-semibold text-foreground">What happens next</h3>
      <Timeline first={['Registration received', 'We have your details']} firstDone />
    </div>
  );
}
