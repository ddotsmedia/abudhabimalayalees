'use client';

import Link from 'next/link';
import { BarChart3, Eye, Heart, ListChecks, Star, CalendarDays, TrendingUp } from 'lucide-react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CLASSIFIED_CATEGORY_LABELS, formatPrice } from '@/components/classifieds/classified-constants';

const STAT_TILES = [
  { key: 'totalPosted' as const, label: 'Total Posted', icon: ListChecks },
  { key: 'active' as const, label: 'Active', icon: TrendingUp },
  { key: 'totalViews' as const, label: 'Total Views', icon: Eye },
  { key: 'totalSaves' as const, label: 'Total Saves', icon: Heart },
  { key: 'postedToday' as const, label: 'Posted Today', icon: CalendarDays },
];

function formatChartDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function SellerAnalyticsSection() {
  const { data, isLoading } = trpc.classifieds.getSellerAnalytics.useQuery();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!data) {
    return <p className="py-16 text-center text-text-secondary">Couldn&apos;t load your analytics right now.</p>;
  }

  const chartData = data.dailySeries.map((d) => ({ ...d, label: formatChartDate(d.date) }));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {STAT_TILES.map(({ key, label, icon: Icon }) => (
          <Card key={key} className="rounded-lg shadow-sm ring-border">
            <CardContent className="flex flex-col gap-2 py-5">
              <span className="flex size-10 items-center justify-center rounded-full bg-gold/10 text-gold">
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <p className="font-heading text-2xl font-semibold text-foreground">{data[key]}</p>
              <p className="text-sm text-text-secondary">{label}</p>
            </CardContent>
          </Card>
        ))}
        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="flex flex-col gap-2 py-5">
            <span className="flex size-10 items-center justify-center rounded-full bg-gold/10 text-gold">
              <Star className="size-5" strokeWidth={1.75} />
            </span>
            <p className="font-heading text-2xl font-semibold text-foreground">
              {data.avgRating != null ? data.avgRating.toFixed(1) : '—'}
            </p>
            <p className="text-sm text-text-secondary">Avg Rating {data.ratingCount > 0 && `(${data.ratingCount})`}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-lg shadow-sm ring-border">
        <CardContent className="py-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="size-4 text-gold" strokeWidth={1.75} />
            <h3 className="font-heading text-base font-medium text-foreground">Activity — last 30 days</h3>
          </div>
          {/* Chart shows what's genuinely tracked per day (listings posted,
              saves received) — viewCount is a lifetime counter with no
              per-day log to chart, see getSellerAnalytics. Total views is
              in the stat tiles above instead. */}
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  formatter={(value: number, name: string) => [value, name === 'listingsPosted' ? 'Listings posted' : 'Saves']}
                />
                <Bar dataKey="listingsPosted" fill="var(--color-gold, #c9a13b)" radius={[3, 3, 0, 0]} />
                <Line type="monotone" dataKey="saves" stroke="#3b82f6" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div>
        <h3 className="mb-3 font-heading text-base font-medium text-foreground">Your Top 3 Trending</h3>
        {data.trending.length === 0 ? (
          <p className="text-sm text-text-secondary">No active listings yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {data.trending.map((item) => (
              <Link
                key={item.id}
                href={`/classifieds/${item.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 hover:border-gold/50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {item.title} {formatPrice(item.price) && <span className="text-gold">· {formatPrice(item.price)}</span>}
                  </p>
                  <p className="truncate text-sm text-text-secondary">
                    {CLASSIFIED_CATEGORY_LABELS[item.category] ?? item.category} · {item.uaeArea}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1 text-sm text-text-secondary">
                  <Eye className="size-4" strokeWidth={1.75} />
                  {item.viewCount}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
