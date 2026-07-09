import { readFile, stat } from 'node:fs/promises';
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

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const filePath = path.join(UPLOADS_DIR, ...segments);

  // Reject anything that resolves outside UPLOADS_DIR (path traversal).
  if (filePath !== UPLOADS_DIR && !filePath.startsWith(UPLOADS_DIR + path.sep)) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) return new Response('Not found', { status: 404 });

    const data = await readFile(filePath);
    const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';

    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
