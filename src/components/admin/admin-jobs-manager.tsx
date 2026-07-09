'use client';

import { useEffect, useState } from 'react';
import { Search, Pencil, Trash2, Briefcase } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { JOB_TYPE_VALUES } from '@/components/jobs/job-card';

const STATUS_VALUES = ['draft', 'published', 'closed', 'expired'] as const;

type Job = {
  id: string;
  title: string;
  company: string;
  area: string;
  employmentType: (typeof JOB_TYPE_VALUES)[number];
  description: string;
  salaryVisible: boolean;
  status: (typeof STATUS_VALUES)[number];
};

export function AdminJobsManager() {
  const utils = trpc.useUtils();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Job | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading } = trpc.jobs.adminList.useQuery({ page, search: search || undefined });

  const updateJob = trpc.jobs.adminUpdate.useMutation({
    onSuccess: () => {
      utils.jobs.adminList.invalidate();
      setEditing(null);
    },
  });
  const deleteJob = trpc.jobs.adminDelete.useMutation({
    onSuccess: () => utils.jobs.adminList.invalidate(),
  });

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Jobs</h1>
      <p className="mt-1 text-sm text-text-secondary">
        {data ? `${data.total} total` : 'Loading...'} — closed/expired/draft listings aren&apos;t shown on the public board.
      </p>

      <div className="relative mt-6 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
        <Input
          type="search"
          placeholder="Search title or company..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="h-10 rounded-lg bg-card pl-9 text-sm"
        />
      </div>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <Briefcase className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No jobs match.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {data.items.map((j) => (
            <div
              key={j.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  {j.title} <span className="text-text-secondary">@ {j.company}</span>
                </p>
                <p className="truncate text-sm text-text-secondary">
                  {j.area} · <span className={j.status === 'published' ? 'text-gold' : ''}>{j.status}</span>
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditing(j)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete job "${j.title}"? This cannot be undone.`)) {
                      deleteJob.mutate({ id: j.id });
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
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

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>Edit {editing.title}</DialogTitle>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                updateJob.mutate({
                  id: editing.id,
                  title: editing.title,
                  company: editing.company,
                  area: editing.area,
                  employmentType: editing.employmentType,
                  description: editing.description,
                  salaryVisible: editing.salaryVisible,
                  status: editing.status,
                });
              }}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-title">Title</Label>
                  <Input
                    id="edit-title"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-company">Company</Label>
                  <Input
                    id="edit-company"
                    value={editing.company}
                    onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>Type</Label>
                  <Select
                    value={editing.employmentType}
                    onValueChange={(v) => v && setEditing({ ...editing, employmentType: v as Job['employmentType'] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {JOB_TYPE_VALUES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Status</Label>
                  <Select
                    value={editing.status}
                    onValueChange={(v) => v && setEditing({ ...editing, status: v as Job['status'] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_VALUES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-area">Area</Label>
                <Input id="edit-area" value={editing.area} onChange={(e) => setEditing({ ...editing, area: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  rows={4}
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="edit-salary-visible"
                  checked={editing.salaryVisible}
                  onCheckedChange={(c) => setEditing({ ...editing, salaryVisible: c === true })}
                />
                <Label htmlFor="edit-salary-visible" className="font-normal">
                  Show salary publicly
                </Label>
              </div>

              {updateJob.error && <p className="text-sm text-error">{updateJob.error.message}</p>}

              <Button type="submit" disabled={updateJob.isPending} className="bg-gold text-foreground hover:bg-gold/85">
                {updateJob.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
