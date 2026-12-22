import Image from 'next/image';
import { cn } from '@/lib/utils';

// The gold family mark cut from public/logo.jpeg (transparent). It is always shown on navy, as in the original logo.
export function BrandTile({ className }: { className?: string }) {
  return (
    <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl bg-v2-navy', className)}>
      <Image src="/brand-mark.webp" alt="" width={60} height={61} className="h-[72%] w-auto" />
    </span>
  );
}
