'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import { CircleAlert, CircleCheck, MessageCircle } from 'lucide-react';
import type { AppRouter } from '@/server/trpc/root';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { Button } from '@/components/ui/button';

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
export const REASONS = [
  { name: 'Duplicate', note: 'നിങ്ങളുടെ പേരിൽ ഒന്നിൽ കൂടുതൽ രജിസ്ട്രേഷൻ ഉണ്ട്. അതിനാൽ ഇത് ഒഴിവാക്കി.' },
  { name: 'Wrong number', note: 'നൽകിയ വാട്സ്ആപ്പ് നമ്പർ ശരിയല്ല. ശരിയായ നമ്പർ നൽകുക.' },
  { name: 'Wrong or incomplete name', note: 'പേര് ശരിയല്ല, അല്ലെങ്കിൽ പൂർണ്ണമല്ല. എമിറേറ്റ്സ് ഐഡിയിൽ ഉള്ളതുപോലെ മുഴുവൻ പേര് നൽകുക.' },
  { name: 'Not genuine', note: 'നൽകിയ വിവരങ്ങൾ ഉറപ്പാക്കാൻ കഴിഞ്ഞില്ല. ദയവായി ഞങ്ങളെ ബന്ധപ്പെടുക.' },
];
const ISSUES: Record<Person['issues'][number], string> = {
  sameName: 'Same name twice',
  samePhone: 'Same WhatsApp twice',
  name: 'Check the name',
  phone: 'Not a UAE mobile number',
  member: 'Membership was rejected',
  home: 'Not from Kerala',
};
/** Screen-filling on a phone, a panel in the middle on a computer. */
export const PANEL = 'flex max-h-[92dvh] w-[calc(100vw-1rem)] flex-col overflow-y-auto rounded-2xl bg-card p-4 shadow-xl sm:p-6';

export function CheckBadges({ r }: { r: Person }) {
  return <>{r.edited && <span className="rounded-full bg-[#efe6ff] px-2 py-0.5 text-xs font-medium text-[#5a2ca0]">Details changed by member</span>}<Checks r={r} /></>;
}

function Checks({ r }: { r: Person }) {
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
  if (r.status === 'rejected' && r.rejection) text += ` നിങ്ങളുടെ ${kind === 'llh' ? 'LLH കാർഡ് അപേക്ഷ' : 'രജിസ്ട്രേഷൻ'} അംഗീകരിക്കാൻ കഴിഞ്ഞില്ല. കാരണം: ${r.rejection} വിവരങ്ങൾ തിരുത്താൻ: https://abudhabimalayalees.com/edit-registration`;
  return text;
}

/** Opens WhatsApp with a message ready. Nothing is sent until the admin presses send there. For approved and rejected people it is remembered. */
export function WhatsAppLink({ kind, r, big, onOpened }: { kind: Kind; r: Person; big?: boolean; onOpened?: () => void }) {
  const utils = trpc.useUtils();
  const log = trpc.registrationsAdmin.log.useMutation({ onSuccess: () => { void utils.registrationsAdmin.list.invalidate(); void utils.registrationsAdmin.toMessage.invalidate(); } });
  return (
    <a
      href={`https://wa.me/${r.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(whatsappText(kind, r))}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${r.fullName}`}
      onClick={() => { if (r.status === 'completed' || r.status === 'rejected') log.mutate({ kind, id: r.id, action: 'message' }); onOpened?.(); }}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium ${big ? 'bg-[#0b6b3a] text-white' : 'border border-border text-[#0b6b3a]'}`}
    >
      <MessageCircle className="size-4" aria-hidden="true" /> {big ? 'Open WhatsApp' : 'WhatsApp'}
    </a>
  );
}

/** Why is this person rejected? The reason is for admins; the note underneath is what the member reads. */
export function RejectReasons({ busy, onPick, onCancel, numbered }: { busy?: boolean; onPick: (reason?: string, message?: string) => void; onCancel: () => void; numbered?: boolean }) {
  const [reason, setReason] = useState<string>();
  const [message, setMessage] = useState('');
  const tell = useRef<HTMLButtonElement>(null);
  const choose = (i: number) => {
    setReason(REASONS[i].name);
    setMessage(REASONS[i].note);
    // Enabled only after this render, then Enter is enough.
    setTimeout(() => tell.current?.focus(), 0);
  };
  useEffect(() => {
    if (!numbered) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName !== 'TEXTAREA' && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-4]$/.test(e.key)) choose(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [numbered]);
  return (
    <div role="group" aria-label="Reason for rejecting" className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">Reason (only admins see this)</p>
      <div className="flex flex-wrap gap-2">
        {REASONS.map((x, i) => <button key={x.name} type="button" aria-pressed={reason === x.name} disabled={busy} onClick={() => choose(i)} className={`min-h-11 rounded-full border px-4 text-sm font-medium ${reason === x.name ? 'border-[#1f4fd8] bg-[#e6eeff] text-[#1f4fd8]' : 'border-border text-foreground'}`}>{numbered ? `${i + 1}. ` : ''}{x.name}</button>)}
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Note to the member (they will read this)
        <textarea rows={3} maxLength={400} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Choose a reason above, or write your own note." className="rounded-lg border border-border bg-card p-3 text-sm font-normal" />
      </label>
      <Button ref={tell} variant="destructive" className="min-h-12" disabled={busy || !message.trim()} onClick={() => onPick(reason, message.trim())}>Reject and tell the member</Button>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => onPick(reason)}>Reject without telling</Button>
        <Button variant="ghost" className="min-h-11" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

export function Facts({ kind, r }: { kind: Kind; r: Person }) {
  const rows: [string, ReactNode][] = [
    ['WhatsApp', <PhoneNumber key="p" value={r.whatsappNumber} />],
    ['Lives in', r.uaeLocation],
    ['Home', r.keralaLocation],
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
