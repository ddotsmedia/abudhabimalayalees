import Image from 'next/image';
import { cn } from '@/lib/utils';

// Real logo (public/logo.jpeg), used exactly as provided — no cropping,
// no removing the black background, no extracting just the emblem (see
// the quick-fix task this replaced BLOCKERS.md #10's placeholder for).
// Real intrinsic size 1133x1280; object-contain + a fixed display height
// keeps the full, unmodified image visible in the nav-icon-sized slot.
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <Image
        src="/logo.jpeg"
        alt="Abu Dhabi Malayalees"
        width={1133}
        height={1280}
        className="h-10 w-auto shrink-0 object-contain"
        priority
        // /_next/image webp for this exact key (w=1200,q=75) hangs on the Docker host; 53KB static asset, serve as-is
        unoptimized
      />
      <span className="font-heading text-sm font-semibold tracking-wide text-foreground sm:text-base">
        ABU DHABI MALAYALEES
      </span>
    </span>
  );
}
