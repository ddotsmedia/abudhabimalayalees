'use client';

import { RETRY_ON_RESTART } from '@/lib/retry-on-restart';
import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConsentCheckbox } from '@/components/consent-checkbox';
import { CONSENT_ERROR, ConsentText, FIELD, FIELD_LABEL, FieldError, PANEL, PRIMARY, WHATSAPP_ERROR, WhatsappField, serverError } from '@/components/registration/fields';
import { formatWhatsappInput, normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { formatMemberNo, parseMemberNo, recallMember } from '@/lib/member-number';

// Only group members can apply. Name and places come from the member's group registration on the server.
// The eligibility ticks are a self-check in the browser; they are never sent or stored.
const ELIGIBILITY = [
  'I have an Abu Dhabi residence visa',
  'I have an Emirates ID',
  'I have valid health insurance',
] as const;

type FieldKey = 'memberNo' | 'whatsapp' | 'eligibility' | 'consent';
type Errors = Partial<Record<FieldKey, string>>;
const FOCUS_ID: Record<FieldKey, string> = { memberNo: 'memberNo', whatsapp: 'whatsapp', eligibility: 'eligibility-0', consent: 'llh-consent' };

export function LlhRegistrationForm() {
  const submit = trpc.llhRegistrations.create.useMutation(RETRY_ON_RESTART);
  const [errors, setErrors] = useState<Errors>({});
  const [memberNo, setMemberNo] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [eligible, setEligible] = useState<boolean[]>(ELIGIBILITY.map(() => false));
  const [consent, setConsent] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const done = submit.isSuccess;

  useEffect(() => {
    if (done) headingRef.current?.focus();
  }, [done]);

  // The number is filled in from the account when signed in, otherwise from this device.
  const { data: session } = authClient.useSession();
  const mine = trpc.admGroupRegistrations.mine.useQuery(undefined, { enabled: !!session?.user });
  const own = mine.data;
  const typed = useRef(false);
  const [filledIn, setFilledIn] = useState(false);
  useEffect(() => {
    const known = own ?? recallMember();
    if (!known || typed.current) return;
    setFilledIn(true);
    setMemberNo(formatMemberNo(known.memberNo));
    setWhatsappNumber(formatWhatsappInput(known.whatsappNumber));
  }, [own]);

  const clearError = (key: FieldKey) => {
    if (submit.error) submit.reset();
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submit.isPending) return;
    const found: Errors = {};
    if (!parseMemberNo(memberNo)) found.memberNo = 'Enter your membership number. Example: ADM-00012.';
    if (!normalizeUaeWhatsapp(whatsappNumber)) found.whatsapp = WHATSAPP_ERROR;
    if (!eligible.every(Boolean)) found.eligibility = 'Tick all three to continue. If one does not apply to you, send us a WhatsApp message.';
    if (!consent) found.consent = CONSENT_ERROR;
    setErrors(found);
    const first = (Object.keys(found) as FieldKey[])[0];
    if (first) {
      document.getElementById(FOCUS_ID[first])?.focus();
      return;
    }
    submit.mutate({ membershipNumber: memberNo, whatsappNumber, consent: true });
  };

  // Scroll margin clears the sticky site header when the heading takes focus.
  const heading = 'scroll-mt-40 font-heading text-[1.625rem] leading-tight font-semibold text-foreground outline-none';

  return (
    <div className="grid grid-cols-1 items-start gap-7 md:grid-cols-[minmax(0,1fr)_320px] lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className={cn(PANEL, 'min-w-0 px-[18px] py-[22px] md:p-8')}>
        {done ? (
          <SuccessPanel headingRef={headingRef} headingClass={heading} groupUrl={submit.data.groupUrl} />
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <p className="rounded-[10px] bg-[#eaf2fd] px-4 py-3 text-[15px] font-medium text-[#0a3a7c]">
              The Abudhabi Malayalees admin team checks and approves applications.
            </p>
            <h2 className={heading}>Apply with your membership number</h2>
            {!filledIn && (
            <div className="flex flex-col gap-3 rounded-xl border border-[#f2c14e] bg-[#fff9e8] p-4 text-[#1b1b3a] sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[15px]">
                <strong className="block">No number, or forgot it?</strong>
                Register as a group member first. It is free.
              </p>
              <Link href="/adm-group-registration" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-[#04042b] px-4 text-[15px] font-semibold text-white hover:bg-[#0a2f7c]">
                Get a number
              </Link>
            </div>
            )}

            <div>
              <Label htmlFor="memberNo" className={FIELD_LABEL}>Membership number</Label>
              <Input
                id="memberNo"
                autoComplete="off"
                autoCapitalize="characters"
                maxLength={20}
                value={memberNo}
                onChange={(e) => {
                  typed.current = true;
                  setMemberNo(e.target.value);
                  clearError('memberNo');
                }}
                placeholder="ADM-00012"
                aria-invalid={!!errors.memberNo}
                aria-describedby={errors.memberNo ? 'memberNo-err' : undefined}
                className={FIELD}
              />
              <FieldError id="memberNo-err">{errors.memberNo}</FieldError>
            </div>

            <WhatsappField
              value={whatsappNumber}
              onChange={(d) => {
                typed.current = true;
                setWhatsappNumber(d);
                clearError('whatsapp');
              }}
              error={errors.whatsapp}
              hint="The number used for group registration."
            />
            <p className="-mt-2 text-[15px] text-text-secondary">Name or place wrong? <Link href="/edit-registration" className="font-semibold text-[#0b4da2] underline">Edit your details</Link></p>

            <fieldset aria-describedby={errors.eligibility ? 'eligibility-err' : undefined}>
              <legend className="mb-1.5 text-[15px] font-semibold text-foreground">Are you eligible to apply?</legend>
              <p className="mb-2.5 text-[13px] text-text-secondary">Tick all three. We do not ask for ID numbers.</p>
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

            <ConsentCheckbox
              id="llh-consent"
              checked={consent}
              onChange={(v) => {
                setConsent(v);
                clearError('consent');
              }}
              error={errors.consent}
            >
              <ConsentText purpose="for my Privilege Card application" />
            </ConsentCheckbox>
            {submit.error && <p role="alert" className="text-sm text-error">{serverError(submit.error.data?.code)}</p>}
            <Button type="submit" disabled={submit.isPending} className={cn(PRIMARY, 'sm:self-start')}>
              {submit.isPending ? 'Sending…' : 'Send application'}
            </Button>
          </form>
        )}
      </div>

      <aside className="flex min-w-0 flex-col gap-5 md:sticky md:top-24">
        <div className="mx-auto w-full max-w-[380px]">
          <SampleCard />
          <p className="mt-2 text-center text-[13px] text-text-secondary md:text-left">
            This is only a sample. You get the real card after approval.
          </p>
        </div>
        <div className={cn(PANEL, 'hidden p-[22px] md:block')}>
          <h2 className="mb-3.5 font-heading text-[1.1875rem] font-semibold text-foreground">How to apply</h2>
          <Timeline />
        </div>
      </aside>
    </div>
  );
}

function SampleCard() {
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
      <p className="truncate text-lg font-semibold">Your name</p>
    </div>
  );
}

