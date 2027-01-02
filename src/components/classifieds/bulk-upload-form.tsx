'use client';

import { useRef, useState } from 'react';
import Papa from 'papaparse';
import { UploadCloud, CheckCircle2, XCircle, FileWarning } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { CLASSIFIED_CATEGORY_VALUES } from '@/components/classifieds/classified-constants';
import { CLASSIFIED_CONDITION_VALUES, UAE_AREA_VALUES } from '@/server/db/schema/enums';

// Mirrors classifieds.bulkCreate's bulkRowSchema exactly (title, category,
// price, description, area, condition) — the brief's literal CSV column
// list, no photos/contactPhone (see the router's own comment for why).
type ParsedRow = {
  title?: string;
  category?: string;
  price?: number;
  description?: string;
  area?: string;
  condition?: string;
};

type RowResult = { row: number; status: 'success' | 'error'; id?: string; message?: string };

// Batches of MAX_ROWS_PER_REQUEST — matches the server's own
// z.array(...).max(10), enforced independently there too; this just keeps
// a large CSV from failing outright against that cap by chunking client-
// side, rather than requiring the user to pre-split their file.
const MAX_ROWS_PER_REQUEST = 10;

function normalizeEnum(raw: string | undefined, values: readonly string[]): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const match = values.find((v) => v.toLowerCase() === trimmed.toLowerCase());
  return match ?? trimmed;
}

function rowsFromCsv(text: string): ParsedRow[] {
  const { data } = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  return data.map((raw) => ({
    title: raw.title?.trim() || undefined,
    category: normalizeEnum(raw.category, CLASSIFIED_CATEGORY_VALUES),
    price: raw.price?.trim() ? Number(raw.price.trim()) : undefined,
    description: raw.description?.trim() || undefined,
    area: normalizeEnum(raw.area, UAE_AREA_VALUES),
    condition: normalizeEnum(raw.condition, CLASSIFIED_CONDITION_VALUES),
  }));
}

function rowsFromJson(text: string): ParsedRow[] {
  const parsed: unknown = JSON.parse(text);
  const list = Array.isArray(parsed) ? parsed : [parsed];
  return list.map((raw) => {
    const r = raw as Record<string, unknown>;
    return {
      title: typeof r.title === 'string' ? r.title.trim() : undefined,
      category: normalizeEnum(typeof r.category === 'string' ? r.category : undefined, CLASSIFIED_CATEGORY_VALUES),
      price: typeof r.price === 'number' ? r.price : r.price ? Number(r.price) : undefined,
      description: typeof r.description === 'string' ? r.description.trim() : undefined,
      area: normalizeEnum(typeof r.area === 'string' ? r.area : undefined, UAE_AREA_VALUES),
      condition: normalizeEnum(typeof r.condition === 'string' ? r.condition : undefined, CLASSIFIED_CONDITION_VALUES),
    };
  });
}

// Strips undefined keys before this goes over the wire, so a blank CSV
// cell (parsed to `undefined` above) actually triggers the server's zod
// `.default(...)` rather than sending an explicit `undefined` value zod
// would otherwise still see as "the key is present."
function toRequestRow(row: ParsedRow) {
  return Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined));
}

export function BulkUploadForm() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bulkCreate = trpc.classifieds.bulkCreate.useMutation();

  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [results, setResults] = useState<RowResult[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const onFile = async (file: File | undefined) => {
    setParseError(null);
    setResults(null);
    setSubmitError(null);
    if (!file) return;

    try {
      const text = await file.text();
      const isJson = file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('[') || text.trim().startsWith('{');
      const parsed = isJson ? rowsFromJson(text) : rowsFromCsv(text);
      if (parsed.length === 0) {
        setParseError('No rows found in the file.');
        setRows([]);
        return;
      }
      setRows(parsed);
    } catch {
      setParseError('Could not read that file. Check it is valid CSV or JSON.');
      setRows([]);
    }
  };

  const onSubmit = async () => {
    if (rows.length === 0) return;
    setSubmitting(true);
    setSubmitError(null);
    const allResults: RowResult[] = [];

    try {
      for (let start = 0; start < rows.length; start += MAX_ROWS_PER_REQUEST) {
        const batch = rows.slice(start, start + MAX_ROWS_PER_REQUEST).map(toRequestRow);
        const response = await bulkCreate.mutateAsync({ rows: batch });
        for (const r of response.results) {
          allResults.push({ ...r, row: start + r.row });
        }
      }
      setResults(allResults);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Bulk upload failed.');
      setResults(allResults.length > 0 ? allResults : null);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setRows([]);
    setResults(null);
    setParseError(null);
    setSubmitError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-2">
        <label htmlFor="bulk-file" className="text-sm font-medium text-foreground">
          CSV or JSON file
        </label>
        <p className="text-sm text-text-secondary">
          Columns: <code className="rounded bg-muted px-1 py-0.5 text-xs">title, category, price, description, area, condition</code>. Up to{' '}
          {MAX_ROWS_PER_REQUEST * 5} rows per file, {MAX_ROWS_PER_REQUEST} per request (auto-batched). Max 50 listings/day.
        </p>
        <input
          id="bulk-file"
          ref={fileInputRef}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          onChange={(e) => onFile(e.target.files?.[0])}
          className="text-sm text-text-secondary file:mr-3 file:rounded-md file:border-0 file:bg-gold/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-gold hover:file:bg-gold/20"
        />
      </div>

      {parseError && (
        <p className="flex items-center gap-2 text-sm text-error">
          <FileWarning className="size-4 shrink-0" /> {parseError}
        </p>
      )}

      {rows.length > 0 && !results && (
        <>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-text-secondary">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Title</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Area</th>
                  <th className="px-3 py-2">Condition</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-3 py-2 text-text-secondary">{i + 1}</td>
                    <td className="max-w-40 truncate px-3 py-2">{r.title || <span className="text-error">missing</span>}</td>
                    <td className="px-3 py-2">{r.category || 'other'}</td>
                    <td className="px-3 py-2">{r.price ?? '—'}</td>
                    <td className="px-3 py-2">{r.area || <span className="text-error">missing</span>}</td>
                    <td className="px-3 py-2">{r.condition || 'used'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {submitError && <p className="text-sm text-error">{submitError}</p>}

          <div className="flex flex-wrap gap-2">
            <Button disabled={submitting} onClick={onSubmit} className="bg-gold text-gold-foreground hover:bg-gold/85">
              <UploadCloud className="size-4" />
              {submitting ? 'Uploading...' : `Upload ${rows.length} listing${rows.length === 1 ? '' : 's'}`}
            </Button>
            <Button variant="outline" disabled={submitting} onClick={reset}>
              Cancel
            </Button>
          </div>
        </>
      )}

      {results && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-text-secondary">
            {results.filter((r) => r.status === 'success').length} created,{' '}
            {results.filter((r) => r.status === 'error').length} failed.
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-text-secondary">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.row} className="border-t border-border">
                    <td className="px-3 py-2 text-text-secondary">{r.row}</td>
                    <td className="px-3 py-2">
                      {r.status === 'success' ? (
                        <span className="flex items-center gap-1.5 text-gold">
                          <CheckCircle2 className="size-4" /> Created
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-error">
                          <XCircle className="size-4" /> Error
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-text-secondary">
                      {r.status === 'success' ? (
                        <a href={`/classifieds/${r.id}`} className="inline-flex min-h-11 items-center text-gold underline underline-offset-2">
                          View listing
                        </a>
                      ) : (
                        r.message
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button variant="outline" onClick={reset} className="self-start">
            Upload another file
          </Button>
        </div>
      )}
    </div>
  );
}
