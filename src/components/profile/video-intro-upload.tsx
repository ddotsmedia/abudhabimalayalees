'use client';

import { useRef, useState } from 'react';
import { Loader2, UploadCloud, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { VideoIntroPlayer } from '@/components/profile/video-intro-player';

// Profile Enhancement Phase 2.1 tasks 2/4 — same client-side validation
// + XHR-with-progress + canvas-thumbnail-capture technique as Business
// Directory Phase 6.3's business-video-upload.tsx (the established
// precedent for every video upload in this app). Duration can't be
// re-checked server-side at all (no ffprobe on the VPS, disclosed on
// the upload route).
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const RECOMMENDED_MAX_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 60;
const THUMBNAIL_SEEK_SECONDS = 5;
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'] as const;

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

// Task 4's "auto-generate thumbnail at 5sec" — seeks to 5s (or half the
// clip if shorter than 5s) rather than Business Directory's own
// near-0s capture, everything else identical: hidden <video>, seek,
// draw to <canvas>, export JPEG. Resolves `null` (not a rejection) on
// any failure — a missing poster should never block the actual upload.
function captureVideoThumbnail(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => URL.revokeObjectURL(video.src);

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(THUMBNAIL_SEEK_SECONDS, video.duration / 2);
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

function uploadVideoWithProgress(file: File, thumbnail: Blob | null, onProgress: (pct: number) => void): Promise<{ url: string; thumbnailUrl: string | null }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/members/upload-video-intro');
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

// Task 5's "opens phone/desktop video recorder" — the standard
// `capture` attribute on a file input, which triggers the native
// camera/recorder UI on mobile browsers (desktop falls back to a plain
// file picker, since there's no universal browser API for "open the
// OS's own recorder" outside mobile's `capture` hint). A custom in-page
// MediaRecorder-based capture widget would be a much bigger feature —
// same "use the platform's own capability, don't build a bespoke
// capture UI" reasoning as PhotoCropModal's own plain file input. See
// BLOCKERS.md.
export function VideoIntroUpload({
  videoUrl,
  videoThumbnailUrl,
  onSaved,
}: {
  videoUrl: string | null;
  videoThumbnailUrl: string | null;
  onSaved: () => void;
}) {
  const uploadVideoIntro = trpc.members.uploadVideoIntro.useMutation({ onSuccess: onSaved });
  const deleteVideoIntro = trpc.members.deleteVideoIntro.useMutation({ onSuccess: onSaved });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingDuration, setPendingDuration] = useState<number | null>(null);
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
        setError('Video must be 60 seconds or shorter.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      setPendingDuration(Math.round(duration));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this video file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setPendingFile(file);
  };

  const onUpload = async () => {
    if (!pendingFile || pendingDuration == null) return;
    setError(null);
    try {
      setUploadPct(0);
      const thumbnail = await captureVideoThumbnail(pendingFile);
      const uploaded = await uploadVideoWithProgress(pendingFile, thumbnail, setUploadPct);
      await uploadVideoIntro.mutateAsync({
        videoUrl: uploaded.url,
        videoThumbnailUrl: uploaded.thumbnailUrl ?? undefined,
        durationSeconds: pendingDuration,
      });
      setPendingFile(null);
      setPendingDuration(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload video.');
    } finally {
      setUploadPct(null);
    }
  };

  const onCancelPending = () => {
    setPendingFile(null);
    setPendingDuration(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onRemove = async () => {
    setError(null);
    try {
      await deleteVideoIntro.mutateAsync();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove video.');
    }
  };

  return (
    <div id="video-intro" className="flex flex-col gap-3">
      {videoUrl && !pendingFile && <VideoIntroPlayer videoUrl={videoUrl} videoThumbnailUrl={videoThumbnailUrl} />}

      {!pendingFile ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border p-6 text-center transition-colors hover:border-gold/60"
        >
          <UploadCloud className="size-8 text-text-secondary" strokeWidth={1.5} />
          <p className="text-sm text-text-secondary">
            {videoUrl ? 'Click to replace your video intro' : 'Add Video Intro'} (MP4/WebM, up to 50MB, 60 seconds or shorter)
          </p>
          <p className="text-xs text-text-secondary">Under 15MB loads fastest on mobile.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm text-foreground/90">
              {pendingFile.name} ({pendingDuration}s)
            </span>
            <button type="button" onClick={onCancelPending} aria-label="Cancel" className="shrink-0 text-text-secondary hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>
          {pendingFile.size > RECOMMENDED_MAX_BYTES && (
            <p className="text-xs text-blue-600">
              This video is over 15MB — a shorter or lower-resolution clip will load faster for visitors.
            </p>
          )}
          {uploadPct != null && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full bg-gold transition-[width]" style={{ width: `${uploadPct}%` }} />
            </div>
          )}
          <Button
            type="button"
            disabled={uploadVideoIntro.isPending || uploadPct != null}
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
        capture="user"
        className="hidden"
        onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
      />

      {videoUrl && !pendingFile && (
        <Button type="button" variant="outline" size="sm" onClick={onRemove} disabled={deleteVideoIntro.isPending} className="self-start">
          {deleteVideoIntro.isPending ? 'Removing...' : 'Remove video'}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
