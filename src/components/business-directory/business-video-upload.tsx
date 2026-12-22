'use client';

import { useRef, useState } from 'react';
import { Loader2, UploadCloud, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { BusinessVideoPlayer } from '@/components/business-directory/business-video-player';

// Mirrors the caps enforced server-side in POST /api/businesses/upload-video
// — checked here first purely to avoid wasting upload bandwidth on a file
// the server will reject anyway (same reasoning as
// post-classified-form.tsx's own identical comment). Duration can't be
// re-checked server-side at all (no ffprobe on the VPS).
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 120;
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'] as const;

// Reads video duration by loading it into a detached <video> element — no
// upload involved, just decoding local metadata via loadedmetadata. Same
// technique as post-classified-form.tsx (Classifieds Phase 7).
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

// Optimization Phase 2 task 4 — no ffmpeg on this VPS (same gap
// `readVideoDuration`'s own comment discloses), so the video's first
// frame is captured client-side instead: load it into a detached
// <video>, seek a fraction of a second in (seeking to exactly 0 can
// yield a black/undecoded frame in some browsers), then draw that
// frame to a same-size <canvas> and export it as a JPEG Blob. Resolves
// `null` — not a rejection — on any failure, since a missing poster
// should never block the actual video upload.
function captureVideoThumbnail(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => URL.revokeObjectURL(video.src);

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(0.1, video.duration / 2);
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx || canvas.width === 0 || canvas.height === 0) {
          cleanup();
          resolve(null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            cleanup();
            resolve(blob);
          },
          'image/jpeg',
          0.8
        );
      } catch {
        cleanup();
        resolve(null);
      }
    };
    video.onerror = () => {
      cleanup();
      resolve(null);
    };
    video.src = URL.createObjectURL(file);
  });
}

// XHR, not fetch — the only reasonably simple way to get real upload
// progress events in the browser, needed for task 4's progress bar.
function uploadVideoWithProgress(
  file: File,
  thumbnail: Blob | null,
  onProgress: (pct: number) => void
): Promise<{ url: string; thumbnailUrl: string | null }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/businesses/upload-video');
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
    if (thumbnail) form.append('thumbnail', thumbnail, 'poster.jpg');
    xhr.send(form);
  });
}

// Registration Phase 6.3 task 3 — embedded per-business on
// /business-register (task 3's own "video upload (optional)"), one
// section per business card, same placement pattern as
// CoverImageSection/LicenseUploadSection above it.
export function BusinessVideoUpload({
  businessId,
  videoUrl,
  videoTitle,
  videoDescription,
  videoThumbnailUrl,
  onSaved,
}: {
  businessId: string;
  videoUrl: string | null;
  videoTitle: string | null;
  videoDescription: string | null;
  videoThumbnailUrl: string | null;
  onSaved: () => void;
}) {
  const uploadVideo = trpc.businesses.uploadVideo.useMutation({ onSuccess: onSaved });
  const removeVideo = trpc.businesses.removeVideo.useMutation({ onSuccess: onSaved });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [title, setTitle] = useState(videoTitle ?? '');
  const [description, setDescription] = useState(videoDescription ?? '');
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onPickFile = async (file: File | null) => {
    setError(null);
    if (!file) return;

    if (!(ACCEPTED_VIDEO_TYPES as readonly string[]).includes(file.type)) {
      setError('Only MP4 or WebM videos are supported.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError('Video must be 50MB or smaller.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const duration = await readVideoDuration(file);
      if (duration > MAX_VIDEO_SECONDS) {
        setError('Video must be 2 minutes or shorter.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this video file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setPendingFile(file);
  };

  const onUpload = async () => {
    if (!pendingFile) return;
    setError(null);
    try {
      setUploadPct(0);
      // Best-effort — a failed capture (e.g. an unsupported codec) resolves
      // `null`, not a rejection, so it never blocks the actual video upload.
      const thumbnail = await captureVideoThumbnail(pendingFile);
      const uploaded = await uploadVideoWithProgress(pendingFile, thumbnail, setUploadPct);
      await uploadVideo.mutateAsync({
        businessId,
        videoUrl: uploaded.url,
        videoTitle: title.trim() || undefined,
        videoDescription: description.trim() || undefined,
        videoThumbnailUrl: uploaded.thumbnailUrl ?? undefined,
      });
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload video.');
    } finally {
      setUploadPct(null);
    }
  };

  const onCancelPending = () => {
    setPendingFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onRemove = async () => {
    setError(null);
    try {
      await removeVideo.mutateAsync({ businessId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove video.');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Label>Intro video (optional)</Label>

      {videoUrl && !pendingFile && (
        <BusinessVideoPlayer videoUrl={videoUrl} videoTitle={videoTitle} videoDescription={videoDescription} videoThumbnailUrl={videoThumbnailUrl} />
      )}

      {!pendingFile ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border p-6 text-center transition-colors hover:border-gold/60"
        >
          <UploadCloud className="size-8 text-text-secondary" strokeWidth={1.5} />
          <p className="text-sm text-text-secondary">
            Click to browse (MP4/WebM, up to 50MB, 2 minutes or shorter)
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm text-foreground/90">{pendingFile.name}</span>
            <button type="button" onClick={onCancelPending} aria-label="Cancel" className="shrink-0 text-text-secondary hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="videoTitle">Title (optional)</Label>
            <Input id="videoTitle" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="videoDescription">Description (optional)</Label>
            <Input id="videoDescription" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
          </div>
          {uploadPct != null && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full bg-gold transition-[width]" style={{ width: `${uploadPct}%` }} />
            </div>
          )}
          <Button
            type="button"
            disabled={uploadVideo.isPending || uploadPct != null}
            onClick={onUpload}
            className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
          >
            {uploadPct != null ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Uploading... {uploadPct}%
              </>
            ) : (
              'Save video'
            )}
          </Button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_VIDEO_TYPES.join(',')}
        className="hidden"
        onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
      />

      {videoUrl && !pendingFile && (
        <Button type="button" variant="outline" size="sm" onClick={onRemove} disabled={removeVideo.isPending} className="self-start">
          {removeVideo.isPending ? 'Removing...' : 'Remove video'}
        </Button>
      )}
      {error && <p className="text-sm text-error">{error}</p>}
    </div>
  );
}
