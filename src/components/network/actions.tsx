'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, BookmarkCheck, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';

const BUTTON = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-60';
const PRIMARY = `${BUTTON} bg-[#0f766e] text-white hover:bg-[#115e59]`;
const PLAIN = `${BUTTON} border border-[#cbd5e1] bg-white`;

function useDone() {
  const router = useRouter();
  return (message?: string) => ({
    onSuccess: () => { if (message) toast.success(message); router.refresh(); },
    onError: (e: { message: string }) => { toast.error(e.message); router.refresh(); },
  });
}

export function SaveButton({ id, saved, name }: { id: string; saved: boolean; name: string }) {
  const done = useDone();
  const keep = trpc.network.keep.useMutation(done());
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <button type="button" aria-pressed={saved} aria-label={`${saved ? 'Remove saved profile' : 'Save'}: ${name}`} disabled={keep.isPending} onClick={() => keep.mutate({ id, saved: !saved })} className={PLAIN}>
      <Icon className="size-4" aria-hidden="true" /> {saved ? 'Saved' : 'Save'}
    </button>
  );
}

export type Link_ = { id: string; status: string; sent: boolean; whatsapp: string | null } | null;

/** Connect, answer, or (once accepted) contact. */
export function ConnectBox({ profileId, link, name }: { profileId: string; link: Link_; name: string }) {
  const done = useDone();
  const connect = trpc.network.connect.useMutation(done('Request sent.'));
  const answer = trpc.network.answer.useMutation(done('Done.'));
  const drop = trpc.network.disconnect.useMutation(done('Removed.'));
  if (!link) return <button type="button" disabled={connect.isPending} onClick={() => connect.mutate({ id: profileId })} className={PRIMARY}>Connect</button>;
  if (link.status === 'accepted') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {link.whatsapp ? (
          <>
            <a href={`https://wa.me/${link.whatsapp.slice(1)}`} target="_blank" rel="noopener noreferrer" className={`${BUTTON} bg-[#0b6b3a] text-white`}>WhatsApp {link.whatsapp}</a>
            <a href={`tel:${link.whatsapp}`} aria-label={`Call ${name}`} className={PLAIN}><Phone className="size-4" aria-hidden="true" /> Call</a>
          </>
        ) : <span className="text-sm text-[#475569]">Connected. No number added yet.</span>}
        <button type="button" disabled={drop.isPending} onClick={() => { if (window.confirm(`End your connection with ${name}?`)) drop.mutate({ id: link.id }); }} className="min-h-11 text-sm underline">Disconnect</button>
      </div>
    );
  }
  if (!link.sent && link.status === 'pending') {
    return (
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={answer.isPending} onClick={() => answer.mutate({ id: link.id, accept: true })} className={PRIMARY}>Accept</button>
        <button type="button" disabled={answer.isPending} onClick={() => answer.mutate({ id: link.id, accept: false })} className={PLAIN}>Decline</button>
      </div>
    );
  }
  if (!link.sent) return <span className="text-sm text-[#475569]">You declined. <button type="button" className="min-h-11 underline" onClick={() => drop.mutate({ id: link.id })}>Clear</button></span>;
  return <span className="inline-flex min-h-11 items-center text-sm font-semibold text-[#475569]">Request sent</span>;
}

export function ReportButton({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const report = trpc.network.report.useMutation({ onSuccess: () => { toast.success('Thank you. Our team will look at it.'); setOpen(false); setReason(''); }, onError: (e) => toast.error(e.data?.zodError ? 'Please write a few words.' : e.message) });
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="min-h-11 text-sm text-[#a11d1d] underline">Report this profile</button>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); report.mutate({ id, reason }); }} className="flex flex-col gap-2">
      <label className="text-sm font-semibold">What is wrong?<textarea value={reason} onChange={(e) => setReason(e.target.value)} required minLength={5} maxLength={300} rows={3} className="mt-1 w-full rounded-xl border border-[#cbd5e1] p-3 font-normal" /></label>
      <div className="flex gap-2"><button disabled={report.isPending} className={PRIMARY}>Send report</button><button type="button" onClick={() => setOpen(false)} className={PLAIN}>Cancel</button></div>
    </form>
  );
}
