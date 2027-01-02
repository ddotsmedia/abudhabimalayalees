'use client';

import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';

const QRCodeCanvas = dynamic(() => import('qrcode.react').then((m) => m.QRCodeCanvas), { ssr: false });

// Only the poster itself goes on paper.
const PRINT = '@media print { body * { visibility: hidden } #qr-poster, #qr-poster * { visibility: visible } #qr-poster { position: fixed; inset: 0; margin: auto; height: fit-content; -webkit-print-color-adjust: exact; print-color-adjust: exact } }';

export function QrPoster({ name, url }: { name: string; url: string }) {
  return (
    <>
      <style>{PRINT}</style>
      <div id="qr-poster" className="flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-[#111c3d] p-8 text-center text-white">
        <p className="text-sm font-semibold text-[#f0b440]">Find us on Abudhabi Malayalees</p>
        <h1 className="font-heading text-3xl leading-tight font-bold break-words">{name}</h1>
        <div className="rounded-2xl bg-white p-4"><QRCodeCanvas value={url} size={220} level="M" /></div>
        <p className="text-lg font-semibold">Scan with your phone camera</p>
        <p className="text-sm text-[#c7d0e6]">abudhabimalayalees.com</p>
      </div>
      <Button type="button" onClick={() => window.print()} className="min-h-12 px-8 text-base">Print poster</Button>
    </>
  );
}
