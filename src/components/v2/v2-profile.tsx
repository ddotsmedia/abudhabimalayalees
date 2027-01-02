import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Mail, Globe, Phone, Navigation } from 'lucide-react';
import { getBusinessProfile } from '@/components/v2/directory-data';
import { V2Map } from '@/components/v2/v2-map';
import WishlistButton from '@/components/business/wishlist';
import { InquiryButton } from '@/components/business-directory/inquiry-button';
import { BusinessServicesDisplay } from '@/components/business-directory/business-services-display';
import { BusinessReviewsSection } from '@/components/business-directory/business-reviews-section';
import { v2FontVars } from '@/components/v2/fonts';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { ShareButton } from '@/components/ui/share-button';
import { BusinessVideoPlayer } from '@/components/business-directory/business-video-player';
import { AMENITY_LABELS, type Amenity } from '@/lib/business-amenities';
import { getSiteUrl } from '@/lib/metadata';

const CAT_LABEL: Record<string, string> = {
  restaurant: 'Restaurant', grocery: 'Grocery', medical: 'Healthcare', travel: 'Travel', catering: 'Catering', typing: 'Typing & PRO', salon: 'Salon', retail: 'Retail',
  services: 'Services', education: 'Education', realestate: 'Real estate', automotive: 'Automotive', finance: 'Finance', other: 'Business',
};
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

// businessHours is free text; a line is "today" only when it names today's day or a range covering it
function lineIsToday(line: string, today: number): boolean {
  const l = line.toLowerCase();
  const range = l.match(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s*(?:-|–|to)\s*(sun|mon|tue|wed|thu|fri|sat)/);
  if (range) {
    const a = DAYS.indexOf(range[1]);
    const b = DAYS.indexOf(range[2]);
    return a <= b ? today >= a && today <= b : today >= a || today <= b;
  }
  return new RegExp(`\\b${DAYS[today]}`).test(l);
}
const stars = (n: number) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));

