'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Download } from 'lucide-react';
import type { inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '@/server/trpc/root';
import { trpc } from '@/lib/trpc/client';
import { toCsv } from '@/lib/csv';
import { formatMemberNo } from '@/lib/member-number';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PhoneNumber } from './registrations/shared';

type Card = inferRouterOutputs<AppRouter>['privilegeCards']['adminList'][number];
const BOX = 'rounded-2xl border border-border bg-card p-4 sm:p-5';
const FIELD = 'flex flex-col gap-1.5 text-sm font-medium';
const onError = () => toast.error('Could not save. Please try again.');

function CardForm({ card, onDone }: { card: Card | null; onDone: () => void }) {
  const [v, setV] = useState({ company: card?.company ?? '', benefit: card?.benefit ?? '', details: card?.details ?? '', question: card?.question ?? '', lastDate: card?.lastDate ?? '', isPublished: card?.isPublished ?? false });
  const save = trpc.privilegeCards.adminSave.useMutation({ onSuccess: () => { toast.success('Saved'); onDone(); }, onError });
  const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [key]: e.target.value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ id: card?.id, ...v });
  };
  return (
    <form onSubmit={submit} className={`${BOX} mt-4 flex flex-col gap-4`}>
      <label className={FIELD}>Company<Input required minLength={2} maxLength={160} value={v.company} onChange={set('company')} className="h-11" /></label>
      <label className={FIELD}>Benefit<Input required minLength={3} maxLength={200} value={v.benefit} onChange={set('benefit')} className="h-11" /></label>
      <label className={FIELD}>Details and conditions (optional)<textarea rows={4} maxLength={1000} value={v.details} onChange={set('details')} className="rounded-lg border border-border bg-card p-3 text-sm font-normal" /></label>
      <label className={FIELD}>Extra question to ask (optional)<Input maxLength={200} value={v.question} onChange={set('question')} className="h-11" /></label>
      <label className={FIELD}>Last day to apply (optional)<Input type="date" value={v.lastDate} onChange={set('lastDate')} className="h-11" /></label>
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium"><input type="checkbox" checked={v.isPublished} onChange={(e) => setV((x) => ({ ...x, isPublished: e.target.checked }))} className="size-5" /> Show on the website</label>
      <div className="flex gap-2"><Button type="submit" disabled={save.isPending} className="min-h-11">Save card</Button><Button type="button" variant="outline" onClick={onDone} className="min-h-11">Cancel</Button></div>
    </form>
  );
}

function Applications({ card }: { card: Card }) {
  const utils = trpc.useUtils();
  const rows = trpc.privilegeCards.adminApplications.useQuery({ cardId: card.id });
  const decide = trpc.privilegeCards.adminDecide.useMutation({ onSuccess: () => utils.privilegeCards.invalidate(), onError });
  if (!rows.data) return <p className="mt-3 text-sm text-text-secondary">Loading...</p>;
  if (rows.data.length === 0) return <p className="mt-3 text-sm text-text-secondary">No applications yet.</p>;

  const download = () => {
    const csv = toCsv(['Membership number', 'Name', 'WhatsApp', 'Area', card.question || 'Answer', 'Status', 'Agreed on'], rows.data.map((r) => [formatMemberNo(r.memberNo), r.fullName, r.whatsappNumber, r.uaeLocation, r.answer, r.status, new Date(r.consentAt).toISOString().slice(0, 10)]));
    const link = document.createElement('a');
    // The mark at the start makes Excel read Malayalam correctly.
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `${card.company.replace(/[^\p{L}\p{N}]+/gu, '-')}-applications.csv`;
    link.click();
  };
  return (
    <div className="mt-4 border-t border-border pt-4">
      <Button variant="outline" onClick={download} className="min-h-11"><Download className="size-4" aria-hidden="true" /> Export for Excel (CSV)</Button>
      <ul className="mt-3 flex flex-col gap-3">
        {rows.data.map((r) => (
          <li key={r.id} data-testid="application" className="rounded-xl border border-border p-3">
            <p className="font-semibold break-words">{formatMemberNo(r.memberNo)} · {r.fullName}</p>
            <p className="text-sm"><PhoneNumber value={r.whatsappNumber} /> {r.uaeLocation}</p>
            {r.answer && <p className="text-sm break-words text-text-secondary">{r.answer}</p>}
            <p className="mt-1 text-sm">{r.status === 'approved' ? 'Approved' : r.status === 'rejected' ? `Not approved${r.note ? `: ${r.note}` : ''}` : 'Waiting'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {r.status !== 'approved' && <Button onClick={() => decide.mutate({ id: r.id, status: 'approved' })} className="min-h-11">Approve</Button>}
              {r.status !== 'rejected' && <Button variant="outline" onClick={() => { const note = window.prompt('Reason to show the member (optional)'); if (note !== null) decide.mutate({ id: r.id, status: 'rejected', note }); }} className="min-h-11">Not approve</Button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PrivilegeCardsManager() {
  const utils = trpc.useUtils();
  const cards = trpc.privilegeCards.adminList.useQuery();
  const [editing, setEditing] = useState<Card | 'new' | null>(null);
  const [shown, setShown] = useState('');
  const reload = () => { setEditing(null); void utils.privilegeCards.invalidate(); };
  const remove = trpc.privilegeCards.adminDelete.useMutation({ onSuccess: () => { toast.success('Deleted'); reload(); }, onError });
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold sm:text-3xl">Privilege cards</h1>
      <p className="mt-1 text-sm text-text-secondary">Add a company&apos;s card. Members apply on /privilege-cards and agree to share their details with that company.</p>
      {editing ? <CardForm card={editing === 'new' ? null : editing} onDone={reload} /> : <Button onClick={() => setEditing('new')} className="mt-4 min-h-11">Add a card</Button>}
      <ul className="mt-5 flex flex-col gap-3">
        {cards.data?.map((c) => (
          <li key={c.id} data-testid="admin-card" className={BOX}>
            <h2 className="text-lg font-bold break-words">{c.company}</h2>
            <p className="text-sm break-words">{c.benefit}</p>
            <p className="mt-1 text-sm text-text-secondary">{c.isPublished ? 'On the website' : 'Hidden'} · {c.total} applied, {c.waiting} waiting</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setShown(shown === c.id ? '' : c.id)} className="min-h-11">Applications</Button>
              <Button variant="outline" onClick={() => setEditing(c)} className="min-h-11">Edit</Button>
              <Button variant="outline" onClick={() => window.confirm(`Delete ${c.company} and its ${c.total} applications? This cannot be undone.`) && remove.mutate({ id: c.id })} className="min-h-11">Delete</Button>
            </div>
            {shown === c.id && <Applications card={c} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
