'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Download, Loader2, MessageCircle, QrCode } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

// SEO Phase 6.1 task 4 — this button is mounted on every /directory/[id]
// and /business-directory/[id] page load, but the QR canvas itself only
// ever renders once the modal opens (most visitors never click it, per
// this file's own existing `enabled: open` comment below) — a static
// top-level `import { QRCodeCanvas } from 'qrcode.react'` still shipped
// it in this component's chunk regardless. `ssr: false` since a canvas
// QR code has no meaningful server-rendered output anyway.
const QRCodeCanvas = dynamic(() => import('qrcode.react').then((m) => m.QRCodeCanvas), { ssr: false });

type QrTarget = { memberId: string } | { businessId: string };

// wa.me with no phone number opens WhatsApp's own contact/group picker
// with the text pre-filled — the right shape for "share my profile with
// whoever I choose," unlike ListingQrCode's `wa.me/<phone>` (Classifieds
// Phase 7), which messages one fixed seller.
function buildShareWaLink(label: string, url: string): string {
  const text = `Check out ${label} on Abu Dhabi Malayalees: ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

// Registration Phase 6.5 task 3 — shared by /directory/[id] and
// /business-directory/[id]. Only calls `generateQR` once the modal is
// actually opened (`enabled: open`), not on page load — most visitors
// never click this button, so there's no reason to resolve/cache a QR
// URL nobody asked for.
export function ProfileQrButton({ target, label }: { target: QrTarget; label: string }) {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = trpc.profile.generateQR.useQuery(target, { enabled: open });
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const onDownload = () => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'profile-qr.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Show QR code"
        // SEO Phase 6.2 task 4 -- was size-9 (36px), under the 48px
        // minimum touch-target size; icon stays size-4.
        className="flex size-12 items-center justify-center rounded-full bg-card/90 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-gold hover:text-gold-foreground"
      >
        <QrCode className="size-4" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[92vw] max-w-sm rounded-xl bg-card p-6">
          <DialogTitle>Scan to view this profile</DialogTitle>
          <div className="mt-4 flex flex-col items-center gap-4">
            {isLoading || !data ? (
              <div className="flex size-[176px] items-center justify-center">
                <Loader2 className="size-6 animate-spin text-text-secondary" />
              </div>
            ) : (
              <div ref={canvasWrapRef} className="rounded-md bg-white p-3">
                <QRCodeCanvas value={data.url} size={160} level="M" />
              </div>
            )}
            {data?.url && (
              <p className="max-w-full truncate text-xs text-text-secondary" title={data.url}>
                {data.url}
              </p>
            )}
            <div className="flex w-full gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={onDownload} disabled={!data}>
                <Download className="size-3.5" />
                Download
              </Button>
              <Button
                type="button"
                disabled={!data}
                className="flex-1 bg-gold text-gold-foreground hover:bg-gold/85"
                render={<a href={data ? buildShareWaLink(label, data.url) : undefined} target="_blank" rel="noopener noreferrer" />}
              >
                <MessageCircle className="size-3.5" />
                WhatsApp
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
