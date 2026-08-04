'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  Legend,
  Line,
  LineChart,
  LabelList,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { Users, Building2, Briefcase, Eye, Award, Heart, TrendingUp, MapPin, Store, Filter, Gauge as GaugeIcon } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// dataviz skill's validated 8-slot categorical palette (light steps) —
// the same set already used by profile-strength-pie-chart.tsx, reused
// here rather than re-derived so every pie in this app draws from one
// validated, fixed-order set. "Not set"/"Other" buckets use the muted
// gray instead of consuming a categorical slot, matching that
// component's own "incomplete = muted, not an 8th hue" convention.
const CATEGORICAL = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];
const MUTED = '#c3c2b7';
const SEQUENTIAL_BLUE = '#3987e5';
const STATUS_GOOD = '#0ca30c';
const STATUS_WARNING = '#fab219';
const STATUS_CRITICAL = '#d03b3b';
// Ordinal blue ramp (light→dark, dataviz skill's funnel-stage spec).
const FUNNEL_RAMP = ['#6da7ec', '#3987e5', '#256abf', '#184f95'];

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
  const { data: memberAreas, isLoading: loadingAreas } = trpc.adminAnalytics.getMemberAreaDistribution.useQuery();
  const { data: businessEmirates, isLoading: loadingEmirates } = trpc.adminAnalytics.getBusinessEmirateDistribution.useQuery();
  const { data: categoryBreakdown, isLoading: loadingCategories } = trpc.adminAnalytics.getCategoryBreakdown.useQuery();
  const { data: funnel, isLoading: loadingFunnel } = trpc.adminAnalytics.getConversionFunnel.useQuery();
  const { data: volumeComparison, isLoading: loadingVolumeComparison } = trpc.adminAnalytics.getMarketplaceVolumeComparison.useQuery();

  const userGrowthData = userGrowth?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];
  const businessData = businessRegs?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];
  const jobData = jobPostings?.map((d) => ({ ...d, label: formatDay(d.week) })) ?? [];
  const marketplaceData = marketplace?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];

  const totalMarketplaceVolume = marketplace?.reduce((sum, d) => sum + d.volume, 0) ?? 0;
  const totalMarketplaceCount = marketplace?.reduce((sum, d) => sum + d.count, 0) ?? 0;

  const areaData = (memberAreas ?? []).filter((d) => d.count > 0);
  const emirateData = (businessEmirates ?? []).filter((d) => d.count > 0);
  const categoryData = categoryBreakdown ?? [];

  const funnelData = funnel
    ? [
        { name: 'Signup', value: funnel.signups, fill: FUNNEL_RAMP[0] },
        { name: 'Email Verified', value: funnel.emailVerified, fill: FUNNEL_RAMP[1] },
        { name: 'Profile Complete', value: funnel.profileComplete, fill: FUNNEL_RAMP[2] },
        { name: 'First Activity', value: funnel.firstActivity, fill: FUNNEL_RAMP[3] },
      ]
    : [];

  // Gauge: current 30d volume as a % of the previous 30d period, capped
  // at 150% so one outlier month can't blow the arc off-scale. No
  // fabricated MRR target exists (see server comment) — this is a real
  // period-over-period comparison, the only honest gauge signal
  // available.
  const prevVolume = volumeComparison?.previousVolume ?? 0;
  const currVolume = volumeComparison?.currentVolume ?? 0;
  const volumeRatio = prevVolume > 0 ? currVolume / prevVolume : currVolume > 0 ? 1 : 0;
  const gaugePercent = Math.min(Math.round(volumeRatio * 100), 150);
  const gaugeColor = volumeRatio >= 1 ? STATUS_GOOD : volumeRatio >= 0.7 ? STATUS_WARNING : STATUS_CRITICAL;
  const gaugeData = [{ name: 'volume', value: gaugePercent, fill: gaugeColor }];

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

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard icon={Users} title="Member distribution by area" loading={loadingAreas} empty={areaData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={areaData} dataKey="count" nameKey="area" cx="50%" cy="50%" outerRadius={90}>
                {areaData.map((entry, i) => (
                  <Cell key={entry.area} fill={entry.area === 'Not set' ? MUTED : CATEGORICAL[i % CATEGORICAL.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={MapPin} title="Business distribution by emirate" loading={loadingEmirates} empty={emirateData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={emirateData} dataKey="count" nameKey="emirate" cx="50%" cy="50%" outerRadius={90}>
                {emirateData.map((entry, i) => (
                  <Cell key={entry.emirate} fill={entry.emirate === 'Other' ? MUTED : CATEGORICAL[i % CATEGORICAL.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={Filter} title="Signup → activity funnel" loading={loadingFunnel} empty={!funnel || funnel.signups === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <FunnelChart>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Funnel dataKey="value" data={funnelData} isAnimationActive>
                <LabelList position="right" dataKey="name" fill="var(--color-foreground)" stroke="none" fontSize={12} />
                <LabelList position="center" dataKey="value" fill="#fff" stroke="none" fontSize={12} />
                {funnelData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={GaugeIcon} title="Marketplace volume vs. prior 30 days" loading={loadingVolumeComparison} empty={prevVolume === 0 && currVolume === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart innerRadius="70%" outerRadius="100%" data={gaugeData} startAngle={180} endAngle={0} barSize={22}>
              <PolarAngleAxis type="number" domain={[0, 150]} angleAxisId={0} tick={false} />
              <RadialBar background dataKey="value" cornerRadius={11} angleAxisId={0} />
              <text x="50%" y="82%" textAnchor="middle" className="fill-foreground font-heading text-2xl font-semibold">
                {gaugePercent}%
              </text>
              <text x="50%" y="95%" textAnchor="middle" className="fill-text-secondary text-xs">
                of prior period
              </text>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={() => [`AED ${Math.round(currVolume).toLocaleString()} (was AED ${Math.round(prevVolume).toLocaleString()})`, 'Volume']} />
            </RadialBarChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="lg:col-span-2">
          <ChartCard icon={Store} title="Category breakdown — businesses × rating × reviews" loading={loadingCategories} empty={categoryData.length === 0}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 24, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis type="number" dataKey="businessCount" name="Businesses" tick={{ fontSize: 11 }} label={{ value: 'Businesses', position: 'insideBottom', offset: -4, fontSize: 11 }} />
                <YAxis type="number" dataKey="avgRating" name="Avg rating" domain={[0, 5]} tick={{ fontSize: 11 }} label={{ value: 'Avg rating', angle: -90, position: 'insideLeft', fontSize: 11 }} />
                <ZAxis type="number" dataKey="reviewCount" name="Reviews" range={[60, 600]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as { category: string; businessCount: number; avgRating: number; reviewCount: number };
                    return (
                      <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
                        <p className="font-medium text-foreground">{d.category}</p>
                        <p className="text-text-secondary">{d.businessCount} businesses</p>
                        <p className="text-text-secondary">{d.avgRating > 0 ? `${d.avgRating}★ avg` : 'No reviews yet'}</p>
                        <p className="text-text-secondary">{d.reviewCount} reviews</p>
                      </div>
                    );
                  }}
                />
                <Scatter data={categoryData} fill={SEQUENTIAL_BLUE} fillOpacity={0.7}>
                  <LabelList dataKey="category" position="top" fontSize={11} fill="var(--color-text-secondary)" />
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
