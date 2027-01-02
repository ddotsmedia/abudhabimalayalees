import { describe, expect, it } from 'vitest';
import { areaFrom, districtFrom, prefillFrom } from '@/lib/network-prefill';

describe('network prefill from a group registration', () => {
  it('reads free text places', () => {
    expect(areaFrom('Musaffah shabiya 10')).toBe('Mussafah');
    expect(areaFrom('Al Reem island, Abu Dhabi')).toBe('Al Reem Island');
    expect(areaFrom('somewhere')).toBe('');
    expect(districtFrom('Tirur, Malappuram')).toBe('Malappuram');
    expect(districtFrom('unknown')).toBe('');
  });
  it('leaves a general word out of the job title', () => {
    const base = { fullName: ' Anu K ', whatsappNumber: '+971501234567', uaeLocation: 'Al Ain', keralaLocation: 'Kollam' };
    expect(prefillFrom({ ...base, profession: 'ജോലി' }).jobTitle).toBe('');
    expect(prefillFrom({ ...base, profession: 'Accountant' })).toMatchObject({ displayName: 'Anu K', jobTitle: 'Accountant', area: 'Al Ain', district: 'Kollam' });
  });
});