export async function V2Profile({ id }: { id: string }) {
  const data = await getBusinessProfile(id);
  if (!data) notFound();
  const { b, agg, similar, social } = data;
  const session = await auth.api.getSession({ headers: await headers() });
  const canPrint = !!session && (session.user.id === b.ownerId || session.user.role === 'admin');
  const amenities = (b.amenities ?? []).filter((a): a is Amenity => a in AMENITY_LABELS);
  const gallery = b.gallery ?? [];
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Dubai' })).getDay();
  const hoursLines = (b.businessHours ?? '').split(/\r?\n|;/).map((s) => s.trim()).filter(Boolean);
  const tel = b.phone?.replace(/[^\d+]/g, '');
  const hasCoords = b.latitude != null && b.longitude != null;
  const catName = CAT_LABEL[b.category] ?? 'Business';
  const place = [b.area, b.emirate].filter(Boolean).join(', ');
  const mapsUrl = hasCoords ? `https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}` : b.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}` : null;
  const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold';

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="border-b border-v2-line bg-[#EEF3FF]">
        <div className="v2-wrap py-4">
          <nav aria-label="Breadcrumb" className="text-sm text-v2-muted">
            <Link href="/" className="text-v2-brand">Home</Link> / <Link href="/business-directory" className="text-v2-brand">Businesses</Link> / {catName}
          </nav>
          {b.coverImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.coverImageUrl} alt={`${b.name} cover photo`} className="mt-3 h-48 w-full rounded-2xl object-cover sm:h-80" />
          )}
        </div>
        <div className="h-6" />
      </section>

      <section className="v2-wrap -mt-6">
        <div className="v2-card flex flex-wrap items-center gap-5 p-6">
          {b.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.logoUrl} alt={b.logoAltText || `${b.name} logo`} className="size-[72px] shrink-0 rounded-2xl border border-v2-line bg-white object-contain" />
          ) : (
            <span className="v2-head grid size-[72px] shrink-0 place-items-center rounded-2xl bg-[#E6F0FF] text-3xl font-extrabold text-v2-brand">{b.name.trim().charAt(0).toUpperCase()}</span>
          )}
          <div className="min-w-0 flex-1 basis-[260px]">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="v2-head text-[26px] font-extrabold leading-tight">{b.name}</h1>
              {b.verificationStatus === 'verified' && <span className="rounded-full bg-v2-green-tint px-2.5 py-1 text-xs font-semibold text-v2-green">✓ Verified</span>}
              <WishlistButton id={b.id} name={b.name} />
            </div>
            <p className="mt-1 text-sm text-v2-muted">{[catName, place].filter(Boolean).join(' · ')}</p>
            {agg.n > 0 && agg.avg != null && <p className="mt-2 text-sm font-semibold"><span className="text-v2-gold" aria-hidden="true">★</span> {agg.avg.toFixed(1)} · {agg.n} {agg.n === 1 ? 'review' : 'reviews'}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {tel && <a href={`tel:${tel}`} className={`${btn} border border-[#cbd3e3]`}><Phone className="size-4" aria-hidden="true" />Call</a>}
            {mapsUrl && <a href={mapsUrl} className={`${btn} border border-[#cbd3e3]`}><Navigation className="size-4" aria-hidden="true" />Directions</a>}
            <ShareButton url={`${getSiteUrl()}/business-directory/${b.id}`} title={b.name} text={`${b.name} on Abudhabi Malayalees`} />
            {canPrint && <Link href={`/business-directory/${b.id}/poster`} className={`${btn} border border-[#cbd3e3]`}>QR poster</Link>}
            <InquiryButton businessId={b.id} businessName={b.name} whatsapp={b.whatsapp} source="business_page" />
          </div>
        </div>
      </section>

      <section className="v2-wrap grid gap-6 py-8 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          {(b.description || b.companyDescription) && (
            <div className="v2-card p-6">
              <h2 className="v2-head text-xl font-bold">About</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-[#334155]">{b.description ?? b.companyDescription}</p>
            </div>
          )}
          {gallery.length > 0 && (
            <div className="v2-card p-6">
              <h2 className="v2-head text-xl font-bold">Photos</h2>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {gallery.map((url, i) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noopener" aria-label={`Open photo ${i + 1} of ${b.name}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={`${b.name} photo ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {b.videoUrl && (
            <div className="v2-card p-6">
              <h2 className="v2-head mb-3 text-xl font-bold">Video</h2>
              <BusinessVideoPlayer videoUrl={b.videoUrl} videoTitle={b.videoTitle} videoDescription={b.videoDescription} videoThumbnailUrl={b.videoThumbnailUrl} />
            </div>
          )}
          {amenities.length > 0 && (
            <div className="v2-card p-6">
              <h2 className="v2-head text-xl font-bold">What we offer</h2>
              <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                {amenities.map((a) => <li key={a} className="rounded-full bg-v2-green-tint px-3 py-1.5 font-semibold text-v2-green">{AMENITY_LABELS[a]}</li>)}
              </ul>
            </div>
          )}
          {agg.n > 0 && (
            <div className="v2-card p-6">
              <h2 className="v2-head text-xl font-bold">Rating</h2>
              <div className="mt-3 flex flex-wrap items-center gap-6">
                <div><div className="v2-head text-4xl font-extrabold">{agg.avg?.toFixed(1)}</div><div className="text-v2-gold" aria-label={`${agg.avg?.toFixed(1)} out of 5`}>{stars(agg.avg ?? 0)}</div><div className="text-sm text-v2-muted">{agg.n} {agg.n === 1 ? 'review' : 'reviews'}</div></div>
                <div className="flex-1 basis-[200px] space-y-1.5">
                  {agg.bars.map((c, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm"><span className="w-3">{5 - i}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-v2-ground"><div className="h-full bg-v2-gold" style={{ width: `${agg.n ? (c / agg.n) * 100 : 0}%` }} /></div></div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <BusinessServicesDisplay businessId={b.id} businessName={b.name} />
          <BusinessReviewsSection businessId={b.id} businessOwnerId={b.ownerId} />
          <Link href={`/business-directory/${b.id}/qa`} className="inline-flex min-h-11 items-center self-start font-semibold text-v2-brand">Questions and answers →</Link>
        </div>

        <aside className="flex flex-col gap-6">
          {(hasCoords || b.address) && (
            <div className="v2-card overflow-hidden">
              {hasCoords && <V2Map pins={[{ id: b.id, name: b.name, latitude: b.latitude as number, longitude: b.longitude as number }]} />}
              <div className="p-4 text-sm">
                {b.address && <b className="block">{b.address}</b>}
                <span className="text-v2-muted">{place}</span>
                {mapsUrl && <a href={mapsUrl} className="mt-1 flex min-h-11 items-center font-semibold text-v2-brand">Open in Google Maps →</a>}
              </div>
            </div>
          )}
          {hoursLines.length > 0 && (
            <div className="v2-card p-5">
              <h2 className="v2-head text-lg font-bold">Opening hours</h2>
              <ul className="mt-3 space-y-1 text-sm">
                {hoursLines.map((l, i) => (
                  <li key={i} className={`rounded px-2 py-1 ${lineIsToday(l, today) ? 'bg-[#E6F0FF] font-semibold text-v2-brand' : ''}`}>{l}</li>
                ))}
              </ul>
            </div>
          )}
          {social.length > 0 && (
            <div className="v2-card flex flex-col gap-1 p-5 text-sm">
              <h2 className="v2-head mb-1 text-lg font-bold">Follow</h2>
              {social.map((l) => <a key={l.id} href={l.profileUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-11 items-center font-semibold text-v2-brand capitalize">{l.platform.replace(/_/g, ' ')}</a>)}
            </div>
          )}
          {(tel || b.email || b.website) && (
            <div className="v2-card flex flex-col gap-1 p-5 text-sm">
              <h2 className="v2-head mb-1 text-lg font-bold">Contact</h2>
              {tel && <a href={`tel:${tel}`} className="inline-flex min-h-11 items-center gap-2"><Phone className="size-4" aria-hidden="true" />{b.phone}</a>}
              {b.email && <a href={`mailto:${b.email}`} className="inline-flex min-h-11 items-center gap-2"><Mail className="size-4" aria-hidden="true" />{b.email}</a>}
              {b.website && <a href={/^https?:\/\//.test(b.website) ? b.website : `https://${b.website}`} rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2"><Globe className="size-4" aria-hidden="true" />{b.website}</a>}
            </div>
          )}
        </aside>
      </section>

      {similar.length > 0 && (
        <section className="v2-wrap pb-12">
          <h2 className="v2-head text-[22px] font-bold">Similar businesses</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((s) => (
              <Link key={s.id} href={`/business-directory/${s.id}`} className="v2-card flex min-h-11 items-center gap-3 p-4">
                <span className="v2-head grid size-11 shrink-0 place-items-center rounded-xl bg-[#E6F0FF] font-bold text-v2-brand">{s.name.trim().charAt(0).toUpperCase()}</span>
                <span className="min-w-0"><b className="v2-head block truncate">{s.name}</b><span className="text-[13px] text-v2-muted">{[CAT_LABEL[s.category] ?? 'Business', s.area].filter(Boolean).join(' · ')}</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
