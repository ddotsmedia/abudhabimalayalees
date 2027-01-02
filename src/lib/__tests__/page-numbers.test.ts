import { describe, expect, it } from 'vitest';
import { pageNumbers } from '@/lib/page-numbers';

describe('pageNumbers', () => {
  it('shows every page of a short list', () => {
    expect(pageNumbers(1, 2)).toEqual([1, 2]);
    expect(pageNumbers(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('shows the first, the last and the pages around the current one', () => {
    expect(pageNumbers(1, 34)).toEqual([1, 2, 3, 4, 5, null, 34]);
    expect(pageNumbers(17, 34)).toEqual([1, null, 16, 17, 18, null, 34]);
    expect(pageNumbers(34, 34)).toEqual([1, null, 30, 31, 32, 33, 34]);
  });
  it('never leaves out or repeats the current page', () => {
    for (let total = 1; total <= 40; total++) for (let p = 1; p <= total; p++) {
      const n = pageNumbers(p, total).filter((x) => x !== null);
      expect(n).toContain(p);
      expect(new Set(n).size).toBe(n.length);
      expect(Math.min(...n)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...n)).toBe(total);
    }
  });
});
