'use client';

import Link from 'next/link';
import Image from 'next/image';
import { BarChart3, UserRound } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// Engagement Phase 5, re-prompted — Feature 1's dashboard widget.
export function ProfileAnalyticsWidget() {
  const { data: analytics, isLoading: analyticsLoading } = trpc.members.getProfileAnalytics.useQuery({ days: 30 });
  const { data: views, isLoading: viewsLoading } = trpc.members.getProfileViews.useQuery({ days: 30, limit: 3, offset: 0 });

  if (analyticsLoading || viewsLoading) {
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
          <Link href="/profile/analytics" className="text-sm font-medium text-gold hover:underline">
            View Details
          </Link>
        </div>

        <p className="text-sm text-text-secondary">
          <span className="font-heading text-lg font-semibold text-foreground">{analytics?.totalViews ?? 0}</span> views this month
        </p>

        {views && views.views.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {views.views.slice(0, 3).map((v) => (
                <div key={v.id} className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-card bg-gold/10 text-gold">
                  {v.viewerPhotoUrl ? <Image src={v.viewerPhotoUrl} alt={v.viewerName ?? 'Anonymous'} fill sizes="32px" className="object-cover" /> : <UserRound className="size-4" />}
                </div>
              ))}
            </div>
            <span className="text-xs text-text-secondary">Recent visitors</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
