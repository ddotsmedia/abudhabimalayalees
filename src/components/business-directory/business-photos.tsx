'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { MAX_GALLERY_PHOTOS, photoFile } from '@/lib/photo-file';

type Props = { business: { id: string; name: string; coverImageUrl: string | null; gallery: string[] | null }; onChange: () => void };

const pick = 'inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground focus-within:ring-2 focus-within:ring-ring';
const remove = 'min-h-11 text-sm font-semibold text-error underline disabled:opacity-60';

/** Cover photo and gallery for one business; used by its owner and by admins. */
export function BusinessPhotos({ business, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const uploadCover = trpc.profile.uploadCoverImage.useMutation();
  const removeCover = trpc.profile.removeCoverImage.useMutation();
  const addPhoto = trpc.businesses.addPhoto.useMutation();
  const removePhoto = trpc.businesses.removePhoto.useMutation();
  const gallery = business.gallery ?? [];
  const target = { target: 'business' as const, businessId: business.id };

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work. Please try again.');
    } finally {
      setBusy(false);
      onChange();
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-foreground">Cover photo</p>
      {business.coverImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={business.coverImageUrl} alt={`${business.name} cover photo`} className="h-36 w-full rounded-lg object-cover" />
      )}
      <div className="flex flex-wrap items-center gap-4">
        <label className={pick}>
          {business.coverImageUrl ? 'Change cover photo' : 'Add cover photo'}
          <input type="file" accept="image/*" aria-label={`Cover photo for ${business.name}`} disabled={busy} className="sr-only" onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void run(async () => uploadCover.mutateAsync({ ...target, file: await photoFile(f) }));
          }} />
        </label>
        {business.coverImageUrl && <button type="button" className={remove} disabled={busy} onClick={() => void run(() => removeCover.mutateAsync(target))}>Remove cover</button>}
      </div>

      <p className="mt-2 text-sm font-semibold text-foreground">Photos ({gallery.length} of {MAX_GALLERY_PHOTOS})</p>
      {gallery.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {gallery.map((url, i) => (
            <li key={url} className="flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`${business.name} photo ${i + 1}`} className="h-24 w-full rounded-lg object-cover" />
              <button type="button" className={remove} disabled={busy} aria-label={`Remove photo ${i + 1}`} onClick={() => void run(() => removePhoto.mutateAsync({ businessId: business.id, url }))}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      {gallery.length < MAX_GALLERY_PHOTOS && (
        <label className={`${pick} self-start`}>
          Add photos
          <input type="file" accept="image/*" multiple aria-label={`Photos for ${business.name}`} disabled={busy} className="sr-only" onChange={(e) => {
            const files = Array.from(e.target.files ?? []).slice(0, MAX_GALLERY_PHOTOS - gallery.length);
            e.target.value = '';
            void run(async () => {
              for (const f of files) await addPhoto.mutateAsync({ businessId: business.id, file: await photoFile(f) });
            });
          }} />
        </label>
      )}
      {busy && <p role="status" className="text-sm text-text-secondary">Saving…</p>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </div>
  );
}
