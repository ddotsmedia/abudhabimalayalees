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
import { formatKeralaLocation } from '@/lib/llh-options';

type Key = 'fullName' | 'area' | 'town' | 'district' | 'profession';
type Values = Record<Key, string>;
const EMPTY: Values = { fullName: '', area: '', town: '', district: '', profession: '' };
const FIELDS: { key: Key; label: string; max: number; auto?: string }[] = [
  { key: 'fullName', label: 'മുഴുവൻ പേര് (ഇംഗ്ലീഷിൽ)', max: 200, auto: 'name' },
  { key: 'area', label: 'അബുദാബിയിൽ താമസിക്കുന്ന സ്ഥലം', max: 120 },
  { key: 'town', label: 'നാട്ടിലെ സ്ഥലം', max: 70 },
  { key: 'district', label: 'ജില്ല', max: 40 },
  { key: 'profession', label: 'ജോലി / ബിസിനസ് / വീട്ടമ്മ', max: 150 },
];
const ERRORS: Record<string, string> = {
  CONFLICT: 'ഈ വാട്സ്ആപ്പ് നമ്പർ മറ്റൊരാൾ രജിസ്റ്റർ ചെയ്തിട്ടുണ്ട്.',
  FORBIDDEN: 'ഈ രജിസ്ട്രേഷൻ ഇവിടെ തിരുത്താൻ കഴിയില്ല. ദയവായി ഞങ്ങളെ ബന്ധപ്പെടുക.',
  NOT_FOUND: 'മെമ്പർഷിപ്പ് നമ്പറും വാട്സ്ആപ്പ് നമ്പറും ഞങ്ങളുടെ രേഖകളുമായി യോജിക്കുന്നില്ല. രണ്ടും പരിശോധിക്കുക.',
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
          const at = d.keralaLocation.lastIndexOf(',');
          setValues({ fullName: d.fullName, area: d.uaeLocation, town: at < 0 ? '' : d.keralaLocation.slice(0, at).trim(), district: d.keralaLocation.slice(at + 1).trim(), profession: d.profession });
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

  if (!ready) return <p className={cn(PANEL, 'p-8 text-text-secondary')}>ലോഡ് ചെയ്യുന്നു…</p>;
  const known = !!open.data;

  if (save.data) {
    return (
      <div className={cn(PANEL, 'px-[18px] py-[22px] md:p-8')}>
        <h2 ref={doneRef} tabIndex={-1} className="font-heading text-[1.625rem] leading-tight font-semibold text-foreground outline-none">{save.data.changed ? 'മാറ്റങ്ങൾ സേവ് ചെയ്തു' : 'മാറ്റങ്ങളൊന്നുമില്ല'}</h2>
        <p className="mt-2 text-text-secondary">നിങ്ങളുടെ മെമ്പർഷിപ്പ് നമ്പർ മാറിയിട്ടില്ല: <strong data-testid="member-number" className="text-foreground">{formatMemberNo(save.data.memberNo)}</strong></p>
        <Link href="/" className={cn(buttonVariants({ variant: 'outline' }), 'mt-6 min-h-12')}>ഹോം പേജ്</Link>
      </div>
    );
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (save.isPending) return;
    const v = Object.fromEntries(Object.entries(values).map(([k, x]) => [k, x.trim()])) as Values;
    const found: typeof errors = {};
    if (!parseMemberNo(memberNo)) found.memberNo = 'മെമ്പർഷിപ്പ് നമ്പർ നൽകുക. ഉദാഹരണം: ADM-00012.';
    if (!normalizeUaeWhatsapp(whatsapp)) found.whatsapp = WHATSAPP_ERROR;
    for (const { key } of FIELDS) {
      if (/[<>]/.test(v[key])) found[key] = '< > എന്നീ ചിഹ്നങ്ങൾ ഒഴിവാക്കുക.';
      else if (v[key].length === 1 || (known && key !== 'town' && !v[key])) found[key] = 'ഇത് പൂരിപ്പിക്കുക.';
    }
    if (!known && !!v.town !== !!v.district) found[v.town ? 'district' : 'town'] = 'സ്ഥലവും ജില്ലയും ഒരുമിച്ച് എഴുതുക.';
    if (!known && !Object.values(v).some(Boolean)) found.form = 'മാറ്റേണ്ട വിവരം എഴുതുക.';
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(first)?.focus();
    save.mutate(
      {
        token: token.current,
        proof: known ? undefined : { membershipNumber: memberNo, whatsappNumber: whatsapp },
        changes: { fullName: v.fullName || undefined, uaeLocation: v.area || undefined, keralaLocation: v.district ? formatKeralaLocation(v.town, v.district) : undefined, profession: v.profession || undefined, whatsappNumber: known ? whatsapp : undefined },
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
      <p className="text-[15px] text-text-secondary">മെമ്പർഷിപ്പ് നമ്പർ മറന്നോ? <Link href="/find-my-number" className="font-semibold text-[#0b4da2] underline">നമ്പർ കണ്ടെത്തുക</Link></p>
      {open.data?.rejection && <p data-testid="rejection-note" className="rounded-[10px] bg-[#fdecec] px-4 py-3 text-[15px] text-[#7a1616]"><strong>രജിസ്ട്രേഷൻ അംഗീകരിച്ചില്ല.</strong> {open.data.rejection}</p>}
      <div>
        <Label htmlFor="memberNo" className={FIELD_LABEL}>മെമ്പർഷിപ്പ് നമ്പർ</Label>
        <Input id="memberNo" autoComplete="off" maxLength={20} readOnly={known} value={memberNo} placeholder="ADM-00012" onChange={(e) => setMemberNo(e.target.value)} aria-invalid={!!errors.memberNo} aria-describedby={errors.memberNo ? 'memberNo-err' : undefined} className={cn(FIELD, known && 'bg-muted')} />
        <FieldError id="memberNo-err">{errors.memberNo}</FieldError>
      </div>
      <WhatsappField value={whatsapp} onChange={setWhatsapp} error={errors.whatsapp} hint={known ? 'നമ്പർ മാറിയെങ്കിൽ പുതിയത് എഴുതുക.' : 'രജിസ്റ്റർ ചെയ്തപ്പോൾ നൽകിയ അതേ നമ്പർ. ഈ നമ്പർ മാറ്റണമെങ്കിൽ ഞങ്ങളെ ബന്ധപ്പെടുക.'} />
      {!known && <p className="rounded-[10px] bg-[#eaf2fd] px-4 py-3 text-[15px] font-medium text-[#0a3a7c]">മാറ്റേണ്ട വിവരങ്ങൾ മാത്രം താഴെ എഴുതുക. ബാക്കിയുള്ളവ ഒഴിച്ചിടുക.</p>}
      {FIELDS.map((f) => (
        <div key={f.key}>
          <Label htmlFor={f.key} className={FIELD_LABEL}>{f.label}</Label>
          <Input id={f.key} autoComplete={f.auto ?? 'off'} maxLength={f.max} value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} aria-invalid={!!errors[f.key]} aria-describedby={errors[f.key] ? `${f.key}-err` : undefined} className={FIELD} />
          <FieldError id={`${f.key}-err`}>{errors[f.key]}</FieldError>
        </div>
      ))}
      <p className="text-[13px] text-text-secondary">പേരോ വാട്സ്ആപ്പ് നമ്പറോ മാറ്റിയാൽ അഡ്മിൻ ടീം വീണ്ടും പരിശോധിക്കും.</p>
      {(errors.form || save.error) && <p role="alert" className="text-sm text-error">{errors.form ?? ERRORS[code] ?? serverError(code)}</p>}
      <Button type="submit" disabled={save.isPending} className={cn(PRIMARY, 'sm:self-start')}>{save.isPending ? 'സേവ് ചെയ്യുന്നു…' : 'മാറ്റങ്ങൾ സേവ് ചെയ്യുക'}</Button>
    </form>
  );
}
