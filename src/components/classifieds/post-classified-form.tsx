'use client';

import { ROOM_REFUSED, ROOM_RULES } from '@/lib/room-rules';
import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ConsentCheckbox } from '@/components/consent-checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CATEGORY_VALUES, CLASSIFIED_CONDITION_LABELS } from '@/components/classifieds/classified-constants';
import { CLASSIFIED_CONDITION_VALUES, UAE_AREA_VALUES } from '@/server/db/schema/enums';

const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;

// Mirrors the caps enforced server-side in POST /api/classifieds/upload-video
// — checked here first purely to avoid wasting the visitor's upload
// bandwidth on a file the server will reject anyway; the server re-checks
// size/type itself and is the actual enforcement (duration can't be
// re-checked server-side at all — no ffprobe on the VPS, see BLOCKERS.md).
const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 60;
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'] as const;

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

// Reads video duration by loading it into a detached <video> element — no
// upload involved, just decoding local metadata via loadedmetadata.
function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(video.src);
      resolve(video.duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(video.src);
      reject(new Error('Could not read this video file.'));
    };
    video.src = URL.createObjectURL(file);
  });
}

// XHR, not fetch — this is the only reasonably simple way to get real
// upload progress events in the browser (fetch's request-body streaming
// progress isn't broadly supported), needed for task 4's progress bar.
function uploadVideoWithProgress(file: File, onProgress: (pct: number) => void): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/classifieds/upload-video');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(body);
        else reject(new Error(body?.error ?? 'Video upload failed.'));
      } catch {
        reject(new Error('Video upload failed.'));
      }
    };
    xhr.onerror = () => reject(new Error('Video upload failed.'));
    const form = new FormData();
    form.append('video', file);
    xhr.send(form);
  });
}

type PendingPhoto = { file: File; previewUrl: string; dataBase64: string; altText: string };
type PendingVideo = { file: File; previewUrl: string };

