import { headers } from 'next/headers';
import { BookmarkButton } from '@/components/bookmarks/bookmark-button';
import { ApplyWithProfile, ReportJob } from '@/components/jobs/job-actions';
import { similarJobs } from '@/components/v2/jobs-events-data';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { Briefcase, Building2, Globe, Lock, Mail, MapPin, Wallet } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { JobReferrals } from '@/components/network/job-referrals';
import { Button } from '@/components/ui/button';
import { JOB_REMOTE_LABELS, JOB_TYPE_LABELS, formatSalary } from '@/components/jobs/job-card';
import { getServerCaller } from '@/lib/trpc/server';
import { getPageMetadata } from '@/lib/metadata';
import { ApplyTrackingLink } from '@/components/jobs/apply-tracking-link';
import { buildJobPostingSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { RichTextContent } from '@/components/editor/rich-text-content';
import { ShareButton } from '@/components/ui/share-button';

const EXPERIENCE_LABELS: Record<string, string> = {
  entry: 'Entry level',
  mid: 'Mid level',
  senior: 'Senior level',
  executive: 'Executive',
  any: 'Any level',
};

// SEO Phase 1.1 — thin wrapper over the centralized getPageMetadata.
// `getById` already gates to published + not-expired (see jobs.ts), so
// a draft/closed/expired job never generates real metadata either.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const caller = await getServerCaller();
  const job = await caller.jobs.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!job) return getPageMetadata({ pageType: 'notFound', entityLabel: 'Job' });

  return getPageMetadata({
    pageType: 'jobDetail',
    title: job.title,
    company: job.company,
    description: job.description,
    industry: job.industry,
    area: job.area,
    employmentType: job.employmentType,
    path: `/jobs/${id}`,
  });
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const caller = await getServerCaller();

  const job = await caller.jobs.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });

  if (!job) notFound();

  // Top 5 Priority Technologies session -- jobs/[id] had no share
  // affordance at all (confirmed via grep: `ShareProfileButton` is
  // member-profile-only). Same real-request-host pattern
  // `/directory/[id]` already uses for its own `shareUrl`.
  const requestHeaders = await headers();
  const host = requestHeaders.get('host') ?? 'abudhabimalayalees.com';
  const shareUrl = `https://${host}/jobs/${id}`;

  const similar = await similarJobs(job);
  const salary = formatSalary(job);
  // SEO Phase 7.5 -- wrapped so a generation bug skips the schema block
  // instead of crashing the whole page (SEO Phase 7.3 task 5 posture).
  const jsonLd = safeBuildSchema(() => buildJobPostingSchema(job));

  return (
    <>
      <SiteHeader />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
      <main className="flex flex-1 flex-col bg-background">
        {job.status !== 'published' && (
          <p role="status" className="mx-auto mt-6 w-[calc(100%-2rem)] max-w-3xl rounded-xl border border-[#f2c14e] bg-[#fff8e1] p-4 text-[#4a3500]">{job.status === 'draft' ? 'Thank you. An admin will check this job before others can see it.' : 'This job is not public. You can change it in your dashboard and send it again.'}</p>
        )}
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/jobs" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
              &larr; Back to jobs board
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {job.status === 'published' && (
                <>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`${job.title} at ${job.company} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-[#0b6b3a] px-4 text-sm font-semibold text-white">Share on WhatsApp</a>
                  <ShareButton url={shareUrl} title={job.title} text={`${job.title} at ${job.company}`} />
                </>
              )}
              <BookmarkButton contentType="job" contentId={job.id} inline />
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-card p-8 shadow-sm">
            <div className="flex items-start gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold">
                <Briefcase className="size-6" strokeWidth={1.75} />
              </span>
              <div>
                <h1 className="font-heading text-2xl font-semibold text-foreground">{job.title}</h1>
                {/* SEO Phase 5.3 task 1 -- "jobs link to company profile,"
                    when a real registered business matches this job's
                    company name (see jobs.ts's own comment on the
                    name-match heuristic and its "no match, no link"
                    graceful degrade). */}
                {job.companyBusinessId ? (
                  <Link
                    href={`/business-directory/${job.companyBusinessId}`}
                    className="flex items-center gap-1.5 text-text-secondary hover:text-gold hover:underline"
                  >
                    <Building2 className="size-4" />
                    View {job.company}&apos;s business profile
                  </Link>
                ) : (
                  <p className="flex items-center gap-1.5 text-text-secondary">
                    <Building2 className="size-4" />
                    {job.company}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-muted px-2.5 py-1 text-text-secondary">
                {JOB_TYPE_LABELS[job.employmentType] ?? job.employmentType}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-text-secondary">
                {JOB_REMOTE_LABELS[job.remoteType] ?? job.remoteType}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-text-secondary">
                {EXPERIENCE_LABELS[job.experienceLevel] ?? job.experienceLevel}
              </span>
              {job.industry && (
                <span className="rounded-full bg-muted px-2.5 py-1 text-text-secondary">{job.industry}</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-text-secondary">
              <span className="flex items-center gap-1">
                <MapPin className="size-4" />
                {job.area}
              </span>
              {salary && (
                <span className="flex items-center gap-1 font-medium text-gold">
                  <Wallet className="size-4" />
                  {salary}
                </span>
              )}
            </div>

            {job.skills && job.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {job.skills.map((skill) => (
                  <span key={skill} className="rounded-full border border-gold/30 px-2 py-0.5 text-xs text-gold">
                    {skill}
                  </span>
                ))}
              </div>
            )}

            {job.descriptionHtml ? (
              <RichTextContent html={job.descriptionHtml} className="text-sm text-foreground/90" />
            ) : (
              <p className="whitespace-pre-line text-sm text-foreground/90">{job.description}</p>
            )}

            {job.expiresAt && job.status === 'published' && <p className="text-sm font-semibold">{job.expiresAt < new Date() ? 'Applications have closed.' : `Apply by ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' }).format(job.expiresAt)}`}</p>}

            <div className="border-t border-border pt-4">
              {job.status !== 'published' || (job.expiresAt && job.expiresAt < new Date()) ? (
                <p className="text-sm text-text-secondary">This job is not taking applications.</p>
              ) : job.applyMethod === 'phone' ? (
                !job.contactInfoVisible ? (
                  <Button render={<Link href={`/login?redirect=/jobs/${job.id}`} />} className="bg-gold text-gold-foreground hover:bg-gold/85"><Lock className="size-4" /> Sign in to get the number</Button>
                ) : job.applyPhone ? (
                  <div className="flex flex-wrap gap-2">
                    <Button render={<ApplyTrackingLink jobId={job.id} href={`https://wa.me/${job.applyPhone.slice(1)}?text=${encodeURIComponent(`Hello, I saw your job "${job.title}" on Abudhabi Malayalees. ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" />} className="min-h-11 bg-[#0b6b3a] text-white hover:bg-[#095730]">Apply on WhatsApp</Button>
                    <Button render={<ApplyTrackingLink jobId={job.id} href={`tel:${job.applyPhone}`} />} variant="outline" className="min-h-11">Call {job.applyPhone}</Button>
                  </div>
                ) : <p className="text-sm text-text-secondary">No number on file.</p>
              ) : job.applyMethod === 'external_url' && job.applyUrl ? (
                <Button
                  render={<ApplyTrackingLink jobId={job.id} href={job.applyUrl} target="_blank" rel="noopener noreferrer" />}
                  className="bg-gold text-gold-foreground hover:bg-gold/85"
                >
                  <Globe className="size-4" />
                  Apply externally
                </Button>
              ) : job.applyMethod === 'email' ? (
                job.contactInfoVisible ? (
                  job.applyEmail ? (
                    <Button render={<ApplyTrackingLink jobId={job.id} href={`mailto:${job.applyEmail}`} />} className="bg-gold text-gold-foreground hover:bg-gold/85">
                      <Mail className="size-4" />
                      {job.applyEmail}
                    </Button>
                  ) : (
                    <p className="text-sm text-text-secondary">No application email on file.</p>
                  )
                ) : (
                  <div className="flex flex-col items-center gap-2 text-sm text-text-secondary">
                    <span className="flex items-center gap-1.5">
                      <Lock className="size-4" />
                      Sign in to view the application email
                    </span>
                    <Button
                      render={<Link href={`/login?redirect=/jobs/${job.id}`} />}
                      className="bg-gold text-gold-foreground hover:bg-gold/85"
                    >
                      Sign in
                    </Button>
                  </div>
                )
              ) : (
                <ApplyWithProfile jobId={job.id} />
              )}
            </div>
            {job.status === 'published' && <ReportJob jobId={job.id} />}
            {job.isMine && job.applyMethod === 'internal' && <Link href={`/jobs/${job.id}/applicants`} className="inline-flex min-h-11 items-center font-semibold underline">See applicants</Link>}
          </div>
        </div>
        {similar.length > 0 && (
          <section aria-labelledby="similar-title" className="mx-auto mb-12 w-[calc(100%-2rem)] max-w-2xl">
            <h2 id="similar-title" className="font-bold text-foreground">Similar jobs</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {similar.map((j) => (
                <li key={j.id}><Link href={`/jobs/${j.id}`} className="block rounded-xl border border-border bg-card p-4"><span className="font-semibold break-words underline">{j.title}</span><span className="block text-sm text-text-secondary">{j.company} · {j.area}</span></Link></li>
              ))}
            </ul>
          </section>
        )}
        <JobReferrals industry={job.industry} />
      </main>
      <SiteFooter />
    </>
  );
}
