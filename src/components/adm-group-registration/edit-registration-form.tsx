'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import { FIELD, FIELD_LABEL, FieldError, PANEL, PRIMARY, WHATSAPP_ERROR, WhatsappField, serverError } from '@/components/registration/fields';
import { formatWhatsappInput, normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { formatMemberNo, parseMemberNo, recallMember, rememberMember } from '@/lib/member-number';
import { HOME_MAX, formatHome, homePlace } from '@/lib/home';

type Key = 'fullName' | 'area' | 'country' | 'state' | 'place' | 'profession';
type Values = Record<Key, string>;
const EMPTY: Values = { fullName: '', area: '', country: '', state: '', place: '', profession: '' };
const FIELDS: { key: Key; label: string; max: number; auto?: string }[] = [
  { key: 'fullName', label: 'Full name', max: 200, auto: 'name' },
  { key: 'area', label: 'Area where you live in Abu Dhabi', max: 120 },
  { key: 'country', label: 'Home country', max: HOME_MAX.country },
  { key: 'state', label: 'Home state', max: HOME_MAX.state },
  { key: 'place', label: 'Home town or village', max: HOME_MAX.place },
  { key: 'profession', label: 'Job / business / housewife', max: 150 },
];
const HOME_KEYS = ['country', 'state', 'place'] as const;
const ERRORS: Record<string, string> = {
  CONFLICT: 'Another person has already registered this WhatsApp number.',
  FORBIDDEN: 'This registration cannot be changed here. Please contact us.',
  NOT_FOUND: 'This membership number and WhatsApp number do not match our records. Please check both.',
};

/**
 * Correct a registration. On the phone or computer that registered, or when signed in, the saved details are shown and all can be changed.
 * Anywhere else the membership number and WhatsApp number are asked for, and the saved details are never shown.
 */
export function EditRegistrationForm() {
  const open = trpc.admGroupRegistrations.openForEdit.useMutation();
  const save = trpc.admGroupRegistrations.edit.useMutation();
  const utils = trpc.useUtils();
  const [values, setValues] = useState<Values>(EMPTY);
  const [memberNo, setMemberNo] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Key | 'memberNo' | 'whatsapp' | 'form', string>>>({});
  const [ready, setReady] = useState(false);
  const token = useRef<string | undefined>(undefined);
  const saved = useRef({ country: '', state: '', place: '' });
  const started = useRef(false);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const known = recallMember();
    token.current = known?.editToken;
    open.mutate({ token: token.current }, {
      onSuccess: (d) => {
        if (d) {
          const country = d.homeCountry ?? '';
          const state = d.homeState ?? '';
          // Registrations from before country and state were asked show the saved text as the place.
          const place = homePlace(d.keralaLocation, state, country).slice(0, HOME_MAX.place);
          saved.current = { country, state, place };
          setValues({ fullName: d.fullName, area: d.uaeLocation, country, state, place, profession: d.profession });
          setMemberNo(formatMemberNo(d.memberNo));
          setWhatsapp(formatWhatsappInput(d.whatsappNumber));
        } else if (known) {
          setMemberNo(formatMemberNo(known.memberNo));
          setWhatsapp(formatWhatsappInput(known.whatsappNumber));
        }
      },
      onSettled: () => setReady(true),
    });
  }, [open]);
  useEffect(() => { if (save.isSuccess) doneRef.current?.focus(); }, [save.isSuccess]);

  if (!ready) return <p className={cn(PANEL, 'p-8 text-text-secondary')}>Loading…</p>;
  const known = !!open.data;

  if (save.data) {
    return (
      <div className={cn(PANEL, 'px-[18px] py-[22px] md:p-8')}>
        <h2 ref={doneRef} tabIndex={-1} className="font-heading text-[1.625rem] leading-tight font-semibold text-foreground outline-none">{save.data.waiting ? 'Sent for approval' : save.data.changed ? 'Changes saved' : 'Nothing was changed'}</h2>
        {save.data.waiting && <p className="mt-2 text-text-secondary">Our team will check with you on WhatsApp before saving the changes.</p>}
        <p className="mt-2 text-text-secondary">Your membership number is the same: <strong data-testid="member-number" className="text-foreground">{formatMemberNo(save.data.memberNo)}</strong></p>
        <Link href="/" className={cn(buttonVariants({ variant: 'outline' }), 'mt-6 min-h-12')}>Home page</Link>
      </div>
    );
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (save.isPending) return;
    const v = Object.fromEntries(Object.entries(values).map(([k, x]) => [k, x.trim()])) as Values;
    const found: typeof errors = {};
    if (!parseMemberNo(memberNo)) found.memberNo = 'Enter your membership number. Example: ADM-00012.';
    if (!normalizeUaeWhatsapp(whatsapp)) found.whatsapp = WHATSAPP_ERROR;
    for (const { key } of FIELDS) {
      if (/[<>]/.test(v[key])) found[key] = 'Please remove the < and > signs.';
      else if (v[key].length === 1 || (known && !HOME_KEYS.some((k) => k === key) && !v[key])) found[key] = 'Please fill this in.';
    }
    // Country, state and place go together: touching one asks for all three.
    const homeChanged = HOME_KEYS.some((k) => v[k] !== saved.current[k]);
    if (homeChanged) for (const k of HOME_KEYS) if (!v[k]) found[k] = 'Enter your home country, state and place.';
    if (!known && !Object.values(v).some(Boolean)) found.form = 'Write what you want to change.';
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(first)?.focus();
    save.mutate(
      {
        token: token.current,
        proof: known ? undefined : { membershipNumber: memberNo, whatsappNumber: whatsapp },
        changes: { fullName: v.fullName || undefined, uaeLocation: v.area || undefined, ...(homeChanged ? { keralaLocation: formatHome(v), homeCountry: v.country, homeState: v.state } : {}), profession: v.profession || undefined, whatsappNumber: known ? whatsapp : undefined },
      },
      {
        onSuccess: (r) => {
          if (known) rememberMember(r.memberNo, whatsapp, token.current);
          void utils.admGroupRegistrations.mine.invalidate();
        },
      }
    );
  };
  const code = save.error?.data?.code ?? '';

  return (
    <form onSubmit={onSubmit} noValidate className={cn(PANEL, 'flex flex-col gap-5 px-[18px] py-[22px] md:p-8')}>
      <p className="text-[15px] text-text-secondary">Forgot your membership number? <Link href="/find-my-number" className="font-semibold text-[#0b4da2] underline">Find my number</Link></p>
      {open.data?.rejection && <p data-testid="rejection-note" className="rounded-[10px] bg-[#fdecec] px-4 py-3 text-[15px] text-[#7a1616]"><strong>Registration not approved.</strong> {open.data.rejection}</p>}
      <div>
        <Label htmlFor="memberNo" className={FIELD_LABEL}>Membership number</Label>
        <Input id="memberNo" autoComplete="off" maxLength={20} readOnly={known} value={memberNo} placeholder="ADM-00012" onChange={(e) => setMemberNo(e.target.value)} aria-invalid={!!errors.memberNo} aria-describedby={errors.memberNo ? 'memberNo-err' : undefined} className={cn(FIELD, known && 'bg-muted')} />
        <FieldError id="memberNo-err">{errors.memberNo}</FieldError>
      </div>
      <WhatsappField value={whatsapp} onChange={setWhatsapp} error={errors.whatsapp} hint={known ? 'Write the new number if it has changed.' : 'The number you registered with. Contact us to change it.'} />
      {!known && <p className="rounded-[10px] bg-[#eaf2fd] px-4 py-3 text-[15px] font-medium text-[#0a3a7c]">Write below only what you want to change. Leave the rest empty.</p>}
      {FIELDS.map((f) => (
        <div key={f.key}>
          <Label htmlFor={f.key} className={FIELD_LABEL}>{f.label}</Label>
          <Input id={f.key} autoComplete={f.auto ?? 'off'} maxLength={f.max} value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} aria-invalid={!!errors[f.key]} aria-describedby={errors[f.key] ? `${f.key}-err` : undefined} className={FIELD} />
          <FieldError id={`${f.key}-err`}>{errors[f.key]}</FieldError>
        </div>
      ))}
      <p className="text-[13px] text-text-secondary">If you change your name, WhatsApp number, home country or state, the admin team will check again.</p>
      {(errors.form || save.error) && <p role="alert" className="text-sm text-error">{errors.form ?? ERRORS[code] ?? serverError(code)}</p>}
      <Button type="submit" disabled={save.isPending} className={cn(PRIMARY, 'sm:self-start')}>{save.isPending ? 'Saving…' : 'Save changes'}</Button>
    </form>
  );
}
