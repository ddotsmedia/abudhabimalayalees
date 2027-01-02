'use client';

import { useEffect, useMemo, useState } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { LineChart, BarChart, PieChart, FunnelChart, GaugeChart, ScatterChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsOption } from 'echarts';
import { Users, Building2, Briefcase, Eye, Award, Heart, TrendingUp, MapPin, Store, Filter, Gauge as GaugeIcon } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { VisitorStats } from '@/components/admin/visitor-stats';

// Tree-shaken echarts core — only the chart/component types this file
// actually uses, registered once at module scope. Imported from
// 'echarts-for-react/lib/core' (not the package root) so the wrapper
// doesn't drag in its own full `echarts` bundle on top of this one.
echarts.use([LineChart, BarChart, PieChart, FunnelChart, GaugeChart, ScatterChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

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

const CHART_TOKENS = ['--foreground', '--text-secondary', '--border', '--card', '--gold'] as const;
type ChartColors = Record<(typeof CHART_TOKENS)[number], string>;
const FALLBACK_COLORS: ChartColors = {
  '--foreground': '#1E1E1E',
  '--text-secondary': '#6B6154',
  '--border': '#E7E2D9',
  '--card': '#FFFFFF',
  '--gold': '#0066CC',
};

// ECharts/zrender can't parse `var(--foo)` or `oklch(...)` the way CSS
// can — it needs concrete rgb()/hex strings. This borrows a throwaway
// element to read the browser's own *computed* value for each design
// token (which is always serialized back as sRGB), so chart colors stay
// correct in both themes without hand-maintaining a second hex table
// that could drift from globals.css.
function resolveCssColor(varName: string): string {
  const el = document.createElement('div');
  el.style.color = `var(${varName})`;
  document.body.appendChild(el);
  const resolved = getComputedStyle(el).color;
  document.body.removeChild(el);
  return resolved;
}

function useChartColors(): ChartColors {
  const [colors, setColors] = useState<ChartColors>(FALLBACK_COLORS);

  useEffect(() => {
    const read = () => {
      const next = { ...FALLBACK_COLORS };
      for (const token of CHART_TOKENS) next[token] = resolveCssColor(token);
      setColors(next);
    };
    read();
    // next-themes flips a `.dark` class on <html> synchronously; a
    // MutationObserver picks that up without needing its React context.
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return colors;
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

function Chart({ option }: { option: EChartsOption }) {
  return <ReactEChartsCore echarts={echarts} option={option} notMerge lazyUpdate style={{ height: '100%', width: '100%' }} />;
}

// Admin Panel Upgrade — real growth/engagement charts, distinct from the
// existing dashboard tile counts (lifetime totals only). "Revenue" is
// deliberately relabeled "Marketplace Transaction Volume" — see
// admin-analytics.ts (server) for why this app has nothing that's
// honestly "revenue," and "Connections" is relabeled "Business
// Favorites" for the same reason (no follow/connection system exists
// anywhere in this app).
//
// Charts render via Apache ECharts (echarts-for-react), swapped in for
// Recharts — gauge and funnel are native ECharts series types instead of
// RadialBar/Funnel workarounds; every other chart keeps the same data,
// palette, and layout as before.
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

  const colors = useChartColors();
  const foreground = colors['--foreground'];
  const textSecondary = colors['--text-secondary'];
  const border = colors['--border'];
  const card = colors['--card'];
  const gold = colors['--gold'];

  const tooltipBase = useMemo(
    () => ({
      backgroundColor: card,
      borderColor: border,
      borderWidth: 1,
      textStyle: { color: foreground, fontSize: 12 },
      extraCssText: 'border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.12); padding: 8px 12px;',
    }),
    [card, border, foreground],
  );

  const axisLabelStyle = { color: textSecondary, fontSize: 11 };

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

  const userGrowthOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 4, right: 12, top: 16, bottom: 4, containLabel: true },
      tooltip: { ...tooltipBase, trigger: 'axis', formatter: (p: any) => `${p[0].axisValueLabel}<br/>${p[0].value} new users` },
      xAxis: { type: 'category', data: userGrowthData.map((d) => d.label), axisLabel: { ...axisLabelStyle, interval: 4 }, axisLine: { lineStyle: { color: border } }, axisTick: { show: false } },
      yAxis: { type: 'value', minInterval: 1, axisLabel: axisLabelStyle, splitLine: { lineStyle: { color: border, type: 'dashed' } } },
      series: [{ type: 'line', data: userGrowthData.map((d) => d.count), smooth: true, symbol: 'none', lineStyle: { color: gold, width: 2 } }],
    }),
    [userGrowthData, tooltipBase, axisLabelStyle, border, gold],
  );

  const businessRegOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 4, right: 12, top: 16, bottom: 4, containLabel: true },
      tooltip: { ...tooltipBase, trigger: 'axis', formatter: (p: any) => `${p[0].axisValueLabel}<br/>${p[0].value} registrations` },
      xAxis: { type: 'category', data: businessData.map((d) => d.label), axisLabel: { ...axisLabelStyle, interval: 4 }, axisLine: { lineStyle: { color: border } }, axisTick: { show: false } },
      yAxis: { type: 'value', minInterval: 1, axisLabel: axisLabelStyle, splitLine: { lineStyle: { color: border, type: 'dashed' } } },
      series: [{ type: 'bar', data: businessData.map((d) => d.count), itemStyle: { color: gold, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 28 }],
    }),
    [businessData, tooltipBase, axisLabelStyle, border, gold],
  );

  const jobPostingsOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 4, right: 12, top: 16, bottom: 4, containLabel: true },
      tooltip: { ...tooltipBase, trigger: 'axis', formatter: (p: any) => `${p[0].axisValueLabel}<br/>${p[0].value} postings` },
      xAxis: { type: 'category', data: jobData.map((d) => d.label), axisLabel: axisLabelStyle, axisLine: { lineStyle: { color: border } }, axisTick: { show: false } },
      yAxis: { type: 'value', minInterval: 1, axisLabel: axisLabelStyle, splitLine: { lineStyle: { color: border, type: 'dashed' } } },
      series: [{ type: 'line', data: jobData.map((d) => d.count), smooth: true, symbol: 'none', lineStyle: { color: gold, width: 2 }, areaStyle: { color: gold, opacity: 0.25 } }],
    }),
    [jobData, tooltipBase, axisLabelStyle, border, gold],
  );

  const marketplaceOption = useMemo<EChartsOption>(
    () => ({
      grid: { left: 4, right: 12, top: 16, bottom: 4, containLabel: true },
      tooltip: { ...tooltipBase, trigger: 'axis', formatter: (p: any) => `${p[0].axisValueLabel}<br/>AED ${Math.round(p[0].value).toLocaleString()}` },
      xAxis: { type: 'category', data: marketplaceData.map((d) => d.label), axisLabel: { ...axisLabelStyle, interval: 4 }, axisLine: { lineStyle: { color: border } }, axisTick: { show: false } },
      yAxis: { type: 'value', axisLabel: axisLabelStyle, splitLine: { lineStyle: { color: border, type: 'dashed' } } },
      series: [{ type: 'line', data: marketplaceData.map((d) => d.volume), smooth: true, symbol: 'none', lineStyle: { color: gold, width: 2 } }],
    }),
    [marketplaceData, tooltipBase, axisLabelStyle, border, gold],
  );

  const areaPieOption = useMemo<EChartsOption>(
    () => ({
      tooltip: { ...tooltipBase, trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 0, textStyle: { color: textSecondary, fontSize: 11 } },
      series: [
        {
          type: 'pie',
          radius: '62%',
          center: ['50%', '44%'],
          data: areaData.map((d, i) => ({ name: d.area, value: d.count, itemStyle: { color: d.area === 'Not set' ? MUTED : CATEGORICAL[i % CATEGORICAL.length] } })),
          label: { show: false },
        },
      ],
    }),
    [areaData, tooltipBase, textSecondary],
  );

  const emiratePieOption = useMemo<EChartsOption>(
    () => ({
      tooltip: { ...tooltipBase, trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 0, textStyle: { color: textSecondary, fontSize: 11 } },
      series: [
        {
          type: 'pie',
          radius: '62%',
          center: ['50%', '44%'],
          data: emirateData.map((d, i) => ({ name: d.emirate, value: d.count, itemStyle: { color: d.emirate === 'Other' ? MUTED : CATEGORICAL[i % CATEGORICAL.length] } })),
          label: { show: false },
        },
      ],
    }),
    [emirateData, tooltipBase, textSecondary],
  );

  const funnelOption = useMemo<EChartsOption>(
    () => ({
      tooltip: { ...tooltipBase, trigger: 'item', formatter: '{b}: {c}' },
      series: [
        {
          type: 'funnel',
          left: '8%',
          width: '84%',
          top: 8,
          bottom: 8,
          min: 0,
          max: funnelData[0]?.value || 1,
          minSize: '24%',
          maxSize: '100%',
          sort: 'descending',
          gap: 2,
          label: { show: true, position: 'inside', color: '#fff', fontSize: 12, formatter: '{b}\n{c}' },
          itemStyle: { borderColor: card, borderWidth: 1 },
          data: funnelData.map((d) => ({ name: d.name, value: d.value, itemStyle: { color: d.fill } })),
        },
      ],
    }),
    [funnelData, tooltipBase, card],
  );

  const gaugeOption = useMemo<EChartsOption>(
    () => ({
      tooltip: { ...tooltipBase, trigger: 'item', formatter: () => `AED ${Math.round(currVolume).toLocaleString()} (was AED ${Math.round(prevVolume).toLocaleString()})` },
      series: [
        {
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 150,
          center: ['50%', '68%'],
          radius: '100%',
          progress: { show: true, width: 22, itemStyle: { color: gaugeColor } },
          axisLine: { lineStyle: { width: 22, color: [[1, border]] } },
          pointer: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          anchor: { show: false },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, '-10%'],
            formatter: (v: number) => `{val|${v}%}\n{sub|of prior period}`,
            rich: {
              val: { fontSize: 22, fontWeight: 600, color: foreground, lineHeight: 26 },
              sub: { fontSize: 11, color: textSecondary, lineHeight: 16 },
            },
          },
          data: [{ value: gaugePercent }],
        },
      ],
    }),
    [tooltipBase, currVolume, prevVolume, gaugeColor, border, foreground, textSecondary, gaugePercent],
  );

  const categoryBubbleOption = useMemo<EChartsOption>(() => {
    const reviewCounts = categoryData.map((d) => d.reviewCount);
    const minReview = reviewCounts.length ? Math.min(...reviewCounts) : 0;
    const maxReview = reviewCounts.length ? Math.max(...reviewCounts) : 1;
    const bubbleSize = (reviewCount: number) => {
      if (maxReview === minReview) return 36;
      const t = (reviewCount - minReview) / (maxReview - minReview);
      return 22 + t * 48;
    };
    return {
      grid: { left: 8, right: 24, top: 32, bottom: 40, containLabel: true },
      xAxis: { type: 'value', name: 'Businesses', nameLocation: 'middle', nameGap: 26, nameTextStyle: axisLabelStyle, axisLabel: axisLabelStyle, splitLine: { lineStyle: { color: border, type: 'dashed' } } },
      yAxis: { type: 'value', name: 'Avg rating', min: 0, max: 5, nameTextStyle: axisLabelStyle, axisLabel: axisLabelStyle, splitLine: { lineStyle: { color: border, type: 'dashed' } } },
      tooltip: {
        ...tooltipBase,
        trigger: 'item',
        formatter: (p: any) => {
          const [businessCount, avgRating, reviewCount] = p.value as [number, number, number];
          return `<strong>${p.name}</strong><br/>${businessCount} businesses<br/>${avgRating > 0 ? `${avgRating}★ avg` : 'No reviews yet'}<br/>${reviewCount} reviews`;
        },
      },
      series: [
        {
          type: 'scatter',
          data: categoryData.map((d) => ({ name: d.category, value: [d.businessCount, d.avgRating, d.reviewCount] })),
          symbolSize: (val: number[]) => bubbleSize(val[2]),
          itemStyle: { color: SEQUENTIAL_BLUE, opacity: 0.7 },
          label: { show: true, position: 'top', formatter: '{b}', color: textSecondary, fontSize: 11 },
        },
      ],
    };
  }, [categoryData, tooltipBase, axisLabelStyle, border, textSecondary]);

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Analytics</h1>
      <p className="mt-1 text-sm text-text-secondary">Growth and engagement trends across the community.</p>

      <VisitorStats />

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
          <Chart option={userGrowthOption} />
        </ChartCard>

        <ChartCard icon={Building2} title="Business registrations (30 days)" loading={loadingBiz} empty={businessData.every((d) => d.count === 0)}>
          <Chart option={businessRegOption} />
        </ChartCard>

        <ChartCard icon={Briefcase} title="Job postings (12 weeks)" loading={loadingJobs} empty={jobData.every((d) => d.count === 0)}>
          <Chart option={jobPostingsOption} />
        </ChartCard>

        <ChartCard icon={TrendingUp} title="Marketplace transaction volume (30 days)" loading={loadingMarketplace} empty={marketplaceData.every((d) => d.volume === 0)}>
          <Chart option={marketplaceOption} />
        </ChartCard>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard icon={Users} title="Member distribution by area" loading={loadingAreas} empty={areaData.length === 0}>
          <Chart option={areaPieOption} />
        </ChartCard>

        <ChartCard icon={MapPin} title="Business distribution by emirate" loading={loadingEmirates} empty={emirateData.length === 0}>
          <Chart option={emiratePieOption} />
        </ChartCard>

        <ChartCard icon={Filter} title="Signup → activity funnel" loading={loadingFunnel} empty={!funnel || funnel.signups === 0}>
          <Chart option={funnelOption} />
        </ChartCard>

        <ChartCard icon={GaugeIcon} title="Marketplace volume vs. prior 30 days" loading={loadingVolumeComparison} empty={prevVolume === 0 && currVolume === 0}>
          <Chart option={gaugeOption} />
        </ChartCard>

        <div className="lg:col-span-2">
          <ChartCard icon={Store} title="Category breakdown — businesses × rating × reviews" loading={loadingCategories} empty={categoryData.length === 0}>
            <Chart option={categoryBubbleOption} />
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
