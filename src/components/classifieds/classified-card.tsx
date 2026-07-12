import Link from 'next/link';
import { Tag, MapPin, ImageOff, BadgeCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export const CLASSIFIED_CATEGORY_VALUES = ['for-sale', 'wanted', 'rent', 'services', 'other'] as const;

export const CLASSIFIED_CATEGORY_LABELS: Record<string, string> = {
  'for-sale': 'For Sale',
  wanted: 'Wanted',
  rent: 'Rent',
  services: 'Services',
  other: 'Other',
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
  photoUrls: string[] | null;
  posterIsVerified?: boolean | null;
};

export function ClassifiedCard({ item }: { item: ClassifiedCardData }) {
  const price = formatPrice(item.price);
  const thumbnail = item.photoUrls?.[0] ?? null;

  return (
    <Link href={`/classifieds/${item.id}`}>
      <Card className="h-full overflow-hidden rounded-lg shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md">
        <div className="aspect-[4/3] w-full bg-muted">
          {thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
            <img src={thumbnail} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-text-secondary">
              <ImageOff className="size-8" strokeWidth={1.5} />
            </div>
          )}
        </div>
        <CardContent className="flex flex-col gap-1.5 py-4">
          <span className="flex w-fit items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
            <Tag className="size-3" />
            {CLASSIFIED_CATEGORY_LABELS[item.category] ?? item.category}
          </span>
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
