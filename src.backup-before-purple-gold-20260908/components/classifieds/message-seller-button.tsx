'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ConversationThread } from '@/components/messages/conversation-thread';

// Classifieds Phase 9.1 — real-time-ish alternative to the existing
// WhatsApp/phone contact flow, not a replacement for it (both stay
// available side by side on /classifieds/[id]).
export function MessageSellerButton({ listingId, listingTitle }: { listingId: string; listingTitle: string }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const { data: existing } = trpc.messages.getConversationForListing.useQuery({ listingId }, { enabled: open && !!session?.user });

  const onOpen = () => {
    if (!session?.user) {
      router.push(`/login?redirect=/classifieds/${listingId}`);
      return;
    }
    setOpen(true);
  };

  const activeConversationId = conversationId ?? existing?.id ?? null;

  return (
    <>
      <Button type="button" variant="outline" onClick={onOpen} className="w-full sm:w-auto">
        <MessageCircle className="size-4" />
        Message Seller
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[92vw] max-w-md rounded-xl bg-card p-6">
          <DialogTitle className="truncate">{listingTitle}</DialogTitle>
          {session?.user && (
            <ConversationThread
              conversationId={activeConversationId}
              listingId={listingId}
              currentUserId={session.user.id}
              onConversationCreated={setConversationId}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
