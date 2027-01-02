'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CATEGORY_VALUES, formatPrice } from '@/components/classifieds/classified-constants';
import { UAE_AREA_VALUES } from '@/server/db/schema/enums';

function formatWeekLabel(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// Classifieds Phase 8.3 — public market trend page (task 5's own
// "accessible to all, anonymized"): every value here is an aggregate
// (bin counts, medians, weekly averages) — no listing id, no poster, no
// contact info ever crosses this component.
export function PriceHeatmap() {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [uaeArea, setUaeArea] = useState<string | undefined>(undefined);

  const filters = {
    category: category as (typeof CLASSIFIED_CATEGORY_VALUES)[number] | undefined,
    uaeArea: uaeArea as (typeof UAE_AREA_VALUES)[number] | undefined,
  };

  const { data: heatmap, isLoading } = trpc.analytics.getPriceHeatmap.useQuery(filters);
  // Task 4, explicitly optional — skipped entirely (no query fired) once
  // the heatmap itself confirms there's nothing to plot, so an empty
  // category/area doesn't cost a second round trip for nothing.
  const { data: trend } = trpc.analytics.getPriceTrend.useQuery(filters, { enabled: !isLoading && !!heatmap && heatmap.totalListings > 0 });

  const chartData = heatmap?.bins.map((b) => ({ ...b, label: `AED ${b.pricePoint}` })) ?? [];
  const trendData = trend?.points.map((p) => ({ ...p, label: formatWeekLabel(p.week) })) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Select value={category ?? 'all'} onValueChange={(v) => setCategory(!v || v === 'all' ? undefined : v)}>
          <SelectTrigger aria-label="Any category" className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any category</SelectItem>
            {CLASSIFIED_CATEGORY_VALUES.map((c) => (
              <SelectItem key={c} value={c}>
                {CLASSIFIED_CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={uaeArea ?? 'all'} onValueChange={(v) => setUaeArea(!v || v === 'all' ? undefined : v)}>
          <SelectTrigger aria-label="Any area" className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any area" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any area</SelectItem>
            {UAE_AREA_VALUES.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-80 rounded-lg" />
      ) : !heatmap || heatmap.totalListings === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <BarChart3 className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No active listings with a price match these filters yet.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Card className="rounded-lg shadow-sm ring-border">
              <CardContent className="flex flex-col gap-1 py-4 text-center">
                <p className="text-xs text-text-secondary">Median</p>
                <p className="font-heading text-lg font-semibold text-foreground">{formatPrice(Math.round(heatmap.median ?? 0))}</p>
              </CardContent>
            </Card>
            <Card className="rounded-lg shadow-sm ring-border">
              <CardContent className="flex flex-col gap-1 py-4 text-center">
                <p className="text-xs text-text-secondary">Range</p>
                <p className="font-heading text-lg font-semibold text-foreground">
                  {formatPrice(heatmap.min)} – {formatPrice(heatmap.max)}
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-lg shadow-sm ring-border">
              <CardContent className="flex flex-col gap-1 py-4 text-center">
                <p className="text-xs text-text-secondary">Listings</p>
                <p className="font-heading text-lg font-semibold text-foreground">{heatmap.totalListings}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-lg shadow-sm ring-border">
            <CardContent className="py-5">
              <div className="mb-4 flex items-center gap-2">
                <BarChart3 className="size-4 text-gold" strokeWidth={1.75} />
                <h3 className="font-heading text-base font-medium text-foreground">Price distribution (AED {heatmap.binWidth}-wide bins)</h3>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-35} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(value: number) => [value, 'Listings']} />
                    <Bar dataKey="frequency" fill="var(--color-gold, #c9a13b)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {trend && trend.points.length > 0 && (
            <Card className="rounded-lg shadow-sm ring-border">
              <CardContent className="py-5">
                <div className="mb-4 flex items-center gap-2">
                  <TrendingUp className="size-4 text-gold" strokeWidth={1.75} />
                  <h3 className="font-heading text-base font-medium text-foreground">Weekly average price ({trend.spanDays} days of history)</h3>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(value: number) => [formatPrice(Math.round(value)), 'Avg price']} />
                      <Line type="monotone" dataKey="avgPrice" stroke="var(--color-gold, #c9a13b)" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
