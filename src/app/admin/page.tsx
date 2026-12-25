import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, BookOpen, Briefcase, Building2, CalendarDays, CheckCircle2, CreditCard, FileText, Images, Handshake, ClipboardCheck, Newspaper, Plus, Tag, UserPlus, Users } from 'lucide-react';
import { auth } from '@/lib/auth';
import { getServerCaller } from '@/lib/trpc/server';
import { formatMemberNo } from '@/lib/member-number';
import { AdminComplianceSummary } from '@/components/admin/admin-compliance-summary';
import { RegistrationsChart } from '@/components/admin/registrations-chart';

export const metadata: Metadata = { title: 'Admin Dashboard | Abudhabi Malayalees' };

const PANEL = 'rounded-2xl border border-border bg-card';
const TZ = 'Asia/Dubai';

const WAITING = [
  { key: 'group', one: 'group registration', many: 'group registrations', href: '/admin/adm-group-registrations', icon: UserPlus },
  { key: 'llh', one: 'LLH card application', many: 'LLH card applications', href: '/admin/llh-registrations', icon: CreditCard },
  { key: 'business', one: 'business', many: 'businesses', href: '/admin/businesses', icon: Building2 },
  { key: 'verifications', one: 'ID verification', many: 'ID verifications', href: '/admin/verifications', icon: BadgeCheck },
  { key: 'posts', one: 'post by a member', many: 'posts by members', href: '/admin/approvals', icon: ClipboardCheck },
  { key: 'partners', one: 'discount partner request', many: 'discount partner requests', href: '/admin/partners', icon: Handshake },
  { key: 'caseStudies', one: 'case study', many: 'case studies', href: '/admin/case-studies', icon: FileText },
] as const;

const TOTALS = [
  { key: 'group', label: 'Group members', href: '/admin/adm-group-registrations', icon: UserPlus, tint: 'bg-[#e6eeff] text-[#1f4fd8]' },
  { key: 'llh', label: 'LLH card applications', href: '/admin/llh-registrations', icon: CreditCard, tint: 'bg-v2-gold-tint text-[#8a5a00]' },
  { key: 'accounts', label: 'Website accounts', href: '/admin/members', icon: Users, tint: 'bg-v2-green-tint text-v2-green' },
  { key: 'business', label: 'Businesses', href: '/admin/businesses', icon: Building2, tint: 'bg-[#f1ebff] text-[#6d3fd6]' },
] as const;

const CONTENT = [
  { key: 'events', label: 'Events', href: '/admin/events', icon: CalendarDays },
  { key: 'news', label: 'News posts', href: '/admin/news', icon: Newspaper },
  { key: 'jobs', label: 'Jobs', href: '/admin/jobs', icon: Briefcase },
  { key: 'info', label: 'Info Hub guides', href: '/admin/info', icon: BookOpen },
  { key: 'gallery', label: 'Gallery photos', href: '/admin/gallery', icon: Images },
  { key: 'classifieds', label: 'Classifieds', href: '/admin/classifieds', icon: Tag },
] as const;

const QUICK = [
  { label: 'Add event', href: '/admin/events' },
  { label: 'Add news', href: '/admin/news' },
  { label: 'Add guide', href: '/admin/info' },
];

const STATUS = {
  pending: { label: 'Pending', cls: 'bg-v2-gold-tint text-[#8a5a00]' },
  contacted: { label: 'Contacted', cls: 'bg-[#e6eeff] text-[#1f4fd8]' },
  completed: { label: 'Approved', cls: 'bg-v2-green-tint text-v2-green' },
  rejected: { label: 'Rejected', cls: 'bg-[#fdecec] text-[#a11d1d]' },
} as const;

type Recent = { id: string; name: string; memberNo: number | null; place: string; status: keyof typeof STATUS; at: Date };

