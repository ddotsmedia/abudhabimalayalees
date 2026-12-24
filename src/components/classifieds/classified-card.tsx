'use client';

import { memo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Tag, MapPin, ImageOff, BadgeCheck, Heart, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CONDITION_LABELS, formatPrice } from '@/components/classifieds/classified-constants';

type ClassifiedCardData = {
  id: string;
  title: string;
  category: string;
  price: number | null;
  uaeArea: string;
  condition?: string | null;
  photoUrls: string[] | null;
  photoAltTexts?: string[] | null;
  posterIsVerified?: boolean | null;
  isFavorited?: boolean | null;
  // Classifieds Phase 8.2 — absent/null means this seller has no
  // seller_performance row yet (no ratings or sales at all), which is
  // shown as no badge rather than a misleading "0/100".
  sellerScore?: number | null;
};

// The card became a client component for this (session check + the
// favorite mutation) — every place it's rendered was already inside a
// 'use client' tree (classifieds-browser, trending-classifieds, the
// dashboard favorites/related sections), so this doesn't change
// anything about where it can be used.
function FavoriteButton({ classifiedId, isFavorited }: { classifiedId: string; isFavorited: boolean }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const utils = trpc.useUtils();
  // Animations & Real-time Phase 1 — "like/favorite-button pop." A
  // plain local toggle-with-timeout, not driven by the mutation's own
  // pending/success state (the pop should fire immediately on click for
  // a snappy feel, not wait on the round trip) — reset after the CSS
  // animation's own duration so a rapid second click can replay it.
  const [popping, setPopping] = useState(false);
  const toggleFavorite = trpc.classifieds.favorite.useMutation({
    onSuccess: () => utils.classifieds.invalidate(),
  });

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!session?.user) {
      router.push('/login?redirect=/classifieds');
      return;
    }
    toggleFavorite.mutate({ classifiedId });
    setPopping(true);
    window.setTimeout(() => setPopping(false), 350);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={toggleFavorite.isPending}
      aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
      aria-pressed={isFavorited}
      // SEO Phase 6.2 task 4 -- was size-8 (32px), under the 48px minimum
      // touch-target size; icon stays size-4, only the tappable button
      // itself grew.
      className="absolute top-2 right-2 flex size-12 items-center justify-center rounded-full bg-background/80 text-foreground backdrop-blur-sm transition-colors hover:bg-background"
    >
      <Heart className={`size-4 ${isFavorited ? 'fill-error text-error' : ''} ${popping ? 'animate-icon-pop' : ''}`} strokeWidth={1.75} />
    </button>
  );
}

// SEO Phase 7.9 -- ClassifiedCard is rendered up to 12 times per page (`PAGE_SIZE
// = 12` in the matching router) inside a browser component whose own
// raw search-input state (see the file this card is imported into)
// re-renders on every keystroke, before the 300ms debounce ever commits
// a new query. `ClassifiedCard` takes only a plain data prop (no function
// props from its parent to go stale), so `memo` is a safe, real win
// here -- not a blanket "wrap everything" pass.
// `index` (optional) — Animations & Real-time Phase 1's card-grid
// stagger entrance, same pattern as the other three list cards.
function ClassifiedCardImpl({ item, index }: { item: ClassifiedCardData; index?: number }) {
  const price = formatPrice(item.price);
  const thumbnail = item.photoUrls?.[0] ?? null;
  const style = index !== undefined ? { animationDelay: `${Math.min(index, 8) * 40}ms` } : undefined;

  return (
    <Link href={`/classifieds/${item.id}`}>
      <Card
        style={style}
        className="h-full overflow-hidden rounded-lg shadow-sm ring-border transition-transform animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards duration-300 hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="relative aspect-[4/3] w-full bg-muted">
          {thumbnail ? (
            // Optimization Phase 2 — `fill` since the parent is a sized
            // `aspect-[4/3]` box, not an intrinsic width/height (upload
            // dimensions vary per photo). `sizes` matches this grid's
            // real column count at each breakpoint (2/3/4 columns —
            // see ClassifiedsBrowser's own grid classes), so the
            // browser requests a correctly-sized variant instead of
            // always fetching the largest one. Lazy by default (next/
            // image only skips lazy-loading when `priority` is set,
            // which no list card ever needs).
            <Image
              src={thumbnail}
              alt={item.photoAltTexts?.[0] || item.title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-text-secondary">
              <ImageOff className="size-8" strokeWidth={1.5} />
            </div>
          )}
          <FavoriteButton classifiedId={item.id} isFavorited={!!item.isFavorited} />
        </div>
        <CardContent className="flex flex-col gap-1.5 py-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="flex w-fit items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
              <Tag className="size-3" />
              {CLASSIFIED_CATEGORY_LABELS[item.category] ?? item.category}
            </span>
            {item.condition && item.category !== 'rooms' && (
              <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
                {CLASSIFIED_CONDITION_LABELS[item.condition] ?? item.condition}
              </span>
            )}
          </div>
          {/* SEO Phase 5.1 -- listing title is real content, not decoration;
              same "card grid = sibling h2 entries" treatment as member/business
              cards. */}
          <h2 className="truncate font-heading text-base font-semibold text-foreground">{item.title}</h2>
          {item.posterIsVerified && (
            <span className="flex w-fit items-center gap-1 text-xs font-medium text-gold">
              <BadgeCheck className="size-3.5" />
              Verified Seller
            </span>
          )}
          {item.sellerScore != null && (
            <span className="flex w-fit items-center gap-1 text-xs font-medium text-gold">
              <Star className="size-3.5 fill-gold" strokeWidth={1.5} />
              {item.sellerScore}
            </span>
          )}
          {price && <p className="font-medium text-gold">{price}</p>}
          <span className="flex items-center gap-1 text-xs text-text-secondary">
            <MapPin className="size-3.5" />
            {item.uaeArea}
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}

export const ClassifiedCard = memo(ClassifiedCardImpl);
