import { NETWORK_AREAS, NETWORK_DISTRICTS } from '@/lib/network-options';
import { tallyAreas, tallyDistricts } from '@/lib/registration-tally';

type Member = { fullName: string; whatsappNumber: string; uaeLocation: string; keralaLocation: string; profession: string };
export type Prefill = { displayName: string; jobTitle: string; area: (typeof NETWORK_AREAS)[number] | ''; district: (typeof NETWORK_DISTRICTS)[number] | ''; whatsapp: string };

/** The registration asks "job, business or housewife": those words alone are not a job title. */
const GENERIC = /^(ജോലി|ബിസിനസ്‌?|job|work(ing)?|business|employee|not given|nil|none)$/i;

/** The group registration's free text, put into the network's fixed choices. Anything unsure is left blank. */
export function areaFrom(typed: string): Prefill['area'] {
  if (/reem/i.test(typed)) return 'Al Reem Island';
  if (/raha/i.test(typed)) return 'Al Raha Beach';
  if (/\byas\b/i.test(typed)) return 'Yas Island';
  const name = tallyAreas([typed])[0]?.name;
  const found = name === 'Musaffah' ? 'Mussafah' : name === 'Dubai' || name === 'Sharjah' ? 'Other' : name;
  return NETWORK_AREAS.find((a) => a === found) ?? '';
}

export function districtFrom(typed: string): Prefill['district'] {
  const name = tallyDistricts([typed])[0]?.name;
  return NETWORK_DISTRICTS.find((d) => d === name) ?? '';
}

export function prefillFrom(m: Member): Prefill {
  const job = m.profession.trim();
  return { displayName: m.fullName.trim().slice(0, 80), jobTitle: GENERIC.test(job) ? '' : job.slice(0, 100), area: areaFrom(m.uaeLocation), district: districtFrom(m.keralaLocation), whatsapp: m.whatsappNumber };
}
