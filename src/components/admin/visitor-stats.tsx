'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const SOURCE: Record<string, string> = { direct: 'Typed the address or a saved link', google: 'Google', search: 'Other search engines', whatsapp: 'WhatsApp', facebook: 'Facebook', social: 'Other social media', ai: 'AI assistants', other: 'Other websites' };

function Bars({ title, rows }: { title: string; rows: { label: string; n: number }[] }) {
  const top = Math.max(1, ...rows.map((r) => r.n));
  return (
    <Card className="rounded-lg shadow-sm ring-border">
      <CardContent className="py-5">
        <h3 className="font-heading mb-3 text-base font-medium">{title}</h3>
        {rows.length === 0 && <p className="text-sm text-text-secondary">No visits counted yet.</p>}
        <ul className="flex flex-col gap-2.5">
          {rows.map((r) => (
            <li key={r.label} className="text-sm">
              <span className="flex justify-between gap-3"><span className="min-w-0 break-all">{r.label}</span><b>{r.n.toLocaleString('en-GB')}</b></span>
              <span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-full rounded-full bg-[#2a78d6]" style={{ width: `${(r.n / top) * 100}%` }} /></span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function VisitorStats() {
  const [days, setDays] = useState<1 | 7 | 30>(7);
  const { data, isError } = trpc.adminAnalytics.getVisitors.useQuery({ days });
  return (
    <section aria-labelledby="visitors-title" className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="visitors-title" className="font-heading text-xl font-semibold">Website visitors</h2>
        <div className="flex gap-2">
          {([1, 7, 30] as const).map((d) => <Button key={d} type="button" variant={days === d ? 'default' : 'outline'} aria-pressed={days === d} className="min-h-11" onClick={() => setDays(d)}>{d === 1 ? 'Today' : `${d} days`}</Button>)}
        </div>
      </div>
      {isError && <p role="alert" className="mt-3 text-sm">Could not load. Please refresh the page.</p>}
      <div className="mt-3 grid grid-cols-2 gap-3">
        {([['Visitors', data?.visitors], ['Page views', data?.views]] as const).map(([label, n]) => (
          <Card key={label} className="rounded-lg shadow-sm ring-border"><CardContent className="py-4"><p className="text-sm text-text-secondary">{label}</p><p data-testid={`stat-${label}`} className="font-heading text-3xl font-semibold">{n?.toLocaleString('en-GB') ?? '–'}</p></CardContent></Card>
        ))}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Bars title="Most viewed pages" rows={(data?.pages ?? []).map((p) => ({ label: p.path === '/' ? 'Home page' : p.path.replace('/:id', ' (single item)'), n: p.n }))} />
        <Bars title="Where visitors came from" rows={(data?.sources ?? []).map((s) => ({ label: SOURCE[s.source] ?? s.source, n: s.n }))} />
      </div>
      <p className="mt-2 text-xs text-text-secondary">Counted by this website, without cookies. A person visiting on two days counts twice. Admin visits are not counted.</p>
    </section>
  );
}
