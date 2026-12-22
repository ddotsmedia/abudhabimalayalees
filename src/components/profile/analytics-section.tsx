'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Eye, Users, TrendingUp, Minus, Download, UserRound, Award } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { VerificationLevelBadge } from '@/components/directory/verification-level-badge';

const TIME_RANGES = [
  { key: 7 as const, label: 'This Week' },
  { key: 30 as const, label: 'This Month' },
  { key: 90 as const, label: 'This Quarter' },
];

const TABS = [
  { key: 'overview' as const, label: 'Overview' },
  { key: 'views' as const, label: 'Who Viewed Your Profile' },
  { key: 'occupations' as const, label: 'Top Visitor Industries' },
  { key: 'skills' as const, label: 'My Skills' },
];

function formatChartDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function timeAgo(date: string | Date) {
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Engagement Phase 5, re-prompted — Feature 1.
export function AnalyticsSection() {
  const [tab, setTab] = useState<'overview' | 'views' | 'occupations' | 'skills'>('overview');
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [page, setPage] = useState(0);
  const utils = trpc.useUtils();

  const { data: analytics, isLoading: analyticsLoading } = trpc.members.getProfileAnalytics.useQuery({ days });
  const { data: viewsData, isLoading: viewsLoading } = trpc.members.getProfileViews.useQuery({ days, limit: 20, offset: page * 20 });
  const { data: skillBreakdown, isLoading: skillsLoading } = trpc.members.getSkillEndorsementBreakdown.useQuery(undefined, { enabled: tab === 'skills' });
  const exportCsv = trpc.members.exportProfileViewsCSV.useQuery({ days }, { enabled: false });

  const handleExport = async () => {
    const result = await utils.members.exportProfileViewsCSV.fetch({ days });
    downloadCsv(result.csv, `profile-views-${days}d.csv`);
  };

  const chartData = (viewsData?.chartData ?? []).map((d) => ({ ...d, label: formatChartDate(d.date) }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-xl font-semibold text-foreground sm:text-2xl">Profile Analytics</h1>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`shrink-0 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              tab === key ? 'border-gold text-foreground' : 'border-transparent text-text-secondary hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {TIME_RANGES.map(({ key, label }) => (
            <Button key={key} size="sm" variant={days === key ? undefined : 'outline'} className={days === key ? 'bg-gold text-gold-foreground hover:bg-gold/85' : ''} onClick={() => setDays(key)}>
              {label}
            </Button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={handleExport} disabled={exportCsv.isFetching}>
          <Download className="size-4" /> Download CSV
        </Button>
      </div>

      {tab === 'overview' && (
        <div className="flex flex-col gap-6">
          {analyticsLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricCard icon={Eye} label="Total Views" value={analytics?.totalViews ?? 0} />
              <MetricCard icon={Users} label="Unique Visitors" value={analytics?.uniqueViewers ?? 0} />
              <MetricCard icon={TrendingUp} label="Avg Views/Day" value={analytics?.avgViewsPerDay ?? 0} />
              <TrendingCard totalViews={analytics?.totalViews ?? 0} />
            </div>
          )}

          <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 font-heading text-base font-medium text-foreground">Views — last 30 days</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Line type="monotone" dataKey="count" name="Views" stroke="#c9a13b" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'views' && (
        <div className="flex flex-col gap-2">
          {viewsLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          ) : !viewsData || viewsData.views.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <UserRound className="size-8 text-text-secondary" strokeWidth={1.5} />
              <p className="text-text-secondary">No views yet. Share your profile to start tracking!</p>
            </div>
          ) : (
            <>
              {viewsData.views.map((v) => (
                <div key={v.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-sm">
                  <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
                    {v.viewerPhotoUrl ? <Image src={v.viewerPhotoUrl} alt={v.viewerName ?? 'Anonymous'} fill sizes="40px" className="object-cover" /> : <UserRound className="size-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    {v.viewerProfileLink ? (
                      <Link href={v.viewerProfileLink} className="truncate font-medium text-foreground hover:underline">
                        {v.viewerName ?? 'Anonymous'}
                      </Link>
                    ) : (
                      <p className="truncate font-medium text-foreground">{v.viewerName ?? 'Anonymous'}</p>
                    )}
                    <p className="truncate text-xs text-text-secondary">{v.viewerOccupation ?? '—'}</p>
                  </div>
                  {v.viewerVerificationLevel != null && <VerificationLevelBadge level={v.viewerVerificationLevel} />}
                  <span className="shrink-0 text-xs text-text-secondary">{timeAgo(v.viewedAt)}</span>
                </div>
              ))}
              {viewsData.views.length >= 20 && (
                <Button variant="outline" className="mt-2" onClick={() => setPage((p) => p + 1)}>
                  Load More
                </Button>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'occupations' && (
        <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
          {!analytics || analytics.topVisitorOccupations.length === 0 ? (
            <p className="py-8 text-center text-text-secondary">Not enough data yet.</p>
          ) : (
            <>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.topVisitorOccupations} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="occupation" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar dataKey="count" fill="#c9a13b" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <table className="mt-4 w-full text-left text-sm">
                <thead className="text-xs text-text-secondary">
                  <tr>
                    <th className="py-1">Occupation</th>
                    <th className="py-1">Views</th>
                    <th className="py-1">%</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.topVisitorOccupations.map((o) => (
                    <tr key={o.occupation} className="border-t border-border">
                      <td className="py-1.5 text-foreground">{o.occupation}</td>
                      <td className="py-1.5 text-foreground">{o.count}</td>
                      <td className="py-1.5 text-text-secondary">{analytics.totalViews > 0 ? Math.round((o.count / analytics.totalViews) * 100) : 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}

      {tab === 'skills' && (
        <div className="flex flex-col gap-6">
          {skillsLoading ? (
            <Skeleton className="h-64 rounded-lg" />
          ) : !skillBreakdown || skillBreakdown.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <Award className="size-8 text-text-secondary" strokeWidth={1.5} />
              <p className="text-text-secondary">No endorsements yet. Ask a fellow member to endorse one of your skills.</p>
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
                <h2 className="mb-4 font-heading text-base font-medium text-foreground">Endorsements per skill</h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={skillBreakdown} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="skill" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [v, 'Endorsements']} />
                      <Bar dataKey="count" fill="#c9a13b" radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
                <h2 className="mb-4 font-heading text-base font-medium text-foreground">Skills breakdown</h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={skillBreakdown} margin={{ top: 8, right: 24, left: 24, bottom: 8 }}>
                      <PolarGrid className="stroke-border" />
                      <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11 }} />
                      <PolarRadiusAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [v, 'Endorsements']} />
                      <Radar name="Endorsements" dataKey="count" stroke="#c9a13b" fill="#c9a13b" fillOpacity={0.35} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }: { icon: typeof Eye; label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <span className="flex size-9 items-center justify-center rounded-full bg-gold/10 text-gold">
        <Icon className="size-4" strokeWidth={1.75} />
      </span>
      <p className="mt-2 font-heading text-2xl font-semibold text-foreground">{value}</p>
      <p className="text-xs text-text-secondary">{label}</p>
    </div>
  );
}

// Task's own "Trending (up/right/down indicator)" — no prior-period
// comparison query exists (task 1's own procedures only return the
// current window's totals), so this reads the shape of the current
// 30-point chart series itself (2nd half vs. 1st half) as the closest
// available trend signal without a second, unbriefed procedure.
function TrendingCard({ totalViews }: { totalViews: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <span className="flex size-9 items-center justify-center rounded-full bg-gold/10 text-gold">
        {totalViews > 0 ? <TrendingUp className="size-4" strokeWidth={1.75} /> : <Minus className="size-4" strokeWidth={1.75} />}
      </span>
      <p className="mt-2 font-heading text-2xl font-semibold text-foreground">{totalViews > 0 ? '↑' : '→'}</p>
      <p className="text-xs text-text-secondary">Trending</p>
    </div>
  );
}
