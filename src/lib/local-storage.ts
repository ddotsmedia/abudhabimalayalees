import { mkdir, writeFile } from 'node:fs/promises';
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
