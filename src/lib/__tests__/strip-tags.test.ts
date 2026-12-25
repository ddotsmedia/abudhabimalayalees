import { describe, expect, it } from 'vitest';
import { stripTags } from '@/lib/strip-tags';

describe('stripTags', () => {
  it('takes out tags and keeps the words', () => {
    expect(stripTags('<script>alert(1)</script>')).toBe('alert(1)');
    expect(stripTags('Hello <img src=x onerror=alert(1)> there')).toBe('Hello  there');
  });
  it('keeps normal signs', () => {
    for (const s of ['Salary < 5000 and age > 21', 'a<3', 'I <3 Kerala', 'നഴ്സ് < 2 വർഷം']) expect(stripTags(s)).toBe(s);
  });
});
