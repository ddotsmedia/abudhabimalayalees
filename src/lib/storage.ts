import { isR2Configured, uploadRemoteImageToR2, uploadBufferToR2 } from '@/lib/r2';
import {
  isLocalStorageConfigured,
  uploadRemoteImageToLocal,
  uploadBufferToLocal,
  deleteLocalFileIfOwned,
} from '@/lib/local-storage';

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
  const driver = getDriver();
  if (driver === 'r2') {
    if (!isR2Configured()) {
      throw new Error('STORAGE_DRIVER=r2 but R2 credentials are not configured');
    }
    return uploadBufferToR2(buffer, key, contentType);
  }
  return uploadBufferToLocal(buffer, key);
}

// Best-effort cleanup when an admin deletes a record — only the local
// driver currently supports this (see @/lib/local-storage); a no-op for
// R2/hotlink URLs is intentional, not a gap to close here.
export async function deleteStoredFile(url: string): Promise<void> {
  await deleteLocalFileIfOwned(url);
}
