'use client';

import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { pageNumbers } from '@/lib/page-numbers';

type Props = {
  page: number;
  totalPages: number;
  className?: string;
  /** Lists that load in place. */
  onPage?: (page: number) => void;
  disabled?: boolean;
  /** Pages with their own address: the address of page 1. Works without JavaScript too. */
  href?: string;
};
const BOX = 'inline-flex h-11 min-w-11 items-center justify-center rounded-[10px] border px-2 text-sm font-semibold';
const PLAIN = 'border-border bg-card text-foreground hover:border-[#1f4fd8] hover:text-[#1f4fd8]';

/** First, previous, page numbers, next, last, and "Go to page" for a long list. */
export function Pager({ page, totalPages, className = 'mt-6', onPage, disabled, href }: Props) {
  const nav = useRef<HTMLElement>(null);
  // The last page can empty while someone works on it. Then show the new last page.
  useEffect(() => { if (onPage && page > Math.max(1, totalPages)) onPage(Math.max(1, totalPages)); }, [onPage, page, totalPages]);
  if (totalPages <= 1) return null;
  const [path, query] = (href ?? '').split('?');
  const link = (n: number) => {
    const q = new URLSearchParams(query);
    if (n > 1) q.set('page', String(n));
    return q.size ? `${path}?${q}` : path;
  };
  const go = (n: number) => {
    if (n === page) return;
    onPage?.(n);
    // A new page starts at the top of its list, not where the old one ended.
    const list = nav.current?.previousElementSibling;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: 'start' });
  };
  const item = (n: number, label: string, inside: ReactNode, look = PLAIN, current = false) => {
    if (current) return <span aria-current="page" aria-label={label} className={`${BOX} ${look}`}>{inside}</span>;
    if (n < 1 || n > totalPages || n === page) return <span aria-hidden="true" className={`${BOX} border-border text-text-secondary opacity-40`}>{inside}</span>;
    return href !== undefined
      ? <Link href={link(n)} aria-label={label} className={`${BOX} ${look}`}>{inside}</Link>
      : <button type="button" aria-label={label} disabled={disabled} onClick={() => go(n)} className={`${BOX} ${look} disabled:opacity-50`}>{inside}</button>;
  };
  const jump = (e: FormEvent<HTMLFormElement>) => {
    if (href !== undefined) return;
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem('page') as HTMLInputElement;
    const n = Math.round(Number(input.value));
    if (n >= 1 && n <= totalPages) go(n);
    input.value = '';
  };
  return (
    <nav ref={nav} aria-label="Pages" className={`flex flex-col items-center gap-3 ${className}`}>
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        <li>{item(page > 1 ? 1 : 0, 'First page', <ChevronsLeft className="size-5" aria-hidden="true" />)}</li>
        <li>{item(Math.min(page - 1, totalPages), 'Previous page', <ChevronLeft className="size-5" aria-hidden="true" />)}</li>
        <li className="px-2 text-sm font-semibold sm:hidden">Page {page} of {totalPages}</li>
        {pageNumbers(Math.min(page, totalPages), totalPages).map((n, i) => (
          <li key={n ?? `gap${i}`} className="max-sm:hidden">
            {n === null ? <span aria-hidden="true" className="inline-block w-6 text-center text-text-secondary">...</span> : item(n, `Page ${n}`, n, n === page ? 'border-[#1f4fd8] bg-[#1f4fd8] text-white' : PLAIN, n === page)}
          </li>
        ))}
        <li>{item(page + 1, 'Next page', <ChevronRight className="size-5" aria-hidden="true" />)}</li>
        <li>{item(page < totalPages ? totalPages : 0, 'Last page', <ChevronsRight className="size-5" aria-hidden="true" />)}</li>
      </ul>
      {totalPages > 5 && (
        <form action={path || undefined} onSubmit={jump} className="flex items-center gap-2 text-sm">
          {[...new URLSearchParams(query)].map(([k, v], i) => <input key={i} type="hidden" name={k} value={v} />)}
          <label className="flex items-center gap-2 font-medium">Go to page <input name="page" type="number" inputMode="numeric" required min={1} max={totalPages} className="h-11 w-20 rounded-[10px] border border-border bg-card px-3 text-center text-base" /></label>
          <span className="text-text-secondary">of {totalPages}</span>
          <button type="submit" disabled={disabled} className={`${BOX} ${PLAIN} px-4 disabled:opacity-50`}>Go</button>
        </form>
      )}
    </nav>
  );
}
