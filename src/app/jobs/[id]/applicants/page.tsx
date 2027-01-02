import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { and, desc, eq, isNotNull, ne } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { jobApplications, jobs, networkProfiles } from '@/server/db/schema';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = { title: 'Applicants | Abudhabi Malayalees', robots: { index: false } };

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' });
const BTN = 'inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold';

// For the person who posted the job (and admins) only. Applicants agreed to this when they applied.
export default async function ApplicantsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect(`/login?redirect=/jobs/${id}/applicants`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [job] = await db.select({ title: jobs.title, posterId: jobs.posterId }).from(jobs).where(eq(jobs.id, id)).limit(1);
  if (!job || (job.posterId !== session.user.id && session.user.role !== 'admin')) notFound();
  const rows = await db
    .select({ at: jobApplications.createdAt, p: networkProfiles })
    .from(jobApplications)
    .innerJoin(networkProfiles, eq(networkProfiles.userId, jobApplications.userId))
    .where(and(eq(jobApplications.jobId, id), isNotNull(networkProfiles.approvedAt), ne(networkProfiles.status, 'rejected')))
    .orderBy(desc(jobApplications.createdAt))
    .limit(200);
  // The CV route serves the poster only, so an admin is not offered a link that fails.
  const poster = job.posterId === session.user.id;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 text-foreground sm:px-6">
        <Link href={`/jobs/${id}`} className="inline-flex min-h-11 items-center text-sm underline">Back to the job</Link>
        <h1 className="font-heading text-2xl font-bold break-words">Applicants for {job.title}</h1>
        <p className="mt-1 text-sm text-text-secondary">Use these details only to hire for this job.</p>
        {rows.length === 0 ? <p className="mt-6 rounded-2xl border border-border p-8 text-center">Nobody has applied yet.</p> : (
          <ul className="mt-4 flex flex-col gap-3">
            {rows.map(({ at, p }) => (
              <li key={p.id} data-testid="applicant" className="rounded-2xl border border-border bg-card p-4">
                <h2 className="text-lg font-bold break-words">{p.displayName}</h2>
                <p className="break-words">{p.jobTitle}</p>
                <p className="text-sm text-text-secondary">{p.area} · {p.industry} · {p.experience} · applied {DAY.format(at)}</p>
                {p.skills && <p className="mt-1 text-sm break-words">Skills: {p.skills}</p>}
                {p.about && <p className="mt-1 text-sm break-words whitespace-pre-line">{p.about}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.whatsapp && <a href={`https://wa.me/${p.whatsapp.slice(1)}`} target="_blank" rel="noopener noreferrer" className={`${BTN} bg-[#0b6b3a] text-white`}>WhatsApp {p.whatsapp}</a>}
                  {p.cv && poster && <a href={`/api/network/cv/${p.id}`} className={`${BTN} border border-border`}>Download CV</a>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
