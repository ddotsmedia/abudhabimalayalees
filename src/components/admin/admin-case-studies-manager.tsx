'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, ExternalLink } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ProseMarkdown } from '@/components/ui/prose-markdown';

type AdminCaseStudy = {
  id: string;
  businessId: string;
  businessName: string;
  title: string;
  slug: string;
  challengeSection: string;
  solutionSection: string;
  resultsSection: string;
  clientName: string | null;
  clientIndustry: string | null;
  isPublished: boolean;
  createdAt: Date;
};

// Business Directory Phase 1.4 task 2's "admin approves" — a real,
// content-visible review step: `adminListCaseStudies` already returns
// every column (including the three narrative sections), so viewing the
// full submission before approving doesn't need a second query. The
// public detail page can't serve as a "preview" for an unpublished
// submission — `businesses.getCaseStudy` (and the page built on it)
// deliberately 404s anything not yet `isPublished`, same gate as every
// other published-only content type in this app — so this dialog is the
// only way to see a pending submission's actual content.
function CaseStudyDialog({ caseStudy, onClose, onToggle, isPending }: { caseStudy: AdminCaseStudy; onClose: () => void; onToggle: () => void; isPending: boolean }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] w-[92vw] max-w-xl overflow-y-auto rounded-xl bg-card p-6">
        <DialogTitle>{caseStudy.title}</DialogTitle>
        <p className="mt-1 text-sm text-text-secondary">
          {caseStudy.businessName}
          {caseStudy.clientName ? ` · Client: ${caseStudy.clientName}` : ''}
          {caseStudy.clientIndustry ? ` (${caseStudy.clientIndustry})` : ''}
        </p>

        <div className="mt-4 flex flex-col gap-4">
          <div>
            <h3 className="font-heading text-sm font-semibold text-gold-foreground">The Challenge</h3>
            <ProseMarkdown content={caseStudy.challengeSection} />
          </div>
          <div>
            <h3 className="font-heading text-sm font-semibold text-gold-foreground">The Solution</h3>
            <ProseMarkdown content={caseStudy.solutionSection} />
          </div>
          <div>
            <h3 className="font-heading text-sm font-semibold text-gold-foreground">The Results</h3>
            <ProseMarkdown content={caseStudy.resultsSection} />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2">
          <Button disabled={isPending} onClick={onToggle} className={caseStudy.isPublished ? '' : 'bg-gold text-gold-foreground hover:bg-gold/85'} variant={caseStudy.isPublished ? 'outline' : 'default'}>
            {caseStudy.isPublished ? 'Unpublish' : 'Approve & Publish'}
          </Button>
          {caseStudy.isPublished && (
            <Link
              href={`/business-directory/${caseStudy.businessId}/case-study/${caseStudy.slug}`}
              target="_blank"
              className="flex items-center gap-1 text-sm text-gold hover:underline"
            >
              <ExternalLink className="size-3.5" />
              View live
            </Link>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AdminCaseStudiesManager() {
  const utils = trpc.useUtils();
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<AdminCaseStudy | null>(null);

  const { data, isLoading } = trpc.businesses.adminListCaseStudies.useQuery({ page });
  const publish = trpc.businesses.publishCaseStudy.useMutation({
    onSuccess: () => {
      utils.businesses.adminListCaseStudies.invalidate();
      setViewing(null);
    },
  });

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Case Studies</h1>
      <p className="mt-1 text-sm text-text-secondary">{data ? `${data.total} total` : 'Loading...'} — unpublished submissions sort first.</p>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <BookOpen className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No case studies yet.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {(data.items as AdminCaseStudy[]).map((cs) => (
            <button
              key={cs.id}
              type="button"
              onClick={() => setViewing(cs)}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-left sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{cs.title}</p>
                <p className="truncate text-sm text-text-secondary">
                  {cs.businessName} · {new Date(cs.createdAt).toLocaleDateString('en-GB')}
                </p>
              </div>
              <span
                className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${cs.isPublished ? 'bg-success/15 text-success' : 'bg-gold/15 text-gold-text'}`}
              >
                {cs.isPublished ? 'Published' : 'Pending'}
              </span>
            </button>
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
          <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
            Next
          </Button>
        </div>
      )}

      {viewing && (
        <CaseStudyDialog
          caseStudy={viewing}
          onClose={() => setViewing(null)}
          isPending={publish.isPending}
          onToggle={() => publish.mutate({ id: viewing.id, isPublished: !viewing.isPublished })}
        />
      )}
    </div>
  );
}
