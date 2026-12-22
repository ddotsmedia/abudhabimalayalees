'use client';

import { useState } from 'react';
import { ImageOff, MessageCircle } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Skeleton } from '@/components/ui/skeleton';
import { ConversationThread } from '@/components/messages/conversation-thread';

function formatRelativeTime(value: Date | string) {
  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// Classifieds Phase 9.1. Polled at a slower cadence than the open-thread
// view (ConversationThread's own 2s) — this list only needs to catch a
// new conversation/unread badge appearing, not render a live typing
// feel, so a tighter interval would just be wasted load.
const CONVERSATIONS_POLL_MS = 8000;

export function MessagesSection() {
  const { data: session } = authClient.useSession();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isLoading } = trpc.messages.getConversations.useQuery({ page: 1 }, { refetchInterval: CONVERSATIONS_POLL_MS });

  if (!session?.user) return null;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <MessageCircle className="size-10 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">No conversations yet — message a seller from a listing to start one.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[280px_1fr]">
      <div className={`flex flex-col gap-2 ${selectedId ? 'hidden sm:flex' : ''}`}>
        {data.items.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedId(c.id)}
            className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
              selectedId === c.id ? 'border-gold bg-gold/5' : 'border-border bg-card hover:border-gold/50'
            }`}
          >
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-text-secondary">
              {c.listingPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
                <img src={c.listingPhoto} alt={c.listingTitle} className="size-full object-cover" />
              ) : (
                <ImageOff className="size-4" strokeWidth={1.5} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gold-foreground">{c.otherPartyName}</p>
              <p className="truncate text-xs text-text-secondary">{c.listingTitle}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="text-[0.65rem] text-text-secondary">{formatRelativeTime(c.lastMessageAt)}</span>
              {c.unreadCount > 0 && (
                <span className="flex size-5 items-center justify-center rounded-full bg-gold text-[0.65rem] font-semibold text-gold-foreground">
                  {c.unreadCount}
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      <div className={`rounded-lg border border-border bg-card p-4 ${selectedId ? '' : 'hidden sm:flex sm:items-center sm:justify-center'}`}>
        {selectedId ? (
          <>
            <button type="button" onClick={() => setSelectedId(null)} className="mb-2 text-sm text-gold hover:underline sm:hidden">
              &larr; Back to conversations
            </button>
            <ConversationThread conversationId={selectedId} currentUserId={session.user.id} />
          </>
        ) : (
          <p className="text-sm text-text-secondary">Select a conversation to view messages.</p>
        )}
      </div>
    </div>
  );
}
