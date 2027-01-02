// Fixed-rule helpers for posting a job. No outside service is called.
import { areaFrom } from '@/lib/network-prefill';
import { normalizeUaeMobile } from '@/lib/uae-phone';

export const JOB_BENEFITS = ['Visa', 'Accommodation', 'Transport', 'Food', 'Medical insurance', 'Overtime pay'] as const;
export type JobBenefit = (typeof JOB_BENEFITS)[number];

export type JobTemplate = { label: string; title: string; industry: string; skills: string; duties: string[]; needs: string[] };

const t = (label: string, title: string, industry: string, skills: string, duties: string[], needs: string[]): JobTemplate => ({ label, title, industry, skills, duties, needs });

export const JOB_TEMPLATES: JobTemplate[] = [
  t('Driver', 'Driver', 'Driving & Transport', 'UAE driving licence, Route knowledge', ['Drive staff or goods safely and on time', 'Keep the vehicle clean and report faults'], ['Valid UAE driving licence', 'Knows Abu Dhabi roads']),
  t('Sales', 'Sales Executive', 'Sales & Marketing', 'Sales, Customer service', ['Meet customers and explain products', 'Follow up orders and payments'], ['Good spoken English', 'Sales experience is an advantage']),
  t('Nurse', 'Staff Nurse', 'Healthcare', 'Patient care, Record keeping', ['Care for patients and record their readings', 'Assist doctors during consultations'], ['Nursing qualification', 'Valid Department of Health (Abu Dhabi) licence']),
  t('Accountant', 'Accountant', 'Finance & Accounting', 'Bookkeeping, VAT, Excel', ['Keep daily accounts and bank records', 'Prepare VAT returns and monthly reports'], ['Commerce degree or similar', 'Good with accounting software']),
  t('Cook', 'Cook', 'Food & Catering', 'Kerala cooking, Food hygiene', ['Prepare food and keep the kitchen clean', 'Check stock and report what is needed'], ['Experience in a restaurant or catering', 'Food handling card is an advantage']),
  t('Office admin', 'Office Administrator', 'HR & Admin', 'MS Office, Typing', ['Answer calls and emails', 'Keep files and prepare documents'], ['Good English', 'Comfortable with computers']),
  t('Electrician', 'Electrician', 'Skilled Trades', 'Wiring, Maintenance', ['Install and repair electrical fittings', 'Follow safety rules on site'], ['Trade certificate or proven experience']),
  t('Cleaner', 'Cleaner', 'Other', 'Cleaning', ['Clean offices or homes to a good standard', 'Use cleaning materials safely'], ['Honest and punctual']),
];

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const list = (heading: string, items: string[]) => (items.length ? `<h3>${heading}</h3><ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>` : '');

/** Description HTML from plain parts. Everything is escaped. */
export function jobHtml(f: { intro: string; duties: string[]; needs: string[]; offers: string[]; hours: string }): string {
  return [
    f.intro ? `<p>${escapeHtml(f.intro)}</p>` : '',
    list('What you will do', f.duties),
    list('What you need', f.needs),
    list('What is offered', f.offers),
    f.hours ? `<p>Working hours: ${escapeHtml(f.hours)}</p>` : '',
    '<p>Please apply with your experience and the date you can join.</p>',
  ].join('');
}

/** A starting description built only from what the poster chose. */
export function writeDescription(f: { title: string; company: string; area: string; hours: string; benefits: string[]; skills: string }): string {
  const title = f.title.trim() || 'team member';
  const template = JOB_TEMPLATES.find((x) => x.title.toLowerCase() === title.toLowerCase());
  const needs = template?.needs ?? f.skills.split(',').map((s) => s.trim()).filter(Boolean);
  const where = f.area && f.area !== 'Other' ? f.area : 'Abu Dhabi';
  const intro = `${f.company.trim() || 'We'} ${f.company.trim() ? 'is' : 'are'} looking for a ${title} in ${where}.`;
  return jobHtml({ intro, duties: template?.duties ?? [], needs, offers: f.benefits, hours: f.hours.trim() });
}

export type ParsedJob = {
  title: string; company: string; area: string; salaryMin: string; salaryMax: string;
  phone: string; email: string; employmentType: 'full_time' | 'part_time' | 'contract' | 'internship';
  benefits: JobBenefit[]; descriptionHtml: string;
};

const PHONE = /(?:\+|00)?(?:971[\s-]?|0)?5\d(?:[\s-]?\d){7}(?!\d)/g;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const BENEFIT_WORDS: [JobBenefit, RegExp][] = [
  ['Visa', /\bvisa\b/i], ['Accommodation', /\b(accommodation|room provided)\b/i], ['Transport', /\b(transport(ation)? (provided|available|allowance)|\+ ?transport|free transport)\b/i],
  ['Food', /\b(food|meals?) (provided|allowance|available)\b|\bfree food\b/i], ['Medical insurance', /\binsurance\b/i], ['Overtime pay', /\b(over ?time|OT)\b/],
];

/** Numbers and addresses are kept out of public text and are never sent to the AI service. */
export const withoutContacts = (s: string) => s.replace(PHONE, ' ').replace(EMAIL, ' ');

