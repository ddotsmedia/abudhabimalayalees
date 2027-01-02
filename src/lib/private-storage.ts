import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { compressImage } from '@/lib/image-processing';
import path from 'node:path';

// Private document storage: ID copies, licences, verification documents and vault files.
// Files live OUTSIDE public/ (PRIVATE_UPLOADS_DIR, a separate volume that nginx never serves) and are
// only reachable through /api/private-files/... with a short-lived HMAC-signed URL bound to the viewer.
// DB columns hold an opaque reference "private:<folder>/<random>.<ext>", never a URL.

export const PRIVATE_PREFIX = 'private:';
// In production the directory MUST be configured (a mounted volume); silently writing into the container filesystem would lose files on redeploy.
if (process.env.NODE_ENV === 'production' && !process.env.PRIVATE_UPLOADS_DIR && process.env.NEXT_PHASE !== 'phase-production-build') console.error('[private-storage] PRIVATE_UPLOADS_DIR is not set; private uploads will be rejected');
const PRIVATE_DIR = path.resolve(process.env.PRIVATE_UPLOADS_DIR || path.join(process.cwd(), 'private-uploads'));
const PRIVATE_CONFIGURED = !!process.env.PRIVATE_UPLOADS_DIR || process.env.NODE_ENV !== 'production';
export const SIGNED_URL_TTL_SECONDS = 5 * 60;

export type DetectedType = { mime: string; ext: string };

/** Detects the real file type from the bytes (never from the client's filename or declared type). */
export function detectFileType(buf: Buffer): DetectedType | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  if (buf.length >= 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  if (buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-') return { mime: 'application/pdf', ext: 'pdf' };
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return { mime: MIME_DOC, ext: 'doc' };
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04 && isSafeDocx(buf)) return { mime: MIME_DOCX, ext: 'docx' };
  return null;
}

export const MIME_DOC = 'application/msword';
export const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const MAX_LEGACY_DOC_BYTES = 10 * 1024 * 1024;

/** Lists the entry names from the ZIP central directory (names are stored uncompressed). null = not a well-formed zip. */
function zipEntryNames(buf: Buffer): string[] | null {
  const minEocd = 22;
  let eocd = -1;
  for (let i = buf.length - minEocd; i >= Math.max(0, buf.length - minEocd - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return null;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const names: string[] = [];
  for (let n = 0; n < count; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) return null;
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    if (p + 46 + nameLen > buf.length) return null;
    names.push(buf.subarray(p + 46, p + 46 + nameLen).toString('utf8'));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return names;
}

/** A real .docx: a zip containing [Content_Types].xml and word/document.xml and NO macro payload (.docm / vbaProject.bin). */
function isSafeDocx(buf: Buffer): boolean {
  try {
    const names = zipEntryNames(buf);
    if (!names) return false;
    const lower = names.map((n) => n.toLowerCase());
    if (!names.includes('[Content_Types].xml') || !names.includes('word/document.xml')) return false;
    if (lower.some((n) => n.endsWith('vbaproject.bin') || n.endsWith('.docm') || n.includes('vbadata'))) return false;
    return true;
  } catch {
    return false;
  }
}

export class PrivateUploadError extends Error {
  constructor(message: string, public status: 400 | 413 = 400) {
    super(message);
  }
}

const SAFE_FOLDER = /^[a-z0-9-]{1,40}$/;

/** Validates (size, magic bytes, allowed types) and stores the file under a random name. Returns the opaque ref. */
export async function savePrivateFile(buffer: Buffer, opts: { folder: string; maxBytes: number; allowed: readonly string[] }): Promise<{ ref: string; mime: string }> {
  if (!SAFE_FOLDER.test(opts.folder)) throw new Error('invalid private folder');
  if (!PRIVATE_CONFIGURED) throw new Error('PRIVATE_UPLOADS_DIR is not configured');
  if (buffer.length === 0) throw new PrivateUploadError('The file is empty.');
  if (buffer.length > opts.maxBytes) throw new PrivateUploadError(`File must be ${Math.round(opts.maxBytes / 1024 / 1024)}MB or smaller.`, 413);
  const type = detectFileType(buffer);
  if (!type || !opts.allowed.includes(type.mime)) throw new PrivateUploadError('Unsupported file type (macro-enabled and unrecognised files are rejected).');
  if (type.mime === MIME_DOC && buffer.length > MAX_LEGACY_DOC_BYTES) throw new PrivateUploadError('Legacy .doc files must be under 10MB.', 413);
  const name = `${randomUUID()}.${type.ext}`;
  const dir = path.join(PRIVATE_DIR, opts.folder);
  await mkdir(dir, { recursive: true });
  // Scans and photos are stored at the same 1MB ceiling as public pictures; other documents are kept as sent.
  const stored = type.mime === 'image/jpeg' || type.mime === 'image/png' || type.mime === 'image/webp' ? await compressImage(buffer) : buffer;
  await writeFile(path.join(dir, name), stored, { mode: 0o600 });
  return { ref: `${PRIVATE_PREFIX}${opts.folder}/${name}`, mime: type.mime };
}

export const isPrivateRef = (v: string | null | undefined): v is string => !!v && v.startsWith(PRIVATE_PREFIX);

/** Resolves a ref (or a path segment list) to an absolute path, or null if it escapes PRIVATE_DIR. */
export function resolvePrivatePath(refOrPath: string): string | null {
  const rel = refOrPath.startsWith(PRIVATE_PREFIX) ? refOrPath.slice(PRIVATE_PREFIX.length) : refOrPath;
  if (!/^[a-z0-9-]+\/[A-Za-z0-9._-]+$/.test(rel) || rel.includes('..')) return null;
  const abs = path.join(PRIVATE_DIR, rel);
  return abs.startsWith(PRIVATE_DIR + path.sep) ? abs : null;
}

export async function readPrivateFile(ref: string): Promise<{ data: Buffer; type: DetectedType } | null> {
  const abs = resolvePrivatePath(ref);
  if (!abs) return null;
  try {
    if (!(await stat(abs)).isFile()) return null;
    const data = await readFile(abs);
    const type = detectFileType(data);
    return type ? { data, type } : null;
  } catch {
    return null;
  }
}

export async function deletePrivateFile(ref: string | null | undefined): Promise<void> {
  if (!isPrivateRef(ref)) return;
  const abs = resolvePrivatePath(ref);
  if (abs) await unlink(abs).catch(() => undefined);
}

function secret(): string {
  const s = process.env.BETTER_AUTH_SECRET;
  if (!s) throw new Error('BETTER_AUTH_SECRET is required to sign private file URLs');
  return `private-files:${s}`;
}
const sign = (rel: string, userId: string, exp: number) => createHmac('sha256', secret()).update(`${rel}|${userId}|${exp}`).digest('hex');

/** Short-lived URL valid only for `userId`. Call ONLY after the caller has been authorised (owner or admin). */
export function signedPrivateUrl(ref: string | null | undefined, userId: string): string | null {
  if (!ref) return null;
  if (!isPrivateRef(ref)) return ref; // legacy public URL not yet migrated
  const rel = ref.slice(PRIVATE_PREFIX.length);
  const exp = Math.floor(Date.now() / 1000) + SIGNED_URL_TTL_SECONDS;
  return `/api/private-files/${rel}?exp=${exp}&sig=${sign(rel, userId, exp)}`;
}

export function verifySignature(rel: string, userId: string, exp: number, sig: string): boolean {
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(sign(rel, userId, exp));
  const got = Buffer.from(sig);
  return expected.length === got.length && timingSafeEqual(expected, got);
}
