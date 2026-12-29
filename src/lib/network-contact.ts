// The shared check in ask-topics reads year ranges as phone numbers and "ASP.NET" as a web address,
// which blocked ordinary work history. Profiles use these rules instead; an admin still reads every text.
const YEAR = String.raw`(?:\d{1,2}[./-])?(?:19|20)\d\d`;
const DATE_RANGE = new RegExp(String.raw`\b${YEAR}\s*(?:-|–|—|to)\s*${YEAR}\b`, 'g');
const PHONE = /\d(?:[\s.\-()]*\d){8,}/;
const EMAIL = /\S+@\S+\.\S+|\b[\w.-]+\s*(?:\(at\)|\[at\]|\sat\s)\s*[\w-]+\s*(?:\(dot\)|\[dot\]|\sdot\s)\s*(?:com|ae|in|org|net)\b/i;
const LINK = /https?:\/\/|www\.|wa\.me\//i;

export const hasContact = (text: string) => PHONE.test(text.replace(DATE_RANGE, '|')) || EMAIL.test(text) || LINK.test(text);

/** A plain domain may be an employer's name, so it is only pointed out to the admin. */
export const domainWarning = (text: string) => (/\b[\w-]+\.(?:com|ae|in|org|net|io)\b/i.test(text) ? 'This text may have a web address. Please check before you approve.' : null);
