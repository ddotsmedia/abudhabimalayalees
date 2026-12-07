import { describe, it, expect } from 'vitest';
import { isAllowedPushEndpoint } from '@/lib/push-endpoint';

describe('isAllowedPushEndpoint', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/QabC',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
    'https://android.googleapis.com/gcm/send/abc',
  ])('accepts %s', (u) => expect(isAllowedPushEndpoint(u)).toBe(true));

  it.each([
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://localhost/x',
    'https://127.0.0.1/x',
    'https://169.254.169.254/latest/meta-data',
    'https://[::1]/x',
    'https://10.0.0.5/x',
    'https://adm-db:5432/x',
    'https://fcm.googleapis.com.evil.com/x',
    'https://evilfcm.googleapis.com.attacker.io/x',
    'https://notfcm.googleapis.com@evil.com/x',
    'https://user:pw@fcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x',
    'https://evil.com/?u=https://fcm.googleapis.com/',
    'ftp://fcm.googleapis.com/x',
    'file:///etc/passwd',
    'not a url',
    '',
  ])('rejects %s', (u) => expect(isAllowedPushEndpoint(u)).toBe(false));
});
