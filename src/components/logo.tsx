import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';

// Placeholder mark — swap for the real gold heart-family emblem once
// provided (see BLOCKERS.md #10). Keep the wordmark/layout API stable so
// the swap is a one-file change.
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-gold bg-gold/10">
        <Heart className="size-4.5 fill-gold text-gold" strokeWidth={1.75} />
      </span>
      <span className="font-heading text-sm font-semibold tracking-wide text-foreground sm:text-base">
        ABU DHABI MALAYALEES
      </span>
    </span>
  );
}
