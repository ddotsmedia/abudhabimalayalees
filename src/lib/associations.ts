// Exactly the six associations the Embassy of India lists. Add others only when an official list includes them.
// Names, phones and emails: Embassy page. Everything else says where it comes from in `sources`.
export const EMBASSY_LIST = 'https://www.indembassyuae.gov.in/page/indian-community-in-uae/';
export const CHECKED_ON = '25 December 2026';

export const INTERESTS = {
  arts: 'Arts and drama',
  library: 'Library',
  sports: 'Sports',
  children: 'Children and youth',
  festivals: 'Festivals',
  learning: 'Classes and learning',
  women: 'Women',
} as const;
export type Interest = keyof typeof INTERESTS;

export type Association = {
  id: string;
  short: string;
  name: string;
  malayalam: string;
  kerala?: true;
  city: 'Abu Dhabi' | 'Al Ain';
  area?: string;
  since?: string;
  about: string;
  known: string[];
  interests: Interest[];
  phones: string[];
  email: string;
  website?: string;
  social?: { label: string; href: string }[];
  /** Words for a map search. */
  map: string;
  sources: { label: string; href: string }[];
  colors: [string, string];
};

export const ASSOCIATIONS: Association[] = [
  {
    id: 'ksc', short: 'KSC', name: 'Kerala Social Center, Abu Dhabi', malayalam: 'കേരള സോഷ്യൽ സെന്റർ', kerala: true, city: 'Abu Dhabi', area: 'Madinat Zayed', since: '1972',
    about: 'A meeting place for people from Kerala, with arts, sports, a library and language classes for children.',
    known: ['Bharath Murali drama festival', 'Jimmy George volleyball tournament', 'Library with thousands of Malayalam books'],
    interests: ['arts', 'library', 'sports', 'children', 'festivals', 'learning'],
    phones: ['02 631 4455', '02 631 4456'], email: 'info@kscabudhabi.com', website: 'http://www.kscabudhabi.com', map: 'Kerala Social Centre Abu Dhabi',
    sources: [{ label: 'Gulf News', href: 'https://gulfnews.com/news/uae/society/kerala-social-centre-to-take-up-more-volunteering-activities-1.2240177' }],
    colors: ['#0f5f3a', '#0a3d2a'],
  },
  {
    id: 'samajam', short: 'ADMS', name: 'Abu Dhabi Malayalee Samajam', malayalam: 'അബുദാബി മലയാളി സമാജം', kerala: true, city: 'Abu Dhabi', area: 'Musaffah', since: 'the 1960s',
    about: 'One of the oldest Malayalee associations here, with cultural programmes, festival celebrations and youth activities.',
    known: ['Cultural programmes and festivals', 'Youth and education activities', 'Its own magazine, Mukhachaya'],
    interests: ['arts', 'children', 'festivals'],
    phones: ['02 553 7600'], email: 'msamajam@gmail.com', website: 'http://www.samajam.ae', map: 'Abu Dhabi Malayalee Samajam Musaffah',
    social: [{ label: 'Facebook', href: 'https://facebook.com/MalayaleeSamajamAUH' }, { label: 'Instagram', href: 'https://instagram.com/abu_dhabimalayaleesamajam' }],
    sources: [{ label: 'samajam.ae', href: 'http://www.samajam.ae' }],
    colors: ['#8a3b12', '#5a230a'],
  },
  {
    id: 'isc', short: 'ISC', name: 'India Social & Cultural Center, Abu Dhabi', malayalam: 'ഇന്ത്യ സോഷ്യൽ ആൻഡ് കൾച്ചറൽ സെന്റർ', city: 'Abu Dhabi', area: 'Mina Zayed Road', since: '1967',
    about: 'A large club for Indians from every state, in a five-storey building with halls, sports and a library.',
    known: ['Auditorium and event halls', 'Swimming pool and sports courts', 'Library and restaurant'],
    interests: ['arts', 'library', 'sports'],
    phones: ['02 673 0066'], email: 'info@iscabudhabi.com', website: 'http://iscabudhabi.com', map: 'India Social and Cultural Centre Abu Dhabi',
    sources: [{ label: 'Gulf News', href: 'https://gulfnews.com/uae/iscc-chief-keen-to-open-new-school-in-city-1.1483713' }],
    colors: ['#1f4fd8', '#0a2f7c'],
  },
  {
    id: 'iic', short: 'IIC', name: 'Indian Islamic Center, Abu Dhabi', malayalam: 'ഇന്ത്യൻ ഇസ്ലാമിക് സെന്റർ', city: 'Abu Dhabi', since: '1971',
    about: 'A community centre with cultural, religious and educational activities for its members and the wider community.',
    known: ['Education programmes', 'Cultural and religious events'],
    interests: ['learning'],
    phones: ['02 642 4488'], email: 'iic@emirates.net.ae', website: 'https://iicabudhabi.org', map: 'Indian Islamic Centre Abu Dhabi',
    sources: [{ label: 'iicabudhabi.org', href: 'https://iicabudhabi.org' }, { label: 'Gulf News', href: 'https://gulfnews.com/uae/indian-president-to-open-new-venue-of-indian-islamic-centre-on-november-23-1.713225' }],
    colors: ['#0e6b78', '#083f4d'],
  },
  {
    id: 'ila', short: 'ILA', name: 'Indian Ladies Association, Abu Dhabi', malayalam: 'ഇന്ത്യൻ ലേഡീസ് അസോസിയേഷൻ', city: 'Abu Dhabi', since: '1976',
    about: 'A long-running association of Indian women in Abu Dhabi.',
    known: ['Friendship and cultural exchange with Emirati women'],
    interests: ['women'],
    phones: ['02 883 6559'], email: 'ila762010@gmail.com', map: 'Indian Ladies Association Abu Dhabi',
    sources: [{ label: 'The National', href: 'https://www.thenationalnews.com/uae/indian-group-developing-ties-with-emirati-women-1.361883' }],
    colors: ['#9c2a6b', '#5e1741'],
  },
  {
    id: 'isc-alain', short: 'ISC', name: 'Indian Social Center, Al Ain', malayalam: 'ഇന്ത്യൻ സോഷ്യൽ സെന്റർ, അൽ ഐൻ', city: 'Al Ain',
    about: 'The meeting place of the Indian community in Al Ain, with cultural, social and sports programmes.',
    known: ['Cultural and social programmes', 'Sports and recreation'],
    interests: ['arts', 'sports'],
    phones: ['03 722 1080'], email: 'iscalain@gmail.com', map: 'Indian Social Centre Al Ain',
    sources: [{ label: 'Gulf News', href: 'https://gulfnews.com/news/gulf/uae/general/indians-elect-new-panel-to-manage-al-ain-centre-1.621957' }],
    colors: ['#a86a00', '#6b4300'],
  },
];
