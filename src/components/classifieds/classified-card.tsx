'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Tag, MapPin, ImageOff, BadgeCheck, Heart } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';

export const CLASSIFIED_CATEGORY_VALUES = ['for-sale', 'wanted', 'rent', 'services', 'other'] as const;

export const CLASSIFIED_CATEGORY_LABELS: Record<string, string> = {
  'for-sale': 'For Sale',
  wanted: 'Wanted',
  rent: 'Rent',
  services: 'Services',
  other: 'Other',
};

export const CLASSIFIED_CONDITION_LABELS: Record<string, string> = {
  new: 'New',
  used: 'Used',
  refurbished: 'Refurbished',
};

export function formatPrice(price: number | null) {
  if (price == null) return null;
  return `AED ${price.toLocaleString()}`;
}

type ClassifiedCardData = {
  id: string;
  title: string;
  category: string;
  price: number | null;
  uaeArea: string;
  condition?: string | null;
  photoUrls: string[] | null;
  posterIsVerified?: boolean | null;
  isFavorited?: boolean | null;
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
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={toggleFavorite.isPending}
      aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
      aria-pressed={isFavorited}
      className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-background/80 text-foreground backdrop-blur-sm transition-colors hover:bg-background"
    >
      <Heart className={`size-4 ${isFavorited ? 'fill-error text-error' : ''}`} strokeWidth={1.75} />
    </button>
  );
}

export function ClassifiedCard({ item }: { item: ClassifiedCardData }) {
  const price = formatPrice(item.price);
  const thumbnail = item.photoUrls?.[0] ?? null;

  return (
    <Link href={`/classifieds/${item.id}`}>
      <Card className="h-full overflow-hidden rounded-lg shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md">
        <div className="relative aspect-[4/3] w-full bg-muted">
          {thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
            <img src={thumbnail} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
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
            {item.condition && (
              <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
                {CLASSIFIED_CONDITION_LABELS[item.condition] ?? item.condition}
              </span>
            )}
          </div>
          <p className="truncate font-heading text-base font-semibold text-foreground">{item.title}</p>
          {item.posterIsVerified && (
            <span className="flex w-fit items-center gap-1 text-xs font-medium text-gold">
              <BadgeCheck className="size-3.5" />
              Verified Seller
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
