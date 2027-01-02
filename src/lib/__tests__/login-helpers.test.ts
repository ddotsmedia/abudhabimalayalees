import { describe, expect, it } from 'vitest';
import { safeRedirect } from '@/lib/safe-redirect';
import { configuredSocialProviders, socialErrorMessage } from '@/lib/social-providers';

describe('configuredSocialProviders', () => {
  it('lists only providers with both keys', () => {
    expect(configuredSocialProviders({})).toEqual([]);
    expect(configuredSocialProviders({ GOOGLE_CLIENT_ID: 'a', GOOGLE_CLIENT_SECRET: '', APPLE_CLIENT_ID: 'a', APPLE_CLIENT_SECRET: 'b' })).toEqual(['apple']);
  });
});

describe('safeRedirect', () => {
  it('keeps paths on this site', () => {
    expect(safeRedirect('/admin/settings?tab=1')).toBe('/admin/settings?tab=1');
  });
  it.each([null, '', 'https://evil.test', '//evil.test', '/\\evil.test', '/.//evil.test', '/\t/evil.test', 'javascript:alert(1)', '/login'])('sends %j home', (t) => {
    expect(safeRedirect(t)).toBe('/');
  });
});

describe('socialErrorMessage', () => {
  it('never shows the raw code', () => {
    expect(socialErrorMessage(null)).toBeNull();
    expect(socialErrorMessage('account_not_linked')).toContain('already have an account');
    expect(socialErrorMessage('<b>x</b>')).not.toContain('<b>');
  });
});
