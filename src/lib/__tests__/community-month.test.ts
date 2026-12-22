import { describe, expect, it, vi } from 'vitest';

vi.mock('@/server/db', () => ({ db: {} }));
import { parseMonth } from '@/components/v2/community-data';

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
