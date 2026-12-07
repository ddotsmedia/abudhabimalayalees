import { describe, it, expect, afterAll } from 'vitest';
import { mkdtempSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(tmpdir(), 'priv-'));
process.env.PRIVATE_UPLOADS_DIR = dir;
process.env.BETTER_AUTH_SECRET = 'test-secret';

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
const PDF = Buffer.from('%PDF-1.7\n%âãÏÓ\n');
const HTML = Buffer.from('<html><script>alert(1)</script></html>');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

const m = await import('../private-storage');

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('detectFileType', () => {
  it('detects by magic bytes, ignoring everything else', () => {
    expect(m.detectFileType(JPEG)?.ext).toBe('jpg');
    expect(m.detectFileType(PNG)?.ext).toBe('png');
    expect(m.detectFileType(PDF)?.ext).toBe('pdf');
    expect(m.detectFileType(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]))?.ext).toBe('webp');
  });
  it('rejects html, svg and empty content', () => {
    expect(m.detectFileType(HTML)).toBeNull();
    expect(m.detectFileType(SVG)).toBeNull();
    expect(m.detectFileType(Buffer.alloc(0))).toBeNull();
  });
});

describe('savePrivateFile', () => {
  const opts = { folder: 'business-documents', maxBytes: 1024, allowed: ['image/jpeg', 'application/pdf'] as const };

  it('stores under a random name with the extension of the DETECTED type, outside any public folder', async () => {
    const { ref, mime } = await m.savePrivateFile(PDF, opts);
    expect(mime).toBe('application/pdf');
    expect(ref).toMatch(/^private:business-documents\/[0-9a-f-]{36}\.pdf$/);
    expect(existsSync(path.join(dir, 'business-documents'))).toBe(true);
    expect(readdirSync(path.join(dir, 'business-documents'))).toHaveLength(1);
  });
  it('rejects disallowed, spoofed and oversize files', async () => {
    await expect(m.savePrivateFile(HTML, opts)).rejects.toThrow(/Unsupported/);
    await expect(m.savePrivateFile(PNG, opts)).rejects.toThrow(/Unsupported/); // png not allowed in this call
    await expect(m.savePrivateFile(Buffer.alloc(0), opts)).rejects.toThrow(/empty/);
    await expect(m.savePrivateFile(Buffer.concat([JPEG, Buffer.alloc(2000)]), opts)).rejects.toMatchObject({ status: 413 });
  });
  it('round-trips through readPrivateFile and refuses path traversal', async () => {
    const { ref } = await m.savePrivateFile(JPEG, opts);
    expect((await m.readPrivateFile(ref))?.type.mime).toBe('image/jpeg');
    expect(m.resolvePrivatePath('private:../../etc/passwd')).toBeNull();
    expect(m.resolvePrivatePath('private:business-documents/../../x')).toBeNull();
    expect(await m.readPrivateFile('private:business-documents/nope.jpg')).toBeNull();
  });
});

describe('signed URLs', () => {
  it('verify only for the same file, user and before expiry', () => {
    const url = m.signedPrivateUrl('private:vault/abc.pdf', 'user-1')!;
    const q = new URL(url, 'http://x');
    const rel = q.pathname.replace('/api/private-files/', '');
    const exp = Number(q.searchParams.get('exp'));
    const sig = q.searchParams.get('sig')!;
    expect(m.verifySignature(rel, 'user-1', exp, sig)).toBe(true);
    expect(m.verifySignature(rel, 'user-2', exp, sig)).toBe(false); // other user
    expect(m.verifySignature('vault/other.pdf', 'user-1', exp, sig)).toBe(false); // other file
    expect(m.verifySignature(rel, 'user-1', exp - 3600, sig)).toBe(false); // tampered/expired
    expect(m.signedPrivateUrl(null, 'u')).toBeNull();
    expect(m.signedPrivateUrl('/uploads/legacy.png', 'u')).toBe('/uploads/legacy.png');
  });
});
