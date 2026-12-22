'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Briefcase, Search } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { JobCard, JOB_TYPE_LABELS, JOB_TYPE_VALUES } from '@/components/jobs/job-card';

export function JobsBrowser() {
  const { data: session } = authClient.useSession();
  // Career Path's own "View similar jobs" link deep-links here with
  // ?search=<role title> — same "read once via useState's initializer"
  // pattern directory-browser.tsx already established for ?skill/?area.
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') ?? '';
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [industryInput, setIndustryInput] = useState('');
  const [industry, setIndustry] = useState('');
  const [areaInput, setAreaInput] = useState('');
  const [area, setArea] = useState('');
  const [employmentType, setEmploymentType] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setIndustry(industryInput);
      setArea(areaInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput, industryInput, areaInput]);

  const { data, isLoading, isFetching } = trpc.jobs.list.useQuery({
    page,
    search: search || undefined,
    industry: industry || undefined,
    area: area || undefined,
    employmentType: employmentType as (typeof JOB_TYPE_VALUES)[number] | undefined,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder="Search title, company, skill..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-11 rounded-lg bg-card pl-9 text-sm"
          />
        </div>
        <Button
          render={<Link href={session?.user ? '/jobs/new' : '/login?redirect=/jobs/new'} />}
          className="hidden shrink-0 bg-gold text-gold-foreground hover:bg-gold/85 sm:inline-flex"
        >
          Post a Job
        </Button>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input
          placeholder="Industry"
          value={industryInput}
          onChange={(e) => setIndustryInput(e.target.value)}
          className="h-10 rounded-lg bg-card text-sm"
        />
        <Input
          placeholder="Area (e.g. Musaffah)"
          value={areaInput}
          onChange={(e) => setAreaInput(e.target.value)}
          className="h-10 rounded-lg bg-card text-sm"
        />
        <Select
          value={employmentType ?? 'all'}
          onValueChange={(value) => {
            setEmploymentType(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Job type" className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any type</SelectItem>
            {JOB_TYPE_VALUES.map((t) => (
              <SelectItem key={t} value={t}>
                {JOB_TYPE_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        render={<Link href={session?.user ? '/jobs/new' : '/login?redirect=/jobs/new'} />}
        className="mb-8 w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:hidden"
      >
        Post a Job
      </Button>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <Briefcase className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No jobs match your search.</p>
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 ${isFetching ? 'opacity-60' : ''}`}
          >
            {data.items.map((job, index) => (
              <JobCard key={job.id} job={job} index={index} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-text-secondary">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
