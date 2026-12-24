import path from 'node:path';

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
/** The only outside servers this app fetches a picture from: sign-in providers' profile photos and our own file storage. */
const PHOTO_HOSTS = ['googleusercontent.com', 'licdn.com'];

/** The file on disk behind an address this site produced, or null. Never leaves public/uploads. */
export function uploadDiskPath(url: string): string | null {
  if (!/^\/uploads\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(url)) return null;
  const abs = path.join(UPLOADS_DIR, url.slice('/uploads/'.length));
  return abs.startsWith(UPLOADS_DIR + path.sep) ? abs : null;
}

export function isTrustedPhotoUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.port || u.username) return false;
    if (process.env.R2_PUBLIC_URL && u.origin === new URL(process.env.R2_PUBLIC_URL).origin) return true;
    return PHOTO_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}