function RecentList({ title, href, rows, empty }: { title: string; href: string; rows: Recent[]; empty: string }) {
  const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TZ });
  return (
    <section className={`${PANEL} min-w-0`}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className="font-heading text-base font-bold text-foreground">{title}</h2>
        <Link href={href} className="inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-v2-brand hover:underline">
          See all <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-text-secondary">{empty}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-5 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold text-foreground" aria-hidden="true">
                {r.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{r.name}</p>
                <p className="truncate text-[13px] text-text-secondary">
                  {r.memberNo ? `${formatMemberNo(r.memberNo)}, ` : ''}
                  {r.place}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
                <p className="mt-0.5 text-xs text-text-secondary">{when.format(r.at)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function AdminDashboardPage() {
  const caller = await getServerCaller();
  const [d, session] = await Promise.all([caller.adminDashboard.overview(), auth.api.getSession({ headers: await headers() })]);
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(now));
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const waiting = WAITING.filter((w) => d.pending[w.key] > 0);

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-text-secondary">
            {new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }).format(now)}
          </p>
          <h1 className="mt-0.5 font-heading text-2xl font-bold text-foreground sm:text-[28px]">
            {greeting}
            {session?.user.name ? `, ${session.user.name.split(' ')[0]}` : ''}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <Link key={q.label} href={q.href} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold text-foreground hover:border-v2-brand hover:text-v2-brand">
              <Plus className="size-4" aria-hidden="true" /> {q.label}
            </Link>
          ))}
        </div>
      </div>

      <section aria-labelledby="waiting" className="overflow-hidden rounded-2xl bg-v2-navy p-5 text-white sm:p-6">
        <h2 id="waiting" className="font-heading text-lg font-bold">Waiting for you</h2>
        {waiting.length === 0 ? (
          <p className="mt-2 flex items-center gap-2 text-[#c7d0e6]">
            <CheckCircle2 className="size-5 text-v2-gold" aria-hidden="true" /> Nothing is waiting. You are up to date.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
            {waiting.map(({ key, one, many, href, icon: Icon }) => (
              <li key={key}>
                <Link href={href} className="flex items-center gap-4 rounded-xl border border-white/15 bg-white/[0.06] p-4 transition-colors hover:border-v2-gold hover:bg-white/10">
                  <Icon className="size-6 shrink-0 text-v2-gold" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-heading text-2xl leading-tight font-bold">{d.pending[key]}</span>
                    <span className="block text-sm text-[#c7d0e6]">{d.pending[key] === 1 ? one : many} to check</span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-[#9fb0d6]" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {TOTALS.map(({ key, label, href, icon: Icon, tint }) => (
          <li key={key}>
            <Link href={href} className={`${PANEL} flex h-full flex-col gap-3 p-4 transition-shadow hover:shadow-md sm:p-5`}>
              <span className="flex items-start justify-between gap-2">
                <span className="font-heading text-3xl leading-none font-bold text-foreground">{d.totals[key].total}</span>
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint}`}>
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">{label}</span>
                <span className="block text-[13px] text-text-secondary">{d.totals[key].week > 0 ? `${d.totals[key].week} new in 7 days` : 'None new in 7 days'}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className={`${PANEL} min-w-0 p-5`}>
          <h2 className="mb-2 font-heading text-base font-bold text-foreground">Registrations in the last 30 days</h2>
          <RegistrationsChart data={d.chart} />
        </section>
        <section className={`${PANEL} min-w-0 p-5`}>
          <h2 className="font-heading text-base font-bold text-foreground">Website content</h2>
          <ul className="mt-2 divide-y divide-border">
            {CONTENT.map(({ key, label, href, icon: Icon }) => (
              <li key={key}>
                <Link href={href} className="flex min-h-11 items-center gap-3 text-sm font-medium text-foreground hover:text-v2-brand">
                  <Icon className="size-[18px] text-text-secondary" strokeWidth={1.75} aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {d.content[key] > 0 ? <span className="font-bold">{d.content[key]}</span> : <span className="font-semibold text-v2-brand">Add the first</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <RecentList title="Latest group registrations" href="/admin/adm-group-registrations" rows={d.recentGroup} empty="No group registrations yet." />
        <RecentList title="Latest LLH card applications" href="/admin/llh-registrations" rows={d.recentLlh} empty="No card applications yet." />
      </div>

      <details className={`${PANEL} px-5 py-4`}>
        <summary className="cursor-pointer font-heading text-base font-bold text-foreground">Data quality check</summary>
        <AdminComplianceSummary />
      </details>
    </div>
  );
}
