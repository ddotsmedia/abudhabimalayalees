'use client';

import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Download, ExternalLink, Globe, Lock, Mail, MapPin, MessageCircle, Phone, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';

// SEO Phase 7.7 -- same code-split pattern as listing-qr-code.tsx/
// profile-qr-button.tsx (this app's own 3 existing qrcode.react call
// sites) -- deferred out of this card's initial chunk since the QR is
// behind a click-to-reveal toggle below, not rendered unconditionally.
const QRCodeCanvas = dynamic(() => import('qrcode.react').then((m) => m.QRCodeCanvas), { ssr: false });

type ContactBusiness = {
  id: string;
  name: string;
  phone: string | null;
  alternatePhone: string | null;
  whatsapp: string | null;
  email: string | null;
  alternateEmail: string | null;
  wechatId: string | null;
  website: string | null;
  address: string | null;
  postalAddress: string | null;
  area: string | null;
  emirate: string;
  latitude: number | null;
  longitude: number | null;
  contactInfoVisible: boolean;
  // SEO Phase 7.7 -- the new plain, owner-typed Google Maps/Business
  // Profile link (see businesses.ts's own `gmbUrl` column comment).
  // Never gated by `contactInfoVisible` -- a Google Maps listing link
  // is a public marketing surface, not sensitive direct-contact info
  // the way phone/email/WhatsApp are.
  gmbUrl: string | null;
};

// wa.me expects digits only -- same normalization every existing
// `wa.me/<phone>` link in this app already uses (business-services-
// display.tsx, listing-qr-code.tsx).
function waLink(phone: string, businessName: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(`Hi, I found ${businessName} on Abudhabi Malayalees.`)}`;
}

// Task 3's "address with map embed (Google Maps)." The plain
// `google.com/maps?q=...&output=embed` iframe form needs no API key at
// all (unlike the JS Maps Embed API) -- real coordinates give a precise
// pin when a business has them (Registration Phase 7.2's Google Places
// lookup, or a future admin-set value); most businesses don't (that
// phase's own key was left unset), so this falls back to a text-query
// embed built from address/area/emirate, which still resolves to a
// real map for any real UAE address.
function mapEmbedSrc(business: ContactBusiness): string | null {
  if (business.latitude != null && business.longitude != null) {
    return `https://www.google.com/maps?q=${business.latitude},${business.longitude}&output=embed`;
  }
  const parts = [business.address, business.area, business.emirate, 'UAE'].filter(Boolean);
  if (parts.length <= 1) return null;
  return `https://www.google.com/maps?q=${encodeURIComponent(parts.join(', '))}&output=embed`;
}

