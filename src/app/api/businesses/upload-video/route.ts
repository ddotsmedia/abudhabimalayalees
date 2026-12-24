import { rememberUpload } from '@/lib/upload-owner';
import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { uploadBuffer } from '@/lib/storage';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Registration Phase 6.3 — same dedicated-route pattern as Classifieds
// Phase 7's `/api/classifieds/upload-video` (see that route + BLOCKERS.md
// #102): a 50MB video base64-encoded would balloon to ~68MB, well past
// even this site's just-raised 55M Nginx `client_max_body_size` (was
// 35M — raised specifically for this phase's 50MB cap, with the user's
// explicit sign-off, same as the original 35M raise). Raw
// `multipart/form-data` avoids that expansion entirely. This route has
// no awareness of *which* business a video belongs to (same as the
// classifieds route) — that association is made by businesses.uploadVideo
// afterward, which is also where ownership is actually enforced.
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

// Own rate-limit budget, separate from classifieds' — this endpoint sits
// outside businesses.uploadVideo's own call pattern (a video can be
// uploaded, abandoned, and re-uploaded before ever being saved to a
// business), so it needs its own ceiling rather than being unlimited.
const UPLOAD_LIMIT = 10;
const UPLOAD_WINDOW_SECONDS = 24 * 60 * 60;

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const rateLimit = await checkRateLimit(`businesses:video-upload:user:${session.user.id}`, UPLOAD_LIMIT, UPLOAD_WINDOW_SECONDS);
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
  // Duration isn't re-checked here — no ffprobe (or any media library)
  // exists on this VPS, same disclosed limitation as the classifieds
  // route; a real duration check only exists client-side (see
  // business-video-upload.tsx). Size and MIME type are the only things
  // this endpoint can actually enforce server-side.
  if (file.size > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: 'Video must be 50MB or smaller.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `businesses/videos/${randomUUID()}.${ext}`;
  const url = await uploadBuffer(buffer, key, file.type);

  // Optimization Phase 2 task 4 — the client (business-video-upload.tsx)
  // captures the video's first frame into a JPEG via a hidden <video>+
  // <canvas> (there's no ffmpeg on this VPS to do it server-side, same
  // disclosed gap as the duration check above) and sends it alongside
  // the video in the same multipart request. Optional: an older client
  // build, or a browser where the canvas capture failed, simply omits
  // it — the business keeps playing without a poster, not a hard error.
  const thumbnailFile = form.get('thumbnail');
  let thumbnailUrl: string | null = null;
  if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
    const thumbnailBuffer = Buffer.from(await thumbnailFile.arrayBuffer());
    const thumbnailKey = `businesses/videos/${randomUUID()}-poster.jpg`;
    // Goes through the same uploadBuffer entry point as every other
    // image in this app, so it gets this phase's own compression too.
    thumbnailUrl = await uploadBuffer(thumbnailBuffer, thumbnailKey, 'image/jpeg');
  }

  await rememberUpload(session.user.id, url, thumbnailUrl);
  return NextResponse.json({ url, thumbnailUrl });
}
