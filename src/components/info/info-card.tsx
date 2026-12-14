import Link from 'next/link';
import { getInfoCategory } from '@/lib/info-categories';

export type InfoCardItem = {
  slug: string;
  title: string;
  summary: string | null;
  category: string;
  kind: 'verified' | 'community_tip';
  sourceName: string | null;
  lastVerifiedAt: Date | string | null;
};

export function formatInfoDate(value: Date | string) {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function InfoCard({ item }: { item: InfoCardItem }) {
  const category = getInfoCategory(item.category);
  return (
    <Link
      href={`/info/${item.category}/${item.slug}`}
      className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4 shadow-sm hover:border-gold"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
        {category && <span className="rounded-full bg-muted px-2 py-0.5">{category.label}</span>}
        {item.kind === 'community_tip' && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-gold">Community tip, not official information</span>}
        {item.lastVerifiedAt && <span>Last verified {formatInfoDate(item.lastVerifiedAt)}</span>}
      </div>
      <h3 className="font-heading text-base font-semibold text-foreground">{item.title}</h3>
      {item.summary && <p className="text-sm text-text-secondary">{item.summary}</p>}
    </Link>
  );
}
