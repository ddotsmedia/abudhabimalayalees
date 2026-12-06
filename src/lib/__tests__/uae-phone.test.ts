import { describe, it, expect } from 'vitest';
import { normalizeUaeMobile } from '../uae-phone';

describe('normalizeUaeMobile', () => {
  it.each([['0501234567'], ['501234567'], ['+971501234567'], ['00971501234567'], ['050 123 4567'], ['+971-50-123-4567']])('%s', (v) => expect(normalizeUaeMobile(v)).toBe('+971501234567'));
  it.each([[''], ['12345'], ['0201234567'], ['+97150123456'], ['+9715012345678'], ['abc'], ['+447911123456']])('rejects %s', (v) => expect(normalizeUaeMobile(v)).toBeNull());
});
