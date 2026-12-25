'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { ORGANISATION_KINDS } from '@/lib/organisation-kinds';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

type Current = { name: string; kind: string; area: string; about: string; contactPerson: string; phone: string; email: string | null; website: string | null; showContact: boolean };
type Key = 'name' | 'area' | 'contactPerson' | 'phone' | 'email' | 'website';
const FIELDS: { key: Key; label: string; max: number; hint?: string; type?: string; auto?: string; optional?: boolean }[] = [
  { key: 'name', label: 'Name of the organisation', max: 160, auto: 'organization' },
  { key: 'area', label: 'Area', max: 120, hint: 'For example Musaffah or Al Ain.' },
  { key: 'contactPerson', label: 'Your name', max: 160, auto: 'name', hint: 'Only our team sees this.' },
  { key: 'phone', label: 'Mobile or WhatsApp number', max: 20, type: 'tel', auto: 'tel', hint: 'UAE mobile, for example 050 123 4567.' },
  { key: 'email', label: 'Email (optional)', max: 200, type: 'email', auto: 'email', optional: true },
  { key: 'website', label: 'Website or Facebook page (optional)', max: 500, type: 'url', auto: 'url', optional: true },
];

export function OrganisationForm({ current, approved }: { current: Current | null; approved: boolean }) {
  const router = useRouter();
  const [v, setV] = useState({ name: current?.name ?? '', area: current?.area ?? '', contactPerson: current?.contactPerson ?? '', phone: current?.phone ?? '', email: current?.email ?? '', website: current?.website ?? '' });
  const [kind, setKind] = useState(current?.kind ?? '');
  const [about, setAbout] = useState(current?.about ?? '');
  const [showContact, setShowContact] = useState(current?.showContact ?? false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = trpc.organisations.save.useMutation({
    onSuccess: () => {
      toast.success('Thank you. Our team will check it.');
      window.scrollTo({ top: 0 });
      router.refresh();
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (save.isPending) return;
    const found: Record<string, string> = {};
    for (const f of FIELDS) {
      const x = v[f.key].trim();
      if (!f.optional && x.length < 2) found[f.key] = 'Please fill this in.';
      else if (/[<>]/.test(x)) found[f.key] = 'Please leave out the signs < and >.';
    }
    if (!kind) found.kind = 'Please choose one.';
    if (about.trim().length < 30) found.about = 'Please write at least 30 letters.';
    else if (/[<>]/.test(about)) found.about = 'Please leave out the signs < and >.';
    if (!found.phone && !normalizeUaeWhatsapp(v.phone)) found.phone = 'Enter a UAE mobile number, for example 050 123 4567.';
    if (v.email.trim() && !/^\S+@\S+\.\S{2,}$/.test(v.email.trim())) found.email = 'Check the email address.';
    const site = v.website.trim() && !/^https?:\/\//i.test(v.website.trim()) ? `https://${v.website.trim()}` : v.website.trim();
    if (site && !/^https?:\/\/[^\s<>"]+\.[^\s<>"]+$/i.test(site)) found.website = 'Check the website address.';
    if (!consent) found.consent = 'Please tick this box to continue.';
    setErrors(found);
    const first = ['name', 'kind', 'area', 'about', 'contactPerson', 'phone', 'email', 'website', 'consent'].find((k) => found[k]);
    if (first) return document.getElementById(`org-${first}`)?.focus();
    save.mutate({ ...v, website: site, kind: kind as (typeof ORGANISATION_KINDS)[number], about, showContact, consent: true });
  };
  const err = (k: string) => errors[k] && <p id={`org-${k}-err`} role="alert" className="mt-1.5 text-sm text-error">{errors[k]}</p>;
  const aria = (k: string, hint?: boolean) => ({ id: `org-${k}`, 'aria-invalid': !!errors[k], 'aria-describedby': [errors[k] && `org-${k}-err`, hint && `org-${k}-hint`].filter(Boolean).join(' ') || undefined });
  const label = 'mb-1.5 block text-[15px] font-semibold';
  const hint = 'mt-1.5 text-[13px] text-text-secondary';
  const field = (f: (typeof FIELDS)[number]) => (
    <div key={f.key}>
      <label htmlFor={`org-${f.key}`} className={label}>{f.label}</label>
      <Input {...aria(f.key, !!f.hint)} type={f.type ?? 'text'} autoComplete={f.auto ?? 'off'} maxLength={f.max} value={v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} className="h-12 rounded-[10px] px-3.5 text-base md:text-base" />
      {f.hint && <p id={`org-${f.key}-hint`} className={hint}>{f.hint}</p>}
      {err(f.key)}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-8">
      {field(FIELDS[0])}
      <div>
        <label htmlFor="org-kind" className={label}>Kind of organisation</label>
        <select {...aria('kind')} value={kind} onChange={(e) => setKind(e.target.value)} className="h-12 w-full rounded-[10px] border border-input bg-background px-3 text-base">
          <option value="">Choose</option>
          {ORGANISATION_KINDS.map((k) => <option key={k}>{k}</option>)}
        </select>
        {err('kind')}
      </div>
      {field(FIELDS[1])}
      <div>
        <label htmlFor="org-about" className={label}>About the organisation</label>
        <Textarea {...aria('about', true)} rows={5} maxLength={1500} value={about} onChange={(e) => setAbout(e.target.value)} className="rounded-[10px] text-base md:text-base" />
        <p id="org-about-hint" className={hint}>What do you do, and who can join? English or Malayalam. Everyone can read this.</p>
        {err('about')}
      </div>
      {FIELDS.slice(2).map(field)}
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={showContact} onChange={(e) => setShowContact(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#1f4fd8]" />
        <span>Show the mobile number and email on our public page. Without this tick, only the Abudhabi Malayalees team sees them.</span>
      </label>
      <div>
        <label className="flex items-start gap-3">
          <input {...aria('consent')} type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#1f4fd8]" />
          <span>I may speak for this organisation, and the details are true. I agree to the <Link href="/privacy" target="_blank" className="underline">Privacy Policy</Link>.</span>
        </label>
        {err('consent')}
      </div>
      {save.error && <p role="alert" className="text-sm text-error">{save.error.data?.code === 'CONFLICT' || save.error.data?.code === 'TOO_MANY_REQUESTS' ? save.error.message : 'Could not send. Please check the form and try again.'}</p>}
      <Button type="submit" disabled={save.isPending} className="h-12 bg-[#1f4fd8] px-6 text-base font-semibold text-white hover:bg-[#1a43b8] sm:self-start">{save.isPending ? 'Sending...' : approved ? 'Send new details' : current ? 'Send again' : 'Register'}</Button>
    </form>
  );
}
