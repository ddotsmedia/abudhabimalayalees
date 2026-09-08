'use client';

import { useState } from 'react';
import { ShieldCheck, FileText } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { DOCUMENT_VAULT_TYPE_VALUES } from '@/server/db/schema/enums';

const DOCUMENT_TYPE_LABELS: Record<(typeof DOCUMENT_VAULT_TYPE_VALUES)[number], string> = {
  license: 'License',
  certificate: 'Certificate',
  registration: 'Registration',
  other: 'Other',
};

type VaultItem = {
  id: string;
  documentType: (typeof DOCUMENT_VAULT_TYPE_VALUES)[number];
  ownerKind: 'member' | 'business';
  ownerLabel: string;
  uploadedAt: Date | string;
  expiresAt: Date | string | null;
  accessLog: { userId: string; userLabel: string; action: string; accessedAt: string; ip: string }[];
};

// Registration Phase 4.4 task 3 — admin-only, read-only view of every
// vault document and who has downloaded it. Doesn't decrypt or expose
// fileUrl at all (see admin.ts's auditVaultAccess) — this is an access
// log, not a file browser.
export function AdminVaultAudit() {
  const [page, setPage] = useState(1);
  const [viewingLog, setViewingLog] = useState<VaultItem | null>(null);
  const { data, isLoading } = trpc.admin.auditVaultAccess.useQuery({ page });

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Vault Access Audit</h1>
      <p className="mt-1 text-sm text-text-secondary">{data ? `${data.total} document(s) in the vault` : 'Loading...'}</p>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <ShieldCheck className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No vault documents yet.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {data.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="size-5 shrink-0 text-text-secondary" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {item.ownerLabel} <span className="text-text-secondary">({item.ownerKind})</span>
                  </p>
                  <p className="truncate text-sm text-text-secondary">
                    {DOCUMENT_TYPE_LABELS[item.documentType]} · Uploaded {new Date(item.uploadedAt).toLocaleDateString()}
                    {item.expiresAt && ` · Expires ${new Date(item.expiresAt).toLocaleDateString()}`}
                    {' · '}
                    {item.accessLog.length} access{item.accessLog.length === 1 ? '' : 'es'}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setViewingLog(item)} className="shrink-0">
                <ShieldCheck className="size-3.5" />
                View access log
              </Button>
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
          <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
            Next
          </Button>
        </div>
      )}

      <Dialog open={!!viewingLog} onOpenChange={(open) => !open && setViewingLog(null)}>
        {viewingLog && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>Access log — {viewingLog.ownerLabel}</DialogTitle>
            {viewingLog.accessLog.length === 0 ? (
              <p className="mt-4 text-sm text-text-secondary">No downloads recorded yet.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-2">
                {[...viewingLog.accessLog].reverse().map((entry, i) => (
                  <li key={i} className="rounded-lg border border-border p-3 text-sm">
                    <p className="font-medium text-foreground">{entry.userLabel}</p>
                    <p className="text-text-secondary">
                      {entry.action} · {new Date(entry.accessedAt).toLocaleString()} · {entry.ip}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
