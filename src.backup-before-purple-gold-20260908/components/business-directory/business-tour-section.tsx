'use client';

import { trpc } from '@/lib/trpc/client';
import { VirtualTourViewer } from '@/components/business-directory/virtual-tour-viewer';

// FEATURE: 360° Virtual Tours — self-contained (owns its own query,
// same pattern as AttributeBadges/BookmarkButton elsewhere in this
// app), so the server-rendered detail page just drops this in without
// threading tour data through its own already-large getById response.
// Renders nothing when a business has no scenes yet — no placeholder
// "coming soon" box.
export function BusinessTourSection({ businessId }: { businessId: string }) {
  const { data: scenes } = trpc.businessTours.getScenes.useQuery({ businessId });
  if (!scenes || scenes.length === 0) return null;
  return <VirtualTourViewer scenes={scenes} />;
}
