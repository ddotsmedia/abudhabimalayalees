import { rememberUpload } from '@/lib/upload-owner';
import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { uploadBuffer } from '@/lib/storage';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Profile Enhancement Phase 2.1 — same dedicated raw-multipart-route
// pattern as Business Directory Phase 6.3's `/api/businesses/upload-video`
// and Classifieds Phase 7's `/api/classifieds/upload-video`: a 50MB
// video base64-encoded through tRPC/superjson would balloon to ~68MB,
// well past even this site's own already-raised 55M Nginx
// `client_max_body_size` (raised for the businesses phase, already
// covers this task's own 50MB cap with headroom — no further Nginx
// change needed). Raw `multipart/form-data` avoids that expansion
// entirely. No FFmpeg transcode happens here (or anywhere on this VPS
// — confirmed absent, user explicitly chose to match the two prior
// video-upload phases' own "store as-is" precedent rather than add a
// new ~80MB dependency and per-upload CPU cost on a VPS shared with
// several other projects). See BLOCKERS.md.
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

const UPLOAD_LIMIT = 10;
const UPLOAD_WINDOW_SECONDS = 24 * 60 * 60;

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const rateLimit = await checkRateLimit(`members:video-intro-upload:user:${session.user.id}`, UPLOAD_LIMIT, UPLOAD_WINDOW_SECONDS);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: `Too many video uploads for now. Try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` },
      { status: 429 }
    );
  }

  const form = await request.formData();
  const file = form.get('video');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No video file provided.' }, { status: 400 });
  }

  const ext = MIME_TO_EXT[file.type];
  if (!ext) {
    return NextResponse.json({ error: 'Only MP4 or WebM videos are supported.' }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: 'The video file is empty.' }, { status: 400 });
  }
  // Task 2's "max 60 seconds" isn't re-checked here — no ffprobe (or any
  // media library) exists on this VPS, same disclosed limitation as the
  // two prior video-upload routes; duration is only ever validated
  // client-side (see video-intro-upload.tsx). Size and MIME type are the
  // only things this endpoint can actually enforce server-side.
  if (file.size > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: 'Video must be 50MB or smaller.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `members/videos/${randomUUID()}.${ext}`;
  const url = await uploadBuffer(buffer, key, file.type);

  // Task 4's "auto-generate thumbnail at 5sec" — captured client-side via
  // a hidden <video>+<canvas> seek-and-draw (no ffmpeg to do it
  // server-side, same gap as duration above) and sent alongside the
  // video in the same multipart request. Optional: a failed capture
  // simply omits it rather than blocking the whole upload.
  const thumbnailFile = form.get('thumbnail');
  let thumbnailUrl: string | null = null;
  if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
    const thumbnailBuffer = Buffer.from(await thumbnailFile.arrayBuffer());
    const thumbnailKey = `members/videos/${randomUUID()}-poster.jpg`;
    thumbnailUrl = await uploadBuffer(thumbnailBuffer, thumbnailKey, 'image/jpeg');
  }

  await rememberUpload(session.user.id, url, thumbnailUrl);
  return NextResponse.json({ url, thumbnailUrl });
}
