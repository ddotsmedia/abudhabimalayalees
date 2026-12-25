'use client';

import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// Engagement Phase 5, re-prompted — Feature 1's dashboard widget.
export function ProfileAnalyticsWidget() {
  const { data: analytics, isLoading: analyticsLoading } = trpc.members.getProfileAnalytics.useQuery({ days: 30 });

  if (analyticsLoading) {
    return <Skeleton className="h-32 rounded-lg" />;
  }

  return (
    <Card className="rounded-lg shadow-sm ring-border">
      <CardContent className="flex flex-col gap-3 py-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-heading text-base font-medium text-foreground">
            <BarChart3 className="size-4 text-gold" strokeWidth={1.75} />
            Your Profile Analytics
          </h3>
          <Link href="/profile/analytics" className="inline-flex min-h-11 items-center text-sm font-medium text-gold hover:underline">
            View Details
          </Link>
        </div>

        <p className="text-sm text-text-secondary">
          <span className="font-heading text-lg font-semibold text-foreground">{analytics?.totalViews ?? 0}</span> views this month
        </p>
      </CardContent>
    </Card>
  );
}
