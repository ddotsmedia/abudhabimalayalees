'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '@/server/trpc/root';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pager } from '@/components/ui/pager';
import { Skeleton } from '@/components/ui/skeleton';
import { LABEL, PhoneNumber, useReload, when, type Kind } from './shared';

export type Group = inferRouterOutputs<AppRouter>['registrationsAdmin']['duplicateGroups'][number];
const PER_PAGE = 20;

/** All possible duplicates, grouped, whichever list they are in. */
export function Duplicates({ kind, groups, failed, onDetails }: { kind: Kind; groups: Group[] | undefined; failed: boolean; onDetails: (id: string) => void }) {
  const reload = useReload();
  const [find, setFind] = useState('');
  const [page, setPage] = useState(1);
  const error = () => toast.error('Could not save. Please try again.');
  const move = trpc.registrationsAdmin.move.useMutation({ onSuccess: () => toast.success('Kept one, the rest are in Rejected'), onError: error, onSettled: reload });
  const different = trpc.registrationsAdmin.differentPeople.useMutation({ onSuccess: () => toast.success('Marked as different people'), onError: error, onSettled: reload });
  const busy = move.isPending || different.isPending;

  if (failed) return <p role="alert" className="mt-10 text-center text-error">Could not load the duplicates. Please refresh the page.</p>;
  if (!groups) return <Skeleton className="mt-4 h-40 rounded-lg" />;

  const word = find.trim().toLowerCase();
  const digits = word.replace(/\D/g, '').replace(/^(00971|971|0)/, '');
  const shown = !word ? groups : groups.filter((g) => g.people.some((p) => p.fullName.toLowerCase().includes(word) || (p.memberNo && formatMemberNo(p.memberNo).toLowerCase().includes(word)) || (digits.length > 2 && p.whatsappNumber.includes(digits))));
  const totalPages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const at = Math.min(page, totalPages);

  return (
    <div className="mt-4">
      <p className="text-sm text-text-secondary">Registrations with the same name or WhatsApp number, from all lists except Rejected. Keep one and the others move to Rejected, where they can be brought back.</p>
      <Input type="search" aria-label="Search duplicates" placeholder="Name, number or ADM number" value={find} onChange={(e) => { setFind(e.target.value); setPage(1); }} className="mt-3 h-11 rounded-lg bg-card text-base sm:w-96" />
      {shown.length === 0 ? (
        <p className="mt-10 text-center text-text-secondary">{word ? 'Nobody matches.' : 'No duplicates.'}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
          {shown.slice((at - 1) * PER_PAGE, at * PER_PAGE).map((g) => (
            <li key={g.people[0].id} data-testid="duplicate-group" className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold break-words text-foreground">{g.people[0].fullName} <span className="text-sm font-medium text-text-secondary">· {g.people.length} registrations</span></h2>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${g.sameNumber ? 'bg-[#fdecec] text-[#a11d1d]' : 'bg-[#fff0dc] text-[#8a4b00]'}`}>{g.sameNumber ? 'Same WhatsApp number' : 'Same name, different numbers'}</span>
              </div>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {g.people.map((p) => (
                  <li key={p.id} data-testid="duplicate-person" className="flex flex-col gap-1 rounded-xl border border-border p-3 text-sm text-text-secondary">
                    <span className="font-semibold text-[#1f4fd8]">{p.memberNo ? formatMemberNo(p.memberNo) : 'No member number'} · {LABEL[p.status]}</span>
                    <button type="button" onClick={() => onDetails(p.id)} className="min-h-11 text-left font-medium break-words text-foreground underline underline-offset-4">{p.fullName}</button>
                    <PhoneNumber value={p.whatsappNumber} />
                    <span className="text-xs break-words">{p.profession ? `${p.profession} · ` : ''}UAE: {p.uaeLocation} · Kerala: {p.keralaLocation}</span>
                    <span className="text-xs">Registered {when.format(new Date(p.at))} · Website account: {p.hasAccount ? 'Yes' : 'No'}</span>
                    <Button variant="outline" className="mt-2 min-h-11" disabled={busy} onClick={() => { const others = g.people.filter((o) => o.id !== p.id); if (confirm(`Keep ${p.memberNo ? formatMemberNo(p.memberNo) : p.fullName} and reject the other ${others.length}?`)) move.mutate({ kind, to: 'rejected', reason: 'Duplicate', target: { ids: others.map((o) => o.id) } }); }}>Keep this one</Button>
                  </li>
                ))}
              </ul>
              {!g.sameNumber && <Button className="mt-3 min-h-11" disabled={busy} onClick={() => different.mutate({ kind, ids: g.people.map((p) => p.id) })}>They are different people</Button>}
            </li>
          ))}
        </ul>
      )}
      <Pager page={at} totalPages={totalPages} onPage={setPage} disabled={busy} />
    </div>
  );
}
