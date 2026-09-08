'use client';

import Link from 'next/link';
import { ArrowRight, Briefcase, Users } from 'lucide-react';
import { AreaChart, Area, CartesianGrid, LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { trpc } from '@/lib/trpc/client';
import { ChartCard } from '@/components/admin/chart-card';
import { useAdminLiveStore } from '@/lib/stores/admin-live-store';

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// Admin Panel Upgrade V2 — a glance-view of the two most universally
// meaningful trends (member signups, job postings) directly on the
// dashboard landing page, so an admin doesn't have to click into
// /admin/analytics just to see whether the community is growing. Reuses
// the exact same real, already-shipped `adminAnalytics` queries and
// ChartCard shell as the full Analytics page — no new backend
// procedures, no fabricated data, same honest "No data yet." state
// when a range has zero real rows (true for both queries as of this
// build). Deliberately only 2 of the Analytics page's 10 charts here —
// this is a preview strip, not a duplicate of that page.
export function AdminDashboardOverview() {
  const { data: userGrowth, isLoading: loadingUsers } = trpc.adminAnalytics.getUserGrowth.useQuery();
  const { data: jobPostings, isLoading: loadingJobs } = trpc.adminAnalytics.getJobPostings.useQuery();
  // Live Analytics (SSE) — reads the connection status the admin layout's
  // AdminLiveSync already maintains; doesn't open its own EventSource.
  const liveConnected = useAdminLiveStore((s) => s.connected);

  const userGrowthData = userGrowth?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];
  const jobData = jobPostings?.map((d) => ({ ...d, label: formatDay(d.week) })) ?? [];

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-heading text-lg font-semibold text-foreground">Trends</h2>
          {liveConnected && (
            <span className="flex items-center gap-1 text-xs font-medium text-gold">
              <span className="size-1.5 animate-pulse rounded-full bg-gold" />
              Live
            </span>
          )}
        </div>
        <Link href="/admin/analytics" className="flex items-center gap-1 text-sm font-medium text-gold hover:underline">
          View full analytics
          <ArrowRight className="size-3.5" strokeWidth={2} />
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard icon={Users} title="Member growth (30 days)" loading={loadingUsers} empty={userGrowthData.every((d) => d.count === 0)}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={userGrowthData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={4} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [v, 'New members']} />
              <Line type="monotone" dataKey="count" stroke="var(--color-gold, #c9a13b)" strokeWidth={2} dot={false} />
            </LineChart>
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
      </div>
    </div>
  );
}
