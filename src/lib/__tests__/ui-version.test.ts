import { describe, it, expect, vi } from 'vitest';

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock('@/lib/settings', () => ({ getSetting: async () => null }));

import { resolveUiVersion } from '@/lib/ui-version';

describe('resolveUiVersion priority', () => {
  it('cookie beats setting and env', () => expect(resolveUiVersion('v1', 'v2', 'v2')).toBe('v1'));
  it('setting beats env', () => expect(resolveUiVersion(undefined, 'v2', 'v1')).toBe('v2'));
  it('env used when no cookie/setting', () => expect(resolveUiVersion(null, null, 'v2')).toBe('v2'));
  it('defaults to v1', () => expect(resolveUiVersion(undefined, null, undefined)).toBe('v1'));
  it('ignores invalid values', () => expect(resolveUiVersion('v3', 'x', 'y')).toBe('v1'));
});
