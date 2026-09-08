import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { formatDate, formatRelativeTime, getExpiryStatus } from '@/lib/date-utils';

// Top 5 Priority Technologies session -- real tests for the new
// date-fns-backed date-utils.ts, one of this session's own "high ROI"
// named test targets (deterministic, pure, easy to get real coverage
// on). `vi.setSystemTime` pins "now" so relative-time/expiry-status
// assertions aren't flaky against the real clock.
describe('date-utils', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-03T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('formatDate', () => {
    it('formats a Date using the default pattern', () => {
      expect(formatDate(new Date('2026-08-03T12:00:00.000Z'))).toBe('3 Aug 2026');
    });

    it('formats an ISO string the same as a Date', () => {
      expect(formatDate('2026-08-03T12:00:00.000Z')).toBe('3 Aug 2026');
    });

    it('accepts a custom date-fns pattern', () => {
      expect(formatDate('2026-08-03T12:00:00.000Z', 'MMM yyyy')).toBe('Aug 2026');
    });

    it('returns an em dash for null/undefined', () => {
      expect(formatDate(null)).toBe('—');
      expect(formatDate(undefined)).toBe('—');
    });

    it('returns an em dash for an unparseable string instead of "Invalid Date"', () => {
      expect(formatDate('not-a-real-date')).toBe('—');
    });
  });

  describe('formatRelativeTime', () => {
    it('formats a past date as "X ago"', () => {
      expect(formatRelativeTime('2026-07-31T12:00:00.000Z')).toBe('3 days ago');
    });

    it('formats a future date as "in X"', () => {
      expect(formatRelativeTime('2026-08-05T12:00:00.000Z')).toBe('in 2 days');
    });

    it('returns an em dash for a missing date', () => {
      expect(formatRelativeTime(null)).toBe('—');
    });
  });

  describe('getExpiryStatus', () => {
    it('reports "unknown" for a missing date', () => {
      const info = getExpiryStatus(null);
      expect(info.status).toBe('unknown');
      expect(info.daysRemaining).toBeNull();
    });

    it('reports "expired" for a past date, with a negative daysRemaining', () => {
      const info = getExpiryStatus('2026-07-01T00:00:00.000Z');
      expect(info.status).toBe('expired');
      expect(info.daysRemaining).toBeLessThan(0);
      expect(info.label).toContain('Expired');
    });

    it('reports "expiring-soon" when within the warnWithinDays window', () => {
      // 10 days out, default 30-day window.
      const info = getExpiryStatus('2026-08-13T12:00:00.000Z');
      expect(info.status).toBe('expiring-soon');
      expect(info.daysRemaining).toBe(10);
      expect(info.label).toBe('Expires in 10 days');
    });

    it('singularizes "day" when exactly 1 day remains', () => {
      const info = getExpiryStatus('2026-08-04T12:00:00.000Z');
      expect(info.label).toBe('Expires in 1 day');
    });

    it('reports "Expires today" when daysRemaining is 0', () => {
      const info = getExpiryStatus('2026-08-03T18:00:00.000Z');
      expect(info.status).toBe('expiring-soon');
      expect(info.daysRemaining).toBe(0);
      expect(info.label).toBe('Expires today');
    });

    it('reports "valid" once past the warnWithinDays window', () => {
      const info = getExpiryStatus('2026-12-25T00:00:00.000Z');
      expect(info.status).toBe('valid');
      expect(info.daysRemaining).toBeGreaterThan(30);
      expect(info.label).toContain('Valid until');
    });

    it('respects a custom warnWithinDays window (e.g. the 182-day trade-license window)', () => {
      const inFiveMonths = getExpiryStatus('2027-01-01T00:00:00.000Z', 182);
      expect(inFiveMonths.status).toBe('expiring-soon');

      const inThirtyOneDays = getExpiryStatus('2026-09-03T12:00:00.000Z', 30);
      expect(inThirtyOneDays.status).toBe('valid');
    });
  });
});
