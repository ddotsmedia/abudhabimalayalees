'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { ASK_TOPICS, langOf, type AskTopic } from '@/lib/ask-topics';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const LABEL = 'mb-1.5 block text-[15px] font-semibold';
const HINT = 'mt-1.5 text-[13px] text-text-secondary';
const Err = ({ id, children }: { id: string; children?: string }) => (children ? <p id={id} role="alert" className="mt-1.5 text-sm text-error">{children}</p> : null);

export function AskForm() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [topic, setTopic] = useState<AskTopic | ''>('');
  const [errors, setErrors] = useState<{ title?: string; topic?: string }>({});
  const [typed, setTyped] = useState('');
  useEffect(() => { const t = setTimeout(() => setTyped(title.trim()), 500); return () => clearTimeout(t); }, [title]);
  const similar = trpc.ask.similar.useQuery({ title: typed }, { enabled: typed.length >= 10, staleTime: 60_000 });
  const ask = trpc.ask.ask.useMutation({
    onSuccess: () => { toast.success('Thank you. Our team will check your question.'); router.push('/ask#mine'); router.refresh(); },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ask.isPending) return;
    const found = { title: title.trim().length < 10 ? 'Please write your question in at least 10 letters.' : undefined, topic: topic ? undefined : 'Please choose a topic.' };
    setErrors(found);
    if (found.title) return document.getElementById('ask-title')?.focus();
    if (!topic) return document.getElementById('ask-topic')?.focus();
    ask.mutate({ title, details, topic });
  };
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-5 sm:p-8">
      <div>
        <label htmlFor="ask-title" className={LABEL}>Your question</label>
        <Input id="ask-title" lang={langOf(title)} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} aria-describedby={`${errors.title ? 'ask-title-err ' : ''}ask-title-hint`} className="h-12 text-base" />
        <p id="ask-title-hint" className={HINT}>One short sentence, in Malayalam or English.</p>
        <Err id="ask-title-err">{errors.title}</Err>
        {similar.data && similar.data.length > 0 && typed.length >= 10 && (
          <div role="status" className="mt-3 rounded-2xl bg-[#fff3d1] p-4 text-[#4a3500]">
            <p className="font-semibold">Asked before. Maybe the answer is here:</p>
            <ul className="mt-1">{similar.data.map((s) => <li key={s.slug}><Link href={`/ask/${s.slug}`} target="_blank" lang={langOf(s.title)} className="inline-flex min-h-11 items-center break-words underline">{s.title}</Link></li>)}</ul>
          </div>
        )}
      </div>
      <div>
        <label htmlFor="ask-topic" className={LABEL}>Topic</label>
        <select id="ask-topic" value={topic} onChange={(e) => setTopic(e.target.value as AskTopic)} aria-invalid={!!errors.topic} aria-describedby={errors.topic ? 'ask-topic-err' : undefined} className="h-12 w-full rounded-lg border border-input bg-card px-3 text-base">
          <option value="">Choose a topic</option>
          {ASK_TOPICS.map((t) => <option key={t.slug} value={t.slug}>{t.label} ({t.ml})</option>)}
        </select>
        <Err id="ask-topic-err">{errors.topic}</Err>
      </div>
      <div>
        <label htmlFor="ask-details" className={LABEL}>More details (optional)</label>
        <Textarea id="ask-details" lang={langOf(details)} rows={6} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} aria-describedby="ask-details-hint" className="text-base" />
        <p id="ask-details-hint" className={HINT}>Please do not write names, phone numbers or ID numbers.</p>
      </div>
      {ask.error && <p role="alert" className="text-sm text-error">{ask.error.data?.code === 'TOO_MANY_REQUESTS' ? ask.error.message : 'Could not send your question. Please try again.'}</p>}
      <Button type="submit" disabled={ask.isPending} className="min-h-12 bg-[#1f4fd8] text-base text-white hover:bg-[#1a43b8] sm:self-start sm:px-8">{ask.isPending ? 'Sending...' : 'Send my question'}</Button>
    </form>
  );
}

export function AnswerForm({ questionId }: { questionId: string }) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const answer = trpc.ask.answer.useMutation({ onSuccess: () => setText('') });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answer.isPending) return;
    if (text.trim().length < 10) { setError('Please write at least 10 letters.'); return document.getElementById('answer-text')?.focus(); }
    setError(undefined);
    answer.mutate({ questionId, text });
  };
  if (answer.isSuccess) return (
    <div role="status" className="mt-4 rounded-2xl bg-[#e3f5ea] p-5 text-[#0b4a29]">
      <p className="font-semibold">Thank you for helping.</p>
      <p className="mt-1">Our team will check your answer. Then it is shown here, without your name.</p>
    </div>
  );
  return (
    <form onSubmit={submit} noValidate className="mt-4">
      <label htmlFor="answer-text" className={LABEL}>Your answer</label>
      <Textarea id="answer-text" lang={langOf(text)} rows={5} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!error} aria-describedby={`${error ? 'answer-err ' : ''}answer-hint`} className="text-base" />
      <p id="answer-hint" className={HINT}>Malayalam or English. Your name is not shown. Please do not write phone numbers.</p>
      <Err id="answer-err">{error}</Err>
      {answer.error && <p role="alert" className="mt-2 text-sm text-error">{['TOO_MANY_REQUESTS', 'NOT_FOUND'].includes(answer.error.data?.code ?? '') ? answer.error.message : 'Could not send your answer. Please try again.'}</p>}
      <Button type="submit" disabled={answer.isPending} className="mt-4 min-h-12 bg-[#0b6b3a] px-8 text-base text-white hover:bg-[#095730]">{answer.isPending ? 'Sending...' : 'Send my answer'}</Button>
    </form>
  );
}

/** "Delete" for the writer, "Take off the website" for an admin. Asks once more before it acts. */
export function AskRemove({ kind, id, admin, leaveTo }: { kind: 'question' | 'answer'; id: string; admin?: boolean; leaveTo?: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const done = { onSuccess: () => { toast.success(admin ? 'Taken off the website' : 'Deleted'); if (leaveTo) router.push(leaveTo); router.refresh(); }, onError: () => toast.error('Could not do this. Please refresh the page.') };
  const own = trpc.ask.remove.useMutation(done);
  const hide = trpc.ask.adminHide.useMutation(done);
  const busy = own.isPending || hide.isPending;
  const word = admin ? 'Take off the website' : 'Delete';
  if (!sure) return <button type="button" onClick={() => setSure(true)} className="min-h-11 text-sm font-semibold text-[#a11d1d] underline">{word}</button>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button type="button" variant="destructive" className="min-h-11" disabled={busy} onClick={() => (admin ? hide : own).mutate({ kind, id })}>Yes, {word.toLowerCase()}</Button>
      <Button type="button" variant="ghost" className="min-h-11" onClick={() => setSure(false)}>Cancel</Button>
    </span>
  );
}
