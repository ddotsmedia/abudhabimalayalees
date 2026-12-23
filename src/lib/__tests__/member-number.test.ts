import { describe, expect, it } from 'vitest';
import { formatMemberNo, parseMemberNo } from '@/lib/member-number';

describe('membership number', () => {
  it('formats with five digits and grows past them', () => {
    expect(formatMemberNo(12)).toBe('ADM-00012');
    expect(formatMemberNo(123456)).toBe('ADM-123456');
  });
  it.each(['ADM-00012', 'adm 12', ' ADM00012 ', '12', 'ADM - 00012'])('reads %j', (v) => expect(parseMemberNo(v)).toBe(12));
  it.each(['', 'ADM-', 'ADM-00000', '0', '-', 'LLH-12', '12a', '1.5', '9999999999'])('rejects %j', (v) => expect(parseMemberNo(v)).toBeNull());
});
