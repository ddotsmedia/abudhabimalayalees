'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';

function formatMessageTime(value: Date | string) {
  return new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

// Classifieds Phase 9.1 — shared between the "Message Seller" modal
// (/classifieds/[id]) and the dashboard Messages tab, so there's exactly
// one chat UI/polling implementation, not two that could drift apart.
export function ConversationThread({
  conversationId,
  listingId,
  currentUserId,
  onConversationCreated,
}: {
  conversationId: string | null;
  listingId?: string;
  currentUserId: string;
  onConversationCreated?: (id: string) => void;
}) {
  const utils = trpc.useUtils();
  const [content, setContent] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Task 3's own literal "for MVP just polling every 2s" — only runs
  // while a real conversation exists and this component is mounted;
  // closing the modal/switching dashboard tabs unmounts it, so there's
  // no polling left running in the background for a chat nobody's
  // looking at.
  const { data, isLoading } = trpc.messages.getMessages.useQuery(
    { conversationId: conversationId ?? '' },
    { enabled: !!conversationId, refetchInterval: 2000 }
  );

  const markAsRead = trpc.messages.markAsRead.useMutation({
    onSuccess: () => utils.messages.getConversations.invalidate(),
  });

  // Animations & Real-time Phase 1 — typing indicator, polled at the
  // same 2000ms cadence as `getMessages` right above (no separate,
  // out-of-sync timer). `setTyping` is throttled client-side (see
  // `lastTypingSentRef` below) rather than fired on every keystroke —
  // the 3s server-side TTL only needs a refresh roughly every 1.5s to
  // never lapse mid-sentence.
  const { data: typingStatus } = trpc.messages.getTypingStatus.useQuery(
    { conversationId: conversationId ?? '' },
    { enabled: !!conversationId, refetchInterval: 2000 }
  );
  const setTyping = trpc.messages.setTyping.useMutation();
  const lastTypingSentRef = useRef(0);

  useEffect(() => {
    if (conversationId && data?.items.some((m) => m.receiverId === currentUserId && !m.isRead)) {
      markAsRead.mutate({ conversationId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deliberately keyed on data arriving, not markAsRead's own identity
  }, [conversationId, data]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [data?.items.length]);

  const sendMessage = trpc.messages.sendMessage.useMutation({
    onSuccess: (result) => {
      setContent('');
      if (!conversationId) onConversationCreated?.(result.conversationId);
      utils.messages.getMessages.invalidate({ conversationId: result.conversationId });
      utils.messages.getConversations.invalidate();
    },
  });

  function submit() {
    const trimmed = content.trim();
    if (!trimmed || sendMessage.isPending) return;
    if (conversationId) sendMessage.mutate({ conversationId, content: trimmed });
    else if (listingId) sendMessage.mutate({ listingId, content: trimmed });
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const onContentChange = (value: string) => {
    setContent(value);
    if (!conversationId) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current > 1500) {
      lastTypingSentRef.current = now;
      setTyping.mutate({ conversationId });
    }
  };

  return (
    <div className="flex h-[60vh] max-h-[480px] flex-col">
      <div className="flex-1 overflow-y-auto px-1 py-2">
        {isLoading && conversationId ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-2/3 rounded-lg" />
            ))}
          </div>
        ) : !conversationId || !data || data.items.length === 0 ? (
          <p className="py-8 text-center text-sm text-text-secondary">No messages yet — say hello.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {data.items.map((m) => {
              const mine = m.senderId === currentUserId;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${mine ? 'bg-gold text-gold-foreground' : 'bg-muted text-foreground'}`}>
                    <p className="whitespace-pre-line">{m.content}</p>
                    <p className={`mt-1 text-[0.65rem] ${mine ? 'text-foreground/70' : 'text-text-secondary'}`}>{formatMessageTime(m.createdAt)}</p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>
      {typingStatus?.isTyping && (
        <p className="animate-in fade-in-0 px-1 pb-1 text-xs text-text-secondary duration-150">Typing&hellip;</p>
      )}
      <form onSubmit={onSubmit} className="mt-2 flex items-end gap-2 border-t border-border pt-3">
        <Textarea
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a message..."
          rows={1}
          className="min-h-10"
        />
        <Button
          type="submit"
          size="icon"
          disabled={sendMessage.isPending || !content.trim()}
          className="shrink-0 bg-gold text-gold-foreground hover:bg-gold/85"
        >
          <Send className="size-4" />
        </Button>
      </form>
      {sendMessage.error && (
        <p key={sendMessage.error.message} className="animate-shake mt-1 text-xs text-error">
          {sendMessage.error.message}
        </p>
      )}
    </div>
  );
}
