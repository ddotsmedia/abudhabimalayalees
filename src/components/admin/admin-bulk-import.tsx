'use client';

import { useRef, useState } from 'react';
import Papa from 'papaparse';
import { UploadCloud, CheckCircle2, XCircle, FileWarning, Copy } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';

type ImportMode = 'members' | 'businesses';

const COLUMNS: Record<ImportMode, string[]> = {
  members: ['name', 'email', 'phone', 'career_level', 'areas'],
  businesses: ['name', 'category', 'phone', 'primary_location', 'business_hours'],
};

type RowOutcome = { row: number; status: 'valid' | 'error' | 'duplicate'; errors: string[] };
type ImportResult = { imported: boolean; created: number; failed: number; duplicates: number; results: RowOutcome[] };

function parseCsv(text: string): Record<string, string>[] {
  const { data } = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  return data;
}

// Registration Phase 7.3 — same radio-selector requirement (task 2) as a
// two-way segmented toggle, matching this app's existing tab-bar styling
// (dashboard-view.tsx) rather than introducing a new RadioGroup
// primitive this codebase doesn't otherwise have.
export function AdminBulkImport() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<ImportMode>('members');
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const bulkImportMembers = trpc.admin.bulkImportMembers.useMutation();
  const bulkImportBusinesses = trpc.admin.bulkImportBusinesses.useMutation();
  const submitting = bulkImportMembers.isPending || bulkImportBusinesses.isPending;

  const switchMode = (next: ImportMode) => {
    setMode(next);
    setRows([]);
    setResult(null);
    setParseError(null);
    setSubmitError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onFile = async (file: File | undefined) => {
    setParseError(null);
    setResult(null);
    setSubmitError(null);
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseCsv(text);
      if (parsed.length === 0) {
        setParseError('No rows found in that CSV.');
        setRows([]);
        return;
      }
      setRows(parsed);
    } catch {
      setParseError('Could not read that file. Check it is valid CSV.');
      setRows([]);
    }
  };

  const onImport = async () => {
    if (rows.length === 0) return;
    setSubmitError(null);
    try {
      const response = mode === 'members' ? await bulkImportMembers.mutateAsync({ rows }) : await bulkImportBusinesses.mutateAsync({ rows });
      setResult(response);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  const reset = () => {
    setRows([]);
    setResult(null);
    setParseError(null);
    setSubmitError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const columns = COLUMNS[mode];
  const preview = rows.slice(0, 10);

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Bulk Import</h1>
      <p className="mt-1 text-sm text-text-secondary">Import members or businesses from a CSV file. All rows must be valid — there are no partial imports.</p>

      <div className="mt-6 flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex gap-1 rounded-lg border border-border p-1">
        {(['members', 'businesses'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
              mode === m ? 'bg-gold text-gold-foreground' : 'text-text-secondary hover:text-foreground'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="bulk-import-file" className="text-sm font-medium text-gold-foreground">
          CSV file
        </label>
        <p className="flex flex-wrap items-center gap-1 text-sm text-text-secondary">
          Columns: <code className="rounded bg-muted px-1 py-0.5 text-xs">{columns.join(', ')}</code>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(columns.join(','))}
            aria-label="Copy header row"
            className="text-text-secondary hover:text-foreground"
          >
            <Copy className="size-3.5" />
          </button>
        </p>
        <input
          id="bulk-import-file"
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => onFile(e.target.files?.[0])}
          className="text-sm text-text-secondary file:mr-3 file:rounded-md file:border-0 file:bg-gold/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-gold hover:file:bg-gold/20"
        />
      </div>

      {parseError && (
        <p className="flex items-center gap-2 text-sm text-error">
          <FileWarning className="size-4 shrink-0" /> {parseError}
        </p>
      )}

      {rows.length > 0 && !result && (
        <>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-text-secondary">
                <tr>
                  <th className="px-3 py-2">#</th>
                  {columns.map((c) => (
                    <th key={c} className="px-3 py-2">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((r, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-3 py-2 text-text-secondary">{i + 1}</td>
                    {columns.map((c) => (
                      <td key={c} className="max-w-40 truncate px-3 py-2">
                        {r[c] || <span className="text-text-secondary">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-text-secondary">
            Showing {preview.length} of {rows.length} row{rows.length === 1 ? '' : 's'}.
          </p>

          {submitError && <p className="text-sm text-error">{submitError}</p>}

          <div className="flex flex-wrap gap-2">
            <Button disabled={submitting} onClick={onImport} className="bg-gold text-gold-foreground hover:bg-gold/85">
              <UploadCloud className="size-4" />
              {submitting ? 'Importing...' : `Import ${rows.length} ${mode}`}
            </Button>
            <Button variant="outline" disabled={submitting} onClick={reset}>
              Cancel
            </Button>
          </div>
        </>
      )}

      {result && (
        <div className="flex flex-col gap-4">
          {!result.imported && (
            <p className="flex items-center gap-2 text-sm font-medium text-error">
              <XCircle className="size-4 shrink-0" />
              Nothing was imported — fix the errors below and re-upload. No partial imports.
            </p>
          )}
          <p className="text-sm text-text-secondary">
            {result.created} created, {result.failed} failed, {result.duplicates} skipped duplicate{result.duplicates === 1 ? '' : 's'}.
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-text-secondary">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {result.results.map((r) => (
                  <tr key={r.row} className="border-t border-border">
                    <td className="px-3 py-2 text-text-secondary">{r.row}</td>
                    <td className="px-3 py-2">
                      {r.status === 'valid' && (
                        <span className="flex items-center gap-1.5 text-gold">
                          <CheckCircle2 className="size-4" /> {result.imported ? 'Created' : 'Valid'}
                        </span>
                      )}
                      {r.status === 'duplicate' && <span className="text-blue-600">Duplicate</span>}
                      {r.status === 'error' && (
                        <span className="flex items-center gap-1.5 text-error">
                          <XCircle className="size-4" /> Error
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-text-secondary">{r.errors.join('; ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button variant="outline" onClick={reset} className="self-start">
            Import another file
          </Button>
        </div>
      )}
      </div>
    </div>
  );
}
