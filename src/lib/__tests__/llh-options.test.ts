import { describe, expect, it } from 'vitest';
import { groupJoinLink } from '@/lib/community-contact';
import { KERALA_DISTRICTS, LOCATION_MAX, formatKeralaLocation } from '@/lib/llh-options';

describe('formatKeralaLocation', () => {
  it('joins town and district, and drops an empty town', () => {
    expect(formatKeralaLocation(' Guruvayur ', 'Thrissur')).toBe('Guruvayur, Thrissur');
    expect(formatKeralaLocation('  ', 'Thrissur')).toBe('Thrissur');
  });

  it('never exceeds the stored limit and always keeps the district', () => {
    const value = formatKeralaLocation('x'.repeat(300), 'Thiruvananthapuram');
    expect(value).toHaveLength(LOCATION_MAX);
    expect(value.endsWith(', Thiruvananthapuram')).toBe(true);
  });
});

it('lists the 14 Kerala districts once each', () => {
  expect(new Set(KERALA_DISTRICTS).size).toBe(14);
  expect(KERALA_DISTRICTS).toHaveLength(14);
});

it('builds a WhatsApp join link', () => {
  expect(groupJoinLink()).toMatch(/^https:\/\/(wa\.me\/\d+\?text=|chat\.whatsapp\.com\/|whatsapp\.com\/channel\/)/);
});
