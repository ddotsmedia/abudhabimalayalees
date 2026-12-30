'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Briefcase, Pencil, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { JOB_TYPE_LABELS, JOB_TYPE_VALUES } from '@/components/jobs/job-card';

type MyJob = {
  id: string;
  title: string;
  company: string;
  area: string;
  employmentType: (typeof JOB_TYPE_VALUES)[number];
  description: string;
  salaryVisible: boolean;
  status: 'draft' | 'published' | 'closed' | 'expired';
  expiresAt: string | Date | null;
};

const STATUS_LABELS: Record<string, string> = { draft: 'Waiting for approval', published: 'Published', closed: 'Not public', expired: 'Expired' };

// Same reasoning as MyClassifiedsSection's displayStatus — jobs.status
// doesn't flip to 'expired' on its own either, so a published post past
// its expiresAt still reads 'published' in the DB.
function displayStatus(item: MyJob): string {
  if (item.status === 'published' && item.expiresAt && new Date(item.expiresAt) < new Date()) return 'expired';
  return item.status;
}

export function MyJobsSection() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.jobs.myListings.useQuery();
  const [editing, setEditing] = useState<MyJob | null>(null);

  const updateJob = trpc.jobs.update.useMutation({
    onSuccess: () => {
      utils.jobs.myListings.invalidate();
      setEditing(null);
    },
  });
  const deleteJob = trpc.jobs.delete.useMutation({
    onSuccess: () => utils.jobs.myListings.invalidate(),
  });

  const closeJob = trpc.jobs.close.useMutation({
    onSuccess: () => utils.jobs.myListings.invalidate(),
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Briefcase className="size-10 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You haven&apos;t posted any jobs yet.</p>
        <Button render={<Link href="/jobs/new" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Post a job
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        {data.map((job) => {
          const status = displayStatus(job);
          return (
            <div
              key={job.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  {job.title} <span className="text-text-secondary">@ {job.company}</span>
                </p>
                <p className="truncate text-sm text-text-secondary">
                  {JOB_TYPE_LABELS[job.employmentType] ?? job.employmentType} · {job.area} ·{' '}
                  <span className={status === 'published' ? 'text-gold' : ''}>{STATUS_LABELS[status] ?? status}</span>
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button variant="outline" size="sm" render={<Link href={`/jobs/${job.id}`} />}>
                  View
                </Button>
                <Button variant="outline" size="sm" render={<Link href={`/jobs/${job.id}/applicants`} />}>
                  Applicants
                </Button>
                {(status === 'published' || status === 'draft') && (
                  <Button variant="outline" size="sm" disabled={closeJob.isPending} onClick={() => { if (confirm(`Mark "${job.title}" as filled? It leaves the jobs page.`)) closeJob.mutate({ id: job.id }); }}>
                    Position filled
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setEditing(job)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete "${job.title}"? This cannot be undone.`)) {
                      deleteJob.mutate({ id: job.id });
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          );
        })}
      </div>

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
                  description: editing.description,
                  salaryVisible: editing.salaryVisible,
                });
              }}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="d-title">Title</Label>
                  <Input id="d-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="d-company">Company</Label>
                  <Input id="d-company" value={editing.company} onChange={(e) => setEditing({ ...editing, company: e.target.value })} required />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="d-area">Area</Label>
                <Input id="d-area" value={editing.area} onChange={(e) => setEditing({ ...editing, area: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="d-description">Description</Label>
                <Textarea
                  id="d-description"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  rows={5}
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="d-salary-visible"
                  checked={editing.salaryVisible}
                  onCheckedChange={(c) => setEditing({ ...editing, salaryVisible: c === true })}
                />
                <Label htmlFor="d-salary-visible" className="font-normal">
                  Show salary publicly
                </Label>
              </div>

              {updateJob.error && <p className="text-sm text-error">{updateJob.error.message}</p>}

              <Button type="submit" disabled={updateJob.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {updateJob.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
