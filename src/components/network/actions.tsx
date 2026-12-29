'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, BookmarkCheck, FileText, Phone } from 'lucide-react';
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

export type Link_ = { id: string; status: string; sent: boolean; whatsapp: string | null; hasCv?: boolean } | null;

/** Connect, answer, or (once accepted) contact. */
export function ConnectBox({ profileId, link, name, guidance }: { profileId: string; link: Link_; name: string; guidance?: boolean }) {
  const done = useDone();
  const connect = trpc.network.connect.useMutation(done('Request sent.'));
  const answer = trpc.network.answer.useMutation(done('Done.'));
  const drop = trpc.network.disconnect.useMutation(done('Removed.'));
  if (!link) return <button type="button" disabled={connect.isPending} onClick={() => connect.mutate({ id: profileId, guidance })} className={PRIMARY}>{guidance ? 'Request guidance' : 'Connect'}</button>;
  if (link.status === 'accepted') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {link.whatsapp ? (
          <>
            <a href={`https://wa.me/${link.whatsapp.slice(1)}`} target="_blank" rel="noopener noreferrer" className={`${BUTTON} bg-[#0b6b3a] text-white`}>WhatsApp {link.whatsapp}</a>
            <a href={`tel:${link.whatsapp}`} aria-label={`Call ${name}`} className={PLAIN}><Phone className="size-4" aria-hidden="true" /> Call</a>
          </>
        ) : <span className="text-sm text-[#475569]">Connected. No number added yet.</span>}
        {link.hasCv && <a href={`/api/network/cv/${profileId}`} className={PLAIN}><FileText className="size-4" aria-hidden="true" /> Download CV</a>}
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

export function BlockButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const block = trpc.network.block.useMutation({ onSuccess: () => { toast.success('Blocked.'); router.push('/network'); router.refresh(); }, onError: (e) => toast.error(e.message) });
  return <button type="button" disabled={block.isPending} onClick={() => { if (window.confirm(`Block ${name}? You will not see each other, and any connection ends.`)) block.mutate({ id }); }} className="min-h-11 text-sm text-[#a11d1d] underline">Block this member</button>;
}

export function UnblockButton({ userId, name }: { userId: string; name: string }) {
  const done = useDone();
  const unblock = trpc.network.unblock.useMutation(done('Unblocked.'));
  return <button type="button" disabled={unblock.isPending} aria-label={`Unblock ${name}`} onClick={() => unblock.mutate({ userId })} className={PLAIN}>Unblock</button>;
}

export function RemovePostButton({ id }: { id: string }) {
  const done = useDone();
  const remove = trpc.network.removePost.useMutation(done('Removed.'));
  return <button type="button" disabled={remove.isPending} onClick={() => { if (window.confirm('Remove this for good?')) remove.mutate({ id }); }} className="min-h-11 text-sm underline">Remove</button>;
}

/** A help request, an answer to one, or a recommendation. All wait for an admin. */
export function WriteBox({ kind, id = '', label, open: start = false }: { kind: 'ask' | 'reply' | 'recommend'; id?: string; label: string; open?: boolean }) {
  const [open, setOpen] = useState(start);
  const [value, setValue] = useState('');
  const router = useRouter();
  const options = {
    onSuccess: () => { toast.success('Sent. Our team will check it first.'); setValue(''); setOpen(start); router.refresh(); },
    onError: (e: { message: string; data?: { zodError?: unknown } | null }) => toast.error(e.data?.zodError ? 'Please write a little more.' : e.message),
  };
  const ask = trpc.network.ask.useMutation(options);
  const reply = trpc.network.reply.useMutation(options);
  const recommend = trpc.network.recommend.useMutation(options);
  const busy = ask.isPending || reply.isPending || recommend.isPending;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={PLAIN}>{label}</button>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (kind === 'ask') ask.mutate({ text: value }); else if (kind === 'reply') reply.mutate({ id, text: value }); else recommend.mutate({ id, text: value }); }} className="flex w-full flex-col gap-2">
      <label className="text-sm font-semibold">{label}<textarea value={value} onChange={(e) => setValue(e.target.value)} required minLength={kind === 'reply' ? 2 : 10} maxLength={500} rows={3} className="mt-1 w-full rounded-xl border border-[#cbd5e1] p-3 text-base font-normal" /></label>
      <div className="flex flex-wrap items-center gap-2"><button disabled={busy} className={PRIMARY}>Send for approval</button>{!start && <button type="button" onClick={() => setOpen(false)} className={PLAIN}>Cancel</button>}</div>
    </form>
  );
}

export function RsvpButton({ id, going }: { id: string; going: boolean }) {
  const done = useDone();
  const rsvp = trpc.network.rsvp.useMutation(done());
  return <button type="button" aria-pressed={going} disabled={rsvp.isPending} onClick={() => rsvp.mutate({ id, going: !going })} className={going ? PLAIN : PRIMARY}>{going ? 'Going (tap to cancel)' : 'I am going'}</button>;
}

export function CvUpload({ id, has }: { id: string; has: boolean }) {
  const done = useDone();
  const cv = trpc.network.cv.useMutation(done('Saved.'));
  const pick = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== 'application/pdf' || file.size > 2 * 1024 * 1024) return void toast.error('Please choose a PDF file of 2MB or smaller.');
    const reader = new FileReader();
    reader.onload = () => cv.mutate({ data: String(reader.result).split(',')[1] ?? '' });
    reader.readAsDataURL(file);
  };
  return (
    <section className="mt-6 rounded-2xl border border-[#e4e8f1] p-4">
      <h2 className="text-lg font-bold">My CV (private)</h2>
      <p className="text-sm text-[#475569]">A PDF of up to 2MB. Only members you are connected with can download it.</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className={`${PLAIN} cursor-pointer focus-within:ring-2 focus-within:ring-[#0f766e]`}>{has ? 'Replace CV' : 'Add CV'}<input type="file" accept="application/pdf" disabled={cv.isPending} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} className="sr-only" /></label>
        {has && <><a href={`/api/network/cv/${id}`} className={PLAIN}>Download</a><button type="button" disabled={cv.isPending} onClick={() => { if (window.confirm('Remove your CV?')) cv.mutate({ data: null }); }} className="min-h-11 text-sm underline">Remove</button></>}
      </div>
    </section>
  );
}
