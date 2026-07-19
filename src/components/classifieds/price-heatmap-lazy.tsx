'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';

// Optimization Phase 5 task 1/2 — `/classifieds/analytics/page.tsx` must
// stay a Server Component (it exports `metadata`), and `next/dynamic`'s
// `ssr: false` option is only valid from a Client Component — hence this
// thin wrapper. `ssr: false` is correct here regardless of that
// constraint: `PriceHeatmap` fetches every value itself via
// `useQuery` client-side, so server-rendering it produces no real
// content on first paint anyway, just an empty shell around `recharts`.
export const PriceHeatmapLazy = dynamic(() => import('@/components/classifieds/price-heatmap').then((m) => m.PriceHeatmap), {
  ssr: false,
  loading: () => <Skeleton className="h-80 rounded-lg" />,
});
