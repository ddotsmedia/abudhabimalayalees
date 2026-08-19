import { memo } from 'react';
import Link from 'next/link';
import { Briefcase, Clock, MapPin, Wallet } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { formatRelativeTime } from '@/lib/date-utils';
import { BookmarkButton } from '@/components/bookmarks/bookmark-button';

export const JOB_TYPE_VALUES = [
  'full_time',
  'part_time',
  'contract',
  'internship',
  'freelance',
  'other',
] as const;

export const JOB_TYPE_LABELS: Record<string, string> = {
  full_time: 'Full time',
  part_time: 'Part time',
  contract: 'Contract',
  internship: 'Internship',
  freelance: 'Freelance',
  other: 'Other',
};

export const JOB_REMOTE_LABELS: Record<string, string> = {
  onsite: 'On-site',
  hybrid: 'Hybrid',
  remote: 'Remote',
};

export function formatSalary(job: {
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryPeriod: string;
  salaryVisible: boolean;
}) {
  if (!job.salaryVisible || (!job.salaryMin && !job.salaryMax)) return null;
  const range =
    job.salaryMin && job.salaryMax
      ? `${job.salaryMin.toLocaleString()}–${job.salaryMax.toLocaleString()}`
      : (job.salaryMin ?? job.salaryMax)!.toLocaleString();
  return `${job.salaryCurrency} ${range}/${job.salaryPeriod}`;
}

type JobCardData = {
  id: string;
  title: string;
  company: string;
  area: string;
  employmentType: string;
  remoteType: string;
  industry: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryPeriod: string;
  salaryVisible: boolean;
  // Top 5 Priority Technologies session -- "posted X ago," the brief's
  // own named job-card use case for the new date-fns-backed
  // `formatRelativeTime`. `jobs.list` already selects `createdAt` (see
  // jobs.ts) -- it just wasn't surfaced on the card until now.
  createdAt: string | Date;
};

// SEO Phase 7.9 -- JobCard is rendered up to 12 times per page (`PAGE_SIZE
// = 12` in the matching router) inside a browser component whose own
// raw search-input state (see the file this card is imported into)
// re-renders on every keystroke, before the 300ms debounce ever commits
// a new query. `JobCard` takes only a plain data prop (no function
// props from its parent to go stale), so `memo` is a safe, real win
// here -- not a blanket "wrap everything" pass.
// `index` (optional) — Animations & Real-time Phase 1's card-grid
// stagger entrance, same pattern as BusinessCard/MemberCard.
function JobCardImpl({ job, index }: { job: JobCardData; index?: number }) {
  const salary = formatSalary(job);
  const style = index !== undefined ? { animationDelay: `${Math.min(index, 8) * 40}ms` } : undefined;

  return (
    <div className="relative h-full">
      <BookmarkButton contentType="job" contentId={job.id} />
      <Link href={`/jobs/${job.id}`}>
        <Card
          style={style}
          className="h-full rounded-lg shadow-sm ring-border transition-transform animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards duration-300 hover:-translate-y-0.5 hover:shadow-md"
        >
          <CardContent className="flex flex-col gap-2 py-5">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold">
                <Briefcase className="size-5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                {/* SEO Phase 5.1 -- job title is real content, not decoration;
                    same "card grid = sibling h2 entries" treatment as the other
                    three card types. */}
                <h2 className="truncate font-heading text-base font-semibold text-foreground">{job.title}</h2>
                <p className="truncate text-sm text-text-secondary">{job.company}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="rounded-full bg-muted px-2 py-0.5 text-text-secondary">
                {JOB_TYPE_LABELS[job.employmentType] ?? job.employmentType}
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-text-secondary">
                {JOB_REMOTE_LABELS[job.remoteType] ?? job.remoteType}
              </span>
            </div>
            <span className="flex items-center gap-1 text-xs text-text-secondary">
              <MapPin className="size-3.5" />
              {job.area}
            </span>
            {salary && (
              <span className="flex items-center gap-1 text-xs font-medium text-gold">
                <Wallet className="size-3.5" />
                {salary}
              </span>
            )}
            <span className="flex items-center gap-1 text-xs text-text-secondary">
              <Clock className="size-3.5" />
              Posted {formatRelativeTime(job.createdAt)}
            </span>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}

export const JobCard = memo(JobCardImpl);
