'use client';

import { Eye } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { AnimatedCounter } from '@/components/ui/animated-counter';

const POLL_MS = 20_000;

// Animations & Real-time Phase 1 — "live counter" for an already-real,
// already-tracked number (`members.views`/`businesses.views`, both
// increment-on-read since Registration Phase 7.4). Deliberately polls
// the new side-effect-free `getViewCount` query, NOT `getById` — the
// same `getById` call that renders this page already incremented the
// count exactly once server-side; polling it again client-side would
// inflate the very number being displayed. Neither profile page had a
// view-count display at all before this phase (checked — `views` only
// ever fed the "most viewed" sort) — this is a small, genuinely new,
// honestly-sourced UI element, not a fabricated metric.
export function LiveViewCount({ kind, id, initialViews }: { kind: 'member' | 'business'; id: string; initialViews: number }) {
  const memberQuery = trpc.members.getViewCount.useQuery({ id }, { enabled: kind === 'member', refetchInterval: POLL_MS, initialData: kind === 'member' ? { views: initialViews } : undefined });
  const businessQuery = trpc.businesses.getViewCount.useQuery({ id }, { enabled: kind === 'business', refetchInterval: POLL_MS, initialData: kind === 'business' ? { views: initialViews } : undefined });

  const views = (kind === 'member' ? memberQuery.data?.views : businessQuery.data?.views) ?? initialViews;

  return (
    <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
      <Eye className="size-3.5" strokeWidth={1.75} />
      <AnimatedCounter value={views} /> views
    </span>
  );
}
