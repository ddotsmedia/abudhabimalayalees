import { tallyDistricts as districtsOf } from '@/lib/registration-tally';
import { describe, expect, it } from 'vitest';
import { tallyAreas, tallyDistricts, tallyJobs } from '../registration-tally';

describe('registration tally', () => {
  it('puts different spellings of a place together', () => {
    expect(tallyAreas(['Musaffah', 'mussafah M10', 'Abudhabi', 'abu dhabi', 'MBZ City', 'Al Ain', null, ' '])).toEqual([
      { name: 'Abu Dhabi City', count: 2 }, { name: 'Musaffah', count: 2 }, { name: 'Al Ain', count: 1 }, { name: 'Mohammed Bin Zayed City', count: 1 },
    ]);
  });
  it('reads the district after the town, in both languages', () => {
    expect(tallyDistricts(['Kannur road, Thrissur', 'തൃശ്ശൂർ', 'Trivandrum', 'Thiruvananthapuram', 'Kochi'])).toEqual([
      { name: 'Thiruvananthapuram', count: 2 }, { name: 'Thrissur', count: 2 }, { name: 'Ernakulam', count: 1 },
    ]);
  });
  it('adds the small groups up as others', () => {
    expect(tallyJobs(['വീട്ടമ്മ', 'House wife', ...'abcdefghi'.split('')]).at(-1)).toEqual({ name: 'Others', count: 2 });
  });
});

describe('districts with similar spellings', () => {
  it('keeps Malappuram and Alappuzha apart', () => {
    const got = districtsOf(['Tirur, Malappuram', 'malapuram', 'മലപ്പുറം', 'Alappuzha', 'Cherthala, Alappuzha', 'Alleppey']);
    expect(got).toEqual([{ name: 'Alappuzha', count: 3 }, { name: 'Malappuram', count: 3 }]);
  });
});
