'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { inferRouterOutputs } from '@trpc/server';
import { Check, Lock, MessageCircle, Phone, Trash2 } from 'lucide-react';
import type { AppRouter } from '@/server/trpc/root';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { PANEL, PhoneNumber, TABS, when } from './registrations/shared';

type Request = inferRouterOutputs<AppRouter>['partners']['adminList']['items'][number];
type Status = 'pending' | 'contacted' | 'approved' | 'rejected';
const tabKey = (k: (typeof TABS)[number]['key']): Status => (k === 'completed' ? 'approved' : k);
const PROGRAM: Record<string, string> = { members: 'For all members', card: 'For privilege card holders', both: 'For members and privilege card holders' };
const LINK = 'inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium text-[#0b6b3a]';

function Approve({ r, onClose, onDone }: { r: Request; onClose: () => void; onDone: () => void }) {
  const [offer, setOffer] = useState(r.offer);
  const [details, setDetails] = useState([PROGRAM[r.program] && `${PROGRAM[r.program]}.`, r.details].filter(Boolean).join('\n'));
  const [validUntil, setValidUntil] = useState('');
  const approve = trpc.partners.adminApprove.useMutation({ onSuccess: () => { toast.success('Approved. The company is on the website now.'); onDone(); } });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={`${PANEL} sm:max-w-lg`}>
        <DialogTitle className="pr-10">Approve {r.companyName}</DialogTitle>
        <p className="mt-1 text-sm text-text-secondary">Call the company first. The website shows only its name, type, area{r.website?.startsWith('https://') ? ' and website' : ''}. The offer below is kept for admins.</p>
        <form className="mt-4 flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); approve.mutate({ id: r.id, offer, details, validUntil }); }}>
          <label className="flex flex-col gap-1.5 text-sm font-medium">Offer<Input required minLength={3} maxLength={200} value={offer} onChange={(e) => setOffer(e.target.value)} className="h-11 rounded-lg" /></label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">Details and conditions<textarea rows={4} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} className="rounded-lg border border-border bg-card p-3 text-sm font-normal" /></label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">Last valid day (optional)<Input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="h-11 rounded-lg" /></label>
          {approve.error && <p role="alert" className="text-sm text-error">{approve.error.data?.code === 'CONFLICT' ? approve.error.message : 'Could not save. Please check the text and try again.'}</p>}
          <Button type="submit" className="min-h-12 bg-[#0b6b3a] text-white hover:bg-[#095730]" disabled={approve.isPending}>Approve as partner</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Companies that want to give members or card holders a discount. */
export function PartnersManager() {
  const utils = trpc.useUtils();
  const [tab, setTab] = useState<Status>('pending');
  const [approving, setApproving] = useState<Request | null>(null);
  const { data, error } = trpc.partners.adminList.useQuery({ status: tab });
  const reload = () => { void utils.partners.invalidate(); void utils.offers.invalidate(); void utils.adminDashboard.invalidate(); };
  const fail = { onError: () => toast.error('Could not save. Please try again.') };
  const move = trpc.partners.adminMove.useMutation({ onSuccess: (_, { to }) => { toast.success(`Moved to ${TABS.find((t) => tabKey(t.key) === to)?.label}`); reload(); }, ...fail });
  const remove = trpc.partners.adminDelete.useMutation({ onSuccess: () => { toast.success('Deleted'); reload(); }, ...fail });
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Support partners</h1>
      <p className="mt-1 text-sm text-text-secondary">Companies that sent the form on the page /partners. Call them, agree the discount, then approve. The website then shows the company name, type, area and website. Offers and contact details are for admins only.</p>
      <div role="tablist" aria-label="Lists" className="mt-5 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => {
          const key = tabKey(t.key);
          return <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-medium ${tab === key ? 'border-[#1f4fd8] text-[#1f4fd8]' : 'border-transparent text-text-secondary hover:text-foreground'}`}>{t.label} {data?.counts[key] ?? ''}</button>;
        })}
      </div>
      {error ? <p role="alert" className="mt-8 text-error">Could not load. Please refresh the page.</p> : !data ? <p className="mt-8 text-text-secondary">Loading...</p> : data.items.length === 0 ? <p className="mt-8 rounded-2xl border border-border bg-card py-12 text-center text-text-secondary">Nobody in this list.</p> : (
        <ul className="mt-5 flex flex-col gap-3">
          {data.items.map((r) => (
            <li key={r.id} data-testid="partner" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <h2 className="text-lg font-bold break-words text-foreground">{r.companyName}</h2>
              <p className="text-sm text-text-secondary">{r.businessType}, {r.area}</p>
              <div className="mt-3 rounded-xl bg-[#fff3d1] p-3 text-[#4a3500]">
                <p className="flex items-center gap-1.5 text-xs font-semibold"><Lock className="size-3.5" aria-hidden="true" /> Offer, admin only</p>
                <p className="mt-1 text-base font-semibold break-words">{r.offer}</p>
                <p className="text-sm">{PROGRAM[r.program]}</p>
                {r.details && <p className="mt-1 text-sm break-words whitespace-pre-line">{r.details}</p>}
              </div>
              <p className="mt-3 text-sm text-foreground">{r.contactPerson} <PhoneNumber value={r.phone} /></p>
              {(r.email || r.website) && <p className="text-sm break-all text-text-secondary">{[r.email, r.website].filter(Boolean).join(' · ')}</p>}
              <p className="mt-1 text-xs text-text-secondary">Sent {when.format(new Date(r.createdAt))}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {tab !== 'approved' && <Button className="min-h-11 bg-[#0b6b3a] text-white hover:bg-[#095730]" onClick={() => setApproving(r)}><Check className="size-4" /> Approve as partner</Button>}
                <a href={`tel:${r.phone}`} className={LINK}><Phone className="size-4" aria-hidden="true" /> Call</a>
                <a href={`https://wa.me/${r.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${r.contactPerson}, this is Abudhabi Malayalees. Thank you for offering our members a discount at ${r.companyName}.`)}`} target="_blank" rel="noopener noreferrer" className={LINK}><MessageCircle className="size-4" aria-hidden="true" /> WhatsApp</a>
                {tab === 'pending' && <Button variant="outline" className="min-h-11" disabled={move.isPending} onClick={() => move.mutate({ id: r.id, to: 'contacted' })}>Contacted</Button>}
                {tab !== 'rejected' && <Button variant="outline" className="min-h-11" disabled={move.isPending} onClick={() => { if (tab !== 'approved' || confirm(`Stop ${r.companyName} as a partner? The company leaves the website.`)) move.mutate({ id: r.id, to: 'rejected' }); }}>{tab === 'approved' ? 'Stop partner' : 'Reject'}</Button>}
                {tab === 'rejected' && <Button variant="outline" className="min-h-11" disabled={move.isPending} onClick={() => move.mutate({ id: r.id, to: 'pending' })}>Back to pending</Button>}
                {tab === 'rejected' && <Button variant="destructive" className="min-h-11" disabled={remove.isPending} onClick={() => { if (confirm(`Delete the request of ${r.companyName}? This cannot be undone.`)) remove.mutate({ id: r.id }); }}><Trash2 className="size-4" /> Delete</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {approving && <Approve r={approving} onClose={() => setApproving(null)} onDone={() => { setApproving(null); reload(); }} />}
    </div>
  );
}
