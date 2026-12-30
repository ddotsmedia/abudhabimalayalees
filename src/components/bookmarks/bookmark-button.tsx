'use client';

import { Bookmark } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';

// Phase 1 Bookmarks — same absolute-corner overlay-button pattern as
// business-directory's own favorite heart (advanced-business-card.tsx),
// using this app's real gold brand color instead of that older card's
// hardcoded teal. Self-contained: owns its own query + mutation rather
// than requiring the parent list page to thread bookmark state through
// JobCard/EventCard/NewsCard's existing typed data props. Mounting one
// per card is safe — trpc.bookmarks.getMyBookmarkIds.useQuery() is an
// identical query key+input across every card on a page, so React
// Query dedupes it into one shared cache entry / one network request,
// same sharing behavior this app's NotificationToastLayer already
// documents for its own poll.
// `inline` sits in a button row; the default floats in a card's top corner.
export function BookmarkButton({ contentType, contentId, inline }: { contentType: 'job' | 'event' | 'news'; contentId: string; inline?: boolean }) {
  const { data: session } = authClient.useSession();
  const utils = trpc.useUtils();
  const { data: ids } = trpc.bookmarks.getMyBookmarkIds.useQuery(undefined, { enabled: !!session });

  const toggle = trpc.bookmarks.toggle.useMutation({
    onSuccess: () => utils.bookmarks.getMyBookmarkIds.invalidate(),
  });

  if (!session) return null;

  const idSet = contentType === 'job' ? ids?.jobIds : contentType === 'event' ? ids?.eventIds : ids?.newsIds;
  const bookmarked = idSet?.includes(contentId) ?? false;

  return (
    <button
      type="button"
      aria-label={bookmarked ? 'Remove bookmark' : 'Save bookmark'}
      disabled={toggle.isPending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle.mutate({ contentType, contentId });
      }}
      className={`${inline ? 'shrink-0' : 'absolute top-2 right-2 z-10'} flex size-11 items-center justify-center rounded-full bg-card/90 shadow-sm disabled:opacity-50`}
    >
      <Bookmark className="size-5" style={bookmarked ? { color: 'var(--color-gold, #c9a13b)', fill: 'var(--color-gold, #c9a13b)' } : undefined} strokeWidth={1.75} />
    </button>
  );
}
