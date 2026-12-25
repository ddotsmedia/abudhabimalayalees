// People type their place, district and job freely, in English or Malayalam. These put the different spellings together for the charts.
export type Tally = { name: string; count: number };
type Rule = [name: string, pattern: RegExp];

const AREAS: Rule[] = [
  ['Mohammed Bin Zayed City', /\bmbz\b|m(o|u)hamm?[ae]d bin zayed|എംബിസെഡ്/i],
  ['Musaffah', /mu?s+af+ah?|muss?af|മുസഫ|മുസ്സഫ/i],
  ['Khalifa City', /khalifa|ഖലീഫ/i],
  ['Baniyas', /ban[iy]+[ae]?s|ബനിയാസ്/i],
  ['Al Shahama', /shaham+a|ഷഹാമ/i],
  ['Al Ain', /\bal[\s-]?ain\b|അൽ ?ഐൻ|അല്‍ ?ഐന്‍/i],
  ['Al Dhafra', /dhafra|ruwais|ruwai|madinat zayed|ghayathi|mirfa|liwa|റുവൈസ്/i],
  ['Dubai', /dubai|ദുബാ?യ്/i],
  ['Sharjah', /sharjah|ഷാർജ/i],
  ['Abu Dhabi City', /abu?\s?-?dh?abi|hamdan|electra|madinat|najda|muroor|airport road|corniche|tourist club|al reem|അബുദാബി|അബൂദബി|അബുദബി/i],
];
const DISTRICTS: Rule[] = [
  ['Thiruvananthapuram', /thiruvan|trivandrum|\btvm\b|തിരുവനന്ത/i],
  ['Kollam', /kollam|quilon|കൊല്ലം/i],
  ['Pathanamthitta', /pathanam|പത്തനം/i],
  ['Alappuzha', /\balap+u|allep+ey|ആലപ്പുഴ/i],
  ['Kottayam', /kot+ayam|കോട്ടയം/i],
  ['Idukki', /iduk+i|ഇടുക്കി/i],
  ['Ernakulam', /ernakul|kochi|cochin|എറണാകുളം|കൊച്ചി/i],
  ['Thrissur', /th?ris+ur|trichur|തൃശ/i],
  ['Palakkad', /pal+ak+ad|palghat|പാലക്കാട/i],
  ['Malappuram', /malap+uram|മലപ്പുറം/i],
  ['Kozhikode', /kozh?ik+o|calicut|കോഴിക്കോ/i],
  ['Wayanad', /wa?ya?nad|വയനാട/i],
  ['Kannur', /kan+ur|cannanore|കണ്ണൂ/i],
  ['Kasaragod', /kas+a?ra?go|കാസ/i],
];
const JOBS: Rule[] = [
  ['Housewife', /house\s?-?wife|home\s?-?maker|വീട്ടമ്മ/i],
  ['Business', /business|ബിസിനസ/i],
  ['Driver', /driver|ഡ്രൈവർ/i],
  ['Nurse', /nurse|നഴ്സ/i],
  ['Accountant', /account|അക്കൗണ്ട/i],
  ['Engineer', /engineer|എഞ്ചിനീയർ|എൻജിനീയർ/i],
  ['Teacher', /teacher|അധ്യാപ|ടീച്ചർ/i],
  ['Sales', /sales|സെയിൽസ/i],
  ['Technician', /technician|ടെക്നീഷ്യൻ/i],
  ['Student', /student|വിദ്യാർ/i],
];

function tally(values: (string | null)[], rules: Rule[], top: number): Tally[] {
  const groups = new Map<string, Tally>();
  for (const raw of values) {
    const value = raw?.trim().replace(/\s+/g, ' ');
    if (!value) continue;
    const name = rules.find(([, re]) => re.test(value))?.[0] ?? value;
    const key = name.toLowerCase();
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { name, count: 1 });
  }
  const all = [...groups.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const rest = all.slice(top).reduce((n, g) => n + g.count, 0);
  return rest ? [...all.slice(0, top), { name: 'Others', count: rest }] : all;
}

export const tallyAreas = (v: (string | null)[]) => tally(v, AREAS, 8);
export const tallyJobs = (v: (string | null)[]) => tally(v, JOBS, 8);
/** The district comes last ("Town, District"), so it is read from there first: a town can carry another district's name. */
export const tallyDistricts = (v: (string | null)[]) =>
  tally(v.map((x) => { const last = x?.split(',').pop() ?? null; return DISTRICTS.some(([, re]) => re.test(last ?? '')) ? last : x; }), DISTRICTS, 14);

export const AREA_NAMES = AREAS.map(([name]) => name);
export const DISTRICT_NAMES = DISTRICTS.map(([name]) => name);
// PostgreSQL writes a word border as \y, not \b.
const forSql = (rules: Rule[]) => rules.map(([, re]) => `(?:${re.source.replace(/\\b/g, '\\y')})`).join('|');
/** The same grouping as the charts, as patterns for the database. `not`: the groups that win over this one. */
export function areaPattern(name: string) {
  const i = AREAS.findIndex(([n]) => n === name);
  return i < 0 ? null : { is: forSql([AREAS[i]]), not: i ? forSql(AREAS.slice(0, i)) : null };
}
export function districtPattern(name: string) {
  const rule = DISTRICTS.find(([n]) => n === name);
  return rule ? { is: forSql([rule]), any: forSql(DISTRICTS) } : null;
}
