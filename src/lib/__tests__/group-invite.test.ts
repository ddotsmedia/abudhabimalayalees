import { describe, it, expect, vi } from 'vitest';

const getSetting = vi.hoisted(() => vi.fn());
vi.mock('@/lib/settings', () => ({ getSetting }));
import { cleanInvite, getGroupInvite } from '@/server/group-invite';

describe('group invite', () => {
  it('keeps only the link, without the tracking part', () => {
    expect(cleanInvite(' https://chat.whatsapp.com/EhQWKqNGhXuGFOepBwhuge?s=cl&p=i&iam=2 ')).toBe('https://chat.whatsapp.com/EhQWKqNGhXuGFOepBwhuge');
  });
  it.each([[null], [''], ['javascript:alert(1)'], ['https://chat.whatsapp.com.evil.com/abcdefghijkl'], ['https://example.com/abcdefghijkl']])('refuses %j', (v) => expect(cleanInvite(v)).toBeNull());
  it('uses the admin setting, else the default', async () => {
    getSetting.mockResolvedValueOnce('https://chat.whatsapp.com/NewGroupCode12345');
    expect(await getGroupInvite()).toBe('https://chat.whatsapp.com/NewGroupCode12345');
    getSetting.mockResolvedValueOnce('not a link');
    expect(await getGroupInvite()).toBe('https://chat.whatsapp.com/EhQWKqNGhXuGFOepBwhuge');
  });
});
