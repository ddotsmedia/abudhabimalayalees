import Link from 'next/link';
import { Phone, Navigation, MessageCircle, Utensils, Stethoscope, FileText, Building2, Scissors, ShoppingBag, GraduationCap, Car, Plane, Wallet, Briefcase, type LucideIcon } from 'lucide-react';
import { ShareButton } from '@/components/ui/share-button';
import { getSiteUrl } from '@/lib/metadata';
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

export type CardRow = { id: string; name: string; category: string; description: string | null; area: string | null; phone: string | null; whatsapp: string | null; coverImageUrl: string | null; latitude: number | null; longitude: number | null; createdAt: Date; verified: boolean; openNow?: boolean };

const CAT_TINT: Record<string, string> = {
  restaurant: 'bg-[#FFECE6] text-[#B4421C]', grocery: 'bg-v2-green-tint text-v2-green', medical: 'bg-v2-teal-tint text-v2-teal', travel: 'bg-[#E6F0FF] text-v2-brand',
  catering: 'bg-[#FFECE6] text-[#B4421C]', salon: 'bg-[#F1EBFF] text-[#6D3FD6]', education: 'bg-v2-gold-tint text-[#8A5A00]',
};

const CAT_ICON: Record<string, LucideIcon> = {
  restaurant: Utensils, catering: Utensils, grocery: ShoppingBag, retail: ShoppingBag, medical: Stethoscope, typing: FileText, realestate: Building2, salon: Scissors,
  education: GraduationCap, automotive: Car, travel: Plane, finance: Wallet,
};
/** Shown when a business has no cover photo of its own. */
const CAT_COVER: Record<string, string> = {
  restaurant: 'from-[#B4421C] to-[#E8833A]', catering: 'from-[#B4421C] to-[#E8833A]', grocery: 'from-[#0B6B3A] to-[#2E9E63]', medical: 'from-[#0B6B63] to-[#1FA596]',
  typing: 'from-[#1E3A9F] to-[#3B6BE8]', realestate: 'from-[#4A2A91] to-[#7A52D6]', salon: 'from-[#8E1D4D] to-[#CC4A80]', education: 'from-[#8A5A00] to-[#C98B14]',
};

export function BusinessCard({ r, now }: { r: CardRow; now: number }) {
  const Icon = CAT_ICON[r.category] ?? Briefcase;
  const isNew = now - r.createdAt.getTime() < 30 * DAY;
  const icon = 'grid size-11 shrink-0 place-items-center rounded-[10px] border border-v2-line hover:border-v2-brand hover:text-v2-brand';
  return (
    <article className="v2-card relative flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className={`relative grid h-[120px] place-items-center bg-gradient-to-br ${CAT_COVER[r.category] ?? 'from-[#111C3D] to-[#2C4FD6]'}`}>
        {r.coverImageUrl ? <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${r.coverImageUrl})` }} /> : <Icon className="size-11 text-white/90" aria-hidden="true" />}
        {r.openNow && <span className="absolute top-3 left-3 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-v2-green">● Open now</span>}
      </div>
      <WishlistButton id={r.id} name={r.name} variant="overlay" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center gap-3">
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
          {waLink(r.whatsapp) && <a href={waLink(r.whatsapp) as string} aria-label={`WhatsApp ${r.name}`} className={icon}><MessageCircle className="size-[18px]" aria-hidden="true" /></a>}
          {telLink(r.phone) && <a href={telLink(r.phone) as string} aria-label={`Call ${r.name}`} className={icon}><Phone className="size-[18px]" aria-hidden="true" /></a>}
          {r.latitude != null && r.longitude != null && <a href={`https://www.google.com/maps/dir/?api=1&destination=${r.latitude},${r.longitude}`} aria-label={`Directions to ${r.name}`} className={icon}><Navigation className="size-[18px]" aria-hidden="true" /></a>}
          <ShareButton iconOnly url={`${getSiteUrl()}/business-directory/${r.id}`} title={r.name} className="size-11 shrink-0 rounded-[10px] [&_svg]:!size-[18px]" />
        </div>
      </div>
    </article>
  );
}
