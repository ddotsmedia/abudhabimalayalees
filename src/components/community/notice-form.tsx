'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { langOf } from '@/lib/ask-topics';
import { NOTICE_KINDS, type NoticeKind } from '@/lib/notice-kinds';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const LABEL = 'mb-1.5 block text-[15px] font-semibold';
const HINT = 'mt-1.5 text-[13px] text-text-secondary';

export function NoticeForm({ initialKind }: { initialKind?: NoticeKind }) {
  const router = useRouter();
  const [kind, setKind] = useState<NoticeKind | ''>(initialKind ?? '');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const send = trpc.notices.send.useMutation({ onSuccess: () => { toast.success('Thank you. Our team will check your notice.'); router.push('/notices#mine'); router.refresh(); } });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (send.isPending) return;
    const found = !kind ? 'Please choose the type of notice.' : title.trim().length < 10 ? 'Please write a heading of at least 10 letters.' : details.trim().length < 10 ? 'Please write the details in at least 10 letters.' : '';
    setError(found);
    if (found || !kind) return;
    send.mutate({ kind, title, details });
  };
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-5 sm:p-8">
      <div>
        <label htmlFor="notice-kind" className={LABEL}>Type of notice</label>
        <select id="notice-kind" value={kind} onChange={(e) => setKind(e.target.value as NoticeKind)} className="h-12 w-full rounded-lg border border-input bg-card px-3 text-base">
          <option value="">Choose a type</option>
          {NOTICE_KINDS.map((k) => <option key={k.slug} value={k.slug}>{k.label} ({k.ml})</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="notice-title" className={LABEL}>Heading</label>
        <Input id="notice-title" lang={langOf(title)} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 text-base" />
      </div>
      <div>
        <label htmlFor="notice-details" className={LABEL}>Details</label>
        <Textarea id="notice-details" lang={langOf(details)} rows={6} maxLength={1500} value={details} onChange={(e) => setDetails(e.target.value)} aria-describedby="notice-hint" className="text-base" />
        <p id="notice-hint" className={HINT}>Say what, where and when. Please do not write phone numbers or ID numbers. For a passport or card, never write its number.</p>
      </div>
      {(error || send.error) && <p role="alert" className="text-sm text-error">{error || (send.error?.data?.code === 'TOO_MANY_REQUESTS' ? send.error.message : 'Could not send your notice. Please try again.')}</p>}
      <Button type="submit" disabled={send.isPending} className="min-h-12 bg-[#1f4fd8] text-base text-white hover:bg-[#1a43b8] sm:self-start sm:px-8">{send.isPending ? 'Sending...' : 'Send my notice'}</Button>
    </form>
  );
}

/** "Delete" for the sender, "Take off the website" for an admin. Asks once more before it acts. */
export function NoticeRemove({ id, admin }: { id: string; admin?: boolean }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const done = { onSuccess: () => { toast.success(admin ? 'Taken off the website' : 'Deleted'); router.refresh(); }, onError: () => toast.error('Could not do this. Please refresh the page.') };
  const own = trpc.notices.remove.useMutation(done);
  const hide = trpc.notices.adminHide.useMutation(done);
  const word = admin ? 'Take off the website' : 'Delete';
  if (!sure) return <button type="button" onClick={() => setSure(true)} className="min-h-11 text-sm font-semibold text-[#a11d1d] underline">{word}</button>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button type="button" variant="destructive" className="min-h-11" disabled={own.isPending || hide.isPending} onClick={() => (admin ? hide : own).mutate({ id })}>Yes, {word.toLowerCase()}</Button>
      <Button type="button" variant="ghost" className="min-h-11" onClick={() => setSure(false)}>Cancel</Button>
    </span>
  );
}
