'use client';

import { trpc } from '@/lib/trpc/client';

const POLL_MS = 30_000;

// Animations & Real-time Phase 1 — "online status." No presence system
// existed anywhere in this app before this phase. Deliberately just a
// dot + text, not a live "N people viewing this profile right now"
// feature (that needs real multi-user broadcast — the Socket.io
// capability this project chose not to add; see BLOCKERS.md #244).
// `kind='business'` resolves presence via the business's owner (a
// member row looked up from `businesses.ownerId`); renders nothing if
// that owner never completed a member profile (server returns
// online:false/lastActiveAt:null either way, same shape, so this
// component doesn't need to special-case it — an owner with no
// member row simply never shows as online, which is accurate).
export function PresenceDot({ kind, id }: { kind: 'member' | 'business'; id: string }) {
  const memberQuery = trpc.presence.getStatus.useQuery({ memberId: id }, { enabled: kind === 'member', refetchInterval: POLL_MS });
  const businessQuery = trpc.presence.getStatusForBusinessOwner.useQuery({ businessId: id }, { enabled: kind === 'business', refetchInterval: POLL_MS });

  const data = kind === 'member' ? memberQuery.data : businessQuery.data;
  if (!data) return null;

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
      <span className={`size-2 rounded-full ${data.online ? 'bg-success' : 'bg-muted-foreground/40'}`} aria-hidden="true" />
      {data.online ? 'Online now' : 'Offline'}
    </span>
  );
}
