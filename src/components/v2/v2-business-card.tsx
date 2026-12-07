import Link from 'next/link';
import { Phone, Navigation } from 'lucide-react';
import WishlistButton from '@/components/business/wishlist';

export const CAT_LABEL: Record<string, string> = {
  restaurant: 'Restaurant', grocery: 'Grocery', medical: 'Healthcare', travel: 'Travel', catering: 'Catering', typing: 'Typing & PRO', salon: 'Salon', retail: 'Retail',
  services: 'Services', education: 'Education', realestate: 'Real estate', automotive: 'Automotive', finance: 'Finance', other: 'Business',
};
const DAY = 24 * 60 * 60 * 1000;
export const initial = (n: string) => n.trim().charAt(0).toUpperCase();
export const waLink = (n?: string | null) => (n && n.replace(/\D/g, '') ? `https://wa.me/${n.replace(/\D/g, '')}` : null);
export const telLink = (n?: string | null) => (n && n.replace(/[^\d+]/g, '') ? `tel:${n.replace(/[^\d+]/g, '')}` : null);
const btn = 'inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-sm font-semibold';

export type CardRow = { id: string; name: string; category: string; area: string | null; phone: string | null; whatsapp: string | null; coverImageUrl: string | null; latitude: number | null; longitude: number | null; createdAt: Date; verified: boolean };

export function BusinessCard({ r, now }: { r: CardRow; now: number }) {
  const isNew = now - r.createdAt.getTime() < 30 * DAY;
  return (
    <article className="v2-card overflow-hidden">
      <div className="relative h-[110px] bg-[#E6F0FF]" style={r.coverImageUrl ? { backgroundImage: `url(${r.coverImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
        <WishlistButton id={r.id} name={r.name} variant="overlay" />
        {isNew && <span className="absolute left-3 top-3 rounded-full bg-v2-gold px-2.5 py-1 text-xs font-bold text-v2-ink">NEW</span>}
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <span className="v2-head grid size-11 shrink-0 place-items-center rounded-xl bg-[#E6F0FF] text-lg font-bold text-v2-brand">{initial(r.name)}</span>
          <div className="min-w-0"><h3 className="v2-head truncate font-bold">{r.name}</h3><span className="text-[13px] text-v2-muted">{[CAT_LABEL[r.category] ?? 'Business', r.area].filter(Boolean).join(' · ')}</span></div>
        </div>
        {r.verified && <span className="w-fit rounded-full bg-v2-green-tint px-2.5 py-1 text-xs font-semibold text-v2-green">✓ Verified</span>}
        <div className="flex flex-wrap gap-2">
          {telLink(r.phone) && <a href={telLink(r.phone) as string} aria-label="Call" className="grid size-11 place-items-center rounded-[10px] border border-v2-line"><Phone className="size-[18px]" aria-hidden="true" /></a>}
          {r.latitude != null && r.longitude != null && <a href={`https://www.google.com/maps/dir/?api=1&destination=${r.latitude},${r.longitude}`} aria-label="Directions" className="grid size-11 place-items-center rounded-[10px] border border-v2-line"><Navigation className="size-[18px]" aria-hidden="true" /></a>}
          {waLink(r.whatsapp) && <a href={waLink(r.whatsapp) as string} className={`${btn} border border-[#cbd3e3]`}>WhatsApp</a>}
          <Link href={`/business-directory/${r.id}`} className={`${btn} bg-v2-brand text-white hover:bg-v2-brand-hover`}>View</Link>
        </div>
      </div>
    </article>
  );
}
