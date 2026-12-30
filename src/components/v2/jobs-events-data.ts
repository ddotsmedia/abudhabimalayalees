import { and, count, desc, eq, gt, gte, ilike, isNull, or, sql, type SQL, inArray, ne } from 'drizzle-orm';
import { db } from '@/server/db';
import { jobs, events, organisations } from '@/server/db/schema';
import { getSetting } from '@/lib/settings';

const one = (sp: Record<string, string | string[] | undefined>, k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined))?.trim() || undefined;
const pageNum = (v?: string) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : 1);

export const JOBS_PAGE = 10;
export const JOB_TYPES = ['full_time', 'part_time', 'contract', 'internship', 'freelance', 'other'] as const;
export const EVENT_CATS = ['cultural', 'religious', 'social', 'educational', 'sports', 'charity', 'networking', 'other'] as const;

const liveJob = () => and(eq(jobs.status, 'published'), or(isNull(jobs.expiresAt), gt(jobs.expiresAt, new Date())));
const esc = (s: string) => s.replace(/[%_]/g, '\$&');

export const SALARY_STEPS = [2000, 4000, 6000, 10000, 15000];
export const DAY_STEPS = [1, 7, 30];

/** Up to three other open jobs in the same line of work, or else of the same type. */
export async function similarJobs(job: { id: string; industry: string | null; employmentType: (typeof JOB_TYPES)[number] }) {
  const same = job.industry ? ilike(jobs.industry, job.industry.replace(/[\\%_]/g, '\\$&')) : eq(jobs.employmentType, job.employmentType);
  return db.select({ id: jobs.id, title: jobs.title, company: jobs.company, area: jobs.area }).from(jobs).where(and(liveJob(), ne(jobs.id, job.id), same)).orderBy(desc(jobs.createdAt)).limit(3);
}

export async function getJobs(sp: Record<string, string | string[] | undefined>) {
  const search = one(sp, 'search')?.slice(0, 100);
  const area = one(sp, 'area')?.slice(0, 120);
  const industry = one(sp, 'industry')?.slice(0, 80);
  const t = one(sp, 'type');
  const type = (JOB_TYPES as readonly string[]).includes(t ?? '') ? (t as (typeof JOB_TYPES)[number]) : undefined;
  const level = ['entry', 'mid', 'senior', 'executive'].find((v) => v === one(sp, 'level')) as 'entry' | 'mid' | 'senior' | 'executive' | undefined;
  const setting = ['onsite', 'hybrid', 'remote'].find((v) => v === one(sp, 'setting')) as 'onsite' | 'hybrid' | 'remote' | undefined;
  const pay = SALARY_STEPS.find((v) => String(v) === one(sp, 'pay'));
  const days = DAY_STEPS.find((v) => String(v) === one(sp, 'days'));
  const page = pageNum(one(sp, 'page'));

  const f: (SQL | undefined)[] = [liveJob()];
  if (search) f.push(or(ilike(jobs.title, `%${esc(search)}%`), ilike(jobs.company, `%${esc(search)}%`), sql`array_to_string(${jobs.skills}, ' ') ilike ${`%${esc(search)}%`}`));
  if (area) f.push(ilike(jobs.area, esc(area)));
  if (industry) f.push(ilike(jobs.industry, esc(industry)));
  if (type) f.push(eq(jobs.employmentType, type));
  // A job open to any level suits every level.
  if (level) f.push(inArray(jobs.experienceLevel, [level, 'any']));
  if (setting) f.push(eq(jobs.remoteType, setting));
  // Only salaries the employer shows, per month in AED, so the filter cannot reveal a hidden one.
  if (pay) f.push(and(eq(jobs.salaryVisible, true), eq(jobs.salaryCurrency, 'AED'), eq(jobs.salaryPeriod, 'month'), sql`coalesce(${jobs.salaryMax}, ${jobs.salaryMin}) >= ${pay}`));
  if (days) f.push(gte(jobs.createdAt, new Date(Date.now() - days * 86_400_000)));
  const where = and(...f);

  const [[{ total }], rows, areas, sectors, typeCounts, waUrl] = await Promise.all([
    db.select({ total: count() }).from(jobs).where(where),
    db
      .select({ id: jobs.id, title: jobs.title, company: jobs.company, area: jobs.area, type: jobs.employmentType, salaryMin: jobs.salaryMin, salaryMax: jobs.salaryMax, salaryCurrency: jobs.salaryCurrency, salaryPeriod: jobs.salaryPeriod, salaryVisible: jobs.salaryVisible, createdAt: jobs.createdAt })
      .from(jobs)
      .where(where)
      .orderBy(desc(jobs.createdAt))
      .limit(JOBS_PAGE)
      .offset((page - 1) * JOBS_PAGE),
    db.select({ area: jobs.area, n: count() }).from(jobs).where(liveJob()).groupBy(jobs.area).orderBy(desc(count())).limit(12),
    db.select({ industry: jobs.industry, n: count() }).from(jobs).where(and(liveJob(), sql`${jobs.industry} is not null and ${jobs.industry} <> ''`)).groupBy(jobs.industry).orderBy(desc(count())).limit(4),
    db.select({ type: jobs.employmentType, n: count() }).from(jobs).where(liveJob()).groupBy(jobs.employmentType),
    getSetting('site_config:community_whatsapp_url').catch(() => null),
  ]);
  return { params: { search, area, industry, type, level, setting, pay, days, page }, total, rows, areas: areas.map((a) => a.area), sectors: sectors.map((s) => ({ name: s.industry as string, n: s.n })), typeCounts, waUrl: waUrl && /^https:\/\//.test(waUrl) ? waUrl : null };
}

export async function getEvents(sp: Record<string, string | string[] | undefined>) {
  const c = one(sp, 'category');
  const category = (EVENT_CATS as readonly string[]).includes(c ?? '') ? (c as (typeof EVENT_CATS)[number]) : undefined;
  const page = pageNum(one(sp, 'page'));
  const now = new Date();
  const base = and(eq(events.status, 'published'), gte(events.endDate, now));
  const where = category ? and(base, eq(events.category, category)) : base;
  const cols = { id: events.id, title: events.title, category: events.category, startDate: events.startDate, endDate: events.endDate, venue: events.venue, city: events.city, isFree: events.isFree, priceAmount: events.priceAmount, priceCurrency: events.priceCurrency, tags: events.tags, eventType: events.eventType, organisation: organisations.name };
  const by = and(eq(organisations.id, events.organisationId), eq(organisations.status, 'approved'));
  const [[{ total }], rows, [featured], catCounts] = await Promise.all([
    db.select({ total: count() }).from(events).where(where),
    db.select(cols).from(events).leftJoin(organisations, by).where(where).orderBy(events.startDate).limit(9).offset((page - 1) * 9),
    db.select(cols).from(events).leftJoin(organisations, by).where(base).orderBy(events.startDate).limit(1),
    db.select({ category: events.category, n: count() }).from(events).where(base).groupBy(events.category),
  ]);
  return { category, page, total, rows, featured: featured ?? null, catCounts };
}
