'use client';

import { useState, type FormEvent } from 'react';
import { Pager } from '@/components/ui/pager';
import { trpc } from '@/lib/trpc/client';
import { INFO_CATEGORIES } from '@/lib/info-categories';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const STATUS_OPTIONS = ['pending_review', 'draft', 'published', 'rejected', 'archived'] as const;
const KIND_LABELS: Record<string, string> = { verified: 'Verified guide', community_tip: 'Community tip' };

type InfoRow = {
  id: string;
  kind: 'verified' | 'community_tip';
  category: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  sourceName: string | null;
  sourceUrl: string | null;
  lastVerifiedAt: string | Date | null;
  language: 'en' | 'ml';
  status: (typeof STATUS_OPTIONS)[number];
  reviewNote: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
};

type FormState = {
  kind: InfoRow['kind'];
  category: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
  language: InfoRow['language'];
  metaTitle: string;
  metaDescription: string;
};

function toDateInput(value: string | Date | null): string {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

function emptyForm(): FormState {
  return {
    kind: 'verified',
    category: INFO_CATEGORIES[0].slug,
    title: '',
    slug: '',
    summary: '',
    content: '',
    sourceName: '',
    sourceUrl: '',
    lastVerifiedAt: '',
    language: 'en',
    metaTitle: '',
    metaDescription: '',
  };
}

function formFromRow(row: InfoRow): FormState {
  return {
    kind: row.kind,
    category: row.category,
    title: row.title,
    slug: row.slug,
    summary: row.summary ?? '',
    content: row.content,
    sourceName: row.sourceName ?? '',
    sourceUrl: row.sourceUrl ?? '',
    lastVerifiedAt: toDateInput(row.lastVerifiedAt),
    language: row.language,
    metaTitle: row.metaTitle ?? '',
    metaDescription: row.metaDescription ?? '',
  };
}

export function AdminInfoManager() {
  const utils = trpc.useUtils();
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number] | 'all'>('pending_review');
  const [category, setCategory] = useState<string>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [rejectNote, setRejectNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = trpc.info.adminList.useQuery({
    status: status === 'all' ? undefined : status,
    category: category === 'all' ? undefined : category,
    q: q || undefined,
    page,
  });

  const refresh = () => utils.info.adminList.invalidate();
  const starter = trpc.info.adminStarterLeft.useQuery();
  const addStarter = trpc.info.adminAddStarter.useMutation({ onSuccess: () => { setStatus('pending_review'); setPage(1); void utils.info.invalidate(); }, onError: (err) => setError(err.message) });
  const onError = (err: { message: string }) => setError(err.message);
  const onDone = () => {
    setError(null);
    refresh();
  };

  const save = trpc.info.adminSave.useMutation({
    onSuccess: (row) => {
      onDone();
      setEditingId(row.id);
    },
    onError,
  });
  const publish = trpc.info.adminPublish.useMutation({
    onSuccess: () => {
      onDone();
      setShowEditor(false);
    },
    onError,
  });
  const reject = trpc.info.adminReject.useMutation({
    onSuccess: () => {
      onDone();
      setRejectNote('');
      setShowEditor(false);
    },
    onError,
  });
  const archive = trpc.info.adminArchive.useMutation({ onSuccess: onDone, onError });
  const markVerified = trpc.info.adminMarkVerified.useMutation({ onSuccess: onDone, onError });

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setError(null);
    setRejectNote('');
    setShowEditor(true);
  };

  const openEdit = (row: InfoRow) => {
    setEditingId(row.id);
    setForm(formFromRow(row));
    setError(null);
    setRejectNote('');
    setShowEditor(true);
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const buildInput = () => ({
    id: editingId ?? undefined,
    kind: form.kind,
    category: form.category,
    title: form.title,
    slug: form.slug || undefined,
    summary: form.summary || null,
    content: form.content,
    sourceName: form.sourceName || null,
    sourceUrl: form.sourceUrl || null,
    lastVerifiedAt: form.lastVerifiedAt || null,
    language: form.language,
    metaTitle: form.metaTitle || null,
    metaDescription: form.metaDescription || null,
  });

  const onSave = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(buildInput());
  };

  // Publish saves the form first, then publishes the saved guide. The
  // server enforces the verified-source rule; its message is shown here.
  const onPublish = async () => {
    setError(null);
    const saved = await save.mutateAsync(buildInput()).catch(() => null);
    if (saved) publish.mutate({ id: saved.id });
  };

  const rows = (data?.items ?? []) as unknown as InfoRow[];

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Info Hub</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {data ? `${data.total} guides` : 'Loading...'} — only published guides appear on /info.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
        {!!starter.data && <Button variant="outline" disabled={addStarter.isPending} onClick={() => addStarter.mutate()}>Add {starter.data} ready guides for checking</Button>}
        <Button onClick={openNew} className="bg-gold text-gold-foreground hover:bg-gold/85">
          New guide
        </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>Status</Label>
          <Select value={status} onValueChange={(v) => v && (setStatus(v as typeof status), setPage(1))}>
            <SelectTrigger aria-label="Status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace('_', ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Category</Label>
          <Select value={category} onValueChange={(v) => v && (setCategory(v), setPage(1))}>
            <SelectTrigger aria-label="Category" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {INFO_CATEGORIES.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="info-q">Search title or slug</Label>
          <Input id="info-q" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} />
        </div>
      </div>

      {showEditor && (
        <form onSubmit={onSave} className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          <p className="font-heading text-sm font-semibold text-foreground">
            {editingId ? 'Edit guide' : 'New guide'}
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Kind</Label>
              <Select value={form.kind} onValueChange={(v) => v && set('kind', v as InfoRow['kind'])}>
                <SelectTrigger aria-label="Kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(KIND_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => v && set('category', v)}>
                <SelectTrigger aria-label="Category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INFO_CATEGORIES.map((c) => (
                    <SelectItem key={c.slug} value={c.slug}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="info-title">Title</Label>
            <Input id="info-title" value={form.title} onChange={(e) => set('title', e.target.value)} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="info-slug">Slug (URL: /info/…, leave blank to generate)</Label>
            <Input id="info-slug" value={form.slug} onChange={(e) => set('slug', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="info-summary">Summary (shown in lists, max 320)</Label>
            <Textarea id="info-summary" rows={2} maxLength={320} value={form.summary} onChange={(e) => set('summary', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="info-content">Body (Markdown supported)</Label>
            <Textarea id="info-content" rows={12} value={form.content} onChange={(e) => set('content', e.target.value)} required />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="info-source-name">Source name (e.g. UAE ICP)</Label>
              <Input id="info-source-name" value={form.sourceName} onChange={(e) => set('sourceName', e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="info-source-url">Source link (https required to publish)</Label>
              <Input id="info-source-url" type="url" value={form.sourceUrl} onChange={(e) => set('sourceUrl', e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="info-verified">Last verified</Label>
              <Input id="info-verified" type="date" value={form.lastVerifiedAt} onChange={(e) => set('lastVerifiedAt', e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Language</Label>
              <Select value={form.language} onValueChange={(v) => v && set('language', v as InfoRow['language'])}>
                <SelectTrigger aria-label="Language" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="ml">Malayalam</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="info-meta-title">Meta title (optional)</Label>
              <Input id="info-meta-title" value={form.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="info-meta-desc">Meta description (optional)</Label>
              <Input id="info-meta-desc" value={form.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
            </div>
          </div>

          {editingId && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="info-reject-note">Rejection note (required to reject)</Label>
              <Textarea id="info-reject-note" rows={2} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} />
            </div>
          )}

          {error && <p className="text-sm text-error">{error}</p>}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={save.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
              Save draft
            </Button>
            <Button type="button" onClick={onPublish} disabled={save.isPending || publish.isPending} className="bg-[#25D366] text-white hover:bg-[#25D366]/85">
              Save and publish
            </Button>
            {editingId && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={markVerified.isPending}
                  onClick={() => markVerified.mutate({ id: editingId })}
                >
                  Mark verified today
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={reject.isPending || rejectNote.trim().length < 3}
                  onClick={() => reject.mutate({ id: editingId, note: rejectNote.trim() })}
                >
                  Reject
                </Button>
                <Button type="button" variant="outline" disabled={archive.isPending} onClick={() => archive.mutate({ id: editingId })}>
                  Archive
                </Button>
              </>
            )}
            <Button type="button" variant="ghost" onClick={() => setShowEditor(false)}>
              Close
            </Button>
          </div>
        </form>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {isLoading && <Skeleton className="h-24 w-full" />}
        {!isLoading && rows.length === 0 && <p className="text-sm text-text-secondary">No guides match these filters.</p>}
        {error && !showEditor && <p className="text-sm text-error">{error}</p>}
        {rows.map((row) => (
          <div key={row.id} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-medium text-foreground">{row.title}</p>
              <p className="text-xs text-text-secondary">
                {KIND_LABELS[row.kind]} · {row.status.replace('_', ' ')} · {row.category}
                {row.sourceName ? ` · ${row.sourceName}` : ''}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => openEdit(row)}>
                Open
              </Button>
              {row.status !== 'published' && (
                <Button
                  className="bg-[#25D366] text-white hover:bg-[#25D366]/85"
                  disabled={publish.isPending}
                  onClick={() => publish.mutate({ id: row.id })}
                >
                  Publish
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} className="mt-4" />}
    </div>
  );
}
