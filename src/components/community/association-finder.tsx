'use client';

import { useState } from 'react';
import { BookUser, CalendarHeart, Globe, GraduationCap, HandHeart, Library, Mail, MapPin, Navigation, Palette, Phone, Search, Share2, Trophy, Users, type LucideIcon } from 'lucide-react';
import { ASSOCIATIONS, INTERESTS, type Association, type Interest } from '@/lib/associations';

const ICONS: Record<Interest, LucideIcon> = { arts: Palette, library: Library, sports: Trophy, children: Users, festivals: CalendarHeart, learning: GraduationCap, women: HandHeart };
const GROUPS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'kerala', label: 'Kerala', test: (a: Association) => !!a.kerala },
  { key: 'indian', label: 'All India', test: (a: Association) => !a.kerala },
  { key: 'abudhabi', label: 'Abu Dhabi', test: (a: Association) => a.city === 'Abu Dhabi' },
  { key: 'alain', label: 'Al Ain', test: (a: Association) => a.city === 'Al Ain' },
] as const;
const tel = (p: string) => `+971${p.replace(/\D/g, '').slice(1)}`;
const BTN = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold';
const LIGHT = `${BTN} border border-border bg-card text-foreground hover:border-[#1f4fd8] hover:text-[#1f4fd8]`;

