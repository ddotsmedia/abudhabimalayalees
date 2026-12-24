'use client';

import { useState } from 'react';
import { ChartColumn } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import type { Kind } from './shared';

const dayName = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function Bars({ title, rows }: { title: string; rows: { name: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {rows.length === 0 && <p className="mt-2 text-sm text-text-secondary">Nothing to show yet.</p>}
      <ul className="mt-3 flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.name} className="text-sm">
            <span className="flex justify-between gap-3"><span className="min-w-0 truncate text-foreground" title={r.name}>{r.name}</span><span className="font-medium text-foreground tabular-nums">{r.count}</span></span>
            <span className="mt-1 block h-2 rounded-full bg-muted"><span className="block h-full rounded-full bg-[#1f4fd8]" style={{ width: `${(r.count / max) * 100}%` }} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Progress({ kind }: { kind: Kind }) {
  const { data } = trpc.registrationsAdmin.progress.useQuery({ kind });
  const [open, setOpen] = useState(false);
  const looked = data ? data.total - data.waiting : 0;
  const percent = data?.total ? Math.floor((looked / data.total) * 100) : 0;
  const tiles: [string, number | undefined][] = [['Still waiting', data?.waiting], ['Approved today', data?.approvedToday], ['New today', data?.newToday]];
  const max = Math.max(1, ...(data?.perDay.map((d) => d.n) ?? []));
  return (
    <div className="mt-6" data-testid="progress">
      <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-4">
        {tiles.map(([label, n]) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-3 sm:p-4">
            <p className="text-xs text-text-secondary sm:text-sm">{label}</p>
            <p className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">{n ?? '–'}</p>
          </div>
        ))}
        <div className="col-span-3 rounded-2xl border border-border bg-card p-3 sm:p-4 lg:col-span-1">
          <p className="text-xs text-text-secondary sm:text-sm">Checked so far</p>
          <p className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">{data ? `${percent}%` : '–'}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-[#0b6b3a]" style={{ width: `${percent}%` }} /></div>
        </div>
      </div>
      <Button variant="ghost" className="mt-2 min-h-11" aria-expanded={open} onClick={() => setOpen(!open)}><ChartColumn className="size-4" /> {open ? 'Hide charts' : 'Show charts'}</Button>
      {open && data && (
        <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-4 min-w-0 md:col-span-2">
            <h2 className="text-sm font-semibold text-foreground">New registrations, last 14 days</h2>
            <ol className="mt-4 flex h-36 items-end gap-1 sm:gap-2">
              {data.perDay.map((d, i) => (
                <li key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-[11px] text-text-secondary">
                  <span className="font-medium text-foreground tabular-nums">{d.n}</span>
                  <span className="w-full max-w-10 rounded-t bg-[#1f4fd8]" style={{ height: `${(d.n / max) * 70}%`, minHeight: 2 }} />
                  <span className={`whitespace-nowrap ${i % 3 === 1 ? '' : 'invisible sm:visible'}`}>{dayName.format(new Date(`${d.day}T00:00:00Z`))}</span>
                </li>
              ))}
            </ol>
          </section>
          <Bars title="Where they live" rows={data.areas} />
          <Bars title="Kerala district" rows={data.districts} />
          <Bars title="Job" rows={data.jobs} />
        </div>
      )}
    </div>
  );
}
