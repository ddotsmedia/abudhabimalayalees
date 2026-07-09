import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';

// Local-disk storage adapter — writes into public/uploads/, served
// directly by Next.js's static file handling (same bind-mounted-volume
// pattern already proven on the old site at
// /root/abudhabi-malayalees/uploads/). No credentials needed, so this is
// always "configured"; it's the default STORAGE_DRIVER (see @/lib/storage)
// while Cloudflare R2 stays deferred (no payment method on the account —
// see BLOCKERS.md Phase 6 quick fix).
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

export function isLocalStorageConfigured(): boolean {
  return true;
}

// Downloads a remote image (e.g. a legacy hotlink) and writes it to
// public/uploads/<key>. Mirrors uploadRemoteImageToR2's signature so
// callers can switch drivers without changing call sites.
export async function uploadRemoteImageToLocal(sourceUrl: string, key: string): Promise<string> {
  const res = await fetch(sourceUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${sourceUrl}: ${res.status} ${res.statusText}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());

  const destPath = path.join(UPLOADS_DIR, key);
  await mkdir(path.dirname(destPath), { recursive: true });
  await writeFile(destPath, buffer);

  return `/uploads/${key}`;
}

// Writes raw bytes (e.g. an admin's browser upload, decoded from base64)
// directly to public/uploads/<key>. Mirrors uploadBufferToR2's signature.
export async function uploadBufferToLocal(buffer: Buffer, key: string): Promise<string> {
  const destPath = path.join(UPLOADS_DIR, key);
  await mkdir(path.dirname(destPath), { recursive: true });
  await writeFile(destPath, buffer);

  return `/uploads/${key}`;
}

// Best-effort delete for admin "remove image" flows. Only acts on URLs this
// adapter itself produced (starts with /uploads/); anything else (a legacy
// hotlink, a URL from a different driver) is silently left alone — deleting
// a DB row must never fail because the file behind it isn't ours to manage.
// Resolves and re-checks the path stays inside UPLOADS_DIR before unlinking,
// same traversal guard as the read route handler.
export async function deleteLocalFileIfOwned(url: string): Promise<void> {
  if (!url.startsWith('/uploads/')) return;

  const relative = url.slice('/uploads/'.length);
  const filePath = path.join(UPLOADS_DIR, relative);
  if (filePath !== UPLOADS_DIR && !filePath.startsWith(UPLOADS_DIR + path.sep)) return;

  try {
    await unlink(filePath);
  } catch {
    // Missing file, permission issue, etc. — not fatal to the admin action.
  }
}