function Timeline({ done = 0 }: { done?: number }) {
  const items = [
    ['Join the group', 'Register free and get your number'],
    ['Apply for the card', 'Use your membership number'],
    ['Check and approval', 'Abudhabi Malayalees admin team'],
    ['WhatsApp update', 'We announce it in our WhatsApp group'],
  ] as const;
  return (
    <ol>
      {items.map(([title, detail], i) => (
        <li key={title} className="relative pb-[18px] pl-[30px] last:pb-0">
          {i < items.length - 1 && <span aria-hidden="true" className="absolute top-[22px] -bottom-0.5 left-[9px] w-0.5 bg-border" />}
          <span
            aria-hidden="true"
            className={cn('absolute top-1.5 left-1 size-3 rounded-full border-2', i < done ? 'border-success bg-success' : 'border-[#0b4da2] bg-card')}
          />
          <p className="font-semibold text-foreground">{title}</p>
          <p className="text-sm text-text-secondary">{detail}</p>
        </li>
      ))}
    </ol>
  );
}

function SuccessPanel({ headingRef, headingClass, groupUrl }: { headingRef: RefObject<HTMLHeadingElement | null>; headingClass: string; groupUrl: string }) {
  const [shareLabel, setShareLabel] = useState('Share with friends');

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
      setShareLabel('Could not copy the link');
    }
  };

  const wide = 'h-auto min-h-12 w-full py-2.5 text-center text-base font-semibold whitespace-normal';
  return (
    <div>
      <h2 ref={headingRef} tabIndex={-1} className={headingClass}>Application received</h2>
      <p className="mt-1.5 text-text-secondary">Thank you. Join our WhatsApp group for updates.</p>
      <div className="mt-6 mb-7 flex flex-col gap-2.5">
        <a
          href={groupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants(), wide, 'bg-[#137a3d] text-white hover:bg-[#0f6231]')}
        >
          Join the WhatsApp group
        </a>
        <a href="/api/contact-card" download className={cn(buttonVariants({ variant: 'outline' }), wide)}>
          Save our number
        </a>
        <Button type="button" variant="outline" onClick={share} className={wide}>
          <span aria-live="polite">{shareLabel}</span>
        </Button>
      </div>
      <h3 className="mb-3.5 font-heading text-[1.1875rem] font-semibold text-foreground">What happens next?</h3>
      <Timeline done={2} />
    </div>
  );
}
