import { sanitizeRichTextHtml } from '@/lib/sanitize-html';
import { cn } from '@/lib/utils';

// PWA & Rich Text Phase 3 — the one shared read-only renderer for
// stored `*Html` columns (business description, review, job
// description, bio). Every mutation that writes one of these columns
// already sanitizes on write (src/lib/sanitize-html.ts, called from
// the tRPC procedure before the insert/update) — this component
// sanitizes AGAIN on render, a deliberate defense-in-depth second pass
// (the task's own security note: "sanitize on write AND/OR read"), so
// a row written by some future code path that forgets to sanitize
// still can't reach `dangerouslySetInnerHTML` unescaped. A plain
// Server Component (isomorphic-dompurify runs server-side via jsdom),
// no 'use client' needed.
export function RichTextContent({ html, className }: { html: string; className?: string }) {
  const clean = sanitizeRichTextHtml(html);
  if (!clean.trim()) return null;
  return <div className={cn('prose prose-sm max-w-none dark:prose-invert', className)} dangerouslySetInnerHTML={{ __html: clean }} />;
}
