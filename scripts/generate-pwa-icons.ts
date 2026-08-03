import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// PWA & Rich Text Phase 3 — real icons generated from this app's actual
// logo asset (public/logo.jpeg, see src/components/logo.tsx's own
// comment: real, unmodified 1133x1280 photo with a black background,
// not a placeholder). Uses the already-installed `sharp` dependency
// (Optimization Phase 2), same "compress/resize at generation time, not
// a hand-rolled image pipeline" posture as src/lib/image-processing.ts.
// One-time asset-generation script (`pnpm tsx scripts/generate-pwa-
// icons.ts`), not a build step — the output PNGs are committed to
// `public/icons/`, same as every other static asset in this repo.
//
// The source image is portrait (1133x1280, not square), so a plain
// `cover` resize into a square canvas would crop real logo content off
// the top/bottom. `contain` on a canvas filled with the logo's own
// existing black background instead preserves the whole mark with even
// padding — visually seamless since the source already has that same
// black background right up to its own edges. The maskable variant
// reuses the same contain-on-black composition with extra inset (maskable
// icons need their real content to sit inside a safe center ~80% zone,
// since Android can crop a circular/rounded mask over the full square)
// rather than a second, hand-cropped source.
const LOGO_PATH = path.join(process.cwd(), 'public', 'logo.jpeg');
const OUT_DIR = path.join(process.cwd(), 'public', 'icons');
const BLACK: sharp.Color = { r: 0, g: 0, b: 0, alpha: 1 };

async function makeIcon(size: number, filename: string, insetRatio = 0) {
  const inner = Math.round(size * (1 - insetRatio * 2));
  const logo = await sharp(LOGO_PATH)
    .resize(inner, inner, { fit: 'contain', background: BLACK })
    .toBuffer();

  await sharp({ create: { width: size, height: size, channels: 4, background: BLACK } })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(path.join(OUT_DIR, filename));

  console.log(`[generate-pwa-icons] wrote ${filename} (${size}x${size})`);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await makeIcon(192, 'icon-192.png');
  await makeIcon(512, 'icon-512.png');
  // Maskable — 10% inset on each side keeps the logo inside the safe
  // zone Android's adaptive-icon mask guarantees stays visible.
  await makeIcon(192, 'icon-maskable-192.png', 0.1);
  await makeIcon(512, 'icon-maskable-512.png', 0.1);
  // Apple touch icon — iOS ignores `manifest.json` entirely and instead
  // reads a literal `<link rel="apple-touch-icon">` (see layout.tsx),
  // conventionally 180x180.
  await makeIcon(180, 'apple-touch-icon.png');
}

main().catch((err) => {
  console.error('[generate-pwa-icons] failed:', err);
  process.exit(1);
});
