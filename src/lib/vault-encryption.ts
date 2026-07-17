import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

// Registration Phase 4.4 — AES-256-GCM via Node's own built-in `crypto`
// rather than adding crypto-js/tweetnacl as a new dependency: node:crypto
// is already a standard, audited implementation shipped with the runtime
// this app already runs on, and this codebase has consistently preferred
// reusing what's already there over adding a new dependency for something
// the platform already provides (see storage.ts's local-vs-R2 split, or
// email.ts's extraction instead of a new mailer lib). See BLOCKERS.md.
const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;

let cachedKey: { key: Buffer; keyId: string } | null = null;

// Loads VAULT_ENCRYPTION_KEY (base64, must decode to 32 bytes) once per
// process. If unset, generates a random process-lifetime key so the
// feature still works out of the box rather than hard-failing every vault
// call — but this is a real, disclosed limitation, not a safe default:
// anything encrypted with a generated key becomes permanently
// undecryptable the moment the process restarts (PM2 restart, deploy,
// crash). See BLOCKERS.md — set a real VAULT_ENCRYPTION_KEY
// (`openssl rand -base64 32`) before this holds anything that matters.
function getKey(): { key: Buffer; keyId: string } {
  if (cachedKey) return cachedKey;

  const envKey = process.env.VAULT_ENCRYPTION_KEY;
  let key: Buffer;
  if (envKey) {
    key = Buffer.from(envKey, 'base64');
    if (key.length !== 32) {
      throw new Error('VAULT_ENCRYPTION_KEY must be base64 and decode to exactly 32 bytes (e.g. `openssl rand -base64 32`)');
    }
  } else {
    console.warn(
      '[vault-encryption] VAULT_ENCRYPTION_KEY is not set — using a random, process-lifetime-only key. ' +
        'Documents encrypted with it become permanently undecryptable after the next restart. ' +
        'Set VAULT_ENCRYPTION_KEY (openssl rand -base64 32) before relying on this for real documents.'
    );
    key = randomBytes(32);
  }

  const keyId = createHash('sha256').update(key).digest('hex').slice(0, 16);
  cachedKey = { key, keyId };
  return cachedKey;
}

// `ciphertext` packs iv/authTag/data as base64 segments joined by ':' —
// self-contained, so decryptVaultString needs no side-channel state.
export function encryptVaultString(plaintext: string): { ciphertext: string; keyId: string } {
  const { key, keyId } = getKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`,
    keyId,
  };
}

export function decryptVaultString(ciphertext: string): string {
  const { key } = getKey();
  const [ivB64, tagB64, dataB64] = ciphertext.split(':');
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error('Malformed vault ciphertext');
  }
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]);
  return decrypted.toString('utf8');
}

export function hashVaultBuffer(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}
