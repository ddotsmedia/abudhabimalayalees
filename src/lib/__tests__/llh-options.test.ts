import { describe, expect, it } from 'vitest';
import { LOCATION_MAX, formatKeralaLocation } from '@/lib/llh-options';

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
