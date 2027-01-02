export const ASK_TOPICS = [
  { slug: 'visa-documents', label: 'Visa and documents', ml: 'വിസ, രേഖകൾ' },
  { slug: 'housing', label: 'Housing', ml: 'താമസം' },
  { slug: 'jobs', label: 'Jobs and work', ml: 'ജോലി' },
  { slug: 'health', label: 'Health', ml: 'ആരോഗ്യം' },
  { slug: 'schools', label: 'Schools and children', ml: 'സ്കൂൾ, കുട്ടികൾ' },
  { slug: 'money', label: 'Money and banking', ml: 'പണം, ബാങ്ക്' },
  { slug: 'travel', label: 'Travel and transport', ml: 'യാത്ര' },
  { slug: 'kerala', label: 'NORKA and Kerala matters', ml: 'നോർക്ക, നാട്ടിലെ കാര്യങ്ങൾ' },
  { slug: 'shopping-food', label: 'Shopping and food', ml: 'ഷോപ്പിംഗ്, ഭക്ഷണം' },
  { slug: 'community', label: 'Community and events', ml: 'കൂട്ടായ്മ, പരിപാടികൾ' },
  { slug: 'other', label: 'Something else', ml: 'മറ്റുള്ളവ' },
] as const;
export type AskTopic = (typeof ASK_TOPICS)[number]['slug'];
export const TOPIC_SLUGS = ASK_TOPICS.map((t) => t.slug) as [AskTopic, ...AskTopic[]];
export const topicOf = (slug: string) => ASK_TOPICS.find((t) => t.slug === slug) ?? ASK_TOPICS[ASK_TOPICS.length - 1];

/** Text with Malayalam letters is read aloud, and set, as Malayalam. */
export const langOf = (text: string) => (/[\u0D00-\u0D7F]/.test(text) ? 'ml' : undefined);

/** Tells the admin about contact details, which should not be public. */
export function contactDetails(text: string): string | null {
  const found = [/(?:\+|\b)\d[\d\s-]{7,}\d\b/.test(text) && 'a phone or ID number', /\S+@\S+\.\S+/.test(text) && 'an email address', /https?:\/\/|www\.|\b[\w-]+\.(?:com|ae|in|org|net)\b/i.test(text) && 'a web address'].filter(Boolean);
  return found.length ? `This text has ${found.join(' and ')}. Please check before you approve.` : null;
}
