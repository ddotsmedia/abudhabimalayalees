'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { SUGGESTION_ABOUT, SUGGESTION_KINDS } from '@/lib/suggestion-topics';
import { Button } from '@/components/ui/button';

const label = (list: readonly { slug: string; label: string }[], slug: string) => list.find((t) => t.slug === slug)?.label ?? slug;

export function SuggestionsList() {
  const [status, setStatus] = useState<'new' | 'done'>('new');
  const [about, setAbout] = useState<(typeof SUGGESTION_ABOUT)[number]['slug'] | ''>('');
  const [page, setPage] = useState(1);
  const [sure, setSure] = useState('');
  const utils = trpc.useUtils();
  const list = trpc.suggestions.list.useQuery({ status, about: about || undefined, page });
  const done = { onSuccess: () => utils.suggestions.list.invalidate(), onError: () => toast.error('Could not do this. Please try again.') };
  const mark = trpc.suggestions.setStatus.useMutation(done);
  const remove = trpc.suggestions.remove.useMutation(done);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {(['new', 'done'] as const).map((s) => (
          <Button key={s} type="button" variant={status === s ? 'default' : 'outline'} aria-pressed={status === s} className="min-h-11" onClick={() => { setStatus(s); setPage(1); }}>{s === 'new' ? 'New' : 'Done'}</Button>
        ))}
        <select aria-label="About" value={about} onChange={(e) => { setAbout(e.target.value as typeof about); setPage(1); }} className="h-11 rounded-lg border border-input bg-card px-3">
          <option value="">Everything</option>
          {SUGGESTION_ABOUT.map((t) => <option key={t.slug} value={t.slug}>{t.label}</option>)}
        </select>
        <span className="text-sm text-text-secondary">{list.data?.total ?? 0} in this list</span>
      </div>
      {list.isError && <p role="alert">Could not load. Please refresh the page.</p>}
      {list.data?.rows.length === 0 && <p>Nothing here.</p>}
      <ul className="flex flex-col gap-3">
        {list.data?.rows.map((r) => (
          <li key={r.id} data-testid="suggestion" className="rounded-2xl border border-border bg-card p-4">
            <p className="text-sm font-semibold">{label(SUGGESTION_ABOUT, r.about)} · {label(SUGGESTION_KINDS, r.kind)}</p>
            <p className="mt-2 break-words whitespace-pre-wrap">{r.message}</p>
            <p className="mt-2 text-sm break-words text-text-secondary">{r.name} · <a href={`mailto:${r.email}`} className="underline">{r.email}</a> · {new Date(r.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Dubai' })}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="min-h-11" disabled={mark.isPending} onClick={() => mark.mutate({ id: r.id, status: status === 'new' ? 'done' : 'new' })}>{status === 'new' ? 'Mark done' : 'Move back to new'}</Button>
              {sure === r.id
                ? <><Button type="button" variant="destructive" className="min-h-11" disabled={remove.isPending} onClick={() => remove.mutate({ id: r.id })}>Yes, delete</Button><Button type="button" variant="ghost" className="min-h-11" onClick={() => setSure('')}>Cancel</Button></>
                : <Button type="button" variant="ghost" className="min-h-11 text-[#a11d1d]" onClick={() => setSure(r.id)}>Delete</Button>}
            </div>
          </li>
        ))}
      </ul>
      {(list.data?.pages ?? 1) > 1 && (
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" className="min-h-11" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page} of {list.data?.pages}</span>
          <Button type="button" variant="outline" className="min-h-11" disabled={page >= (list.data?.pages ?? 1)} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
