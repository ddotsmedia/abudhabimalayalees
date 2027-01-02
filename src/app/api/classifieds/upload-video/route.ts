import { rememberUpload } from '@/lib/upload-owner';
import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { uploadBuffer } from '@/lib/storage';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Classifieds Phase 7 — video upload goes through this dedicated route
// handler instead of tRPC's inline-base64 pattern used for photos (see
// classifieds.ts `create`). A 30MB video base64-encoded balloons to ~41MB,
// over this site's Nginx client_max_body_size (16M) — raw multipart skips
// that ~1.37x expansion, keeping the wire size close to the real 30MB cap.
// See BLOCKERS.md for the Nginx limit itself, which still needs raising
// before this can accept a real 30MB upload end-to-end.
const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

// Generous but non-zero — this endpoint sits outside classifieds.create's
// own 5/24h rate limit (a video can be uploaded before the listing is
// ever submitted), so it needs its own budget rather than being
// unlimited. Keyed by userId since callers are always authenticated here.
const UPLOAD_LIMIT = 10;
const UPLOAD_WINDOW_SECONDS = 24 * 60 * 60;

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const rateLimit = await checkRateLimit(`classifieds:video-upload:user:${session.user.id}`, UPLOAD_LIMIT, UPLOAD_WINDOW_SECONDS);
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
  // Duration isn't re-checked here — there's no ffprobe (or any media
  // library) on the VPS, so a real duration check only exists client-side
  // (see post-classified-form.tsx). Size and mime type are the only
  // things this endpoint can actually enforce server-side.
  if (file.size > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: 'Video must be 30MB or smaller.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `classifieds/${randomUUID()}.${ext}`;
  const url = await uploadBuffer(buffer, key, file.type);

  await rememberUpload(session.user.id, url);
  return NextResponse.json({ url });
}
