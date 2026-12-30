'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { NETWORK_INDUSTRIES } from '@/lib/network-options';
import { JOB_TYPE_LABELS, JOB_TYPE_VALUES } from '@/components/jobs/job-card';

const BTN = 'inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold disabled:opacity-50';
const PRIMARY = `${BTN} bg-[#0f766e] text-white hover:bg-[#115e59]`;
const PLAIN = `${BTN} border border-border bg-card`;
const FIELD = 'min-h-11 w-full rounded-lg border border-border bg-card px-3 text-sm';

/** "Through this site": sends the member's approved network profile to the employer. */
export function ApplyWithProfile({ jobId }: { jobId: string }) {
  const { data: session, isPending } = authClient.useSession();
  const utils = trpc.useUtils();
  const [agree, setAgree] = useState(false);
  const { data } = trpc.jobs.myApplication.useQuery({ jobId }, { enabled: !!session });
  const done = () => utils.jobs.myApplication.invalidate({ jobId });
  const apply = trpc.jobs.sendApplication.useMutation({ onSuccess: done });
  const withdraw = trpc.jobs.withdraw.useMutation({ onSuccess: done });

  if (isPending) return null;
  if (!session) return <Link href={`/login?redirect=/jobs/${jobId}`} className={PRIMARY}>Sign in to apply</Link>;
  if (!data) return null;
  if (data.applied) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p role="status" className="font-semibold text-[#0b6b3a]">You have applied. The employer can see your profile.</p>
        <button type="button" className={PLAIN} disabled={withdraw.isPending} onClick={() => withdraw.mutate({ jobId })}>Take back my application</button>
      </div>
    );
  }
  if (data.profile !== 'ready') {
    return (
      <div className="flex flex-col items-start gap-2 text-sm">
        <p>{data.profile === 'none' ? 'Apply with your network profile. Create it once, it is free.' : 'Your network profile is waiting for approval. You can apply after that.'}</p>
        <Link href="/network/profile" className={PRIMARY}>{data.profile === 'none' ? 'Create my profile' : 'My profile'}</Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <label className="flex min-h-11 items-start gap-2 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5" />
        Send the employer my network profile, CV and WhatsApp number.
      </label>
      <button type="button" className={PRIMARY} disabled={!agree || apply.isPending} onClick={() => apply.mutate({ jobId, agree: true })}>Apply with my profile</button>
      {apply.error && <p role="alert" className="text-sm text-error">{apply.error.message}</p>}
    </div>
  );
}

export function ReportJob({ jobId }: { jobId: string }) {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const report = trpc.jobs.report.useMutation();

  if (report.isSuccess) return <p role="status" className="text-sm font-semibold">Thank you. Our team will check this job.</p>;
  if (!open) {
    return <button type="button" disabled={isPending} className="inline-flex min-h-11 items-center text-sm text-text-secondary underline" onClick={() => (session ? setOpen(true) : router.push(`/login?redirect=/jobs/${jobId}`))}>Report this job</button>;
  }
  return (
    <form className="flex flex-col items-start gap-2" onSubmit={(e) => { e.preventDefault(); report.mutate({ jobId, reason }); }}>
      <label className="flex w-full flex-col gap-1.5 text-sm font-medium">
        What is wrong with this job?
        <textarea required minLength={5} maxLength={300} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-lg border border-border bg-card p-3 font-normal" placeholder="For example: they asked me to pay a fee" />
      </label>
      <div className="flex gap-2">
        <button className={PRIMARY} disabled={report.isPending}>Send report</button>
        <button type="button" className={PLAIN} onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {report.error && <p role="alert" className="text-sm text-error">{report.error.message}</p>}
    </form>
  );
}

export function JobAlertForm({ current }: { current: { industry: string; employmentType: string } | null }) {
  const router = useRouter();
  const [industry, setIndustry] = useState(current?.industry ?? '');
  const [type, setType] = useState(current?.employmentType ?? '');
  const save = trpc.jobs.setAlert.useMutation({ onSuccess: () => router.refresh() });
  return (
    <form className="mt-3 grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate({ industry, employmentType: type as '' | (typeof JOB_TYPE_VALUES)[number] }); }}>
      <label className="flex flex-col gap-1 text-sm font-medium">Line of work
        <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={FIELD}><option value="">Any</option>{NETWORK_INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">Job type
        <select value={type} onChange={(e) => setType(e.target.value)} className={FIELD}><option value="">Any</option>{JOB_TYPE_VALUES.map((t) => <option key={t} value={t}>{JOB_TYPE_LABELS[t]}</option>)}</select>
      </label>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button className={PRIMARY} disabled={save.isPending}>{current ? 'Change alert' : 'Turn on alert'}</button>
        {current && <button type="button" className={PLAIN} disabled={save.isPending} onClick={() => { setIndustry(''); setType(''); save.mutate(null); }}>Turn off</button>}
      </div>
      {save.error && <p role="alert" className="text-sm text-error sm:col-span-2">Could not save. Please try again.</p>}
    </form>
  );
}