export function PostClassifiedForm({ initialCategory = 'for-sale' }: { initialCategory?: (typeof CLASSIFIED_CATEGORY_VALUES)[number] }) {
  const router = useRouter();
  const createClassified = trpc.classifieds.create.useMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<(typeof CLASSIFIED_CATEGORY_VALUES)[number]>(initialCategory);
  const [roomConfirmed, setRoomConfirmed] = useState(false);
  const isRoom = category === 'rooms';
  const [condition, setCondition] = useState<(typeof CLASSIFIED_CONDITION_VALUES)[number]>('used');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [uaeArea, setUaeArea] = useState<(typeof UAE_AREA_VALUES)[number] | ''>('');
  const [contactPhone, setContactPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const [video, setVideo] = useState<PendingVideo | null>(null);
  const [videoUploadPct, setVideoUploadPct] = useState<number | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const onAddPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFormError(null);

    const remaining = MAX_PHOTOS - photos.length;
    const toAdd = Array.from(files).slice(0, remaining);

    for (const file of toAdd) {
      if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
        setFormError('Only JPEG, PNG, GIF, or WebP images are supported.');
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setFormError('Each photo must be 2MB or smaller.');
        continue;
      }
      const dataBase64 = await fileToBase64(file);
      setPhotos((prev) => [...prev, { file, previewUrl: URL.createObjectURL(file), dataBase64, altText: '' }]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  // SEO Phase 5.2 task 3 -- "/classifieds/new requires alt on product
  // photos." Client-side mirror of the server's own per-photo
  // `altText.min(1)` requirement, checked before the round trip.
  const setPhotoAltText = (index: number, altText: string) => {
    setPhotos((prev) => prev.map((p, i) => (i === index ? { ...p, altText } : p)));
  };

  const onAddVideo = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setFormError(null);

    if (!(ACCEPTED_VIDEO_TYPES as readonly string[]).includes(file.type)) {
      setFormError('Only MP4 or WebM videos are supported.');
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setFormError('Video must be 30MB or smaller.');
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }

    try {
      const duration = await readVideoDuration(file);
      if (duration > MAX_VIDEO_SECONDS) {
        setFormError('Video must be 60 seconds or shorter.');
        if (videoInputRef.current) videoInputRef.current.value = '';
        return;
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not read this video file.');
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }

    setVideo({ file, previewUrl: URL.createObjectURL(file) });
  };

  const removeVideo = () => {
    setVideo(null);
    setVideoUploadPct(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2) {
      setFormError('Add a title.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.');
      return;
    }
    if (!uaeArea) {
      setFormError('Choose an area.');
      return;
    }
    if (contactPhone.trim().length < 6) {
      setFormError('Add a contact phone number.');
      return;
    }
    if (isRoom && !roomConfirmed) {
      setFormError('Please confirm the room rules.');
      return;
    }
    if (!consent) {
      setFormError('Please accept the Privacy Policy to continue.');
      return;
    }
    if (photos.some((p) => p.altText.trim().length === 0)) {
      setFormError('Add alt text describing each photo before posting.');
      return;
    }

    try {
      let videoUrl: string | undefined;
      if (video) {
        setVideoUploadPct(0);
        const uploaded = await uploadVideoWithProgress(video.file, setVideoUploadPct);
        videoUrl = uploaded.url;
      }

      const result = await createClassified.mutateAsync({
        title: title.trim(),
        category,
        condition,
        price: price ? Number(price) : undefined,
        description: description.trim(),
        uaeArea,
        contactPhone: contactPhone.trim(),
        photos: photos.map((p) => ({
          filename: p.file.name,
          contentType: p.file.type as (typeof ACCEPTED_TYPES)[number],
          dataBase64: p.dataBase64,
          altText: p.altText.trim(),
        })),
        videoUrl,
        roomConfirmed: isRoom ? roomConfirmed : undefined,
        consent: true,
      });
      router.push(`/classifieds/${result.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not post the listing. Check your inputs.');
    } finally {
      setVideoUploadPct(null);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>Category</Label>
          <Select value={category} onValueChange={(v) => v && setCategory(v as typeof category)}>
            <SelectTrigger aria-label="Category" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CLASSIFIED_CATEGORY_VALUES.map((c) => (
                <SelectItem key={c} value={c}>
                  {CLASSIFIED_CATEGORY_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className={isRoom ? 'hidden' : 'flex flex-col gap-1.5'}>
          <Label>Condition</Label>
          <Select value={condition} onValueChange={(v) => v && setCondition(v as typeof condition)}>
            <SelectTrigger aria-label="Condition" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CLASSIFIED_CONDITION_VALUES.map((c) => (
                <SelectItem key={c} value={c}>
                  {CLASSIFIED_CONDITION_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="price">{isRoom ? 'Rent per month (AED, optional)' : 'Price (AED, optional)'}</Label>
          <Input id="price" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Leave blank if not applicable" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Area</Label>
          <Select value={uaeArea} onValueChange={(v) => v && setUaeArea(v as typeof uaeArea)}>
            <SelectTrigger aria-label="Area" className="w-full">
              <SelectValue placeholder="Choose an area" />
            </SelectTrigger>
            <SelectContent>
              {UAE_AREA_VALUES.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="contactPhone">Contact phone / WhatsApp</Label>
          <Input id="contactPhone" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} required />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={6} required />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="photos">Photos (up to {MAX_PHOTOS}, JPEG/PNG/GIF/WebP, 2MB each)</Label>
        {photos.length > 0 && (
          <div className="flex flex-col gap-2">
            {photos.map((p, i) => (
              <div key={p.previewUrl} className="flex items-center gap-2">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview before upload */}
                  <img
                    src={p.previewUrl}
                    alt={title.trim() ? `${title.trim()} - photo ${i + 1} preview` : `Photo ${i + 1} preview`}
                    className="h-full w-full object-cover"
                  />
                </div>
                {/* SEO Phase 5.2 task 3 -- required per photo, enforced
                    both here (submit blocked, see onSubmit) and
                    server-side (classifieds.create's own altText.min(1)). */}
                <div className="flex flex-1 flex-col gap-1">
                  <Label htmlFor={`photo-alt-${i}`} className="sr-only">
                    Alt text for photo {i + 1}
                  </Label>
                  <Input
                    id={`photo-alt-${i}`}
                    value={p.altText}
                    onChange={(e) => setPhotoAltText(i, e.target.value)}
                    placeholder={`Describe photo ${i + 1} (required, e.g. "Red leather sofa, front view")`}
                    maxLength={300}
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removePhoto(i)}
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/70"
                  aria-label={`Remove photo ${i + 1}`}
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        {photos.length < MAX_PHOTOS && (
          <Input
            id="photos"
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            multiple
            onChange={(e) => onAddPhotos(e.target.files)}
          />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="video">Video (optional, MP4/WebM, up to 30MB, 60 seconds)</Label>
        {video ? (
          <div className="flex items-center gap-3">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-black">
              <video src={video.previewUrl} muted className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={removeVideo}
                className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-background/80 text-foreground"
                aria-label="Remove video"
              >
                <X className="size-3" />
              </button>
            </div>
            <div className="flex flex-1 flex-col gap-1">
              <span className="truncate text-sm text-foreground/90">{video.file.name}</span>
              {videoUploadPct != null && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-gold transition-[width]" style={{ width: `${videoUploadPct}%` }} />
                </div>
              )}
            </div>
          </div>
        ) : (
          <Input
            id="video"
            ref={videoInputRef}
            type="file"
            accept={ACCEPTED_VIDEO_TYPES.join(',')}
            onChange={(e) => onAddVideo(e.target.files)}
          />
        )}
      </div>

      {isRoom && (
        <div className="rounded-xl border border-[#f2c14e] bg-[#fff8e1] p-4 text-sm text-[#4a3500]">
          <ul className="list-disc space-y-1 pl-5">{ROOM_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
          <p className="mt-2">{ROOM_REFUSED}</p>
          <label className="mt-3 flex min-h-11 items-center gap-2 font-semibold">
            <input id="room-confirm" type="checkbox" className="size-5" checked={roomConfirmed} onChange={(e) => setRoomConfirmed(e.target.checked)} /> I confirm all of this is true
          </label>
          <p>An admin checks the room before it appears.</p>
        </div>
      )}

      <ConsentCheckbox id="classified-consent" checked={consent} onChange={setConsent} purpose="to publish this listing, including my contact phone number" />

      {formError && <p role="alert" className="text-sm text-error">{formError}</p>}

      <Button
        type="submit"
        disabled={createClassified.isPending || videoUploadPct != null}
        className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
      >
        {videoUploadPct != null ? `Uploading video... ${videoUploadPct}%` : createClassified.isPending ? 'Posting...' : 'Post listing'}
      </Button>
    </form>
  );
}