const tidy = (s: string) => s.replace(/[*_~]/g, '').replace(/^[^\p{L}\p{N}]+/u, '').replace(/[^\p{L}\p{N})]+$/u, '').trim();

/** Reads a pasted WhatsApp job message. Anything unsure is left blank for the poster. */
export function parseJobMessage(message: string): ParsedJob {
  const text = message.slice(0, 5000);
  const lines = text.split('\n').map(tidy).filter(Boolean);
  const labelled = (names: string) => lines.map((l) => l.match(new RegExp(`^(?:${names})\\s*[:\\-–]\\s*(.+)$`, 'i'))?.[1]).find(Boolean) ?? '';

  const wanted = lines.map((l) => l.match(/^(?:urgently\s+)?(?:wanted|required|hiring|we are hiring|vacancy for|looking for)\s*[:\-–]?\s+(?:an?\s+)?(.{2,80})$/i)?.[1] ?? l.match(/^(.{2,60}?)\s+(?:urgently\s+)?(?:wanted|required|needed|vacancy)\b/i)?.[1]).find(Boolean);
  const first = lines.find((l) => l.length <= 60 && !/^(urgent|hiring|vacancy|job|wanted|required|we are hiring)\b.{0,20}$/i.test(l) && !/\d{5}/.test(l)) ?? '';
  const title = tidy(labelled('job title|position|post|role') || wanted || first).slice(0, 200);

  const company = tidy(labelled('company|company name|employer') || (lines.find((l) => l.length <= 80 && /\b(LLC|L\.L\.C|Trading|Establishment|Est\.|Company|Group|Clinic|Restaurant|Contracting)\b/i.test(l) && l !== title) ?? '')).slice(0, 200);

  const plain = withoutContacts(text);
  const money = plain.match(/(?:salary|aed|dhs?)\D{0,12}?(\d{1,2},?\d{3})(?:\s*(?:-|–|to)\s*(?:aed\s*)?(\d{1,2},?\d{3}))?/i) ?? plain.match(/(\d{1,2},?\d{3})(?:\s*(?:-|–|to)\s*(\d{1,2},?\d{3}))?\s*(?:aed|dhs?|dirhams?)\b/i);
  const num = (v?: string) => (v ? v.replace(/,/g, '') : '');

  const place = labelled('location|place|area') || text;
  const area = areaFrom(place.replace(/\bmbz\b|mohamm?ed bin zayed/i, 'Mohammed Bin Zayed City'));
  const employmentType = /\bpart[\s-]?time\b/i.test(text) ? 'part_time' : /\bintern(ship)?\b/i.test(text) ? 'internship' : /\b(contract|temporary)\b/i.test(text) ? 'contract' : 'full_time';

  // Numbers and addresses are kept out of the description: visitors must sign in to see them.
  const body = text.split('\n').map((l) => l.replace(/[*_~]/g, '').trim()).filter((l) => !(l.match(PHONE) || l.match(EMAIL))).join('\n').replace(/\n{3,}/g, '\n\n').trim();

  return {
    title, company, area,
    salaryMin: num(money?.[1]), salaryMax: num(money?.[2]),
    phone: (text.match(PHONE) ?? []).map(normalizeUaeMobile).find(Boolean) ?? '',
    email: text.match(EMAIL)?.[0] ?? '',
    employmentType,
    benefits: BENEFIT_WORDS.filter(([, re]) => re.test(text)).map(([b]) => b),
    descriptionHtml: body ? body.split('\n\n').map((p) => `<p>${p.split('\n').map(escapeHtml).join('<br>')}</p>`).join('') : '',
  };
}

export function advertTips(f: { title: string; description: string; salaryShown: boolean; area: string }): string[] {
  const tips: string[] = [];
  if (f.title.trim().length > 4 && f.title === f.title.toUpperCase()) tips.push('Write the title in normal letters, not all capitals.');
  if (f.description.trim().length < 150) tips.push('Say a little more about the work and who can apply.');
  if (!f.salaryShown) tips.push('Show the salary. People are more likely to apply.');
  if (!/\b(hours?|timing|shift|duty)\b|\d\s?(am|pm)\b/i.test(f.description)) tips.push('Add the working hours.');
  if (!/experience|fresher|licen[cs]e|qualification|degree/i.test(f.description)) tips.push('Say what experience or licence is needed.');
  return tips;
}

/** Signs that often mean a job scam. Warns only; an admin still checks every job. */
export function scamWarnings(text: string): string[] {
  const out: string[] = [];
  const fee = /\b(registration|processing|visa|medical|training|security|application|placement)\s+(fees?|charges?|deposit|amount)\b/i.exec(text);
  if (fee && !/\b(no|without|free of|zero)\s+(any\s+)?$/i.test(text.slice(Math.max(0, fee.index - 20), fee.index))) out.push('It mentions a fee. Employers must not ask job seekers to pay.');
  if (/\b(send|submit|keep|give)\b[^.\n]{0,30}\b(original )?passport\b/i.test(text)) out.push('It asks for a passport. Do not ask applicants to hand over passports.');
  if (/\b(telegram|bitcoin|crypto|investment required)\b|\bearn\b[^.\n]{0,30}\b(daily|per day|from home)\b/i.test(text)) out.push('It reads like an online money scheme. Describe a real job with real duties.');
  return out;
}