/** Adds the association to the phone's contacts. */
function saveContact(a: Association) {
  const card = ['BEGIN:VCARD', 'VERSION:3.0', `N:;${a.name.replace(/,/g, '\\,')};;;`, `FN:${a.name.replace(/,/g, '\\,')}`, ...a.phones.map((p) => `TEL;TYPE=WORK:${tel(p)}`), `EMAIL:${a.email}`, ...(a.website ? [`URL:${a.website}`] : []), 'END:VCARD'].join('\r\n');
  const url = URL.createObjectURL(new Blob([card], { type: 'text/vcard' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: `${a.id}.vcf` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function Card({ a }: { a: Association }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const text = `${a.name}\n${a.phones.map(tel).join(', ')}`;
    const url = `${location.origin}/associations#${a.id}`;
    // Rejects when the person closes the share sheet; nothing to report.
    if (navigator.share) return void navigator.share({ title: a.name, text, url }).catch(() => undefined);
    await navigator.clipboard.writeText(`${text}\n${url}`).then(() => setCopied(true), () => undefined);
  };
  return (
    <article id={a.id} data-testid="association" className="flex scroll-mt-6 flex-col overflow-hidden rounded-3xl border border-border bg-card">
      <div className="relative overflow-hidden px-5 pt-6 pb-5 text-white sm:px-6" style={{ background: `linear-gradient(135deg, ${a.colors[0]}, ${a.colors[1]})` }}>
        <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -top-10 -right-10 size-52 opacity-15">
          {[30, 52, 74, 96].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeWidth="7" strokeDasharray={r % 4 ? undefined : '14 10'} />)}
        </svg>
        <div className="relative flex items-center gap-4">
          <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-lg font-extrabold tracking-wide">{a.short}</span>
          <div className="min-w-0">
            <h3 className="font-heading text-xl leading-snug font-bold">{a.name}</h3>
            <p lang="ml" className="mt-0.5 text-[15px] text-white/90">{a.malayalam}</p>
          </div>
        </div>
        <div className="relative mt-4 flex flex-wrap gap-2 text-[13px] font-medium">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-3 py-1"><MapPin className="size-3.5" aria-hidden="true" /> {a.area ? `${a.area}, ` : ''}{a.city}</span>
          {a.since && <span className="rounded-full bg-black/25 px-3 py-1">Since {a.since}</span>}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
        <p className="text-foreground">{a.about}</p>
        <ul className="flex flex-col gap-1.5 text-[15px] text-text-secondary">
          {a.known.map((k) => <li key={k} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full" style={{ background: a.colors[0] }} />{k}</li>)}
        </ul>
        <ul aria-label="Activities" className="flex flex-wrap gap-1.5">
          {a.interests.map((i) => { const Icon = ICONS[i]; return <li key={i} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground"><Icon className="size-3.5" aria-hidden="true" /> {INTERESTS[i]}</li>; })}
        </ul>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <div className="grid gap-2 sm:grid-cols-2">
            {a.phones.map((p) => <a key={p} href={`tel:${tel(p)}`} className={`${BTN} text-white ${a.phones.length === 1 ? 'sm:col-span-2' : ''}`} style={{ background: a.colors[0] }}><Phone className="size-4" aria-hidden="true" /> {p}</a>)}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {a.website && <a href={a.website} target="_blank" rel="noopener noreferrer" className={LIGHT}><Globe className="size-4" aria-hidden="true" /> Website</a>}
            <a href={`mailto:${a.email}`} className={LIGHT}><Mail className="size-4" aria-hidden="true" /> Email</a>
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.map)}`} target="_blank" rel="noopener noreferrer" className={LIGHT}><Navigation className="size-4" aria-hidden="true" /> Map</a>
            <button type="button" onClick={() => saveContact(a)} className={LIGHT}><BookUser className="size-4" aria-hidden="true" /> Save contact</button>
            <button type="button" onClick={share} className={LIGHT}><Share2 className="size-4" aria-hidden="true" /> <span aria-live="polite">{copied ? 'Copied' : 'Share'}</span></button>
            {a.social?.map((s) => <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className={LIGHT}>{s.label}</a>)}
          </div>
        </div>
        <p className="text-xs text-text-secondary">About this association: {a.sources.map((s, i) => <span key={s.href}>{i > 0 && ', '}<a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-1 underline">{s.label}</a></span>)}</p>
      </div>
    </article>
  );
}

export function AssociationFinder() {
  const [text, setText] = useState('');
  const [group, setGroup] = useState<(typeof GROUPS)[number]['key']>('all');
  const [interest, setInterest] = useState<Interest | null>(null);
  const q = text.trim().toLowerCase();
  const inGroup = GROUPS.find((g) => g.key === group)!.test;
  const shown = ASSOCIATIONS.filter((a) => inGroup(a) && (!interest || a.interests.includes(interest)) && (!q || [a.name, a.short, a.malayalam, a.area, a.city, a.about, ...a.known, ...a.interests.map((i) => INTERESTS[i])].join(' ').toLowerCase().includes(q)));
  const clear = () => { setText(''); setGroup('all'); setInterest(null); };
  return (
    <section aria-label="Find an association">
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
        <label htmlFor="association-search" className="block font-heading text-xl font-semibold">What are you looking for?</label>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input id="association-search" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Name, place or activity" className="h-13 w-full rounded-xl border border-border bg-background pr-4 pl-12 text-base" />
        </div>
        <div role="group" aria-label="Activity" className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(INTERESTS) as Interest[]).map((i) => {
            const Icon = ICONS[i];
            return <button key={i} type="button" aria-pressed={interest === i} onClick={() => setInterest(interest === i ? null : i)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium ${interest === i ? 'border-[#1f4fd8] bg-[#e6eeff] text-[#1f4fd8]' : 'border-border text-foreground hover:border-[#1f4fd8]'}`}><Icon className="size-4" aria-hidden="true" /> {INTERESTS[i]}</button>;
          })}
        </div>
        <div role="group" aria-label="Kind and city" className="mt-4 flex gap-1 overflow-x-auto border-t border-border pt-4">
          {GROUPS.map((g) => <button key={g.key} type="button" aria-pressed={group === g.key} onClick={() => setGroup(g.key)} className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-semibold ${group === g.key ? 'bg-[#04042b] text-white' : 'text-text-secondary hover:text-foreground'}`}>{g.label}</button>)}
        </div>
      </div>
      <p aria-live="polite" className="mt-6 mb-3 text-sm text-text-secondary">{shown.length === 1 ? '1 association' : `${shown.length} associations`}</p>
      {shown.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card py-12 text-center">
          <p className="text-text-secondary">Nothing matches.</p>
          <button type="button" onClick={clear} className="mt-3 min-h-11 font-semibold text-[#1f4fd8] underline">Show all</button>
        </div>
      ) : (
        <div className="grid items-stretch gap-5 md:grid-cols-2">{shown.map((a) => <Card key={a.id} a={a} />)}</div>
      )}
    </section>
  );
}
