'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';

const MONTH = 30 * 24 * 60 * 60 * 1000;

/** Tells a signed-in member about a card opened in the last month that they have not applied for. */
export function NewCardAlert() {
  const list = trpc.privilegeCards.list.useQuery();
  const mine = trpc.privilegeCards.mine.useQuery();
  if (!list.data || !mine.data) return null;
  const fresh = list.data.filter((c) => c.openedAt && mine.dataUpdatedAt - new Date(c.openedAt).getTime() < MONTH && !mine.data.applications.some((a) => a.cardId === c.id));
  if (fresh.length === 0) return null;
  return (
    <Link href="/privilege-cards" data-testid="new-card-alert" className="flex items-center gap-3 rounded-2xl border-[1.5px] border-[#f2c14e] bg-[#fff8e1] p-4 text-[#4a3500]">
      <Sparkles className="size-6 shrink-0" aria-hidden="true" />
      <span className="min-w-0"><b className="block break-words">New privilege card: {fresh[0].company}</b><span className="text-sm">{fresh.length > 1 ? `and ${fresh.length - 1} more. ` : ''}Tap to see and apply.</span></span>
    </Link>
  );
}
