import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import path from 'node:path';

// Next.js's production server (`next start`) only serves files that
// existed under public/ at boot — files the local-storage adapter writes
// afterward 404 until a restart (confirmed directly: a freshly-uploaded
// test file 404'd, then started returning 200 only after a PM2 restart).
// That's unworkable for real uploads, so this route handler shadows
// /uploads/* and reads straight off disk on every request instead of
// relying on Next's boot-time public-asset snapshot. App routes take
// precedence over the public-folder fallback, so this intercepts requests
// to files under public/uploads/ too — local-storage.ts's on-disk location
// doesn't need to change.
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

const PRIVATE_FOLDERS = new Set(['owner-id-documents', 'business-documents', 'verification', 'vault', 'resumes']);

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  // Classifieds Phase 7 — without a Range-aware response (below), Safari/
  // iOS in particular won't play <video> at all, not just fail to seek.
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const filePath = path.join(UPLOADS_DIR, ...segments);

  // Identity / licence / verification / vault documents are private (see @/lib/private-storage). Any legacy copy
  // still sitting under public/uploads must never be served, even before the migration script has moved it.
  if (PRIVATE_FOLDERS.has((path.relative(UPLOADS_DIR, filePath).split(path.sep)[0] ?? '').toLowerCase())) return new Response('Not found', { status: 404 });

  // Reject anything that resolves outside UPLOADS_DIR (path traversal).
  if (filePath !== UPLOADS_DIR && !filePath.startsWith(UPLOADS_DIR + path.sep)) {
    return new Response('Not found', { status: 404 });
  }

  let fileStat;
  try {
    fileStat = await stat(filePath);
    if (!fileStat.isFile()) return new Response('Not found', { status: 404 });
  } catch {
    return new Response('Not found', { status: 404 });
  }

  const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';

  // Range support — added for Classifieds Phase 7 video, but applies to
  // any file here. Photos never trigger it in practice (browsers don't
  // range-request images), so this changes nothing for the existing
  // gallery/avatar upload paths; it's what lets <video> seek at all, and
  // what Safari/iOS require just to start playback.
  const range = request.headers.get('range');
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const start = match?.[1] ? Number(match[1]) : 0;
    const end = match?.[2] ? Number(match[2]) : fileStat.size - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= fileStat.size) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${fileStat.size}` } });
    }

    const stream = createReadStream(filePath, { start, end });
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      status: 206,
      headers: {
        'Content-Type': contentType,
        'Content-Range': `bytes ${start}-${end}/${fileStat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(end - start + 1),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      },
    });
  }

  const stream = createReadStream(filePath);
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(fileStat.size),
      'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
    },
  });
}
