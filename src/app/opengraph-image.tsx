import { ImageResponse } from 'next/og';
import { BRAND_EMBLEM } from '@/lib/brand-emblem-png';

// The picture shown when a link is shared on WhatsApp, Facebook and so on, for every page without its own image.
// `/opengraph-image` is also used directly by src/lib/metadata.ts and src/lib/page-metadata.ts.
export const alt = 'Abudhabi Malayalees';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const center = { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } as const;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ ...center, width: '100%', height: '100%', backgroundColor: '#0F1B3D', borderBottom: '14px solid #F0B23E' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND_EMBLEM.src} width={BRAND_EMBLEM.width} height={BRAND_EMBLEM.height} alt="" />
        <div style={{ display: 'flex', marginTop: 26, fontSize: 76, fontWeight: 700, color: '#FFFFFF' }}>Abudhabi Malayalees</div>
        <div style={{ display: 'flex', marginTop: 14, fontSize: 32, color: '#F0B23E' }}>Jobs · Businesses · Healthcare · Events · Guides</div>
      </div>
    ),
    { ...size }
  );
}
