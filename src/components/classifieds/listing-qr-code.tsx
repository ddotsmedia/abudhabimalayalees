'use client';

import { useRef } from 'react';
import dynamic from 'next/dynamic';
import { Download, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';

// SEO Phase 6.1 task 4 — code-splits qrcode.react out of /classifieds/
// [id]'s main chunk (same reasoning as profile-qr-button.tsx's identical
// change), even though this one renders unconditionally rather than
// behind a click-to-open gate — deferring it out of the critical initial
// parse still helps first-load JS/FID.
const QRCodeCanvas = dynamic(() => import('qrcode.react').then((m) => m.QRCodeCanvas), { ssr: false });

// Best-effort only — contactPhone is free text ("Contact phone / WhatsApp",
// see post-classified-form.tsx), not validated against a WhatsApp-capable
// format the way the LLH/ADM-group forms' numbers are. A landline or
// malformed entry just makes wa.me fail to open a chat, not a crash. See
// BLOCKERS.md.
function normalizeForWa(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('971')) return digits;
  if (digits.startsWith('0')) return `971${digits.slice(1)}`;
  return digits;
}

// `listingUrl` is built server-side from the request's Host header (see
// classifieds/[id]/page.tsx), not from `window.location` here — this
// keeps the value identical between SSR and the client (no hydration
// flash/mismatch) and resolves correctly regardless of which
// live-routed hostname the visitor is on (production domain,
// preview.abudhabimalayalees.com, or the sslip.io host — see CLAUDE.md).
function buildListingWaLink(contactPhone: string, title: string, listingUrl: string): string {
  const text = `Hi, I'm interested in your listing "${title}" on Abu Dhabi Malayalees Classifieds: ${listingUrl}`;
  return `https://wa.me/${normalizeForWa(contactPhone)}?text=${encodeURIComponent(text)}`;
}

export function ListingQrCode({
  listingUrl,
  title,
  contactPhone,
}: {
  listingUrl: string;
  title: string;
  contactPhone: string;
}) {
  const waLink = buildListingWaLink(contactPhone, title, listingUrl);
  const canvasRef = useRef<HTMLDivElement>(null);

  const onDownload = () => {
    const canvas = canvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `classified-qr.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-muted/40 p-4">
      <span className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
        <QrCode className="size-3.5" />
        Scan to inquire on WhatsApp
      </span>
      <div ref={canvasRef} className="rounded-md bg-white p-2">
        <QRCodeCanvas value={waLink} size={120} level="M" />
      </div>
      <Button variant="outline" size="sm" onClick={onDownload}>
        <Download className="size-3.5" />
        Download QR
      </Button>
    </div>
  );
}
