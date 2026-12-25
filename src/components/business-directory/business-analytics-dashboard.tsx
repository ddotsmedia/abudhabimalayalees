'use client';

import { useState } from 'react';
import { Eye, MessageSquare, Bookmark, TrendingUp } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const INQUIRY_SOURCE_LABELS: Record<string, string> = { business_page: 'Business page', product_page: 'Product page', search: 'Search' };
const OUTCOME_VALUES = ['pending', 'contacted', 'won', 'lost'] as const;
const OUTCOME_LABELS: Record<(typeof OUTCOME_VALUES)[number], string> = { pending: 'Pending', contacted: 'Contacted', won: 'Won', lost: 'Lost' };

function KpiCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <Card className="rounded-lg shadow-sm ring-border">
      <CardContent className="flex items-center justify-between py-5">
        <div>
          <p className="text-sm text-text-secondary">{label}</p>
          <p className="mt-1 font-heading text-2xl font-semibold text-foreground">{value}</p>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold">
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
      </CardContent>
    </Card>
  );
}

// FEATURE: Business Analytics Dashboard — real data throughout (views
// counter/event log, inquiries.source, business_favorites, owner-set
// inquiry outcome), same "no fabricated numbers" posture as every
// other dashboard in this app. Empty periods render an honest "no
// views/inquiries yet" chart, not a flat fake line.
export function BusinessAnalyticsDashboard({ businessId }: { businessId: string }) {
  const [days, setDays] = useState(30);
  const utils = trpc.useUtils();

  const { data: summary, isLoading: loadingSummary } = trpc.businessAnalytics.getSummary.useQuery({ businessId, days });
  const { data: dailyViews, isLoading: loadingViews } = trpc.businessAnalytics.getDailyViews.useQuery({ businessId, days });
  const { data: dailyInquiries, isLoading: loadingInquiries } = trpc.businessAnalytics.getDailyInquiries.useQuery({ businessId, days });
  const { data: sourceBreakdown } = trpc.businessAnalytics.getSourceBreakdown.useQuery({ businessId, days });
  const { data: recentInquiries } = trpc.businessAnalytics.getRecentInquiries.useQuery({ businessId });
  const setOutcome = trpc.businessAnalytics.setInquiryOutcome.useMutation({
    onSuccess: () => {
      utils.businessAnalytics.getRecentInquiries.invalidate({ businessId });
      utils.businessAnalytics.getSummary.invalidate({ businessId, days });
    },
  });

  const viewsData = dailyViews?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];
  const inquiriesData = dailyInquiries?.map((d) => ({ ...d, label: formatDay(d.day) })) ?? [];
  const maxSourceCount = Math.max(1, ...(sourceBreakdown ?? []).map((s) => s.count));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">Last {days} days</p>
        <Select value={String(days)} onValueChange={(v) => v && setDays(Number(v))}>
          <SelectTrigger aria-label="Number of days" className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="30">30 days</SelectItem>
            <SelectItem value="60">60 days</SelectItem>
            <SelectItem value="90">90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loadingSummary ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <KpiCard icon={Eye} label="Profile views" value={String(summary?.views ?? 0)} />
          <KpiCard icon={MessageSquare} label="Inquiries" value={String(summary?.inquiries ?? 0)} />
          <KpiCard icon={Bookmark} label="Saves (all time)" value={String(summary?.saves ?? 0)} />
          <KpiCard icon={TrendingUp} label="Conversion rate" value={`${summary?.conversionRate ?? 0}%`} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="py-5">
            <h3 className="font-heading text-base font-medium text-foreground">Profile views</h3>
            {loadingViews ? (
              <Skeleton className="mt-4 h-56 rounded-lg" />
            ) : viewsData.every((d) => d.count === 0) ? (
              <p className="py-16 text-center text-sm text-text-secondary">No views yet.</p>
            ) : (
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={viewsData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={Math.floor(days / 6)} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [v, 'Views']} />
                    <Line type="monotone" dataKey="count" stroke="var(--color-gold, #c9a13b)" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="py-5">
            <h3 className="font-heading text-base font-medium text-foreground">Inquiries</h3>
            {loadingInquiries ? (
              <Skeleton className="mt-4 h-56 rounded-lg" />
            ) : inquiriesData.every((d) => d.count === 0) ? (
              <p className="py-16 text-center text-sm text-text-secondary">No inquiries yet.</p>
            ) : (
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={inquiriesData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={Math.floor(days / 6)} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [v, 'Inquiries']} />
                    <Bar dataKey="count" fill="var(--color-gold, #c9a13b)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="py-5">
            <h3 className="font-heading text-base font-medium text-foreground">Inquiries by source</h3>
            {!sourceBreakdown || sourceBreakdown.length === 0 ? (
              <p className="mt-4 text-sm text-text-secondary">No inquiries yet.</p>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                {sourceBreakdown.map((s) => (
                  <div key={s.source} className="flex items-center gap-2">
                    <span className="w-28 shrink-0 text-sm text-text-secondary">{INQUIRY_SOURCE_LABELS[s.source] ?? s.source}</span>
                    <div className="h-2 flex-1 rounded-full bg-muted">
                      <div className="h-2 rounded-full bg-gold" style={{ width: `${(s.count / maxSourceCount) * 100}%` }} />
                    </div>
                    <span className="w-6 shrink-0 text-right text-sm text-text-secondary">{s.count}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-lg shadow-sm ring-border">
          <CardContent className="py-5">
            <h3 className="font-heading text-base font-medium text-foreground">Recent inquiries</h3>
            {!recentInquiries || recentInquiries.length === 0 ? (
              <p className="mt-4 text-sm text-text-secondary">No inquiries yet.</p>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                {recentInquiries.map((inq) => (
                  <div key={inq.id} className="flex items-center justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{inq.name}</p>
                      <p className="text-xs text-text-secondary">{new Date(inq.createdAt).toLocaleDateString('en-GB')}</p>
                    </div>
                    <Select value={inq.outcome} onValueChange={(v) => v && setOutcome.mutate({ inquiryId: inq.id, outcome: v as (typeof OUTCOME_VALUES)[number] })}>
                      <SelectTrigger aria-label="Result" className="h-8 w-28 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {OUTCOME_VALUES.map((o) => (
                          <SelectItem key={o} value={o}>
                            {OUTCOME_LABELS[o]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
