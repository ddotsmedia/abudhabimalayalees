import { describe, expect, it, vi } from 'vitest';

vi.mock('@/server/db', () => ({ db: {} }));
vi.mock('@/lib/settings', () => ({ getSetting: async () => null }));
import { parseMonth, specialDays } from '@/components/v2/community-data';

describe('parseMonth', () => {
  it('reads a valid month', () => {
    expect(parseMonth('2027-01').toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });
  it('falls back to the current month in Abu Dhabi', () => {
    // 21:00 UTC on 31 December is already January in Abu Dhabi
    const now = new Date('2026-12-31T21:00:00Z');
    for (const bad of [undefined, '', '2027-13', 'x', '2027-1']) expect(parseMonth(bad, now).toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });
});

describe('specialDays', () => {
  it('lists fixed days every year and festivals only in the year they are confirmed for', () => {
    expect(specialDays(parseMonth('2026-12')).map((d) => d.day)).toEqual([2, 3, 25]);
    expect(specialDays(parseMonth('2027-04'))).toEqual([{ day: 15, name: 'Vishu' }]);
    expect(specialDays(parseMonth('2028-04'))).toEqual([]);
  });
});
