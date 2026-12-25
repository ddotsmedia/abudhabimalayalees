'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CircleCheck } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';

const EMPTY = { companyName: '', businessType: '', area: '', contactPerson: '', phone: '', email: '', website: '', offer: '', details: '' };
type Key = keyof typeof EMPTY;
const FIELDS: { key: Key; label: string; max: number; hint?: string; type?: string; auto?: string; optional?: boolean }[] = [
  { key: 'companyName', label: 'Company name', max: 160, auto: 'organization' },
  { key: 'businessType', label: 'Type of business', max: 120, hint: 'For example restaurant, clinic, supermarket.' },
  { key: 'area', label: 'Area', max: 120, hint: 'For example Musaffah. Write all areas if you have branches.' },
  { key: 'contactPerson', label: 'Your name', max: 160, auto: 'name' },
  { key: 'phone', label: 'Mobile or WhatsApp number', max: 20, type: 'tel', auto: 'tel', hint: 'UAE mobile, for example 050 123 4567. We call you on this number. It is shown with your offer, unless you tell us not to.' },
  { key: 'email', label: 'Email (optional)', max: 200, type: 'email', auto: 'email', optional: true },
  { key: 'website', label: 'Website (optional)', max: 500, type: 'url', auto: 'url', optional: true, hint: 'Starting with https://' },
  { key: 'offer', label: 'Your discount', max: 200, hint: 'For example "10% off all meals".' },
];
const PROGRAMS = [['members', 'All members'], ['card', 'Privilege card holders'], ['both', 'Both']] as const;

export function PartnerForm() {
  const send = trpc.partners.request.useMutation();
  const [v, setV] = useState(EMPTY);
  const [program, setProgram] = useState<(typeof PROGRAMS)[number][0]>('both');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Key | 'consent', string>>>({});
  const done = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (send.isSuccess) done.current?.focus(); }, [send.isSuccess]);

  if (send.isSuccess) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <CircleCheck className="size-10 text-[#0b6b3a]" aria-hidden="true" />
        <h3 ref={done} tabIndex={-1} className="font-heading text-2xl font-semibold outline-none">Thank you. We have your request.</h3>
        <p className="text-text-secondary">Our team will call you on {v.phone}. Your offer goes online only after we have agreed it with you.</p>
        <Link href="/offers" className="font-semibold text-[#1f4fd8] underline">See the current offers</Link>
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (send.isPending) return;
    const found: typeof errors = {};
    for (const f of FIELDS) {
      const x = v[f.key].trim();
      if (!f.optional && x.length < (f.key === 'offer' ? 3 : 2)) found[f.key] = 'Please fill this in.';
      else if (/[<>]/.test(x)) found[f.key] = 'Please leave out the signs < and >.';
    }
    if (/[<>]/.test(v.details)) found.details = 'Please leave out the signs < and >.';
    if (!found.phone && !normalizeUaeWhatsapp(v.phone)) found.phone = 'Enter a UAE mobile number, for example 050 123 4567.';
    if (v.email.trim() && !/^\S+@\S+\.\S{2,}$/.test(v.email.trim())) found.email = 'Check the email address.';
    const site = v.website.trim() && !/^https?:\/\//i.test(v.website.trim()) ? `https://${v.website.trim()}` : v.website.trim();
    if (site && !/^https?:\/\/[^\s<>"]+\.[^\s<>"]+$/i.test(site)) found.website = 'Check the website address.';
    if (!consent) found.consent = 'Please tick this box to continue.';
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(`partner-${first}`)?.focus();
    send.mutate({ ...v, website: site, program, consent: true });
  };
  const err = (key: Key | 'consent') => errors[key] && <p id={`partner-${key}-err`} role="alert" className="mt-1.5 text-sm text-error">{errors[key]}</p>;
  const aria = (key: Key, hint?: boolean) => ({ id: `partner-${key}`, 'aria-invalid': !!errors[key], 'aria-describedby': [errors[key] && `partner-${key}-err`, hint && `partner-${key}-hint`].filter(Boolean).join(' ') || undefined, value: v[key] });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <fieldset>
        <legend className="mb-2 text-[15px] font-semibold">Who gets the discount?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {PROGRAMS.map(([key, label]) => (
            <label key={key} className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-4 font-medium ${program === key ? 'border-[#1f4fd8] bg-[#e6eeff]' : 'border-border'}`}>
              <input type="radio" name="partner-program" value={key} checked={program === key} onChange={() => setProgram(key)} className="size-4 accent-[#1f4fd8]" /> {label}
            </label>
          ))}
        </div>
      </fieldset>
      {FIELDS.map((f) => (
        <div key={f.key}>
          <label htmlFor={`partner-${f.key}`} className="mb-1.5 block text-[15px] font-semibold">{f.label}</label>
          <Input {...aria(f.key, !!f.hint)} type={f.type ?? 'text'} autoComplete={f.auto ?? 'off'} maxLength={f.max} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} className="h-12 rounded-[10px] px-3.5 text-base md:text-base" />
          {f.hint && <p id={`partner-${f.key}-hint`} className="mt-1.5 text-[13px] text-text-secondary">{f.hint}</p>}
          {err(f.key)}
        </div>
      ))}
      <div>
        <label htmlFor="partner-details" className="mb-1.5 block text-[15px] font-semibold">Conditions (optional)</label>
        <Textarea {...aria('details')} rows={3} maxLength={900} onChange={(e) => setV({ ...v, details: e.target.value })} className="rounded-[10px] text-base md:text-base" />
        {err('details')}
      </div>
      <div>
        <label className="flex items-start gap-3">
          <input id="partner-consent" type="checkbox" checked={consent} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'partner-consent-err' : undefined} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#1f4fd8]" />
          <span>I may speak for this company. I agree to the <Link href="/privacy" target="_blank" className="underline">Privacy Policy</Link>, and you may contact me about this offer.</span>
        </label>
        {err('consent')}
      </div>
      {send.error && <p role="alert" className="text-sm text-error">{send.error.data?.code === 'TOO_MANY_REQUESTS' ? send.error.message : 'Could not send. Please check the form and try again.'}</p>}
      <Button type="submit" disabled={send.isPending} className="h-12 bg-[#1f4fd8] px-6 text-base font-semibold text-white hover:bg-[#1a43b8] sm:self-start">{send.isPending ? 'Sending...' : 'Send request'}</Button>
    </form>
  );
}
