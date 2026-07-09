import { isR2Configured, uploadRemoteImageToR2 } from '@/lib/r2';
import { isLocalStorageConfigured, uploadRemoteImageToLocal } from '@/lib/local-storage';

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
