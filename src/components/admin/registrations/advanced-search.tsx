'use client';

import { useState, type FormEvent } from 'react';
import type { inferRouterInputs } from '@trpc/server';
import { Search } from 'lucide-react';
import type { AppRouter } from '@/server/trpc/root';
import { AREA_NAMES, DISTRICT_NAMES } from '@/lib/registration-tally';
import { formatMemberNo, parseMemberNo } from '@/lib/member-number';
import { showDate } from '@/lib/show-date';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LABEL, TABS, type Kind } from './shared';

type Filters = inferRouterInputs<AppRouter>['registrationsAdmin']['list'];
export type Advanced = Pick<Filters, 'name' | 'phone' | 'memberFrom' | 'memberTo' | 'area' | 'district' | 'place' | 'profession' | 'other' | 'account' | 'from' | 'to'>;

export const CHIP_LABEL: Record<keyof Advanced, string> = { name: 'Name', phone: 'WhatsApp', memberFrom: 'From number', memberTo: 'To number', area: 'UAE area', district: 'District', place: 'Place', profession: 'Job', other: 'Status', account: 'Website account', from: 'From', to: 'Until' };
export function chipText(k: keyof Advanced, a: Advanced): string {
  if (k === 'memberFrom' || k === 'memberTo') return formatMemberNo(a[k] ?? 0);
  if (k === 'from' || k === 'to') return showDate(new Date(`${a[k]}T08:00:00Z`));
  if (k === 'account') return a.account ? 'yes' : 'no';
  if (k === 'other') return a.other === 'none' ? 'none' : LABEL[a.other!];
  return String(a[k]);
}

const BOX = 'h-11 w-full rounded-lg border border-border bg-card px-3 text-base';
const ROW = 'flex flex-col gap-1.5 text-sm font-medium text-foreground';

/** Everything that is filled in must fit. Works on all four lists: their numbers show where the people are. */
export function AdvancedSearch({ kind, value, onSearch }: { kind: Kind; value: Advanced; onSearch: (v: Advanced) => void }) {
  const no = (n?: number) => (n ? formatMemberNo(n) : '');
  const [v, setV] = useState({ name: value.name ?? '', phone: value.phone ?? '', memberFrom: no(value.memberFrom), memberTo: no(value.memberTo), area: value.area ?? '', district: value.district ?? '', place: value.place ?? '', profession: value.profession ?? '', other: value.other ?? '', account: value.account === undefined ? '' : value.account ? 'yes' : 'no', from: value.from ?? '', to: value.to ?? '' });
  const [error, setError] = useState('');
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const from = v.memberFrom.trim() ? parseMemberNo(v.memberFrom) : undefined;
    const to = v.memberTo.trim() ? parseMemberNo(v.memberTo) : undefined;
    if (from === null || to === null) return setError('Write the membership number like ADM-00167 or 167.');
    if (v.phone.trim() && !/\d/.test(v.phone)) return setError('Write some digits of the WhatsApp number.');
    if ((from && to && from > to) || (v.from && v.to && v.from > v.to)) return setError('The first number or date must come before the second.');
    setError('');
    const all = { name: v.name.trim(), phone: v.phone.trim(), memberFrom: from, memberTo: to, area: v.area, district: v.district, place: v.place.trim(), profession: v.profession.trim(), other: v.other, account: v.account ? v.account === 'yes' : undefined, from: v.from, to: v.to };
    onSearch(Object.fromEntries(Object.entries(all).filter(([, x]) => x !== '' && x !== undefined)) as Advanced);
  };
  const pick = (k: 'area' | 'district' | 'other' | 'account', any: string, options: [string, string][]) => (
    <select value={v[k]} onChange={set(k)} className={BOX}><option value="">{any}</option>{options.map(([x, label]) => <option key={x} value={x}>{label}</option>)}</select>
  );
  return (
    <form id="advanced-search" onSubmit={submit} noValidate className="mt-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className={ROW}>Name<Input maxLength={100} value={v.name} onChange={set('name')} className={BOX} /></label>
        <label className={ROW}>WhatsApp number, or a part of it<Input type="tel" maxLength={30} value={v.phone} onChange={set('phone')} className={BOX} /></label>
        <label className={ROW}>Membership number from<Input maxLength={12} placeholder="ADM-00001" value={v.memberFrom} onChange={set('memberFrom')} className={BOX} /></label>
        <label className={ROW}>Membership number to<Input maxLength={12} placeholder="ADM-00500" value={v.memberTo} onChange={set('memberTo')} className={BOX} /></label>
        <label className={ROW}>Area in the UAE{pick('area', 'Any area', AREA_NAMES.map((x) => [x, x]))}</label>
        <label className={ROW}>District in Kerala{pick('district', 'Any district', DISTRICT_NAMES.map((x) => [x, x]))}</label>
        <label className={ROW}>Place or town<Input maxLength={100} value={v.place} onChange={set('place')} className={BOX} /></label>
        <label className={ROW}>Job<Input maxLength={100} value={v.profession} onChange={set('profession')} className={BOX} /></label>
        <label className={ROW}>{kind === 'group' ? 'LLH card' : 'Group membership'}{pick('other', 'Any', [['none', kind === 'group' ? 'Has not applied' : 'No member number'], ...TABS.map((t): [string, string] => [t.key, t.label])])}</label>
        <label className={ROW}>Website account{pick('account', 'Any', [['yes', 'Has an account'], ['no', 'No account']])}</label>
        <label className={ROW}>Registered from<Input type="date" value={v.from} onChange={set('from')} className={BOX} /></label>
        <label className={ROW}>Registered until<Input type="date" value={v.to} onChange={set('to')} className={BOX} /></label>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" className="min-h-11 px-6"><Search className="size-4" /> Search</Button>
        <Button type="button" variant="outline" className="min-h-11" onClick={() => { setError(''); setV({ name: '', phone: '', memberFrom: '', memberTo: '', area: '', district: '', place: '', profession: '', other: '', account: '', from: '', to: '' }); onSearch({}); }}>Clear</Button>
      </div>
    </form>
  );
}
