/** Public sections that are counted. Private pages (admin, account, my details) are not. */
const SECTIONS = new Set([
  '', 'about', 'adm-group-registration', 'adm-llh-privilege-card', 'advertise', 'ask', 'associations', 'business-directory', 'business-register', 'categories', 'classifieds', 'community',
  'contact', 'events', 'gallery', 'healthcare', 'industries', 'info', 'jobs', 'login', 'membership', 'network', 'news', 'norka', 'notices', 'partners', 'privacy', 'privilege-cards',
  'register', 'register-organisation', 'rooms', 'search', 'suggestions', 'terms', 'travel',
]);

/** The page as it is counted, or null when it is not counted. Record numbers become ":id" and deeper parts are cut. */
export function countedPath(path: string): string | null {
  const parts = path.split(/[?#]/)[0].split('/').filter(Boolean).slice(0, 2);
  if (!path.startsWith('/') || !SECTIONS.has(parts[0] ?? '')) return null;
  if (parts[1] && !/^[a-z][a-z-]{0,39}$/.test(parts[1])) parts[1] = ':id';
  return `/${parts.join('/')}`.slice(0, 80);
}

export const VISIT_SOURCES = ['direct', 'google', 'search', 'whatsapp', 'facebook', 'social', 'ai', 'other'] as const;
export type VisitSource = (typeof VISIT_SOURCES)[number] | 'inside';

/** Where the visit came from, from the address of the page before. "inside" is a click within this website. */
export function visitSource(referrer: string, host: string): VisitSource {
  if (!referrer) return 'direct';
  let from: string;
  try { from = new URL(referrer).hostname.replace(/^www\./, ''); } catch { return 'other'; }
  if (from === host.replace(/^www\./, '').split(':')[0]) return 'inside';
  if (/(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/.test(from)) return 'ai';
  if (/(^|\.)google\.[a-z.]+$/.test(from)) return 'google';
  if (/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com)$/.test(from)) return 'search';
  if (/(^|\.)(whatsapp\.com|wa\.me)$/.test(from)) return 'whatsapp';
  if (/(^|\.)(facebook\.com|fb\.me)$/.test(from)) return 'facebook';
  if (/(^|\.)(instagram\.com|linkedin\.com|lnkd\.in|t\.co|x\.com|youtube\.com|t\.me)$/.test(from)) return 'social';
  return 'other';
}
