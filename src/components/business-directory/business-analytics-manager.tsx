'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BusinessAnalyticsDashboard } from '@/components/business-directory/business-analytics-dashboard';

type MyBusiness = { id: string; name: string };

// FEATURE: Business Analytics Dashboard — same "loop over getMyBusinesses"
// precedent as BusinessVideoManager/BusinessTourManager, but a picker
// (not one stacked card per business) since each dashboard below is
// heavier — 4 KPI cards + 2 charts + 2 more cards.
export function BusinessAnalyticsManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();
  const list = (myBusinesses as MyBusiness[] | undefined) ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeId = selectedId ?? list[0]?.id ?? null;

  if (isLoading) return <Skeleton className="h-64 rounded-lg" />;

  if (list.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <BarChart3 className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {list.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {list.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedId(b.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${activeId === b.id ? 'bg-gold/15 text-gold-text' : 'text-text-secondary hover:bg-muted'}`}
            >
              {b.name}
            </button>
          ))}
        </div>
      )}
      {activeId && <BusinessAnalyticsDashboard businessId={activeId} />}
    </div>
  );
}
