'use client';

import { useState, type ReactNode } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { CircleAlert, CircleCheck, MessageCircle } from 'lucide-react';
import type { AppRouter } from '@/server/trpc/root';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type Kind = 'group' | 'llh';
export type Status = 'pending' | 'contacted' | 'completed' | 'rejected';
export type Person = inferRouterOutputs<AppRouter>['registrationsAdmin']['queue'][number];

export const TABS: { key: Status; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'completed', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];
export const LABEL = Object.fromEntries(TABS.map((t) => [t.key, t.label])) as Record<Status, string>;
export const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dubai' });
export const REASONS = ['Duplicate', 'Wrong number', 'Wrong or incomplete name', 'Not genuine'];
const ISSUES: Record<Person['issues'][number], string> = {
  sameName: 'Same name twice',
  samePhone: 'Same WhatsApp twice',
  name: 'Check the name',
  phone: 'Not a UAE mobile number',
  member: 'Membership was rejected',
};
/** Screen-filling on a phone, a panel in the middle on a computer. */
export const PANEL = 'flex max-h-[92dvh] w-[calc(100vw-1rem)] flex-col overflow-y-auto rounded-2xl bg-card p-4 shadow-xl sm:p-6';

export function CheckBadges({ r }: { r: Person }) {
  if (r.status === 'rejected') return null;
  if (r.issues.length === 0) {
    return r.status === 'completed' ? null : (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#e3f5ea] px-2 py-0.5 text-xs font-medium text-[#0b6b3a]"><CircleCheck className="size-3.5" aria-hidden="true" /> Looks right</span>
    );
  }
  return r.issues.map((i) => (
    <span key={i} className="inline-flex items-center gap-1 rounded-full bg-[#fff0dc] px-2 py-0.5 text-xs font-medium text-[#8a4b00]"><CircleAlert className="size-3.5" aria-hidden="true" /> {ISSUES[i]}</span>
  ));
}

/** +971525696306 -> "+971 52 569 6306", in strong green so it stands out. Copying it still gives a number that works. */
export function PhoneNumber({ value }: { value: string }) {
  return <span data-testid="phone" className="text-base font-bold tracking-wide whitespace-nowrap text-[#0b6b3a] tabular-nums">{value.replace(/^(\+971)(5\d)(\d{3})(\d{4})$/, '$1 $2 $3 $4')}</span>;
}

export function whatsappText(kind: Kind, r: Person) {
  let text = `നമസ്കാരം ${r.fullName}, അബുദാബി മലയാളീസിൽ നിന്നാണ്.`;
  if (r.status === 'completed' && kind === 'llh') text += ' നിങ്ങളുടെ LLH പ്രിവിലേജ് കാർഡ് അപേക്ഷ അംഗീകരിച്ചു.';
  if (r.status === 'completed' && kind === 'group' && r.memberNo) text += ` നിങ്ങളുടെ രജിസ്ട്രേഷൻ അംഗീകരിച്ചു. മെമ്പർഷിപ്പ് നമ്പർ: ${formatMemberNo(r.memberNo)}`;
  return text;
}

/** Opens WhatsApp with a message ready. Nothing is sent until the admin presses send there. For approved people it is remembered. */
export function WhatsAppLink({ kind, r, big, onOpened }: { kind: Kind; r: Person; big?: boolean; onOpened?: () => void }) {
  const utils = trpc.useUtils();
  const log = trpc.registrationsAdmin.log.useMutation({ onSuccess: () => { void utils.registrationsAdmin.list.invalidate(); void utils.registrationsAdmin.toMessage.invalidate(); } });
  return (
    <a
      href={`https://wa.me/${r.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(whatsappText(kind, r))}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${r.fullName}`}
      onClick={() => { if (r.status === 'completed') log.mutate({ kind, id: r.id, action: 'message' }); onOpened?.(); }}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium ${big ? 'bg-[#0b6b3a] text-white' : 'border border-border text-[#0b6b3a]'}`}
    >
      <MessageCircle className="size-4" aria-hidden="true" /> {big ? 'Open WhatsApp' : 'WhatsApp'}
    </a>
  );
}

/** Why is this person rejected? One tap. Only admins ever see the answer. */
export function RejectReasons({ busy, onPick, onCancel, numbered }: { busy?: boolean; onPick: (reason?: string) => void; onCancel: () => void; numbered?: boolean }) {
  const [other, setOther] = useState('');
  return (
    <div role="group" aria-label="Reason for rejecting" className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">Why? Only admins can see this.</p>
      <div className="flex flex-wrap gap-2">
        {REASONS.map((x, i) => <Button key={x} variant="outline" className="min-h-11" disabled={busy} onClick={() => onPick(x)}>{numbered ? `${i + 1}. ` : ''}{x}</Button>)}
        <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => onPick()}>{numbered ? '5. ' : ''}No reason</Button>
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (other.trim()) onPick(other.trim()); }}>
        <Input aria-label="Another reason" placeholder="Another reason..." maxLength={200} value={other} onChange={(e) => setOther(e.target.value)} className="h-11 rounded-lg" />
        <Button type="submit" variant="destructive" className="min-h-11" disabled={busy || !other.trim()}>Reject</Button>
      </form>
      <Button variant="ghost" className="min-h-11 self-start" onClick={onCancel}>Cancel</Button>
    </div>
  );
}

export function Facts({ kind, r }: { kind: Kind; r: Person }) {
  const rows: [string, ReactNode][] = [
    ['WhatsApp', <PhoneNumber key="p" value={r.whatsappNumber} />],
    ['Lives in', r.uaeLocation],
    ['Kerala', r.keralaLocation],
    ['Job', r.profession ?? '–'],
    ['Registered', when.format(new Date(r.at))],
    [kind === 'group' ? 'LLH card' : 'Membership', r.other ? LABEL[r.other] : kind === 'group' ? 'Not applied' : 'No member number'],
    ['Website account', r.hasAccount ? 'Yes' : 'No'],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-text-secondary">{k}</dt>
          <dd className="min-w-0 font-medium break-words text-foreground">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** After a change: the lists, counts and charts load again. */
export function useReload() {
  const utils = trpc.useUtils();
  return () => {
    void utils.registrationsAdmin.invalidate();
    void utils.adminDashboard.invalidate();
  };
}
