'use client';

import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { CoverCropModal, type CroppedCover } from '@/components/profile/cover-crop-modal';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png'] as const;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

type CoverTarget = { type: 'member' } | { type: 'business'; businessId: string };

function targetInput(target: CoverTarget) {
  return target.type === 'member' ? ({ target: 'member' } as const) : ({ target: 'business', businessId: target.businessId } as const);
}

// Registration Phase 6.2 — shared by /profile (member's own cover) and
// business-register-form.tsx (per-business cover), same "one component,
// two targets" shape as vault.ts/VaultSection (Phase 4.4). `onSaved` lets
// the caller invalidate whichever query actually owns this data
// (members.getOwnProfile vs. businesses.getMyBusinesses) without this
// component needing to know which.
export function CoverImageSection({
  target,
  coverImageUrl,
  coverImageAttribution,
  subjectName,
  onSaved,
}: {
  target: CoverTarget;
  coverImageUrl: string | null;
  coverImageAttribution: string | null;
  // SEO Phase 5.2 -- the member/business display name, so a cover photo's
  // alt text falls back to something descriptive ("Ali's cover photo") when
  // no attribution caption was typed, instead of the generic "Cover photo."
  subjectName: string;
  onSaved: () => void;
}) {
  const uploadCover = trpc.profile.uploadCoverImage.useMutation({ onSuccess: onSaved });
  const removeCover = trpc.profile.removeCoverImage.useMutation({ onSuccess: onSaved });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | null) => {
    setError(null);
    if (!file) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setError('Cover photo must be JPEG or PNG.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Cover photo must be 10MB or smaller.');
      return;
    }
    setPendingFile(file);
  };

  const onCropConfirm = async (cropped: CroppedCover) => {
    try {
      await uploadCover.mutateAsync({
        ...targetInput(target),
        attribution: cropped.attribution,
        file: { filename: cropped.filename, contentType: cropped.contentType, dataBase64: cropped.dataBase64 },
      });
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload cover photo.');
    }
  };

  const onCropCancel = () => {
    setPendingFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onRemove = async () => {
    try {
      await removeCover.mutateAsync(targetInput(target));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove cover photo.');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">Cover photo</p>
      <div className="relative h-28 w-full overflow-hidden rounded-lg sm:h-36">
        {coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
          <img src={coverImageUrl} alt={coverImageAttribution || `${subjectName}'s cover photo`} className="size-full object-cover" />
        ) : (
          <div className="size-full bg-gradient-to-br from-gold to-gold-secondary" />
        )}
      </div>
      {coverImageUrl && coverImageAttribution && <p className="text-xs text-text-secondary">Credit: {coverImageAttribution}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploadCover.isPending}>
          <ImagePlus className="size-3.5" />
          {coverImageUrl ? 'Change cover' : 'Add cover photo'}
        </Button>
        {coverImageUrl && (
          <Button type="button" variant="outline" size="sm" onClick={onRemove} disabled={removeCover.isPending}>
            {removeCover.isPending ? 'Removing...' : 'Remove'}
          </Button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <CoverCropModal file={pendingFile} onCancel={onCropCancel} onConfirm={onCropConfirm} />
    </div>
  );
}
