'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import type { NoticeBarValue } from '@/lib/notice-bar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const LABEL = 'mb-1.5 block text-[15px] font-semibold';

export function NoticeBarForm() {
  const bar = trpc.notices.bar.useQuery();
  if (bar.isError) return <p role="alert">Could not load the notice bar. Please refresh the page.</p>;
  return bar.data ? <Fields start={bar.data} /> : <p>Loading...</p>;
}

function Fields({ start }: { start: NoticeBarValue }) {
  const [text, setText] = useState(start.text);
  const [link, setLink] = useState(start.link);
  const [on, setOn] = useState(start.on);
  const utils = trpc.useUtils();
  const save = trpc.notices.setBar.useMutation({
    onSuccess: (_, v) => { setOn(v.on); void utils.notices.bar.invalidate(); toast.success(v.on ? 'The message is now on the website' : 'The bar is off'); },
    onError: (e) => toast.error(e.data?.zodError ? 'Check the message and the link. A link starts with https:// or /' : 'Could not save. Please try again.'),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return void toast.error('Write the message first.');
    save.mutate({ on: true, text, link });
  };
  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <p className="font-semibold">{on ? 'The bar is showing on every page.' : 'The bar is off.'}</p>
      <div>
        <label htmlFor="bar-text" className={LABEL}>Message</label>
        <Input id="bar-text" maxLength={160} value={text} onChange={(e) => setText(e.target.value)} className="h-12 text-base" />
      </div>
      <div>
        <label htmlFor="bar-link" className={LABEL}>Link (optional)</label>
        <Input id="bar-link" maxLength={300} value={link} onChange={(e) => setLink(e.target.value)} placeholder="/notices or https://..." className="h-12 text-base" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending} className="min-h-12">{on ? 'Update the message' : 'Show on website'}</Button>
        {on && <Button type="button" variant="outline" disabled={save.isPending} className="min-h-12" onClick={() => save.mutate({ on: false, text, link })}>Turn off</Button>}
      </div>
    </form>
  );
}
