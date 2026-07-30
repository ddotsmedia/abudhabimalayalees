'use client';

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Users, Building2, Briefcase, Eye, Award, Heart, TrendingUp } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function ChartCard({ icon: Icon, title, loading, empty, children }: { icon: React.ElementType; title: string; loading: boolean; empty: boolean; children: React.ReactNode }) {
  return (
    <Card className="rounded-lg shadow-sm ring-border">
      <CardContent className="py-5">
        <div className="mb-4 flex items-center gap-2">
          <Icon className="size-4 text-gold" strokeWidth={1.75} />
          <h3 className="font-heading text-base font-medium text-foreground">{title}</h3>
        </div>
        {loading ? <Skeleton className="h-64 rounded-lg" /> : empty ? <p className="py-16 text-center text-sm text-text-secondary">No data yet.</p> : <div className="h-64 w-full">{children}</div>}
      </CardContent>
    </Card>
  );
}

// Admin Panel Upgrade — real growth/engagement charts, distinct from the
// existing dashboard tile counts (lifetime totals only). "Revenue" is
// deliberately relabeled "Marketplace Transaction Volume" — see
// admin-analytics.ts (server) for why this app has nothing that's
// honestly "revenue," and "Connections" is relabeled "Business
// Favorites" for the same reason (no follow/connection system exists
// anywhere in this app).
export function AdminAnalytics() {
  const { data: userGrowth, isLoading: loadingUsers } = trpc.adminAnalytics.getUserGrowth.useQuery();
  const { data: businessRegs, isLoading: loadingBiz } = trpc.adminAnalytics.getBusinessRegistrations.useQuery();
  const { data: jobPostings, isLoading: loadingJobs } = trpc.adminAnalytics.getJobPostings.useQuery();
  const { data: engagement, isLoading: loadingEngagement } = trpc.adminAnalytics.getEngagementSummary.useQuery();
  const { data: marketplace, isLoading: loadingMarketplace } = trpc.adminAnalytics.getMarketplaceVolume.useQuery();

  const userGrowthData = userGrowth?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];
  const businessData = businessRegs?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];
  const jobData = jobPostings?.map((d) => ({ ...d, label: formatDay(d.week) })) ?? [];
  const marketplaceData = marketplace?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];

  const totalMarketplaceVolume = marketplace?.reduce((sum, d) => sum + d.volume, 0) ?? 0;
  const totalMarketplaceCount = marketplace?.reduce((sum, d) => sum + d.count, 0) ?? 0;

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Analytics</h1>
      <p className="mt-1 text-sm text-text-secondary">Growth and engagement trends across the community.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="flex flex-col gap-1 py-4 text-center">
            <Eye className="mx-auto size-4 text-gold" strokeWidth={1.75} />
            <p className="font-heading text-lg font-semibold text-foreground">{loadingEngagement ? '—' : engagement?.profileViewsLast30d}</p>
            <p className="text-xs text-text-secondary">Profile views (30d)</p>
          </CardContent>
        </Card>
        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="flex flex-col gap-1 py-4 text-center">
            <Award className="mx-auto size-4 text-gold" strokeWidth={1.75} />
            <p className="font-heading text-lg font-semibold text-foreground">{loadingEngagement ? '—' : engagement?.skillEndorsementsTotal}</p>
            <p className="text-xs text-text-secondary">Skill endorsements</p>
          </CardContent>
        </Card>
        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="flex flex-col gap-1 py-4 text-center">
            <Heart className="mx-auto size-4 text-gold" strokeWidth={1.75} />
            <p className="font-heading text-lg font-semibold text-foreground">{loadingEngagement ? '—' : engagement?.businessFavoritesTotal}</p>
            <p className="text-xs text-text-secondary">Business favorites</p>
          </CardContent>
        </Card>
        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="flex flex-col gap-1 py-4 text-center">
            <TrendingUp className="mx-auto size-4 text-gold" strokeWidth={1.75} />
            <p className="font-heading text-lg font-semibold text-foreground">{loadingMarketplace ? '—' : `AED ${Math.round(totalMarketplaceVolume).toLocaleString()}`}</p>
            <p className="text-xs text-text-secondary">Marketplace volume (30d, {totalMarketplaceCount} sales)</p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard icon={Users} title="User growth (30 days)" loading={loadingUsers} empty={userGrowthData.every((d) => d.count === 0)}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={userGrowthData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={4} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [v, 'New users']} />
              <Line type="monotone" dataKey="count" stroke="var(--color-gold, #c9a13b)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={Building2} title="Business registrations (30 days)" loading={loadingBiz} empty={businessData.every((d) => d.count === 0)}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={businessData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={4} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [v, 'Registrations']} />
              <Bar dataKey="count" fill="var(--color-gold, #c9a13b)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={Briefcase} title="Job postings (12 weeks)" loading={loadingJobs} empty={jobData.every((d) => d.count === 0)}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={jobData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [v, 'Postings']} />
              <Area type="monotone" dataKey="count" stroke="var(--color-gold, #c9a13b)" fill="var(--color-gold, #c9a13b)" fillOpacity={0.25} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={TrendingUp} title="Marketplace transaction volume (30 days)" loading={loadingMarketplace} empty={marketplaceData.every((d) => d.volume === 0)}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={marketplaceData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={4} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [`AED ${Math.round(v).toLocaleString()}`, 'Volume']} />
              <Line type="monotone" dataKey="volume" stroke="var(--color-gold, #c9a13b)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
