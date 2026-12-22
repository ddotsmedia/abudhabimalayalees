'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Pencil, Trash2, Images, Upload } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;

type GalleryImage = {
  id: string;
  title: string;
  caption: string | null;
  url: string;
  tags: string[] | null;
  isPublished: boolean;
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1] ?? '');
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function AdminGalleryManager() {
  const utils = trpc.useUtils();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<GalleryImage | null>(null);
  const [brokenIds, setBrokenIds] = useState<Set<string>>(new Set());

  const { data, isLoading } = trpc.gallery.adminList.useQuery({ page });

  const uploadImage = trpc.gallery.adminUpload.useMutation({
    onSuccess: () => utils.gallery.adminList.invalidate(),
  });
  const updateImage = trpc.gallery.adminUpdate.useMutation({
    onSuccess: () => {
      utils.gallery.adminList.invalidate();
      setEditing(null);
    },
  });
  const deleteImage = trpc.gallery.adminDelete.useMutation({
    onSuccess: () => utils.gallery.adminList.invalidate(),
  });

  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadTags, setUploadTags] = useState('');
  const [uploadPublished, setUploadPublished] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onUpload = async (e: FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setUploadError('Choose an image file.');
      return;
    }
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setUploadError('Only JPEG, PNG, GIF, or WebP images are supported.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Image must be 5MB or smaller.');
      return;
    }
    if (!uploadTitle.trim()) {
      setUploadError('Add a title.');
      return;
    }

    try {
      const dataBase64 = await fileToBase64(file);
      await uploadImage.mutateAsync({
        title: uploadTitle.trim(),
        caption: uploadCaption.trim() || undefined,
        tags: uploadTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 20),
        isPublished: uploadPublished,
        filename: file.name,
        contentType: file.type as (typeof ACCEPTED_TYPES)[number],
        dataBase64,
      });
      setUploadTitle('');
      setUploadCaption('');
      setUploadTags('');
      setUploadPublished(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Gallery</h1>
      <p className="mt-1 text-sm text-text-secondary">
        {data ? `${data.total} total` : 'Loading...'} — unpublished images aren&apos;t shown on the public /gallery page.
      </p>

      <form
        onSubmit={onUpload}
        className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm"
      >
        <p className="font-heading text-sm font-semibold text-gold-foreground">Upload a new photo</p>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="upload-file">Image (JPEG/PNG/GIF/WebP, max 5MB)</Label>
          <input
            id="upload-file"
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            className="text-sm text-gold-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-gold/10 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-gold"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="upload-title">Title</Label>
            <Input id="upload-title" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="upload-tags">Tags (comma-separated)</Label>
            <Input id="upload-tags" value={uploadTags} onChange={(e) => setUploadTags(e.target.value)} placeholder="e.g. onam, festival" />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="upload-caption">Caption</Label>
          <Textarea id="upload-caption" value={uploadCaption} onChange={(e) => setUploadCaption(e.target.value)} rows={2} />
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="upload-published" checked={uploadPublished} onCheckedChange={(c) => setUploadPublished(c === true)} />
          <Label htmlFor="upload-published" className="font-normal">
            Publish immediately
          </Label>
        </div>

        {uploadError && <p className="text-sm text-error">{uploadError}</p>}

        <Button
          type="submit"
          disabled={uploadImage.isPending}
          className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
        >
          <Upload className="size-4" />
          {uploadImage.isPending ? 'Uploading...' : 'Upload'}
        </Button>
      </form>

      {isLoading ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <Images className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No gallery images yet.</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {data.items.map((img) => (
            <div key={img.id} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-2">
              {brokenIds.has(img.id) ? (
                <div className="flex aspect-square items-center justify-center rounded-lg bg-muted text-text-secondary">
                  <Images className="size-6" strokeWidth={1.5} />
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- local/hotlinked source, no configured image domain to optimize against
                <img
                  src={img.url}
                  alt={img.caption ?? img.title}
                  className="aspect-square w-full rounded-lg object-cover"
                  onError={() => setBrokenIds((prev) => new Set(prev).add(img.id))}
                />
              )}
              <p className="truncate text-xs font-medium text-gold-foreground">{img.title}</p>
              <p className="text-[11px] text-text-secondary">{img.isPublished ? 'Published' : 'Draft'}</p>
              <div className="flex gap-1.5">
                <Button variant="outline" size="xs" className="flex-1" onClick={() => setEditing(img)}>
                  <Pencil className="size-3" />
                </Button>
                <Button
                  variant="destructive"
                  size="xs"
                  className="flex-1"
                  onClick={() => {
                    if (confirm(`Delete "${img.title}"? This cannot be undone.`)) {
                      deleteImage.mutate({ id: img.id });
                    }
                  }}
                >
                  <Trash2 className="size-3" />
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
          <Button
            variant="outline"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
          >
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
                updateImage.mutate({
                  id: editing.id,
                  title: editing.title,
                  caption: editing.caption,
                  tags: editing.tags,
                  isPublished: editing.isPublished,
                });
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-title">Title</Label>
                <Input
                  id="edit-title"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-caption">Caption</Label>
                <Textarea
                  id="edit-caption"
                  value={editing.caption ?? ''}
                  onChange={(e) => setEditing({ ...editing, caption: e.target.value || null })}
                  rows={2}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-tags">Tags (comma-separated)</Label>
                <Input
                  id="edit-tags"
                  value={editing.tags?.join(', ') ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      tags: e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="edit-published"
                  checked={editing.isPublished}
                  onCheckedChange={(c) => setEditing({ ...editing, isPublished: c === true })}
                />
                <Label htmlFor="edit-published" className="font-normal">
                  Published
                </Label>
              </div>

              {updateImage.error && <p className="text-sm text-error">{updateImage.error.message}</p>}

              <Button type="submit" disabled={updateImage.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {updateImage.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
