import { describe, expect, it } from 'vitest';
import { formatHome, fromKerala, homePlace } from '@/lib/home';
import { districtFrom } from '@/lib/network-prefill';

describe('home', () => {
  it('keeps place, state and country, and gives the place back', () => {
    const saved = formatHome({ place: 'Aluva, Ernakulam', state: 'Kerala', country: 'India' });
    expect(saved).toBe('Aluva, Ernakulam, Kerala, India');
    expect(homePlace(saved, 'Kerala', 'India')).toBe('Aluva, Ernakulam');
  });
  it('knows who is from Kerala', () => {
    expect(fromKerala('India', 'Kerala')).toBe(true);
    expect(fromKerala(' indian ', 'KERALAM.')).toBe(true);
    expect(fromKerala('Pakistan', 'Kerala')).toBe(false);
    expect(fromKerala('India', 'Punjab')).toBe(false);
  });
  it('still finds the district for the professional profile', () => {
    expect(districtFrom('Tirur, Malappuram, Kerala, India')).toBe('Malappuram');
  });
});
