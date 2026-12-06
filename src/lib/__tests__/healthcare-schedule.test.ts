import { describe, it, expect } from 'vitest';
import { parseSchedule, upcomingSlots, isOpenNow } from '../healthcare/schedule';

// 2026-12-07 is a Monday. 10:00 Dubai = 06:00 UTC.
const monday10 = new Date('2026-12-07T06:00:00Z');
const sched = { mon: [{ from: '09:00', to: '13:00' }], tue: [{ from: '09:00', to: '10:00', slot: 20 }] };

describe('healthcare schedule', () => {
  it('drops malformed schedule data', () => {
    expect(parseSchedule(null)).toEqual({});
    expect(parseSchedule({ mon: [{ from: '9am', to: '13:00' }, { from: '13:00', to: '09:00' }], xyz: [] })).toEqual({});
  });
  it('derives the next slots only from the schedule, after a 30 min lead', () => {
    const s = upcomingSlots(sched, monday10, 3);
    expect(s.map((x) => x.label)).toEqual(['Today 10:30', 'Today 11:00', 'Today 11:30']);
    expect(s[0].at.toISOString()).toBe('2026-12-07T06:30:00.000Z');
  });
  it('rolls to later days with Tomorrow / weekday labels and respects slot length', () => {
    const late = new Date('2026-12-07T09:30:00Z'); // 13:30 Dubai, window over
    const s = upcomingSlots(sched, late, 5);
    expect(s.map((x) => x.label)).toEqual(['Tomorrow 09:00', 'Tomorrow 09:20', 'Tomorrow 09:40', 'Mon 09:00', 'Mon 09:30']);
  });
  it('returns nothing without a schedule (no invented slots)', () => {
    expect(upcomingSlots(null, monday10)).toEqual([]);
    expect(upcomingSlots({}, monday10)).toEqual([]);
  });
  it('isOpenNow', () => {
    expect(isOpenNow(sched, false, monday10)).toBe(true);
    expect(isOpenNow(sched, false, new Date('2026-12-07T10:00:00Z'))).toBe(false);
    expect(isOpenNow(null, false, monday10)).toBeNull();
    expect(isOpenNow(null, true, monday10)).toBe(true);
  });
});
