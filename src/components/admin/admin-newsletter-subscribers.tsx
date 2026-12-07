'use client';

import { useRef, useState } from 'react';
import Papa from 'papaparse';
import { neutralizeCsvFormula } from '@/lib/csv';
import { Mail, UploadCloud, Trash2, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function downloadCsv(filename: string, rows: { email: string; name: string | null; subscribedAt: Date | string; unsubscribedAt: Date | string | null }[]) {
  const csv = Papa.unparse(rows.map((r) => ({ email: neutralizeCsvFormula(r.email), name: neutralizeCsvFormula(r.name ?? ''), subscribed_at: formatDate(r.subscribedAt), status: r.unsubscribedAt ? 'unsubscribed' : 'active' })));
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminNewsletterSubscribers() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState(1);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<{ created: number; duplicates: number; failed: number } | null>(null);

  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.adminNewsletter.listSubscribers.useQuery({ page });
  const addSubscriber = trpc.adminNewsletter.addSubscriber.useMutation({
    onSuccess: () => {
      setEmail('');
      setName('');
      setAddError(null);
      utils.adminNewsletter.listSubscribers.invalidate();
    },
    onError: (err) => setAddError(err.message),
  });
  const removeSubscriber = trpc.adminNewsletter.removeSubscriber.useMutation({ onSuccess: () => utils.adminNewsletter.listSubscribers.invalidate() });
  const importSubscribers = trpc.adminNewsletter.importSubscribers.useMutation({
    onSuccess: (result) => {
      setImportResult(result);
      utils.adminNewsletter.listSubscribers.invalidate();
    },
  });

  const onImportFile = async (file: File | undefined) => {
    if (!file) return;
    setImportResult(null);
    const text = await file.text();
    const { data: rows } = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
    if (rows.length > 0) importSubscribers.mutate({ rows });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <p className="text-sm font-medium text-foreground">Add a subscriber</p>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!email.trim()) return;
            addSubscriber.mutate({ email: email.trim(), name: name.trim() || undefined });
          }}
        >
          <Input placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
          <Input placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} className="h-10" />
          <Button type="submit" disabled={addSubscriber.isPending}>
            <Mail className="size-3.5" />
            Add
          </Button>
        </form>
        {addError && <p className="text-sm text-error">{addError}</p>}

        <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={(e) => onImportFile(e.target.files?.[0])} />
          <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={importSubscribers.isPending}>
            <UploadCloud className="size-3.5" />
            Import CSV (email, name)
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={async () => {
              const all = await utils.adminNewsletter.listAllSubscribersForExport.fetch();
              downloadCsv('newsletter-subscribers.csv', all);
            }}
          >
            <Download className="size-3.5" />
            Export CSV
          </Button>
          {importResult && (
            <p className="text-xs text-text-secondary">
              {importResult.created} added · {importResult.duplicates} duplicates · {importResult.failed} invalid
            </p>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : !data || data.subscribers.length === 0 ? (
        <p className="py-10 text-center text-sm text-text-secondary">No subscribers yet.</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-card text-left text-xs text-text-secondary">
                  <th className="px-3 py-2 font-medium">Email</th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Source</th>
                  <th className="px-3 py-2 font-medium">Subscribed</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {data.subscribers.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="px-3 py-2">{s.email}</td>
                    <td className="px-3 py-2 text-text-secondary">{s.name ?? '—'}</td>
                    <td className="px-3 py-2 text-text-secondary">{s.source}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-text-secondary">{formatDate(s.subscribedAt)}</td>
                    <td className="px-3 py-2">{s.unsubscribedAt ? <span className="text-text-secondary">Unsubscribed</span> : <span className="text-success">Active</span>}</td>
                    <td className="px-3 py-2 text-right">
                      <Button variant="ghost" size="sm" onClick={() => removeSubscriber.mutate({ id: s.id })}>
                        <Trash2 className="size-3.5 text-error" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-text-secondary">
              Page {data.page} of {totalPages} · {data.total} total
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="size-3.5" />
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
