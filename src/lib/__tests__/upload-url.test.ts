import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isTrustedPhotoUrl, uploadDiskPath } from '@/lib/upload-url';

describe('uploadDiskPath', () => {
  it('accepts the addresses this site produces', () => {
    for (const u of ['/uploads/members/a1-b2.jpg', '/uploads/businesses/videos/a1.mp4', '/uploads/tour-scenes/x.webp'])
      expect(uploadDiskPath(u)).toBe(path.join(process.cwd(), 'public', u));
  });
  it('refuses anything that could leave the uploads folder', () => {
    for (const u of ['/uploads/../../.env', '/uploads/x/../../../proc/self/environ', '/uploads/..%2f..%2f.env', '/uploads//etc/passwd', '/uploads/.env', '/uploads/', '/etc/passwd', '/uploads/a\\..\\b.jpg', '/uploads/a.jpg\0'])
      expect(uploadDiskPath(u), u).toBeNull();
  });
});

describe('isTrustedPhotoUrl', () => {
  it('allows sign-in providers only', () => {
    expect(isTrustedPhotoUrl('https://lh3.googleusercontent.com/a/x=s96-c')).toBe(true);
    expect(isTrustedPhotoUrl('https://media.licdn.com/dms/image/x')).toBe(true);
    for (const u of ['http://lh3.googleusercontent.com/a', 'https://googleusercontent.com.evil.example/a', 'https://evilgoogleusercontent.com/a', 'https://127.0.0.1/', 'http://adm-redis:6379/', 'file:///etc/passwd', 'https://lh3.googleusercontent.com:8443/', 'https://a@lh3.googleusercontent.com/', 'x'])
      expect(isTrustedPhotoUrl(u), u).toBe(false);
  });
});
