'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Pencil, Trash2, Newspaper, Upload } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { postCategoryEnum, postStatusEnum } from '@/server/db/schema/enums';
import { NEWS_CATEGORY_LABELS } from '@/components/news/news-card';

const CATEGORY_VALUES = postCategoryEnum.enumValues;
const STATUS_VALUES = postStatusEnum.enumValues;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

type NewsRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  category: (typeof CATEGORY_VALUES)[number];
  status: (typeof STATUS_VALUES)[number];
};

function slugify(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function AdminNewsManager() {
  const utils = trpc.useUtils();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<NewsRow | null>(null);

  const { data, isLoading } = trpc.news.adminList.useQuery({ page });

  const createPost = trpc.news.adminCreate.useMutation({
    onSuccess: () => utils.news.adminList.invalidate(),
  });
  const updatePost = trpc.news.adminUpdate.useMutation({
    onSuccess: () => {
      utils.news.adminList.invalidate();
      setEditing(null);
    },
  });
  const deletePost = trpc.news.adminDelete.useMutation({
    onSuccess: () => utils.news.adminList.invalidate(),
  });

  // Create form state
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORY_VALUES)[number]>('general');
  const [status, setStatus] = useState<(typeof STATUS_VALUES)[number]>('draft');
  const [createError, setCreateError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onTitleChange = (value: string) => {
    setTitle(value);
    if (!slugTouched) setSlug(slugify(value));
  };

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (title.trim().length < 2 || content.trim().length < 20) {
      setCreateError('Fill in a title and a body of at least 20 characters.');
      return;
    }
    if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      setCreateError('Slug must be lowercase letters, numbers, and hyphens only.');
      return;
    }

    const file = fileInputRef.current?.files?.[0];
    if (file && !(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setCreateError('Cover image must be JPEG, PNG, GIF, or WebP.');
      return;
    }
    if (file && file.size > MAX_UPLOAD_BYTES) {
      setCreateError('Cover image must be 5MB or smaller.');
      return;
    }

    try {
      await createPost.mutateAsync({
        title: title.trim(),
        slug,
        excerpt: excerpt.trim() || undefined,
        content: content.trim(),
        category,
        status,
        coverImage: file
          ? { filename: file.name, contentType: file.type as (typeof ACCEPTED_TYPES)[number], dataBase64: await fileToBase64(file) }
          : undefined,
      });
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setExcerpt('');
      setContent('');
      setCategory('general');
      setStatus('draft');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create the post.');
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">News</h1>
      <p className="mt-1 text-sm text-text-secondary">
        {data ? `${data.total} total` : 'Loading...'} — drafts aren&apos;t shown on the public /news page.
      </p>

      <form onSubmit={onCreate} className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm">
        <p className="font-heading text-sm font-semibold text-gold-foreground">Write a new post</p>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-title">Title</Label>
          <Input id="c-title" value={title} onChange={(e) => onTitleChange(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-slug">Slug (URL: /news/&hellip;)</Label>
          <Input
            id="c-slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setSlugTouched(true);
            }}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-excerpt">Summary (optional, shown on the news list)</Label>
          <Textarea id="c-excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} maxLength={320} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-content">Body (Markdown supported)</Label>
          <Textarea id="c-content" value={content} onChange={(e) => setContent(e.target.value)} rows={10} required />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => v && setCategory(v as typeof category)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_VALUES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {NEWS_CATEGORY_LABELS[c] ?? c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => v && setStatus(v as typeof status)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_VALUES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-cover">Cover image (optional, max 5MB)</Label>
          <input
            id="c-cover"
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            className="text-sm text-gold-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-gold/10 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-gold"
          />
        </div>

        {createError && <p className="text-sm text-error">{createError}</p>}

        <Button
          type="submit"
          disabled={createPost.isPending}
          className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
        >
          <Upload className="size-4" />
          {createPost.isPending ? 'Saving...' : status === 'published' ? 'Publish post' : 'Save draft'}
        </Button>
      </form>

      {isLoading ? (
        <div className="mt-8 flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <Newspaper className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No posts yet.</p>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-2">
          {data.items.map((p) => (
            <div
              key={p.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-gold-foreground">{p.title}</p>
                <p className="truncate text-sm text-text-secondary">
                  /news/{p.slug} · {NEWS_CATEGORY_LABELS[p.category] ?? p.category} ·{' '}
                  <span className={p.status === 'published' ? 'text-gold' : ''}>{p.status}</span>
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditing(p)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete post "${p.title}"? This cannot be undone.`)) {
                      deletePost.mutate({ id: p.id });
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </Button>
          <span className="text-sm text-text-secondary">
            Page {data.page} of {data.totalPages}
          </span>
          <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
            Next
          </Button>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>Edit {editing.title}</DialogTitle>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                updatePost.mutate({
                  id: editing.id,
                  title: editing.title,
                  slug: editing.slug,
                  excerpt: editing.excerpt,
                  content: editing.content,
                  category: editing.category,
                  status: editing.status,
                });
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="e-title">Title</Label>
                <Input id="e-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="e-slug">Slug</Label>
                <Input id="e-slug" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="e-excerpt">Summary</Label>
                <Textarea
                  id="e-excerpt"
                  value={editing.excerpt ?? ''}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value || null })}
                  rows={2}
                  maxLength={320}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="e-content">Body (Markdown supported)</Label>
                <Textarea
                  id="e-content"
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  rows={8}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>Category</Label>
                  <Select value={editing.category} onValueChange={(v) => v && setEditing({ ...editing, category: v as NewsRow['category'] })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_VALUES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {NEWS_CATEGORY_LABELS[c] ?? c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Status</Label>
                  <Select value={editing.status} onValueChange={(v) => v && setEditing({ ...editing, status: v as NewsRow['status'] })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_VALUES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {updatePost.error && <p className="text-sm text-error">{updatePost.error.message}</p>}

              <Button type="submit" disabled={updatePost.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {updatePost.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
