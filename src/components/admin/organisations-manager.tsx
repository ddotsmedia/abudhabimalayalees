'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ExternalLink, MessageCircle, Phone } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { PhoneNumber, when } from './registrations/shared';

const TABS = [['approved', 'On the website'], ['pending', 'Waiting'], ['rejected', 'Rejected or removed']] as const;
const LINK = 'inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium text-[#0b6b3a]';

/** The organisations members registered. New ones and changes are decided on the Approvals page. */
export function OrganisationsManager() {
  const utils = trpc.useUtils();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('approved');
  const [removing, setRemoving] = useState<{ id: string; note: string } | null>(null);
  const { data, error } = trpc.organisations.adminList.useQuery({ status: tab });
  const remove = trpc.organisations.adminRemove.useMutation({
    onSuccess: () => { toast.success('Removed from the website'); setRemoving(null); void utils.organisations.invalidate(); void utils.approvals.invalidate(); void utils.adminDashboard.invalidate(); },
    onError: () => toast.error('Could not save. Please try again.'),
  });
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Organisations</h1>
      <p className="mt-1 text-sm text-text-secondary">Approve new organisations and changes on the <Link href="/admin/approvals" className="font-semibold text-[#1f4fd8] underline">Approvals</Link> page.</p>
      <div role="tablist" aria-label="Lists" className="mt-5 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => { setTab(key); setRemoving(null); }} className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-medium ${tab === key ? 'border-[#1f4fd8] text-[#1f4fd8]' : 'border-transparent text-text-secondary hover:text-foreground'}`}>{label} {data?.counts[key] ?? ''}</button>)}
      </div>
      {error ? <p role="alert" className="mt-8 text-error">Could not load. Please refresh the page.</p> : !data ? <p className="mt-8 text-text-secondary">Loading...</p> : data.items.length === 0 ? <p className="mt-8 rounded-2xl border border-border bg-card py-12 text-center text-text-secondary">Nothing in this list.</p> : (
        <ul className="mt-5 flex flex-col gap-3">
          {data.items.map(({ org: o, owner, events }) => (
            <li key={o.id} data-testid="organisation-row" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <h2 className="text-lg font-bold break-words text-foreground">{o.name}</h2>
              <p className="text-sm text-text-secondary">{o.kind}, {o.area}. Events: {events}</p>
              <p className="mt-2 line-clamp-4 text-sm break-words whitespace-pre-line text-text-secondary">{o.about}</p>
              <p className="mt-3 text-sm text-foreground">{o.contactPerson} <PhoneNumber value={o.phone} /></p>
              {(o.email || o.website) && <p className="text-sm break-all text-text-secondary">{[o.email, o.website].filter(Boolean).join(' · ')}</p>}
              <p className="mt-1 text-xs text-text-secondary">Account: {owner}. Last change {when.format(new Date(o.updatedAt))}</p>
              {o.changes && <p className="mt-2 text-sm font-semibold text-[#8a4b00]">New details are waiting on the Approvals page.</p>}
              {o.note && <p className="mt-2 text-sm text-foreground">Note to the owner: {o.note}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`tel:${o.phone}`} className={LINK}><Phone className="size-4" aria-hidden="true" /> Call</a>
                <a href={`https://wa.me/${o.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className={LINK}><MessageCircle className="size-4" aria-hidden="true" /> WhatsApp</a>
                {o.status === 'approved' && <Link href={`/associations/${o.slug}`} target="_blank" className={LINK}><ExternalLink className="size-4" aria-hidden="true" /> Page</Link>}
                {o.status === 'approved' && removing?.id !== o.id && <Button variant="outline" className="min-h-11" onClick={() => setRemoving({ id: o.id, note: '' })}>Remove from website</Button>}
              </div>
              {removing?.id === o.id && (
                <div className="mt-4 flex flex-col gap-2">
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">Note to {owner} (optional, they will read this)
                    <textarea rows={2} maxLength={400} value={removing.note} onChange={(e) => setRemoving({ id: o.id, note: e.target.value })} className="rounded-lg border border-border bg-card p-3 text-sm font-normal" />
                  </label>
                  <div className="flex gap-2"><Button variant="destructive" className="min-h-11" disabled={remove.isPending} onClick={() => remove.mutate(removing)}>Remove</Button><Button variant="ghost" className="min-h-11" onClick={() => setRemoving(null)}>Cancel</Button></div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
