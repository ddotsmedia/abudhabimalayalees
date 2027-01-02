import { isR2Configured, uploadRemoteImageToR2, uploadBufferToR2 } from '@/lib/r2';
import {
  isLocalStorageConfigured,
  uploadRemoteImageToLocal,
  uploadBufferToLocal,
  deleteLocalFileIfOwned,
} from '@/lib/local-storage';
import { compressImage, isCompressibleImage } from '@/lib/image-processing';

// Selects the file-storage backend via STORAGE_DRIVER ('local' | 'r2').
// Defaults to 'local' — no Cloudflare payment method is on the account
// yet, so R2 stays deferred indefinitely (see BLOCKERS.md). The r2.ts
// code path is untouched and still works the moment STORAGE_DRIVER=r2 and
// real R2 credentials are set; this module just decides which adapter a
// caller gets without either adapter knowing about the other.
type StorageDriver = 'local' | 'r2';

function getDriver(): StorageDriver {
  return process.env.STORAGE_DRIVER === 'r2' ? 'r2' : 'local';
}

export function isStorageConfigured(): boolean {
  return getDriver() === 'r2' ? isR2Configured() : isLocalStorageConfigured();
}

// Optimization Phase 2 — task 5's "if R2 available, offload images to
// R2 for faster delivery; otherwise stick to local disk" is already
// exactly what `getDriver()` above does, driven by the pre-existing
// STORAGE_DRIVER + R2 credential env vars — no new code was needed for
// that half of the task, since this driver-agnostic layer was already
// built for this exact swap (see the module comment).
//
// Not compressed here (unlike `uploadBuffer` below) — this path fetches
// an admin-provided/legacy-migration URL with no declared content type
// to gate on cheaply, and it's a rare, admin-only import path rather
// than the regular-user upload flow task 1 is really about. Flagged as
// a real, disclosed scope cut, not an oversight — see BLOCKERS.md.
export async function uploadRemoteImage(sourceUrl: string, key: string): Promise<string> {
  const driver = getDriver();
  if (driver === 'r2') {
    if (!isR2Configured()) {
      throw new Error('STORAGE_DRIVER=r2 but R2 credentials are not configured');
    }
    return uploadRemoteImageToR2(sourceUrl, key);
  }
  return uploadRemoteImageToLocal(sourceUrl, key);
}

// For admin browser uploads (Phase 7) — raw bytes rather than a remote URL.
export async function uploadBuffer(buffer: Buffer, key: string, contentType: string): Promise<string> {
  const processedBuffer = isCompressibleImage(contentType) ? await compressImage(buffer, key.startsWith('tour-scenes/') ? 4096 : undefined) : buffer;

  const driver = getDriver();
  if (driver === 'r2') {
    if (!isR2Configured()) {
      throw new Error('STORAGE_DRIVER=r2 but R2 credentials are not configured');
    }
    return uploadBufferToR2(processedBuffer, key, contentType);
  }
  return uploadBufferToLocal(processedBuffer, key);
}

// Best-effort cleanup when an admin deletes a record — only the local
// driver currently supports this (see @/lib/local-storage); a no-op for
// R2/hotlink URLs is intentional, not a gap to close here.
// With `folder`, only a file in that upload folder is removed: use it when the saved address may have come from a person.
export async function deleteStoredFile(url: string, folder = ''): Promise<void> {
  if (!url.startsWith(`/uploads/${folder}`) || url.includes('..')) return;
  await deleteLocalFileIfOwned(url);
}

// Extracts a file extension from just the last path segment of a URL, not
// naively splitting the whole string on "." — a source URL like
// https://images.unsplash.com/photo-XYZ?w=600 has a "." in the domain but
// no extension in the path at all, so blindly taking text after the last
// "." in the full string can grab "com" and even swallow a "/" from the
// path (produces a broken nested-directory key). Falls back to "jpg".
export function guessImageExtension(url: string): string {
  try {
    const last = new URL(url).pathname.split('/').pop() ?? '';
    const match = /\.([a-zA-Z0-9]+)$/.exec(last);
    return match ? match[1].toLowerCase() : 'jpg';
  } catch {
    return 'jpg';
  }
}
