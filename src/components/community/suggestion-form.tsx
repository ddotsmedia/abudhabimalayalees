'use client';

import { useState, type FormEvent } from 'react';
import { trpc } from '@/lib/trpc/client';
import { langOf } from '@/lib/ask-topics';
import { SUGGESTION_ABOUT, SUGGESTION_KINDS } from '@/lib/suggestion-topics';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

const LABEL = 'mb-1.5 block text-[15px] font-semibold';
const SELECT = 'h-12 w-full rounded-lg border border-input bg-card px-3 text-base';

export function SuggestionForm() {
  const [about, setAbout] = useState<(typeof SUGGESTION_ABOUT)[number]['slug']>('website');
  const [kind, setKind] = useState<(typeof SUGGESTION_KINDS)[number]['slug']>('feature');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const send = trpc.suggestions.send.useMutation({ onSuccess: () => setMessage('') });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (send.isPending) return;
    const found = message.trim().length < 10 ? 'Please write at least 10 letters.' : '';
    setError(found);
    if (!found) send.mutate({ about, kind, message });
  };
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-5 sm:p-8">
      <div>
        <label htmlFor="suggestion-about" className={LABEL}>About</label>
        <select id="suggestion-about" value={about} onChange={(e) => setAbout(e.target.value as typeof about)} className={SELECT}>
          {SUGGESTION_ABOUT.map((t) => <option key={t.slug} value={t.slug}>{t.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="suggestion-kind" className={LABEL}>Type</label>
        <select id="suggestion-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={SELECT}>
          {SUGGESTION_KINDS.map((t) => <option key={t.slug} value={t.slug}>{t.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="suggestion-message" className={LABEL}>Your suggestion</label>
        <Textarea id="suggestion-message" lang={langOf(message)} rows={6} maxLength={2000} value={message} onChange={(e) => { setMessage(e.target.value); send.reset(); }} className="text-base" />
      </div>
      {(error || send.error) && <p role="alert" className="text-sm text-error">{error || (send.error?.data?.code === 'TOO_MANY_REQUESTS' ? send.error.message : 'Could not send. Please try again.')}</p>}
      {send.isSuccess && <p role="status" className="rounded-xl bg-[#e3f4ea] px-4 py-3 font-semibold text-[#0b6b3a]">Thank you. Our admin team has received it.</p>}
      <Button type="submit" disabled={send.isPending} className="min-h-12 bg-[#1f4fd8] text-base text-white hover:bg-[#1a43b8] sm:self-start sm:px-8">{send.isPending ? 'Sending...' : 'Send suggestion'}</Button>
    </form>
  );
}
