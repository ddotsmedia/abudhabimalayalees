import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// Extracted from admin-analytics.tsx (Admin Panel Upgrade) so the main
// /admin dashboard overview can reuse the exact same loading/empty-state
// chart shell instead of redefining it — one visual contract for every
// chart in the admin panel.
export function ChartCard({
  icon: Icon,
  title,
  loading,
  empty,
  children,
}: {
  icon: React.ElementType;
  title: string;
  loading: boolean;
  empty: boolean;
  children: React.ReactNode;
}) {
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
