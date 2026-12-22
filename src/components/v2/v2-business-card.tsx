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

export type CardRow = { id: string; name: string; category: string; description: string | null; area: string | null; phone: string | null; whatsapp: string | null; coverImageUrl: string | null; latitude: number | null; longitude: number | null; createdAt: Date; verified: boolean };

const CAT_TINT: Record<string, string> = {
  restaurant: 'bg-[#FFECE6] text-[#B4421C]', grocery: 'bg-v2-green-tint text-v2-green', medical: 'bg-v2-teal-tint text-v2-teal', travel: 'bg-[#E6F0FF] text-v2-brand',
  catering: 'bg-[#FFECE6] text-[#B4421C]', salon: 'bg-[#F1EBFF] text-[#6D3FD6]', education: 'bg-v2-gold-tint text-[#8A5A00]',
};

export function BusinessCard({ r, now }: { r: CardRow; now: number }) {
  const isNew = now - r.createdAt.getTime() < 30 * DAY;
  const icon = 'grid size-11 shrink-0 place-items-center rounded-[10px] border border-v2-line hover:border-v2-brand hover:text-v2-brand';
  return (
    <article className="v2-card relative flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      {r.coverImageUrl && <div className="h-[130px] bg-cover bg-center" style={{ backgroundImage: `url(${r.coverImageUrl})` }} />}
      <WishlistButton id={r.id} name={r.name} variant="overlay" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center gap-3 pr-11">
          <span className={`v2-head grid size-12 shrink-0 place-items-center rounded-xl text-lg font-bold ${CAT_TINT[r.category] ?? 'bg-[#E6F0FF] text-v2-brand'}`}>{initial(r.name)}</span>
          <div className="min-w-0">
            <h3 className="v2-head line-clamp-2 leading-snug font-bold">{r.name}</h3>
            <span className="text-[13px] text-v2-muted">{[CAT_LABEL[r.category] ?? 'Business', r.area].filter(Boolean).join(' · ')}</span>
          </div>
        </div>
        {(r.verified || isNew) && (
          <div className="flex gap-2 text-xs font-semibold">
            {r.verified && <span className="rounded-full bg-v2-green-tint px-2.5 py-1 text-v2-green">✓ Verified</span>}
            {isNew && <span className="rounded-full bg-v2-gold-tint px-2.5 py-1 text-[#8A5A00]">New</span>}
          </div>
        )}
        {r.description && <p className="line-clamp-3 text-sm leading-relaxed text-v2-muted">{r.description}</p>}
        <div className="mt-auto flex gap-2 pt-1">
          <Link href={`/business-directory/${r.id}`} aria-label={`View ${r.name}`} className={`${btn} flex-1 bg-v2-brand text-white hover:bg-v2-brand-hover`}>View</Link>
          {waLink(r.whatsapp) && <a href={waLink(r.whatsapp) as string} aria-label={`WhatsApp ${r.name}`} className={`${btn} border border-[#cbd3e3] hover:border-v2-brand`}>WhatsApp</a>}
          {telLink(r.phone) && <a href={telLink(r.phone) as string} aria-label={`Call ${r.name}`} className={icon}><Phone className="size-[18px]" aria-hidden="true" /></a>}
          {r.latitude != null && r.longitude != null && <a href={`https://www.google.com/maps/dir/?api=1&destination=${r.latitude},${r.longitude}`} aria-label={`Directions to ${r.name}`} className={icon}><Navigation className="size-[18px]" aria-hidden="true" /></a>}
        </div>
      </div>
    </article>
  );
}