// Task 5's "exportable vCard (.vcf file) download option." A plain
// vCard 3.0 string built client-side from data already on the page --
// no server endpoint needed, nothing here is sensitive beyond what's
// already visible once `contactInfoVisible` is true. `\n` inside field
// values is escaped per the vCard spec (none of these fields should
// contain one, but a stray one would otherwise corrupt the file).
function buildVCard(business: ContactBusiness): string {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${esc(business.name)}`, `ORG:${esc(business.name)}`];
  if (business.phone) lines.push(`TEL;TYPE=WORK,VOICE:${esc(business.phone)}`);
  if (business.alternatePhone) lines.push(`TEL;TYPE=WORK,VOICE:${esc(business.alternatePhone)}`);
  if (business.whatsapp) lines.push(`TEL;TYPE=CELL:${esc(business.whatsapp)}`);
  if (business.email) lines.push(`EMAIL;TYPE=WORK:${esc(business.email)}`);
  if (business.alternateEmail) lines.push(`EMAIL;TYPE=WORK:${esc(business.alternateEmail)}`);
  if (business.website) lines.push(`URL:${esc(business.website)}`);
  const addressLine = business.address ?? business.postalAddress;
  if (addressLine) lines.push(`ADR;TYPE=WORK:;;${esc(addressLine)};${esc(business.area ?? '')};${esc(business.emirate)};;UAE`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

function downloadVCard(business: ContactBusiness) {
  const blob = new Blob([buildVCard(business)], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${business.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.vcf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Business Directory Phase 11.2 task 3 -- the prominent contact
// section. This app's `/business-directory/[id]` page is a single-
// column, mobile-first layout (no two-column shell for a real "top-
// right"/sticky sidebar to live in), so "prominent" is reconciled as
// its own high-visibility card placed right after the hero profile
// card -- the next most prominent position this page's actual layout
// has, same "reconcile the brief's spatial description with the real
// page layout" precedent as Registration Phase 6.3's video placement.
// Owns the full `contactInfoVisible` gate itself (consolidated from
// the page's own previous inline block) rather than splitting that
// logic between the page and this component.
export function ContactCard({ business }: { business: ContactBusiness }) {
  const [showGmbQr, setShowGmbQr] = useState(false);
  const mapSrc = mapEmbedSrc(business);
  const hasAnyPublicContact = !!(business.website || business.address || business.postalAddress || mapSrc || business.gmbUrl);
  const hasAnySensitiveContact = !!(
    business.phone ||
    business.alternatePhone ||
    business.whatsapp ||
    business.email ||
    business.alternateEmail ||
    business.wechatId
  );

  if (!hasAnyPublicContact && !hasAnySensitiveContact && !business.contactInfoVisible) return null;

  return (
    <div className="mt-4 flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-foreground">Contact</h2>
        <Button type="button" variant="outline" size="sm" onClick={() => downloadVCard(business)}>
          <Download className="size-3.5" />
          Save contact
        </Button>
      </div>

      {business.contactInfoVisible ? (
        <div className="flex flex-col gap-2.5">
          {business.phone && (
            <div className="flex items-center justify-between gap-2">
              <a href={`tel:${business.phone}`} className="flex items-center gap-2 text-sm text-foreground hover:text-gold">
                <Phone className="size-4 text-gold" />
                {business.phone}
              </a>
              <CopyButton value={business.phone} label="phone number" />
            </div>
          )}
          {business.alternatePhone && (
            <div className="flex items-center justify-between gap-2">
              <a href={`tel:${business.alternatePhone}`} className="flex items-center gap-2 text-sm text-foreground hover:text-gold">
                <Phone className="size-4 text-gold" />
                {business.alternatePhone}
                <span className="text-xs text-text-secondary">(alternate)</span>
              </a>
              <CopyButton value={business.alternatePhone} label="alternate phone number" />
            </div>
          )}
          {business.whatsapp && (
            <a
              href={waLink(business.whatsapp, business.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg bg-[#25D366]/10 px-3 py-2 text-sm font-medium text-[#128C7E] hover:bg-[#25D366]/20 dark:text-[#25D366]"
            >
              <MessageCircle className="size-4" />
              Message on WhatsApp
            </a>
          )}
          {business.email && (
            <div className="flex items-center justify-between gap-2">
              <a href={`mailto:${business.email}`} className="flex min-w-0 items-center gap-2 truncate text-sm text-foreground hover:text-gold">
                <Mail className="size-4 shrink-0 text-gold" />
                <span className="truncate">{business.email}</span>
              </a>
              <CopyButton value={business.email} label="email address" />
            </div>
          )}
          {business.alternateEmail && (
            <div className="flex items-center justify-between gap-2">
              <a href={`mailto:${business.alternateEmail}`} className="flex min-w-0 items-center gap-2 truncate text-sm text-foreground hover:text-gold">
                <Mail className="size-4 shrink-0 text-gold" />
                <span className="truncate">{business.alternateEmail}</span>
                <span className="shrink-0 text-xs text-text-secondary">(alternate)</span>
              </a>
              <CopyButton value={business.alternateEmail} label="alternate email address" />
            </div>
          )}
          {business.wechatId && (
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm text-foreground">WeChat: {business.wechatId}</span>
              <CopyButton value={business.wechatId} label="WeChat ID" />
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-lg bg-muted/50 py-4 text-center text-sm text-text-secondary">
          <Lock className="size-4" />
          Sign in to view phone, WhatsApp, and email contact details
          <Button render={<Link href={`/login?redirect=/business-directory/${business.id}`} />} className="bg-gold text-gold-foreground hover:bg-gold/85">
            Sign in
          </Button>
        </div>
      )}

      {business.website && (
        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <a
            href={business.website}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 truncate text-sm text-gold hover:underline"
          >
            <Globe className="size-4 shrink-0" />
            <span className="truncate">{business.website}</span>
          </a>
          <CopyButton value={business.website} label="website" />
        </div>
      )}

      {(business.address || business.postalAddress) && (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          {business.address && (
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-start gap-2 text-sm text-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold" />
                {business.address}
              </span>
              <CopyButton value={business.address} label="address" />
            </div>
          )}
          {business.postalAddress && (
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-start gap-2 text-sm text-text-secondary">
                <MapPin className="mt-0.5 size-4 shrink-0" />
                Postal: {business.postalAddress}
              </span>
              <CopyButton value={business.postalAddress} label="postal address" />
            </div>
          )}
        </div>
      )}

      {mapSrc && (
        <div className="overflow-hidden rounded-lg border border-border">
          <iframe
            src={mapSrc}
            title={`Map showing ${business.name}'s location`}
            className="h-48 w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}

      {/* SEO Phase 7.7 task 3 -- "View on Google Maps" button + QR code.
          Rendered ONLY when the owner has actually set a real
          `gmbUrl` -- never a disabled/dead button when they haven't
          (see this app's own established "no dead affordances"
          convention, e.g. the GMB OAuth Connect button's own real
          `configured` gate in business-gmb-integration-manager.tsx).
          This is the owner's own real listing link, distinct from the
          generic map embed above (which is always a text-query/
          coordinate embed, never this business's actual Google
          Business Profile page). */}
      {business.gmbUrl && (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={business.gmbUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:border-gold hover:text-gold"
            >
              <MapPin className="size-4 text-gold" />
              View on Google Maps
              <ExternalLink className="size-3.5" />
            </a>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowGmbQr((v) => !v)}>
              <QrCode className="size-3.5" />
              {showGmbQr ? 'Hide QR' : 'QR code'}
            </Button>
          </div>
          {showGmbQr && (
            <div className="flex w-fit flex-col items-center gap-1 rounded-lg bg-white p-3">
              <QRCodeCanvas value={business.gmbUrl} size={128} level="M" />
              <span className="text-[11px] text-black/60">Scan to open in Google Maps</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
